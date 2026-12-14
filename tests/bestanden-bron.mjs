// Tijdkompas — test v223: uit welke bron leest en opent Tijdkompas een bestand, en mag de kopie bij Tijdkompas weg?
// Brendan (14 dec 2026): live mag "op voorwaarde dat de bestanden nog wel gelezen worden van de oude bron". Dus:
//  L1 staat er een kopie bij Tijdkompas (Workers KV, de oude bron), dan openen we die; je map is de terugval (wijze.terug)
//  L2 lezen (bestandBytes): eerst de kopie bij Tijdkompas; alleen als dat niet lukt (weg, oude Worker, geen verbinding) je map;
//     een bestand dat alleen in je map staat (kv: false) komt uit je map; map van een ander account → kopie bij Tijdkompas
//  L3 kopiëren naar je map blijft (bestandenBijwerken): het bestand komt erbij, de kopie bij Tijdkompas blijft en blijft de bron
//  P  'Kopieën bij Tijdkompas weghalen': op live nooit (ook niet met tk_testopruimen; knop verborgen), op test alleen met
//     tk_testopruimen = "1"; daarna (kv: false) komt het bestand uit je map
// Draait zichzelf vier keer: live en test (test.tijdkompas.nl), elk met Google Drive en OneDrive. Alles nagebootst
// (Firestore, Drive/OneDrive, Worker tijdkompas-agenda met KV). Draait in Actions.
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";

const HIER = fileURLToPath(import.meta.url), ROOT = process.env.TK_ROOT || path.resolve(path.dirname(HIER), "..");
if (!process.env.TK_OMG) {
  let mis = 0;
  for (const omg of ["live", "test"]) for (const dienst of ["google", "ms"]) {
    console.log(`== ${omg === "live" ? "live (tijdkompas.nl)" : "test (test.tijdkompas.nl)"} · ${dienst === "ms" ? "OneDrive" : "Google Drive"} ==`);
    const r = spawnSync(process.execPath, [HIER], { env: { ...process.env, TK_OMG: omg, DIENST: dienst }, encoding: "utf8", timeout: 180e3 });
    process.stdout.write(r.stdout || ""); process.stdout.write(r.stderr || "");
    if (r.status !== 0) mis++;
  }
  // de knop in Instellingen volgt opruimenMag().verborgen (app.js kan hier niet draaien: alleen de vorm controleren)
  const app = readFileSync(ROOT + "/js/app.js", "utf8");
  if (!/st\.opruimbaar && !p\.verborgen \? `<button[^`]*data-actie="bestandenOpruimen"/.test(app)) { console.log("✗ app.js: knop 'Kopieën bij Tijdkompas weghalen' niet verborgen op live"); mis++; }
  else if (!/a === "bestandenOpruimen"\) \{\s*const p = opruimenMag\(\); if \(!p\.mag\)/.test(app)) { console.log("✗ app.js: actie bestandenOpruimen controleert opruimenMag() niet eerst"); mis++; }
  else console.log("✓ app.js: knop verborgen als opruimenMag().verborgen, actie controleert de poort eerst");
  console.log(mis ? "✗ bestanden-bron MISLUKT" : "✓ bestanden-bron geslaagd (live en test, Google Drive en OneDrive)");
  process.exit(mis ? 1 : 0);
}
const LIVE = process.env.TK_OMG === "live", MS = process.env.DIENST === "ms";
const { nepOneDrive, nepMsal } = await import("./nep-onedrive.mjs");
const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });

const V = MS ? { id: "ms:ik@werk.nl", soort: "ms", email: "ik@werk.nl", naam: "Ik", doelen: ["agenda", "taken"], homeAccountId: "h1" }
             : { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "schijf", "taken"], token: "tok", verloopt: Date.now() + 24 * 3600e3 };
const mem = { tk_verbindingen: JSON.stringify([V]), tk_schilacc: JSON.stringify([V.id]) };
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL(LIVE ? "https://tijdkompas.nl/" : "https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible", scripts: [] });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
if (MS) nepMsal(ROOT, { username: V.email });

