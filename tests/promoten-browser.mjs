// Tijdkompas — test (v253): "⬆ Goedkeuren en promoten" bij software met versies (zoals BKOS).
// Controleert:
//  - de knop staat alleen bij een taak ter beoordeling met versies (stabiele versie gemeld, project BKOS, of beta + x.y.z),
//    niet bij een gewone taak en niet bij een taak met alleen een IP-adres;
//  - de keuze toont de volgende patch, minor en major van de stabiele versie, en als laatste "Ander versienummer…";
//  - zonder stabiele versie alleen het invoerveld; een ongeldig nummer wordt geweigerd;
//  - na de keuze is de taak goedgekeurd (klaar) en staat "⬆ Goedgekeurd en promoten naar <versie>" in het gesprek;
//  - ook vanuit het taakvenster werkt de knop.
// Draai met:  cd tests && node promoten-browser.mjs     (optioneel: TK_PLAYWRIGHT, TK_CHROME)
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";

const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = "https://tk.test/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
async function serveer(ctx) {
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
}
const pw = require(process.env.TK_PLAYWRIGHT || "/home/claude/tools/browsertest/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };

// eenheidstest van de regels (zonder browser)
{
  const m = await import(ROOT + "js/promoten.js");
  const log = (...t) => ({ ai: { log: t.map((tekst, i) => ({ t: "2026-12-2" + i, door: "Claude", tekst })), chat: [] } });
  if (m.stabieleVersie(log("stabiel blijft 0.2.4", "Beta 0.2.261227.4 klaar. Stabiel blijft 0.2.5")) !== "0.2.5") fout("nieuwste stabiele versie niet gevonden");
  if (m.stabieleVersie(log("Stabiele versie: 1.4.9")) !== "1.4.9") fout("regel 'Stabiele versie:' niet herkend");
  if (m.stabieleVersie(log("stabiel: 0.2.261227.4")) !== "") fout("betaversie met vier delen telt als stabiel");
  if (m.stabieleVersie({ ai: { log: [{ t: "1", door: "jij", tekst: "stabiel blijft 9.9.9" }] } })) fout("tekst van de eigenaar telt mee");
  if (JSON.stringify(m.volgendeVersies("0.2.5")) !== '["0.2.6","0.3.0","1.0.0"]') fout("volgende versies kloppen niet");
  if (m.heeftVersies({ titel: "Server", ai: { log: [{ t: "1", door: "C", tekst: "IP 5.222.103.179 ingesteld" }] } })) fout("IP-adres telt als versie");
  if (!m.heeftVersies({ titel: "Iets" }, ["BKOS boordcomputer"])) fout("project BKOS geeft geen knop");
  if (!m.heeftVersies({ titel: "x", ai: { log: [{ t: "1", door: "C", tekst: "Nieuwe beta 0.2.261227.4" }] } })) fout("beta + versie geeft geen knop");
  for (const v of ["0.2.6", "1.0.0", "0.3.0-rc1", "2.1"]) if (!m.geldigeVersie(v)) fout(`geldige versie geweigerd: ${v}`);
  for (const v of ["", "abc", "0.2 .6", "<b>1.0.0</b>"]) if (m.geldigeVersie(v)) fout(`ongeldige versie geaccepteerd: ${v}`);
}

async function zetData(page) {
  await page.evaluate(async () => {
    const m = await import("/js/data.js");
    m.opslag.demo();
    const d = m.opslag.d, lijst = d.overzichten[0].id, nu = Date.now();
    d.aiToegang = [{ aid: "a-claude", naam: "Claude" }];
    const basis = (id, titel, extra = {}) => ({ id, type: "project", titel, notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 0, werkelijk: 0, status: "open", links: [], gedeeldMet: [], gemaakt: new Date(nu - 9e8).toISOString(), overzicht: lijst, ai: { aan: true, agent: "a-claude", status: "bezig", chat: [], log: [] }, ...extra });
    d.projecten.push(basis("pbkos", "BKOS"), basis("pweb", "Website"));
    const t = (id, titel, project, tekst) => ({ id, type: "taak", titel, notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 30, werkelijk: 0, status: "open", links: [], gedeeldMet: [], wie: ["ik"], wachtOp: [], gemaakt: new Date(nu - 5e8).toISOString(), project, overzicht: lijst,
      ai: { aan: true, agent: "a-claude", status: "beoordelen", chat: [], log: [{ id: "l" + id, t: new Date(nu - 6e5).toISOString(), door: "Claude", tekst }] } });
    d.taken.push(t("tstab", "Menu sneller", "pbkos", "Beta 0.2.261227.4 staat klaar. Stabiel blijft 0.2.5"));
    d.taken.push(t("tzonder", "Knop kleur", "pbkos", "Klaar, graag testen"));
    d.taken.push(t("tgewoon", "Tekst homepage", "pweb", "Klaar. Server 5.222.103.179 bijgewerkt"));
    d.taken.push(t("tvenster", "Logboek", "pbkos", "Stabiele versie: 0.2.5"));
    d.demo = false;
    m.bewaar();
  });
}
const knop = (page, id) => page.locator(`#main [data-aipromoot="${id}"]`);
const taakVan = (page, id) => page.evaluate(async (id) => { const m = await import("/js/data.js"); const x = m.opslag.d.taken.find(t => t.id === id); return { status: x.status, chat: (x.ai.chat || []).map(c => c.tekst) }; }, id);

const browser = await pw.chromium.launch({ executablePath: chrome });
try {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
  await serveer(ctx);
  await alsIngelogdeBrowser(ctx);
  const page = await ctx.newPage();
  const paginaFouten = [];
  page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
  page.on("dialog", d => d.accept());
  await page.goto(URL0 + "#ai");
  await zetData(page);
  await page.reload(); await page.waitForSelector("#nav a.actief"); await page.waitForTimeout(600);

  if (!(await knop(page, "tstab").count())) fout("geen promoot-knop bij BKOS-taak met stabiele versie");
  if (!(await knop(page, "tzonder").count())) fout("geen promoot-knop bij BKOS-taak zonder stabiele versie");
  if (await knop(page, "tgewoon").count()) fout("promoot-knop bij een gewone taak (met IP-adres)");
  if (!(await page.locator('#main [data-aigoed="tstab"]').count())) fout("gewone Goedkeuren-knop is weg");

  // 1. met stabiele versie: keuzes 0.2.6 / 0.3.0 / 1.0.0 / Ander
  await knop(page, "tstab").first().click(); await page.waitForTimeout(200);
  const keuzes = await page.evaluate(() => [...document.querySelectorAll("#dlg2[open] input[name=promootv]")].filter(i => !i.closest("[hidden]")).map(i => i.value));
  if (JSON.stringify(keuzes) !== '["0.2.6","0.3.0","1.0.0","ander"]') fout(`keuzes kloppen niet: ${JSON.stringify(keuzes)}`);
  if (await page.locator("#promootAnderVeld").isVisible()) fout("invoerveld al zichtbaar voordat 'Ander' gekozen is");
  await page.locator('#dlg2 input[value="0.3.0"]').check();
  await page.locator("#dlg2 [data-promootok]").click(); await page.waitForTimeout(300);
  let s = await taakVan(page, "tstab");
  if (s.status !== "klaar") fout(`taak niet goedgekeurd na promoten (status ${s.status})`);
  if (!s.chat.some(c => c.startsWith("⬆ Goedgekeurd en promoten naar 0.3.0"))) fout(`geen promootbericht in het gesprek: ${JSON.stringify(s.chat)}`);

  // 2. zonder stabiele versie: alleen invoerveld; ongeldig geweigerd, daarna geldig
  await knop(page, "tzonder").first().click(); await page.waitForTimeout(200);
  const zicht = await page.evaluate(() => [...document.querySelectorAll("#dlg2[open] input[name=promootv]")].filter(i => !i.closest("[hidden]")).length);
  if (zicht !== 0) fout(`zonder stabiele versie toch ${zicht} keuzes zichtbaar`);
  if (!(await page.locator("#promootAnder").isVisible())) fout("zonder stabiele versie geen invoerveld");
  await page.locator("#promootAnder").fill("abc");
  await page.locator("#dlg2 [data-promootok]").click(); await page.waitForTimeout(200);
  if (!(await page.locator("#promootFout").isVisible())) fout("ongeldig versienummer geeft geen foutmelding");
  if ((await taakVan(page, "tzonder")).status === "klaar") fout("ongeldig versienummer keurt toch goed");
  await page.locator("#promootAnder").fill("v0.2.7");
  await page.locator("#dlg2 [data-promootok]").click(); await page.waitForTimeout(300);
  s = await taakVan(page, "tzonder");
  if (s.status !== "klaar" || !s.chat.some(c => c.startsWith("⬆ Goedgekeurd en promoten naar 0.2.7"))) fout(`eigen versienummer werkt niet: ${s.status} ${JSON.stringify(s.chat)}`);

  // 3. 'Ander versienummer…' bij een taak met keuzes, vanuit het taakvenster
  await page.evaluate(() => { location.hash = "vandaag"; }); await page.waitForTimeout(200);
  await page.evaluate(() => { location.hash = "ai"; }); await page.waitForTimeout(400);
  await page.locator('#main [data-aiopen="tvenster"]').first().click(); await page.waitForTimeout(400);
  const inVenster = page.locator('#dlg[open] [data-aipromoot="tvenster"]');
  if (!(await inVenster.count())) fout("geen promoot-knop in het taakvenster");
  else {
    await inVenster.first().click(); await page.waitForTimeout(200);
    await page.locator('#dlg2 input[value="ander"]').check(); await page.waitForTimeout(100);
    if (!(await page.locator("#promootAnder").isVisible())) fout("'Ander versienummer…' toont geen invoerveld");
    await page.locator("#promootAnder").fill("0.2.5.1");
    await page.locator("#dlg2 [data-promootok]").click(); await page.waitForTimeout(300);
    s = await taakVan(page, "tvenster");
    if (s.status !== "klaar" || !s.chat.some(c => c.startsWith("⬆ Goedgekeurd en promoten naar 0.2.5.1"))) fout(`promoten vanuit taakvenster werkt niet: ${s.status} ${JSON.stringify(s.chat)}`);
  }
  if (paginaFouten.length) fout("fouten op de pagina: " + paginaFouten.join(" | "));
  await ctx.close();
} finally { await browser.close(); }
console.log(fouten.length ? `✗ ${fouten.length} fout(en)` : "✓ promoten: alles in orde");
process.exit(fouten.length ? 1 : 0);
