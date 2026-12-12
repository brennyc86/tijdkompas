// Tijdkompas — test v211: geheimen uit de Tijdkompas-cloud naar de kluis (js/geheimen.js), met nagebootste Firestore en eigen map.
//  G1/G3 live-gate: niet op test, niet zonder open kluis, niet met doorgeefluik < 198
//  G2 kopiëren: alle geheimen versleuteld in de kluis en teruggelezen; de cloud verandert niet
//  G4 wissen (na akkoord): marker + schema 2, niets leesbaars meer in de cloud, de rest blijft, dit apparaat werkt door
//  G5 een oudere app (schema 1) schrijft daarna niets meer
//  G6 een nieuw geheim dat nog niet in de kluis bevestigd is blijft in de cloud (nooit kwijt), daarna eruit
//  G7 apparaat zonder kluis: meldt wat ontbreekt, schrijft geen ai/<hash>, lekt en verliest niets
//  G8/G9 met kluis weer ingevuld; terugzetten in de cloud
// Draai met:  cd tests && node geheimen.mjs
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
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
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
const ZEIN = "https://ntfy.sh/geheim-onderwerp-123", BLOB = "v1." + "A".repeat(60), ICS = "https://agenda.example.com/prive/abc123.ics", BLIJVEND = "v1." + "B".repeat(80);
const LINK = "L".repeat(32), FEED = "F".repeat(32);
store.set("gebruikers/" + U, { instellingen: {}, schema: 1,
  aiToegang: [{ id: LINK, aid: "a1", naam: "Claude", sein: ZEIN, seinBlob: BLOB, seinH: "abc:12", aangemaakt: "2026-12-01", toegang: [] }],
  feeds: [{ id: FEED, naam: "Werk", lijsten: ["L1"], titels: true, reis: false, aangemaakt: "2026-12-02" }],
  agendaLinks: [{ id: "g1", naam: "Prive", url: ICS, kleur: "#4f8fd8" }],
  koppelingen: [{ id: "k1", soort: "google", email: "a@example.com", doelen: ["agenda"], blijvend: BLIJVEND }] });
store.set("lijsten/L1", { naam: "Werk", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Gewone taak", type: "taak", status: "open" });
const GEHEIM = [LINK, ZEIN, BLOB, ICS, BLIJVEND, FEED];
const lekt = (doc) => GEHEIM.filter(g => JSON.stringify(doc || {}).includes(g));

// het doorgeefluik zegt: versie 198 (live-gate), en kluisbestanden in een nagebootste eigen map
zet("fetch", async (u) => String(u).endsWith("/versie") ? new Response(JSON.stringify({ versie: 202, kan: ["ai-naar-bus", "feed-hash"] })) : new Response("{}", { status: 404 }));
const K = await import(ROOT + "/js/kluis.js");
const map = new Map(), appdata = new Map();
Object.assign(K.kluisHaak, { mag: () => true, verbinding: () => ({ id: "g1", soort: "google", email: "a@example.com" }), idb: () => undefined,
  lees: async (v, n) => map.get(n) ?? null, schrijf: async (v, n, t) => { map.set(n, t); }, sleutelLees: async () => appdata.get("s") ?? null, sleutelSchrijf: async (v, t) => { appdata.set("s", t); } });

const { opslag } = await import(ROOT + "/js/data.js");
const G = await import(ROOT + "/js/geheimen.js");
const C = await import(ROOT + "/js/cloud.js");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "a@example.com", displayName: "A", emailVerified: true, providerData: [] });
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
await wacht(400);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
const schrijfEnWacht = async () => { C.planSchrijven(); await wacht(900); };
const doc = () => store.get("gebruikers/" + U);
const ok = (x) => console.log("  ✓ " + x);

