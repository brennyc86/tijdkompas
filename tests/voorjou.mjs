// Tijdkompas — test v239: 'Voor jou te doen' bovenaan het AI-scherm. Draait in Actions.
//  - deeltaak met voor_eigenaar: true (of voor: "eigenaar") krijgt 🖐 voor de titel; omschrijving blijft erbij (deeltaakInfo)
//  - oude manier ("🖐 Voor jou: …" in de titel) wordt ook herkend; gewone deeltaken en "Live zetten" niet
//  - op de AI-link staan ze terug met voor_eigenaar: true
//  - het blok verzamelt 🖐-deeltaken uit alle AI-taken plus handmatige taken, met naam van de taak, stappen, ✓ Gedaan en 🔊
//  - ✓ Gedaan vinkt af; stuurt de agent daarna de lijst opnieuw met klaar: false, dan blijft het afgevinkt
//  - afgeronde taken tellen niet mee; telling op Vandaag; het doorgeefluik laat voor_eigenaar door
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const html = fs.readFileSync(ROOT + "/index.html", "utf8");
const SLC = "c".repeat(40);
const ai = (agent, extra = {}) => ({ aan: true, agent, status: "open", deeltaken: [], log: [], chat: [], opmerking: "", ...extra });
const data = {
  versie: 2, demo: false,
  overzichten: [{ id: "werk", naam: "Werk", icoon: "💼", kleur: "#8a978e", modus: "vrij", tijden: [] }],
  mappen: [],
  projecten: [{ id: "Q", type: "project", overzicht: "werk", titel: "Nieuwe domeinen", status: "open", ai: ai("aClaude") }],
  taken: [
    { id: "q1", type: "taak", overzicht: "werk", project: "Q", titel: "Mailserver inrichten", status: "open" },
    { id: "q2", type: "taak", overzicht: "werk", project: "Q", titel: "Oude taak", status: "open",
      ai: ai("aClaude", { deeltaken: [{ id: "d0", titel: "🖐 Voor jou: Barracuda aanmelden", klaar: false }, { id: "d1", titel: "Live zetten", klaar: false }] }),
      deeltaakInfo: { "🖐 Voor jou: Barracuda aanmelden": "1. Ga naar barracudacentral.org\n2. Klik Request removal" } },
    { id: "q3", type: "taak", overzicht: "werk", project: "Q", titel: "Al af", status: "klaar",
      ai: ai("aClaude", { deeltaken: [{ id: "d0", titel: "🖐 Niet meer tonen", klaar: false }] }) },
    { id: "h1", type: "taak", overzicht: "werk", project: "Q", titel: "🖐 Voor Brendan: Google Cloud – Drive API aanzetten", omschrijving: "1. Open console.cloud.google.com", status: "open", ai: ai("handmatig") },
    { id: "los", type: "taak", overzicht: "werk", titel: "Gewone taak", status: "open" },
  ],
  koers: [], locaties: [], bezet: [], planning: [],
  aiToegang: [{ id: SLC, aid: "aClaude", naam: "Claude", toegang: ["Werk"] }],
};
const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(data) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://test.tijdkompas.nl/#ai"),
  history: { replaceState() {} }, navigator: {}, matchMedia: () => ({ matches: false }),
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k] },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  scrollY: 0, scrollTo() {}, confirm: () => true, alert() {}, prompt: () => "",
  structuredClone: globalThis.structuredClone, HTMLElement: window.HTMLElement,
  fetch: async () => new Response("nee", { status: 404 }), CSS: { escape: (s) => String(s).replace(/["\\]/g, "\\$&") },
})) zet(k, v);
window.top = window.self = window;
// voorlezen beschikbaar maken, zodat de 🔊-knoppen getekend worden
window.speechSynthesis = { getVoices: () => [], speak() {}, cancel() {}, addEventListener() {} };
window.SpeechSynthesisUtterance = function () {};
globalThis.addEventListener = () => {}; globalThis.setInterval = () => 0;
window.HTMLElement.prototype.showModal = function () { this.open = true; };
window.HTMLElement.prototype.close = function () { this.open = false; };
window.HTMLElement.prototype.scrollIntoView = function () {};
window.HTMLElement.prototype.focus = function () {};
document.elementsFromPoint = () => [];
process.on("unhandledRejection", e => fout("onverwacht: " + e.message));

const A = await import(ROOT + "/js/app.js");
const D = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const { opslag, bewaar } = D;
const T = (id) => opslag.d.taken.find(t => t.id === id);
const claude = opslag.d.aiToegang[0];
const link = () => JSON.parse(C.aiDocVoor(claude, "", "uidIk").doc.json);
let id = 0;
const mld = (taak, velden) => ({ id: "m" + (++id), taak, door: "Claude", tijd: { toDate: () => new Date() }, ...velden });
const bron = (lijst) => ({ lees: async (k) => k === SLC ? lijst.splice(0) : [], wis: async () => {} });
const teken = () => { location.hash = "#ai"; bewaar(); };

