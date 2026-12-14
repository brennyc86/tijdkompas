// Tijdkompas — test v231: een 🚀 (live zetten) of een bericht van jou geeft ALTIJD een seintje naar de agent.
//
// Aanleiding (14 dec 2026, live v223): Brendan opende Tijdkompas, de wachtrij van de agent werd verwerkt, hij gaf meteen een
// 🚀 "Zet het live" — en er ging geen seintje (ntfy) uit. Om 18:40:20 kwam hetzelfde seintje juist twee keer.
//
// Oorzaak (zie js/cloud.js, "seintje altijd afleveren"): het seintje was een eenmalig bijeffect van één ronde aiBijwerken:
//  - die ronde liep pas 3 s na de laatste wijziging, en elke wijziging (ook de echo uit Firestore) schoof hem weer 3 s op;
//    wie na een 🚀 meteen de app wegklikt (telefoon), bevriest de pagina vóór die ronde of midden erin;
//  - lukte het seintje niet (geen netwerk, pagina bevroren tijdens het versturen, het doorgeefluik of ntfy gaf een fout), dan
//    werd het nooit opnieuw geprobeerd: de AI-link had de nieuwe stand al, dus de volgende ronde zag niets nieuws meer;
//  - mislukte het lezen van de brievenbus (even offline), dan werd 'oud' gelijk aan 'bestaat niet': wel schrijven, geen seintje;
//  - mislukte het lezen van ai/<sleutel> (de grafsteen), dan liep de ronde vast zonder seintje en zonder nieuwe poging;
//  - twee rondes tegelijk in één venster lazen allebei de oude stand en stuurden allebei een seintje (het dubbele van 18:40).
//
// Deze test draait de echte app (js/app.js + js/cloud.js, nagebootste Firestore) en het echte doorgeefluik
// (worker/agenda-doorgeef.js, met dezelfde nagebootste Firestore via REST) met een nagebootst ntfy. Met de code van vóór v231
// faalt hij (R1–R6). Draai met:  cd tests && node sein-raket.mjs
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
console.warn = () => {};

// ---------- timers: een telefoon bevriest de pagina zodra je de app wegklikt ----------
// bevroren = geen enkele timer loopt meer af (ook niet die al gepland stonden); wat al onderweg was (netwerk) loopt door.
const echteST = globalThis.setTimeout;
let bevroren = false; const ingevroren = [];
globalThis.setTimeout = (f, ms, ...a) => echteST(() => { if (bevroren) ingevroren.push(() => f(...a)); else f(...a); }, ms);
const ontdooi = () => { bevroren = false; for (const f of ingevroren.splice(0)) f(); };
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
  deleteDoc: async (r) => { store.delete(r.path); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
      const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, kloon(b)); }
      setTimeout(lever, 5); } }; },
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

