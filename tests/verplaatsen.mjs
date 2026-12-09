// Tijdkompas — test: een taak naar een andere lijst verplaatsen kan hem nooit kwijtmaken (v164).
// Firestore (met weigeringen zoals de beveiligingsregels die geven) wordt nagebootst. Controleert:
//  1. gewoon verplaatsen: daarna alleen in de nieuwe lijst, nooit dubbel in beeld;
//  2. Firebase weigert het nieuwe document: de oude kopie blijft op de server, de taak staat hier weer in de oude lijst,
//     een duidelijke melding, en een volgende wijziging haalt hem niet alsnog weg; geen lus van nieuwe pogingen;
//  3. in dezelfde ronde een gewone wijziging aan een andere taak: die wordt gewoon opgeslagen;
//  4. oud apparaat: een ander apparaat verplaatste de taak al, dit apparaat had nog een wijziging in de oude lijst klaarstaan →
//     de taak komt niet terug in de oude lijst; en de velden-diff van v143 (wijziging van elders blijft staan) werkt nog;
//  5. v181: aiAanhaak in het gebruikersdocument blijft staan bij een oud apparaat en bij een wijziging van elders.
//  6. v184: aiConcept (half getypte antwoorden) idem, en verdwijnt ook op de server na versturen.
// Draai met:  cd tests && node verplaatsen.mjs
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const mem = {};
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://brennyc86.github.io/tijdkompas/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
zet("fetch", async () => new Response("{}", { status: 404 }));
console.warn = () => {};
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.message || e)));

// ---------- nagebootst Firestore: schrijfacties per pakket (alles of niets), met weigeringen ----------
const store = new Map(), subs = [], pogingen = [];
let weiger = () => false;   // (soort, pad) → true = permission-denied
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const snap = (r) => {
  if (r.col) { const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v)))
      .map(([k, v]) => ({ id: k.split("/").pop(), data: () => structuredClone(v), ref: { path: k } })); return { docs, forEach: f => docs.forEach(f) }; }
  return { id: r.path.split("/").pop(), data: () => structuredClone(store.get(r.path)), exists: () => store.has(r.path) };
};
const lever = () => subs.forEach(([r, cb]) => cb(snap(r)));
const geweigerd = () => Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" });
const DEL = Symbol("del");
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o) => { store.set(r.path, { ...(store.get(r.path) || {}), ...o }); },
  updateDoc: async () => {}, deleteDoc: async (r) => { store.delete(r.path); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => {
      for (const [s, p] of ops) { pogingen.push([s, p]); if (weiger(s, p)) throw geweigerd(); }
      for (const [s, p, o] of ops) {
        if (s === "del") { store.delete(p); continue; }
        if (s === "upd" && !store.has(p)) throw Object.assign(new Error("No document to update"), { code: "not-found" });
        const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b);
      }
      setTimeout(lever, 5);
    } }; },
};
const U = "uidA";
const taak = (titel, extra = {}) => ({ titel, type: "taak", status: "open", ...extra });
store.set("gebruikers/" + U, { instellingen: {} });
for (const [id, naam] of [["L1", "Werk"], ["L2", "Privé"], ["L3", "Streng"]]) store.set("lijsten/" + id, { naam, eigenaar: U, leden: [U], ledenInfo: {} });
for (const [id, t] of [["t1", "Verhuist gewoon"], ["t2", "Wordt geweigerd"], ["t3", "Gewone wijziging"], ["t4", "Ook geweigerd"], ["t5", "Daarnaast gewijzigd"], ["t6", "Elders verplaatst"], ["t7", "AI-taak"]])
  store.set("lijsten/L1/items/" + id, taak(t, id === "t7" ? { ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } } : {}));

const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "a@example.com", displayName: "A", emailVerified: true, providerData: [] });
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
await wacht(300);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
const T = (id) => opslag.d.taken.find(x => x.id === id);
const aantal = (id) => opslag.d.taken.filter(x => x.id === id).length;
const op = (l, id) => store.has(`lijsten/${l}/items/${id}`);
// tussendoor steeds kijken of een taak dubbel in beeld staat
let dubbel = "";
const kijk = setInterval(() => { for (const x of opslag.d.taken) if (aantal(x.id) > 1) dubbel ||= x.id; }, 1);
const schrijfEnWacht = async () => { C.planSchrijven(); await wacht(900); };

// ---------- 1. gewoon verplaatsen ----------
T("t1").overzicht = "L2"; await schrijfEnWacht();
if (!op("L2", "t1") || op("L1", "t1")) fout(`1: niet (alleen) in de nieuwe lijst: L1 ${op("L1", "t1")}, L2 ${op("L2", "t1")}`);
if (T("t1")?.overzicht !== "L2" || aantal("t1") !== 1) fout("1: hier niet (eenmaal) in de nieuwe lijst");
if (C.cloud.fout) fout("1: foutmelding: " + C.cloud.fout);

