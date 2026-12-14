// Tijdkompas — test v218: schil fase 4 (testversie), je eigen map als ENIGE bron (js/mapbron.js), met nagebootste Firestore en map.
//  M1 aanzetten: het bronbestand in de map bevat je eigen documenten (geen gedeelde lijst), teruggelezen; Firestore verandert niet
//  M2 na herladen: alles uit de map, ook een gedeelde lijst (uit Firestore) blijft zichtbaar
//  M3 wijzigen: eigen taak → alleen in de map; NIETS van je eigen gegevens naar Firestore; gedeelde lijst → wel Firestore
//  M4 oud apparaat (tijdkompas.nl, Firestore): zijn wijziging en zijn nieuwe lijst worden niet overschreven of weggehaald;
//     een eigen lijst die alleen in Firestore staat is hier verborgen (niet beschreven) en kan worden overgenomen
//  M5 tweede apparaat schrijft hetzelfde bestand: samenvoegen per veld, niets kwijt (M5b: twee bestanden tegelijk gemaakt)
//  M6 nieuwe eigen lijst → in de map; daarna delen → met alles erin naar Firestore, taken blijven zichtbaar
//  M7 harde grens: map niet geladen → geen enkele schrijfactie naar gebruikers/lijsten/mappen in Firestore
//  M8 map niet te lezen bij het starten → melding, niets in Firestore beschreven, geen nieuw account
//  M9 server-functies (AI-link) staan in deze stand uit tot je ze aanzet
//  M10 terug naar Firestore: alles zoals het in Firestore stond; het bronbestand blijft in de map
//  M11 fase 5 (alleen gebouwd): Firestore leegmaken achter de poort, archief in de map, merkteken (schema 3) zodat apparaten die
//      nog uit Firestore lezen niets schrijven, aanzetten op zo'n apparaat neemt niets uit de lege Firestore over, en terugzetten
// Draai met:  cd tests && node mapbron.mjs
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const mem = {};
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
zet("fetch", async () => new Response("{}", { status: 404 }));
console.warn = () => {};
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));

// ---------- nagebootst Firestore ----------
const store = new Map(), subs = new Set(), log = [];
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const DEL = { fs: "del" };
const isS = (x) => x && typeof x === "object" && "fs" in x;
const snapDoc = (k) => ({ id: k.split("/").pop(), data: () => store.has(k) ? structuredClone(store.get(k)) : undefined, exists: () => store.has(k), ref: { path: k } });
const snap = (r) => {
  if (r.col) {
    const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v))).map(([k]) => snapDoc(k));
    return { docs, size: docs.length, forEach: f => docs.forEach(f) };
  }
  return snapDoc(r.path);
};
const lever = () => { for (const [r, cb] of [...subs]) cb(snap(r)); };
function zetVeld(o, k, w) {
  const d = k.split("."); let x = o;
  for (const s of d.slice(0, -1)) x = (x[s] && typeof x[s] === "object") ? x[s] : (x[s] = {});
  const l = d.at(-1);
  if (w === DEL) delete x[l];
  else if (isS(w) && w.fs === "union") x[l] = [...new Set([...(x[l] || []), ...w.x])];
  else if (isS(w) && w.fs === "remove") x[l] = (x[l] || []).filter(y => !w.x.includes(y));
  else x[l] = structuredClone(w);
}
function pas(s, p, o, opt) {
  log.push([s, p]);
  if (s === "del") { store.delete(p); return; }
  if (s === "upd" && !store.has(p)) throw Object.assign(new Error("No document to update"), { code: "not-found" });
  const b = s === "set" && !opt ? {} : structuredClone(store.get(p) || {});
  const velden = opt?.mergeFields || Object.keys(o);
  for (const k of velden) zetVeld(b, k, k.split(".").reduce((x, y) => x?.[y], o) ?? DEL);
  store.set(p, b);
}
const ECHTDB = { naam: "nep-db" };
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => ({ fs: "union", x }), arrayRemove: (...x) => ({ fs: "remove", x }), deleteField: () => DEL,
  Timestamp: { fromMillis: (x) => x },
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o, opt) => { pas("set", r.path, o, opt); setTimeout(lever, 2); },
  updateDoc: async (r, o) => { pas("upd", r.path, o); setTimeout(lever, 2); },
  deleteDoc: async (r) => { pas("del", r.path); setTimeout(lever, 2); },
  onSnapshot: (r, cb) => { const x = [r, cb]; subs.add(x); cb(snap(r)); return () => subs.delete(x); },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push(["set", r.path, o, opt]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => { for (const [s, p] of ops) if (s === "upd" && !store.has(p)) throw Object.assign(new Error("No document to update"), { code: "not-found" });
      for (const [s, p, o, opt] of ops) pas(s, p, o, opt); setTimeout(lever, 2); } }; },
};
const U = "uidA", V = "uidB";
const taak = (titel, extra = {}) => ({ titel, type: "taak", status: "open", ...extra });
store.set("gebruikers/" + U, { instellingen: { weekStart: 1 }, schema: 1 });
store.set("lijsten/L1", { naam: "Werk", eigenaar: U, leden: [U], ledenInfo: {}, uitgenodigd: [] });
store.set("lijsten/L1/items/t1", taak("Taak 1"));
store.set("lijsten/L1/items/t2", taak("Taak 2"));
store.set("lijsten/L2", { naam: "Samen", eigenaar: V, leden: [V, U], ledenInfo: {}, uitgenodigd: [] });
store.set("lijsten/L2/items/s1", taak("Gedeelde taak"));
const kopie = () => new Map([...store].map(([k, v]) => [k, JSON.stringify(v)]));
const eigenPad = (p) => p === "gebruikers/" + U || /^lijsten\/(L1|L9|LN)(\/|$)/.test(p);

