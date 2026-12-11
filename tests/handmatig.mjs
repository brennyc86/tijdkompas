// Tijdkompas — test v197: "Handmatig" (voor jou zelf) en een eigen agent per taak (afwijkend van het project). Draait in Actions.
//  - agent van het project ziet een taak met een eigen agent niet (alleen als 'bij_anderen': titel + bij wie), en mag er niets over melden
//  - de afwijkende agent ziet die taak wél op zijn link; 'handmatig' heeft geen link
//  - handmatige taken zijn van jou (isMijn → ingepland), opvallend gemarkeerd (klasse 'handmatig') en heten "Voor jou"
//  - agent maakt via 'nieuw' met voor:"handmatig" een taak voor de eigenaar; met dezelfde 'sleutel' wordt die bijgewerkt (niet dubbel);
//    ook in een project dat niet aan hem gegeven is, als hij er een taak in heeft; niet bij een taak die niet op zijn link staat
//  - deeltaken met omschrijving: bewaard (deeltaakInfo), getoond en op de AI-link; doorgeefluik laat voor/sleutel/omschrijving door
//    en houdt nieuw/deeltaken altijd geldige JSON binnen 20000 tekens
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const html = fs.readFileSync(ROOT + "/index.html", "utf8");
const SLC = "c".repeat(40), SLG = "g".repeat(40);
const ai = (agent, extra = {}) => ({ aan: true, agent, status: "open", deeltaken: [], log: [], chat: [], opmerking: "", ...extra });
const data = {
  versie: 2, demo: false,
  overzichten: [{ id: "werk", naam: "Werk", icoon: "💼", kleur: "#8a978e", modus: "vrij", tijden: [] }],
  mappen: [],
  projecten: [
    { id: "P", type: "project", overzicht: "werk", titel: "Grok-project", status: "open", ai: ai("aGrok") },
    { id: "Q", type: "project", overzicht: "werk", titel: "Claude-project", status: "open", ai: ai("aClaude") },
  ],
  taken: [
    { id: "t1", type: "taak", overzicht: "werk", project: "P", titel: "Gewoon voor Grok", omschrijving: "Grok-inhoud", status: "open" },
    { id: "t2", type: "taak", overzicht: "werk", project: "P", titel: "Toch voor Claude", omschrijving: "GEHEIM-VOOR-CLAUDE", status: "open", ai: ai("aClaude") },
    { id: "t3", type: "taak", overzicht: "werk", project: "P", titel: "Zelf doen", omschrijving: "GEHEIM-HANDMATIG", status: "open", ai: ai("handmatig") },
    { id: "q1", type: "taak", overzicht: "werk", project: "Q", titel: "Claude-taak", status: "open" },
    { id: "los", type: "taak", overzicht: "werk", titel: "Losse taak", status: "open" },
  ],
  koers: [], locaties: [], bezet: [], planning: [],
  aiToegang: [{ id: SLC, aid: "aClaude", naam: "Claude", toegang: ["Werk"] }, { id: SLG, aid: "aGrok", naam: "Grok", toegang: ["Werk"] }],
};
const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(data) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://test.tijdkompas.nl/#taken"),
  history: { replaceState() {} }, navigator: {}, matchMedia: () => ({ matches: false }),
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k] },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  scrollY: 0, scrollTo() {}, confirm: () => true, alert() {}, prompt: () => "",
  structuredClone: globalThis.structuredClone, HTMLElement: window.HTMLElement,
  fetch: async () => new Response("nee", { status: 404 }), CSS: { escape: (s) => String(s).replace(/["\\]/g, "\\$&") },
})) zet(k, v);
window.top = window.self = window;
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
const claude = opslag.d.aiToegang[0], grok = opslag.d.aiToegang[1];
const link = (ag) => JSON.parse(C.aiDocVoor(ag, "", "uidIk").doc.json);

// ---------- 1. wie ziet wat ----------
let g = link(grok), c = link(claude);
const pG = g.taken.find(x => x.id === "P");
if (!pG || pG.taken.map(x => x.id).join() !== "t1") fout("Grok ziet in zijn project niet alleen t1: " + JSON.stringify(pG?.taken?.map(x => x.id)));
if (JSON.stringify(g).includes("GEHEIM")) fout("Grok ziet de inhoud van taken die bij een ander horen");
const bij = pG?.bij_anderen || [];
if (bij.length !== 2 || !bij.some(x => x.titel === "Toch voor Claude" && x.bij === "Claude") || !bij.some(x => x.titel === "Zelf doen" && /eigenaar/.test(x.bij))) fout("bij_anderen klopt niet: " + JSON.stringify(bij));
if (C.aiMag(grok, "t2") || C.aiMag(grok, "t3") || !C.aiMag(grok, "t1")) fout("aiMag van Grok klopt niet voor taken bij een ander");
const t2C = c.taken.find(x => x.id === "t2");
if (!t2C || t2C.project?.titel !== "Grok-project" || !t2C.omschrijving?.includes("GEHEIM-VOOR-CLAUDE")) fout("Claude ziet zijn taak in het Grok-project niet (met projectnaam)");
if (JSON.stringify(c).includes("GEHEIM-HANDMATIG") || JSON.stringify(c).includes("Grok-inhoud")) fout("Claude ziet taken die niet van hem zijn");
if (!C.aiMag(claude, "t2") || C.aiMag(claude, "t1")) fout("aiMag van Claude klopt niet");
if (C.alleAgenten().some(a => a.aid === "handmatig")) fout("handmatig staat tussen de agenten (zou een AI-link krijgen)");