/** Een taak zoals die van 18:39: Brendan stuurde een bericht, het seintje ging (de AI-link heeft die stand al) */
async function opzet(id, titel, { project = null } = {}) {
  store.set(`lijsten/L1/items/${id}`, { titel, type: "taak", status: "open", ...(project ? { project } : {}),
    ai: { aan: true, agent: AID, status: "bezig", deeltaken: [], opmerking: "",
      log: [{ id: "l" + id, t: iso(200), door: "Claude", tekst: "Status: AI is bezig" }],
      chat: [{ id: "c" + id, t: iso(182), van: "ik", uid: U, tekst: "Hoe staat het ervoor?" }] } });
  lever();
  if (!await totDat(() => T(id), 2000)) { fout(`opzet ${id}: taak niet geladen`); return; }
  await C.aiBijwerken();
  const k = (await busInhoud())?.intern || [];
  if (!k.includes(`${id}|a|c${id}`)) fout(`opzet ${id}: AI-link heeft het bericht van 18:39 niet in 'aandacht' (${k})`);
  await wacht(50);
}
/** De agent meldde zich twee keer terwijl Tijdkompas dicht was (wachtrij), en de app verwerkt die nu */
async function agentMeldtEnWachtrij(id) {
  for (const b of [{ taak: id, status: "bezig", tekst: "Begonnen", door: "Claude" },
                   { taak: id, status: "beoordelen", tekst: "Klaar; staat op de testomgeving", deeltaken: [{ titel: "Advies schrijven", klaar: true }, { titel: "Live zetten", klaar: false }], door: "Claude" }]) {
    const r = await worker(`${CONFIG.icsProxy}/ai/${S}`, { method: "POST", body: JSON.stringify(b) });
    if (!r.ok) fout("agent kon niet melden: " + r.status + " " + await r.text());
  }
  await A.aiVerwerk();
  if (T(id)?.ai?.status !== "beoordelen") fout(`${id}: wachtrij niet verwerkt (status ${T(id)?.ai?.status})`);
  bewaar();   // tekent het AI-scherm opnieuw (zoals na het verwerken)
}
const raket = (id) => klik(`[data-aigoedlive="${id}"]`, "🚀 Goedkeuren en live zetten");
const verborgen = () => { zichtbaar = "hidden"; document.dispatchEvent(new window.Event("visibilitychange")); venstGebeurt("pagehide"); };
const weerZichtbaar = () => { zichtbaar = "visible"; document.dispatchEvent(new window.Event("visibilitychange")); };
/** alles van de vorige stap laten uitlopen; geeft de seintjes die intussen binnenkwamen (en begint daarna met een lege lijst) */
const rustig = async (ms = 3800) => { await wacht(ms); return ntfy.splice(0); };
/** de agent reageert op deze taken (zo verdwijnen ze uit 'aandacht' en blijft de seintjestekst kort) */
async function afgehandeld(...ids) {
  for (const id of ids) await worker(`${CONFIG.icsProxy}/ai/${S}`, { method: "POST", body: JSON.stringify({ taak: id, tekst: "Gezien", door: "Claude" }) });
  await A.aiVerwerk(); bewaar();
  const k = (await busInhoud())?.intern || [];
  await rustig();
  return k;
}

// ===================== R0 het doorgeefluik =====================
console.log("R0 doorgeefluik: geen eigen drempel; een fout van ntfy komt terug als fout (zodat de app het opnieuw kan proberen)");
{
  await opzet("t0", "Doorgeefluik zelf");
  ntfy.length = 0;
  const a = await (await worker(`${CONFIG.icsProxy}/bus/${S}/sein`, { method: "POST" })).json();
  const b = await (await worker(`${CONFIG.icsProxy}/bus/${S}/sein`, { method: "POST" })).json();
  if (!a.ok || !b.ok || ntfy.length !== 2) fout(`R0: twee seintjes vlak na elkaar gaven ${ntfy.length} bij ntfy (${JSON.stringify([a, b])})`);
  ntfyFaalt = 1;
  const r = await worker(`${CONFIG.icsProxy}/bus/${S}/sein`, { method: "POST" });
  if (r.status < 500) fout("R0: ntfy 429 gaf geen fout terug maar " + r.status);
  ntfyFaalt = 0;
  await afgehandeld("t0");
}

// ===================== R1 het geval van 14 dec: wachtrij verwerkt, meteen 🚀 =====================
console.log("R1 wachtrij verwerkt en meteen 🚀 (pagina blijft open): één seintje 'antwoord van de eigenaar', binnen 2 s");
{
  const titel = "BKOS - bootcomputer.nl - Eerste advies en opzet";
  await opzet("t1", titel);
  await agentMeldtEnWachtrij("t1");
  await wacht(400);
  ntfy.length = 0;
  const t0 = Date.now();
  raket("t1");
  if (T("t1")?.status !== "klaar" || !/^🚀 Zet het live/.test(T("t1")?.ai?.chat?.at(-1)?.tekst || "")) fout("R1: 🚀 niet verwerkt");
  const ok = await totDat(() => seintjesOver(titel, t0).length, 2000);
  if (!ok) fout(`R1: geen seintje binnen 2 s na de 🚀 (${await totDat(() => seintjesOver(titel, t0).length, 3000) ? "wel later" : "ook niet later"})`);
  else if (!/Eerste advies en opzet \(antwoord van de eigenaar\)/.test(seintjesOver(titel, t0)[0].tekst)) fout("R1: seintje zegt niet 'antwoord van de eigenaar': " + seintjesOver(titel, t0)[0].tekst);
  const na = await rustig();
  if (na.length !== 1) fout(`R1: ${na.length} seintjes in totaal (verwacht 1)`);
  await afgehandeld("t1");
}

