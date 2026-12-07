// Tijdkompas — test: gelinkte accounts zijn wederzijds (T4, v156). Bootst Firestore na (alleen de aanroepen, geen regels) en controleert:
//  - aanmelden als gelinkt account: eerst het hoofd in de eigen aliassen, pas dán het hoofd-document lezen;
//  - mag het hoofd-document niet (meer) gelezen worden: niets automatisch weghalen, wel een uitleg;
//  - loskoppelen vanaf het hoofd haalt het hoofd ook aan de andere kant weg (aliassen + hoofd);
//  - loskoppelen vanaf het gelinkte account: eigen document, dan zichzelf bij het hoofd weg, lijsten van de ander verlaten;
//  - en de regels: familie() is wederzijds en er is een pad om alleen jezelf bij een ander weg te halen.
// Draai met:  cd tests && node ontkoppel.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const mem = {};
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: () => null, length: 0 });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://brennyc86.github.io/tijdkompas/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("fetch", async () => new Response("nee", { status: 404 }));
zet("indexedDB", undefined);
console.warn = () => {};   // verwachte weigeringen niet als ruis in het log
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.message || e)));

// ---------- nagebootst Firestore ----------
const docs = new Map();             // pad → data
const log = [];                     // [soort, pad, data]
let weiger = () => false;           // (soort, pad) → true = permission-denied
const ref = (pad) => ({ pad, id: pad.split("/").at(-1) });
const snap = (pad) => ({ exists: () => docs.has(pad), data: () => docs.get(pad), id: pad.split("/").at(-1), ref: ref(pad) });
const geweigerd = () => Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" });
const toepassen = (pad, data, merge) => {
  const oud = merge ? { ...(docs.get(pad) || {}) } : {};
  for (const [k, v] of Object.entries(data)) {
    if (v?.__del) { if (k.includes(".")) { const [a, b] = k.split("."); if (oud[a]) { oud[a] = { ...oud[a] }; delete oud[a][b]; } } else delete oud[k]; }
    else if (v?.__weg) oud[k] = (oud[k] || []).filter(x => !v.__weg.includes(x));
    else if (v?.__bij) oud[k] = [...new Set([...(oud[k] || []), ...v.__bij])];
    else if (k.includes(".")) { const [a, b] = k.split("."); oud[a] = { ...(oud[a] || {}), [b]: v }; }
    else oud[k] = v;
  }
  docs.set(pad, oud);
};
const F = {
  doc: (_db, ...p) => ref(p.join("/")), collection: (_db, ...p) => ({ pad: p.join("/") }), query: (c) => c, where: () => ({}),
  getDoc: async (r) => { log.push(["get", r.pad]); if (weiger("get", r.pad)) throw geweigerd(); return snap(r.pad); },
  getDocFromServer: async (r) => { log.push(["get", r.pad]); if (weiger("get", r.pad)) throw geweigerd(); return snap(r.pad); },
  getDocs: async () => ({ docs: [], forEach() {} }),
  setDoc: async (r, d, o) => { log.push(["set", r.pad, d]); if (weiger("set", r.pad)) throw geweigerd(); toepassen(r.pad, d, !!o?.merge); },
  updateDoc: async (r, d) => { log.push(["update", r.pad, d]); if (weiger("update", r.pad)) throw geweigerd(); if (!docs.has(r.pad)) throw new Error("not-found"); toepassen(r.pad, d, true); },
  deleteDoc: async () => {}, terminate: async () => {}, clearIndexedDbPersistence: async () => {},
  // alleen het eigen gebruikersdocument één keer doorgeven (zoals Firestore bij het abonneren doet)
  onSnapshot: (r, f) => { if (/^gebruikers\/[^/]+$/.test(r?.pad || "") && r.pad === "gebruikers/" + ikNu) setTimeout(() => f(snap(r.pad)), 0); return () => {}; }, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => {} }),
  arrayUnion: (...x) => ({ __bij: x }), arrayRemove: (...x) => ({ __weg: x }), deleteField: () => ({ __del: true }),
  Timestamp: { fromMillis: (ms) => ({ toMillis: () => ms }) },
};
let wieIn = null, ikNu = "";
const A = { onAuthStateChanged: (_a, f) => { wieIn = f; }, signOut: async () => {} };
const gebruiker = (uid) => (ikNu = uid, { uid, email: uid + "@example.com", displayName: uid, providerData: [{ providerId: "google.com", email: uid + "@example.com" }], emailVerified: true });

