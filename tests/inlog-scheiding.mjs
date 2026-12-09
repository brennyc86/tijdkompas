// Tijdkompas — test v168 (v182: taken van een project dat via 'Ook tonen in' in jouw lijst staat, niet licht): scheiding tussen je actieve inlog en je gekoppelde account op het AI-scherm, de AI-regel op
// Vandaag en binnen projecten in Taken.
// Draai met:  cd tests && npm install && node inlog-scheiding.mjs
//
// Ingelogd als "uidIk" (lijst Privé), gekoppeld aan "uidHoofd" (lijst Werk). Verwacht: eerst wat bij je actieve inlog hoort,
// dan een kopje 'Van je gekoppelde account' met die items licht (klasse elders); knoppen blijven er.
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [];
const fout = (x) => { fouten.push(x); };
const html = fs.readFileSync(ROOT + "/index.html", "utf8");

const AID = "aClaude1";
const nu = Date.now(), iso = (min) => new Date(nu - min * 60e3).toISOString();
const ai = (extra) => ({ aan: true, agent: AID, status: "open", deeltaken: [], log: [], chat: [], opmerking: "", ...extra });
const klaarAi = () => ai({ status: "beoordelen", log: [{ id: "l", t: iso(30), door: "Claude", tekst: "Klaar" }] });
const vraagAi = () => ai({ status: "bezig", chat: [{ id: "c", t: iso(20), van: "ai", naam: "Claude", tekst: "Rood of blauw?", vraag: true }] });
const berichtAi = () => ai({ status: "bezig", chat: [{ id: "b", t: iso(10), van: "ai", naam: "Claude", tekst: "Even een update" }] });
const T = (id, titel, overzicht, extra = {}) => ({ id, type: "taak", overzicht, titel, status: "open", ...extra });
const data = {
  versie: 2, demo: false,
  overzichten: [
    { id: "prive", naam: "Privé", icoon: "🏠", kleur: "#8a978e", modus: "vrij", tijden: [], eigenaar: "uidIk" },
    { id: "werk", naam: "Werk", icoon: "💼", kleur: "#8a978e", modus: "vrij", tijden: [], eigenaar: "uidHoofd" },
  ],
  mappen: [],
  projecten: [
    // project uit je gekoppelde account dat je via 'Ook tonen in' in je eigen lijst ziet, met taken in beide lijsten
    { id: "P", type: "project", overzicht: "werk", ookIn: ["prive"], titel: "Gedeeld project", status: "open", looptijd: "kort" },
    // eigen langlopend project met een deelproject; taken in beide lijsten
    { id: "Q", type: "project", overzicht: "prive", titel: "Eigen project", status: "open", looptijd: "lang" },
    { id: "R", type: "project", overzicht: "prive", ouder: "Q", titel: "Deelproject", status: "open", looptijd: "kort" },
  ],
  taken: [
    T("kE", "Zebra beoordelen", "prive", { ai: klaarAi() }), T("kG", "Aap beoordelen", "werk", { ai: klaarAi() }),
    T("vE", "Zebra vraag", "prive", { ai: vraagAi() }), T("vG", "Aap vraag", "werk", { ai: vraagAi() }),
    T("bE", "Zebra bericht", "prive", { ai: berichtAi() }), T("bG", "Aap bericht", "werk", { ai: berichtAi() }),
    T("wE", "Zebra werk", "prive", { ai: ai({ status: "bezig" }) }), T("wG", "Aap werk", "werk", { ai: ai({ status: "bezig" }) }),
    T("pG1", "Appel", "werk", { project: "P" }), T("pE1", "Banaan", "prive", { project: "P" }), T("pG2", "Citroen", "werk", { project: "P" }),
    T("qG", "Aap", "werk", { project: "Q" }), T("qE", "Zon", "prive", { project: "Q" }),
    T("rG", "Aardbei", "werk", { project: "R" }), T("rE", "Mango", "prive", { project: "R" }),
    // eigen ookIn van de taak telt wel: deze taak uit Werk staat ook in Privé
    T("pO", "Druif", "werk", { project: "P", ookIn: ["prive"] }),
  ],
  koers: [], locaties: [], bezet: [], planning: [],
  aiToegang: [{ id: "x".repeat(40), aid: AID, naam: "Claude", toegang: ["Privé", "Werk"] }],
  aiWacht: {
    [AID]: { soort: "toestemming", waar: "terminal", taak: "kG", t: iso(5) },
    aEigen: { soort: "toestemming", waar: "terminal", taak: "vE", t: iso(5), naam: "Eigen" },
  },
};