// ===================== R2 🚀 en meteen de app weg (telefoon) =====================
console.log("R2 🚀 en meteen de app weggeklikt: het seintje gaat toch nog uit");
{
  const titel = "Weggeklikt na de raket";
  await opzet("t2", titel);
  await agentMeldtEnWachtrij("t2");
  await wacht(400); ntfy.length = 0;
  const t0 = Date.now();
  raket("t2");
  await wacht(100);
  verborgen(); bevroren = true;               // app weg: vanaf nu loopt geen timer meer af
  const ok = await totDat(() => seintjesOver(titel, t0).length, 2500);
  if (!ok) fout("R2: geen seintje terwijl de app weg was (het wachtte op een timer die op een telefoon niet meer afloopt)");
  ontdooi(); weerZichtbaar();
  const na = await rustig();
  if (na.filter(n => n.tekst.includes(titel)).length !== 1) fout(`R2: ${na.filter(n => n.tekst.includes(titel)).length} seintjes in totaal (verwacht 1)`);
  await afgehandeld("t2");
}

// ===================== R3 seintje mislukt één keer =====================
console.log("R3 het seintje mislukt één keer (ntfy 429 / geen netwerk): opnieuw proberen tot het aankomt, precies één");
for (const [soort, zetFout] of [["ntfy 429", () => { ntfyFaalt = 1; }], ["geen netwerk", () => { seinNetFaalt = 1; }]]) {
  const id = soort === "ntfy 429" ? "t3a" : "t3b", titel = "Mislukt eerst " + soort;
  await opzet(id, titel);
  await agentMeldtEnWachtrij(id);
  await wacht(400); ntfy.length = 0;
  zetFout();
  const t0 = Date.now();
  raket(id);
  // tussen de mislukte poging en de volgende staat het seintje op dit apparaat klaar (overleeft herladen), zonder geheimen
  if (await totDat(() => (mem.tk_seinwacht || "").includes(id + "|a|"), 1500)) {
    if (mem.tk_seinwacht.includes(S) || mem.tk_seinwacht.includes("ntfy")) fout(`R3 (${soort}): geheim (AI-link of webhook) in tk_seinwacht`);
  } else if (!seintjesOver(titel, t0).length) fout(`R3 (${soort}): seintje niet bewaard op dit apparaat terwijl het nog niet aankwam`);
  const ok = await totDat(() => seintjesOver(titel, t0).length, 8000);
  if (!ok) fout(`R3 (${soort}): seintje nooit aangekomen na één mislukte poging`);
  ntfyFaalt = 0; seinNetFaalt = 0;
  bewaar();
  const na = await rustig();
  if (na.filter(n => n.tekst.includes(titel)).length > 1) fout(`R3 (${soort}): ${na.filter(n => n.tekst.includes(titel)).length} seintjes in plaats van één`);
  await afgehandeld(id);
}

// ===================== R4 lezen van de AI-link mislukt even =====================
console.log("R4 lezen van de AI-link mislukt even (client offline) in de ronde na de 🚀: toch een seintje");
for (const [soort, p] of [["brievenbus", "aibus/" + BUSID], ["grafsteen ai/<sleutel>", "ai/" + S]]) {
  const id = soort === "brievenbus" ? "t4a" : "t4b", titel = "Even offline " + (soort === "brievenbus" ? "bus" : "graf");
  await opzet(id, titel);
  await agentMeldtEnWachtrij(id);
  await wacht(3800); ntfy.length = 0;         // de ronde na het verwerken van de wachtrij is voorbij
  leesFaalt.set(p, 1);
  const t0 = Date.now();
  raket(id);
  const ok = await totDat(() => seintjesOver(titel, t0).length, 9000);
  if (!ok) fout(`R4 (${soort}): geen seintje (de AI-link ${((await busInhoud())?.intern || []).some(k => k.startsWith(id + "|a|")) ? "heeft" : "heeft niet"} de 🚀 al)`);
  leesFaalt.clear();
  await rustig();
  await afgehandeld(id);
}

