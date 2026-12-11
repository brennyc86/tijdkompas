// Tijdkompas — veiligheidstest: geen code van anderen in de pagina (XSS), geen ongecontroleerde scripts.
// Draai met:  cd tests && npm install && node veiligheid.mjs
//
// 1. Statisch: CSP aanwezig en streng, geen inline event-handlers, MSAL-bestand hoort bij de SRI-hash.
// 2. Dynamisch: de app krijgt "vijandige" gegevens (zoals een kwaadwillende in een gedeelde lijst zou kunnen schrijven)
//    en elk scherm, elke instellingen-tab en elk venster wordt getekend. Daarna mag er nergens een element, attribuut
//    of link uit die gegevens in de pagina staan.
import { parseHTML } from "linkedom";
import fs from "fs";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [];
const fout = (x) => { fouten.push(x); };

// ---------- 1. statisch ----------
const html = fs.readFileSync(ROOT + "/index.html", "utf8");
const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] || "";
if (!csp) fout("index.html: geen Content-Security-Policy");
const scriptSrc = csp.match(/script-src([^;]*)/)?.[1] || "";
if (!scriptSrc) fout("CSP: geen script-src");
if (/unsafe-inline|unsafe-eval|\*|data:|http:/.test(scriptSrc)) fout("CSP: script-src is te ruim: " + scriptSrc);
if (!/object-src 'none'/.test(csp)) fout("CSP: object-src 'none' ontbreekt");
// T6: Google Identity Services alleen als exact script (geen hele accounts.google.com)
if (/https:\/\/accounts\.google\.com(?!\/gsi\/client)(\s|;|$)/.test(scriptSrc)) fout("CSP: script-src staat heel accounts.google.com toe (alleen /gsi/client nodig)");
// T6: niet starten in een frame van een andere site; kader.js als allereerste import
{ const app = fs.readFileSync(ROOT + "/js/app.js", "utf8"), kader = fs.readFileSync(ROOT + "/js/kader.js", "utf8");
  if (app.match(/^import [^;]*;/m)?.[0] !== 'import "./kader.js";') fout("app.js: kader.js (framecontrole) is niet de eerste import");
  if (!/window\.top !== window\.self/.test(kader) || !/throw new Error/.test(kader) || !/target = "_top"/.test(kader)) fout("kader.js: framecontrole of link naar een eigen venster ontbreekt");
  if (!fs.readFileSync(ROOT + "/sw.js", "utf8").includes('"js/kader.js"')) fout("sw.js: kader.js niet in de schil (offline)"); }
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) fout("index.html: inline <script>");
// Bekijk-tabblad (v166): eigen CSP zonder netwerk, geen inline scripts, niet in een frame van een andere site, frame in een sandbox zonder referrer
{ const bh = fs.readFileSync(ROOT + "/bekijk.html", "utf8"), bcsp = bh.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] || "";
  const bjs = fs.readFileSync(ROOT + "/js/bekijk.js", "utf8");
  if (!/script-src 'self';/.test(bcsp) || !/connect-src 'self';/.test(bcsp) || !/object-src 'none'/.test(bcsp) || !/frame-src https:;/.test(bcsp)) fout("bekijk.html: CSP te ruim of onvolledig: " + bcsp);
  if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(bh)) fout("bekijk.html: inline <script>");
  if (bjs.match(/^import [^;]*;/m)?.[0] !== 'import "./kader.js";') fout("bekijk.js: kader.js (framecontrole) is niet de eerste import");
  if (!/sandbox="[^"]*allow-scripts/.test(bh) || /allow-top-navigation/.test(bh) || !/referrerpolicy="no-referrer"/.test(bh)) fout("bekijk.html: frame zonder sandbox/no-referrer of met top-navigatie");
  if (/innerHTML|insertAdjacentHTML|outerHTML/.test(bjs)) fout("bekijk.js: gebruikt innerHTML (tekst van buiten hoort er als tekst in)");
  if (/initializeApp|firestore|cloud\.js|bewaar\(/.test(bjs)) fout("bekijk.js: eigen cloudverbinding of opslag (moet via het open Tijdkompas-tabblad)"); }
