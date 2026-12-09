// Tijdkompas — test (v186): lokale gegevens overzetten naar je account. Controleert:
//  1. voegSamen (overzetten.js): leeg account (alles, ook instellingen); account met gegevens (samenvoegen: lijst met dezelfde
//     naam van jezelf wordt er één, van een ander niet; dezelfde taak in dezelfde lijst niet dubbel; botsende id's hernummerd;
//     verwijzingen (project, wachtOp, locatie, ookIn, koers, vastgezette blokken) kloppen); voorbeelddata nooit; nog een keer
//     overzetten maakt niets dubbel;
//  2. via de echte synchronisatie (Firestore nagebootst): nieuwe lijsten met jou als eigenaar, taken in de goede lijst, het
//     bestaande blijft staan, de lijst van een ander krijgt niets.
// Draai met:  cd tests && node overzetten.mjs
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
// het account: lijst Werk met één taak, en een lijst van iemand anders met dezelfde naam als een lokale lijst
store.set("gebruikers/" + U, { instellingen: { thema: "licht" }, locaties: [{ id: "thuis", naam: "Thuis", icoon: "🏠", reistijd: 0 }] });
store.set("lijsten/LW", { naam: "Werk", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/LW/items/a1", { titel: "Bestaande taak", type: "taak", status: "open" });
store.set("lijsten/LD", { naam: "Club", eigenaar: "uidB", leden: ["uidB", U], ledenInfo: {} });
const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "a@example.com", displayName: "A", emailVerified: true, providerData: [] });
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
await wacht(300);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");

const { heeftInhoud, accountLeeg, voegSamen } = await import(ROOT + "/js/overzetten.js");
let teller = 0; const nieuwId = () => "n" + (++teller);
const info = { naam: "A", email: "a@example.com", foto: "" };
const lokaal = {
  versie: 2, demo: false,
  mappen: [{ id: "m1", naam: "Thuisdingen", ouder: "" }],
  overzichten: [{ id: "lw", naam: " werk ", map: "" }, { id: "lh", naam: "Huis", map: "m1" }, { id: "lc", naam: "Club", map: "" }],
  projecten: [{ id: "p1", type: "project", titel: "Verbouwing", overzicht: "lh", status: "open" }],
  taken: [
    { id: "a1", type: "taak", titel: "Botsend id", overzicht: "lh", project: "p1", status: "open", wie: ["ik"], locatie: "loc1", ookIn: ["lw"] },
    { id: "t2", type: "taak", titel: "Bestaande taak", overzicht: "lw", status: "open" },
    { id: "t3", type: "taak", titel: "Na de verbouwing", overzicht: "lh", status: "open", wachtOp: ["a1"], ai: { aan: true } },
    { id: "t4", type: "taak", titel: "Clubtaak", overzicht: "lc", status: "open" },
    { id: "t5", type: "taak", titel: "Zonder lijst", overzicht: "weg", status: "open" }],
  planning: [{ id: "b1", item: "a1", overzicht: "lh", vast: true, start: "2026-12-10T09:00:00.000Z", eind: "2026-12-10T10:00:00.000Z" },
             { id: "b2", item: "t3", overzicht: "lh", vast: false, start: "2026-12-10T11:00:00.000Z", eind: "2026-12-10T12:00:00.000Z" }],
  koers: [{ id: "k1", titel: "Fit worden", van: "2026-01-01", taken: ["a1"], nee: [], doel: { soort: "lijst", id: "lh" } }],
  locaties: [{ id: "thuis", naam: "Thuis" }, { id: "loc1", naam: "Bouwmarkt", icoon: "🔨", reistijd: 15 }],
  instellingen: { thema: "donker", dagStart: "07:00" }, beschikbaar: { ma: [["08:00", "17:00"]] },
  boodschappen: { items: [{ id: "i1", tekst: "Melk" }], geleerd: {}, historie: {}, ketens: [], voorkeur: {}, favorieten: [] },
};
// heeftInhoud / leeg
if (heeftInhoud({ ...lokaal, demo: true }) || heeftInhoud(null) || heeftInhoud({ overzichten: [], taken: [] }) || !heeftInhoud(lokaal)) fout("1: heeftInhoud klopt niet (voorbeelddata/leeg)");
if (heeftInhoud({ ...lokaal, overgezet: { t: "x" } })) fout("1: al overgezet telt nog als inhoud");
// 1a. leeg account
{ const acc = { overzichten: [], mappen: [], taken: [], projecten: [], planning: [], koers: [], locaties: [{ id: "thuis", naam: "Thuis" }], instellingen: { thema: "licht", taal: "nl" } };
  const vast = JSON.stringify(acc), vastL = JSON.stringify(lokaal);
  const r = voegSamen(acc, lokaal, { ik: U, info, nieuwId });
  if (JSON.stringify(acc) !== vast || JSON.stringify(lokaal) !== vastL) fout("1a: invoer aangepast");
  if (!r.leeg || r.data.overzichten.length !== 3 || r.data.taken.length !== 4 || r.data.projecten.length !== 1) fout("1a: niet alles over: " + JSON.stringify(r.telling));
  if (r.data.instellingen.thema !== "donker" || r.data.instellingen.taal !== "nl" || !r.data.beschikbaar?.ma || r.data.boodschappen?.items?.[0]?.tekst !== "Melk") fout("1a: instellingen/werktijden/boodschappen niet mee bij leeg account");
  if (r.data.overzichten.some(o => o.eigenaar !== U || o.leden?.[0] !== U || !["lw", "lh", "lc"].every(x => x !== o.id) || o.id.length < 2)) fout("1a: lijsten zonder nieuw id of eigenaar");
  if (r.data.taken.some(t => t.ai)) fout("1a: AI-veld meegenomen"); }
