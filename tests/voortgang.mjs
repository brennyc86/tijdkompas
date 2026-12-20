// Tijdkompas — test v238: voortgangsbalk bij taken waar een AI aan werkt (js/voortgang.js, aiVerwerk in app.js, AI-link in cloud.js).
// Draai met:  cd tests && node voortgang.mjs
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const html = fs.readFileSync(ROOT + "/index.html", "utf8");
const SL = "c".repeat(40), MIN = 60000, nu = Date.now();
const iso = (min) => new Date(nu + min * MIN).toISOString();   // min = minuten vanaf nu (negatief = geleden)
const ai = (log = [], meer = {}) => ({ aan: true, agent: "aClaude", status: "bezig", deeltaken: [], log, chat: [], opmerking: "", ...meer });
const regel = (min, tekst, door = "Claude") => ({ id: "l" + Math.abs(min) + "_" + tekst.length, t: iso(min), door, tekst });
const BEGIN = "Status: AI is bezig — Opgepakt.";
const taak = (id, x) => ({ id, type: "taak", overzicht: "werk", titel: id, status: "open", ...x });
const data = {
  versie: 2, demo: false,
  overzichten: [{ id: "werk", naam: "Werk", icoon: "💼", kleur: "#8a978e", modus: "vrij", tijden: [] }],
  mappen: [], projecten: [], koers: [], locaties: [], bezet: [], planning: [],
  taken: [taak("t1", { schatting: 40, ai: ai([regel(-20, BEGIN)]) }), taak("t2", { ai: ai([regel(-20, BEGIN)]) })],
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


const V = await import(ROOT + "/js/voortgang.js");
const A = await import(ROOT + "/js/app.js");
const { opslag } = await import(ROOT + "/js/data.js");
const { aiDocVoor } = await import(ROOT + "/js/cloud.js");
const ok = (c, x) => { console.log((c ? "  ✓ " : "  ✗ ") + x); if (!c) fout(x); };
const bij = (a, b, d = 0.6) => a != null && Math.abs(a - b) <= d;
const stand = (x, o = {}) => V.voortgangVan(x, { nu, status: x.ai.status, ...o });
const min = (ms) => (ms - nu) / MIN;

console.log("1. de regel 'Voortgang: …' lezen");
for (const [t, w] of [["Voortgang: 60%, nog 12 min", { pct: 60, rest: 12 }], ["Klaar met X.\nVoortgang: 60%", { pct: 60 }], ["Status: AI is bezig — Voortgang: nog 1 uur 20 min", { rest: 80 }],
  ["voortgang: ± 45% nog ± 1,5 uur", { pct: 45, rest: 90 }], ["Voortgang: 0%, nog 40 minuten. Begonnen met de tests.", { pct: 0, rest: 40 }], ["Voortgang: 10%\nVoortgang: 30%, nog 5 min", { pct: 30, rest: 5 }],
  ["Voortgang: 60% van de tests groen", null], ["De voortgang: 60%", null], ["Voortgang: 140%", null], ["Voortgang: goed", null], ["Voortgang: 12 min", null], ["", null], [null, null]])
  ok(JSON.stringify(V.leesVoortgang(t)) === JSON.stringify(w), `${JSON.stringify(t)} → ${JSON.stringify(w)}`);

console.log("2. oplopen uit de geschatte tijd");
const T = (log, meer = {}, aim = {}) => taak("x", { ...meer, ai: ai(log, aim) });
let v = stand(T([regel(-20, BEGIN)], { schatting: 40 }));
ok(bij(v.pct, 50) && bij(v.over, 20) && !v.bevestigd && v.bron === "taak", "20 van 40 min → 50%, nog 20 min, niet bevestigd");
ok(bij(min(v.controle), 10) && bij(min(v.slot), 19.2), "eerste controle bij 75%, slotcontrole bij 98%");
v = stand(T([regel(-500, BEGIN)], { schatting: 40 }));
ok(v.pct === 98 && v.vast, "veel te lang bezig: blijft op 98% staan");
v = stand(T([regel(-20, BEGIN)], { schatting: 40 }, { status: "beoordelen" }));
ok(v.klaar && v.pct === 100, "100% pas bij 'beoordelen'");
ok(stand(T([regel(-20, BEGIN)], { schatting: 40 }, { status: "open" })) === null && stand(T([], { schatting: 40 })) === null, "niet begonnen: geen balk");
v = stand(T([regel(-20, BEGIN), regel(-1, "Status: AI is bezig — Voortgang: 100%, nog 0 min")], { schatting: 40 }));
ok(v.pct === 99, "AI meldt 100% zonder 'beoordelen' → 99%");

console.log("3. geen schatting bekend");
v = stand(T([regel(-20, BEGIN)]));
ok(v.pct === null && bij(v.bezigMin, 20) && v.controle === null, "geen percentage, wel hoe lang bezig");
v = stand(T([regel(-20, BEGIN), regel(-10, "Voortgang: 25%")]));
ok(bij(v.pct, 50) && bij(v.over, 20), "alleen een percentage: tempo tot nu toe (25% in 10 min → nu 50%)");
v = stand(T([regel(-20, BEGIN), regel(-20, "Voortgang: 0%")]));
ok(v.pct === 0 && v.over === null, "0% zonder schatting: geen verzonnen tempo");
const oud = (n, m) => taak("o" + n, { status: "klaar", titel: "Oude taak " + n, aiVerbruik: { tokens: 100000, minuten: m, t: iso(-1000 * n) } });
ok(V.geleerdeMinuten(T([]), [oud(1, 20), oud(2, 20)]) === null && V.geleerdeMinuten(T([]), [oud(1, 20), oud(2, 20), oud(3, 20)]) > 0, "leert pas van minstens 3 gemeten taken");

console.log("4. bijstelling door de AI en controlemomenten");
v = stand(T([regel(-60, BEGIN), regel(-10, "Voortgang: 40%, nog 60 min")], { schatting: 60 }));
ok(bij(v.pct, 50) && bij(v.over, 50) && v.bevestigd.pct === 40 && bij(min(v.bevestigd.t), -10), "loopt verder vanaf de gemelde stand (ook als die lager is)");
ok(bij(min(v.controle), 35), "volgende controle na 75% van het resterende werk");
v = stand(T([regel(-60, BEGIN), regel(-1, "Voortgang: 80%, nog 12 min")]));
ok(bij(min(v.controle), 9.8) && v.controle === v.slot, "kort restant: controle valt samen met het slotmoment, niet na 9 min");
v = stand(T([regel(-60, BEGIN), regel(-1, "Voortgang: 98%, nog 2 min")]));
ok(min(v.controle) >= 8.9, "nooit binnen 10 minuten opnieuw");
{ // een taak die telkens langer duurt: tussenpozen worden niet korter dan 10 minuten
  let log = [regel(-600, BEGIN)], t = -600, gaten = [];
  for (let i = 0; i < 12; i++) { const c = Math.round(min(V.voortgangVan(T(log, { schatting: 60 }), { nu: nu + t * MIN, status: "bezig" }).controle)); gaten.push(c - t); t = c; log = [...log, regel(t, `Voortgang: ${Math.min(98, 75 + i * 3)}%, nog ${Math.max(1, 15 - i)} min`)]; }
  ok(gaten.every(g => g >= 10) && gaten[0] === 45, "tussenpozen: " + gaten.join(", "));
}

console.log("5. stilstaan");
v = stand(T([regel(-20, BEGIN)], { schatting: 40 }, { chat: [{ id: "q", t: iso(-10), van: "ai", vraag: true, tekst: "?" }] }));
ok(bij(v.pct, 25) && v.stil?.soort === "vraag" && v.controle === null, "open vraag: balk staat stil op 25%");
v = stand(T([regel(-20, BEGIN)], { schatting: 40 }, { chat: [{ id: "q", t: iso(-10), van: "ai", vraag: true, tekst: "?" }, { id: "a", t: iso(-5), van: "ik", tekst: "ja" }] }));
ok(bij(v.pct, 37.5) && !v.stil, "na je antwoord loopt hij door; de wachttijd telt niet mee");
const w = (o) => ({ soort: "limiet", t: iso(-10), tot: iso(30), taak: "algemeen", ...o });
v = stand(T([regel(-20, BEGIN)], { schatting: 40 }), { wacht: w() });
ok(bij(v.pct, 25) && v.stil?.soort === "limiet", "limiet: staat stil");
v = stand(T([regel(-20, BEGIN)], { schatting: 40 }), { wacht: w({ tot: iso(-5) }) });
ok(bij(v.pct, 37.5) && !v.stil, "limiet voorbij: loopt weer");
ok(stand(T([regel(-20, BEGIN)], { schatting: 40 }), { wacht: w({ soort: "toestemming", tot: "", taak: "ander" }) }).stil === null, "toestemming voor een andere taak: deze loopt door");
v = stand(T([regel(-90, BEGIN), regel(-60, "Teruggestuurd: anders", "jij"), regel(-10, BEGIN)], { schatting: 40 }));
ok(bij(v.pct, 25), "na terugsturen begint de balk opnieuw");

console.log("6. in de app: melding verwerken, wachttijd bewaren, AI-link");
const bron = (lijst) => ({ lees: async (k) => k === SL ? lijst : [], wis: async () => {} });   // wissen 'mislukt': twee keer verwerken mag niets veranderen
const mel = (id, m, o) => ({ id, taak: "t1", door: "Claude", tijd: { toDate: () => new Date(nu + m * MIN) }, ...o });
const t1 = () => opslag.d.taken.find(x => x.id === "t1");
await A.aiVerwerk(bron([mel("w1", -15, { wacht: JSON.stringify({ soort: "toestemming", tekst: "mag dit?" }) })]));
const uit = [mel("w2", -5, { wacht: "" }), mel("v1", -4, { status: "bezig", tekst: "Tests draaien.\nVoortgang: 50%, nog 20 min" })];
await A.aiVerwerk(bron(uit)); await A.aiVerwerk(bron(uit));
ok(JSON.stringify(t1().aiStil) === JSON.stringify([{ van: iso(-15), tot: iso(-5) }]), "wachttijd één keer bewaard: " + JSON.stringify(t1().aiStil));
v = V.voortgangVan(t1(), { nu, status: "bezig" });
ok(bij(v.pct, 60) && v.bevestigd.pct === 50 && bij(v.bezigMin, 10), "melding verwerkt: 50% bevestigd, 4 min later 60%, 10 min gewerkt");
const link = () => JSON.parse(aiDocVoor({ id: SL, aid: "aClaude", naam: "Claude" }, "").doc.json).taken;
const l1 = link().find(x => x.id === "t1").voortgang, l2 = link().find(x => x.id === "t2").voortgang;
ok(l1?.bevestigd?.pct === 50 && l1.bevestigd.nog_minuten === 20 && bij(min(Date.parse(l1.volgende_controle)), 11) && bij(min(Date.parse(l1.verwacht_klaar)), 16), "AI-link: " + JSON.stringify(l1));
ok(l2 && l2.schatting_van === null && l2.volgende_controle === null, "AI-link zonder schatting: " + JSON.stringify(l2));
const echt = Date.now, h1 = aiDocVoor({ id: SL, aid: "aClaude", naam: "Claude" }, "").doc.json; Date.now = () => echt() + 7 * MIN;
const h2 = aiDocVoor({ id: SL, aid: "aClaude", naam: "Claude" }, "").doc.json; Date.now = echt;
const zonderBudget = (j) => { const o = JSON.parse(j); delete o.budget; return JSON.stringify(o); };
ok(zonderBudget(h1) === zonderBudget(h2), "de AI-link verandert niet door alleen het verstrijken van de tijd (geen extra schrijfacties)");

if (fouten.length) { console.log("✗ voortgang-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ voortgang-test geslaagd");
process.exit(0);
