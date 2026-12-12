// Tijdkompas — test v208: schemaversie. Een oudere app overschrijft nooit gegevens van een nieuwere versie.
//  S1 gewone werking: het gebruikersdocument krijgt schema = SCHEMA_GEWOON (1), wijzigingen worden opgeslagen
//  S2 een nieuwere versie (schema hoger) schreef de gegevens: deze app toont een melding en schrijft niets meer
//     (geen taak, geen gebruikersdocument), ook niet na een wijziging hier
// Draai met:  cd tests && node schema.mjs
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

const schrijfEnWacht = async () => { C.planSchrijven(); await wacht(900); };
const D = await import(ROOT + "/js/data.js");
// S1
T("t1").titel = "Gewijzigd"; await schrijfEnWacht();
if (store.get("lijsten/L1/items/t1")?.titel !== "Gewijzigd") fout("S1: gewone wijziging niet opgeslagen");
if (store.get("gebruikers/" + U)?.schema !== D.SCHEMA_GEWOON) fout("S1: gebruikersdocument zonder schema " + D.SCHEMA_GEWOON + ": " + store.get("gebruikers/" + U)?.schema);
if (C.schemaStand.teNieuw) fout("S1: ten onrechte 'te nieuw'");
// S2
store.set("gebruikers/" + U, { ...store.get("gebruikers/" + U), schema: D.SCHEMA + 1, nieuwVeld: { x: 1 } }); lever(); await wacht(200);
if (!C.schemaStand.teNieuw || !/nieuwere versie/.test(C.cloud.melding || "")) fout("S2: geen melding bij een nieuwer schema");
const voor = pogingen.length;
T("t2").titel = "Oude app schrijft"; T("t3").status = "klaar"; opslag.d.instellingen.oudeApp = true; await schrijfEnWacht();
if (pogingen.length !== voor) fout("S2: oudere app schreef toch: " + JSON.stringify(pogingen.slice(voor)));
if (store.get("lijsten/L1/items/t2")?.titel === "Oude app schrijft") fout("S2: taak overschreven");
if (store.get("gebruikers/" + U)?.schema !== D.SCHEMA + 1 || !store.get("gebruikers/" + U)?.nieuwVeld) fout("S2: gebruikersdocument van de nieuwere versie aangetast");
if (fouten.length) { console.log("✗ schema-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ schema-test geslaagd");
process.exit(0);