// ---------- bronnen-logboek: elke keer dat de inhoud van een bestand gelezen wordt ----------
const gelezen = [];   // ["kv" | "map", bestand-id of fid]
const leesLog = () => gelezen.splice(0);

// ---------- Google Drive (alleen wat de app gebruikt) ----------
const MAPTYPE = "application/vnd.google-apps.folder";
const drive = new Map(), sessies = new Map();
let nr = 0;
const maak = (meta, inhoud = null) => { const id = (meta.mimeType === MAPTYPE ? "m" : "f") + ++nr; drive.set(id, { id, trashed: false, createdTime: new Date(Date.now() + nr).toISOString(), parents: [], appProperties: {}, ...meta, inhoud }); return id; };
const metaVan = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, trashed: f.trashed, parents: f.parents, createdTime: f.createdTime, modifiedTime: f.createdTime, size: f.inhoud ? String(f.inhoud.length) : undefined, webViewLink: `https://drive.google.com/file/d/${f.id}/view`, appProperties: f.appProperties });
const antw = (x, status = 200, kop = {}) => new Response(x instanceof Uint8Array ? x : typeof x === "string" ? x : JSON.stringify(x), { status, headers: kop });
const alsBytes = async (body) => body instanceof Uint8Array ? body : typeof body === "string" ? new TextEncoder().encode(body) : typeof body?.arrayBuffer === "function" ? new Uint8Array(await body.arrayBuffer()) : new Uint8Array(await new Response(body).arrayBuffer());
const od = nepOneDrive({ token: "ms-tok" });