for (const f of fs.readdirSync(ROOT + "/js").filter(f => f.endsWith(".js"))) {
  const s = fs.readFileSync(ROOT + "/js/" + f, "utf8");
  const m = s.match(/<[a-z][^<>`]*\son[a-z]+=["'\\$]/i);
  if (m) fout(`js/${f}: inline event-handler in HTML: ${m[0].slice(0, 80)}`);
  if (/https:\/\/cdn\.jsdelivr|unpkg\.com|cdnjs/.test(s)) fout(`js/${f}: laadt code van een openbare CDN`);
}
const kop = fs.readFileSync(ROOT + "/js/koppeling.js", "utf8");
const sri = kop.match(/MSAL_SRI = "(sha384-[^"]+)"/)?.[1];
const msalPad = kop.match(/new URL\("(vendor\/[^"]+)"/)?.[1];
if (!sri || !msalPad) fout("koppeling.js: MSAL zonder vaste hash (SRI)");
else {
  const echt = "sha384-" + crypto.createHash("sha384").update(fs.readFileSync(ROOT + "/js/" + msalPad)).digest("base64");
  if (echt !== sri) fout(`MSAL-bestand past niet bij de hash: ${echt} ≠ ${sri}`);
}

// Service worker: nooit foutpagina's of doorverwijzingen in de cache
const sw = fs.readFileSync(ROOT + "/sw.js", "utf8");
if (!/r\.ok && r\.type === "basic"/.test(sw)) fout("sw.js: bewaart ook mislukte antwoorden in de cache");
// Doorgeefluik: niets bewaren, alleen Tijdkompas zelf
const wk = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8").replace(/\/\/.*$/gm, "");
if (/cacheTtl|max-age=[1-9]/.test(wk)) fout("doorgeefluik: agenda's worden tijdelijk bewaard (cache)");
if (!/no-store/.test(wk)) fout("doorgeefluik: geen Cache-Control: no-store");
if (!/HERKOMST\.includes\(origin\)\)\s*return new Response\("Niet toegestaan", \{ status: 403/.test(wk)) fout("doorgeefluik: beantwoordt ook andere sites");
// Firestore-regels: uitnodigingen en koppelcodes alleen met een gecontroleerd e-mailadres
const regels = fs.readFileSync(ROOT + "/firestore.rules", "utf8");
for (const f of ["uitgenodigd", "muitgenodigd"]) if (!new RegExp(`function ${f}\\(\\) \\{[^}]*geverifieerd\\(\\)`).test(regels)) fout(`firestore.rules: ${f}() controleert het e-mailadres niet`);
if (!/email_verified/.test(regels)) fout("firestore.rules: email_verified wordt nergens gecontroleerd");
if (/hasOnly\(\['uid', 'email', 'naam'/.test(regels)) fout("firestore.rules: koppelcode met zelfgekozen naam");
// Abonneer-link: alleen op te halen met de lange sleutel, nooit op te sommen; het doorgeefluik haalt hem alleen uit Firestore
if (!/match \/feeds\/\{sleutel\} \{[\s\S]*?allow list: if false;/.test(regels)) fout("firestore.rules: feeds zijn op te sommen");
if (!/sleutel\.matches\('\^\[A-Za-z0-9_-\]\{32,64\}\$'\)/.test(regels)) fout("firestore.rules: feed-sleutel niet lang genoeg afgedwongen");
if (!/const FEED = \/\^\\\/feed\\\/\(\[A-Za-z0-9_-\]\{32,64\}\)\\\.ics\$\//.test(wk)) fout("doorgeefluik: feed-route zonder strikte sleutel");
const wkRuw = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8");
if (!/fetch\(url[^)]*\)/.test(wkRuw) || !/const url = `https:\/\/firestore\.googleapis\.com\/v1\/projects\/\$\{FIREBASE_PROJECT\}\/databases\/\(default\)\/documents\/feeds\/\$\{(sleutel|id)\}`/.test(wkRuw)) fout("doorgeefluik: feed komt niet (alleen) uit Firestore");

// Werkwijze (T3): elke wijziging via een pull request met goedkeuring van de eigenaar; gevoelige delen expliciet
const co = fs.existsSync(ROOT + "/.github/CODEOWNERS") ? fs.readFileSync(ROOT + "/.github/CODEOWNERS", "utf8") : "";
if (!/^\*\s+@brennyc86\s*$/m.test(co)) fout(".github/CODEOWNERS: geen eigenaar voor alle bestanden");
for (const pad of ["/firestore.rules", "/worker/", "/.github/"]) if (!new RegExp("^" + pad.replace(/[.*/]/g, "\\$&") + "\\s+@brennyc86\\s*$", "m").test(co)) fout(`.github/CODEOWNERS: ${pad} niet bij de eigenaar`);
if (/push naar `main`|Commit en push naar/.test(fs.readFileSync(ROOT + "/AGENTS.md", "utf8"))) fout("AGENTS.md: zegt nog dat agenten zelf naar main pushen");

// ---------- 2. dynamisch ----------
const P = `"'><xss-x data-xss="1" onmouseover="alert(1)">`;
const API_GEHEIM = "AIzaSyGEHEIMgeheimGEHEIMgeheim12345", SEIN_GEHEIM = "https://tijdkompas-agenda.example.workers.dev/ai/" + "y".repeat(40) + "/auto?ai=gemini&sleutel=" + API_GEHEIM;
const dagNa = (n) => { const x = new Date(Date.now() + n * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const vijand = {
  versie: 2, demo: false,
  overzichten: [
    { id: "goed", naam: "Lijst " + P, icoon: `<img src=x onerror=alert(1)>`, kleur: `red;}"><xss-k data-xss=1>`, modus: "vast",
      tijden: [{ dagen: [1], van: `09:00"><xss-t>`, tot: "17:00" }, { dagen: [2], van: "09:00", tot: "17:00", locatie: "kantoor" }],
      eigenaar: "anderUid", leden: ["anderUid", "derde"], ledenInfo: { anderUid: { naam: "Eigenaar " + P, email: P, foto: "javascript:alert(1)" }, derde: { naam: P, email: "x@y.z", foto: `https://x/"><xss-f>` } },
      uitgenodigd: [P], mensen: [P], map: "m1",
      afwijkingen: { [dagNa(1)]: { soort: "bezet", reden: P, tijden: [{ van: "10:00", tot: "12:00", locatie: P }, { van: P, tot: "13:00" }] },
                     [dagNa(2)]: { soort: "anders", reden: P, tijden: [{ van: "09:00", tot: "12:00", locatie: "kantoor" }] }, [P]: { soort: P, reden: P } } },
    { id: `slecht" onmouseover="alert(1)`, naam: "Weg", icoon: "📋", kleur: "#fff" },
  ],
  mappen: [{ id: "m1", naam: "Map " + P, icoon: P, kleur: P, ouder: "" }, { id: `m2"><xss-m>`, naam: "x", icoon: "📁", kleur: "#fff" }],
  projecten: [{ id: "p1", type: "project", overzicht: "goed", titel: "Project " + P, notitie: P, status: "open", deadline: P }],
  taken: [
    { id: "t1", type: "taak", overzicht: "goed", project: "p1", titel: "Taak " + P, notitie: P, status: "open", deadline: `2026-12-01"><xss-d>`, streef: P,
      schatting: P, links: [{ url: "javascript:alert(1)", label: P }, { url: `https://ok.nl/"><xss-l>`, label: "ok" }], wie: [P, "~" + P, "anderUid"], wachtOp: [P],
      bestanden: [{ id: "babcdefgh01", naam: P + ".pdf", grootte: P, type: P, van: "ai", door: P }, { id: P, naam: "x.pdf" }, { id: "babcdefgh02", naam: "../../" + P, type: "application/pdf", grootte: 12345 }] },
    { id: "t2", type: "taak", overzicht: "goed", titel: P, status: "klaar", klaarOp: "2026-11-10T10:00:00Z", werkelijk: 30, wie: [] },
    { id: `t3"><xss-i>`, type: "taak", overzicht: "goed", titel: "weg", status: "open" },
  ],
  koers: [{ id: "k1", titel: "Koers " + P, toelichting: P, trefwoorden: P, van: P, tot: "2026-12-31", status: P, evaluatie: P, taken: ["t1", "t2", P], nee: [], doel: { soort: "lijst", id: "goed" } }],
  locaties: [{ id: "thuis", naam: "Thuis " + P, icoon: P, reistijd: 0 }, { id: "kantoor", naam: P, icoon: "🏢", reistijd: 20 },
    { id: "winkel1", naam: "Winkel " + P, icoon: P, soort: "winkel", ketens: [P, "testmarkt"], soorten: [P, "drogist"], bereik: "route", route: "kantoor", omweg: P, sluit: P, reistijd: P },
    { id: "winkel2", naam: P, soort: "winkel", ketens: ["testmarkt"], bereik: P, reistijd: 5 }],
  bezet: [{ id: "e1", titel: "Afspraak " + P, plaats: P, start: new Date(Date.now() + 3600e3).toISOString(), eind: new Date(Date.now() + 7200e3).toISOString(), kleur: P, bron: P }],
  planning: [{ id: "b1", item: "t1", overzicht: "goed", titel: "Blok " + P, start: new Date(Date.now() + 9000e3).toISOString(), eind: new Date(Date.now() + 12600e3).toISOString() }],
  agendaLinks: [{ id: "l1", naam: P, url: "https://outlook.live.com/x.ics", kleur: P }],
  afwezig: { [dagNa(3)]: { reden: P }, [P]: { reden: P } },
  afspraakVerzoeken: [{ id: "v1", voor: "uidB", soort: "maak", k: "google:x|cal", titel: P, plaats: P, start: new Date().toISOString(), eind: new Date(Date.now() + 36e5).toISOString(), extra: [{ titel: P, start: P, eind: P }] },
    { id: "v2", voor: P, soort: "maak", k: "x" }, { id: "v3", voor: "uidB", soort: P, k: "google:a|b" }],
  afspraakGedaan: { v9: { ok: true, t: P, fout: P }, [P]: { ok: 1 } },
  // AI-agent met vijandige gebruik-stand (v152)
  // seintje met API-sleutel (T1, v153): blijft in je eigen document, komt nooit leesbaar op de AI-link; een vijandige blob gaat eruit
  aiToegang: [{ id: "y".repeat(40), aid: "aKwaad", naam: "Claude " + P, toegang: [P], sein: SEIN_GEHEIM, seinBlob: P, seinH: P }],
  aiGebruik: { aKwaad: { dienst: P, five_hour: { pct: P, reset: P }, seven_day: { pct: 55, reset: P }, aanvragen: { over: P, limiet: 5 }, tokens: { over: 3, limiet: P, reset: P },
    tegoed: { gebruikt: P, limiet: 2, vandaag: P, gratis: P }, dag: { datum: P, in: P }, t: P, tegoedT: P, model: P, door: P, [P]: P }, [P]: { dienst: "claude", five_hour: { pct: 3 } } },
  boodschappen: {
    items: [{ id: "b1", tekst: "melk " + P, aantal: P, soort: P, keten: P, notitie: P, door: P, gemaakt: P },
            { id: "b2", tekst: "halfvolle melk", aantal: 2, keten: "testmarkt" }, { id: "b3", tekst: P, klaar: true, klaarOp: P },
            { id: `b4"><xss-b>`, tekst: "weg" }],
    geleerd: { [P]: P, "lamp": "bouwmarkt" }, historie: { [P]: { tekst: P, n: P, laatst: P }, x: { tekst: "brood " + P, n: 3, laatst: "2026-11-01" } },
    ketens: [P, "testmarkt"], voorkeur: { bouwmarkt: P, [P]: "x" },
    favorieten: [{ id: "f1", tekst: "verse halfvolle melk", bron: { k: P } }, { id: "f2", tekst: P, gemaakt: P }, { id: `f3"><xss-f>`, tekst: "weg" }],
  },
};

const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(vijand) };
// Sinds Node 21 zijn sommige globale waarden (navigator, crypto, …) alleen-lezen getters: overschrijf ze met defineProperty
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://brennyc86.github.io/tijdkompas/#vandaag"),
  history: { replaceState() {} }, navigator: {}, matchMedia: () => ({ matches: false }),
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k] },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  scrollY: 0, scrollTo() {}, confirm: () => false, alert() {}, prompt: () => "",
  structuredClone: globalThis.structuredClone, HTMLElement: window.HTMLElement,
})) zet(k, v);
window.top = window.self = window;
// Prijzen: geen internet in de test; de "eigen" prijsdata faalt, Checkjebon geeft vijandige productnamen en links
const prijsData = [{ n: "testmarkt", c: "Markt " + P, u: "https://winkel.example/", d: [
  { n: "Halfvolle melk " + P, l: `x"><xss-p>`, p: 1.09, s: "1 liter" }, { n: "Volle melk", l: "y", p: 1.19, s: "1 l" }, { n: "Melk " + P, l: P, p: 0.99, s: P }] },
  { n: `kwaad"><xss-k>`, c: P, u: "javascript:alert(1)//", d: [{ n: "Halfvolle melk", l: "z", p: 0.89, s: "1 l" }] }];
