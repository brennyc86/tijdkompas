// Tijdkompas — browsertest (v187): alles wat een agent stuurde sinds jouw laatste bericht, en bestanden met datum + ● nieuw.
// Draai met:  cd tests && node sinds.mjs   (geen webserver nodig)
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = process.env.TK_URL || "https://tk.test/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };
const ok = (x) => console.log("  ✓ " + x);


const browser = await pw.chromium.launch({ executablePath: chrome });
async function context() {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
  await alsIngelogdeBrowser(ctx);
  await ctx.addInitScript(() => {
    // v190: window.open vastleggen (bestand openen: eerst een leeg venster bij de klik, daarna het bestand erin)
    window.__open = []; window.open = (u, n) => { const w = { u, n, dicht: false, document: { title: "", body: { style: {}, textContent: "" } }, location: { replace(x) { w.naar = x; } }, close() { w.dicht = true; } }; window.__open.push(w); return w; };
    window.__gezegd = [];
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speaking: false, getVoices: () => [{ name: "NL", lang: "nl-NL", localService: true }],
      speak(u) { window.__gezegd.push(u.text); }, cancel() {}, resume() {}, addEventListener() {} } });
  });
  if (!process.env.TK_URL) await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host === "test.voorbeeld.nl") return r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><h1>Test</h1>" });
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  return ctx;
}
const ctx = await context(), app = await ctx.newPage();
const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
await app.goto(URL0 + "#ai"); await app.waitForTimeout(800);
await app.evaluate(async () => {
  const m = await import("/js/data.js");
  m.opslag.demo();
  const d = m.opslag.d, lijst = d.overzichten[0].id, nu = Date.now(), iso = (min) => new Date(nu - min * 6e4).toISOString();
  d.aiToegang = [{ aid: "a-claude", naam: "Claude" }];
  const t = (id, titel, ai, extra = {}) => ({ id, type: "taak", titel, overzicht: lijst, status: "open", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 30, werkelijk: 0, links: [], gedeeldMet: [], wie: [],
    ai: { aan: true, agent: "a-claude", status: "bezig", deeltaken: [], chat: [], log: [], opmerking: "", ...ai }, ...extra });
  const b = (id, naam, min, van = "ai") => ({ id, naam, grootte: 2048, type: "application/pdf", van, door: van === "ai" ? "Claude" : "", tijd: iso(min) });
  d.taken.push(
    t("s1", "Twee berichten sinds jouw laatste", {
      chat: [{ id: "c0", t: iso(30), van: "ai", naam: "Claude", tekst: "OUD bericht van voor jouw antwoord" }, { id: "c1", t: iso(20), van: "ik", tekst: "Ga je gang" },
             { id: "c2", t: iso(10), van: "ai", naam: "Claude", tekst: "Eerste nieuwe bericht" }, { id: "c3", t: iso(5), van: "ai", naam: "Claude", tekst: "Tweede nieuwe bericht" }],
      log: [{ id: "l0", t: iso(28), door: "Claude", tekst: "Oude toelichting" }, { id: "l1", t: iso(8), door: "Claude", tekst: "Status: Bezig — Kop staat klaar" },
            { id: "l2", t: iso(6), door: "Claude", tekst: "Live gezet: https://tijdkompas.nl/" }, { id: "l3", t: iso(7), door: "jij", tekst: "Jouw eigen regel" }] },
      { bestanden: [b("boud00001", "oud-ontwerp.pdf", 25), b("bnieuw0001", "nieuw-ontwerp.pdf", 7), b("bik000001", "mijn-schets.pdf", 4, "ik")] }),
    t("s2", "Vraag met eerder bericht", { chat: [{ id: "v1", t: iso(9), van: "ai", naam: "Claude", tekst: "Ik heb twee opties uitgewerkt." }, { id: "v2", t: iso(3), van: "ai", naam: "Claude", vraag: true, tekst: "Welke kies je?" }] }));
  m.bewaar();
});
await app.reload(); await app.waitForTimeout(1300);

