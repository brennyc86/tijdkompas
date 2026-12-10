// Tijdkompas — browsertest (lokaal, niet in Actions) van het AI-scherm 'Ter beoordeling' en het bekijk-tabblad (v166):
//  - per taak één kaart met de juiste knoppen (met/zonder testomgeving), op desktop en op 390 px;
//  - 🔍 Bekijken en testen opent een nieuw tabblad met kopbalk + testomgeving in een frame;
//  - de knoppen in dat tabblad werken via het open Tijdkompas-tabblad (goedkeuren en live zetten, terugsturen);
//  - een site die zich niet laat insluiten → link om hem apart te openen; geen Tijdkompas open → uitleg.
// Nodig: lokale webserver in de repo (python3 -m http.server 18732) en Chromium via playwright-core.
// Draai met:  cd tests && node bekijk.mjs   (schermafdrukken in TK_SHOTS, standaard /tmp)
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
// Zonder TK_URL serveert de test de repo zelf via page.route (geen webserver nodig)
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = process.env.TK_URL || "https://tk.test/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const SHOTS = process.env.TK_SHOTS || "/tmp";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };

const browser = await pw.chromium.launch({ executablePath: chrome });
async function context(breed) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: breed, height: breed < 500 ? 800 : 900 }, ...(breed < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await alsIngelogdeBrowser(ctx);   // v182: geen welkomstpagina, alles toegestaan
  if (!process.env.TK_URL) await ctx.route("**/*", (r) => {   // eerst registreren: de testomgeving-route hieronder gaat voor
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  // nagebootste testomgeving (https, mag in een frame)
  await ctx.route("https://test.voorbeeld.nl/**", r => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Test</title><h1 id=t>Testomgeving werkt</h1>" }));
  // v173: een site die insluiten weigert (X-Frame-Options: DENY), een site met inlog (zoals AutiUit), en een die niet antwoordt
  await ctx.route("https://dicht.voorbeeld.nl/**", r => r.fulfill({ status: 200, contentType: "text/html", headers: { "X-Frame-Options": "DENY" }, body: "<!doctype html><h1 id=t>Dichte site</h1>" }));
  await ctx.route("https://autiuit.nl/**", r => r.fulfill({ status: 200, contentType: "text/html", headers: { "X-Frame-Options": "DENY" }, body: "<!doctype html><h1 id=t>AutiUit bon 1909 (ingelogd)</h1>" }));
  await ctx.route("https://traag.voorbeeld.nl/**", () => {});   // antwoordt nooit
  return ctx;
}
async function zetData(page) {
  await page.evaluate(async () => {
    const m = await import("/js/data.js");
    m.opslag.demo();
    const d = m.opslag.d, lijst = d.overzichten[0].id, nu = Date.now();
    d.aiToegang = [{ aid: "a-claude", naam: "Claude" }];
    const iso = (min) => new Date(nu - min * 6e4).toISOString();
    const t = (id, titel, ai) => ({ id, type: "taak", titel, overzicht: lijst, status: "open", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 30, werkelijk: 0, links: [], gedeeldMet: [], gemaakt: iso(600),
      ai: { aan: true, agent: "a-claude", status: "beoordelen", deeltaken: [], chat: [], log: [], opmerking: "", ...ai } });
    d.taken.push(
      t("b1", "Kop van de website vernieuwen", { deeltaken: [{ id: "d0", titel: "Live zetten: website", klaar: false }],
        log: [{ id: "l1", t: iso(30), door: "Claude", tekst: "Status: Ter beoordeling — Bericht (zie gesprek) — Nieuwe kop met logo en menu gebouwd." }],
        chat: [{ id: "c1", t: iso(30), van: "ai", naam: "Claude", tekst: "Klaar! Ik heb de kop vernieuwd:\n- logo links\n- menu rechts\nTestlink: https://test.voorbeeld.nl/kop/" }] }),
      t("b2", "Tekst op de contactpagina", { log: [{ id: "l2", t: iso(20), door: "Claude", tekst: "Status: Ter beoordeling — Tekst aangepast en meteen live gezet: https://brennyc86.github.io/" }] }),
      t("b3", "Pull request bekijken", { deeltaken: [{ id: "d0", titel: "Live zetten", klaar: false }], log: [{ id: "l3", t: iso(10), door: "Claude", tekst: "Status: Ter beoordeling — Testlink: https://github.com/brennyc86/voorbeeld/pull/1" }] }),
      t("b4", "Formulier testen", { log: [{ id: "l4", t: iso(5), door: "Claude", tekst: "Status: Ter beoordeling — Testomgeving: https://test.voorbeeld.nl/formulier/" }] }),
      // v172: een vraag en een nieuw bericht mét testlink: daar hoort dezelfde 🔍-knop bij
      t("b5", "Kleur van de knoppen", { status: "bezig", log: [{ id: "l5", t: iso(9), door: "Claude", tekst: "Status: Bezig — Testlink: https://test.voorbeeld.nl/kleur/" }],
        chat: [{ id: "c5", t: iso(8), van: "ai", naam: "Claude", vraag: true, tekst: "Welke van de twee kleuren vind je mooier?" }] }),
      t("b7", "Rekening op AutiUit", { status: "beoordelen", log: [{ id: "l7", t: iso(4), door: "Claude", tekst: "Status: Ter beoordeling — Testlink: https://autiuit.nl/?aut=bon&a=1909" }] }),
      t("b8", "Dichte site", { status: "beoordelen", log: [{ id: "l8", t: iso(3), door: "Claude", tekst: "Status: Ter beoordeling — Testlink: https://dicht.voorbeeld.nl/pagina/" }] }),
      t("b9", "Trage site", { status: "beoordelen", log: [{ id: "l9", t: iso(2), door: "Claude", tekst: "Status: Ter beoordeling — Testlink: https://traag.voorbeeld.nl/pagina/" }] }),
      t("b6", "Nieuwe footer", { status: "bezig", chat: [{ id: "c6", t: iso(7), van: "ai", naam: "Claude", tekst: "De footer staat erop, kijk maar. Testlink: https://test.voorbeeld.nl/footer/" }] }));
    m.bewaar();
  });
}
const kaart = (page, id) => page.locator(`.aiklaar[data-id="${id}"]`);

for (const breed of [1280, 390]) {
  console.log(`— ${breed}px`);
  const ctx = await context(breed), app = await ctx.newPage();
  const consoleFout = []; app.on("pageerror", e => consoleFout.push(e.message));
  await app.goto(URL0 + "#ai"); await app.waitForTimeout(800);
  await zetData(app); await app.goto(URL0 + "#ai"); await app.reload(); await app.waitForTimeout(1200);
  await app.screenshot({ path: `${SHOTS}/tk-ai-${breed}.png`, fullPage: false });
  // knoppen per kaart
  const tel = async (id, sel) => kaart(app, id).locator(sel).count();
  if (!(await tel("b1", "a[href='bekijk.html?taak=b1']")) || !(await tel("b1", "[data-aigoedlive]")) || !(await tel("b1", "[data-aiterug]"))) fout("b1: knoppen met testlink ontbreken");
  if (!(await tel("b2", "[data-aigoed]")) || (await tel("b2", "[data-aigoedlive]")) || (await tel("b2", "a[href^='bekijk']"))) fout("b2: zonder testomgeving verkeerde knoppen");
  if (await app.locator(".aiberichten [data-aiopen='b1']").count()) fout("b1 staat ook los onder Nieuwe berichten");
  const tekst = await kaart(app, "b1").innerText();
  if (!/logo links/.test(tekst) || !/menu rechts/.test(tekst)) fout("b1: bericht niet volledig zichtbaar");
  // tikvlakken op telefoon niet over elkaar en binnen beeld
  if (breed < 500) {
    // v191: één rij die horizontaal scrolt (Brendan: liever scrollen dan onder elkaar); 🔍 en Goedkeuren staan zonder scrollen in beeld
    const kn = await kaart(app, "b1").locator(".aiknoppen").evaluate(rij => ({ scroll: getComputedStyle(rij).overflowX, knoppen: [...rij.querySelectorAll(".knop")].map(b => ({ t: b.innerText.replace(/\s+/g, " ").trim(), r: b.getBoundingClientRect().toJSON() })) }));
    for (const b of kn.knoppen.filter(x => /Bekijken|Goedkeuren/.test(x.t))) if (b.r.left < 0 || b.r.right > breed + 1) fout(`b1: ${b.t} buiten beeld op ${breed}px: ${JSON.stringify(b.r)}`);
    if (kn.scroll !== "auto" || kn.knoppen.some(x => Math.abs(x.r.top - kn.knoppen[0].r.top) > 3)) fout(`b1: knoppen niet in één scrollbare rij op ${breed}px: ` + JSON.stringify(kn));
    if (!kn.knoppen.some(x => x.t === "🚀 Goedkeuren + live")) fout("b1: op een smal scherm geen korte tekst 'Goedkeuren + live': " + kn.knoppen.map(x => x.t).join(" | "));
  }
  // 1. Bekijken en testen → nieuw tabblad met kopbalk en frame
  const [bek] = await Promise.all([ctx.waitForEvent("page"), kaart(app, "b1").locator("a[href^='bekijk']").click()]);
  await bek.waitForLoadState(); await bek.waitForTimeout(1500);
  const kop = await bek.locator(".bkop").innerText();
  if (!/Kop van de website vernieuwen/.test(kop)) fout("bekijk: titel niet in de kopbalk: " + kop);
  if (!/(Afsluiten, goedkeuren en live zetten|Goedkeuren \+ live)/.test(kop) || !/(Terug naar Claude|Terug)/.test(kop)) fout("bekijk: knoppen ontbreken: " + kop);
  const fr = bek.frames().find(f => f.url().startsWith("https://test.voorbeeld.nl/kop/"));
  if (!fr || !/Testomgeving werkt/.test(await fr.locator("#t").innerText().catch(() => ""))) fout("bekijk: testomgeving niet in het frame");
  if (await bek.locator("#goed").isDisabled()) fout("bekijk: goedkeurknop staat uit");
  const kh = await bek.locator(".bkop").boundingBox();
  if (kh.height > (breed < 500 ? 110 : 60)) fout(`bekijk: kopbalk te hoog op ${breed}px: ${kh.height}`);
  if (await bek.locator("#terugvak").isVisible()) fout("bekijk: berichtvak staat al open voor je op Terug tikt");
  await bek.screenshot({ path: `${SHOTS}/tk-bekijk-${breed}.png` });
  // terugsturen-vak openen (en annuleren), schermafdruk
  await bek.locator("#terug").click();
  if (!(await bek.locator("#terugvak").isVisible())) fout("bekijk: berichtvak voor terugsturen gaat niet open");
  await bek.screenshot({ path: `${SHOTS}/tk-bekijk-terug-${breed}.png` });
  await bek.locator("#terugweg").click();
  // goedkeuren en live zetten
  const dicht = bek.waitForEvent("close", { timeout: 5000 }).then(() => true).catch(() => false);
  await bek.locator("#goed").click();
  await app.waitForTimeout(800);
  const st = await app.evaluate(async () => { const m = await import("/js/data.js"); const x = m.opslag.d.taken.find(t => t.id === "b1"); return { status: x.status, laatste: x.ai.chat.at(-1)?.tekst }; });
  if (st.status !== "klaar" || !/^🚀 Zet het live/.test(st.laatste || "")) fout("bekijk: goedkeuren en live zetten niet uitgevoerd: " + JSON.stringify(st));
  if (await kaart(app, "b1").count()) fout("bekijk: kaart b1 nog op het AI-scherm na goedkeuren");
  const gesloten = await dicht;
  console.log(`  bekijk-tabblad na goedkeuren ${gesloten ? "gesloten" : "open gebleven (met melding)"}`);
  if (!gesloten && !/goedgekeurd/i.test(await bek.locator("#melding").innerText())) fout("bekijk: geen melding na goedkeuren");
  // 2. terugsturen vanuit een tweede bekijk-tabblad
  const [bek2] = await Promise.all([ctx.waitForEvent("page"), kaart(app, "b4").locator("a[href^='bekijk']").click()]);
  await bek2.waitForLoadState(); await bek2.waitForTimeout(1200);
  await bek2.locator("#terug").click(); await bek2.locator("#terugtekst").fill("Knop is te klein\nen de kleur klopt niet");
  await bek2.locator("#terugvak button[type=submit]").click(); await bek2.waitForTimeout(800);
  const st2 = await app.evaluate(async () => { const m = await import("/js/data.js"); const x = m.opslag.d.taken.find(t => t.id === "b4"); return { st: x.ai.status, opm: x.ai.opmerking }; });
  if (st2.st !== "open" || !/kleur klopt niet/.test(st2.opm)) fout("bekijk: terugsturen niet uitgevoerd: " + JSON.stringify(st2));
  if (!/Teruggestuurd/.test(await bek2.locator("#melding").innerText())) fout("bekijk: geen melding na terugsturen");
  if (await kaart(app, "b4").count()) fout("bekijk: kaart b4 nog op het AI-scherm na terugsturen");
  await bek2.close();
  // 3. v173: site die zich niet laat insluiten of een inlog nodig heeft: 🔍 opent de site zelf in een nieuw tabblad (daar ben je
  //    ingelogd); de knoppen blijven in Tijdkompas. Zelfde knop (tekst en stijl).
  for (const [id, begin] of [["b3", "https://github.com/"], ["b7", "https://autiuit.nl/?aut=bon&a=1909"]]) {
    const a = kaart(app, id).locator("a.aibekijk");
    const h = await a.evaluate(x => ({ href: x.getAttribute("href"), doel: x.target, tekst: x.textContent, extern: x.hasAttribute("data-extern") })).catch(() => null);
    if (!h || !h.href.startsWith(begin) || h.doel !== "_blank" || !h.extern || h.tekst !== "🔍 Bekijken en testenBekijken") fout(`${id}: 🔍 opent de site niet direct: ${JSON.stringify(h)}`);
    if (!(await kaart(app, id).locator("[data-aigoedlive], [data-aigoed]").count()) || !(await kaart(app, id).locator("[data-aiterug]").count())) fout(`${id}: knoppen niet meer in Tijdkompas`);
  }
  { const [site] = await Promise.all([ctx.waitForEvent("page"), kaart(app, "b7").locator("a.aibekijk").click()]);
    await site.waitForLoadState(); await site.waitForTimeout(300);
    if (!/AutiUit bon 1909/.test(await site.locator("#t").innerText().catch(() => ""))) fout("b7: de echte site opent niet in een nieuw tabblad: " + site.url());
    await site.close(); }
  // een oud bekijk-tabblad (link van vóór v173) bij zo'n site: geen frame, wel een grote knop om hem apart te openen + de knoppen bovenin
  const bek3 = await ctx.newPage(); await bek3.goto(URL0 + "bekijk.html?taak=b7"); await bek3.waitForTimeout(1200);
  if (await bek3.locator("#kader").isVisible() || !(await bek3.locator("#apartGroot[href^='https://autiuit.nl/']").isVisible())) fout("bekijk (AutiUit): geen grote knop om apart te openen, of toch een frame");
  if (!(await bek3.locator("#goed").isVisible()) || !(await bek3.locator("#terug").isVisible())) fout("bekijk (AutiUit): bedieningsknoppen weg");
  await bek3.screenshot({ path: `${SHOTS}/tk-bekijk-niet-insluitbaar-${breed}.png` });
  await bek3.close();
  // site die insluiten weigert (X-Frame-Options: DENY) terwijl hij er gewoon uitziet: niet te detecteren → altijd een duidelijke uitweg
  { const [bek8] = await Promise.all([ctx.waitForEvent("page"), kaart(app, "b8").locator("a[href^='bekijk']").click()]);
    await bek8.waitForLoadState(); await bek8.waitForTimeout(1500);
    const fr8 = bek8.frames().find(f => f.url().startsWith("https://dicht.voorbeeld.nl/"));
    if (fr8 && /Dichte site/.test(await fr8.locator("#t").innerText().catch(() => ""))) fout("bekijk: X-Frame-Options DENY werd toch getoond (test klopt niet)");
    if (!/foutmelding, een lege pagina of een inlogscherm/.test(await bek8.locator("#melding").innerText()) || !(await bek8.locator("#melding a[href^='https://dicht.voorbeeld.nl/']").count()))
      fout("bekijk (DENY): geen duidelijke knop om apart te openen");
    await bek8.screenshot({ path: `${SHOTS}/tk-bekijk-dicht-${breed}.png` });
    await bek8.close(); }
  // site die niet antwoordt: na 10 s de grote knop
  if (breed > 500) { const [bek9] = await Promise.all([ctx.waitForEvent("page"), kaart(app, "b9").locator("a[href^='bekijk']").click()]);
    await bek9.waitForLoadState(); await bek9.waitForTimeout(11500);
    if (!/laadt hier niet/.test(await bek9.locator("#melding").innerText()) || !(await bek9.locator("#apartGroot").isVisible())) fout("bekijk (traag): na 10 s geen melding met knop: " + await bek9.locator("#melding").innerText());
    await bek9.close(); }
  // 6. v172: vraag en nieuw bericht met testlink: dezelfde 🔍-knop (zelfde tekst en stijl) als bij ter beoordeling, vooraan bij Reageren/Gelezen
  {
    const ref = await kaart(app, "b3").locator("a.aibekijk").evaluate(a => ({ tekst: a.textContent, klas: a.className }));
    for (const [wat, rij] of [["vraag", app.locator(".aivragen .airij").filter({ hasText: "Kleur van de knoppen" })], ["bericht", app.locator(".aiberichten .airij").filter({ hasText: "Nieuwe footer" })]]) {
      if (!(await rij.count())) { fout(`${wat}: rij niet op het AI-scherm`); continue; }
      const k = rij.locator(".aiinvoer.metbekijk .aiknoppen > :first-child");
      const h = await k.evaluate(a => ({ tekst: a.textContent, klas: a.className, href: a.getAttribute("href") })).catch(() => null);
      if (!h || h.tekst !== ref.tekst || h.klas !== ref.klas || !/^bekijk\.html\?taak=b[56]$/.test(h.href)) fout(`${wat}: 🔍-knop niet gelijk aan die bij ter beoordeling: ${JSON.stringify({ h, ref })}`);
      const naast = await rij.locator(".aiinvoer.metbekijk .aiknoppen > *").allTextContents();
      if (wat === "bericht" && !(naast.some(t => /Reageren/.test(t)) && naast.some(t => /Gelezen/.test(t)))) fout("bericht: 🔍 staat niet bij Reageren/Gelezen: " + naast.join(" | "));
      if (wat === "vraag" && !naast.some(t => /Antwoorden/.test(t))) fout("vraag: 🔍 staat niet bij Antwoorden: " + naast.join(" | "));
      if (breed < 500) for (const b of await rij.locator(".aiknoppen > *").all()) { const r = await b.boundingBox(); if (!r || r.x < 0 || r.x + r.width > breed + 1) fout(`${wat}: knop buiten beeld op ${breed}px`); }
    }
    await app.locator(".aivragen").screenshot({ path: `${SHOTS}/tk-bekijk-vraag-${breed}.png` });
    // taakvenster van de vraag: zelfde knop bij Antwoorden
    await app.locator(".aivragen [data-aiopen='b5']").click(); await app.waitForTimeout(500);
    if (!(await app.locator("#dlg .aiactie .aiinvoer.metbekijk .aiknoppen > a.aibekijk:first-child").count())) fout("taakvenster: 🔍 ontbreekt bij de vraag");
    await app.evaluate(() => document.querySelector("#dlg")?.close?.()); await app.waitForTimeout(200);
    // bekijk-tabblad bij een vraag: 'Reageren' (met de vraag erbij) i.p.v. goedkeuren
    const [bek5] = await Promise.all([ctx.waitForEvent("page"), app.locator(".aivragen .airij").filter({ hasText: "Kleur van de knoppen" }).locator("a.aibekijk").click()]);
    await bek5.waitForLoadState(); await bek5.waitForTimeout(1200);
    if (await bek5.locator("#goed").isVisible()) fout("bekijk bij een vraag: goedkeurknop zichtbaar");
    if (!/Reageren/.test(await bek5.locator("#terug").innerText())) fout("bekijk bij een vraag: geen knop Reageren");
    if (!/vraag/.test(await bek5.locator("#sub").innerText())) fout("bekijk bij een vraag: kopregel noemt de vraag niet");
    await bek5.locator("#terug").click();
    if (!/Welke van de twee kleuren/.test(await bek5.locator("#terugcitaat").innerText())) fout("bekijk bij een vraag: de vraag staat niet bij het berichtvak");
    await bek5.screenshot({ path: `${SHOTS}/tk-bekijk-reageren-${breed}.png` });
    await bek5.locator("#terugtekst").fill("De blauwe"); await bek5.locator("#terugvak button[type=submit]").click(); await bek5.waitForTimeout(800);
    const st5 = await app.evaluate(async () => { const m = await import("/js/data.js"); const x = m.opslag.d.taken.find(t => t.id === "b5"); return { st: x.ai.status, laatste: x.ai.chat.at(-1), opm: x.ai.opmerking }; });
    if (st5.laatste?.van !== "ik" || st5.laatste?.tekst !== "De blauwe" || st5.st !== "bezig" || st5.opm) fout("bekijk: reageren op een vraag niet goed uitgevoerd: " + JSON.stringify(st5));
    if (!/verstuurd/i.test(await bek5.locator("#melding").innerText())) fout("bekijk: geen melding na reageren");
    await bek5.close();
  }
  // 4. ✓ Goedkeuren (zonder testomgeving) in de app: weg, en het bericht komt niet terug
  await kaart(app, "b2").locator("[data-aigoed]").click(); await app.waitForTimeout(300);
  if (await kaart(app, "b2").count() || await app.locator(".aiberichten [data-aiopen='b2']").count()) fout("b2: na goedkeuren nog zichtbaar");
  if (consoleFout.length) fout("fouten in de app: " + consoleFout.join(" | "));
  await ctx.close();
}
// 5. geen Tijdkompas open: bekijk-tabblad legt het uit, knoppen doen niets
{
  const ctx = await context(1280), p = await ctx.newPage();
  await p.goto(URL0 + "bekijk.html?taak=bestaatniet"); await p.waitForTimeout(1200);
  if (!/Tijdkompas staat niet open/.test(await p.locator("#melding").innerText())) fout("bekijk zonder app: geen uitleg");
  await p.goto(URL0 + "bekijk.html?taak=%22%3E%3Cx"); await p.waitForTimeout(300);
  if (!/klopt niet/.test(await p.locator("#melding").innerText())) fout("bekijk: vreemde taak-id niet geweigerd");
  await ctx.close();
}
await browser.close();
console.log(fouten.length ? "FOUT:\n- " + fouten.join("\n- ") : "✓ bekijk-browsertest geslaagd");
process.exit(fouten.length ? 1 : 0);
