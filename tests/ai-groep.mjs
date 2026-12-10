// Tijdkompas — browsertest (v188): AI-scherm per project, projectknopjes aan/uit (gesynchroniseerd via instellingen) en dempen van taken ter beoordeling.
// Draai met:  cd tests && node ai-groep.mjs   (geen webserver nodig)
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
  const pr = (id, titel) => ({ id, type: "project", titel, overzicht: lijst, status: "open", looptijd: "kort", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", links: [], gedeeldMet: [],
    ai: { aan: true, agent: "a-claude", status: "bezig", deeltaken: [], chat: [], log: [], opmerking: "" } });
  d.projecten.push(pr("pw", "Website"), pr("pa", "App"), pr("pl", "Leeg project"), { ...pr("pg", "Gewoon project"), ai: undefined });
  // v189: 'Leeg project' heeft niets op het AI-scherm (alles af) → geen knopje; 'Gewoon project' is geen AI-project, met één AI-taak erin
  d.taken.push(t("lk", "Al af", { status: "open" }, { project: "pl", status: "klaar" }), t("g1", "Gewone AI-taak", { status: "beoordelen", agent: "a-claude" }, { project: "pg" }));
  d.taken.push(
    t("w1", "Kop bouwen", { status: "beoordelen", log: [{ id: "l1", t: iso(9), door: "Claude", tekst: "Kop staat klaar" }] }, { project: "pw" }),
    t("w2", "Kleur kiezen", { chat: [{ id: "c1", t: iso(8), van: "ai", naam: "Claude", vraag: true, tekst: "Blauw of groen?" }] }, { project: "pw" }),
    t("a1", "Inlogscherm", { status: "beoordelen", log: [{ id: "l2", t: iso(7), door: "Claude", tekst: "Inlog staat klaar" }] }, { project: "pa" }),
    t("l1", "Losse klus", { chat: [{ id: "c2", t: iso(6), van: "ai", naam: "Claude", tekst: "Losse klus is begonnen" }] }));
  m.bewaar();
});
await app.reload(); await app.waitForTimeout(1300);
const stand = () => app.evaluate(() => ({
  klaarKop: [...document.querySelectorAll(".aibeoordeel:not(.aivragen):not(.aiberichten) .aiprojkop")].map(e => e.textContent.replace(/\s+/g, " ").trim()),
  klaar: [...document.querySelectorAll(".aiklaar")].map(e => e.dataset.id),
  vragen: [...document.querySelectorAll(".aivragen [data-aiopen]")].map(e => e.dataset.aiopen),
  berichten: [...document.querySelectorAll(".aiberichten [data-aiopen]")].map(e => e.dataset.aiopen),
  chips: [...document.querySelectorAll(".aiprojchips .chip")].map(e => e.textContent.trim() + (e.classList.contains("aan") ? "+" : "-")),
  teller: document.querySelector("#nav a[data-v='ai'] .navteller")?.textContent || "",
  uit: JSON.parse(localStorage.getItem("tijdkompas_v1") || "{}").instellingen?.aiProjUit || [],
  vink: document.querySelector(".aigedemptvink")?.textContent.trim() || "" }));