// 1. AI-overzicht: Nieuwe berichten toont alles sinds jouw laatste bericht, licht gescheiden, elk met label
const kaart = await app.evaluate(() => { const r = [...document.querySelectorAll(".aiberichten .airij")].find(e => e.querySelector('[data-aiopen="s1"]')); if (!r) return null;
  return { delen: [...r.querySelectorAll(".aisinds")].map(e => ({ tekst: e.textContent.replace(/\s+/g, " ").trim(), label: !!e.querySelector(".aiv-badge") && e.dataset.aiGegenereerd === "ja" })), alles: r.textContent }; });
if (!kaart) fout("Nieuwe berichten: taak s1 niet in beeld");
else {
  const t = kaart.delen.map(x => x.tekst).join(" | ");
  if (kaart.delen.length !== 4) fout(`Nieuwe berichten: verwacht 4 delen (2 berichten, toelichting, bestand), kreeg ${kaart.delen.length}: ${t}`);
  else if (!/Eerste nieuwe bericht/.test(t) || !/Tweede nieuwe bericht/.test(t) || !/Kop staat klaar/.test(t) || !/nieuw-ontwerp\.pdf.*● nieuw/.test(t)) fout("Nieuwe berichten: inhoud mist iets: " + t);
  else if (/OUD bericht|Oude toelichting|Live gezet|oud-ontwerp|mijn-schets|Jouw eigen regel|Status:/.test(kaart.alles)) fout("Nieuwe berichten: toont iets van vóór jouw bericht, 'Live gezet' of een status: " + t);
  else if (!kaart.delen.every(x => x.label)) fout("Nieuwe berichten: niet elk deel heeft het label AI (KI)");
  else if (t.indexOf("Eerste") > t.indexOf("Kop staat") || t.indexOf("nieuw-ontwerp") > t.indexOf("Tweede")) fout("Nieuwe berichten: volgorde niet oudste eerst: " + t);
  else ok("Nieuwe berichten: alle 2 berichten + toelichting + nieuw bestand sinds jouw laatste bericht, elk met label, zonder 'Live gezet'");
}
const vr = await app.evaluate(() => { const r = [...document.querySelectorAll(".aivragen .airij")].find(e => e.querySelector('[data-aiopen="s2"]')); return r ? r.querySelectorAll(".aisinds").length + "|" + r.textContent : ""; });
if (!/^2\|/.test(vr) || !/twee opties/.test(vr) || !/Welke kies je/.test(vr)) fout("Vragen: niet beide berichten in beeld: " + vr.slice(0, 200)); else ok("Vragen: ook het bericht vóór de vraag staat erbij");
// lijntje tussen de delen
const lijn = await app.evaluate(() => getComputedStyle(document.querySelectorAll(".aiberichten .aisinds")[1]).borderTopWidth);
if (lijn !== "1px") fout("geen dun lijntje tussen de berichten: " + lijn); else ok("dun lijntje tussen de berichten");