// ---------- 2. handmatig = van jou ----------
if (D.agentNaam("handmatig") !== "Voor jou" || !D.isHandmatig(T("t3")) || D.isHandmatig(T("t2"))) fout("naam of herkenning van handmatig klopt niet");
if (!D.isMijn(T("t3")) || D.isMijn(T("t1")) || D.isMijn(T("t2"))) fout("isMijn: handmatig hoort van jou te zijn, AI-taken niet");
if (D.afwijkendVan(T("t2")) !== "aGrok" || D.afwijkendVan(T("t1")) !== "") fout("afwijkendVan klopt niet");
location.hash = "#taken"; bewaar();
const r3 = document.querySelector('#main [data-id="t3"]');
if (!r3 || !r3.className.includes("handmatig")) fout("handmatige taak niet gemarkeerd in de takenlijst: " + r3?.className);
if (document.querySelector('#main [data-id="t1"]')?.className.includes("handmatig")) fout("gewone AI-taak gemarkeerd als handmatig");

// ---------- 3. agent maakt handmatige taak, met sleutel ----------
let id = 0;
const mld = (taak, velden) => ({ id: "m" + (++id), taak, door: "Claude", tijd: { toDate: () => new Date() }, ...velden });
const bron = (lijst) => ({ lees: async (k) => k === SLC ? lijst.splice(0) : [], wis: async () => {} });
const hand = () => opslag.d.taken.filter(x => x.handSleutel === "worker-tijdkompas-agenda");
await A.aiVerwerk(bron([mld("q1", { nieuw: JSON.stringify([{ voor: "handmatig", sleutel: "Worker-Tijdkompas-Agenda", titel: "Worker tijdkompas-agenda bijwerken", omschrijving: "1. Plak versie v196" }]) })]));
let h = hand();
if (h.length !== 1 || h[0].project !== "Q" || !D.isHandmatig(h[0]) || h[0].omschrijving !== "1. Plak versie v196" || h[0].ai.door == null && false) fout("handmatige taak niet goed aangemaakt: " + JSON.stringify(h));
await A.aiVerwerk(bron([mld("q1", { nieuw: JSON.stringify([{ voor: "handmatig", sleutel: "worker-tijdkompas-agenda", titel: "Worker tijdkompas-agenda bijwerken (v197)", omschrijving: "1. Plak versie v197" }]) })]));
h = hand();
if (h.length !== 1 || h[0].omschrijving !== "1. Plak versie v197" || !/v197/.test(h[0].titel) || !h[0].ai.log.some(l => /Bijgewerkt door Claude/.test(l.tekst))) fout("zelfde sleutel maakte geen update (of dubbel): " + JSON.stringify(h.map(x => [x.titel, x.omschrijving])));
// in het Grok-project, via zijn eigen taak t2
await A.aiVerwerk(bron([mld("t2", { nieuw: JSON.stringify([{ voor: "handmatig", titel: "Firebase-regels publiceren", omschrijving: "Stappen…" }]) })]));
const fb = opslag.d.taken.find(x => x.titel === "Firebase-regels publiceren");
if (!fb || fb.project !== "P" || !D.isHandmatig(fb)) fout("handmatige taak via eigen taak in andermans project niet aangemaakt");
// niet via een taak die niet op zijn link staat
const n0 = opslag.d.taken.length;
await A.aiVerwerk(bron([mld("t1", { nieuw: JSON.stringify([{ voor: "handmatig", titel: "Mag niet" }]) })]));
if (opslag.d.taken.length !== n0 || opslag.d.taken.some(x => x.titel === "Mag niet")) fout("handmatige taak aangemaakt via een taak die niet op de link staat");
// afgerond → zelfde sleutel maakt een nieuwe
D.rondAf(hand()[0]);
await A.aiVerwerk(bron([mld("q1", { nieuw: JSON.stringify([{ voor: "handmatig", sleutel: "worker-tijdkompas-agenda", titel: "Worker opnieuw", omschrijving: "v198" }]) })]));
if (hand().filter(x => x.status !== "klaar").length !== 1 || hand().length !== 2) fout("na afronden geen nieuwe handmatige taak met dezelfde sleutel");
// gewone 'nieuw' blijft werken
await A.aiVerwerk(bron([mld("q1", { nieuw: JSON.stringify([{ titel: "Gewone deeltaak" }]) })]));
const gw = opslag.d.taken.find(x => x.titel === "Gewone deeltaak");
if (!gw || gw.project !== "Q" || D.isHandmatig(gw) || D.aiAgent(gw) !== "aClaude") fout("gewone nieuwe taak in het project werkt niet meer");