zet("fetch", async (url) => String(url).includes("checkjebon") ? new Response(JSON.stringify(prijsData)) : new Response("nee", { status: 404 }));
globalThis.addEventListener = () => {}; globalThis.setInterval = () => 0;
window.HTMLElement.prototype.showModal = function () { this.open = true; };
window.HTMLElement.prototype.close = function (v) { this.open = false; if (v !== undefined) this.returnValue = v; this.onclose?.(); };
document.elementsFromPoint = () => [];
const FP = Object.getPrototypeOf(document.createElement("form"));
for (const n of ["titel", "overzicht", "notitie", "deadline", "streef", "locatie", "schatting", "werkelijk", "project", "klaarOp"])
  Object.defineProperty(FP, n, { get() { return this.querySelector(`[name=${n}]`) || undefined; }, configurable: true });
process.on("unhandledRejection", e => fout("onverwacht: " + e.message));

// Controle van de hele pagina: elementen, attributen en links die uit de vijandige gegevens komen
function controleer(waar) {
  for (const el of document.querySelectorAll("*")) {
    const tag = el.tagName.toLowerCase();
    if (tag.startsWith("xss")) fout(`${waar}: element <${tag}> uit gegevens in de pagina`);
    for (const a of el.attributes || []) {
      if (/^on/i.test(a.name)) fout(`${waar}: event-attribuut ${a.name} op <${tag}>`);
      if (a.name === "data-xss") fout(`${waar}: attribuut uit gegevens op <${tag}>`);
      if ((a.name === "href" || a.name === "src") && /^\s*(javascript|data|vbscript):/i.test(a.value) && !el.classList?.contains("bookmarklet"))
        fout(`${waar}: gevaarlijke link ${a.value.slice(0, 40)} op <${tag}>`);
    }
  }
}