// ===================== R5 twee rondes tegelijk (het dubbele seintje van 18:40:20) =====================
console.log("R5 twee rondes tegelijk in één venster (trage verbinding): één seintje, niet twee");
{
  const titel = "Dubbel om 18:40";
  await opzet("t5", titel);
  ntfy.length = 0;
  traagSchrijven.set("aibus/", 400);
  const x = T("t5");
  x.ai = { ...x.ai, chat: [...x.ai.chat, { id: "c5b", t: new Date().toISOString(), van: "ik", uid: U, tekst: "Nog een vraag" }] };
  const t0 = Date.now();
  await Promise.all([C.aiBijwerken(), wacht(100).then(() => C.aiBijwerken())]);
  traagSchrijven.clear();
  await totDat(() => seintjesOver(titel, t0).length >= 2, 2500);
  if (seintjesOver(titel, t0).length !== 1) fout(`R5: ${seintjesOver(titel, t0).length} seintjes (verwacht 1)`);
  bewaar(); await rustig();
  await afgehandeld("t5");
}

// ===================== R6 gewoon bericht van jou vlak na de wachtrij =====================
console.log("R6 gewoon bericht van jou, vlak na het verwerken van de wachtrij: één seintje, binnen 2 s");
{
  const titel = "Bericht na de wachtrij";
  await opzet("t6", titel);
  await agentMeldtEnWachtrij("t6");
  ntfy.length = 0;
  const t0 = Date.now();
  // ↩ Terug naar Claude (AI-scherm) opent het taakvenster; daar het bericht typen en versturen
  klik(`[data-aiterug="t6"]`, "↩ Terug naar Claude");
  await wacht(20);
  const dlg = document.querySelector("#dlg"), vak = dlg?.querySelector("[data-aichattekst]"), stuur = dlg?.querySelector('[data-aichatstuur="t6"]');
  if (!vak || !stuur) fout("R6: berichtvak in het taakvenster ontbreekt");
  else { vak.value = "Kun je de kop nog aanpassen?"; stuur.dispatchEvent(new window.Event("click", { bubbles: true })); }
  if (!/kop nog aanpassen/.test(T("t6")?.ai?.chat?.at(-1)?.tekst || "")) fout("R6: bericht niet verstuurd: " + JSON.stringify(T("t6")?.ai?.chat?.at(-1)));
  const ok = await totDat(() => seintjesOver(titel, t0).length, 2000);
  if (!ok) fout(`R6: geen seintje binnen 2 s (${await totDat(() => seintjesOver(titel, t0).length, 3000) ? "wel later" : "ook niet later"})`);
  else if (!/Bericht na de wachtrij \(teruggestuurd\)/.test(seintjesOver(titel, t0)[0].tekst)) fout("R6: seintje zegt niet 'teruggestuurd': " + seintjesOver(titel, t0)[0].tekst);
  dlg?.close?.();
  const na = await rustig();
  if (na.filter(n => n.tekst.includes(titel)).length !== 1) fout(`R6: ${na.filter(n => n.tekst.includes(titel)).length} seintjes in totaal (verwacht 1)`);
  await afgehandeld("t6");
}

// ===================== R7 twee 🚀 snel na elkaar (er ging net al een seintje uit) =====================
console.log("R7 twee 🚀 kort na elkaar op twee taken: ook de tweede komt aan (uitgesteld, niet overgeslagen)");
{
  await opzet("t7a", "Eerste raket");
  await opzet("t7b", "Tweede raket");
  await agentMeldtEnWachtrij("t7a"); await agentMeldtEnWachtrij("t7b");
  await wacht(400); ntfy.length = 0;
  const t0 = Date.now();
  raket("t7a");
  if (!await totDat(() => seintjesOver("Eerste raket", t0).length, 4000)) fout("R7: eerste 🚀 gaf geen seintje");
  const t1 = Date.now();
  raket("t7b");
  const ok = await totDat(() => seintjesOver("Tweede raket", t1).length, 4000);
  if (!ok) fout("R7: tweede 🚀 kort na een seintje gaf geen seintje");
  await rustig();
  await afgehandeld("t7a", "t7b");
}