// 1b. account met gegevens
const account = { overzichten: [{ id: "LW", naam: "Werk", eigenaar: U, leden: [U] }, { id: "LD", naam: "Club", eigenaar: "uidB", leden: ["uidB", U] }], mappen: [],
  taken: [{ id: "a1", type: "taak", titel: "Bestaande taak", overzicht: "LW", status: "open" }], projecten: [], planning: [], koers: [],
  locaties: [{ id: "thuis", naam: "Thuis" }, { id: "x9", naam: "bouwmarkt" }], instellingen: { thema: "licht" } };
const r = voegSamen(account, lokaal, { ik: U, info, nieuwId });
const D = r.data, lijstNaam = (id) => D.overzichten.find(o => o.id === id)?.naam;
if (r.leeg) fout("1b: account met taken als leeg gezien");
if (D.overzichten.filter(o => o.naam === "Werk").length !== 1) fout("1b: eigen lijst Werk dubbel");
if (D.overzichten.filter(o => o.naam === "Club").length !== 2) fout("1b: lokale Club samengevoegd met de lijst van een ander");
if (D.taken.filter(t => t.titel === "Bestaande taak").length !== 1) fout("1b: dezelfde taak in dezelfde lijst dubbel");
const botsend = D.taken.find(t => t.titel === "Botsend id"), na = D.taken.find(t => t.titel === "Na de verbouwing"), p = D.projecten.find(x => x.titel === "Verbouwing");
if (!botsend || botsend.id === "a1" || D.taken.filter(t => t.id === botsend.id).length !== 1) fout("1b: botsend id niet hernummerd");
if (botsend?.project !== p?.id || lijstNaam(botsend?.overzicht) !== "Huis" || botsend?.wie?.[0] !== U || botsend?.locatie !== "x9" || botsend?.ookIn?.[0] !== "LW") fout("1b: verwijzingen van de taak kloppen niet: " + JSON.stringify(botsend));
if (na?.wachtOp?.[0] !== botsend?.id || "ai" in (na || {})) fout("1b: wachtOp/ai niet goed");
if (D.taken.some(t => t.titel === "Zonder lijst")) fout("1b: taak zonder lijst meegenomen");
if (D.planning.length !== 1 || D.planning[0].item !== botsend?.id || lijstNaam(D.planning[0].overzicht) !== "Huis") fout("1b: vastgezette blokken: " + JSON.stringify(D.planning));
if (D.koers[0]?.taken?.[0] !== botsend?.id || lijstNaam(D.koers[0]?.doel?.id) !== "Huis") fout("1b: koers niet goed gekoppeld");
if (D.instellingen.thema !== "licht" || D.instellingen.dagStart !== "07:00") fout("1b: instellingen: account moet voorgaan, nieuwe erbij");
if (D.mappen.length !== 1 || D.overzichten.find(o => o.naam === "Huis")?.map !== D.mappen[0].id) fout("1b: map niet mee of lijst niet in de map");
if (D.locaties.length !== 2) fout("1b: locatie met dezelfde naam dubbel");
// 1c. nog een keer: niets dubbel
{ const r2 = voegSamen(D, lokaal, { ik: U, info, nieuwId });
  if (r2.data.taken.length !== D.taken.length || r2.data.overzichten.length !== D.overzichten.length || r2.data.koers.length !== D.koers.length || r2.ids.length) fout("1c: tweede keer overzetten maakte dubbele: " + JSON.stringify(r2.telling)); }

