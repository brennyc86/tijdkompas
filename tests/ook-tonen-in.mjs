// Tijdkompas — test v182: wat via 'Ook tonen in' (ookIn) in een lijst van je actieve inlog staat, is een volwaardig eigen item:
// nooit licht (class elders/vangelinkt/ander), ook niet de deelprojecten en taken eronder, in Taken, Projecten, Vandaag, AI,
// Matrix en ingeplande blokken in de agenda/tijdlijn. Echt gekoppelde items (zonder ookIn) blijven licht.
// Ingelogd als "uidIk" (Privé), gekoppeld aan "uidHoofd" (Werk). Het langlopende project "Tijdkompas" staat in Werk met
// ookIn Privé; eronder een AI-deelproject en taken, allemaal in Werk. "Kantoorzaak" staat alleen in Werk (blijft licht).
// Draai met:  cd tests && npm install && node ook-tonen-in.mjs
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [];
const fout = (x) => { fouten.push(x); };
const html = fs.readFileSync(ROOT + "/index.html", "utf8");

const Echt = Date, VAST = new Echt(); VAST.setHours(11, 0, 0, 0);
let stap = 0;
class NepDate extends Echt { constructor(...a) { super(...(a.length ? a : [VAST.getTime() + stap])); } static now() { return VAST.getTime() + stap; } }
globalThis.Date = NepDate;
const op = (u, m = 0) => { const x = new Echt(VAST); x.setHours(u, m, 0, 0); return x.toISOString(); };
const vd = (() => { const x = new Echt(VAST); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; })();

const ai = { aan: true, agent: "aC", status: "bezig", deeltaken: [], log: [], chat: [], opmerking: "" };
const T = (id, titel, overzicht, extra = {}) => ({ id, type: "taak", overzicht, titel, status: "open", urgent: true, belangrijk: true, wie: ["ik"], wachtOp: [], deadline: vd, ...extra });
const data = {
  versie: 2, demo: false,
  overzichten: [
    { id: "prive", naam: "Privé", icoon: "🏠", kleur: "#3a7", modus: "vrij", tijden: [], eigenaar: "uidIk" },
    { id: "werk", naam: "Werk", icoon: "💼", kleur: "#37a", modus: "vrij", tijden: [], eigenaar: "uidHoofd" },
  ],
  mappen: [], koers: [],
  projecten: [
    { id: "TK", type: "project", overzicht: "werk", ookIn: ["prive"], titel: "Tijdkompas", status: "open", looptijd: "lang", belangrijk: true },
    { id: "TKa", type: "project", overzicht: "werk", ouder: "TK", titel: "Tijdkompas AI-deel", status: "open", looptijd: "kort", belangrijk: true, ai },
    { id: "KZ", type: "project", overzicht: "werk", titel: "Kantoorzaak", status: "open", looptijd: "kort", belangrijk: true },
  ],
  taken: [
    T("t1", "Agenda bijwerken", "werk", { project: "TKa", ai: { ...ai, status: "beoordelen" } }),
    T("t2", "Logo maken", "werk", { project: "TK" }),
    T("t3", "Losse ookIn-taak", "werk", { ookIn: ["prive"] }),
    T("k1", "Kantoortaak", "werk", { project: "KZ" }),
    T("p1", "Eigen taak", "prive"),
  ],
  locaties: [{ id: "thuis", naam: "Thuis", icoon: "🏠", reistijd: 0 }],
  beschikbaar: [{ dagen: [0, 1, 2, 3, 4, 5, 6], van: "07:00", tot: "23:00" }],
  bezet: [],
  planning: [
    { id: "b1", item: "t2", overzicht: "werk", titel: "Logo maken", start: op(13), eind: op(14), vast: false },
    { id: "b2", item: "k1", overzicht: "werk", titel: "Kantoortaak", start: op(15), eind: op(16), vast: false },
  ],
  aiToegang: [{ id: "x".repeat(40), aid: "aC", naam: "Claude", toegang: ["Privé", "Werk"] }],
  afwezig: {}, instellingen: {},
};

const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(data) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://brennyc86.github.io/tijdkompas/#taken"),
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

