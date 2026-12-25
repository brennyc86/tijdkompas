// Tijdkompas — test (v252): typen in een antwoordveld bij een AI-taak blijft stabiel, ook als de app ondertussen bijwerkt.
// Klacht: tijdens het typen van een antwoord bij een taak die terugkwam van een agent sprong de cursor na een paar woorden
// weg (soms midden in een woord). Elke weergave (synchronisatie, AI-melding, timers) bouwde de pagina opnieuw op; het veld
// werd vervangen door een nieuw veld en de cursor 'teruggezet' — op een telefoon gaat dan het toetsenbord dicht of raakt de
// woordsuggestie (IME) zijn woord kwijt, en stond hetzelfde veld twee keer op de pagina, dan kwam de cursor in het verkeerde.
// Deze test typt langzaam (toets voor toets) in elk antwoordveld op het AI-scherm en in het taakvenster (na ↩ Terug),
// terwijl er steeds 'van buiten' wordt bijgewerkt, en controleert:
//  - het veld waarin je typt blijft hetzelfde element (niet vervangen) en houdt de focus;
//  - de tekst is precies wat je typte, de cursor staat aan het eind, er gaat niets verloren;
//  - op een telefoon (390 px, aanraakscherm) idem, ook na ↩ Terug bij een taak ter beoordeling.
// Draai met:  cd tests && node typen-stabiel-browser.mjs     (optioneel: TK_PLAYWRIGHT, TK_CHROME)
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

async function zetData(page) {
  await page.evaluate(async () => {
    const m = await import("/js/data.js");
    m.opslag.demo();
    const d = m.opslag.d, lijst = d.overzichten[0].id, nu = Date.now();
    let n = 0; const id = () => "q" + (++n).toString(36);
    d.aiToegang = [{ aid: "a-claude", naam: "Claude" }];
    const pr = { id: id(), type: "project", titel: "Website", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 0, werkelijk: 0, status: "open", links: [], gedeeldMet: [], gemaakt: new Date(nu - 9e8).toISOString(), overzicht: lijst,
      ai: { aan: true, agent: "a-claude", status: "bezig", chat: [], log: [] } };
    d.projecten.push(pr);
    const t = (titel, status, chat) => ({ id: id(), type: "taak", titel, notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 30, werkelijk: 0, status: "open", links: [], gedeeldMet: [], wie: ["ik"], wachtOp: [], gemaakt: new Date(nu - 5e8).toISOString(), project: pr.id, overzicht: lijst,
      ai: { aan: true, agent: "a-claude", status, chat, log: [{ id: id(), t: new Date(nu - 6e5).toISOString(), door: "Claude", tekst: "Bezig" }], ...(status === "beoordelen" ? { opmerking: "Klaar, graag bekijken" } : {}) } });
    const ai = (tekst, extra = {}) => ({ id: id(), t: new Date(nu - 3e5).toISOString(), van: "ai", naam: "Claude", tekst, ...extra });
    d.taken.push(t("Taak ter beoordeling met bericht", "beoordelen", [ai("Klaar. Kun je kijken?")]));
    d.taken.push(t("Taak met een vraag", "open", [ai("Welke kleur wil je?", { vraag: true })]));
    d.taken.push(t("Taak met een nieuw bericht", "bezig", [ai("Ik ben halverwege.")]));
    d.taken.push(t("Nog een ter beoordeling", "beoordelen", []));
    for (let i = 0; i < 15; i++) d.taken.push({ id: id(), type: "taak", titel: "Losse taak " + i, notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 15, werkelijk: 0, status: "open", links: [], gedeeldMet: [], wie: ["ik"], wachtOp: [], gemaakt: new Date(nu - i * 864e5).toISOString(), project: null, overzicht: lijst });
    d.demo = false;
    m.bewaar();
  });
}

// 'van buiten' bijwerken zoals synchronisatie / een AI-melding / de timers dat doen
const verstoor = (page) => page.evaluate(async () => {
  const m = await import("/js/data.js");
  const x = m.opslag.d.taken.find(t => t.titel === "Losse taak 3"); x.notitie = "bijgewerkt " + Date.now();
  const y = m.opslag.d.taken.find(t => t.titel === "Taak met een nieuw bericht"); y.ai.log.push({ id: "l" + Date.now(), t: new Date().toISOString(), door: "Claude", tekst: "Voortgang " + Date.now() });
  m.bewaar();                                                    // zoals een wijziging uit de cloud: opslag.luister → render()
  window.dispatchEvent(new Event("resize"));
  document.dispatchEvent(new Event("visibilitychange"));
});