const C = await import(ROOT + "/js/cloud.js");
await C.cloudStart({ A, F, db: {}, auth: { currentUser: null } });
const wacht = () => new Promise(r => setTimeout(r, 10));

// ---------- 1. aanmelden als gelinkt account: eerst het hoofd bij mij, dan lezen ----------
docs.set("gebruikers/B", { hoofd: "A", aliassen: [] });                    // oud: B wees naar A, maar had A niet in zijn aliassen
docs.set("gebruikers/A", { aliassen: ["B"], aliasInfo: { B: { email: "B@example.com" } }, profiel: { email: "A@example.com" } });
// regels nagebootst: A-document alleen leesbaar voor B als A in de aliassen van B staat (wederzijds)
weiger = (soort, pad) => soort === "get" && pad === "gebruikers/A" && !(docs.get("gebruikers/B")?.aliassen || []).includes("A");
log.length = 0; await wieIn(gebruiker("B")); await wacht();
const iBij = log.findIndex(([s, p, d]) => s === "set" && p === "gebruikers/B" && d?.aliassen?.__bij?.includes("A"));
const iLees = log.findIndex(([s, p]) => s === "get" && p === "gebruikers/A");
if (iBij < 0) fout("aanmelden: het hoofd werd niet in de eigen aliassen gezet");
if (iLees < 0 || iBij > iLees) fout(`aanmelden: hoofd-document gelezen vóór het hoofd in de eigen aliassen stond (${iBij} / ${iLees})`);
if (C.cloud.hoofdUid !== "A") fout(`aanmelden: niet als gelinkt account herkend (hoofdUid ${C.cloud.hoofdUid})`);

// ---------- 2. hoofd heeft B losgekoppeld: niet te lezen → niets automatisch weghalen, wel uitleg ----------
docs.set("gebruikers/B", { hoofd: "A", aliassen: ["A"] });
weiger = (soort, pad) => soort === "get" && pad === "gebruikers/A";
log.length = 0; await wieIn(gebruiker("B")); await wacht();
if (docs.get("gebruikers/B")?.hoofd !== "A") fout("niet-leesbaar hoofd: 'hoofd' automatisch weggehaald");
if (!/Loskoppelen/.test(C.cloud.melding || "")) fout(`niet-leesbaar hoofd: geen uitleg (melding: ${C.cloud.melding})`);
if (!C.losVanHoofdMogelijk()) fout("niet-leesbaar hoofd: zelf loskoppelen niet mogelijk");

// ---------- 3. zelf loskoppelen vanaf het gelinkte account ----------
weiger = () => false;
docs.set("gebruikers/A", { aliassen: ["B"], aliasInfo: { B: { email: "B@example.com" } } });
log.length = 0;
const r = await C.losVanHoofd();
const B = docs.get("gebruikers/B"), Ad = docs.get("gebruikers/A");
if ("hoofd" in B || (B.aliassen || []).includes("A")) fout(`losVanHoofd: eigen document niet opgeschoond: ${JSON.stringify(B)}`);
if ((Ad.aliassen || []).includes("B") || Ad.aliasInfo?.B) fout(`losVanHoofd: niet weggehaald bij het hoofd: ${JSON.stringify(Ad)}`);
const upA = log.find(([s, p]) => s === "update" && p === "gebruikers/A")?.[2] || {};
if (Object.keys(upA).some(k => !["aliassen", "aliasInfo.B"].includes(k))) fout(`losVanHoofd: wijzigt meer bij het hoofd dan zichzelf weghalen: ${Object.keys(upA)}`);
if (!r?.daar) fout("losVanHoofd: meldt dat het hoofd niet bijgewerkt is");
// met oude regels (hoofd niet te wijzigen): eigen kant lukt toch, en de melding zegt het
docs.set("gebruikers/B", { hoofd: "A", aliassen: ["A"] }); docs.set("gebruikers/A", { aliassen: ["B"] });
C.cloud.hoofdUid = "A";
weiger = (soort, pad) => soort === "update" && pad === "gebruikers/A";
const r2 = await C.losVanHoofd().catch(e => (fout("losVanHoofd met oude regels gooide: " + e.message), null));
if (r2?.daar !== false || "hoofd" in docs.get("gebruikers/B")) fout("losVanHoofd met oude regels: eigen kant niet losgekoppeld of daar=true");

