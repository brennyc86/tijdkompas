// Tijdkompas — browsertest (lokaal, niet in Actions) van 🎤 inspreken en 🔊 voorlezen (v167), desktop en 390 px.
// Serveert de repo zelf via page.route (geen webserver nodig). Web Speech wordt nagebootst (headless heeft geen microfoon/stem).
// Draai met:  cd tests && node spraak-browser.mjs   (schermafdrukken in TK_SHOTS, standaard /tmp)
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = "https://tk.test/";
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const SHOTS = process.env.TK_SHOTS || "/tmp";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };

const browser = await pw.chromium.launch({ executablePath: chrome });
async function context(breed, nep = true) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: breed, height: breed < 500 ? 800 : 900 }, ...(breed < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await alsIngelogdeBrowser(ctx);   // v182: geen welkomstpagina, alles toegestaan
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  if (nep) await ctx.addInitScript(() => {
    window.__spraak = { rec: [], gezegd: [] };
    class Nep { constructor() { window.__spraak.rec.push(this); } start() { this.gestart = true; } stop() { this.gestopt = true; setTimeout(() => this.onend?.(), 0); } abort() {}
      zeg(t, f) { this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: f })] }); } }
    window.webkitSpeechRecognition = Nep; window.SpeechRecognition = undefined;
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    const synth = { speaking: false, getVoices: () => [{ name: "Engels", lang: "en-US" }, { name: "Microsoft Frank - Dutch (Netherlands)", lang: "nl-NL", localService: true }, { name: "Google Nederlands", lang: "nl-NL", localService: false }, { name: "Microsoft Colette", lang: "nl-NL", localService: true }],
      speak(u) { window.__spraak.gezegd.push({ tekst: u.text, stem: u.voice?.name, lang: u.lang, rate: u.rate }); },
      cancel() { window.__spraak.gezegd.length = 0; }, resume() {}, addEventListener() {} };
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  });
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
      ai: { aan: true, agent: "a-claude", status: "bezig", deeltaken: [], chat: [], log: [], opmerking: "", ...ai } });
    d.taken.push(
      t("v1", "Logo kiezen", { log: [{ id: "l0", t: iso(50), door: "Claude", tekst: "Status: Bezig — Drie logo-ontwerpen gemaakt." }],
        chat: [{ id: "c0", t: iso(45), van: "ai", naam: "Claude", tekst: "Ik heb drie ontwerpen gemaakt, ze staan bij de bestanden." }, { id: "c0b", t: iso(40), van: "ik", tekst: "Mooi" },
               { id: "c1", t: iso(30), van: "ai", naam: "Claude", vraag: true, tekst: "Welke kleur wil je voor het logo?" }] }),
      t("v2", "Contactpagina", { chat: [{ id: "c2", t: iso(20), van: "ai", naam: "Claude", vraag: true, tekst: "Mag het telefoonnummer erop?" }] }),
      t("k1", "Kop vernieuwen", { status: "beoordelen", log: [{ id: "l1", t: iso(10), door: "Claude", tekst: "Status: Ter beoordeling — Nieuwe kop gebouwd." }] }),
      t("k2", "Zonder toelichting", { status: "beoordelen", log: [{ id: "l2", t: iso(8), door: "Claude", tekst: "Status: Ter beoordeling" }] }),
      t("w1", "Website bouwen", { status: "bezig", log: [{ id: "l3", t: iso(6), door: "Claude", tekst: "Status: Bezig — Menu staat, nu de footer." }] }));
    d.aiWacht = { "a-claude": { soort: "toestemming", waar: "de terminal", naam: "Claude", tekst: "Mag ik de pakketten bijwerken?", t: iso(3) } };
    m.bewaar();
  });
}