const merk = (page) => page.evaluate(() => { const a = document.activeElement; if (!a || a.tagName !== "TEXTAREA") return null; a.__mijnVeld = true; return a.dataset.aiantwoord || a.dataset.concept || a.dataset.voorjoutekst || "?"; });
const staat = (page) => page.evaluate(() => { const a = document.activeElement; return { zelfde: !!a?.__mijnVeld, tag: a?.tagName, waarde: a?.__mijnVeld ? a.value : ([...document.querySelectorAll("textarea")].find(t => t.__mijnVeld)?.value ?? null), eind: a?.selectionStart === a?.value?.length && a?.selectionEnd === a?.value?.length, nog: [...document.querySelectorAll("textarea")].some(t => t.__mijnVeld) }; });

async function typLangzaam(page, label, tekst) {
  let verstoord = 0;
  for (let i = 0; i < tekst.length; i++) {
    await page.keyboard.type(tekst[i]);
    if (i % 3 === 1) { await verstoor(page); verstoord++; }
    await page.waitForTimeout(15);
    if (i % 3 === 1) {
      const s = await staat(page);
      if (!s.zelfde) { fout(`${label}: na ${i + 1} tekens is de focus weg (nu op ${s.tag}; veld ${s.nog ? "staat er nog" : "is vervangen"})`); return; }
    }
  }
  const s = await staat(page);
  if (!s.zelfde) fout(`${label}: focus weg aan het eind`);
  else if (s.waarde !== tekst) fout(`${label}: tekst is '${s.waarde}' in plaats van '${tekst}'`);
  else if (!s.eind) fout(`${label}: cursor staat niet aan het eind`);
  return verstoord;
}