// ---------- nagebootste map (Drive) ----------
const bestanden = new Map(); let mapKapot = false;
// v222: TK_DIENST=ms → dezelfde test met OneDrive (Apps › Tijdkompas): de echte schil.js-functies (schrijfInMap/leesUitMap/bestandVersie)
// tegen een nagebootste Microsoft Graph (nep-onedrive.mjs), met 'bestanden' als inhoud van de app-map
const OD = process.env.TK_DIENST === "ms";
let od = null;
if (OD) {
  const { nepOneDrive, nepMsal } = await import("./nep-onedrive.mjs");
  od = nepOneDrive({ inhoud: bestanden }); nepMsal(ROOT, { username: "a@example.com" });
  mem.tk_toestemming = JSON.stringify({ v: 1, t: new Date().toISOString(), aan: ["koppel.microsoft"] });   // koppelen met Microsoft toegestaan
  const oud = globalThis.fetch; zet("fetch", async (u, o) => (await od.fetchDeel(u, o)) || oud(u, o));
  console.log("(OneDrive: Apps › Tijdkompas via Microsoft Graph, nagebootst)");
}
const zetKapot = (x) => { mapKapot = x; if (od) od.stand.kapot = x; };
const VB = OD ? { id: "ms:a@example.com", soort: "ms", email: "a@example.com", homeAccountId: "h1", doelen: ["taken"] } : { id: "google:a@example.com", soort: "google", email: "a@example.com" };

const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const M = await import(ROOT + "/js/mapbron.js");
Object.assign(M.bronHaak, OD ? { isTest: () => true, verbinding: () => VB } : {
  isTest: () => true, verbinding: () => VB,
  schrijf: async (v, naam, tekst) => { if (mapKapot) throw new Error("netwerk weg"); bestanden.set(naam, tekst); },
  lees: async (v, naam) => { if (mapKapot) throw new Error("netwerk weg"); return bestanden.get(naam) ?? null; },
  versie: async (v, naam) => String((bestanden.get(naam) || "").length),
});
const alsTekst = (x) => x instanceof Uint8Array ? new TextDecoder().decode(x) : x;
const bron = () => JSON.parse(alsTekst(bestanden.get(M.BRON)) || "null");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: ECHTDB, bron: true, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
const gebruiker = { uid: U, email: "a@example.com", displayName: "A", emailVerified: true, providerData: [] };
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
const herlaad = async () => { await cb(null); await wacht(50); await cb(gebruiker); await wacht(400); };
await cb(gebruiker); await wacht(400);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
const T = (id) => opslag.d.taken.find(x => x.id === id);
const L = (id) => opslag.d.overzichten.find(x => x.id === id);
if (!T("t1") || !T("s1")) fout("opzet: taken niet geladen");
const schrijfEnWacht = async (ms = 2600) => { C.planSchrijven(); await wacht(ms); };