// ---------- Worker tijdkompas-agenda met Workers KV ----------
const PROXY = "https://tijdkompas-agenda.brennycc86.workers.dev";
const W = { kan: ["ai-naar-bus", "bestand-cors"], kv: new Map(), weg: [], plat: false };
let bnr = 0;
zet("fetch", async (url, o = {}) => {
  const u = new URL(String(url)), m = (o.method || "GET").toUpperCase();
  if (u.host === "dl.onedrive.nep") gelezen.push(["map", u.pathname.slice(1)]);
  const odAntw = await od.fetchDeel(url, o); if (odAntw) return odAntw;
  if (u.origin === PROXY) {
    if (W.plat) throw new TypeError("Failed to fetch");   // Worker onbereikbaar
    if (u.pathname === "/versie") return antw({ versie: W.kan.includes("bestand-cors") ? 216 : 202, kan: W.kan });
    if (u.pathname === "/bestand" && m === "POST") {
      const id = "bkv" + String(++bnr).padStart(6, "0"), naam = u.searchParams.get("naam"), taak = u.searchParams.get("taak");
      const b = await alsBytes(o.body); W.kv.set(`taken/${taak}/${id}`, b);
      return antw({ bestand: { id, naam, grootte: b.length, type: "application/octet-stream", tijd: new Date().toISOString() } });
    }
    if (u.pathname === "/bestand/link") { const b = JSON.parse(o.body); return antw({ url: `${PROXY}/bestand/${b.taak}/${b.id}?tot=${Date.now() + 1e6}&s=x` }); }
    if (u.pathname === "/bestand/weg") { const b = JSON.parse(o.body); W.weg.push(b.id); W.kv.delete(`taken/${b.taak}/${b.id}`); return antw({ ok: true }); }
    const g = u.pathname.match(/^\/bestand\/([^/]+)\/([^/]+)$/);
    if (g && m === "GET") {
      if (!W.kan.includes("bestand-cors")) throw new TypeError("Failed to fetch");   // oude Worker: geen CORS
      gelezen.push(["kv", g[2]]);
      const x = W.kv.get(`taken/${g[1]}/${g[2]}`); return x ? antw(x) : antw("weg", 404);
    }
    return antw({ fout: "onbekend" }, 404);
  }
  if (u.host === "upload.nep") {
    const s = sessies.get(u.pathname); if (!s) return antw({}, 404);
    const [, a, b, tot] = /bytes (\d+)-(\d+)\/(\d+)/.exec(o.headers["Content-Range"]).map(Number);
    s.delen.push([a, await alsBytes(o.body)]);
    if (b + 1 < tot) return antw("", 308);
    const alles = new Uint8Array(tot); for (const [p, d] of s.delen) alles.set(d, p);
    if (s.id) { drive.get(s.id).inhoud = alles; return antw({ id: s.id }); }
    return antw({ id: maak({ ...s.meta, mimeType: s.type }, alles) });
  }
  if (u.host !== "www.googleapis.com") { fout("onverwachte dienst: " + u.host + u.pathname); return antw({}, 500); }
  if (MS) fout("OneDrive-test praat met Google Drive: " + u.pathname);
  if (o.headers?.Authorization !== "Bearer tok") return antw({ error: "geen toegang" }, 401);
  if (m === "DELETE") { fout("DEFINITIEF GEWIST: " + u.pathname); return antw({}, 204); }
  const deel = u.pathname.split("/");
  if (u.pathname.startsWith("/upload/drive/v3/files")) {
    const id = deel[5];
    if (u.searchParams.get("uploadType") === "resumable") {
      const plek = "/sessie/" + ++nr, meta = JSON.parse(o.body || "{}");
      sessies.set(plek, { id, meta: id ? {} : meta, type: o.headers["X-Upload-Content-Type"], delen: [] });
      if (id && meta.trashed === false) drive.get(id).trashed = false;
      return antw("", 200, { Location: "https://upload.nep" + plek });
    }
    if (m === "PATCH") { drive.get(id).inhoud = await alsBytes(o.body); return antw({ id }); }
    const delen = String(o.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const md = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    return antw({ id: maak({ name: md.name, parents: md.parents, mimeType: "application/json" }, new TextEncoder().encode(inhoud)) });
  }
  const id = deel[4];
  if (!id && m === "GET") {
    const qs = u.searchParams.get("q") || "", app = u.searchParams.get("spaces") === "appDataFolder";
    const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes(`mimeType='${MAPTYPE}'`);
    const aps = [...qs.matchAll(/appProperties has \{ key='([^']+)' and value='([^']+)' \}/g)];
    const r = [...drive.values()].filter(f => (!/trashed=false/.test(qs) || !f.trashed) && (app ? f.parents.includes("appDataFolder") : !f.parents.includes("appDataFolder"))
      && (!naam || f.name === naam) && (!ouder || f.parents.includes(ouder)) && (!map || f.mimeType === MAPTYPE) && aps.every(a => f.appProperties?.[a[1]] === a[2]));
    r.sort((a, b) => a.createdTime.localeCompare(b.createdTime));
    return antw({ files: r.map(metaVan) });
  }
  if (!id && m === "POST") { const b = JSON.parse(o.body); return antw({ id: maak({ name: b.name, parents: b.parents, mimeType: b.mimeType, appProperties: b.appProperties || {} }) }); }
  const f = drive.get(id); if (!f) return antw({ error: "niet gevonden" }, 404);
  if (m === "GET") {
    if (u.searchParams.get("alt") !== "media") return antw(metaVan(f));
    if (f.appProperties?.bestand) gelezen.push(["map", f.id]);
    return antw(f.inhoud instanceof Uint8Array ? f.inhoud : "");
  }
  if (m === "PATCH") {
    const b = JSON.parse(o.body || "{}");
    if (b.trashed !== undefined) f.trashed = !!b.trashed;
    if (b.name) f.name = b.name;
    if (b.appProperties) f.appProperties = { ...f.appProperties, ...b.appProperties };
    const bij = u.searchParams.get("addParents"), af = u.searchParams.get("removeParents");
    if (bij || af) f.parents = [...f.parents.filter(p => p !== af), ...(bij ? [bij] : [])];
    return antw(metaVan(f));
  }
  return antw({}, 400);
});

// ---------- Firestore ----------
const store = new Map(), subs = [];
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const snap = (r) => {
  if (r.col) { const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v)))
      .map(([k, v]) => ({ id: k.split("/").pop(), data: () => structuredClone(v), ref: { path: k } })); return { docs, forEach: f => docs.forEach(f) }; }
  return { id: r.path.split("/").pop(), data: () => structuredClone(store.get(r.path)), exists: () => store.has(r.path) };
};
const lever = () => subs.forEach(([r, cb]) => cb(snap(r)));
const DEL = Symbol("del");
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o) => { store.set(r.path, { ...(store.get(r.path) || {}), ...o }); },
  updateDoc: async (r, o) => { const b = { ...(store.get(r.path) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(r.path, b); setTimeout(lever, 5); },
  deleteDoc: async (r) => { store.delete(r.path); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
      const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); }
      setTimeout(lever, 5); } }; },
};

