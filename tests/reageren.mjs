// Tijdkompas — test v241: reageren op een taakje in 'Voor jou te doen' (vraag en antwoord met de agent). Draait in Actions.
//  - bij elk 🖐-taakje (deeltaak én handmatige taak) een knop 💬 Reageer / vraag; versturen zet het bericht in het gesprek van de
//    AI-taak van de agent, met over = het taakje
//  - op de AI-link: gesprek met 'over' (titel van het taakje) en 'aandacht' (antwoord, met 'over') → seintje zoals bij elk bericht
//  - antwoord van de agent met eerste regel 'Over: …' komt bij het taakje (zonder die regel); een onbekende verwijzing laat de tekst heel
//  - een goedgekeurde taak met een open 🖐-taakje blijft op de link (ook na 14 dagen), en de agent kan daar nog 🖐-taakjes bijwerken
//  - vervangen: 'Vervangt: <oude titel>' (deeltaak) of 'Vervangt: <sleutel>' (handmatige taak) sluit het oude; het gesprek gaat mee
//  - oude handmatige taken (zonder herkomst) praten via het project van de agent die ze maakte
//  - veilig.js houdt over, aiHerkomst en deelVervangen heel; het doorgeefluik laat de regels 'Over:'/'Vervangt:' ongemoeid
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const html = fs.readFileSync(ROOT + "/index.html", "utf8");
const SLC = "c".repeat(40);
const dagen = (n) => new Date(Date.now() - n * 864e5).toISOString();
const ai = (agent, extra = {}) => ({ aan: true, agent, status: "bezig", deeltaken: [], log: [], chat: [], opmerking: "", ...extra });
const data = {
  versie: 2, demo: false,
  overzichten: [{ id: "werk", naam: "Werk", icoon: "💼", kleur: "#8a978e", modus: "vrij", tijden: [] }],
  mappen: [],
  projecten: [{ id: "Q", type: "project", overzicht: "werk", titel: "Nieuwe domeinen", status: "open", ai: ai("aClaude") }],
  taken: [
    { id: "q1", type: "taak", overzicht: "werk", project: "Q", titel: "Mailserver inrichten", status: "open",
      ai: ai("aClaude", { deeltaken: [{ id: "d0", titel: "DNS aanpassen", klaar: true }, { id: "d1", titel: "🖐 Reverse DNS instellen in Hetzner", klaar: false }] }),
      deeltaakInfo: { "🖐 Reverse DNS instellen in Hetzner": "1. Ga naar console.hetzner.com\n2. Networking → Edit Reverse DNS" } },
    { id: "q3", type: "taak", overzicht: "werk", project: "Q", titel: "Spamfilter", status: "klaar", klaarOp: dagen(20),
      ai: ai("aClaude", { deeltaken: [{ id: "d0", titel: "Regels gezet", klaar: true }, { id: "d1", titel: "🖐 Barracuda aanmelden", klaar: false }] }),
      deeltaakInfo: { "Regels gezet": "SpamAssassin aangepast", "🖐 Barracuda aanmelden": "1. Open barracudacentral.org" } },
    { id: "q4", type: "taak", overzicht: "werk", project: "Q", titel: "Heel oud", status: "klaar", klaarOp: dagen(20),
      ai: ai("aClaude", { deeltaken: [{ id: "d0", titel: "Klaar", klaar: true }] }) },
    { id: "h0", type: "taak", overzicht: "werk", project: "Q", titel: "Firestore-regels publiceren", omschrijving: "1. Open Firebase", status: "open",
      ai: ai("handmatig", { status: "open", log: [{ id: "l0", t: dagen(1), door: "Claude", tekst: "Aangemaakt door Claude: dit moet jij doen" }] }) },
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
const V = await import(ROOT + "/js/veilig.js");
const { opslag, bewaar } = D;
const T = (id) => opslag.d.taken.find(t => t.id === id);
const claude = opslag.d.aiToegang[0];
const link = () => JSON.parse(C.aiDocVoor(claude, "", "uidIk").doc.json);
const opLink = (id) => { const zoek = (l) => { for (const x of l || []) { if (x.id === id) return x; const y = zoek(x.taken); if (y) return y; } return null; }; return zoek(link().taken); };
let id = 0;
const mld = (taak, velden) => { const t = new Date(); return { id: "m" + (++id), taak, door: "Claude", tijd: { toDate: () => t }, ...velden }; };
const bron = (lijst) => ({ lees: async (k) => k === SLC ? lijst.splice(0) : [], wis: async () => {} });
const teken = () => { location.hash = "#ai"; bewaar(); };
const klik = async (sel) => { const b = document.querySelector(sel); if (!b) return false; b.dispatchEvent(new window.Event("click", { bubbles: true })); await new Promise(r => setTimeout(r, 15)); return true; };
const rij = (k) => [...document.querySelectorAll("#main [data-voorjou]")].find(r => r.dataset.voorjou === k);
/** Reageer-knop, tekst intypen, versturen */
async function reageer(k, tekst) {
  if (!await klik(`#main [data-voorjoureageer="${k}"]`)) { fout(`geen knop Reageer / vraag bij ${k}`); return; }
  const vak = rij(k)?.querySelector("textarea[data-voorjoutekst]");
  if (!vak) { fout(`geen tekstvak na Reageer / vraag bij ${k}`); return; }
  vak.value = tekst;
  if (!await klik(`#main [data-voorjoustuur="${k}"]`)) fout(`geen knop Versturen bij ${k}`);
}

// ---------- 0. een handmatige taak via 'nieuw' krijgt een herkomst ----------
await A.aiVerwerk(bron([mld("q1", { nieuw: JSON.stringify([{ voor: "handmatig", sleutel: "worker-tijdkompas-agenda", titel: "Worker tijdkompas-agenda bijwerken", omschrijving: "1. Open Cloudflare" }]) })]));
const h1 = opslag.d.taken.find(t => t.handSleutel === "worker-tijdkompas-agenda");
if (!h1 || h1.aiHerkomst?.taak !== "q1") fout("handmatige taak uit 'nieuw' heeft geen herkomst q1: " + JSON.stringify(h1?.aiHerkomst));

// ---------- 1. knoppen in het blok ----------
teken();
const rijen = [...document.querySelectorAll("#main [data-voorjou]")].map(r => r.dataset.voorjou).sort();
const verwacht = ["q1:d1", "q3:d1", "h0", h1?.id].sort();
if (rijen.join() !== verwacht.join()) fout("taakjes in het blok: " + rijen.join() + " (verwacht " + verwacht.join() + ")");
for (const k of verwacht) if (!rij(k)?.querySelector("[data-voorjoureageer]")) fout(`taakje ${k} heeft geen knop 💬 Reageer / vraag`);
if (document.querySelector("#main textarea[data-voorjoutekst]")) fout("tekstvak staat al open zonder dat je op Reageer klikte");

// ---------- 2. vraag over een 🖐-deeltaak ----------
await reageer("q1:d1", "Ik zie geen Networking-tab, waar zit dat?");
let laatst = T("q1").ai.chat.at(-1);
if (laatst?.van !== "ik" || laatst.over !== "🖐 Reverse DNS instellen in Hetzner" || !/Networking-tab/.test(laatst.tekst)) fout("bericht niet goed in het gesprek van q1: " + JSON.stringify(laatst));
if (T("q1").ai.status !== "bezig") fout("reageren op een taakje veranderde de status van de taak: " + T("q1").ai.status);
let L = link();
let g = opLink("q1")?.gesprek?.at(-1);
if (g?.van !== "eigenaar" || g.over !== "🖐 Reverse DNS instellen in Hetzner") fout("op de AI-link mist over/van bij het bericht: " + JSON.stringify(g));
let a = L.aandacht.find(x => x.taak === "q1");
if (a?.reden !== "antwoord" || a.over !== "🖐 Reverse DNS instellen in Hetzner") fout("aandacht voor q1 klopt niet (seintje): " + JSON.stringify(L.aandacht));
if (!L.uitleg.some(r => r.includes("Over: ") && r.includes("Vervangt: "))) fout("uitleg op de AI-link noemt Over:/Vervangt: niet");
teken();
if (!/Networking-tab/.test(rij("q1:d1")?.textContent || "")) fout("jouw bericht staat niet bij het taakje");
if (rij("q1:d1")?.querySelector("textarea[data-voorjoutekst]")) fout("tekstvak blijft open na versturen");

// ---------- 3. antwoord van de agent ----------
await A.aiVerwerk(bron([mld("q1", { bericht: "Over: 🖐 Reverse DNS instellen in Hetzner\nKlik eerst op je server; de tab heet Networking.", door: "Claude" })]));
laatst = T("q1").ai.chat.at(-1);
if (laatst?.van !== "ai" || laatst.over !== "🖐 Reverse DNS instellen in Hetzner" || /^Over:/.test(laatst.tekst) || !/tab heet Networking/.test(laatst.tekst)) fout("antwoord van de agent niet bij het taakje: " + JSON.stringify(laatst));
if (link().aandacht.some(x => x.taak === "q1")) fout("na het antwoord van de agent staat q1 nog in aandacht");
teken();
const t1 = rij("q1:d1")?.textContent || "";
if (!/Networking-tab/.test(t1) || !/tab heet Networking/.test(t1) || /Over:/.test(t1)) fout("gesprek bij het taakje niet compleet: " + t1.replace(/\s+/g, " ").slice(0, 300));
if (!rij("q1:d1")?.querySelector('.voorjougesprek [data-ai-gegenereerd="ja"]')) fout("antwoord van de agent niet gemarkeerd als AI");
// zonder 🖐 en in andere letters werkt het ook; een onbekend taakje: tekst blijft heel, geen over
await A.aiVerwerk(bron([mld("q1", { bericht: "over: reverse dns instellen in hetzner\nNog een tip." }), mld("q1", { bericht: "Over: het weer\nGewoon bericht." })]));
const [c1, c2] = T("q1").ai.chat.slice(-2);
if (c1.over !== "🖐 Reverse DNS instellen in Hetzner" || c1.tekst !== "Nog een tip.") fout("verwijzing zonder 🖐/hoofdletters niet herkend: " + JSON.stringify(c1));
if (c2.over || c2.tekst !== "Over: het weer\nGewoon bericht.") fout("onbekende verwijzing veranderde het bericht: " + JSON.stringify(c2));

// ---------- 4. goedgekeurde taak (20 dagen) met open 🖐: op de link, reageren, vervangen ----------
if (!opLink("q3")) fout("goedgekeurde taak met open 🖐 (20 dagen) staat niet meer op de link");
if (opLink("q4")) fout("goedgekeurde taak zonder 🖐 van 20 dagen staat ten onrechte op de link");
teken();
await reageer("q3:d1", "Barracuda wil een bedrijfsnaam; kan ik dit beter anders doen?");
a = link().aandacht.find(x => x.taak === "q3");
if (a?.reden !== "antwoord" || a.over !== "🖐 Barracuda aanmelden") fout("aandacht bij goedgekeurde taak: " + JSON.stringify(a));
await A.aiVerwerk(bron([mld("q3", { bericht: "Over: Barracuda aanmelden\nJa: we gebruiken Spamhaus in plaats daarvan.",
  deeltaken: JSON.stringify([{ titel: "Iets nieuws dat niet mag", klaar: false }, { titel: "Spamhaus-aanvraag doen", klaar: false, voor_eigenaar: true, omschrijving: "Vervangt: 🖐 Barracuda aanmelden\n1. Open spamhaus.org\n2. Klik Lookup" }]) })]));
const q3 = T("q3"), dl3 = q3.ai.deeltaken.map(y => y.titel);
if (q3.status !== "klaar") fout("goedgekeurde taak werd heropend door de melding");
if (dl3.join("|") !== "Regels gezet|🖐 Spamhaus-aanvraag doen") fout("deeltaken na vervangen bij goedgekeurde taak: " + dl3.join("|"));
if (q3.deeltaakInfo?.["🖐 Spamhaus-aanvraag doen"] !== "1. Open spamhaus.org\n2. Klik Lookup" || q3.deeltaakInfo?.["Regels gezet"] !== "SpamAssassin aangepast") fout("omschrijvingen na vervangen: " + JSON.stringify(q3.deeltaakInfo));
if (q3.deelVervangen?.["🖐 Barracuda aanmelden"] !== "🖐 Spamhaus-aanvraag doen") fout("deelVervangen niet gezet: " + JSON.stringify(q3.deelVervangen));
if (!/vervangen door/.test(q3.ai.log.at(-1)?.tekst || "")) fout("logboek noemt het vervangen niet: " + q3.ai.log.at(-1)?.tekst);
teken();
if (rij("q3:d1") && /Barracuda aanmelden/.test(rij("q3:d1").querySelector(".voorjoutitel")?.textContent || "")) fout("oude taakje staat er nog");
const nieuwRij = [...document.querySelectorAll("#main [data-voorjou]")].find(r => /Spamhaus-aanvraag/.test(r.textContent));
const nt = nieuwRij?.textContent || "";
if (!nieuwRij || !/bedrijfsnaam/.test(nt) || !/Spamhaus in plaats daarvan/.test(nt) || !/vorige taakje/.test(nt)) fout("gesprek ging niet mee naar het nieuwe taakje: " + nt.replace(/\s+/g, " ").slice(0, 300));
// verder praten bij het nieuwe taakje
await reageer(nieuwRij?.dataset.voorjou, "Top, doe ik vanavond.");
if (T("q3").ai.chat.at(-1)?.over !== "🖐 Spamhaus-aanvraag doen") fout("bericht bij het nieuwe taakje heeft verkeerde over: " + JSON.stringify(T("q3").ai.chat.at(-1)));
// gewone deeltaken mag de agent na goedkeuren nog steeds niet bijwerken
await A.aiVerwerk(bron([mld("q4", { deeltaken: JSON.stringify([{ titel: "Iets anders", klaar: false }]) })]));
if (T("q4").ai.deeltaken.map(y => y.titel).join() !== "Klaar") fout("deeltaken van een goedgekeurde taak zonder 🖐 werden bijgewerkt");

// ---------- 5. handmatige taak: reageren, antwoord, vervangen ----------
teken();
await reageer(h1.id, "Moet ik de Worker of de KV eerst doen?");
laatst = T("q1").ai.chat.at(-1);
if (laatst?.over !== "#" + h1.id) fout("bericht over handmatige taak niet in het gesprek van q1: " + JSON.stringify(laatst));
g = opLink("q1")?.gesprek?.at(-1);
if (g?.over !== "🖐 Worker tijdkompas-agenda bijwerken") fout("op de link heeft het bericht over de handmatige taak geen leesbare over: " + JSON.stringify(g));
await A.aiVerwerk(bron([mld("q1", { bericht: "Over: 🖐 Worker tijdkompas-agenda bijwerken\nEerst de KV, dan de Worker." })]));
if (T("q1").ai.chat.at(-1)?.over !== "#" + h1.id) fout("antwoord op handmatige taak niet herkend: " + JSON.stringify(T("q1").ai.chat.at(-1)));
// ook via de sleutel
await A.aiVerwerk(bron([mld("q1", { bericht: "Over: worker-tijdkompas-agenda\nEn daarna testen." })]));
if (T("q1").ai.chat.at(-1)?.over !== "#" + h1.id) fout("antwoord via sleutel niet herkend");
await A.aiVerwerk(bron([mld("q1", { nieuw: JSON.stringify([{ voor: "handmatig", sleutel: "kv-bestanden", titel: "KV tijdkompas-bestanden koppelen", omschrijving: "Vervangt: worker-tijdkompas-agenda\n1. Workers & Pages → tijdkompas-agenda → Settings → Bindings" }]) })]));
const h2 = opslag.d.taken.find(t => t.handSleutel === "kv-bestanden");
if (T(h1.id).status !== "klaar") fout("oude handmatige taak niet gesloten na Vervangt:");
if (!/vervangen door/.test(T(h1.id).ai.log.at(-1)?.tekst || "")) fout("oude handmatige taak: logregel ontbreekt");
if (!h2 || h2.status === "klaar" || h2.omschrijving !== "1. Workers & Pages → tijdkompas-agenda → Settings → Bindings" || h2.aiHerkomst?.taak !== "q1") fout("nieuwe handmatige taak klopt niet: " + JSON.stringify(h2 && { s: h2.status, o: h2.omschrijving, h: h2.aiHerkomst }));
if (T("q1").deelVervangen?.["#" + h1.id] !== "#" + h2?.id) fout("deelVervangen voor handmatige taak niet gezet: " + JSON.stringify(T("q1").deelVervangen));
teken();
const ht = rij(h2?.id)?.textContent || "";
if (!/KV eerst doen/.test(ht) || !/Eerst de KV, dan de Worker/.test(ht)) fout("gesprek ging niet mee naar de nieuwe handmatige taak: " + ht.replace(/\s+/g, " ").slice(0, 300));
if (rij(h1.id)) fout("gesloten handmatige taak staat nog in het blok");

// ---------- 6. oude handmatige taak zonder herkomst: via het project ----------
await reageer("h0", "Welke tak moet ik publiceren?");
if (opslag.d.projecten[0].ai.chat.at(-1)?.over !== "#h0") fout("oude handmatige taak praat niet via het project: " + JSON.stringify(opslag.d.projecten[0].ai.chat.at(-1)));
if (link().aandacht.find(x => x.taak === "Q")?.over !== "🖐 Firestore-regels publiceren") fout("aandacht voor het project mist over: " + JSON.stringify(link().aandacht));

// ---------- 7. concept, veilig.js en opnieuw laden ----------
teken();
await klik('#main [data-voorjoureageer="q1:d1"]');
const vak = rij("q1:d1")?.querySelector("textarea[data-voorjoutekst]");
if (!vak?.dataset.concept || !/^[A-Za-z0-9_-]+$/.test(vak.dataset.concept)) fout("conceptsleutel van het tekstvak is geen geldige id: " + vak?.dataset.concept);
const s = V.veiligeAi({ aan: true, agent: "aClaude", chat: [{ id: "c1", t: dagen(0), van: "ik", tekst: "x", over: "🖐 A" }, { id: "c2", t: dagen(0), van: "ai", tekst: "y", over: 5 }] });
if (s.chat[0].over !== "🖐 A" || "over" in s.chat[1]) fout("veiligeAi houdt over niet goed: " + JSON.stringify(s.chat));
const n = V.ontsmet(JSON.parse(JSON.stringify(opslag.d)));
const nq3 = n.taken.find(t => t.id === "q3"), nh2 = n.taken.find(t => t.id === h2?.id);
if (nq3?.deelVervangen?.["🖐 Barracuda aanmelden"] !== "🖐 Spamhaus-aanvraag doen" || nh2?.aiHerkomst?.taak !== "q1" || !nq3.ai.chat.some(m => m.over)) fout("ontsmet gooit deelVervangen/aiHerkomst/over weg");
const kwaad = V.ontsmet({ ...JSON.parse(JSON.stringify(data)), taken: [{ ...data.taken[0], aiHerkomst: { taak: "<script>" }, deelVervangen: { a: 5, "🖐 b": "🖐 c" } }] });
if (kwaad.taken[0].aiHerkomst || JSON.stringify(kwaad.taken[0].deelVervangen) !== JSON.stringify({ "🖐 b": "🖐 c" })) fout("ontsmet laat ongeldige aiHerkomst/deelVervangen door: " + JSON.stringify(kwaad.taken[0]));

// ---------- 8. het (huidige) doorgeefluik laat 'Over:' en 'Vervangt:' heel ----------
const bronW = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { meldingOpslaan };";
let opgeslagen = null;
globalThis.fetch = async (url, o = {}) => { if (o.method === "POST") { opgeslagen = JSON.parse(o.body).fields; return new Response("{}"); } return new Response(JSON.stringify({ documents: [] })); };
const W = await import("data:text/javascript;base64," + Buffer.from(bronW).toString("base64"));
await W.meldingOpslaan(SLC, { taak: "q1", bericht: "Over: 🖐 A\nAntwoord", deeltaken: [{ titel: "🖐 B", klaar: false, voor_eigenaar: true, omschrijving: "Vervangt: 🖐 A\n1. stap" }] });
if (opgeslagen?.bericht?.stringValue !== "Over: 🖐 A\nAntwoord" || JSON.parse(opgeslagen?.deeltaken?.stringValue || "[]")[0]?.omschrijving !== "Vervangt: 🖐 A\n1. stap") fout("doorgeefluik verandert de regels Over:/Vervangt: " + JSON.stringify(opgeslagen));

if (fouten.length) { console.log("✗ reageren-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ reageren-test geslaagd");
process.exit(0);