// M1 aanzetten
if (!C.bronMagAan()) fout("M1: aanzetten zou moeten kunnen (los account, alles geladen)");
const voor = kopie();
const r = await C.bronVullen(VB);
const b1 = bron();
if (!b1 || b1.soort !== "bron" || b1.uid !== U) fout("M1: geen bronbestand in de map");
else {
  if (!b1.docs["lijsten/L1/items/t1"] || !b1.docs["lijsten/L1"] || !b1.docs["gebruikers/" + U]) fout("M1: eigen documenten ontbreken in het bronbestand");
  if (Object.keys(b1.docs).some(p => p.startsWith("lijsten/L2"))) fout("M1: gedeelde lijst in het bronbestand (hoort in Firestore)");
  if (b1.docs["gebruikers/" + U].v.geheimen !== "kluis") fout("M1: gebruikersdocument in de map zonder kluis-marker");
  if (r.lijsten !== 1) fout("M1: verwacht 1 eigen lijst, kreeg " + r.lijsten);
}
if (JSON.stringify([...kopie()]) !== JSON.stringify([...voor])) fout("M1: Firestore veranderd bij het aanzetten");

// M2 herladen met de map als bron
M.zetBronKeuze(U, { bron: "map", v: VB.id });
const logStart = log.length;
await herlaad();
if (!M.bronStand.actief || !M.bronStand.geladen) fout("M2: bron niet geladen: " + M.bronStand.fout);
if (T("t1")?.titel !== "Taak 1" || !T("t2")) fout("M2: eigen taken niet uit de map");
if (T("s1")?.titel !== "Gedeelde taak") fout("M2: gedeelde taak niet zichtbaar");
if (!C.cloudGeladen()) fout("M2: cloud niet geladen in de map-stand");

// M3 wijzigen
T("t1").titel = "In de map"; T("s1").titel = "Gedeeld gewijzigd"; opslag.d.instellingen.weekStart = 0;
await schrijfEnWacht();
if (bron()?.docs["lijsten/L1/items/t1"]?.v.titel !== "In de map") fout("M3: eigen wijziging niet in de map: " + JSON.stringify(bron()?.docs["lijsten/L1/items/t1"]));
if (store.get("lijsten/L1/items/t1").titel !== "Taak 1") fout("M3: eigen taak in Firestore veranderd");
if (store.get("lijsten/L2/items/s1").titel !== "Gedeeld gewijzigd") fout("M3: gedeelde taak niet in Firestore");
if (bron()?.docs["gebruikers/" + U]?.v.instellingen?.weekStart !== 0) fout("M3: instelling niet in de map");
if (store.get("gebruikers/" + U).instellingen.weekStart !== 1) fout("M3: gebruikersdocument in Firestore veranderd");

// M4 oud apparaat (tijdkompas.nl) schrijft in Firestore
store.set("lijsten/L1/items/t2", taak("Oud apparaat"));
store.set("lijsten/L9", { naam: "Op tijdkompas.nl gemaakt", eigenaar: U, leden: [U], ledenInfo: {}, uitgenodigd: [] });
store.set("lijsten/L9/items/n1", taak("Nieuw op live"));
lever(); await wacht(300);
if (T("t2")?.titel !== "Taak 2") fout("M4: taak uit Firestore (oud apparaat) overschreef de map-stand");
if (L("L9")) fout("M4: eigen lijst die alleen in Firestore staat is zichtbaar (zou verborgen moeten zijn)");
if (!M.verborgen.has("lijsten/L9")) fout("M4: verborgen lijst niet geteld");
T("t2").status = "klaar"; await schrijfEnWacht();
if (store.get("lijsten/L1/items/t2").titel !== "Oud apparaat" || store.get("lijsten/L1/items/t2").status !== "open") fout("M4: wijziging van het oude apparaat overschreven");
if (bron()?.docs["lijsten/L1/items/t2"]?.v.status !== "klaar") fout("M4: afvinken niet in de map");
if (!store.has("lijsten/L9/items/n1")) fout("M4: lijst van het oude apparaat weggehaald");
const n9 = await M.bronOvernemen(); await wacht(300);
if (n9 !== 1 || !bron()?.docs["lijsten/L9/items/n1"] || !L("L9") || T("n1")?.titel !== "Nieuw op live") fout("M4: overnemen van de verborgen lijst mislukt");
if (!store.has("lijsten/L9/items/n1")) fout("M4: overnemen haalde iets weg uit Firestore");