// ---------- de bestanden ----------
// Om te zien waar Tijdkompas leest, is de inhoud bij Tijdkompas (KV) hier anders dan in je map (in het echt zijn ze gelijk:
// de vingerafdruk h is gecontroleerd). h = vingerafdruk van wat in je map staat, zoals na het kopiëren.
const U = "uidA";
const bytes = (n, z) => new Uint8Array(n).map((_, i) => (i * z + 3) % 251);
const sha = async (u8) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", u8))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
const gelijk = (a, b) => a instanceof Uint8Array && b instanceof Uint8Array && a.length === b.length && a.every((x, i) => x === b[i]);
let bestandenMap = null;   // Google: id van Tijdkompas › Bestanden
/** Zet een bestand in je map (zoals na het kopiëren) → { fid, web } */
function inMap(bid, naam, inhoud) {
  if (MS) { const p = `Bestanden/${bid}/${naam}`; od.inhoud.set(p, inhoud); const fid = od.idVan(p); return { fid, web: `https://onedrive.live.com/?id=${fid}` }; }
  if (!bestandenMap) { const tk = maak({ name: "Tijdkompas", mimeType: MAPTYPE, parents: ["root"] }); bestandenMap = maak({ name: "Bestanden", mimeType: MAPTYPE, parents: [tk] }); }
  const fid = maak({ name: naam, mimeType: "image/jpeg", parents: [bestandenMap], appProperties: { tijdkompas: "bestand", bestand: bid } }, inhoud);
  return { fid, web: `https://drive.google.com/file/d/${fid}/view` };
}
const KV = {}, MAP = {};
const basis = (id, naam, n) => ({ id, naam, grootte: n, type: "image/jpeg", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" });
async function beide(taak, id, naam, { kv = true, mapVan = V.id } = {}) {   // kopie bij Tijdkompas én in je map
  KV[id] = bytes(3000, 7); MAP[id] = bytes(3000, 13);
  if (kv) W.kv.set(`taken/${taak}/${id}`, KV[id]);
  const m = inMap(id, naam, MAP[id]);
  return { ...basis(id, naam, 3000), map: mapVan, fid: m.fid, web: m.web, h: await sha(MAP[id]) };
}
store.set("gebruikers/" + U, { instellingen: {} });
store.set("lijsten/L1", { naam: "Privé", eigenaar: U, leden: [U], ledenInfo: {} });
// t1: oud bestand, gekopieerd naar je map (kv ontbreekt = er staat een kopie bij Tijdkompas, zoals tot v215)
store.set("lijsten/L1/items/t1", { titel: "Boot", type: "taak", status: "open", bestanden: [await beide("t1", "bbeide000001", "beide.jpg")] });
// t2: nieuw bestand, alleen in je map
{ MAP.bmap00000001 = bytes(2000, 17); const m = inMap("bmap00000001", "alleenmap.jpg", MAP.bmap00000001);
  store.set("lijsten/L1/items/t2", { titel: "Zeilen", type: "taak", status: "open", bestanden: [{ ...basis("bmap00000001", "alleenmap.jpg", 2000), map: V.id, fid: m.fid, web: m.web, h: await sha(MAP.bmap00000001), kv: false }] }); }
// t3: oud bestand, alleen bij Tijdkompas (nog niet gekopieerd)
KV.bkv000000001 = bytes(1500, 19); W.kv.set("taken/t3/bkv000000001", KV.bkv000000001);
store.set("lijsten/L1/items/t3", { titel: "Verf", type: "taak", status: "open", bestanden: [basis("bkv000000001", "alleenkv.jpg", 1500)] });
// t4: in je map en volgens de taak ook bij Tijdkompas, maar daar is hij weg (bijv. een opgeruimde kopie)
store.set("lijsten/L1/items/t4", { titel: "Mast", type: "taak", status: "open", bestanden: [{ ...(await beide("t4", "bkvweg000001", "kvweg.jpg", { kv: false })), kv: true }] });
// t5: kopie bij Tijdkompas, en in de map van een ander account dat hier niet gekoppeld is
store.set("lijsten/L1/items/t5", { titel: "Zeil", type: "taak", status: "open", bestanden: [await beide("t5", "bander000001", "ander.jpg", { mapVan: "google:ander@example.com" })] });

const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const B = await import(ROOT + "/js/bestanden.js");
const { isTest } = await import(ROOT + "/js/omgeving.js");
if (isTest === LIVE) fout(`opzet: omgeving klopt niet (isTest ${isTest})`);
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: V.email, displayName: "Ik", emailVerified: true, providerData: [] });
await wacht(400);
opslag.luister(({ stil } = {}) => { if (!stil) C.planSchrijven(); });
const T = (id) => opslag.d.taken.find(x => x.id === id);
const B1 = (tid) => T(tid)?.bestanden?.[0];
if (!B1("t1") || !B1("t5")) { fout("opzet: taken niet geladen"); }
/** lees en geef { u, bron: [...] } (bron = waar de inhoud vandaan kwam) */
async function lees(tid, b = B1(tid)) {
  leesLog();
  let u = null, f = null;
  try { u = await B.bestandBytes(T(tid), b); } catch (e) { f = e; }
  return { u, f, bron: leesLog().map(([w]) => w) };
}

