// Tijdkompas — test v249: een melding van een agent gaat nooit verloren tussen 'toegepast' en 'opgeslagen'.
//
// Aanleiding (24/25 dec 2026): meldingen van Claude (status, tekst, vraag) bij twee taken verdwenen uit 'wachtend' zonder ooit bij
// de taak te komen. aiVerwerk paste een melding toe in het geheugen, haalde hem meteen weg en riep bewaar() pas aan het eind aan.
// Kwam er tussendoor iets binnen uit Firestore (ander tabblad/apparaat, ook test.tijdkompas.nl), dan bouwde bouw() alles opnieuw op
// zonder eerst te schrijven (er stond nog geen schrijfactie klaar): de toegepaste melding was weg, en de melding zelf ook.
//
//  M1  snapshot van een ander tabblad tijdens het verwerken → melding staat toch bij de taak, in Firestore en op de link
//  M2  schrijven naar Firestore loopt (nog) niet → melding blijft liggen; daarna één keer in het logboek en weggehaald (ook na
//      een nieuwe opbouw uit Firestore: veiligeAi liet het melding-id "bus:…" vallen, dan werd hij een tweede keer toegepast)
//  M3  gewone melding: toegepast, in Firestore, weggehaald
// Met de code van v248 faalt hij op M1 en M2. Draai met:  cd tests && node melding-veilig.mjs
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
console.warn = () => {};

// ---------- timers (zoals in sein-raket.mjs) ----------
const echteST = globalThis.setTimeout;
let bevroren = false; const ingevroren = [];
globalThis.setTimeout = (f, ms, ...a) => echteST(() => { if (bevroren) ingevroren.push(() => f(...a)); else f(...a); }, ms);
const wacht = (ms) => new Promise(r => echteST(r, ms));
async function totDat(f, ms) { const tot = Date.now() + ms; while (Date.now() < tot) { if (f()) return true; await wacht(25); } return !!f(); }

// ---------- het doorgeefluik (echt) + nagebootst Firestore (REST) + nagebootst ntfy ----------
const B = await import(ROOT + "/js/bus.js");
const bronW = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { versleutel as wVersleutel };";
const W = await import("data:text/javascript;base64," + Buffer.from(bronW).toString("base64"));
const ENV = { TK_SLEUTEL: "een-lange-geheime-test-zin-voor-het-doorgeefluik-1234" };
const FSB = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
const { CONFIG } = await import(ROOT + "/js/config.js");
const NTFY = "https://ntfy.sh/tk-test-onderwerp";
const ntfy = [];                         // aangekomen seintjes: { t, tekst }
let ntfyFaalt = 0;                       // zoveel keer geeft ntfy 429 (te veel verzoeken)
let seinNetFaalt = 0;                    // zoveel keer komt POST …/sein van de app niet aan (geen netwerk / pagina bevroren)
let seinVragen = 0, aiAanroepen = 0;

// Firestore: één opslag voor app en doorgeefluik. Tijden als { __ts } (de app krijgt er een Timestamp met toDate van).
const store = new Map(), subs = [];
const tijdObj = (iso) => ({ __ts: iso, toDate: () => new Date(iso), toMillis: () => Date.parse(iso) });
const kloon = (v) => v === undefined ? undefined : JSON.parse(JSON.stringify(v), (k, x) => x && typeof x === "object" && typeof x.__ts === "string" ? tijdObj(x.__ts) : x);
const naarRest = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === "boolean" ? { booleanValue: v } : v?.__ts ? { timestampValue: v.__ts } : typeof v === "number" ? { integerValue: String(v) } : { stringValue: typeof v === "string" ? v : JSON.stringify(v) }]));
const uitRest = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, "timestampValue" in v ? { __ts: v.timestampValue } : v.stringValue ?? v.booleanValue ?? (v.integerValue != null ? +v.integerValue : null)]));