// 1. gegroepeerd per project
if (process.env.TK_SHOT) await app.screenshot({ path: process.env.TK_SHOT, fullPage: true });
// v191: knoppen bij 'ter beoordeling' rechts uitgelijnd in één rij met ruimte ertussen; 🔇 Dempen als laatste (rechts), na een scheiding.
// Smal scherm: niet onder elkaar maar horizontaal scrollen; begint met Goedkeuren in beeld (Dempen mag buiten beeld vallen).
for (const breed of [1280, 390]) {
  await app.setViewportSize({ width: breed, height: 900 }); await app.waitForTimeout(300);
  const k = await app.evaluate(() => {
    const rij = document.querySelector(".aiklaar .aiknoppen");
    if (!rij) return null;
    const r = rij.getBoundingClientRect();
    return { knoppen: [...rij.querySelectorAll(".knop")].map(b => ({ t: b.textContent.trim(), r: b.getBoundingClientRect().toJSON() })), scheid: !!rij.querySelector(".aiknopscheid + .aidemp"),
             links: r.left, rechts: r.right, scrollLeft: rij.scrollLeft, past: rij.scrollWidth <= rij.clientWidth + 1, overflow: getComputedStyle(rij).overflowX };
  });
  if (!k) { fout(`${breed}px: geen knoppenrij bij ter beoordeling`); continue; }
  const goed = k.knoppen.find(x => /Goedkeuren/.test(x.t)), laatste = k.knoppen.at(-1);
  const gaten = k.knoppen.slice(1).map((x, i) => x.r.left - k.knoppen[i].r.right);
  const eenRij = k.knoppen.every(x => Math.abs(x.r.top - k.knoppen[0].r.top) < 4);
  if (!/Dempen/.test(laatste?.t || "") || !k.scheid) fout(`${breed}px: Dempen niet als laatste na de scheiding: ` + JSON.stringify(k.knoppen.map(x => x.t)));
  else if (!eenRij) fout(`${breed}px: knoppen niet in één rij: ` + JSON.stringify(k.knoppen.map(x => x.r.top)));
  else if (gaten.some(g => g < 12)) fout(`${breed}px: knoppen te dicht op elkaar: ` + JSON.stringify(gaten));
  else if (k.past && (Math.abs(laatste.r.right - k.rechts) > 3 || k.knoppen[0].r.left - k.links < 20)) fout(`${breed}px: knoppen niet rechts uitgelijnd: ` + JSON.stringify({ eerste: k.knoppen[0].r.left, laatste: laatste.r.right, rij: [k.links, k.rechts] }));
  else if (!k.past && (k.overflow !== "auto" || k.scrollLeft !== 0 || !goed || goed.r.left < k.links - 1 || goed.r.right > k.rechts + 1)) fout(`${breed}px: smal scherm: niet scrollbaar of Goedkeuren niet in beeld: ` + JSON.stringify({ k, goed: goed?.r }));
  else ok(`${breed}px: ${k.past ? "rechts uitgelijnd" : "één rij, horizontaal scrollen, Goedkeuren in beeld"}; ≥ 12 px ertussen; 🔇 Dempen als laatste na de scheiding`);
  if (process.env.TK_SHOTS) await app.locator(".aiklaar").first().screenshot({ path: `${process.env.TK_SHOTS}/tk-knoppen-${breed}.png` });
}
await app.setViewportSize({ width: 1280, height: 900 }); await app.waitForTimeout(300);
let s = await stand();
if (s.klaarKop.length !== 3 || !/App 1 ＋$/.test(s.klaarKop[0]) || !/Gewoon project 1 ＋$/.test(s.klaarKop[1]) || !/Website 1 ＋$/.test(s.klaarKop[2])) fout("Ter beoordeling niet per project (App, Gewoon project, Website), met ＋: " + JSON.stringify(s.klaarKop));
else ok("Ter beoordeling per project, alfabetisch: " + s.klaarKop.join(" / "));
const kopVoor = await app.evaluate(() => { const k = document.querySelector('.aivragen [data-aiprojkop="pw"]'), r = document.querySelector('.aivragen [data-aiopen="w2"]'); return !!(k && r && (k.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING)); });
if (!kopVoor) fout("Vragen: geen projectkopje boven de vraag"); else ok("Vragen: onder het kopje van hun project");
// 2. projectknopjes
if (s.chips.length !== 5 || !/App\+$/.test(s.chips[0]) || !/Gewoon project\+$/.test(s.chips[1]) || !/Website\+$/.test(s.chips[2]) || s.chips[3] !== "Losse taken+" || s.chips[4] !== "Alles uit-" || s.chips.some(c => /Leeg project/.test(c))) fout("projectknopjes: " + JSON.stringify(s.chips)); else ok("projectknopjes bovenaan: " + s.chips.join(", "));
await app.locator('.aiprojchips [data-w="pw"]').click(); await app.waitForTimeout(400);
s = await stand();
if (s.klaar.includes("w1") || s.vragen.includes("w2") || !s.klaar.includes("a1") || !s.berichten.includes("l1") || !s.uit.includes("pw")) fout("Website uitzetten: " + JSON.stringify(s));
else ok("Website uit: zijn taken weg uit Ter beoordeling en Vragen, App en losse taken blijven; keuze in instellingen.aiProjUit");
await app.reload(); await app.waitForTimeout(1200); s = await stand();
if (s.klaar.includes("w1") || !s.chips.some(c => /Website-$/.test(c))) fout("keuze niet onthouden na herladen: " + JSON.stringify(s.chips)); else ok("keuze onthouden na herladen");
if (!s.chips.includes("Alles aan-")) fout("met iets uit hoort de knop 'Alles aan' te zijn: " + JSON.stringify(s.chips));
await app.locator('.aiprojchips [data-actie="aiProjAlles"]').click(); await app.waitForTimeout(400); s = await stand();
if (!s.klaar.includes("w1") || s.uit.length || !s.chips.includes("Alles uit-")) fout("Alles aan: " + JSON.stringify(s)); else ok("Alles aan zet alles weer aan; knop wordt 'Alles uit'");
await app.locator('.aiprojchips [data-actie="aiProjAlles"]').click(); await app.waitForTimeout(400); s = await stand();
if (s.klaar.length || s.vragen.length || s.berichten.length || !s.chips.includes("Alles aan-") || s.chips.filter(c => /-$/.test(c) && !/^Alles/.test(c)).length !== 4) fout("Alles uit: " + JSON.stringify(s)); else ok("Alles uit verbergt alles; knop wordt 'Alles aan'");
await app.locator('.aiprojchips [data-actie="aiProjAlles"]').click(); await app.waitForTimeout(400);
// v189: ＋ bij de projectkop opent een nieuwe taak in dat project (AI-project: hoort vanzelf bij de agent; gewoon project: agent voorgekozen)
for (const [pid, verwacht] of [["pw", "ai-project"], ["pg", "a-claude"]]) {
  await app.locator(`.aiprojkop[data-aiprojkop="${pid}"] [data-aitaakin]`).first().click(); await app.waitForTimeout(500);
  const ed = await app.evaluate(() => { const g = document.querySelector("#dlg[open]"); if (!g) return null;
    const sel = g.querySelector("select[name=project], [data-veld=project] select, select#project"); return { open: true, tekst: g.textContent.slice(0, 4000), agentAan: [...g.querySelectorAll("button[data-aiagent]")].find(b => /accent/.test(b.getAttribute("style") || ""))?.textContent || "" }; });
  if (!ed) { fout("＋ bij " + pid + ": geen venster"); continue; }
  const titel = pid === "pw" ? "Website" : "Gewoon project";
  if (!ed.tekst.includes(titel)) fout(`＋ bij ${pid}: project niet voorgekozen`);
  else {
    // opslaan en kijken wat er echt is aangemaakt
    await app.fill('#dlg[open] input[name="titel"]', "Via plus " + pid);
    await app.locator('#dlg[open] button[value="ok"]').first().click(); await app.waitForTimeout(700);
    const nt = await app.evaluate((pid) => (JSON.parse(localStorage.getItem("tijdkompas_v1") || "{}").taken || []).find(t => t.titel === "Via plus " + pid), pid);
    if (!nt || nt.project !== pid) fout(`＋ bij ${pid}: taak niet in het project opgeslagen: ` + JSON.stringify(nt && { project: nt.project }));
    else if (verwacht === "a-claude" && !(nt.ai?.aan && nt.ai.agent === "a-claude")) fout(`＋ bij ${pid}: geen AI-taak voor Claude: ` + JSON.stringify(nt.ai));
    else ok(`＋ bij ${titel}: nieuwe taak in dat project${verwacht === "a-claude" ? ", meteen voor agent Claude" : " (AI-project: hoort vanzelf bij de agent)"}`);
  }
  if (await app.locator("#dlg[open]").count()) { await app.keyboard.press("Escape"); await app.waitForTimeout(300); }
}
// 3. dempen
const voor = Number(s.teller || 0);
await app.locator('.aiklaar[data-id="a1"] [data-actie="aiDemp"]').click(); await app.waitForTimeout(400); s = await stand();
if (s.klaar.includes("a1") || !/1 gedempte taak tonen/.test(s.vink) || Number(s.teller || 0) !== voor - 1) fout("dempen: " + JSON.stringify({ ...s, voor }));
else ok("dempen: taak weg uit Ter beoordeling, vinkje '1 gedempte taak tonen', teller " + voor + " → " + s.teller);
const opgeslagen = await app.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("tijdkompas_v1") || "{}").instellingen?.aiGedempt || {}));
if (!opgeslagen.includes("a1")) fout("dempen niet in instellingen.aiGedempt"); else ok("gedempt in instellingen.aiGedempt (gaat mee naar je andere apparaten)");
await app.locator(".aigedemptvink input").check(); await app.waitForTimeout(400); s = await stand();
const weer = await app.locator('.aiklaar[data-id="a1"] [data-actie="aiDemp"]').textContent().catch(() => "");
if (!s.klaar.includes("a1") || !/Weer tonen/.test(weer)) fout("gedempte tonen: " + JSON.stringify(s) + " " + weer); else ok("vinkje: gedempte taak weer in beeld, met 🔔 Weer tonen");
await app.locator(".aigedemptvink input").uncheck(); await app.waitForTimeout(300);
// nieuw bericht van de agent na het dempen: komt vanzelf terug
await app.evaluate(async () => { const m = await import("/js/data.js"); const x = m.opslag.d.taken.find(t => t.id === "a1");
  x.ai.chat = [...(x.ai.chat || []), { id: "cn", t: new Date(Date.now() + 1000).toISOString(), van: "ai", naam: "Claude", tekst: "Nog één ding: test ook op je telefoon" }]; m.bewaar(); });
await app.waitForTimeout(600); s = await stand();
if (!s.klaar.includes("a1") || Number(s.teller || 0) < voor) fout("nieuw bericht na dempen: taak niet terug: " + JSON.stringify(s)); else ok("nieuw bericht van de agent: gedempte taak komt vanzelf terug en telt weer mee");
// 4. ontsmetten
const ont = await app.evaluate(async () => { const v = await import("/js/veilig.js"); const n = { instellingen: { aiProjUit: ["pw", "-", "<x>", 3], aiGedempt: { a1: "2026-12-09T10:00:00Z", "b<": "x", c: 5, d: "geen datum" } } }; v.ontsmet(n); return n.instellingen; });
if (JSON.stringify(ont.aiProjUit) !== '["pw","-"]' || JSON.stringify(Object.keys(ont.aiGedempt)) !== '["a1"]') fout("ontsmetten: " + JSON.stringify(ont)); else ok("ontsmetten: alleen geldige projecten en gedempte taken blijven over");
if (pagFout.length) fout("paginafouten: " + pagFout.join(" | "));
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ ai-groep-test geslaagd");
process.exit(fouten.length ? 1 : 0);