// ---------- L1: openen ----------
console.log("L1 openen: eerst de kopie bij Tijdkompas, je map als terugval");
{
  const f0 = fouten.length;
  const w1 = B.bestandOpenWijze(B1("t1"));
  if (w1.via !== "kv" || w1.terug?.via !== "web" || w1.terug.url !== B1("t1").web || w1.terug.v?.id !== V.id) fout("L1: kopie bij Tijdkompas + map: " + JSON.stringify(w1));
  const w2 = B.bestandOpenWijze(B1("t2"));
  if (w2.via !== "web" || w2.url !== B1("t2").web) fout("L1: alleen in je map: niet uit je map: " + JSON.stringify(w2));
  const w3 = B.bestandOpenWijze(B1("t3"));
  if (w3.via !== "kv" || w3.terug) fout("L1: alleen bij Tijdkompas: " + JSON.stringify(w3));
  const w5 = B.bestandOpenWijze(B1("t5"));
  if (w5.via !== "kv") fout("L1: map van een ander account + kopie bij Tijdkompas: niet de kopie: " + JSON.stringify(w5));
  const w6 = B.bestandOpenWijze({ ...B1("t5"), kv: false, web: undefined });
  if (w6.via !== "" || !/koppel die map/.test(w6.reden)) fout("L1: alleen in de map van een ander account: geen uitleg: " + JSON.stringify(w6));
  const w7 = B.bestandOpenWijze({ ...B1("t1"), web: undefined });
  if (w7.via !== "kv" || w7.terug?.via !== "map") fout("L1: zonder link naar je map: terugval niet via je map: " + JSON.stringify(w7));
  if (fouten.length === f0) ok("kopie bij Tijdkompas → die (terugval: je map); alleen in je map → je map; ander account zonder kopie → uitleg");
}