// ---------- 1. herkennen en titel ----------
if (!D.isVoorJouDeel({ titel: "🖐 Voor jou: X" }) || !D.isVoorJouDeel("🖐️ X") || D.isVoorJouDeel({ titel: "Live zetten" }) || D.isVoorJouDeel({ titel: "Stap 🖐" })) fout("isVoorJouDeel herkent verkeerd");
for (const [in_, uit] of [["🖐 Voor jou: Barracuda", "Barracuda"], ["🖐 Voor Brendan: Google Cloud – Drive API", "Google Cloud – Drive API"], ["🖐 Reverse DNS", "Reverse DNS"], ["🖐 Voor de eigenaar: A", "A"], ["🖐 Voorbereiding afronden", "Voorbereiding afronden"]])
  if (D.voorJouTitel(in_) !== uit) fout(`voorJouTitel(${in_}) = ${D.voorJouTitel(in_)}, verwacht ${uit}`);

// ---------- 2. melding met voor_eigenaar ----------
await A.aiVerwerk(bron([mld("q1", { deeltaken: JSON.stringify([
  { titel: "DNS aanpassen", klaar: true },
  { titel: "Reverse DNS instellen in Hetzner", klaar: false, voor_eigenaar: true, omschrijving: "1. Open de console\n2. Klik Edit Reverse DNS" },
  { titel: "🖐 Al met hand", klaar: false, voor_eigenaar: true },
  { titel: "Via voor", klaar: false, voor: "eigenaar" },
  { titel: "Live zetten", klaar: false },
]) })]));
let dl = T("q1").ai.deeltaken;
const titels = dl.map(y => y.titel);
if (titels.join("|") !== "DNS aanpassen|🖐 Reverse DNS instellen in Hetzner|🖐 Al met hand|🖐 Via voor|Live zetten") fout("titels na voor_eigenaar kloppen niet: " + titels.join("|"));
if (T("q1").deeltaakInfo?.["🖐 Reverse DNS instellen in Hetzner"] !== "1. Open de console\n2. Klik Edit Reverse DNS") fout("omschrijving niet onder de 🖐-titel bewaard: " + JSON.stringify(T("q1").deeltaakInfo));

// ---------- 3. AI-link ----------
const q1L = link().taken.find(x => x.id === "Q")?.taken.find(x => x.id === "q1");
const rd = q1L?.deeltaken?.find(y => /Reverse/.test(y.titel));
if (!rd?.voor_eigenaar || rd.omschrijving !== "1. Open de console\n2. Klik Edit Reverse DNS" || "voor_eigenaar" in (q1L.deeltaken.find(y => y.titel === "DNS aanpassen") || {})) fout("voor_eigenaar niet goed op de AI-link: " + JSON.stringify(q1L?.deeltaken));
if (!link().uitleg.some(r => r.includes("voor_eigenaar"))) fout("uitleg op de AI-link noemt voor_eigenaar niet");

// ---------- 4. blok op het AI-scherm ----------
teken();
let blok = document.querySelector("#main .voorjou");
if (!blok) fout("blok 'Voor jou te doen' ontbreekt op het AI-scherm");
else {
  const h = blok.innerHTML, tekst = blok.textContent;
  const rijen = [...blok.querySelectorAll("[data-voorjou]")].map(r => r.dataset.voorjou);
  if (rijen.sort().join() !== ["q1:d1", "q1:d2", "q1:d3", "q2:d0", "h1"].sort().join()) fout("verkeerde taakjes in het blok: " + rijen.join());
  if (/Niet meer tonen|Live zetten|DNS aanpassen|Gewone taak/.test(tekst)) fout("blok toont iets wat er niet hoort (afgerond, Live zetten, gewone deeltaak of taak)");
  if (!tekst.includes("Barracuda aanmelden") || tekst.includes("Voor jou: Barracuda") || !tekst.includes("Google Cloud – Drive API aanzetten") || tekst.includes("Voor Brendan:")) fout("titels niet opgeschoond in het blok");
  if (!tekst.includes("Klik Edit Reverse DNS") || !tekst.includes("barracudacentral.org") || !tekst.includes("Open console.cloud.google.com")) fout("stappen ontbreken in het blok");
  if (!blok.querySelector('[data-aiopen="q1"]') || !tekst.includes("Mailserver inrichten") || !tekst.includes("Oude taak")) fout("naam van de AI-taak waar het bij hoort ontbreekt");
  if (blok.querySelectorAll("[data-voorjouklaar]").length !== 5) fout("niet bij elk taakje een ✓ Gedaan-knop");
  const lees = [...blok.querySelectorAll("[data-voorlees]")];
  if (lees.length < 6 || !lees.some(b => /Stappen: 1\. Open de console/.test(b.dataset.leestekst || "")) || !lees.some(b => b.dataset.voorlees === "vj:alle")) fout("voorleesknoppen ontbreken of lezen de stappen niet voor");
  if (!blok.querySelector('[data-ai-gegenereerd="ja"]')) fout("tekst van de agent niet gemarkeerd als AI (AI-verordening)");
  const voor = document.querySelector("#main").innerHTML;
  if (voor.indexOf("voorjou") < 0 || (voor.indexOf("aibeoordeel\"") >= 0 && voor.indexOf("aibeoordeel\"") < voor.indexOf("voorjou")) || voor.indexOf("Je agenten") < voor.indexOf("voorjou")) fout("blok staat niet bovenaan");
  if (!/class="paneel aibeoordeel voorjou"/.test(h) && !document.querySelector("#main .paneel.voorjou")) fout("klasse blok");
}