const worker = async (url, o = {}) => {
  const p = new URL(url).pathname;
  if (/\/sein$/.test(p)) { seinVragen++; if (seinNetFaalt > 0) { seinNetFaalt--; throw new TypeError("Failed to fetch"); } }
  return W.default.fetch(new Request(url, { method: o.method || "GET", headers: { Origin: "https://tijdkompas.nl", ...(o.headers || {}) }, ...(o.body ? { body: o.body } : {}) }), ENV, { waitUntil() {} });
};
const rest = async (url, o = {}) => {
  const [p] = url.slice(FSB.length + 1).split("?");
  if (o.method === "POST") { const id = new URL(url).searchParams.get("documentId"); store.set(p + "/" + id, uitRest(JSON.parse(o.body).fields)); return new Response("{}"); }
  if (/\/(post|meldingen)$/.test(p)) return new Response(JSON.stringify({ documents: [...store].filter(([k]) => k.startsWith(p + "/") && k.split("/").length === p.split("/").length + 1).map(([k, v]) => ({ name: k, fields: naarRest(v) })) }));
  return store.has(p) ? new Response(JSON.stringify({ fields: naarRest(store.get(p)) })) : new Response("{}", { status: 404 });
};
const nepFetch = async (url, o = {}) => {
  url = String(url);
  if (url.startsWith(FSB)) return rest(url, o);
  if (url.startsWith(CONFIG.icsProxy)) return worker(url, o);
  if (url.startsWith("https://generativelanguage.googleapis.com")) { aiAanroepen++; return new Response("kapot", { status: 500 }); }
  if (url.startsWith(NTFY)) {
    if (ntfyFaalt > 0) { ntfyFaalt--; return new Response("too many requests", { status: 429 }); }
    let b = {}; try { b = JSON.parse(o.body || "{}"); } catch {}
    ntfy.push({ t: Date.now(), tekst: String(b.text || "") }); return new Response("{}");
  }
  return new Response("nee", { status: 404 });
};

// ---------- de app (linkedom) ----------
const { window, document } = parseHTML(fs.readFileSync(ROOT + "/index.html", "utf8"));
const mem = {};
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const venster = new Map();   // window-gebeurtenissen (online, pagehide)
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://tijdkompas.nl/#ai"),
  history: { replaceState() {} }, navigator: { onLine: true }, matchMedia: () => ({ matches: false }),
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 },
  scrollY: 0, scrollTo() {}, confirm: () => true, alert() {}, prompt: () => "",
  structuredClone: globalThis.structuredClone, HTMLElement: window.HTMLElement, indexedDB: undefined,
  fetch: nepFetch, CSS: { escape: (s) => String(s).replace(/["\\]/g, "\\$&") },
})) zet(k, v);
window.top = window.self = window;
globalThis.addEventListener = (n, f) => { if (!venster.has(n)) venster.set(n, []); venster.get(n).push(f); };
const venstGebeurt = (n) => (venster.get(n) || []).forEach(f => f(new window.Event(n)));
globalThis.setInterval = () => 0;   // de 30-secondenronde van aiVerwerk doet deze test zelf
let zichtbaar = "visible";
Object.defineProperty(document, "visibilityState", { get: () => zichtbaar, configurable: true });
Object.defineProperty(document, "hidden", { get: () => zichtbaar === "hidden", configurable: true });
window.HTMLElement.prototype.showModal = function () { this.open = true; };
window.HTMLElement.prototype.close = function () { this.open = false; this.onclose?.(); };
window.HTMLElement.prototype.scrollIntoView = function () {};
window.HTMLElement.prototype.focus = function () {};
document.elementsFromPoint = () => [];
const FP = Object.getPrototypeOf(document.createElement("form"));   // formuliervelden op naam (zoals een echte browser)
for (const n of ["titel", "overzicht", "notitie", "deadline", "streef", "locatie", "schatting", "werkelijk", "project", "klaarOp"])
  Object.defineProperty(FP, n, { get() { return this.querySelector(`[name=${n}]`) || undefined; }, configurable: true });