// ---------- L2: lezen ----------
console.log("L2 lezen: eerst de kopie bij Tijdkompas; je map alleen als dat niet lukt");
{
  const f0 = fouten.length;
  let r = await lees("t1");
  if (!gelijk(r.u, KV.bbeide000001) || r.bron.join() !== "kv") fout(`L2: bestand bij Tijdkompas + map: gelezen uit ${r.bron} (${r.f?.message || ""})`);
  r = await lees("t2");
  if (!gelijk(r.u, MAP.bmap00000001) || r.bron.join() !== "map") fout(`L2: alleen in je map: gelezen uit ${r.bron} (${r.f?.message || ""})`);
  r = await lees("t3");
  if (!gelijk(r.u, KV.bkv000000001) || r.bron.join() !== "kv") fout(`L2: alleen bij Tijdkompas: gelezen uit ${r.bron} (${r.f?.message || ""})`);
  r = await lees("t5");
  if (!gelijk(r.u, KV.bander000001) || r.bron.join() !== "kv") fout(`L2: map van een ander account: gelezen uit ${r.bron} (${r.f?.message || ""})`);
  ok("kopie bij Tijdkompas → daaruit (niet uit je map); alleen in je map → uit je map");

  // terugval: kopie bij Tijdkompas weg
  r = await lees("t4");
  if (!gelijk(r.u, MAP.bkvweg000001) || r.bron.join() !== "kv,map") fout(`L2: kopie bij Tijdkompas weg: geen terugval naar je map: ${r.bron} (${r.f?.message || ""})`);
  // terugval: Worker onbereikbaar
  W.plat = true; C.workerKanVergeet();
  r = await lees("t1");
  if (!gelijk(r.u, MAP.bbeide000001) || r.bron.join() !== "map") fout(`L2: Worker onbereikbaar: geen terugval naar je map: ${r.bron} (${r.f?.message || ""})`);
  r = await lees("t3");
  if (r.u || !r.f) fout("L2: Worker onbereikbaar en alleen bij Tijdkompas: geen foutmelding");
  W.plat = false; C.workerKanVergeet();
  // terugval: oude Worker (zonder bestand-cors)
  W.kan = W.kan.filter(k => k !== "bestand-cors"); C.workerKanVergeet();
  r = await lees("t1");
  if (!gelijk(r.u, MAP.bbeide000001) || r.bron.join() !== "map") fout(`L2: oude Worker: geen terugval naar je map: ${r.bron} (${r.f?.message || ""})`);
  r = await lees("t3");
  if (r.u || !/Worker tijdkompas-agenda/.test(r.f?.message || "")) fout("L2: oude Worker en alleen bij Tijdkompas: geen duidelijke melding: " + (r.f?.message || r.u?.length));
  W.kan.push("bestand-cors"); C.workerKanVergeet();
  // beide weg: de melding van de kopie bij Tijdkompas (geen stille lege inhoud)
  r = await lees("t4", { ...B1("t4"), fid: "f999999", id: "bnergens0001" });
  if (r.u || !r.f) fout("L2: nergens te vinden: geen foutmelding");
  if (fouten.length === f0) ok("terugval naar je map als de kopie bij Tijdkompas weg is, de Worker onbereikbaar of oud is; nergens → foutmelding");
}

// ---------- L3: kopiëren naar je map blijft ----------
console.log("L3 kopiëren naar je map blijft zoals in v222; de kopie bij Tijdkompas blijft de bron");
{
  const f0 = fouten.length;
  const st = await B.bestandenBijwerken();
  const b3 = B1("t3");
  if (!b3?.map || b3.kv !== true || !b3.h || st.fout) fout("L3: oud bestand niet (goed) naar je map gekopieerd: " + JSON.stringify(b3) + " " + st.fout);
  if (!W.kv.has("taken/t3/bkv000000001")) fout("L3: kopie bij Tijdkompas weggehaald");
  if (b3?.h !== await sha(KV.bkv000000001)) fout("L3: vingerafdruk klopt niet met het origineel");
  const r = await lees("t3");
  if (r.bron.join() !== "kv") fout("L3: na het kopiëren niet meer uit de kopie bij Tijdkompas gelezen: " + r.bron);
  if (B.bestandOpenWijze(b3).via !== "kv") fout("L3: na het kopiëren niet meer de kopie bij Tijdkompas geopend");
  if (W.weg.length) fout("L3: iets weggehaald bij Tijdkompas: " + W.weg);
  if (fouten.length === f0) ok("alleen-bij-Tijdkompas → gekopieerd en gecontroleerd; kopie bij Tijdkompas blijft en blijft de bron");
}