// 🎤/🔊 (v167): Web Speech nabootsen, zodat ook de spraakknoppen met de vijandige gegevens getekend en gecontroleerd worden
window.webkitSpeechRecognition = function () {}; window.SpeechSynthesisUtterance = function () {};
window.speechSynthesis = { getVoices: () => [], speak() {}, cancel() {}, resume() {}, addEventListener() {} };
await import(ROOT + "/js/app.js");
const { opslag, bewaar } = await import(ROOT + "/js/data.js");
const main = document.querySelector("#main");
const D = opslag.d;
if (D.overzichten.some(o => o.id.includes('"'))) fout("lijst met onveilige id niet weggefilterd");
if (D.taken.some(t => t.id.includes('"'))) fout("taak met onveilige id niet weggefilterd");
if (D.overzichten[0]?.kleur !== "#8a978e") fout("onveilige kleur niet vervangen");
if (D.taken.find(t => t.id === "t1")?.links?.some(l => /^javascript/i.test(l.url))) fout("javascript:-link niet weggehaald");

function allesTekenen(ronde) {
  for (const v of ["vandaag", "matrix", "projecten", "taken", "agenda", "boodschappen", "inzicht", "koers", "ai", "instellingen"]) {
    globalThis.location.hash = "#" + v;
    try { bewaar(); } catch (e) { fout(`${ronde}/${v}: ${e.message}`); }
    controleer(`${ronde}/${v}`);
    if (v === "ai" && !main.querySelector(".aigebruik .aistand")) fout(`${ronde}/ai: blok 'Gebruik en limieten' niet getekend`);
  }
  for (const t of ["lijsten", "locaties", "koppelingen", "overig"]) {
    localStorage.setItem("tk_instTab", JSON.stringify(t));
    globalThis.location.hash = "#instellingen";
    try { bewaar(); } catch (e) { fout(`${ronde}/inst-${t}: ${e.message}`); }
    controleer(`${ronde}/inst-${t}`);
  }
  // vensters: taak, project, koersafspraak, lijstinstellingen, account
  globalThis.location.hash = "#taken"; bewaar();
  for (const id of ["t1", "t2"]) {
    const rij = main.querySelector(`.item[data-id="${id}"]`);
    try { rij?.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/editor ${id}: ${e.message}`); }
    controleer(`${ronde}/editor ${id}`);
    if (id === "t1" && !document.querySelector("#dlg .bestandrij")) fout(`${ronde}/editor t1: bestanden niet getekend`);
    if (id === "t1" && !document.querySelector('#dlg .spraakvak textarea[name="notitie"] ~ [data-inspreek]')) fout(`${ronde}/editor t1: 🎤 inspreken bij de notitie ontbreekt`);
    document.querySelector("#dlg").close?.("");
  }
  // zelf inplannen (voorstellen) en week aanpassen (afwijkingen)
  if (!main.querySelector(".plantag")) fout(`${ronde}/taken: geen inplan-label`);
  for (const sel of ['.plantag[data-plan="t1"]', ".plantag"]) {
    try { main.querySelector(sel)?.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/inplannen: ${e.message}`); }
    controleer(`${ronde}/inplannen`);
    if (sel === ".plantag" && !document.querySelector("#dlg2 #planForm")) fout(`${ronde}/inplannen: venster niet geopend`);
    document.querySelector("#dlg2").close?.("");
  }
  globalThis.location.hash = "#agenda"; bewaar();
  try { main.querySelector("[data-actie=werkweek]")?.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/week: ${e.message}`); }
  controleer(`${ronde}/week aanpassen`);
  if (!document.querySelector("#dlg2 .weekdagen")) fout(`${ronde}/week aanpassen: venster niet geopend`);
  try { document.querySelector('#dlg2 [data-wnav="1"]')?.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/week+1: ${e.message}`); }
  controleer(`${ronde}/week aanpassen +1`);
  document.querySelector("#dlg2").close?.("");
  globalThis.location.hash = "#koers"; bewaar();
  for (const sel of ["[data-afspraak]", "[data-actie=koersRapport]"]) {
    try { main.querySelector(sel)?.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/${sel}: ${e.message}`); }
    controleer(`${ronde}/koers ${sel}`);
    document.querySelector("#dlg").close?.("");
  }
  for (const k of document.querySelectorAll("#ovChips [data-ov], #ovChips [data-menu]")) {
    try { k.dispatchEvent(new window.Event("click", { bubbles: true })); } catch {}
  }
  controleer(`${ronde}/chips`);
  for (const sel of ["[data-actie=agendaAfspraak]", "[data-actie=verborgenLijst]"]) {
    globalThis.location.hash = "#agenda"; bewaar();
    const k = main.querySelector(sel);
    if (k) { try { k.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/${sel}: ${e.message}`); } controleer(`${ronde}/${sel}`); document.querySelector("dialog[open]")?.close?.(); }
    else if (sel.includes("nieuwe")) fout(`${ronde}: knop ${sel} ontbreekt`);
  }
  const inst = document.querySelector("#ovChips [data-inst]");
  try { inst?.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/inst-venster: ${e.message}`); }
  controleer(`${ronde}/inst-venster`);
  // boodschappen: elke rij openen (detailvenster met prijzen, verfijnen, zoeklinks), modi en winkelstand
  for (const m of ["soort", "winkel", "lijst"]) {
    localStorage.setItem("tk_bs_modus", JSON.stringify(m)); globalThis.location.hash = "#boodschappen"; bewaar();
    controleer(`${ronde}/boodschappen ${m}`);
  }
  if (!main.querySelector(".bsitem")) fout(`${ronde}/boodschappen: geen items getekend`);
  if (!main.querySelector(".bsadv")) fout(`${ronde}/boodschappen: geen winkeladvies getekend`);
  if (!main.querySelector(".bsprijs")) fout(`${ronde}/boodschappen: geen prijzen getekend`);
  if (!main.querySelector(".bsfavs .bsfav")) fout(`${ronde}/boodschappen: geen favorieten getekend`);
  for (const rij of main.querySelectorAll("[data-bs=open]")) {
    try { rij.dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/boodschap openen: ${e.message}`); }
    controleer(`${ronde}/boodschap venster`);
    document.querySelector(".bsdlg")?.close?.();
  }
  if (!document.querySelector(".bsdlg .bsdetail")) fout(`${ronde}/boodschappen: detailvenster niet geopend`);
  if (!document.querySelector(".bsdlg .bsprijzen")) fout(`${ronde}/boodschappen: geen prijstabel in het venster`);
  try { document.querySelector("#accountKnop").dispatchEvent(new window.Event("click", { bubbles: true })); } catch (e) { fout(`${ronde}/account: ${e.message}`); }
  controleer(`${ronde}/account`);
}