// 2. via de echte synchronisatie
const ld = JSON.stringify(opslag.d.overzichten.map(o => o.id).sort());
if (ld !== JSON.stringify(["LD", "LW"])) fout("2: opzet: lijsten van het account niet geladen: " + ld);
const r3 = voegSamen(opslag.d, lokaal, { ik: U, info, nieuwId });
opslag.vervang(r3.data);
C.planSchrijven(); await wacht(900); lever(); await wacht(300);
const lijsten = [...store.keys()].filter(k => /^lijsten\/[^/]+$/.test(k));
const nieuwL = lijsten.filter(k => !["lijsten/LW", "lijsten/LD"].includes(k)).map(k => store.get(k));
if (nieuwL.length !== 2 || nieuwL.some(l => l.eigenaar !== U || !(l.leden || []).includes(U))) fout("2: nieuwe lijsten niet goed in de cloud: " + JSON.stringify(nieuwL));
if (!store.has("lijsten/LW/items/a1") || store.get("lijsten/LW/items/a1").titel !== "Bestaande taak") fout("2: bestaande taak aangetast");
if ([...store.keys()].some(k => k.startsWith("lijsten/LD/items/"))) fout("2: iets in de lijst van een ander gezet");
const huis = lijsten.find(k => store.get(k).naam === "Huis");
const inHuis = [...store.keys()].filter(k => k.startsWith(huis + "/items/")).map(k => store.get(k).titel).sort();
if (JSON.stringify(inHuis) !== JSON.stringify(["Botsend id", "Na de verbouwing", "Verbouwing"])) fout("2: taken in Huis: " + JSON.stringify(inHuis));
if (store.get("gebruikers/" + U)?.instellingen?.thema !== "licht" || store.get("gebruikers/" + U)?.instellingen?.dagStart !== "07:00") fout("2: instellingen in het gebruikersdocument: " + JSON.stringify(store.get("gebruikers/" + U)?.instellingen));
if (opslag.d.taken.length !== 4 || opslag.d.projecten.length !== 1) fout(`2: na het terugladen ${opslag.d.taken.length} taken/${opslag.d.projecten.length} projecten (verwacht 4/1)`);
if (r3.ids.some(id => !opslag.d.taken.concat(opslag.d.projecten).some(x => x.id === id))) fout("2: overgezette id's niet terug na het laden (opruimen bij de volgende start zou dan niet gebeuren)");

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ overzetten-test geslaagd");
process.exit(fouten.length ? 1 : 0);
