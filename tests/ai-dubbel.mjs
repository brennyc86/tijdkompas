// Tijdkompas — test spoedfix: een melding met 'nieuw' maakt elke taak maar één keer, ook als meerdere apparaten/vensters
// (of live en de testomgeving, die dezelfde database delen) dezelfde melding verwerken voordat hij gewist is.
//  - zelfde melding twee keer verwerkt (wissen mislukte of kwam te laat) → geen dubbele taken
//  - de taak-id volgt uit de melding (op elk apparaat dezelfde) → bij het samenvoegen in de cloud één taak, geen drie
//  - een andere melding met dezelfde titels maakt wél nieuwe taken (bewust opnieuw gevraagd)
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const html = fs.readFileSync(ROOT + "/index.html", "utf8");
const SL = "c".repeat(40);
const ai = (agent) => ({ aan: true, agent, status: "open", deeltaken: [], log: [], chat: [], opmerking: "" });
const data = {
  versie: 2, demo: false,
  overzichten: [{ id: "werk", naam: "Werk", icoon: "💼", kleur: "#8a978e", modus: "vrij", tijden: [] }],
  mappen: [],
  projecten: [{ id: "P", type: "project", overzicht: "werk", titel: "Tijdkompas", status: "open", ai: ai("aClaude") }],
  taken: [{ id: "t1", type: "taak", overzicht: "werk", project: "P", titel: "Splitsen", status: "open" }],
  koers: [], locaties: [], bezet: [], planning: [],
  aiToegang: [{ id: SL, aid: "aClaude", naam: "Claude", toegang: ["Werk"] }],
};
const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(data) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://tijdkompas.nl/#taken"),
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
const { opslag } = await import(ROOT + "/js/data.js");
const vier = ["Firebase-regels", "Worker", "Google Cloud", "Azure"].map(titel => ({ titel, omschrijving: "stappen" }));
const melding = (id) => ({ id, taak: "t1", door: "Claude", tijd: { toDate: () => new Date() }, nieuw: JSON.stringify(vier) });
const bron = (lijst) => ({ lees: async (k) => k === SL ? lijst : [], wis: async () => {} });   // wissen 'mislukt': melding blijft staan
const tel = (titel) => opslag.d.taken.filter(x => x.titel === titel).length;

await A.aiVerwerk(bron([melding("mAbc123")]));
await A.aiVerwerk(bron([melding("mAbc123")]));   // tweede venster/apparaat, of opnieuw na een mislukte wis
await A.aiVerwerk(bron([melding("mAbc123")]));
for (const v of vier) if (tel(v.titel) !== 1) fout(`„${v.titel}” staat ${tel(v.titel)}× (verwacht 1)`);
const ids = opslag.d.taken.filter(x => x.titel === "Worker").map(x => x.id);
// een ander apparaat leidt dezelfde id af → bij samenvoegen in de cloud dezelfde taak
if (!ids[0] || !/^anmAbc123_1$/.test(ids[0])) fout("taak-id volgt niet uit de melding: " + ids[0]);
// bus-melding (id "bus:…") geeft een geldige id
await A.aiVerwerk(bron([{ ...melding("bus:mXyz"), nieuw: JSON.stringify([{ titel: "Via bus" }]) }]));
const bid = opslag.d.taken.find(x => x.titel === "Via bus")?.id || "";
if (!/^[A-Za-z0-9_-]{1,128}$/.test(bid)) fout("ongeldige id voor een bus-melding: " + bid);
// een nieuwe melding (andere id) mag wél opnieuw taken maken
await A.aiVerwerk(bron([melding("mNieuw9")]));
if (tel("Worker") !== 2) fout(`nieuwe melding maakte geen nieuwe taak (Worker ${tel("Worker")}×)`);

// v200 (test): ook een taak voor de eigenaar (voor: "handmatig") maar één keer, en bijwerken met sleutel maar één logregel
if (A.aiVerwerkHaak) {
  const hm = (id, oms) => ({ ...melding(id), nieuw: JSON.stringify([{ voor: "handmatig", sleutel: "worker-x", titel: "Worker bijwerken", omschrijving: oms }, { voor: "handmatig", titel: "Zonder sleutel" }]) });
  for (let k = 0; k < 3; k++) await A.aiVerwerk(bron([hm("mHand1", "v1")]));
  if (tel("Worker bijwerken") !== 1 || tel("Zonder sleutel") !== 1) fout(`handmatig dubbel: ${tel("Worker bijwerken")}× / ${tel("Zonder sleutel")}×`);
  for (let k = 0; k < 3; k++) await A.aiVerwerk(bron([hm("mHand2", "v2")]));
  const w = opslag.d.taken.find(x => x.titel === "Worker bijwerken");
  if (tel("Worker bijwerken") !== 1 || w?.omschrijving !== "v2" || (w?.ai?.log || []).filter(l => /Bijgewerkt/.test(l.tekst)).length !== 1) fout("bijwerken met sleutel niet één keer: " + JSON.stringify(w?.ai?.log?.map(l => l.tekst)));
  if (tel("Zonder sleutel") !== 2) fout("nieuwe melding zonder sleutel maakte geen nieuwe handmatige taak");
}

if (fouten.length) { console.log("✗ ai-dubbel-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ ai-dubbel-test geslaagd");
process.exit(0);