if (process.env.TK_SHOT) await app.locator(".aiberichten").screenshot({ path: process.env.TK_SHOT });
// 2b. v190: de bestandsnaam werkt overal hetzelfde (AI-overzicht, taakpaneel bovenin, onderaan): opent het bestand, niet de taak.
// Zonder echte inlog lukt de link niet; we kijken of de klik bij het openen uitkomt (venster bij de klik, daarna netjes dicht + melding).
const klikBestand = async (sel, wat) => {
  await app.evaluate(() => { window.__open.length = 0; });
  await app.locator(sel).first().click(); await app.waitForTimeout(600);
  const r = await app.evaluate(() => ({ open: window.__open.map(w => ({ u: w.u, dicht: w.dicht, titel: w.document.title })), toast: document.querySelector("#toast")?.textContent || document.querySelector(".toast")?.textContent || "", dlgTitel: document.querySelector("#dlg[open] input[name=titel]")?.value || "" }));
  if (r.open.length !== 1 || r.open[0].u !== "" || r.open[0].titel !== "nieuw-ontwerp.pdf" || !r.open[0].dicht) fout(`${wat}: geen nieuw venster bij de klik (of niet dicht na de fout): ` + JSON.stringify(r));
  else if (!/Log eerst in|doorgeefluik|inlog/i.test(r.toast)) fout(`${wat}: geen melding na mislukte link: ` + JSON.stringify(r));
  else ok(`${wat}: de bestandsnaam opent het bestand (nieuw tabblad bij de klik)`);
  return r;
};
const r0 = await klikBestand('.aiberichten .aisindsbestand [data-bestandopen="bnieuw0001"]', "AI-overzicht");
if (r0.dlgTitel) fout("AI-overzicht: klik op het bestand opende de taak");
// 2. taakvenster: datum + tijd bij elk bestand, ● nieuw alleen bij het bestand van de agent na jouw laatste bericht
await app.locator('[data-aiopen="s1"]').first().click(); await app.waitForTimeout(700);
const rijen = await app.evaluate(() => [...document.querySelectorAll("#dlg .bestandrij")].map(r => ({ naam: r.querySelector("[data-bestandopen]")?.textContent, nieuw: !!r.querySelector(".bestandnieuw"), tekst: r.textContent.replace(/\s+/g, " ") })));
const rij = (n) => rijen.find(r => r.naam === n) || {};
if (rijen.length !== 3) fout("taakvenster: verwacht 3 bestanden, kreeg " + rijen.length);
else if (!rij("nieuw-ontwerp.pdf").nieuw || rij("oud-ontwerp.pdf").nieuw || rij("mijn-schets.pdf").nieuw) fout("taakvenster: ● nieuw klopt niet: " + JSON.stringify(rijen));
else if (!rijen.every(r => /(vandaag|gisteren|[a-z]+ \d+[- ]).*\d\d:\d\d/.test(r.tekst))) fout("taakvenster: datum en tijd ontbreken: " + JSON.stringify(rijen.map(r => r.tekst)));
else ok("taakvenster: elk bestand met datum en tijd; ● nieuw alleen bij het nieuwe bestand van de agent");
const paneel = await app.evaluate(() => document.querySelector("#dlg .aiberichtnieuw")?.querySelectorAll(".aisinds").length || 0);
await klikBestand('#dlg .aiberichtnieuw [data-bestandopen="bnieuw0001"]', "taakpaneel bovenin");
await klikBestand('#dlg .bestandrij [data-bestandopen="bnieuw0001"]:not([data-bestanddl])', "onderaan in de taak");
await app.evaluate(() => { window.__open.length = 0; });
await app.locator('#dlg .bestandrij [data-bestandopen="bnieuw0001"][data-bestanddl]').click(); await app.waitForTimeout(500);
if (await app.evaluate(() => window.__open.length)) fout("⬇ downloaden opent toch een (leeg) tabblad"); else ok("⬇ downloaden: geen leeg tabblad");

if (paneel !== 4) fout("taakvenster: paneel 'Nieuw bericht' toont niet alles sinds jouw laatste bericht (" + paneel + ")"); else ok("taakvenster: paneel 'Nieuw bericht' toont alles sinds jouw laatste bericht");
await app.keyboard.press("Escape"); await app.waitForTimeout(300);