const B = D.boodschappen;
if (B.items.some(i => i.id.includes('"'))) fout("boodschap met onveilige id niet weggefilterd");
if (B.items.some(i => i.soort === P || i.keten === P)) fout("boodschap: onveilige soort/keten niet weggefilterd");
const W = D.locaties.find(l => l.id === "winkel1");
if (!W || W.ketens.includes(P) || W.soorten.includes(P) || W.sluit === P || typeof W.omweg !== "number") fout("winkel-locatie niet ontsmet");
if (D.afspraakVerzoeken.length !== 1 || D.afspraakVerzoeken[0].extra.length || Object.keys(D.afspraakGedaan).length !== 1) fout("afspraakverzoeken niet ontsmet");
if (B.favorieten.some(f => f.id.includes('"') || f.bron)) fout("favorieten niet ontsmet");
{ const G = D.aiGebruik || {};
  if (Object.keys(G).some(k => k.includes('"'))) fout("aiGebruik: onveilige agent-id niet weggefilterd");
  if (JSON.stringify(G).includes("xss")) fout("aiGebruik: vijandige tekst niet weggefilterd: " + JSON.stringify(G).slice(0, 200));
  if (G.aKwaad?.seven_day?.pct !== 55 || G.aKwaad?.dienst !== "anders") fout("aiGebruik: geldige waarden weggefilterd of dienst niet 'anders'"); }