// ---------- 4. loskoppelen vanaf het hoofd: ook aan de andere kant ----------
weiger = () => false;
docs.set("gebruikers/A", { aliassen: ["B"], aliasInfo: { B: { email: "B@example.com" } } });
docs.set("gebruikers/B", { hoofd: "A", aliassen: ["A"] });
await wieIn(gebruiker("A")); await wacht();
log.length = 0;
await C.verwijderInlog("B").catch(e => fout("verwijderInlog: " + e.message));
if ((docs.get("gebruikers/A").aliassen || []).includes("B")) fout("verwijderInlog: B staat nog in de aliassen van het hoofd");
const Bn = docs.get("gebruikers/B");
if ((Bn.aliassen || []).includes("A") || "hoofd" in Bn) fout(`verwijderInlog: andere kant niet bijgewerkt: ${JSON.stringify(Bn)}`);
const upB = log.find(([s, p]) => s === "update" && p === "gebruikers/B")?.[2] || {};
if (Object.keys(upB).some(k => !["aliassen", "hoofd"].includes(k))) fout(`verwijderInlog: wijzigt meer aan de andere kant: ${Object.keys(upB)}`);
// oude regels: andere kant mislukt → geen fout naar de gebruiker
docs.set("gebruikers/A", { aliassen: ["B"] }); docs.set("gebruikers/B", { hoofd: "A", aliassen: ["A"] });
weiger = (soort, pad) => soort === "update" && pad === "gebruikers/B";
await C.verwijderInlog("B").catch(e => fout("verwijderInlog met oude regels gooide: " + e.message));

// ---------- 6. uitloggen (T6): geen herstelpunten en koppelcodes achterlaten op het apparaat ----------
const gewist = [];
zet("indexedDB", { deleteDatabase: (naam) => { gewist.push(naam); const r = {}; setTimeout(() => r.onsuccess?.(), 0); return r; } });
mem["tk_koppel_A"] = "{}"; mem["tk_koppel_B"] = "{}"; mem["tijdkompas_v1"] = "{}";
localStorage.key = (i) => Object.keys(mem)[i] ?? null;
Object.defineProperty(localStorage, "length", { get: () => Object.keys(mem).length, configurable: true });
const { HP_DB } = await import(ROOT + "/js/data.js");
await C.uitloggen().catch(e => fout("uitloggen: " + e.message));
if (!gewist.includes(HP_DB) || HP_DB !== "tijdkompas_herstel") fout(`uitloggen: herstelpunten (${HP_DB}) niet gewist: ${gewist}`);
if (Object.keys(mem).some(k => k.startsWith("tk_koppel_"))) fout("uitloggen: koppelcode-gegevens bleven staan");
const app = fs.readFileSync(ROOT + "/js/app.js", "utf8");
if (/const HP_DB = /.test(app) || !/HP_DB/.test(app)) fout("HP_DB staat niet op één plek (data.js)");
// blokkeert een ander tabblad het wissen, dan hangt uitloggen niet
zet("indexedDB", { deleteDatabase: () => ({}) });
const t0 = Date.now(); await C.uitloggen().catch(() => {});
if (Date.now() - t0 > 4000) fout("uitloggen wacht te lang op het wissen van de herstelpunten");

// ---------- 5. regels ----------
const regels = fs.readFileSync(ROOT + "/firestore.rules", "utf8");
const g = regels.match(/match \/gebruikers\/\{uid\} \{[\s\S]*?\n    \}/)?.[0] || "";
if (!/function familie\(\) \{[\s\S]*?request\.auth\.uid in resource\.data\.get\('aliassen', \[\]\)[\s\S]*?uid in gebr\(request\.auth\.uid\)\.get\('aliassen', \[\]\)/.test(g)) fout("regels: familie() is niet wederzijds");
if (!/function mezelfEraf\(\)/.test(g) || !/\|\| mezelfEraf\(\)/.test(g)) fout("regels: geen pad om jezelf bij een ander weg te halen");
if (!/voor\.removeAll\(na\)\.hasOnly\(\[request\.auth\.uid\]\)/.test(g) || !/na\.removeAll\(voor\)\.size\(\) == 0/.test(g)) fout("regels: mezelfEraf laat meer toe dan jezelf weghalen");

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ ontkoppel-test geslaagd");
process.exit(fouten.length ? 1 : 0);