// Firestore voor de app (zoals firestore.rules: een grafsteen in ai/ blijft een grafsteen; 'sein' leesbaar mag niet meer)
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const leesFaalt = new Map();   // padbegin → zoveel keer faalt getDoc ("client is offline")
const traagLezen = new Map();  // padbegin → ms vertraging bij getDoc
const traagSchrijven = new Map();  // padbegin → ms voordat een setDoc bij de server is (trage verbinding)
const snap = (r) => {
  if (r.col) { const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v)))
      .map(([k, v]) => ({ id: k.split("/").pop(), data: () => kloon(v), ref: { path: k } })); return { docs, forEach: f => docs.forEach(f), size: docs.length, empty: !docs.length }; }
  return { id: r.path.split("/").pop(), data: () => kloon(store.get(r.path)), exists: () => store.has(r.path) };
};
const lever = () => subs.forEach(([r, cb]) => cb(snap(r)));
const geweigerd = () => Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" });
async function leesDoc(r) {
  for (const [p, ms] of traagLezen) if (r.path.startsWith(p)) await wacht(ms);
  for (const [p, n] of leesFaalt) if (r.path.startsWith(p) && n > 0) { leesFaalt.set(p, n - 1); throw Object.assign(new Error("Failed to get document because the client is offline."), { code: "unavailable" }); }
  return snap(r);
}
const DEL = Symbol("del");
// v249: haken voor deze test — wat er gebeurt terwijl de app een melding weghaalt, en een trage verbinding naar Firestore
let bijWissen = async () => {};
let commitTraag = null;              // een Promise: zolang die loopt, komt geen enkele schrijfactie bij de server
const bezigeCommits = new Set();
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: leesDoc, getDocFromServer: leesDoc, getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o) => {
    if (r.path.startsWith("ai/") && r.path.split("/").length === 2) {
      const wasGraf = store.get(r.path)?.alleenBus === true;
      if (wasGraf || "sein" in o) throw geweigerd();
      store.set(r.path, kloon(o)); return;
    }
    if (r.path.startsWith("aibus/")) { for (const [p, ms] of traagSchrijven) if (r.path.startsWith(p)) await wacht(ms); store.set(r.path, kloon(o)); return; }
    store.set(r.path, { ...(store.get(r.path) || {}), ...kloon(o) });
  },
  updateDoc: async (r, o) => { const b = { ...(store.get(r.path) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(r.path, b); setTimeout(lever, 5); },
  deleteDoc: async (r) => { await bijWissen(r.path); store.delete(r.path); },
  waitForPendingWrites: async () => { while (bezigeCommits.size) await Promise.all([...bezigeCommits]); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: () => { const c = (async () => { if (commitTraag) await commitTraag; for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
      const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, kloon(b)); }
      setTimeout(lever, 5); })(); bezigeCommits.add(c); c.finally(() => bezigeCommits.delete(c)).catch(() => {}); return c; } }; },
};

// ---------- beginstand: agent Claude met een ntfy-seintje (versleuteld), AI-link alleen nog versleuteld (grafsteen) ----------
const U = "uidBrendan", S = "Sl" + "k".repeat(38), AID = "aClaude";
const C0 = await import(ROOT + "/js/cloud.js");
const seinBlob = await W.wVersleutel({ ai: S, sein: NTFY }, ENV, "sein");
const agent = { id: S, aid: AID, naam: "Claude", toegang: ["L1"], sein: NTFY, seinBlob };
agent.seinH = C0.seinVingerafdruk(agent);
store.set("gebruikers/" + U, { instellingen: {}, aiToegang: [agent] });
store.set("lijsten/L1", { naam: "Werk", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("ai/" + S, { eigenaar: U, alleenBus: true, bijgewerkt: "2026-12-14T09:00:00.000Z" });
const BUSID = await B.busId(S);

const A = await import(ROOT + "/js/app.js");
const { opslag, bewaar } = await import(ROOT + "/js/data.js");
const C = C0;
let cb; const AU = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A: AU, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "brendan@example.com", displayName: "Brendan", emailVerified: true, providerData: [] });
await wacht(400);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
const main = document.querySelector("#main");
const T = (id) => opslag.d.taken.find(x => x.id === id);
const klik = (sel, wat) => { const el = main.querySelector(sel) || document.querySelector(sel); if (!el) { fout(`knop ontbreekt: ${wat} (${sel})`); return false; } el.dispatchEvent(new window.Event("click", { bubbles: true })); return true; };
const iso = (minTerug) => new Date(Date.now() - minTerug * 60e3).toISOString();
const busInhoud = async () => { const b = store.get("aibus/" + BUSID); return b ? JSON.parse(await B.ontsleutel(S, b.blob)) : null; };
const seintjesOver = (titel, sinds) => ntfy.filter(n => n.t >= sinds && n.tekst.includes(titel));