// 3. bekijk-tabblad
const bk = await ctx.newPage();
await bk.goto(URL0 + "bekijk.html?taak=s2"); await bk.waitForTimeout(1300);
const cit = await bk.evaluate(() => { const c = document.querySelector("#terugcitaat"); return { zicht: !c.hidden, n: c.querySelectorAll(".bsinds").length, label: [...c.querySelectorAll(".bsinds")].every(r => r.dataset.aiGegenereerd === "ja" && r.querySelector(".aiv-badge")), tekst: c.textContent }; });
if (!cit.zicht || cit.n !== 2 || !cit.label || !/twee opties/.test(cit.tekst)) fout("bekijk-tabblad: " + JSON.stringify(cit)); else ok("bekijk-tabblad: beide berichten sinds jouw laatste bericht, elk met label");
await bk.close();
// v190: in het bekijk-tabblad is het bestand ook klikbaar (het open Tijdkompas-tabblad vraagt de link op)
const bk2 = await ctx.newPage();
await bk2.goto(URL0 + "bekijk.html?taak=s1"); await bk2.waitForTimeout(1300);
await bk2.locator("#terug").click(); await bk2.waitForTimeout(400);   // het reageervak (met wat de agent stuurde) openen
const kb = bk2.locator('#terugcitaat .bsinds button.linkknop');
if (!(await kb.count())) fout("bekijk-tabblad: bestand niet klikbaar");
else {
  await kb.first().click(); await bk2.waitForTimeout(1500);
  const rb = await bk2.evaluate(() => ({ open: window.__open.map(w => ({ u: w.u, dicht: w.dicht })), melding: document.querySelector("#melding")?.textContent || "" }));
  if (rb.open.length !== 1 || !rb.open[0].dicht || !/Log eerst in|doorgeefluik|inlog/i.test(rb.melding)) fout("bekijk-tabblad: bestand openen loopt niet via Tijdkompas: " + JSON.stringify(rb));
  else ok("bekijk-tabblad: bestand klikbaar; Tijdkompas-tabblad haalt de link op (zonder inlog: nette melding)");
}
await bk2.close();
// 4. v187: Google-venster dicht of tegengehouden → begrijpelijke uitleg (geen kale "Venster gesloten"), met het soort fout erbij
const gv = await app.evaluate(async () => {
  const k = await import("/js/koppeling.js");
  const lang = k.gVensterFout({ type: "popup_closed" }, Date.now() - 10000, "x"), kort = k.gVensterFout({ type: "popup_closed" }, Date.now(), "x");
  const tegen = k.gVensterFout({ type: "popup_failed_to_open" }, Date.now(), "x"), anders = k.gVensterFout({ type: "unknown", message: "Iets anders" }, 0, "x");
  return { lang: lang.message, lv: lang.venster, kort: kort.message, tegen: tegen.message, anders: anders.message, av: anders.venster };
});
if (!/^Venster gesloten voordat Google klaar was\. Probeer het opnieuw/.test(gv.lang) || gv.lv !== "popup_closed") fout("Google-venster zelf gesloten: " + JSON.stringify(gv));
else if (!/meteen weer dicht.*Sta pop-ups toe voor tk\.test/.test(gv.kort) || !/hield het Google-venster tegen.*tk\.test/.test(gv.tegen)) fout("Google-venster meteen dicht/tegengehouden: " + JSON.stringify(gv));
else if (gv.anders !== "Iets anders" || gv.av !== "unknown") fout("andere Google-fout: " + JSON.stringify(gv));
else ok("Google-venster: zelf gesloten, meteen dicht of tegengehouden geven elk een eigen uitleg");
const src = fs.readFileSync(ROOT + "js/app.js", "utf8");
if (!/e\?\.venster \? toast\("🔒 Blijvend verbinden: " \+ e\.message, \{ label: "Opnieuw proberen", f: doe \}\)/.test(src)) fout("Blijvend verbinden: venster dicht geeft geen uitleg met 'Opnieuw proberen'");
else ok("Blijvend verbinden: venster dicht = uitleg met 'Opnieuw proberen' (geen ⚠️-storing of fouttaak)");
if (pagFout.length) fout("paginafouten: " + pagFout.join(" | "));
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ sinds-test geslaagd");
process.exit(fouten.length ? 1 : 0);