const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(data) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://brennyc86.github.io/tijdkompas/#ai"),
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
const { opslag, bewaar, sessie } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
sessie.ik = "uidIk"; sessie.familie = ["uidHoofd", "uidIk"]; C.cloud.familie = ["uidHoofd", "uidIk"]; C.cloud.hoofdUid = "uidHoofd";
const main = document.querySelector("#main");
const scherm = (h) => { globalThis.location.hash = h; bewaar(); };

/** In een blok: staat het eigen item vóór het kopje, het gekoppelde erna en licht? */
function controleer(blok, naam, eigenSel, gekSel) {
  if (!blok) { fout(`${naam}: blok ontbreekt`); return; }
  const h = blok.innerHTML, e = blok.querySelector(eigenSel), g = blok.querySelector(gekSel), kop = blok.querySelector(".gekoppeldkop");
  if (!e || !g) { fout(`${naam}: item ontbreekt (eigen ${!!e}, gekoppeld ${!!g})`); return; }
  if (!kop) { fout(`${naam}: geen kopje 'Van je gekoppelde account'`); return; }
  if (!/Van je gekoppelde account/.test(kop.textContent)) fout(`${naam}: kopje zegt "${kop.textContent}"`);
  const pe = h.indexOf(eigenSel.match(/"([^"]+)"/)[1]), pk = h.indexOf("gekoppeldkop"), pg = h.indexOf(gekSel.match(/"([^"]+)"/)[1]);
  if (!(pe < pk && pk < pg)) fout(`${naam}: volgorde niet eigen → kopje → gekoppeld (${pe}, ${pk}, ${pg})`);
  const rij = (el) => el.closest(".airij, .aiwachtrij, .item");
  if (rij(e)?.classList.contains("elders")) fout(`${naam}: eigen item is licht`);
  if (!rij(g)?.classList.contains("elders")) fout(`${naam}: gekoppeld item is niet licht`);
}

// ---- 1. AI-scherm ----
scherm("#ai");
const paneel = (sel) => main.querySelector(sel);
controleer([...main.querySelectorAll(".aibeoordeel")].find(p => /Ter beoordeling/.test(p.textContent)), "Ter beoordeling", '[data-aigoed="kE"]', '[data-aigoed="kG"]');
controleer(paneel(".aivragen"), "Vragen", '[data-aiantwoordstuur="vE"]', '[data-aiantwoordstuur="vG"]');
controleer(paneel(".aiberichten"), "Nieuwe berichten", '[data-aigelezen="bE"]', '[data-aigelezen="bG"]');
controleer(paneel(".aiwacht"), "Wachtende agenten", '[data-aiwachtweg="aEigen"]', `[data-aiwachtweg="${AID}"]`);
{
  // werkblok: na de kop '🤖 Je AI-agenten'
  const h = main.innerHTML, i = h.indexOf("🤖 Je AI-agenten"), rest = h.slice(i);
  const pe = rest.indexOf('data-id="wE"'), pk = rest.indexOf("gekoppeldkop"), pg = rest.indexOf('data-id="wG"');
  if (i < 0 || !(pe >= 0 && pe < pk && pk < pg)) fout(`Werkblok: volgorde niet eigen → kopje → gekoppeld (${pe}, ${pk}, ${pg})`);
  const wG = [...main.querySelectorAll('[data-id="wG"]')].at(-1), wE = [...main.querySelectorAll('[data-id="wE"]')].at(-1);
  if (!wG?.classList.contains("elders")) fout("Werkblok: gekoppeld item is niet licht");
  if (wE?.classList.contains("elders")) fout("Werkblok: eigen item is licht");
}
// knoppen blijven werken: gekoppelde taak goedkeuren vanaf het AI-scherm
main.querySelector('[data-aigoed="kG"]')?.dispatchEvent(new window.Event("click", { bubbles: true }));
await new Promise(r => setTimeout(r, 5));
if (opslag.d.taken.find(t => t.id === "kG")?.status !== "klaar") fout("Goedkeuren van een gekoppelde taak werkte niet");
opslag.d.taken.find(t => t.id === "kG").status = "open"; opslag.d.taken.find(t => t.id === "kG").ai.status = "beoordelen";

