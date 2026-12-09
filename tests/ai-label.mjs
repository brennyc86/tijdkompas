// Tijdkompas — browsertest (v185): eerlijk over AI (AI-verordening art. 50).
//  - label "AI (KI)" (v186) + machineleesbaar data-ai-gegenereerd bij alles wat een AI schreef: Vragen, Nieuwe berichten, Ter beoordeling,
//    'kan niet verder', laatste melding in de AI-lijst, taakvenster (actieblok, gesprek, logboek, deeltaken), bekijk-tabblad,
//    en bij taken die een AI-agent zelf aanmaakte;
//  - voorlezen zegt "Bericht van AI-agent <naam>";
//  - voettekst/instellingen/welkomstpagina: "Gemaakt met AI · AI-verklaring"; ai-verklaring.html bestaat, zonder scripts;
//  - de uitleg vóór de eerste AI-agent komt één keer (aiKoppelUitleg).
// Draai met:  cd tests && node ai-label.mjs   (geen webserver nodig)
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

// ai-verklaring.html: inhoud en geen scripts
{ const h = fs.readFileSync(ROOT + "ai-verklaring.html", "utf8");
  if (/<script/i.test(h) || !/Content-Security-Policy" content="default-src 'none'/.test(h)) fout("ai-verklaring.html: script of geen strikte CSP");
  for (const w of ["Claude Opus 5.5", "Gemini", "OpenRouter", "tijdkompas-agenda", "spraak", "github.com/brennyc86/tijdkompas/issues", "AI statement", "artikel 50"]) if (!h.includes(w)) fout("ai-verklaring.html mist: " + w);
  if (!fs.readFileSync(ROOT + "sw.js", "utf8").includes('"ai-verklaring.html"')) fout("sw.js: ai-verklaring.html niet in de schil"); }