// ---------- 4. deeltaken met omschrijving ----------
await A.aiVerwerk(bron([mld("q1", { deeltaken: JSON.stringify([{ titel: "Stap A", klaar: true, omschrijving: "Uitleg bij A" }, { titel: "Stap B", klaar: false }]) })]));
if (T("q1").deeltaakInfo?.["Stap A"] !== "Uitleg bij A" || "Stap B" in (T("q1").deeltaakInfo || {})) fout("deeltaak-omschrijving niet bewaard: " + JSON.stringify(T("q1").deeltaakInfo));
c = link(claude);
const q1C = c.taken.find(x => x.id === "Q")?.taken.find(x => x.id === "q1");
if (q1C?.deeltaken?.[0]?.omschrijving !== "Uitleg bij A" || "omschrijving" in (q1C?.deeltaken?.[1] || {})) fout("deeltaak-omschrijving niet op de AI-link: " + JSON.stringify(q1C?.deeltaken));
// ontsmetten bij laden
opslag.vervang({ ...structuredClone(opslag.d), taken: opslag.d.taken.map(x => x.id === "q1" ? { ...x, deeltaakInfo: { "Stap A": "<b>x</b>", nummer: 5 }, handSleutel: "<script>" } : x) });
if (T("q1").handSleutel !== undefined || T("q1").deeltaakInfo?.nummer !== undefined || T("q1").deeltaakInfo?.["Stap A"] !== "<b>x</b>") fout("ontsmetten van deeltaakInfo/handSleutel klopt niet");

// ---------- 5. doorgeefluik ----------
const bronW = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { meldingOpslaan };";
let opgeslagen = null;
globalThis.fetch = async (url, o = {}) => { if (o.method === "POST") { opgeslagen = JSON.parse(o.body).fields; return new Response("{}"); } return new Response(JSON.stringify({ documents: [] })); };
const W = await import("data:text/javascript;base64," + Buffer.from(bronW).toString("base64"));
let r = await W.meldingOpslaan(SLC, { taak: "q1", nieuw: [{ voor: "Handmatig", sleutel: "Worker-X", titel: "Doe dit", omschrijving: "stap" }, { titel: "Gewoon", voor: "iemand", sleutel: "<x>" }],
  deeltaken: [{ titel: "A", klaar: true, omschrijving: "Uitleg" }] });
const nw = JSON.parse(opgeslagen?.nieuw?.stringValue || "[]"), dl = JSON.parse(opgeslagen?.deeltaken?.stringValue || "[]");
if (r.status !== 200 || nw[0]?.voor !== "handmatig" || nw[0]?.sleutel !== "worker-x" || "voor" in nw[1] || "sleutel" in nw[1]) fout("doorgeefluik: voor/sleutel niet goed doorgegeven: " + JSON.stringify(nw));
if (dl[0]?.omschrijving !== "Uitleg") fout("doorgeefluik: deeltaak-omschrijving niet doorgegeven");
r = await W.meldingOpslaan(SLC, { taak: "q1", nieuw: Array.from({ length: 20 }, (_, i) => ({ titel: "T" + i, voor: "handmatig", omschrijving: "é".repeat(4000) })),
  deeltaken: Array.from({ length: 50 }, (_, i) => ({ titel: "D" + i, omschrijving: "x".repeat(2000) })) });
const nwT = opgeslagen?.nieuw?.stringValue || "", dlT = opgeslagen?.deeltaken?.stringValue || "";
let ok = true; try { JSON.parse(nwT); JSON.parse(dlT); } catch { ok = false; }
if (r.status !== 200 || !ok || nwT.length > 20000 || dlT.length > 20000 || JSON.parse(nwT).length !== 20 || JSON.parse(dlT).length !== 50) fout(`doorgeefluik: lange lijsten niet als geldige JSON binnen 20000 (${nwT.length}, ${dlT.length}, ok=${ok})`);

if (fouten.length) { console.log("✗ handmatig-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ handmatig-test geslaagd");
process.exit(0);
