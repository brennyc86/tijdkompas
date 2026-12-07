// Tijdkompas — browsertest (lokaal, niet in Actions) van het AI-scherm 'Ter beoordeling' en het bekijk-tabblad (v166):
//  - per taak één kaart met de juiste knoppen (met/zonder testomgeving), op desktop en op 390 px;
//  - 🔍 Bekijken en testen opent een nieuw tabblad met kopbalk + testomgeving in een frame;
//  - de knoppen in dat tabblad werken via het open Tijdkompas-tabblad (goedkeuren en live zetten, terugsturen);
//  - een site die zich niet laat insluiten → link om hem apart te openen; geen Tijdkompas open → uitleg.
// Nodig: lokale webserver in de repo (python3 -m http.server 18732) en Chromium via playwright-core.
// Draai met:  cd tests && node bekijk.mjs   (schermafdrukken in TK_SHOTS, standaard /tmp)
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const URL0 = process.env.TK_URL || "http://localhost:18732/";
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const SHOTS = process.env.TK_SHOTS || "/tmp";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };

const browser = await pw.chromium.launch({ executablePath: chrome });
async function context(breed) {
  const ctx = await browser.newContext({ viewport: { width: breed, height: breed < 500 ? 800 : 900 }, ...(breed < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  // nagebootste testomgeving (https, mag in een frame)
  await ctx.route("https://test.voorbeeld.nl/**", r => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Test</title><h1 id=t>Testomgeving werkt</h1>" }));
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
      t("b4", "Formulier testen", { log: [{ id: "l4", t: iso(5), door: "Claude", tekst: "Status: Ter beoordeling — Testomgeving: https://test.voorbeeld.nl/formulier/" }] }));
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
    for (const b of await kaart(app, "b1").locator(".aiknoppen > *").all()) { const r = await b.boundingBox(); if (!r || r.x < 0 || r.x + r.width > breed + 1) fout(`b1: knop buiten beeld op ${breed}px: ${JSON.stringify(r)}`); }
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
  // 3. site die zich niet laat insluiten
  const [bek3] = await Promise.all([ctx.waitForEvent("page"), kaart(app, "b3").locator("a[href^='bekijk']").click()]);
  await bek3.waitForLoadState(); await bek3.waitForTimeout(1200);
  if (!/laat zich niet insluiten/.test(await bek3.locator("#melding").innerText()) || await bek3.locator("#kader").isVisible()) fout("bekijk: github.com niet als 'niet insluitbaar' getoond");
  if (!(await bek3.locator("#melding a[href^='https://github.com/']").count()) || !(await bek3.locator("#apart").isVisible())) fout("bekijk: geen link om apart te openen");
  await bek3.screenshot({ path: `${SHOTS}/tk-bekijk-niet-insluitbaar-${breed}.png` });
  await bek3.close();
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