// M5 tweede apparaat schreef hetzelfde bestand (ander veld), en dit apparaat wijzigt intussen
const b5 = bron(); const later = Date.now() + 60e3;
b5.docs["lijsten/L1/items/t1"].v.notitie = "van apparaat 2"; b5.docs["lijsten/L1/items/t1"].t.notitie = later;
bestanden.set(M.BRON, JSON.stringify(b5));
T("t1").titel = "Beide"; await schrijfEnWacht();
await M.bronBijwerken(); await wacht(300);
const t1 = bron()?.docs["lijsten/L1/items/t1"]?.v;
if (t1?.titel !== "Beide" || t1?.notitie !== "van apparaat 2") fout("M5: samenvoegen per veld mislukt: " + JSON.stringify(t1));
if (T("t1")?.notitie !== "van apparaat 2") fout("M5: wijziging van apparaat 2 niet zichtbaar");

// M5b twee bronbestanden tegelijk gemaakt (dubbel in Drive): samenvoegen bij het opruimen, niets kwijt
{
  const a = { app: "tijdkompas", soort: "bron", uid: U, lid: { "lijsten/L1": [true, 1] }, weg: { "lijsten/L1/items/x": 5 },
    docs: { "lijsten/L1/items/t1": { v: { titel: "A", status: "open" }, t: { titel: 3, status: 1 } }, "lijsten/L1/items/x": { v: { titel: "weg" }, t: { titel: 2 } } } };
  const b = { app: "tijdkompas", soort: "bron", uid: U, lid: { "lijsten/L1": [true, 1], "lijsten/L7": [false, 4] }, weg: {},
    docs: { "lijsten/L1/items/t1": { v: { titel: "B", status: "klaar" }, t: { titel: 2, status: 4 } }, "lijsten/L1/items/y": { v: { titel: "nieuw" }, t: { titel: 6 } } } };
  const u = M.voegBronnenSamen([JSON.stringify(a), JSON.stringify(b)]);
  const t = u?.docs["lijsten/L1/items/t1"]?.v;
  if (t?.titel !== "A" || t?.status !== "klaar" || !u.docs["lijsten/L1/items/y"] || u.docs["lijsten/L1/items/x"] || u.lid["lijsten/L7"]?.[0] !== false)
    fout("M5b: samenvoegen van twee bronbestanden mislukt: " + JSON.stringify(u));
  if (M.voegBronnenSamen([JSON.stringify(a), JSON.stringify({ ...b, uid: "ander" })]) !== null) fout("M5b: bestanden van twee accounts samengevoegd");
  if (M.voegBronnenSamen([JSON.stringify(a), "kapot"]) !== null) fout("M5b: onleesbaar bestand toch samengevoegd (zou de nieuwste moeten laten staan)");
}

// M6 nieuwe eigen lijst, daarna delen
const logM6 = log.length;
opslag.d.overzichten.push({ ...structuredClone(L("L1")), id: "LN", naam: "Nieuw hier", uitgenodigd: [], leden: [U] });
opslag.d.taken.push({ ...structuredClone(T("t1")), id: "tn", titel: "Taak in nieuwe lijst", lijst: "LN", overzicht: "LN" });
await schrijfEnWacht();
if (store.has("lijsten/LN")) fout("M6: nieuwe eigen lijst in Firestore");
if (!bron()?.docs["lijsten/LN"] || bron()?.lid["lijsten/LN"]?.[0] !== true) fout("M6: nieuwe eigen lijst niet in de map");
const tnPad = Object.keys(bron()?.docs || {}).find(p => p.endsWith("/items/tn"));
if (!tnPad?.startsWith("lijsten/LN/")) fout("M6: taak van de nieuwe lijst niet in de map: " + tnPad);
if (log.slice(logStart, logM6).some(([, p]) => eigenPad(p))) fout("M3-M5: toch geschreven in Firestore: " + JSON.stringify(log.slice(logStart, logM6).filter(([, p]) => eigenPad(p))));
L("LN").uitgenodigd = ["b@example.com"]; await schrijfEnWacht();
if (!store.has("lijsten/LN") || !(store.get("lijsten/LN").uitgenodigd || []).includes("b@example.com")) fout("M6: gedeelde lijst niet in Firestore: " + JSON.stringify(store.get("lijsten/LN")));
if (!store.has("lijsten/LN/items/tn")) fout("M6: taak van de gedeelde lijst niet mee naar Firestore");
if (bron()?.lid["lijsten/LN"]?.[0] !== false || bron()?.docs["lijsten/LN"]) fout("M6: gedeelde lijst staat nog in de map");
if (!L("LN") || T("tn")?.titel !== "Taak in nieuwe lijst") fout("M6: gedeelde lijst of taak verdween");
if (T("tn")) { T("tn").titel = "Na delen"; await schrijfEnWacht(); }
if (store.get("lijsten/LN/items/tn")?.titel !== "Na delen") fout("M6: taak in gedeelde lijst niet meer opgeslagen in Firestore");
// ook via losse setDoc/updateDoc (zoals bij uitnodigen) in plaats van een pakket
const B6 = M.maakBronF(F, ECHTDB);
await B6.setDoc(B6.doc(ECHTDB, "lijsten", "LZ"), { naam: "Los", eigenaar: U, leden: [U], ledenInfo: {}, uitgenodigd: [] });
await B6.setDoc(B6.doc(ECHTDB, "lijsten", "LZ", "items", "z1"), taak("Los taakje"));
if (store.has("lijsten/LZ") || !M.bronInhoud().docs.has("lijsten/LZ/items/z1")) fout("M6: losse nieuwe lijst niet (alleen) in de map");
await B6.updateDoc(B6.doc(ECHTDB, "lijsten", "LZ"), { uitgenodigd: B6.arrayUnion("c@example.com") });
if (!(store.get("lijsten/LZ")?.uitgenodigd || []).includes("c@example.com") || store.get("lijsten/LZ/items/z1")?.titel !== "Los taakje") fout("M6: losse uitnodiging bracht de lijst niet (met taak) naar Firestore: " + JSON.stringify(store.get("lijsten/LZ")));