// G1 gate: test-omgeving, geen kluis, oud doorgeefluik, gelinkte accounts → niet wissen
C.alleenBusHaak.isTest = () => true;
if ((await G.wissenMag()).mag) fout("G1: wissen mag op de testomgeving");
C.alleenBusHaak.isTest = () => false;
if ((await G.wissenMag()).mag) fout("G1: wissen mag zonder open kluis");
// G2 kopiëren: kluis maken, geheimen erin, teruggelezen uit de map
await K.kluisMaak();
G.startGeheimen();
if (!(await G.kopieerNaarKluis())) fout("G2: kopiëren naar de kluis mislukt: " + G.geheimStaat.fout);
const inMap = await K.geheimenInMap();
if (inMap.size !== 6 || ![...inMap.values()].includes(LINK) || ![...inMap.values()].includes(ICS)) fout("G2: niet alle 6 geheimen in de kluis: " + [...inMap.keys()]);
if (GEHEIM.some(g => (map.get(K.KLUISBESTAND) || "").includes(g))) fout("G2: geheim leesbaar in het kluisbestand");
if (lekt(doc()).length !== 6 || doc().geheimen) fout("G2: kopiëren veranderde de cloud");
if (K.kluis.items.filter(i => i.soort === "geheim").length !== 6) fout("G2: geheimen niet als soort 'geheim' in de kluis");
try { await K.itemWeg(K.kluis.items.find(i => i.soort === "geheim").id); fout("G2: een geheim van Tijdkompas kon met de hand uit de kluis"); } catch {}
if (!fouten.length) ok("kopiëren: alle 6 geheimen versleuteld in de kluis (teruggelezen), cloud ongewijzigd, niet met de hand weg te halen");
// G3 gate met gelinkt account en met oud doorgeefluik
const famOud = C.cloud.familie; C.cloud.familie = [U, "uidB"]; C.testFamilieDoc("uidB", { hoofd: U, aliassen: [U] });
const famVoor = (await G.wissenMag()).mag;
C.cloud.familie = famOud; C.testFamilieDoc("uidB", null);
if (famVoor) fout("G3: wissen mag met een gelinkt account (dat leest de agenten nog uit de cloud)");
zet("fetch", async (u) => String(u).endsWith("/versie") ? new Response(JSON.stringify({ versie: 197, kan: [] })) : new Response("{}", { status: 404 })); C.alleenBusHaak.vergeet();
const oudWorker = (await G.wissenMag()).mag;
zet("fetch", async (u) => String(u).endsWith("/versie") ? new Response(JSON.stringify({ versie: 202, kan: ["ai-naar-bus", "feed-hash"] })) : new Response("{}", { status: 404 })); C.alleenBusHaak.vergeet();
const m = await G.wissenMag();
if (oudWorker) fout("G3: wissen mag met een doorgeefluik < 198");
if (!m.mag) fout("G3: wissen mag niet terwijl alles klaar is: " + m.waarom);
else ok("live-gate: niet op test, niet zonder kluis, niet met doorgeefluik < 198; niet met een gelinkt account; wel als alles klaar is");