await import(ROOT + "/js/app.js");
const { bewaar, sessie } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
sessie.ik = "uidIk"; sessie.familie = ["uidHoofd", "uidIk"]; C.cloud.familie = ["uidHoofd", "uidIk"]; C.cloud.hoofdUid = "uidHoofd";
C.cloud.gebruiker = { uid: "uidIk", naam: "Test Persoon", email: "" };
const main = document.querySelector("#main");
const scherm = (h) => { stap += 3000; globalThis.location.hash = h; bewaar(); };
const LICHT = /\b(elders|vangelinkt|famblok|neutraal)\b/;
const OOKIN = ["TK", "TKa", "t1", "t2", "t3", "b1"], ECHT = ["KZ", "k1", "b2"];
/** Elk element voor dit id: licht of niet? (de dichtstbijzijnde rij of het blok zelf) */
function kijk(naam) {
  for (const id of [...OOKIN, ...ECHT]) {
    const els = [...main.querySelectorAll(`[data-id="${id}"], [data-sub="${id}"], [data-blok="${id}"], [data-aigoed="${id}"]`)];
    for (const el of els) {
      const rij = el.closest(".airij, .item, .groepkop, .wblok, .tblok, .prow, .projectkaart") || el;
      const licht = LICHT.test(rij.className) || LICHT.test(el.className) || !!el.closest(".elders");
      if (OOKIN.includes(id) && licht) fout(`${naam}: ${id} (via 'Ook tonen in' in Privé) is licht (${rij.className})`);
    }
  }
}
for (const h of ["#taken", "#projecten", "#vandaag", "#ai", "#matrix", "#agenda"]) { scherm(h); kijk(h); }
// echte werkitems (zonder ookIn) blijven licht
scherm("#taken");
for (const id of ["k1"]) if (!main.querySelector(`[data-id="${id}"]`)?.classList.contains("elders")) fout(`Taken: ${id} (alleen in Werk) is niet licht`);
// ---- alleen Privé aan (zoals je met je privé-inlog kijkt): alles van Tijdkompas staat er, niet licht; Kantoorzaak niet ----
scherm("#taken");
document.querySelector('#ovChips .ovchip[data-ov="prive"]')?.dispatchEvent(new window.Event("click", { bubbles: true }));
{
  const a = JSON.parse(mem.tk_actief || "null");
  if (JSON.stringify(a) !== '["prive"]') fout(`Lijstkeuze: alleen Privé lukte niet (${mem.tk_actief})`);
}
for (const h of ["#taken", "#projecten", "#vandaag", "#matrix", "#agenda"]) {
  scherm(h); kijk(h + " (alleen Privé)");
  if (h !== "#vandaag" && main.querySelector('[data-id="k1"], [data-blok="b2"]')) fout(`${h} (alleen Privé): echte werktaak staat erin`);
}
scherm("#taken");
for (const id of ["t1", "t2", "t3", "TKa"]) if (!main.querySelector(`[data-id="${id}"]`)) fout(`Taken (alleen Privé): ${id} ontbreekt`);
scherm("#agenda");
if (!main.querySelector('[data-blok="b1"]')) fout("Agenda (alleen Privé): blok van de ookIn-taak ontbreekt");
if (main.querySelector('[data-blok="b2"]')) fout("Agenda (alleen Privé): blok van een echte werktaak staat erin");
scherm("#vandaag");
if (!/Logo maken/.test(main.querySelector('.dagtijd [data-blok="b1"]')?.textContent || "")) fout("Vandaag (alleen Privé): blok van de ookIn-taak niet met naam in de tijdlijn");
// in de agenda-week staat het ingeplande blok van een ookIn-taak er met naam, niet licht
scherm("#agenda");
{
  const b1 = main.querySelector('[data-blok="b1"]'), b2 = main.querySelector('[data-blok="b2"]');
  if (!b1) fout("Agenda: blok van de ookIn-taak ontbreekt");
  if (b2 && !LICHT.test(b2.className)) fout("Agenda: blok van een echte werktaak is niet licht");
}
// op Vandaag: het blok van de ookIn-taak met naam in de tijdlijn, niet als neutraal 'Werk'
scherm("#vandaag");
{
  const b1 = main.querySelector('.dagtijd [data-blok="b1"]');
  if (!b1 || !/Logo maken/.test(b1.textContent)) fout("Vandaag: blok van de ookIn-taak niet met naam in de tijdlijn");
}
console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ ook-tonen-in-test geslaagd");
process.exit(fouten.length ? 1 : 0);