// M7 harde grens
const B = M.maakBronF(F, ECHTDB);
M.bronStand.geladen = false;
let tegen = 0;
for (const f of [() => B.setDoc(B.doc(ECHTDB, "lijsten", "L1"), { naam: "x" }), () => B.updateDoc(B.doc(ECHTDB, "gebruikers", U), { a: 1 }),
  () => B.deleteDoc(B.doc(ECHTDB, "lijsten/L1/items/t1")), () => { const w = B.writeBatch(ECHTDB); w.set(B.doc(ECHTDB, "mappen", "m1"), { naam: "x" }); return w.commit(); }]) {
  try { await f(); } catch { tegen++; }
}
M.bronStand.geladen = true;
if (tegen !== 4) fout("M7: schrijven zonder geladen map niet tegengehouden (" + tegen + "/4)");
if (store.get("lijsten/L1").naam !== "Werk" || !store.has("lijsten/L1/items/t1")) fout("M7: Firestore toch aangepast");

// M9 server-functies: AI uit
if (C.serverMag("ai") || C.serverMag("feed")) fout("M9: server-functies staan standaard aan");
const logM9 = log.length; await C.aiBijwerken(); await wacht(100);
if (log.slice(logM9).some(([, p]) => p.startsWith("ai/") || p.startsWith("aibus/"))) fout("M9: AI-link beschreven terwijl dat uit staat");

// M8 map niet te lezen bij het starten
const logM8 = log.length;
zetKapot(true); await herlaad(); zetKapot(false);
if (!/niet te lezen/.test(C.cloud.melding || "")) fout("M8: geen melding bij een onleesbare map: " + C.cloud.melding);
if (log.slice(logM8).some(([, p]) => eigenPad(p) || p.startsWith("gebruikers/"))) fout("M8: toch geschreven in Firestore: " + JSON.stringify(log.slice(logM8)));
if (opslag.d.taken.some(x => x.id === "t1")) fout("M8: oude gegevens getoond terwijl de map niet te lezen is");
await cb(gebruiker); await wacht(400);
if (!M.bronStand.geladen || T("t1")?.titel !== "Beide") fout("M8: na herstel van de map niet weer geladen");

// M10 terug naar Firestore
const mapVoor = bestanden.get(M.BRON);
M.zetBronKeuze(U, null);
await herlaad();
if (M.bronStand.actief) fout("M10: bron staat nog op de map");
if (T("t1")?.titel !== "Taak 1" || T("t2")?.titel !== "Oud apparaat") fout("M10: na terug niet de Firestore-stand: " + T("t1")?.titel + " / " + T("t2")?.titel);
if (!L("L9")) fout("M10: lijst van tijdkompas.nl niet zichtbaar na terug");
if (bestanden.get(M.BRON) !== mapVoor) fout("M10: bronbestand veranderd bij terug");
if (store.get("gebruikers/" + U).instellingen.weekStart !== 1) fout("M10: gebruikersdocument in Firestore veranderd");