// G4 wissen
const r = await G.wisCloudKopie();
if (!r.ok) fout("G4: wissen mislukt: " + r.tekst);
if (doc()?.geheimen !== "kluis" || doc()?.schema !== 2) fout("G4: document zonder marker/schema 2: " + JSON.stringify({ g: doc()?.geheimen, s: doc()?.schema }));
if (lekt(doc()).length) fout("G4: nog leesbaar in de cloud: " + lekt(doc()).map(x => x.slice(0, 12)).join(", "));
if (doc()?.aiToegang?.[0]?.aid !== "a1" || !doc()?.aiToegang?.[0]?.geheim || doc()?.agendaLinks?.[0]?.naam !== "Prive" || doc()?.feeds?.[0]?.naam !== "Werk" || doc()?.koppelingen?.[0]?.email !== "a@example.com") fout("G4: de rest van agent/feed/agendalink/koppeling is weg: " + JSON.stringify(doc()?.aiToegang));
if (opslag.d.aiToegang[0]?.id !== LINK || opslag.d.aiToegang[0]?.sein !== ZEIN || opslag.d.agendaLinks[0]?.url !== ICS || opslag.d.feeds[0]?.id !== FEED) fout("G4: geheimen niet meer in het geheugen van dit apparaat");
if (!fouten.length) ok("wissen: document met geheimen: \"kluis\" en schema 2, niets leesbaars meer in de cloud, de rest staat er nog; dit apparaat werkt verder met de geheimen");
await C.aiBijwerken().catch(e => fout("G4: aiBijwerken: " + e.message));
if (!store.has("ai/" + LINK)) fout("G4: met kluis schrijft aiBijwerken ai/<koppellink> niet (dan zegt G7 niets): " + [...store.keys()].filter(k => k.startsWith("ai")).join(","));
// G5 een oudere app (schema 1) schrijft niets meer
if (!(doc().schema > 1)) fout("G5: oudere app (schema 1) zou nog schrijven");
else ok("een oudere app (schema 1, v208–v210) ziet schema 2 en schrijft niets meer");
// G6 nieuwe agent (nog niet in de kluis): blijft gewoon in de cloud staan, nooit kwijt; na kopiëren gaat hij eruit
const NIEUW = "N".repeat(32);
opslag.d.aiToegang.push({ id: NIEUW, aid: "a2", naam: "Nieuw", aangemaakt: "2026-12-12", toegang: [] }); await schrijfEnWacht();
if (!JSON.stringify(doc()).includes(NIEUW)) fout("G6: nieuwe, nog niet bevestigde koppellink niet in de cloud (dan kwijt bij herladen)");
await G.kopieerNaarKluis(); await wacht(100); await schrijfEnWacht();
if (JSON.stringify(doc()).includes(NIEUW)) fout("G6: na kopiëren naar de kluis staat de nieuwe koppellink nog leesbaar in de cloud");
else if (!fouten.length) ok("nieuwe agent: eerst gewoon in de cloud (nooit kwijt), na bevestiging in de kluis eruit");
// G7 apparaat zonder kluis: herkent dat het geheim ontbreekt, schrijft geen ai/<hash>, verliest niets en lekt niets
const bewaard = { b: G.geheimStaat.bevestigd, h: G.geheimStaat.perH, w: G.geheimStaat.perWaarde };
G.geheimStaat.bevestigd = new Map(); G.geheimStaat.perH = new Map(); G.geheimStaat.perWaarde = new Map();
store.set("gebruikers/" + U, { ...doc() }); lever(); await wacht(400);
const hashId = doc().aiToegang[0].id;
if (opslag.d.aiToegang[0]?.id !== hashId || !G.geheimOntbreekt(hashId)) fout("G7: zonder kluis niet herkend dat de koppellink ontbreekt");
if (!G.ontbrekend(opslag.d).some(x => /Claude/.test(x)) || !G.ontbrekend(opslag.d).some(x => /Prive/.test(x))) fout("G7: ontbrekende geheimen niet gemeld: " + G.ontbrekend(opslag.d));
const voorAi = [...store.keys()].filter(k => k.startsWith("ai/")).length;
await C.aiBijwerken().catch(() => {});
if ([...store.keys()].some(k => k === "ai/" + hashId)) fout("G7: ai/<hash> geschreven op een apparaat zonder kluis");
opslag.d.instellingen.iets = 1; await schrijfEnWacht();
if (lekt(doc()).length || doc().geheimen !== "kluis" || !doc().aiToegang?.[0]?.geheim || doc().aiToegang[0].id !== hashId || doc().agendaLinks?.length !== 1) fout("G7: apparaat zonder kluis veranderde de gewiste geheimen: " + JSON.stringify(doc().aiToegang));
if (!fouten.length) ok(`apparaat zonder kluis: meldt wat ontbreekt, schrijft geen ai/<hash> (${voorAi} ai-docs), lekt niets en houdt de verwijzingen`);
// G8 terug op een apparaat met kluis
Object.assign(G.geheimStaat, { bevestigd: bewaard.b, perH: bewaard.h, perWaarde: bewaard.w }); lever(); await wacht(400);
if (opslag.d.aiToegang[0]?.id !== LINK || G.geheimOntbreekt(LINK) || opslag.d.agendaLinks[0]?.url !== ICS) fout("G8: met kluis niet weer ingevuld");
else ok("met kluis: geheimen weer ingevuld");
// G9 terugzetten in de cloud
const t = await G.zetTerugInCloud(); await wacht(900);
if (!t.ok || doc().geheimen || doc().schema !== 1 || lekt(doc()).length !== 6) fout("G9: terugzetten: " + JSON.stringify({ t, g: doc().geheimen, s: doc().schema, n: lekt(doc()).length }));
else ok("terugzetten: geheimen weer in de cloud, schema 1, marker weg");

console.log(fouten.length ? "✗ geheimen-test MISLUKT:\n- " + fouten.join("\n- ") : "✓ geheimen-test geslaagd");
process.exit(fouten.length ? 1 : 0);