// ---------- 2. Firebase weigert het nieuwe document ----------
weiger = (s, p) => p.startsWith("lijsten/L3/items/") && s !== "del";
T("t2").overzicht = "L3"; await schrijfEnWacht();
if (!op("L1", "t2")) fout("2: TAAK KWIJT — oude kopie weggehaald terwijl de nieuwe geweigerd werd");
if (op("L3", "t2")) fout("2: nieuwe kopie toch opgeslagen");
if (T("t2")?.overzicht !== "L1" || aantal("t2") !== 1) fout(`2: hier niet terug in de oude lijst (${T("t2")?.overzicht}, ${aantal("t2")}×)`);
if (!/Verplaatsen van „Wordt geweigerd” naar „Streng” is niet gelukt/.test(C.cloud.fout || "") || !/weer in „Werk”/.test(C.cloud.fout || "")) fout("2: geen duidelijke melding: " + C.cloud.fout);
// daarna: een andere wijziging; de taak blijft in de oude lijst en er komen geen nieuwe pogingen naar L3
const n0 = pogingen.filter(([, p]) => p === "lijsten/L3/items/t2").length;
T("t3").notitie = "na de weigering"; await schrijfEnWacht(); await schrijfEnWacht();
if (!op("L1", "t2") || T("t2")?.overzicht !== "L1") fout("2: na een volgende wijziging is de taak toch weg uit de oude lijst");
if (store.get("lijsten/L1/items/t3")?.notitie !== "na de weigering") fout("2: volgende wijziging niet opgeslagen");
if (pogingen.filter(([, p]) => p === "lijsten/L3/items/t2").length !== n0) fout("2: blijft het geweigerde verplaatsen opnieuw proberen");

// ---------- 3. geweigerd verplaatsen + gewone wijziging in dezelfde ronde ----------
T("t4").overzicht = "L3"; T("t5").notitie = "tegelijk gewijzigd"; await schrijfEnWacht();
if (!op("L1", "t4") || T("t4")?.overzicht !== "L1") fout("3: geweigerde taak niet bewaard in de oude lijst");
if (store.get("lijsten/L1/items/t5")?.notitie !== "tegelijk gewijzigd") fout("3: gewone wijziging in dezelfde ronde niet opgeslagen");
weiger = () => false;

clearInterval(kijk);
if (dubbel) fout(`een taak stond even dubbel in beeld (${dubbel})`);

// ---------- 4. oud apparaat ----------
// a. een ander apparaat verplaatste t6 al naar L2; hier stond nog een wijziging in L1 klaar
const t6 = store.get("lijsten/L1/items/t6");
store.delete("lijsten/L1/items/t6"); store.set("lijsten/L2/items/t6", { ...t6, notitie: "elders verplaatst" });
T("t6").notitie = "oude wijziging hier"; C.planSchrijven();
await wacht(20); lever(); await wacht(900);
if (op("L1", "t6")) fout("4a: taak komt terug in de oude lijst (oud apparaat)");
lever(); await wacht(200);   // (bestaand gedrag: de verse stand komt bij de volgende snapshot binnen)
if (!op("L2", "t6") || aantal("t6") !== 1 || T("t6")?.overzicht !== "L2") fout(`4a: taak niet (eenmaal) in de nieuwe lijst (${T("t6")?.overzicht}, ${aantal("t6")}×)`);
// b. velden-diff (v143): elders zette de agent-melding t7 op 'beoordelen'; hier alleen een notitie → beide blijven
const t7 = store.get("lijsten/L1/items/t7");
store.set("lijsten/L1/items/t7", { ...t7, ai: { ...t7.ai, status: "beoordelen", log: [{ id: "m1", t: "2026-12-07T12:00:00Z", door: "Claude", tekst: "Klaar" }] } });
T("t7").notitie = "mijn notitie"; C.planSchrijven();
await wacht(20); lever(); await wacht(900);
if (store.get("lijsten/L1/items/t7")?.ai?.status !== "beoordelen" || store.get("lijsten/L1/items/t7")?.notitie !== "mijn notitie") fout("4b: velden-diff kapot: " + JSON.stringify(store.get("lijsten/L1/items/t7")));
// c. en nog een gewone verplaatsing na dit alles
T("t7").overzicht = "L2"; await schrijfEnWacht();
if (!op("L2", "t7") || op("L1", "t7") || store.get("lijsten/L2/items/t7")?.ai?.status !== "beoordelen") fout("4c: AI-taak niet goed verplaatst");