// M11 fase 5 (alleen gebouwd): Firestore leegmaken — poort, archief, merkteken, oude apparaten schrijven niets, en de weg terug
if (!C.bronMagAan()) fout("M11: opnieuw aanzetten zou moeten kunnen");
await C.bronVullen(VB); M.zetBronKeuze(U, { bron: "map", v: VB.id }); await herlaad();
if (!M.bronStand.geladen || T("t1")?.titel !== "Taak 1") fout("M11: opnieuw aanzetten: Firestore-stand hoort te winnen (" + T("t1")?.titel + ")");
if (M.leegMag().mag) fout("M11: leegmaken mag op test zonder tk_testopruimen");
localStorage.setItem("tk_testopruimen", "1");
if (!M.leegMag().mag) fout("M11: leegmaken mag niet: " + M.leegMag().waarom);
let zonder = false; try { await M.leegmaken(); } catch { zonder = true; }
if (!zonder || !store.has("lijsten/L1")) fout("M11: leegmaken zonder akkoord deed toch iets");
const r11 = await M.leegmaken(true); await wacht(300);
const arch = JSON.parse(alsTekst(bestanden.get(r11.archief)) || "null");
if (!arch?.docs?.["lijsten/L1/items/t1"] || !arch?.docs?.["gebruikers/" + U]?.instellingen) fout("M11: archief in de map onvolledig");
if (["lijsten/L1", "lijsten/L1/items/t1", "lijsten/L9", "lijsten/L9/items/n1"].some(p => store.has(p))) fout("M11: eigen lijsten nog in Firestore");
if (!store.has("lijsten/L2/items/s1") || !store.has("lijsten/LN/items/tn") || !store.has("lijsten/LZ")) fout("M11: gedeelde lijsten weggehaald");
const gm = store.get("gebruikers/" + U);
if (gm?.schema !== M.SCHEMA_BRON || gm?.bron !== "map" || gm?.instellingen) fout("M11: merkteken niet goed: " + JSON.stringify(gm));
if (T("t1")?.titel !== "Taak 1" || !L("L1")) fout("M11: in de map-stand verdween iets na leegmaken");
T("t1").titel = "Na leegmaken"; await schrijfEnWacht();
if (bron()?.docs["lijsten/L1/items/t1"]?.v.titel !== "Na leegmaken" || store.has("lijsten/L1/items/t1")) fout("M11: na leegmaken niet (alleen) in de map opgeslagen");
// een apparaat dat nog uit Firestore leest (zoals tijdkompas.nl): melding, en schrijft niets
M.zetBronKeuze(U, null); await herlaad();
const logOud = log.length;
if (!C.schemaStand.teNieuw || !/eigen map/.test(C.cloud.melding || "")) fout("M11: Firestore-apparaat krijgt geen melding: " + C.cloud.melding);
if (T("s1")) { T("s1").titel = "Oud apparaat na leegmaken"; opslag.d.instellingen.weekStart = 5; await schrijfEnWacht(); }
if (log.length !== logOud) fout("M11: Firestore-apparaat schreef toch na leegmaken: " + JSON.stringify(log.slice(logOud)));
// aanzetten op dat apparaat: niets uit (lege) Firestore overnemen, alleen de map gebruiken
const voorMap = bestanden.get(M.BRON);
if (C.bronMagAan()) { await C.bronVullen(VB); if (bestanden.get(M.BRON) !== voorMap) fout("M11: aanzetten na leegmaken veranderde het bronbestand"); }
M.zetBronKeuze(U, { bron: "map", v: VB.id }); await herlaad();
if (T("t1")?.titel !== "Na leegmaken") fout("M11: tweede apparaat ziet de map-stand niet: " + T("t1")?.titel);
// de weg terug
await M.terugInFirestore();
if (store.get("lijsten/L1/items/t1")?.titel !== "Na leegmaken" || !store.has("lijsten/L9/items/n1")) fout("M11: terugzetten in Firestore onvolledig");
const gt = store.get("gebruikers/" + U);
if (gt?.bron || gt?.schema !== 2 || !gt?.instellingen) fout("M11: gebruikersdocument niet goed terug: " + JSON.stringify(gt));
M.zetBronKeuze(U, null); await herlaad();
if (C.schemaStand.teNieuw || T("t1")?.titel !== "Na leegmaken" || !L("L9")) fout("M11: na terugzetten niet normaal uit Firestore: " + JSON.stringify({ teNieuw: C.schemaStand.teNieuw, t1: T("t1")?.titel, L9: !!L("L9"), melding: C.cloud.melding, schema: store.get("gebruikers/" + U)?.schema }));

if (fouten.length) { console.log("✗ mapbron-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ mapbron-test geslaagd (M1–M11)");
process.exit(0);