const browser = await pw.chromium.launch({ executablePath: chrome });
async function context() {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
  await alsIngelogdeBrowser(ctx);
  await ctx.addInitScript(() => {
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
  d.projecten.push({ id: "pp", type: "project", titel: "Website", overzicht: lijst, status: "open", looptijd: "kort", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", links: [], gedeeldMet: [],
    ai: { aan: true, agent: "a-claude", status: "bezig", deeltaken: [], chat: [], log: [], opmerking: "" } });
  d.taken.push(
    t("bm", "Bericht zonder vraag", { chat: [{ id: "c1", t: iso(5), van: "ai", naam: "Claude", tekst: "Ik ben begonnen met de kop." }] }),
    t("bv", "Vraag over kleur", { chat: [{ id: "c2", t: iso(4), van: "ai", naam: "Claude", vraag: true, tekst: "Blauw of groen?" }] }),
    t("bk", "Ter beoordeling", { status: "beoordelen", deeltaken: [{ id: "d1", titel: "Kop bouwen", klaar: true }],
      log: [{ id: "l1", t: iso(3), door: "Claude", tekst: "Status: Ter beoordeling — Kop staat klaar. Testlink: https://test.voorbeeld.nl/x/" }],
      chat: [{ id: "c3", t: iso(6), van: "ai", naam: "Claude", tekst: "Ik ga eraan beginnen." }, { id: "c4", t: iso(5), van: "ik", tekst: "Top" }] }),
    t("bn", "Door Claude bedacht", { aan: false, agent: "", log: [{ id: "n1", t: iso(2), door: "Claude", tekst: "Aangemaakt door Claude" }] }, { project: "pp" }));
  d.aiWacht = { "a-claude": { soort: "anders", tekst: "Ik mis een wachtwoord", t: iso(1), naam: "Claude", taak: "bm" } };
  m.bewaar();
});
await app.reload(); await app.waitForTimeout(1300);

// 1. AI-scherm
const heeftLabel = (sel) => app.evaluate((sel) => [...document.querySelectorAll(sel)].map(e => !!e.querySelector(".aiv-badge") && e.querySelector(".aiv-badge").textContent === "AI (KI)"), sel);
for (const [naam, sel] of [["Vragen", ".aivragen .airij"], ["Nieuwe berichten", ".aiberichten .airij"], ["Ter beoordeling", ".aiklaar"], ["kan niet verder", ".aiwachtrij"]]) {
  const l = await heeftLabel(sel);
  if (!l.length) fout(`${naam}: niets in beeld (${sel})`); else if (!l.every(Boolean)) fout(`${naam}: geen AI-label`); else ok(`${naam}: label AI`);
}
const mach = await app.evaluate(() => ({
  vraag: document.querySelector('.aivragen .aitekst')?.dataset.aiGegenereerd, naam: document.querySelector('.aivragen .aitekst')?.dataset.aiNaam,
  label: document.querySelector('.aivragen .aiv-label')?.dataset.aiGegenereerd, ber: document.querySelector('.aiberichten .aitekst')?.dataset.aiGegenereerd,
  klaar: document.querySelector('.aiklaar .aitekst')?.dataset.aiGegenereerd }));
if (mach.vraag !== "ja" || mach.naam !== "Claude" || mach.label !== "ja" || mach.ber !== "ja" || mach.klaar !== "ja") fout("data-ai-gegenereerd ontbreekt: " + JSON.stringify(mach));
else ok("machineleesbaar data-ai-gegenereerd bij de AI-tekst");
// door AI aangemaakte taak: label in de rij (ergens op een lijst-/projectpagina)
await app.goto(URL0 + "#taken"); await app.waitForTimeout(800);
let gemaakt = await app.locator('.tag.aimaak[data-ai-gegenereerd="ja"]').count();
if (!gemaakt) { await app.goto(URL0 + "#projecten"); await app.waitForTimeout(800); gemaakt = await app.locator('.tag.aimaak[data-ai-gegenereerd="ja"]').count(); }
if (!gemaakt) fout("door AI aangemaakte taak zonder label"); else ok("door AI aangemaakte taak: label 'AI door Claude'");
// laatste melding in de lijst van de agent (AI-scherm)
await app.goto(URL0 + "#ai"); await app.waitForTimeout(800);
const laatst = await app.evaluate(() => [...document.querySelectorAll(".ailaatst")].map(e => e.dataset.aiGegenereerd === "ja" && !!e.querySelector(".aiv-badge")));
if (laatst.length && !laatst.every(Boolean)) fout("laatste melding van de agent zonder AI-label"); else if (laatst.length) ok("laatste melding van de agent: label AI");
// 2. voorlezen
await app.locator('.aivragen [data-voorlees^="v:"]').first().click(); await app.waitForTimeout(300);
const gezegd = await app.evaluate(() => window.__gezegd.join(" | "));
if (!/Bericht van AI-agent Claude: Blauw of groen\?/.test(gezegd)) fout("voorlezen zegt niet 'Bericht van AI-agent Claude': " + gezegd); else ok("voorlezen: 'Bericht van AI-agent Claude: …'");
// 3. taakvenster
await app.locator('[data-aiopen="bk"]').first().click(); await app.waitForTimeout(600);
const dlg = await app.evaluate(() => { const g = document.querySelector("#dlg");
  return { actie: !!g.querySelector(".aiactie .aiv-badge"), gesprek: [...g.querySelectorAll(".aibericht.vanai")].every(b => b.dataset.aiGegenereerd === "ja" && b.querySelector(".aiv-badge")),
           mij: [...g.querySelectorAll(".aibericht.vanmij")].every(b => !b.dataset.aiGegenereerd && !b.querySelector(".aiv-badge")),
           log: [...g.querySelectorAll(".ailogregel")].length > 0 && [...g.querySelectorAll(".ailogregel")].every(b => b.dataset.aiGegenereerd === "ja" && b.querySelector(".aiv-badge")),
           deel: g.querySelector("ul.aideel")?.dataset.aiGegenereerd === "ja" }; });
if (!dlg.actie || !dlg.gesprek || !dlg.mij || !dlg.log || !dlg.deel) fout("taakvenster: labels niet goed: " + JSON.stringify(dlg)); else ok("taakvenster: actieblok, gesprek, logboek en deeltaken met label; jouw berichten zonder");
await app.keyboard.press("Escape"); await app.waitForTimeout(300);
// 4. voettekst en instellingen
const voet = await app.locator("footer.aiv-voet a[href='ai-verklaring.html']").count();
if (!voet || !/Gemaakt met AI/.test(await app.locator("footer.aiv-voet").textContent())) fout("voettekst 'Gemaakt met AI · AI-verklaring' ontbreekt"); else ok("voettekst met AI-verklaring");
// 5. bekijk-tabblad: citaat van de agent met label
const bk = await ctx.newPage();
await bk.goto(URL0 + "bekijk.html?taak=bm"); await bk.waitForTimeout(1300);
const cit = await bk.evaluate(() => { const c = document.querySelector("#terugcitaat"); return { zicht: !c.hidden, badge: c.querySelector(".aiv-badge")?.textContent, ai: c.dataset.aiGegenereerd, sub: document.querySelector("#sub").textContent }; });
if (!cit.zicht || cit.badge !== "AI (KI)" || cit.ai !== "ja" || !/AI-agent Claude|Nieuw bericht van AI-agent/.test(cit.sub)) fout("bekijk-tabblad: " + JSON.stringify(cit)); else ok("bekijk-tabblad: citaat met label AI");
await bk.close();
// 6. eenmalige uitleg vóór de eerste AI-agent
const u = await app.evaluate(async () => {
  const a = await import("/js/app.js"), m = await import("/js/data.js"); const teksten = [];
  delete m.opslag.d.instellingen?.aiUitleg;
  const nee = a.aiKoppelUitleg((t) => { teksten.push(t); return false; });
  const ja = a.aiKoppelUitleg((t) => { teksten.push(t); return true; });
  const weer = a.aiKoppelUitleg((t) => { teksten.push(t); return false; });
  return { nee, ja, weer, n: teksten.length, tekst: teksten[0] || "", bewaard: !!JSON.parse(localStorage.getItem("tijdkompas_v1") || "{}").instellingen?.aiUitleg };
});
if (u.nee !== false || u.ja !== true || u.weer !== true || u.n !== 2 || !u.bewaard) fout("eenmalige uitleg: " + JSON.stringify({ ...u, tekst: undefined }));
else if (!/Je koppelt een AI/.test(u.tekst) || !/label AI/.test(u.tekst) || !/Gemini, OpenAI, Grok of OpenRouter/.test(u.tekst)) fout("uitlegtekst onvolledig");
else ok("uitleg vóór de eerste AI-agent: één keer (annuleren = niet koppelen), daarna niet meer");
// 7. welkomstpagina en instellingen (nieuwe bezoeker)
const ctx2 = await browser.newContext({ serviceWorkers: "block" });
await ctx2.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.host !== "tk.test") return r.abort();
  const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
  r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) }); });
const w = await ctx2.newPage(); await w.goto(URL0); await w.waitForTimeout(1200);
if (!(await w.locator(".welkomvoet a[href='ai-verklaring.html']").count())) fout("welkomstpagina: link AI-verklaring ontbreekt"); else ok("welkomstpagina: Gemaakt met AI · AI-verklaring");
await ctx2.close();
if (pagFout.length) fout("paginafouten: " + pagFout.join(" | "));
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ ai-label-test geslaagd");
process.exit(fouten.length ? 1 : 0);
