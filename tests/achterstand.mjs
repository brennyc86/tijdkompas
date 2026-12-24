// Tijdkompas — test v242: een tabblad dat achterloopt, zet de AI-link niet terug (en een gewone melding van de agent komt aan).
//
// Aanleiding (24 dec 2026): vanaf ±18:00 UTC leken meldingen van de agent (status, deeltaken, bericht) niet aan te komen. Het
// doorgeefluik zei 'ok', 'wachtend' was leeg, maar de link toonde de stand van 17:53. Oorzaak: een tabblad met v240 (een apparaat
// dat sliep of een oud venster) had de gegevens van 17:53 en schreef om 18:28 de link opnieuw (de planning op de link verandert met
// de tijd, dus de inhoud was 'anders'). Daarmee verdween alles van daarna van de link (ook de berichten van Brendan van 18:03 en
// 18:22). Het bijgewerkte tabblad schreef niet opnieuw: zijn eigen stand stond er volgens hem al.
//
//  R1  gewone melding (status, deeltaken, bericht met 'Over:') via het doorgeefluik → toegepast en op de link
//  R2  een tabblad zonder de nieuwste berichten overschrijft de link niet
//  R3  …en past meldingen van de agent op die taak nog niet toe (ze blijven liggen, niets kwijt)
//  R4  zodra zijn gegevens bij zijn: melding toegepast, niets van het andere tabblad kwijt, link bijgewerkt
//  R5  is de link toch teruggezet (door een oude versie), dan zet een bijgewerkt tabblad hem vanzelf weer goed
//  R6  staat er iets op de link dat nergens meer is, dan na de wachttijd toch schrijven (niet eeuwig vast)
// Met de code van v241 faalt hij op R2, R3 en R5. Draai met:  cd tests && node achterstand.mjs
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
const HAND = "🖐 Inloggen op het paneel";
store.set("lijsten/L1/items/t1", { titel: "Over naar Virtualmin", type: "taak", status: "open",
  ai: { aan: true, agent: AID, status: "bezig", deeltaken: [{ id: "d0", titel: HAND, klaar: false }], opmerking: "",
    log: [{ id: "l0", t: iso(60), door: "Claude", tekst: "Begonnen" }], chat: [] } });
lever();
if (!await totDat(() => T("t1"), 2000)) fout("opzet: taak niet geladen");
await C.aiBijwerken();
if (!kaartOp(await busInhoud(), "t1")) fout("opzet: taak staat niet op de link");

// ===================== R1 =====================
console.log("R1 gewone melding (status, deeltaken, bericht) komt aan en staat op de link");
{
  await POST({ taak: "t1", status: "beoordelen", tekst: "Klaar, overzicht staat erin", deeltaken: [{ titel: "Overzicht bouwen", klaar: true }, { titel: HAND, klaar: false, voor_eigenaar: true, omschrijving: "1. Log in" }] });
  await POST({ taak: "t1", bericht: `Over: ${HAND}\nJe vindt het onder System Settings.` });
  if (post().length !== 2) fout(`R1: verwacht 2 wachtende meldingen, er zijn er ${post().length}`);
  await A.aiVerwerk();
  const x = T("t1");
  if (x?.ai?.status !== "beoordelen") fout(`R1: status niet toegepast (${x?.ai?.status})`);
  if ((x?.ai?.deeltaken || []).length !== 2) fout(`R1: deeltaken niet toegepast (${JSON.stringify(x?.ai?.deeltaken)})`);
  const c = (x?.ai?.chat || []).at(-1);
  if (!c || c.van !== "ai" || !/System Settings/.test(c.tekst) || !c.over) fout("R1: bericht (met Over:) niet bij het taakje: " + JSON.stringify(c));
  if (post().length) fout("R1: meldingen niet weggehaald na verwerken");
  await C.aiBijwerken();
  const k = kaartOp(await busInhoud(), "t1");
  if (k?.status !== "beoordelen" || !/Klaar, overzicht/.test(logTekst(await busInhoud(), "t1")) || !(k?.gesprek || []).some(g => /System Settings/.test(g.tekst))) fout("R1: de link toont de melding niet: " + JSON.stringify(k).slice(0, 300));
}