// ===================== R8 🚀 Alles live zetten (project) =====================
console.log("R8 🚀 Alles live zetten in een project (AI-scherm): één seintje met beide taken, binnen 2 s");
{
  store.set("lijsten/L1/items/P8", { titel: "Project acht", type: "project", status: "open", looptijd: "kort" });
  lever(); await totDat(() => opslag.d.projecten.some(p => p.id === "P8"), 2000);
  await opzet("t8a", "Acht A", { project: "P8" });
  await opzet("t8b", "Acht B", { project: "P8" });
  await agentMeldtEnWachtrij("t8a"); await agentMeldtEnWachtrij("t8b");
  await wacht(400); ntfy.length = 0;
  const t0 = Date.now();
  klik('[data-projlive="P8"]', "🚀 Alles live zetten");
  if (!["t8a", "t8b"].every(id => /^🚀 Zet het live/.test(T(id)?.ai?.chat?.at(-1)?.tekst || ""))) fout("R8: niet bij beide taken een 🚀");
  const ok = await totDat(() => ntfy.some(n => n.t >= t0 && n.tekst.includes("Acht A") && n.tekst.includes("Acht B")), 2000);
  if (!ok) fout("R8: geen (gezamenlijk) seintje binnen 2 s na 'Alles live zetten'");
  const na = await rustig();
  if (na.length !== 1) fout(`R8: ${na.length} seintjes (verwacht 1 voor beide taken samen)`);
  await afgehandeld("t8a", "t8b");
}

// ===================== R9 de agent pakte het intussen al op =====================
console.log("R9 seintje lukt een tijd niet en de agent pakt de taak intussen zelf op: dan geen oud seintje meer achteraf");
{
  const titel = "Al opgepakt";
  await opzet("t9", titel);
  await agentMeldtEnWachtrij("t9");
  await wacht(400); ntfy.length = 0;
  ntfyFaalt = 100;
  const t0 = Date.now();
  raket("t9");
  await totDat(() => (mem.tk_seinwacht || "").includes("t9|a|"), 1500);
  await wacht(800);
  await worker(`${CONFIG.icsProxy}/ai/${S}`, { method: "POST", body: JSON.stringify({ taak: "t9", tekst: "Gezien, ik zet het live", door: "Claude" }) });
  await A.aiVerwerk();
  await wacht(4000);   // de ronde na het verwerken (3 s) is geweest: de 🚀 staat niet meer in 'aandacht'
  ntfyFaalt = 0;
  await wacht(16000);  // ruim na de volgende pogingen (2 s, 5 s, 15 s)
  if (ntfy.some(n => n.t >= t0)) fout("R9: toch nog een seintje gestuurd terwijl de agent het al had opgepakt: " + JSON.stringify(ntfy.map(n => n.tekst)));
  if ((mem.tk_seinwacht || "").includes("t9|")) fout("R9: het seintje bleef op dit apparaat klaarstaan");
  await rustig(0);
}

// ===================== R10 automatische AI (seintje naar /auto van het doorgeefluik) =====================
console.log("R10 automatische AI die een fout geeft (sleutel/tegoed): niet steeds opnieuw aanroepen");
{
  const ag = opslag.d.aiToegang.find(a => a.aid === AID);
  ag.naam = "Gemini";   // eigen naam: de daglimiet van het doorgeefluik telt per agentnaam (Claude deed vandaag al veel in deze test)
  ag.sein = `${CONFIG.icsProxy}/bus/${S}/auto?ai=gemini&sleutel=${"A".repeat(30)}`;
  ag.seinBlob = await W.wVersleutel({ ai: S, sein: ag.sein }, ENV, "sein"); ag.seinH = C.seinVingerafdruk(ag);
  bewaar(); await wacht(3800);
  await opzet("t10", "Automatisch");
  await agentMeldtEnWachtrij("t10");
  await wacht(400); aiAanroepen = 0;
  raket("t10");
  await wacht(12000);
  if (aiAanroepen !== 1) fout(`R10: de automatische AI werd ${aiAanroepen}× aangeroepen (verwacht 1, ook al gaf hij een fout)`);
  if ((mem.tk_seinwacht || "").includes("t10|")) fout("R10: het seintje bleef klaarstaan na een fout van de automatische AI");
  await rustig(0);
}

if (fouten.length) { console.log("✗ sein-raket-test MISLUKT:\n- " + [...new Set(fouten)].join("\n- ")); process.exit(1); }
console.log("✓ sein-raket-test geslaagd");
process.exit(0);