// ---------- 5. afvinken en blijven afgevinkt ----------
const knop = document.querySelector('#main [data-voorjouklaar="q1"][data-voorjoudeel="d1"]');
if (!knop) fout("knop ✓ Gedaan voor q1:d1 niet gevonden");
else {
  knop.dispatchEvent(new window.Event("click", { bubbles: true }));
  await new Promise(r => setTimeout(r, 10));
  if (!T("q1").ai.deeltaken.find(y => y.id === "d1")?.klaar) fout("✓ Gedaan vinkte de deeltaak niet af");
  if (T("q1").status === "klaar") fout("✓ Gedaan rondde de hele taak af");
  if (document.querySelector('#main [data-voorjou="q1:d1"]')) fout("afgevinkt taakje staat nog in het blok");
}
await A.aiVerwerk(bron([mld("q1", { deeltaken: JSON.stringify([
  { titel: "DNS aanpassen", klaar: true },
  { titel: "Reverse DNS instellen in Hetzner", klaar: false, voor_eigenaar: true, omschrijving: "1. Open de console" },
  { titel: "Nieuwe stap", klaar: false },
]) })]));
dl = T("q1").ai.deeltaken;
if (!dl.find(y => y.titel === "🖐 Reverse DNS instellen in Hetzner")?.klaar) fout("afgevinkt taakje werd door een nieuwe lijst van de agent weer open gezet");
if (dl.find(y => y.titel === "Nieuwe stap")?.klaar) fout("gewone deeltaak ten onrechte klaar");
// handmatige taak afronden
teken();
const hk = document.querySelector('#main [data-voorjouklaar="h1"]');
if (!hk) fout("knop voor handmatige taak ontbreekt");
else {
  hk.dispatchEvent(new window.Event("click", { bubbles: true }));
  await new Promise(r => setTimeout(r, 10));
  if (T("h1").status !== "klaar") fout("handmatige taak niet afgerond met ✓ Gedaan");
}

// ---------- 6. telling op Vandaag ----------
location.hash = "#vandaag"; bewaar();
const regel = document.querySelector("#main .aiaandacht")?.textContent || "";
if (!/🖐 1 voor jou te doen/.test(regel)) fout("telling op Vandaag klopt niet: " + regel);

// ---------- 6b. v240: al goedgekeurde taak met een open 🖐 (bijv. reverse DNS): blijft staan, ook in een deelproject ----------
opslag.d.projecten.push({ id: "Q2", type: "project", overzicht: "werk", ouder: "Q", titel: "Deelproject", status: "open", ai: ai("aClaude") });
T("q3").project = "Q2"; T("q3").klaarOp = new Date().toISOString();
teken();
if (!document.querySelector('#main [data-voorjou="q3:d0"]')) fout("open 🖐 bij een net goedgekeurde taak (in een deelproject) staat niet bij 'Voor jou te doen'");
document.querySelector('#main [data-voorjouklaar="q3"][data-voorjoudeel="d0"]')?.dispatchEvent(new window.Event("click", { bubbles: true }));
await new Promise(r => setTimeout(r, 10));
if (!T("q3").ai.deeltaken[0].klaar || T("q3").status !== "klaar") fout("afvinken bij een goedgekeurde taak ging mis");
T("q3").ai.deeltaken[0].klaar = false; T("q3").klaarOp = new Date(Date.now() - 90 * 864e5).toISOString();
teken();
if (document.querySelector('#main [data-voorjou="q3:d0"]')) fout("🖐 bij een taak die al lang (90 dagen) is goedgekeurd, hoort er niet meer bij");

// ---------- 7. doorgeefluik ----------
const bronW = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { meldingOpslaan };";
let opgeslagen = null;
globalThis.fetch = async (url, o = {}) => { if (o.method === "POST") { opgeslagen = JSON.parse(o.body).fields; return new Response("{}"); } return new Response(JSON.stringify({ documents: [] })); };
const W = await import("data:text/javascript;base64," + Buffer.from(bronW).toString("base64"));
const r = await W.meldingOpslaan(SLC, { taak: "q1", deeltaken: [{ titel: "A", klaar: false, voor_eigenaar: true }, { titel: "B", klaar: false, voor: "Handmatig" }, { titel: "C", klaar: false, voor_eigenaar: "ja" }] });
const wd = JSON.parse(opgeslagen?.deeltaken?.stringValue || "[]");
if (r.status !== 200 || wd[0]?.voor_eigenaar !== true || wd[1]?.voor_eigenaar !== true || "voor_eigenaar" in (wd[2] || {})) fout("doorgeefluik laat voor_eigenaar niet goed door: " + JSON.stringify(wd));

if (fouten.length) { console.log("✗ voorjou-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ voorjou-test geslaagd");
process.exit(0);