const browser = await pw.chromium.launch({ executablePath: chrome });
const TEKST = "Graag nog de kleur aanpassen, dan is het goed";
try {
  for (const mt of [{ naam: "computer", width: 1280, height: 900, mobiel: false }, { naam: "telefoon", width: 390, height: 844, mobiel: true }]) {
    console.log(`— ${mt.naam}`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: mt.width, height: mt.height }, isMobile: mt.mobiel, hasTouch: mt.mobiel, deviceScaleFactor: mt.mobiel ? 2 : 1 });
    await serveer(ctx);
    await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage();
    const paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#ai");
    await zetData(page);
    await page.reload(); await page.waitForSelector("#nav a.actief"); await page.waitForTimeout(500);

    // 1. elk antwoordveld op het AI-scherm
    const n = await page.evaluate(() => document.querySelectorAll("#main textarea[data-aiantwoord]").length);
    if (n < 2) fout(`${mt.naam}: maar ${n} antwoordvelden op het AI-scherm (test klopt niet)`);
    for (let i = 0; i < n; i++) {
      await page.evaluate(() => { for (const t of document.querySelectorAll("#main textarea")) { t.value = ""; t.__mijnVeld = false; } document.activeElement?.blur?.(); });
      const veld = page.locator("#main textarea[data-aiantwoord]").nth(i);
      if (!(await veld.count())) break;
      await veld.evaluate(el => el.scrollIntoView({ block: "center" })); await page.waitForTimeout(100);
      if (mt.mobiel) { const b = await veld.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } else await veld.click();
      const wie = await merk(page);
      if (!wie) { fout(`${mt.naam}: antwoordveld ${i + 1} krijgt geen focus`); continue; }
      await typLangzaam(page, `${mt.naam}, AI-scherm veld ${i + 1} (${wie})`, TEKST);
    }
    // 1c. versturen vanaf het AI-scherm: daarna is het veld leeg (de tekst staat niet nog een keer klaar)
    {
      await page.evaluate(async () => { for (const t of document.querySelectorAll("#main textarea")) t.value = ""; document.activeElement?.blur?.(); await new Promise(r => setTimeout(r, 50)); const m = await import("/js/data.js"); m.opslag.d.aiConcept = {}; m.bewaar(); });
      await page.evaluate(() => { location.hash = "vandaag"; }); await page.waitForTimeout(200);
      await page.evaluate(() => { location.hash = "ai"; }); await page.waitForTimeout(400);
      const veld = page.locator("#main textarea[data-aiantwoord]").first();
      const id = await veld.getAttribute("data-aiantwoord");
      await veld.evaluate(el => el.scrollIntoView({ block: "center" })); await page.waitForTimeout(100);
      if (mt.mobiel) { const b = await veld.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } else await veld.click();
      await page.keyboard.type("Prima zo");
      await page.evaluate((id) => { const b = document.querySelector(`#main [data-aiantwoordstuur="${id}"]`); b.click(); }, id);
      await page.waitForTimeout(300);
      const na = await page.evaluate((id) => ({ waarden: [...document.querySelectorAll(`#main textarea[data-aiantwoord="${id}"]`)].map(t => t.value), focus: document.activeElement?.tagName }), id);
      if (na.waarden.some(w => w.includes("Prima zo"))) fout(`${mt.naam}: na versturen staat de verstuurde tekst nog in het veld`);
      const chat = await page.evaluate(async (id) => { const m = await import("/js/data.js"); return m.opslag.d.taken.find(t => t.id === id)?.ai.chat.filter(c => c.tekst === "Prima zo").length; }, id);
      if (chat !== 1) fout(`${mt.naam}: het bericht staat ${chat} keer in het gesprek (verwacht 1)`);
    }
    await page.evaluate(() => { for (const t of document.querySelectorAll("#main textarea")) t.value = ""; document.activeElement?.blur?.(); });
    // concepten van de vorige stap weghalen
    await page.evaluate(async () => { const m = await import("/js/data.js"); m.opslag.d.aiConcept = {}; m.bewaar(); });
    await page.waitForTimeout(300);

    // 2. ↩ Terug bij een taak ter beoordeling → taakvenster, berichtvak, typen
    const terug = page.locator("#main [data-aiterug]").first();
    if (!(await terug.count())) fout(`${mt.naam}: geen ↩ Terug-knop`);
    else {
      await page.waitForTimeout(300);
      await terug.evaluate(el => el.scrollIntoView({ block: "center" })); await page.waitForTimeout(200);
      // staat de cursor al in het berichtvak zodra de klik is afgehandeld (nog in dezelfde taak, zoals een telefoon dat wil)?
      await page.evaluate(() => { window.__focusDirect = false; document.addEventListener("click", () => { window.__focusDirect = !!document.activeElement?.matches?.("dialog[open] [data-aichattekst]"); }, { once: true }); });
      if (mt.mobiel) { const b = await terug.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } else await terug.click();
      await page.waitForTimeout(700);
      const vak = await page.evaluate(() => ({ open: !!document.querySelector("dialog[open]"), focus: document.activeElement?.matches?.("[data-aichattekst]"), direct: window.__focusDirect }));
      if (!vak.open) fout(`${mt.naam}: ↩ Terug opent het taakvenster niet`);
      else if (!vak.direct) fout(`${mt.naam}: na ↩ Terug staat de cursor niet meteen (binnen de tik) in het berichtvak (dan opent het toetsenbord van een telefoon niet)`);
      else {
        if (!vak.focus) { const v = page.locator("dialog[open] [data-aichattekst]").first(); if (mt.mobiel) { const b = await v.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } else await v.click(); }
        const sy0 = await page.evaluate(() => document.querySelector("dialog[open]").scrollTop);
        await merk(page);
        await typLangzaam(page, `${mt.naam}, taakvenster na ↩ Terug`, TEKST);
        const sy1 = await page.evaluate(() => document.querySelector("dialog[open]").scrollTop);
        if (Math.abs(sy1 - sy0) > 40) fout(`${mt.naam}: het taakvenster versprong tijdens het typen (${sy0} → ${sy1})`);
        await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      }
    }
    if (paginaFouten.length) fout(`${mt.naam}: fouten in de pagina: ${[...new Set(paginaFouten)].slice(0, 3).join(" | ")}`);
    await ctx.close();
  }
} finally { await browser.close(); }

if (fouten.length) { console.log(`✗ typen stabiel: ${fouten.length} probleem/problemen`); process.exit(1); }
console.log("✓ typen stabiel: het antwoordveld blijft staan, focus en tekst blijven goed terwijl de app bijwerkt");