// ---------- hulp ----------
const POST = async (b) => { const r = await worker(`${CONFIG.icsProxy}/ai/${S}`, { method: "POST", body: JSON.stringify({ door: "Claude", ...b }) }); if (!r.ok) fout("agent kon niet melden: " + r.status + " " + await r.text()); };
const post = () => [...store.keys()].filter(k => k.startsWith(`aibus/${BUSID}/post/`) || k.startsWith(`ai/${S}/meldingen/`));
const kaartOp = (inh, id) => { const z = (ts) => { for (const x of ts || []) { if (x.id === id) return x; const y = z(x.taken); if (y) return y; } return null; }; return z(inh?.taken); };
const logTekst = (inh, id) => (kaartOp(inh, id)?.logboek || []).map(l => l.tekst).join(" | ");
/** Een ander tabblad (of apparaat) schrijft deze inhoud op de link */
async function anderTabbladSchrijft(inh, hash) {
  const b = store.get("aibus/" + BUSID);
  store.set("aibus/" + BUSID, { ...b, blob: await B.versleutel(S, JSON.stringify(inh)), hash, bijgewerkt: new Date().toISOString() });
}
let n = 0;
async function nieuweTaakErbij() {   // iets anders verandert in dit tabblad (de inhoud van de link wordt dus anders)
  const id = "tx" + (++n);
  store.set(`lijsten/L1/items/${id}`, { titel: "Iets anders " + n, type: "taak", status: "open", ai: { aan: true, agent: AID, status: "open", deeltaken: [], opmerking: "", log: [], chat: [] } });
  lever(); await totDat(() => T(id), 2000);
}

// ---------- opzet ----------
store.set("lijsten/L1/items/t1", { titel: "Verbeteringen balk rechts", type: "taak", status: "open",
  ai: { aan: true, agent: AID, status: "open", deeltaken: [], opmerking: "",
    log: [{ id: "l0", t: iso(60), door: "jij", tekst: "Teruggestuurd: scrollen moet beter" }], chat: [] } });
store.set("lijsten/L1/items/t2", { titel: "Server Helsinki", type: "taak", status: "open",
  ai: { aan: true, agent: AID, status: "bezig", deeltaken: [], opmerking: "", log: [{ id: "l1", t: iso(50), door: "Claude", tekst: "Begonnen" }], chat: [] } });
lever();
if (!await totDat(() => T("t1") && T("t2"), 2000)) fout("opzet: taken niet geladen");
await C.aiBijwerken();
const logVan = (id) => (T(id)?.ai?.log || []).map(l => l.tekst).join(" | ");
const logInCloud = (id) => (store.get(`lijsten/L1/items/${id}`)?.ai?.log || []).map(l => l.tekst).join(" | ");