if (B.ketens.includes(P) || Object.values(B.geleerd).includes(P) || Object.keys(B.voorkeur).includes(P)) fout("boodschappen: onveilige instellingen niet weggefilterd");
globalThis.location.hash = "#boodschappen"; bewaar();          // de pagina vraagt de prijzen op
const { laadPrijzen } = await import(ROOT + "/js/prijzen.js");
await laadPrijzen().catch(e => fout("prijzen laden: " + e.message));
await new Promise(r => setTimeout(r, 20));
// Ronde 1: zoals binnengekomen (na de filter)
allesTekenen("na filter");
// Ronde 2: de filter overgeslagen (tweede laag: elk veld moet bij het tonen óók veilig zijn).
// Id's niet: die zijn alleen geldig na de filter (en de Firestore-regels).
const o = D.overzichten[0];
Object.assign(o, { naam: P, icoon: P, kleur: P });
for (const m of D.mappen) Object.assign(m, { naam: P, icoon: P, kleur: P });
for (const t of [...D.taken, ...D.projecten]) Object.assign(t, { titel: P, notitie: P });
for (const l of D.locaties) Object.assign(l, { naam: P, icoon: P });
for (const a of D.koers) Object.assign(a, { titel: P, toelichting: P, evaluatie: P });
for (const e of D.bezet) Object.assign(e, { titel: P, plaats: P, kleur: P });
for (const b of D.planning) Object.assign(b, { titel: P });
for (const x of Object.values(o.afwijkingen || {})) Object.assign(x, { reden: P });
for (const x of Object.values(D.afwezig || {})) Object.assign(x, { reden: P });
D.taken[0].links = [{ url: "javascript:alert(1)", label: P }];
for (const i of D.boodschappen.items) Object.assign(i, { tekst: "melk " + P, notitie: P, soort: P, keten: P });
for (const l of D.locaties.filter(l => l.soort === "winkel")) Object.assign(l, { naam: P, icoon: P, sluit: P });
for (const f of D.boodschappen.favorieten) Object.assign(f, { tekst: "halfvolle melk " + P, bron: { k: P } });
D.aiGebruik = { aKwaad: { dienst: P, five_hour: { pct: P, reset: P }, seven_day: { pct: P, reset: P }, aanvragen: { over: P, limiet: P, reset: P }, tokens: { over: P, limiet: P },
  tegoed: { gebruikt: P, limiet: P, vandaag: P, gratis: P }, dag: { datum: P, in: P, uit: P, aanvragen: P }, t: P, tegoedT: P, model: P, door: P } };