// ---------- 5. v181: aiAanhaak (hoe een agent aanhaakt) in het gebruikersdocument ----------
// a. opslaan; b. een oud apparaat (kent het veld niet) schrijft alleen zijn eigen gewijzigde velden → aiAanhaak blijft staan;
// c. elders gewijzigd terwijl hier iets anders verandert → beide blijven (velden-diff)
const GD = "gebruikers/" + U;
opslag.d.aiAanhaak = { a1: { wijze: "momenten", schema: "dagelijks 08:00", door: "ai", t: "2026-12-09T10:00:00.000Z" } };
await schrijfEnWacht();
if (store.get(GD)?.aiAanhaak?.a1?.schema !== "dagelijks 08:00") fout("5a: aiAanhaak niet in het gebruikersdocument opgeslagen");
store.set(GD, { ...store.get(GD), instellingen: { ...(store.get(GD).instellingen || {}), oudApparaat: true } }); lever(); await wacht(200);
if (opslag.d.aiAanhaak?.a1?.schema !== "dagelijks 08:00") fout("5b: aiAanhaak weg na een wijziging van een oud apparaat");
T("t3").notitie = "na oud apparaat"; await schrijfEnWacht();
if (store.get(GD)?.aiAanhaak?.a1?.schema !== "dagelijks 08:00") fout("5b: aiAanhaak op de server weg na een volgende wijziging hier");
store.set(GD, { ...store.get(GD), aiAanhaak: { a1: { wijze: "momenten", schema: "dagelijks 20:00", door: "jij", t: "2026-12-09T11:00:00.000Z" } } });
opslag.d.instellingen = { ...(opslag.d.instellingen || {}), hier: 1 }; C.planSchrijven();
await wacht(20); lever(); await wacht(900);
if (store.get(GD)?.aiAanhaak?.a1?.schema !== "dagelijks 20:00" || store.get(GD)?.instellingen?.hier !== 1) fout("5c: velden-diff aiAanhaak/instellingen: " + JSON.stringify({ a: store.get(GD)?.aiAanhaak, i: store.get(GD)?.instellingen }));
lever(); await wacht(200);
if (opslag.d.aiAanhaak?.a1?.schema !== "dagelijks 20:00") fout("5c: wijziging van elders komt hier niet binnen");

// ---------- 6. v184: aiConcept (half getypte antwoorden) in het gebruikersdocument ----------
// a. bewaard (ook zonder hertekenen: alleen planSchrijven); b. oud apparaat schrijft iets anders → concept blijft;
// c. concept elders gewijzigd terwijl hier iets anders verandert → beide blijven; d. weg na versturen → ook op de server weg
opslag.d.aiConcept = { t3: { tekst: "half antwoord", t: "2026-12-09T12:00:00.000Z" } };
C.planSchrijven(); await wacht(20); lever(); await wacht(900);
if (store.get(GD)?.aiConcept?.t3?.tekst !== "half antwoord") fout("6a: aiConcept niet in het gebruikersdocument opgeslagen");
store.set(GD, { ...store.get(GD), instellingen: { ...(store.get(GD).instellingen || {}), oudApparaat2: true } }); lever(); await wacht(200);
if (opslag.d.aiConcept?.t3?.tekst !== "half antwoord") fout("6b: aiConcept weg na een wijziging van een oud apparaat");
T("t3").notitie = "na oud apparaat 2"; await schrijfEnWacht();
if (store.get(GD)?.aiConcept?.t3?.tekst !== "half antwoord") fout("6b: aiConcept op de server weg na een volgende wijziging hier");
store.set(GD, { ...store.get(GD), aiConcept: { t3: { tekst: "verder getypt op de telefoon", t: "2026-12-09T12:05:00.000Z" } } });
opslag.d.instellingen = { ...(opslag.d.instellingen || {}), hier2: 1 }; C.planSchrijven();
await wacht(20); lever(); await wacht(900);
if (store.get(GD)?.aiConcept?.t3?.tekst !== "verder getypt op de telefoon" || store.get(GD)?.instellingen?.hier2 !== 1) fout("6c: velden-diff aiConcept/instellingen: " + JSON.stringify({ a: store.get(GD)?.aiConcept, i: store.get(GD)?.instellingen }));
lever(); await wacht(200);
if (opslag.d.aiConcept?.t3?.tekst !== "verder getypt op de telefoon") fout("6c: concept van elders komt hier niet binnen");
opslag.d.aiConcept = {}; await schrijfEnWacht();
if (store.get(GD)?.aiConcept?.t3) fout("6d: concept na versturen niet weg op de server");

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ verplaatsen-test geslaagd");
process.exit(fouten.length ? 1 : 0);