// ===================== M1 =====================
// Zo ging het mis (24 dec 2026, ±22:41 en 22:49 UTC): de app paste de melding toe in het geheugen en haalde hem meteen weg
// (await deleteDoc). Kwam er precies dan iets binnen van een ander tabblad of apparaat (Brendan klikte op test.tijdkompas.nl),
// dan bouwde de app alles opnieuw op uit Firestore. Er stond nog geen schrijfactie klaar (bewaar() kwam pas aan het eind),
// dus de toegepaste melding verdween uit het geheugen, en de melding zelf was al weg: kwijt, nergens meer te zien.
console.log("M1 iets van een ander tabblad komt binnen terwijl de app een melding verwerkt: niets kwijt");
{
  let gedaan = false;
  bijWissen = async (p) => {
    if (gedaan || !p.includes("/post/")) return;
    gedaan = true;   // een ander tabblad wijzigt intussen een andere taak (zoals terugsturen); de snapshot komt meteen
    const y = store.get("lijsten/L1/items/t2");
    store.set("lijsten/L1/items/t2", { ...y, ai: { ...y.ai, chat: [...y.ai.chat, { id: "cb1", t: new Date().toISOString(), van: "ik", uid: U, tekst: "Ander tabblad: vraagje" }] } });
    lever(); await wacht(120);
  };
  await POST({ taak: "t1", status: "bezig", tekst: "Ik los het scrollen op" });
  await POST({ taak: "t1", status: "beoordelen", tekst: "Opgelost, staat op test (v248)" });
  await A.aiVerwerk();
  await wacht(300);
  if (!gedaan) fout("M1: opzet: het andere tabblad kwam niet tussendoor");
  const hier = logVan("t1"), daar = logInCloud("t1");
  if (!/Ik los het scrollen op/.test(hier) || !/Opgelost, staat op test/.test(hier)) fout("M1: toegepaste melding weer weg uit dit tabblad: " + hier);
  if (!/Opgelost, staat op test/.test(daar)) fout("M1: toegepaste melding niet in Firestore: " + daar);
  if (T("t1")?.ai?.status !== "beoordelen") fout(`M1: status ${T("t1")?.ai?.status} (verwacht beoordelen)`);
  if (!(T("t2")?.ai?.chat || []).some(c => c.id === "cb1")) fout("M1: wijziging van het andere tabblad kwijt");
  if (post().length && /Opgelost/.test(daar)) fout(`M1: ${post().length} melding(en) blijven liggen terwijl ze verwerkt zijn`);
  if (!post().length && !/Opgelost/.test(daar)) fout("M1: melding weggehaald zonder dat hij ergens staat (DATAVERLIES)");
  bijWissen = async () => {};
  await C.aiBijwerken();
  if (!/Opgelost, staat op test/.test(logTekst(await busInhoud(), "t1"))) fout("M1: link toont de melding niet");
}

// ===================== M2 =====================
// Trage of wegvallende verbinding (telefoon in de zak, tabblad op de achtergrond): de melding mag pas weg als wat ermee gedaan is
// echt bij Firestore is. Anders: tabblad dicht of bevroren vóór het opslaan = melding kwijt.
console.log("M2 opslaan nog niet bij de server: melding blijft liggen tot het wel zo is");
{
  if (C.opslaanHaak) C.opslaanHaak.ms = 300; else fout("M2: geen opslaanHaak (wacht de app op het opslaan?)");
  let los; commitTraag = new Promise(r => (los = r));
  await POST({ taak: "t2", status: "beoordelen", tekst: "Helsinki staat klaar" });
  await A.aiVerwerk();
  if (!/Helsinki staat klaar/.test(logVan("t2"))) fout("M2: melding niet toegepast in dit tabblad");
  if (post().length !== 1) fout(`M2: melding weggehaald voordat hij in Firestore stond (${post().length} wachtend; DATAVERLIES als het tabblad nu dichtgaat)`);
  los(); commitTraag = null; await wacht(100);
  if (!/Helsinki staat klaar/.test(logInCloud("t2"))) fout("M2: na het herstel van de verbinding niet in Firestore: " + logInCloud("t2"));
  await A.aiVerwerk();
  if (post().length) fout(`M2: melding blijft liggen nadat hij in Firestore staat (${post().length})`);
  const n = (T("t2")?.ai?.log || []).filter(l => /Helsinki staat klaar/.test(l.tekst)).length;
  if (n !== 1) fout(`M2: melding ${n} keer in het logboek (verwacht 1)`);
  if (C.opslaanHaak) C.opslaanHaak.ms = 20e3;
}

// ===================== M3 =====================
console.log("M3 gewone melding zonder gedoe: toegepast, opgeslagen, weggehaald");
{
  await POST({ taak: "t1", bericht: "Kun je nog eens kijken?", vraag: true });
  await A.aiVerwerk();
  if (!(T("t1")?.ai?.chat || []).some(c => /nog eens kijken/.test(c.tekst))) fout("M3: bericht niet toegepast");
  if (!(store.get("lijsten/L1/items/t1")?.ai?.chat || []).some(c => /nog eens kijken/.test(c.tekst))) fout("M3: bericht niet in Firestore");
  if (post().length) fout("M3: melding niet weggehaald");
}

if (fouten.length) { console.log("✗ melding-veilig-test MISLUKT:\n- " + [...new Set(fouten)].join("\n- ")); process.exit(1); }
console.log("✓ melding-veilig-test geslaagd");
process.exit(0);