// ===================== R2 + R3 =====================
console.log("R2/R3 tabblad dat achterloopt: link niet terugzetten, melding nog niet toepassen");
const NIEUW_LOG = { tijd: new Date(Date.now() + 1000).toISOString(), door: "jij", tekst: "Teruggestuurd: graag anders (ander tabblad)" };
const NIEUW_CHAT = { tijd: NIEUW_LOG.tijd, van: "eigenaar", tekst: "graag anders (ander tabblad)" };
{
  // een bijgewerkt ander tabblad heeft Brendans terugsturen al (dit tabblad nog niet: het 'sliep')
  const inh = await busInhoud(), k = kaartOp(inh, "t1");
  k.logboek.push(NIEUW_LOG); k.gesprek.push(NIEUW_CHAT); k.status = "open";
  await anderTabbladSchrijft(inh, "hashAnderTabblad");
  await nieuweTaakErbij();
  await C.aiBijwerken();
  if (!/ander tabblad/.test(logTekst(await busInhoud(), "t1"))) fout("R2: het achterlopende tabblad zette de link terug (terugsturen van het andere tabblad weg)");
  await POST({ taak: "t1", status: "bezig", tekst: "Weer bezig na terugsturen" });
  await A.aiVerwerk();
  if (/Weer bezig/.test((T("t1")?.ai?.log || []).map(l => l.tekst).join())) fout("R3: melding toegepast op een achterlopende stand (dan schrijft dit tabblad zijn oude logboek/gesprek terug)");
  if (post().length !== 1) fout(`R3: de melding is niet blijven liggen (${post().length} wachtend)`);
}

// ===================== R4 =====================
console.log("R4 gegevens komen binnen: melding toegepast, niets kwijt");
{
  const x = store.get("lijsten/L1/items/t1");
  // zoals het andere tabblad het opsloeg
  store.set("lijsten/L1/items/t1", { ...x, ai: { ...x.ai, status: "open", opmerking: "graag anders",
    log: [...x.ai.log, { id: "lj1", t: NIEUW_LOG.tijd, door: "jij", tekst: NIEUW_LOG.tekst }],
    chat: [...x.ai.chat, { id: "cj1", t: NIEUW_CHAT.tijd, van: "ik", uid: U, tekst: NIEUW_CHAT.tekst }] } });
  lever();
  if (!await totDat(() => (T("t1")?.ai?.log || []).some(l => l.id === "lj1"), 2000)) fout("R4: opzet: gegevens van het andere tabblad komen niet binnen");
  await A.aiVerwerk();
  const log = (T("t1")?.ai?.log || []).map(l => l.tekst).join(" | ");
  if (!/Weer bezig/.test(log)) fout("R4: melding niet toegepast nadat de gegevens binnen waren: " + log);
  if (!/ander tabblad/.test(log) || !(T("t1")?.ai?.chat || []).some(c => c.id === "cj1")) fout("R4: terugsturen van het andere tabblad kwijt");
  if (T("t1")?.ai?.status !== "bezig") fout(`R4: status ${T("t1")?.ai?.status}`);
  if (post().length) fout("R4: melding bleef liggen");
  await C.aiBijwerken();
  const t = logTekst(await busInhoud(), "t1");
  if (!/Weer bezig/.test(t) || !/ander tabblad/.test(t)) fout("R4: link niet bijgewerkt: " + t);
}

// ===================== R5 =====================
console.log("R5 link teruggezet door een oude versie: vanzelf weer goed");
{
  await wacht(200);
  const goed = await busInhoud(), oud = JSON.parse(JSON.stringify(goed)), k = kaartOp(oud, "t1");
  k.logboek = k.logboek.filter(l => !/Weer bezig|ander tabblad/.test(l.tekst)); k.gesprek = k.gesprek.filter(g => !/ander tabblad/.test(g.tekst));
  await anderTabbladSchrijft(oud, "hashOudeVersie");
  if (typeof C.aiLinkControle !== "function") fout("R5: geen controle die de link weer goedzet (aiLinkControle)");
  else {
    await C.aiLinkControle();
    await totDat(() => false, 1500);
    const t = logTekst(await busInhoud(), "t1");
    if (!/Weer bezig/.test(t)) fout("R5: link staat nog op de oude stand: " + t);
  }
}

// ===================== R6 =====================
console.log("R6 iets op de link dat nergens meer is: na de wachttijd toch schrijven");
{
  if (!C.achterHaak) fout("R6: geen achterHaak");
  else {
    C.achterHaak.ms = 300;
    const inh = await busInhoud();
    kaartOp(inh, "t1").logboek.push({ tijd: new Date(Date.now() + 5000).toISOString(), door: "jij", tekst: "Spook (elders gewist)" });
    await anderTabbladSchrijft(inh, "hashSpook");
    await nieuweTaakErbij();
    await C.aiBijwerken();
    if (!/Spook/.test(logTekst(await busInhoud(), "t1"))) fout("R6: meteen overschreven (geen wachttijd)");
    await wacht(400);
    await nieuweTaakErbij();
    await C.aiBijwerken();
    if (/Spook/.test(logTekst(await busInhoud(), "t1"))) fout("R6: na de wachttijd nog steeds vast");
    C.achterHaak.ms = 15 * 60e3;
  }
}

if (fouten.length) { console.log("✗ achterstand-test MISLUKT:\n- " + [...new Set(fouten)].join("\n- ")); process.exit(1); }
console.log("✓ achterstand-test geslaagd");
process.exit(0);