D.boodschappen.voorkeur = { bouwmarkt: P }; D.boodschappen.historie = { y: { tekst: P, n: 9, laatst: P } };
const echtBewaar = bewaar;
allesTekenen("zonder filter");

// ---------- 3. AI-link: nooit het seintje-adres of een API-sleutel (T1, v153) ----------
// ai/{sleutel} is leesbaar voor iedereen met de AI-link (Firestore beveiligt per document, niet per veld).
{
  const { aiDocVoor } = await import(ROOT + "/js/cloud.js");
  const A = D.aiToegang.find(a => a.aid === "aKwaad");
  if (!A) fout("aiToegang: agent weggefilterd");
  else {
    if ("seinBlob" in A || "seinH" in A) fout("veilig.js: vijandige seinBlob/seinH bleef staan");
    if (A.sein !== SEIN_GEHEIM) fout("veilig.js: geldig seintje-adres weggefilterd (eigen document mag het houden)");
    const blob = "v1." + "QUJD".repeat(60);
    for (const b of [blob, "", P, "v1.kort"]) {
      const { doc } = aiDocVoor(A, b, "uidEigenaar");
      const buiten = JSON.stringify({ ...doc, json: "" });
      if ("sein" in doc) fout("ai/{sleutel}: veld 'sein' wordt geschreven");
      if (/sleutel=/.test(buiten) || /https:\/\//.test(buiten)) fout("ai/{sleutel}: adres of sleutel buiten 'json': " + buiten.slice(0, 200));
      if (JSON.stringify(doc).includes(API_GEHEIM) || JSON.stringify(doc).includes("sleutel=")) fout("ai/{sleutel}: API-sleutel staat in het document");
      if (Object.keys(doc).some(k => !["eigenaar", "naam", "json", "hash", "bijgewerkt", "seinBlob"].includes(k))) fout("ai/{sleutel}: onbekend veld " + Object.keys(doc));
      if (b === blob ? doc.seinBlob !== blob : "seinBlob" in doc) fout(`ai/{sleutel}: seinBlob ${b === blob ? "niet" : "ongeldig"} meegeschreven`);
    }
    if (aiDocVoor(A, blob).doc.hash === aiDocVoor(A, "").doc.hash) fout("ai/{sleutel}: seinBlob telt niet mee in de hash");
  }
  const cb = fs.readFileSync(ROOT + "/js/cloud.js", "utf8");
  // het leesbare adres alleen in de OVERGANG (v160, oud doorgeefluik of oude regels; tests/overgang.mjs), en dan gemarkeerd
  if (cb.split("\n").some(r => /sein:\s*(t\.sein|leesbaar|overgang)/.test(r) && !/OVERGANG/.test(r))) fout("cloud.js: schrijft het leesbare seintje ergens weg (buiten de overgang)");
  if (/setDoc\(ref,[^;]*merge/.test(cb.slice(cb.indexOf("export async function aiBijwerken")))) fout("aiBijwerken: setDoc met merge (dan blijft een oud 'sein'-veld staan)");
  const aiRegels = (regels.match(/function aiOk\(x\) \{[\s\S]*?\n      \}/)?.[0] || "").replace(/\/\/.*$/gm, "");
  if (!aiRegels) fout("firestore.rules: aiOk niet gevonden");
  if (/'sein'/.test(aiRegels)) fout("firestore.rules: ai/{sleutel} staat een leesbaar 'sein'-veld toe");
  if (!/seinBlob\.matches\('\^v1/.test(aiRegels)) fout("firestore.rules: seinBlob zonder vormcontrole");
  if (/\{\d+,\d{4,}\}/.test(regels.replace(/\/\/.*$/gm, ""))) fout("firestore.rules: regex-herhaling boven 1000 (RE2 weigert die)");
}

// ---------- 4. grenzen in de regels = grenzen in de app (T7, v159) ----------
// Wat de app schrijft, mag nooit door de regels geweigerd worden (een geweigerde verplaatsing kan anders een taak kosten).
{
  const { GRENS } = await import(ROOT + "/js/veilig.js"), { binnenGrenzen } = await import(ROOT + "/js/cloud.js");
  const r = regels.replace(/\/\/.*$/gm, ""), getal = (re) => +(r.match(re)?.[1] ?? NaN);
  const inRegels = {
    titel: getal(/d\.titel is string && d\.titel\.size\(\) <= (\d+)\)\)\s*&& \(!\('omschrijving'/), omschrijving: getal(/d\.omschrijving\.size\(\) <= (\d+)/),
    notitie: getal(/d\.notitie\.size\(\) <= (\d+)/), links: getal(/d\.links\.size\(\) <= (\d+)/),
    koersTitel: getal(/function koersOk\(\) \{[\s\S]*?d\.titel\.size\(\) <= (\d+)/), uitgenodigd: getal(/get\('uitgenodigd', \[\]\)\.size\(\) <= (\d+)/),
    mensen: getal(/function inhoudOk[\s\S]*?get\('mensen', \[\]\)\.size\(\) <= (\d+)/), bestanden: getal(/d\.bestanden\.size\(\) <= (\d+)/),
  };
  // het doorgeefluik telt per taak ook hooguit zoveel bestanden
  if (+(fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8").match(/BESTANDEN_PER_TAAK = (\d+)/)?.[1]) !== GRENS.bestanden) fout("doorgeefluik: BESTANDEN_PER_TAAK ≠ GRENS.bestanden");
  for (const [k, v] of Object.entries(GRENS)) if (inRegels[k] !== v) fout(`grens ${k}: regels ${inRegels[k]}, js/veilig.js ${v}`);
  if (!/allow create, update:[^\n]*itemGrootteOk\(\)/.test(r) || (r.match(/&& koersOk\(\)/g) || []).length !== 2) fout("firestore.rules: grenzen niet bij items of koers (lijst én map) gebruikt");
  // de app kort te lange teksten in vóór het schrijven
  const x = { titel: "t".repeat(800), omschrijving: "o".repeat(30000), notitie: "n".repeat(200000), links: [] };
  binnenGrenzen(x);
  if (x.titel.length > GRENS.titel || x.omschrijving.length > GRENS.omschrijving || x.notitie.length > GRENS.notitie) fout("binnenGrenzen kort niet in");
  // en alles wat de app na het laden heeft (vijandige testgegevens en de voorbeeldgegevens) valt binnen de grenzen
  const ok = (y) => (y.titel == null || String(y.titel).length <= GRENS.titel) && (y.omschrijving == null || String(y.omschrijving).length <= GRENS.omschrijving)
    && (y.notitie == null || String(y.notitie).length <= GRENS.notitie) && (y.links == null || y.links.length <= GRENS.links);
  for (const y of [...D.taken, ...D.projecten]) { const z = { ...y }; binnenGrenzen(z); if (!ok(z)) fout(`item ${y.id} buiten de grenzen na binnenGrenzen`); }
  const app = fs.readFileSync(ROOT + "/js/app.js", "utf8");
  for (const [veld, g] of [['name="titel"', "titel"], ['name="omschrijving"', "omschrijving"], ['name="notitie"', "notitie"]])
    if (!new RegExp(`${veld.replace(/"/g, '\\"')} maxlength="\\$\\{GRENS\\.${g}\\}"`).test(app)) fout(`app.js: invoerveld ${veld} zonder maxlength (GRENS.${g})`);
}

console.log(fouten.length ? "ONVEILIG:\n- " + [...new Set(fouten)].join("\n- ") : "✓ veiligheidstest geslaagd");
process.exit(fouten.length ? 1 : 0);