// ---------- P: de poort voor 'Kopieën bij Tijdkompas weghalen' ----------
console.log(`P  kopieën bij Tijdkompas weghalen: ${LIVE ? "op live nooit" : "op test alleen met tk_testopruimen"}`);
{
  const f0 = fouten.length;
  const n = B.telBestanden().opruimbaar;
  if (n < 2) fout("P: opzet: te weinig op te ruimen: " + n);
  const kvVoor = [...W.kv.keys()].sort().join();
  let p = B.opruimenMag();
  if (p.mag) fout("P: mag zonder tk_testopruimen");
  if (LIVE && (!p.verborgen || !/Nog niet/.test(p.waarom))) fout("P: op live niet verborgen of zonder uitleg: " + JSON.stringify(p));
  if (!LIVE && (p.verborgen || !/testomgeving/.test(p.waarom))) fout("P: op test verborgen of zonder uitleg: " + JSON.stringify(p));
  mem.tk_testopruimen = "1";
  p = B.opruimenMag();
  if (LIVE) {
    if (p.mag || !p.verborgen) fout("P: op live mag het met tk_testopruimen: " + JSON.stringify(p));
    let gooide = null; try { await B.kopieenOpruimen(); } catch (e) { gooide = e; }
    if (!gooide) fout("P: kopieenOpruimen() deed iets op live");
    if (W.weg.length || [...W.kv.keys()].sort().join() !== kvVoor) fout("P: op live iets bij Tijdkompas weggehaald: " + W.weg);
    if (opslag.d.taken.some(t => (t.bestanden || []).some(b => b.kv === false && b.id !== "bmap00000001"))) fout("P: op live een bestand als 'niet meer bij Tijdkompas' gemarkeerd");
    const r = await lees("t1");
    if (r.bron.join() !== "kv") fout("P: op live na de poging niet meer uit de kopie bij Tijdkompas gelezen");
    if (fouten.length === f0) ok("op live nooit (ook niet met tk_testopruimen), knop verborgen; niets weg, bestanden blijven uit de kopie bij Tijdkompas komen");
  } else {
    if (!p.mag) fout("P: op test met tk_testopruimen mag het niet: " + JSON.stringify(p));
    const r0 = await B.kopieenOpruimen();
    if (r0.weg < 2 || W.kv.has("taken/t1/bbeide000001") || B1("t1").kv !== false) fout("P: op test met tk_testopruimen niet opgeruimd: " + JSON.stringify(r0));
    const r = await lees("t1");
    if (!gelijk(r.u, MAP.bbeide000001) || r.bron.join() !== "map") fout("P: na opruimen niet uit je map gelezen: " + r.bron);
    if (B.bestandOpenWijze(B1("t1")).via !== "web") fout("P: na opruimen niet uit je map geopend");
    if (!W.kv.has("taken/t5/bander000001")) fout("P: kopie weggehaald van een bestand in de map van een ander account (niet te controleren)");
    if (fouten.length === f0) ok("op test alleen met tk_testopruimen; daarna komt het bestand uit je map");
  }
  delete mem.tk_testopruimen;
}

await wacht(1600);
console.log(fouten.length ? "✗ MISLUKT:\n- " + fouten.join("\n- ") : "✓ geslaagd");
process.exit(fouten.length ? 1 : 0);