// ---- 2. AI-regel op Vandaag ----
scherm("#vandaag");
{
  const r = main.querySelector(".aiaandacht");
  if (!r) fout("Vandaag: geen AI-regel");
  else {
    const e = r.querySelector(".aieigen"), g = r.querySelector(".aigekoppeld");
    if (!e || !g) fout(`Vandaag: AI-regel niet gesplitst (eigen ${!!e}, gekoppeld ${!!g})`);
    else {
      if (!g.classList.contains("elders")) fout("Vandaag: gekoppeld deel is niet licht");
      if (r.innerHTML.indexOf("aieigen") > r.innerHTML.indexOf("aigekoppeld")) fout("Vandaag: gekoppeld deel staat vóór het eigen deel");
      for (const [el, wat] of [[e, "eigen"], [g, "gekoppeld"]]) {
        if (!/1 ter beoordeling/.test(el.textContent) || !/1 vraag\b/.test(el.textContent) || !/1 nieuw bericht/.test(el.textContent) || !/1 agent wacht/.test(el.textContent))
          fout(`Vandaag: telling ${wat} klopt niet: "${el.textContent}"`);
      }
    }
  }
}

// ---- 3. Taken per project: eerst taken uit lijsten van je actieve inlog (alfabetisch), dan die van gekoppelde (alfabetisch, licht) ----
scherm("#taken");
{
  const groep = (pid) => main.querySelector(`.groepkop[data-id="${pid}"]`)?.closest(".groep");
  const volgorde = (pid) => [...(groep(pid)?.querySelectorAll(".lijst > [data-id][data-type=taak]") || [])].map(el => el.dataset.id);
  const licht = (id) => main.querySelector(`.lijst [data-id="${id}"][data-type=taak]`)?.classList.contains("elders");
  const verwacht = { P: ["pE1", "pO", "pG1", "pG2"], Q: ["qE", "qG"], R: ["rE", "rG"] };
  for (const [pid, v] of Object.entries(verwacht)) {
    const echt = volgorde(pid);
    if (echt.join() !== v.join()) fout(`Taken, project ${pid}: volgorde ${echt.join(", ")} i.p.v. ${v.join(", ")}`);
  }
  for (const id of ["pE1", "pO", "qE", "rE"]) if (licht(id)) fout(`Taken: ${id} (lijst van je actieve inlog) is licht`);
  // v182: taken van een project dat via 'Ook tonen in' in jouw lijst staat (P), zijn niet licht; ze staan wel achter je eigen taken
  for (const id of ["pG1", "pG2"]) if (licht(id)) fout(`Taken: ${id} (project via 'Ook tonen in' in jouw lijst) is licht`);
  for (const id of ["qG", "rG"]) if (!licht(id)) fout(`Taken: ${id} (lijst van je gekoppelde account) is niet licht`);
  // het project zelf blijft (via 'Ook tonen in') bij je eigen account
  if (main.querySelector('.groepkop[data-id="P"]')?.classList.contains("elders")) fout("Taken: project P (ook in jouw lijst) is licht");
}
console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ inlog-scheiding-test geslaagd");
process.exit(fouten.length ? 1 : 0);