for (const breed of [1280, 390]) {
  console.log(`— ${breed}px`);
  const ctx = await context(breed), app = await ctx.newPage();
  const consoleFout = []; app.on("pageerror", e => consoleFout.push(e.message));
  await app.goto(URL0 + "#ai"); await app.waitForTimeout(800);
  await zetData(app); await app.reload(); await app.waitForTimeout(1200);
  const vragen = app.locator(".aivragen");
  if (!(await vragen.count())) { fout("blok 'Vragen van je agenten' niet getekend"); await ctx.close(); continue; }
  if (!(await vragen.locator('[data-voorlees="alle"]').count())) fout("knop 'Lees alle vragen voor' ontbreekt");
  if ((await vragen.locator(".airij [data-voorlees]").count()) !== 2) fout("niet bij elke vraag een 🔊");
  if ((await vragen.locator(".airij [data-inspreek]").count()) !== 2) fout("niet bij elk antwoordvak een 🎤");
  if ((await app.locator('.aiklaar [data-voorlees^="k:"]').count()) !== (await app.locator(".aiklaar").count())) fout("niet bij elke beoordelingskaart een 🔊 (ook zonder toelichting)");
  await app.screenshot({ path: `${SHOTS}/tk-spraak-ai-${breed}.png`, fullPage: true });
  // v170: 🔊 direct naast de tekst die je leest (niet alleen in de kop): links van de tekst, op dezelfde hoogte
  const naast = async (wat, rij, tekstSel) => {
    const k = await rij.locator(".aileesrij > [data-voorlees]").first().boundingBox(), t = await rij.locator(tekstSel).first().boundingBox();
    if (!k || !t) { fout(`${wat}: 🔊 of tekst niet gevonden`); return; }
    if (!(k.x + k.width <= t.x + 2 && t.x - (k.x + k.width) < 20 && k.y < t.y + t.height && k.y + k.height > t.y)) fout(`${wat}: 🔊 staat niet naast de tekst ${JSON.stringify({ k, t })}`);
    if (k.width < 28) fout(`${wat}: 🔊 te klein (${k.width}px)`);
  };
  await naast("vraag", vragen.locator(".airij").first(), ".aitekst");
  await naast("beoordelingskaart", app.locator('.aiklaar[data-id="k1"]'), ".aitekst");
  await naast("werkblok (laatste melding)", app.locator(".aiwerkrij").filter({ hasText: "Website bouwen" }), ".ailaatst small");
  await naast("wachtmelding", app.locator(".aiwacht"), ".aileesinhoud .hint");
  await app.locator(".aiwerkrij").filter({ hasText: "Website bouwen" }).locator("[data-voorlees]").click();
  { const g = (await app.evaluate(() => window.__spraak.gezegd)).map(x => x.tekst).join(" ");
    if (!/Website bouwen.*Claude.*footer/.test(g)) fout(`werkblok 🔊 leest: "${g}"`); }
  if (await app.locator("#dlg[open]").count()) fout("🔊 in het werkblok opent ook de taak");
  await app.locator(".aiwerkrij").filter({ hasText: "Website bouwen" }).locator("[data-voorlees]").click();
  await app.locator(".aiwacht [data-voorlees]").click();
  { const g = (await app.evaluate(() => window.__spraak.gezegd)).map(x => x.tekst).join(" ");
    if (!/pakketten bijwerken/.test(g)) fout(`wachtmelding 🔊 leest: "${g}"`); }
  await app.locator(".aiwacht [data-voorlees]").click();
  // 🎤 knop binnen het tekstvak, niet buiten beeld, raakt de verstuurknop niet
  const mic = vragen.locator(".airij").first().locator("[data-inspreek]"), vak = vragen.locator(".airij").first().locator("textarea");
  const rm = await mic.boundingBox(), rv = await vak.boundingBox(), rs = await vragen.locator(".airij").first().locator("[data-aiantwoordstuur]").boundingBox();
  if (!rm || !rv || rm.x < rv.x || rm.x + rm.width > rv.x + rv.width + 1 || rm.y < rv.y - 1 || rm.y + rm.height > rv.y + rv.height + 1) fout(`🎤 staat niet in het tekstvak: ${JSON.stringify({ rm, rv })}`);
  if (rm && rs && rm.x + rm.width > rs.x && rm.x < rs.x + rs.width && rm.y + rm.height > rs.y && rm.y < rs.y + rs.height) fout("🎤 overlapt de verstuurknop");
  if (rm && rm.x + rm.width > breed) fout("🎤 buiten beeld");
  // inspreken: tekst achteraan, luistert-status, stoppen
  await vak.fill("Blauw.");
  await mic.click();
  if (!(await app.locator(".spraakvak.luistert .spraakstatus").isVisible())) fout("geen zichtbare 'luistert…'-status");
  await app.screenshot({ path: `${SHOTS}/tk-spraak-luistert-${breed}.png` });
  await app.evaluate(() => window.__spraak.rec.at(-1).zeg("en een beetje groen", true));
  if ((await vak.inputValue()) !== "Blauw. En een beetje groen") fout(`ingesproken tekst niet achteraan: "${await vak.inputValue()}"`);
  if ((await app.evaluate(() => window.__spraak.rec.at(-1).lang)) !== "nl-NL") fout("herkenning niet in nl-NL");
  await mic.click(); await app.waitForTimeout(100);
  if (await app.locator(".spraakvak.luistert").count()) fout("nogmaals tikken stopt niet");
  // voorlezen
  await vragen.locator('[data-voorlees="alle"]').click();
  const gezegd = await app.evaluate(() => window.__spraak.gezegd);
  const alles = gezegd.map(g => g.tekst).join(" ");
  if (!/Logo kiezen.*Welke kleur.*Contactpagina.*telefoonnummer/.test(alles)) fout(`'Lees alle vragen voor' leest: "${alles}"`);
  if (!gezegd.length || gezegd.some(g => g.stem !== "Google Nederlands")) fout(`niet de prettigste Nederlandse stem (Google Nederlands): ${JSON.stringify(gezegd[0])}`);
  if (!(await vragen.locator('[data-voorlees="alle"].spreekt').count())) fout("'Lees alle vragen voor' toont niet dat hij leest");
  await vragen.locator('[data-voorlees="alle"]').click();
  if (await app.locator(".spreekt").count()) fout("nogmaals tikken stopt het voorlezen niet");
  // taakvenster: 🎤 bij omschrijving/opdracht, notitie en antwoordvak; 🔊 bij de vraag
  await app.goto(URL0 + "#taken"); await app.waitForTimeout(600);
  await app.locator('.item[data-id="v1"]').first().click(); await app.waitForTimeout(500);
  const dlg = app.locator("#dlg");
  if (process.env.TK_DEBUG) console.log(await app.evaluate(() => ({ open: document.querySelector("#dlg")?.open, actie: document.querySelectorAll("#dlg .aiactie").length, html: document.querySelector("#dlg .aiactie")?.outerHTML?.slice(0, 600) })));
  for (const [sel, naam] of [['.spraakvak:has(textarea[name="notitie"])', "notitie"], [".spraakvak:has(textarea[name=omschrijving])", "opdracht"], [".aiactie .spraakvak", "antwoord in het taakvenster"], [".aigesprek .spraakvak", "berichtvak naar de agent"]])
    if (!(await dlg.locator(`${sel} [data-inspreek]`).count())) fout(`🎤 bij ${naam} ontbreekt`);
  if (!(await dlg.locator('.aiactie [data-voorlees^="tv:"]').count())) fout("🔊 bij de vraag in het taakvenster ontbreekt");
  if ((await dlg.locator(".aigesprek .aibericht.vanai [data-voorlees]").count()) !== 2) fout("niet bij elk agentbericht in het gesprek een 🔊");
  if (await dlg.locator(".aigesprek .aibericht.vanmij [data-voorlees]").count()) fout("🔊 bij je eigen bericht (hoeft niet)");
  if (!(await dlg.locator(".aistatus [data-voorlees]").count())) fout("🔊 bij de status/laatste melding ontbreekt");
  if (!(await dlg.locator(".ailogregel [data-voorlees]").count())) fout("🔊 bij de logboekregel van de agent ontbreekt");
  await dlg.locator(".aigesprek .aibericht.vanai [data-voorlees]").first().click();
  { const g = (await app.evaluate(() => window.__spraak.gezegd)).map(x => x.tekst).join(" ");
    if (!/drie ontwerpen gemaakt/.test(g) || /Welke kleur/.test(g)) fout(`🔊 bij een gespreksbericht leest: "${g}"`); }
  await dlg.locator(".aistatus [data-voorlees]").click();
  { const g = (await app.evaluate(() => window.__spraak.gezegd)).map(x => x.tekst).join(" ");
    if (!/Status: .*Laatste melding van AI-agent Claude: .*Drie logo-ontwerpen/.test(g)) fout(`🔊 bij de status leest: "${g}"`); }
  await dlg.locator(".aistatus [data-voorlees]").click();
  const not = dlg.locator('textarea[name="notitie"]');
  await not.scrollIntoViewIfNeeded(); await dlg.locator('.spraakvak:has(textarea[name="notitie"]) [data-inspreek]').click();
  await app.evaluate(() => window.__spraak.rec.at(-1).zeg("bellen met de gemeente", true));
  if ((await not.inputValue()) !== "Bellen met de gemeente") fout(`notitie: "${await not.inputValue()}"`);
  await app.screenshot({ path: `${SHOTS}/tk-spraak-taak-${breed}.png` });
  // Instellingen → Overig → 🔊 Voorlezen: stem kiezen, snelheid, proef (lokaal per apparaat)
  await app.evaluate(() => localStorage.setItem("tk_instTab", JSON.stringify("overig")));
  await app.goto(URL0 + "#instellingen"); await app.reload(); await app.waitForTimeout(800);
  const sel = app.locator("select[data-stemkeuze]");
  if (!(await sel.count())) fout("instelling 🔊 Voorlezen ontbreekt");
  else {
    const opties = await sel.locator("option").allTextContents();
    if (!/Google Nederlands/.test(opties[0] || "") || !opties.some(o => /Microsoft Frank/.test(o))) fout("keuzelijst stemmen onvolledig: " + opties.join(" | "));
    if (opties.some(o => /Engels/.test(o))) fout("buitenlandse stem in de lijst zonder 'andere talen tonen'");
    await app.locator("input[data-stemanders]").check();
    if (!(await sel.locator("option").allTextContents()).some(o => /Engels/.test(o))) fout("'andere talen tonen' toont geen andere talen");
    await app.locator("input[data-stemanders]").uncheck();
    if (!(await app.locator(".stemtip summary").isVisible())) fout("tip 'Meer of betere Nederlandse stemmen?' ontbreekt");
    await sel.selectOption("Microsoft Colette");
    await app.locator("input[data-stemsnelheid]").fill("1.2");
    await app.locator("[data-stemproef]").click();
    const g = await app.evaluate(() => window.__spraak.gezegd);
    if (!g.length || g[0].stem !== "Microsoft Colette" || Math.abs(g[0].rate - 1.2) > 0.01) fout("proef gebruikt gekozen stem/snelheid niet: " + JSON.stringify(g[0]));
    const inst = await app.evaluate(() => JSON.parse(localStorage.getItem("tk_voorlezen2") || "{}"));
    if (inst.stem !== "Microsoft Colette" || inst.snelheid !== 1.2) fout("instelling niet lokaal bewaard: " + JSON.stringify(inst));
    // v172: ook als voorkeur in je instellingen (account), zodat hij meegaat naar je andere apparaten
    const vk = await app.evaluate(async () => (await import("/js/data.js")).opslag.d.instellingen?.voorlezen);
    if (vk?.stem !== "Microsoft Colette" || vk?.snelheid !== 1.2 || vk?.taal !== "nl-nl") fout("voorkeur niet in je instellingen (account): " + JSON.stringify(vk));
    if (!/alleen in Edge/.test(await app.locator(".stemtip").textContent())) fout("tip dat Dena alleen in Edge bestaat ontbreekt");
    if (!(await app.locator("[data-stemsnelheidtekst]").textContent()).includes("1,20")) fout("snelheid niet zichtbaar bijgewerkt");
    await app.locator(".voorleesinst").screenshot({ path: `${SHOTS}/tk-spraak-inst-${breed}.png` });
    await app.evaluate(async () => { localStorage.removeItem("tk_voorlezen2"); const m = await import("/js/data.js"); delete m.opslag.d.instellingen.voorlezen; m.bewaar(); });
  }
  if (consoleFout.length) fout("fouten in de pagina: " + consoleFout.join(" | "));
  await ctx.close();
}
// zonder Web Speech (zoals sommige browsers): geen 🎤/🔊, pagina werkt
{
  console.log("— zonder Web Speech");
  const ctx = await context(390, false), app = await ctx.newPage();
  await app.addInitScript(() => { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true }); });
  await app.goto(URL0 + "#ai"); await app.waitForTimeout(600); await zetData(app); await app.reload(); await app.waitForTimeout(1000);
  if (!(await app.locator(".aivragen").count())) fout("zonder Web Speech: vragenblok weg");
  if (await app.locator("[data-inspreek],[data-voorlees]").count()) fout("zonder Web Speech toch spraakknoppen");
  await ctx.close();
}
// bekijk-tabblad: 🎤 bij het terugstuurbericht
{
  const ctx = await context(390), app = await ctx.newPage();
  const pf = []; app.on("pageerror", e => pf.push(e.message));
  await app.goto(URL0 + "bekijk.html?taak=b1"); await app.waitForTimeout(600);
  if (!(await app.locator("#terugvak .spraakvak #terugtekst + [data-inspreek]").count())) fout("bekijk-tabblad: 🎤 bij het terugstuurbericht ontbreekt");
  if (pf.length) fout("bekijk-tabblad: fouten " + pf.join(" | "));
  await ctx.close();
}
// echte headless Chromium: wat kent hij zelf?
{
  const ctx = await context(1280, false), app = await ctx.newPage();
  await app.goto(URL0 + "#ai"); await app.waitForTimeout(500); await zetData(app); await app.reload(); await app.waitForTimeout(1000);
  // echte speechSynthesis (stemmen nog niet of niet geladen): de 🔊-knoppen moeten er toch staan
  const st = await app.evaluate(() => speechSynthesis.getVoices().length);
  if (!(await app.locator(".aiklaar [data-voorlees]").count()) || !(await app.locator('.aivragen [data-voorlees="alle"]').count())) fout(`echte Chromium (${st} stemmen geladen): 🔊 ontbreekt`);
  console.log("  (echte Chromium: stemmen geladen = " + st + ", SpeechRecognition = " + await app.evaluate(() => !!(window.SpeechRecognition || window.webkitSpeechRecognition)) + ", speechSynthesis = " + await app.evaluate(() => !!window.speechSynthesis) + ")");
  await ctx.close();
}
await browser.close();
console.log(fouten.length ? "✗ spraak-browsertest MISLUKT (" + fouten.length + ")" : "✓ spraak-browsertest geslaagd");
process.exit(fouten.length ? 1 : 0);
