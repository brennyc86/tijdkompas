// Tijdkompas — spoedtest v220: oude bestanden gaan vanzelf (zonder klik) naar je map, ook als Google een sleutel geeft zonder een
// van de twee Drive-toestemmingen. Melding van Brendan (14 dec 2026, test.tijdkompas.nl, Worker 216):
//   1. de oude bestanden (presentatie, patience.zip) gingen niet vanzelf naar Tijdkompas › Bestanden;
//   2. na 'Nu kopiëren': ⚠️ „patience.zip": Google 403: { "error": { "code": 403, "message": "The granted scopes do not give
//      access to all of the requested spaces." … }
// Nagebootst: Firestore, het doorgeefluik (Workers KV, /versie 202 → 216, /google/vernieuw en /google/ruil met vernieuwsleutels)
// en Google Drive die echt op toestemmingen (scopes) let, met precies de foutmeldingen van Google:
//   files.list met spaces=appDataFolder zonder drive.appdata → 403 "The granted scopes do not give access to all of the requested spaces."
//   files.list met spaces=drive zonder drive.file              → 403 (zelfde melding)
//   een bestand op id zonder de toestemming                    → 404 (Google verbergt het)
//  A  sleutel zonder drive.appdata (wel drive.file): de map-wijzer in de app-opslag faalt (403) → terugvallen op zoeken; bestanden gaan door
//  B  de Worker gaat van 202 naar 216 terwijl de app openstaat → zonder klik alsnog gekopieerd; één kapot bestand houdt de rest niet tegen
//  C  blijvende koppeling van vóór de map: de vernieuwde sleutel heeft drive.appdata maar geen drive.file (de melding van Brendan)
//     → geen onleesbare "Google 403", geen nieuwe map, één melding + knop; niet elke paar minuten opnieuw met dezelfde sleutel
//  D  'Toestemming geven' (nieuwe vernieuwsleutel mét de map) → zonder verdere klik alsnog gekopieerd; na een uur nog steeds goed
// TK_ROOT=<map met oudere code> draait dezelfde test op die code (op v219 faalt C en B).
import path from "path";
import { fileURLToPath } from "url";

const ROOT = process.env.TK_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
// klok die we vooruit kunnen zetten (Worker opnieuw vragen, sleutel verloopt)
const echtNu = Date.now.bind(Date), klok = { extra: 0 };
Date.now = () => echtNu() + klok.extra;

const SC = { file: "https://www.googleapis.com/auth/drive.file", app: "https://www.googleapis.com/auth/drive.appdata",
  cal: "https://www.googleapis.com/auth/calendar.events", taken: "https://www.googleapis.com/auth/tasks" };
const TOKENS = { "tok-vol": [SC.file, SC.app, SC.cal, SC.taken], "tok-zonder-appdata": [SC.file, SC.cal, SC.taken], "tok-zonder-map": [SC.app, SC.cal, SC.taken] };
const VERNIEUW = { "blob-oud": "tok-zonder-map", "blob-nieuw": "tok-vol" };   // vernieuwsleutel → sleutel die Google geeft
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "schijf", "taken"],
  blijvend: "blob-oud", token: "tok-zonder-appdata", verloopt: Date.now() + 24 * 3600e3 };
const mem = { tk_verbindingen: JSON.stringify([G]), tk_schilacc: JSON.stringify([G.id]) };
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible", scripts: [] });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
// Google Identity Services: alleen het codevenster (blijvend verbinden), zonder echt venster
const gevraagd = [];
zet("google", { accounts: { oauth2: {
  initCodeClient: (cfg) => ({ requestCode: () => { gevraagd.push(cfg.scope); setTimeout(() => cfg.callback({ code: "code-nieuw-1234567890" }), 5); } }),
  initTokenClient: () => ({ requestAccessToken() { fout("onverwacht: gewoon tokenvenster in plaats van blijvend verbinden"); } }),
  hasGrantedAllScopes: () => true, revoke() {} } } });

// ---------- nagebootste Google Drive die op toestemmingen let ----------
const MAPTYPE = "application/vnd.google-apps.folder";
const drive = new Map(), sessies = new Map(), log = [], geweigerd = [];
let nr = 0;
const maak = (meta, inhoud = null) => { const id = (meta.mimeType === MAPTYPE ? "m" : "f") + ++nr; drive.set(id, { id, trashed: false, createdTime: new Date(Date.now() + nr).toISOString(), parents: [], appProperties: {}, ...meta, inhoud }); return id; };
const metaVan = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, trashed: f.trashed, parents: f.parents, createdTime: f.createdTime, size: f.inhoud ? String(f.inhoud.length) : undefined, webViewLink: `https://drive.google.com/file/d/${f.id}/view`, appProperties: f.appProperties });
const antw = (x, status = 200, kop = {}) => new Response(x instanceof Uint8Array ? x : typeof x === "string" ? x : JSON.stringify(x), { status, headers: kop });
const alsBytes = async (body) => body instanceof Uint8Array ? body : typeof body === "string" ? new TextEncoder().encode(body) : new Uint8Array(await new Response(body).arrayBuffer());
// precies zoals Google het geeft (met inspringen)
const gFout = (code, message, reason) => JSON.stringify({ error: { code, message, errors: [{ message, domain: "global", reason }] } }, null, 2);
const SPACES = "The granted scopes do not give access to all of the requested spaces.";
const weiger = (wat, status, tekst) => { geweigerd.push(wat); return antw(tekst, status, { "Content-Type": "application/json; charset=UTF-8" }); };

const PROXY = "https://tijdkompas-agenda.brennycc86.workers.dev";
const W = { kan: ["ai-naar-bus"], kv: new Map(), versieVragen: 0 };
const kvBestand = (taak, id, naam, bytes, type = "application/octet-stream") => { if (bytes) W.kv.set(`taken/${taak}/${id}`, bytes); return { id, naam, grootte: bytes?.length || 1234, type, van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" }; };

zet("fetch", async (url, o = {}) => {
  const u = new URL(String(url)), m = (o.method || "GET").toUpperCase();
  if (u.origin === PROXY) {
    if (u.pathname === "/versie") { W.versieVragen++; return antw({ versie: W.kan.includes("bestand-cors") ? 216 : 202, kan: W.kan }); }
    if (u.pathname === "/google/status") return antw({ klaar: true });
    if (u.pathname === "/google/vernieuw") { const b = JSON.parse(o.body); const t = VERNIEUW[b.blob]; return t ? antw({ access_token: t, expires_in: 3600 }) : antw({ fout: "onleesbaar" }, 410); }
    if (u.pathname === "/google/ruil") return antw({ access_token: "tok-vol", expires_in: 3600, email: "ik@example.com", blob: "blob-nieuw" });
    if (u.pathname === "/bestand/link") { const b = JSON.parse(o.body); return antw({ url: `${PROXY}/bestand/${b.taak}/${b.id}?tot=${Date.now() + 1e6}&s=x` }); }
    const g = u.pathname.match(/^\/bestand\/([^/]+)\/([^/]+)$/);
    if (g && m === "GET") {
      if (!W.kan.includes("bestand-cors")) throw new TypeError("Failed to fetch");   // Worker 202: geen CORS → de browser houdt het tegen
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
  if (u.host !== "www.googleapis.com") { fout("onverwachte dienst: " + u.host); return antw({}, 500); }
  const tok = String(o.headers?.Authorization || "").replace(/^Bearer /, ""), sc = TOKENS[tok];
  if (!sc) return antw(gFout(401, "Request had invalid authentication credentials.", "authError"), 401);
  log.push(`${m} ${u.pathname}${u.search} [${tok}]`);
  if (m === "DELETE") { fout("DEFINITIEF GEWIST: " + u.pathname); return antw({}, 204); }
  const mag = (s) => sc.includes(s);
  const deel = u.pathname.split("/");
  if (u.pathname.startsWith("/upload/drive/v3/files")) {
    const id = deel[5];
    if (id) { const f = drive.get(id); if (!f || !mag(f.parents.includes("appDataFolder") ? SC.app : SC.file)) return weiger("upload op id", 404, gFout(404, `File not found: ${id}.`, "notFound")); }
    if (u.searchParams.get("uploadType") === "resumable") {
      const meta = JSON.parse(o.body || "{}");
      if (!id && !mag((meta.parents || []).includes("appDataFolder") ? SC.app : SC.file)) return weiger("nieuw bestand", 403, gFout(403, "Request had insufficient authentication scopes.", "insufficientPermissions"));
      const plek = "/sessie/" + ++nr;
      sessies.set(plek, { id, meta: id ? {} : meta, type: o.headers["X-Upload-Content-Type"], delen: [] });
      return antw("", 200, { Location: "https://upload.nep" + plek });
    }
    if (m === "PATCH") { drive.get(id).inhoud = await alsBytes(o.body); return antw({ id }); }
    const delen = String(o.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const md = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    const app = (md.parents || []).includes("appDataFolder");
    if (!mag(app ? SC.app : SC.file)) return weiger("nieuw bestand", 403, app ? gFout(403, "The granted scopes do not allow use of the Application Data folder.", "insufficientScopes") : gFout(403, "Request had insufficient authentication scopes.", "insufficientPermissions"));
    return antw({ id: maak({ name: md.name, parents: md.parents, mimeType: "application/json" }, new TextEncoder().encode(inhoud)) });
  }
  if (!u.pathname.startsWith("/drive/v3/files")) return antw({}, 404);
  const id = deel[4];
  if (!id && m === "GET") {
    const ruimtes = (u.searchParams.get("spaces") || "drive").split(",");
    if (!ruimtes.every(r => mag(r === "appDataFolder" ? SC.app : SC.file))) return weiger(`zoeken in ${ruimtes}`, 403, gFout(403, SPACES, "insufficientScopes"));
    const qs = u.searchParams.get("q") || "", app = ruimtes.includes("appDataFolder");
    const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes(`mimeType='${MAPTYPE}'`);
    const ap = /appProperties has \{ key='([^']+)' and value='([^']+)' \}/.exec(qs);
    const r = [...drive.values()].filter(f => (!/trashed=false/.test(qs) || !f.trashed) && (app ? f.parents.includes("appDataFolder") : !f.parents.includes("appDataFolder"))
      && (!naam || f.name === naam) && (!ouder || f.parents.includes(ouder)) && (!map || f.mimeType === MAPTYPE) && (!ap || f.appProperties?.[ap[1]] === ap[2]));
    r.sort((a, b) => a.createdTime.localeCompare(b.createdTime));
    return antw({ files: r.map(metaVan) });
  }
  if (!id && m === "POST") {
    const b = JSON.parse(o.body);
    if (!mag((b.parents || []).includes("appDataFolder") ? SC.app : SC.file)) return weiger("nieuwe map", 403, gFout(403, "Request had insufficient authentication scopes.", "insufficientPermissions"));
    return antw({ id: maak({ name: b.name, parents: b.parents, mimeType: b.mimeType, appProperties: b.appProperties || {} }) });
  }
  const f = drive.get(id);
  if (!f || !mag(f.parents.includes("appDataFolder") ? SC.app : SC.file)) return weiger("op id", 404, gFout(404, `File not found: ${id}.`, "notFound"));
  if (m === "GET") return u.searchParams.get("alt") !== "media" ? antw(metaVan(f)) : antw(f.inhoud instanceof Uint8Array ? f.inhoud : "");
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

// ---------- nagebootst Firestore ----------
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
const U = "uidA";
const bytes = (n, z) => new Uint8Array(n).map((_, i) => (i * z + 5) % 251);
const PRES = bytes(6000, 7), ZIP = bytes(9000, 13);
const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
store.set("gebruikers/" + U, { instellingen: {} });
store.set("lijsten/L1", { naam: "Privé", eigenaar: U, leden: [U], ledenInfo: {} });
// eerst een bestand dat bij Tijdkompas niet meer te halen is: dat mag de rest niet tegenhouden
store.set("lijsten/L1/items/t0", { titel: "Kapot", type: "taak", status: "open", bestanden: [kvBestand("t0", "bkapot000001", "kapot.pdf", null, "application/pdf")] });
store.set("lijsten/L1/items/t1", { titel: "Presentatie", type: "taak", status: "open", bestanden: [kvBestand("t1", "bpres0000001", "presentatie.pptx", PRES, PPTX)] });

const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const K = await import(ROOT + "/js/koppeling.js");
const S = await import(ROOT + "/js/schil.js");
const B = await import(ROOT + "/js/bestanden.js");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "ik@example.com", displayName: "Ik", emailVerified: true, providerData: [] });
await wacht(300);
K.blijvendHaak.idToken = async () => "nep-token";
opslag.luister(({ stil } = {}) => { if (!stil) C.planSchrijven(); });
const T = (id) => opslag.d.taken.find(x => x.id === id);
const sha = async (u8) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", u8))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
const inMap = (bid) => [...drive.values()].find(f => !f.trashed && f.appProperties?.bestand === bid && f.parents.some(p => drive.get(p)?.name === "Bestanden"));
const mappen = () => [...drive.values()].filter(f => f.mimeType === MAPTYPE && f.name === "Tijdkompas" && !f.trashed);
const tot = async (f, ms = 4000) => { const eind = echtNu() + ms; while (echtNu() < eind) { if (await f()) return true; await wacht(25); } return false; };
const tekstVan = () => JSON.stringify({ fout: B.bestandStand.fout, mislukt: B.bestandStand.mislukt, schil: S.schil.fout });

// zoals app.js: vanzelf, zonder klik (de oude code had alleen een timer na een wijziging en eenmaal na 20 s; hier 1000× sneller)
let lus;
if (typeof B.bestandenAuto === "function") { lus = B.bestandenAuto({ na: 60, kijk: 20 }); opslag.luister(() => lus.wijziging()); }
else {
  console.log("  (oude code: geen bestandenAuto; zoals app.js tot v219)");
  let bt = null; const straks = (ms) => { if (!bt) bt = setTimeout(() => { bt = null; B.bestandenBijwerken().catch(() => {}); }, ms); };
  opslag.luister(() => straks(60)); setTimeout(() => straks(5), 15);
}

// ---------- A + B ----------
console.log("A  sleutel zonder drive.appdata; B  Worker 202 → 216 terwijl de app openstaat");
{
  if (!await tot(() => B.bestandStand.laatst > 0 && !B.bestandStand.bezig, 3000)) fout("B: na het laden geen eerste ronde zonder klik");
  if (T("t1").bestanden[0].map) fout("B: met Worker 202 al gekopieerd?");
  if (!B.bestandStand.wachtWorker) fout("B: met Worker 202 geen 'wacht op de Worker'");
  // Brendan rolt Worker 216 uit; de app staat open en niemand klikt
  W.kan.push("bestand-cors");
  klok.extra += 6 * 60e3;
  const gelukt = await tot(() => !!T("t1").bestanden[0].map, 3000);
  if (!gelukt && process.env.TK_KLIK) {   // alleen ter diagnose op oude code: werkt het wél met een klik op 'Nu kopiëren'?
    C.workerKanVergeet(); await B.bestandenBijwerken();
    console.log(`  (TK_KLIK) na 'Nu kopiëren': ${T("t1").bestanden[0].map ? "presentatie in je map" : "niet in je map"}; melding: ${String(B.bestandStand.fout).slice(0, 120)}`);
  }
  if (!gelukt) fout(`B: 6 minuten na de nieuwe Worker zonder klik nog niet in je map (wachtWorker=${B.bestandStand.wachtWorker}, ${tekstVan()})`);
  else {
    const b = T("t1").bestanden[0], f = inMap(b.id);
    if (!f || await sha(f.inhoud) !== await sha(PRES) || b.h !== await sha(PRES)) fout("B: presentatie niet goed in je map");
    if (!W.kv.has("taken/t1/bpres0000001")) fout("B: kopie bij Tijdkompas weggehaald zonder akkoord");
    ok("Worker 202 → 216: zonder klik gekopieerd (teruggelezen en vergeleken), kopie bij Tijdkompas blijft");
  }
  await tot(() => !B.bestandStand.bezig, 2000);
  if (!(B.bestandStand.mislukt || []).some(m => m.naam === "kapot.pdf")) fout("B: kapot.pdf staat niet in de lijst met wat mislukte: " + tekstVan());
  else ok("kapot.pdf (eerst in de rij) mislukt, de presentatie ging gewoon door; aan het eind staat wat mislukte");
  // A: de map-wijzer in de app-opslag faalde echt met de 403 van Google, en dat hield niets tegen
  const fA = fouten.length;
  if (!geweigerd.some(g => /appDataFolder/.test(g))) fout("A: opzet: de app-opslag is niet geprobeerd (geen 403 op appDataFolder)");
  if (/Google 403/.test(tekstVan())) fout("A: 'Google 403' in een melding: " + tekstVan());
  if (mappen().length !== 1) fout(`A: ${mappen().length} mappen Tijdkompas`);
  if (fouten.length === fA) ok("sleutel zonder drive.appdata: app-opslag geeft 403 → zoeken in de map; bestanden gaan door, één map");
}

// ---------- C: blijvende koppeling van vóór de map ----------
console.log("C  vernieuwde sleutel zonder drive.file (blijvende koppeling van vóór de map)");
{
  // het uur van de sleutel is om: de app haalt via de Worker een nieuwe met de oude vernieuwsleutel
  const l = JSON.parse(mem.tk_verbindingen); l[0].token = "tok-oud-verlopen"; l[0].verloopt = Date.now() - 1000; mem.tk_verbindingen = JSON.stringify(l); delete mem.tk_sleutels;
  S.vergeetMapGeheugen?.();
  store.set("lijsten/L1/items/t2", { titel: "Spelletje", type: "taak", status: "open", bestanden: [kvBestand("t2", "bpatience0001", "patience.zip", ZIP, "application/zip")] });
  lever();
  const n0 = geweigerd.length, fC = fouten.length;
  await tot(() => B.bestandStand.laatst && !B.bestandStand.bezig && geweigerd.length > n0, 3000);
  await tot(() => !B.bestandStand.bezig, 2000);
  // en dan klikt Brendan op 'Nu kopiëren' (zoals app.js: Worker opnieuw vragen, dan bijwerken)
  C.workerKanVergeet(); await B.bestandenBijwerken({ handmatig: true });
  console.log("  melding na 'Nu kopiëren': " + String(B.bestandStand.fout).replace(/\s+/g, " ").slice(0, 160));
  if (!JSON.parse(mem.tk_verbindingen)[0].token?.includes("zonder-map")) fout("C: opzet: geen vernieuwde sleutel via de Worker");
  if (!geweigerd.slice(n0).some(g => /zoeken in drive/.test(g))) fout("C: opzet: Google weigerde niets (de 403 is niet nagebootst)");
  if (/Google 403|\{ *"error"/.test(tekstVan())) fout("C: onleesbare 'Google 403: {…}' als melding (de fout van Brendan): " + tekstVan().slice(0, 300));
  if (B.bestandStand.toestemming?.doel !== "map" || S.schil.toestemming?.[G.id] !== "map") fout("C: geen stand 'toestemming nodig voor de map' (knop Toestemming geven): " + JSON.stringify(B.bestandStand.toestemming));
  if (!/Toestemming geven/.test(B.bestandStand.fout || "")) fout("C: melding zegt niet wat te doen: " + B.bestandStand.fout);
  if (T("t2").bestanden[0].map) fout("C: patience.zip als 'in je map' gemarkeerd terwijl Google weigerde");
  if (mappen().length !== 1) fout(`C: ${mappen().length} mappen Tijdkompas (een nieuwe gemaakt met de verkeerde sleutel?)`);
  if (!W.kv.has("taken/t2/bpatience0001")) fout("C: kopie bij Tijdkompas weg");
  await S.kopieerAlles({ altijd: true });
  if (S.schil.toestemming?.[G.id] !== "map" || /Google 403/.test(S.schil.fout[G.id] || "")) fout("C: kopie van je gegevens: geen duidelijke melding: " + S.schil.fout[G.id]);
  // niet elke paar minuten opnieuw met dezelfde sleutel die het toch niet mag
  const n1 = log.length;
  klok.extra += 10 * 60e3; await wacht(400);
  if (log.length - n1 > 2) fout(`C: met dezelfde sleutel ${log.length - n1} keer opnieuw bij Google`);
  if (fouten.length === fC) ok("geen 'Google 403: {…}', één duidelijke melding + knop, niets gemarkeerd, geen nieuwe map, niet blijven proberen met dezelfde sleutel");
}

// ---------- D: Toestemming geven ----------
console.log("D  één keer 'Toestemming geven' → vanzelf alsnog");
{
  const v = S.schilVerbindingen()[0];
  if (typeof K.toestemmingOpnieuw !== "function") fout("D: geen toestemmingOpnieuw (knop Toestemming geven)");
  else {
    await K.toestemmingOpnieuw(v, "map");
    if (!gevraagd.some(s => s.includes(SC.file) && s.includes(SC.app))) fout("D: het venster vroeg niet om de map én de app-opslag: " + gevraagd.join(" | "));
    const nv = K.verbindingen()[0];
    if (nv.blijvend !== "blob-nieuw" || nv.token !== "tok-vol") fout("D: geen nieuwe vernieuwsleutel/sleutel bewaard");
    // geen klik meer: de app merkt de nieuwe sleutel vanzelf op
    const gelukt = await tot(() => !!T("t2").bestanden[0].map, 4000);
    if (!gelukt) fout("D: na Toestemming geven niet vanzelf gekopieerd: " + tekstVan());
    else {
      const f = inMap("bpatience0001");
      if (!f || await sha(f.inhoud) !== await sha(ZIP)) fout("D: patience.zip niet goed in je map");
      await tot(() => !B.bestandStand.bezig, 2000);
      if (B.bestandStand.toestemming || S.schil.toestemming?.[G.id]) fout("D: melding 'toestemming' blijft staan: " + JSON.stringify([B.bestandStand.toestemming, S.schil.toestemming]));
      ok("nieuwe vernieuwsleutel mét de map; patience.zip zonder verdere klik in je map, melding weg");
    }
    // een uur later: de nieuwe vernieuwsleutel geeft een sleutel mét de map
    klok.extra += 2 * 3600e3;
    await S.kopieerAlles({ altijd: true });
    if (S.schil.fout[G.id] || JSON.parse(mem.tk_verbindingen)[0].token !== "tok-vol") fout("D: na een uur weer mis: " + S.schil.fout[G.id]);
    else ok("een uur later (vernieuwde sleutel) werkt de map nog steeds");
  }
  if (mappen().length !== 1) fout(`D: ${mappen().length} mappen Tijdkompas`);
}

lus?.stop?.();
console.log(fouten.length ? "✗ bestanden-toestemming MISLUKT:\n- " + fouten.join("\n- ") : "✓ bestanden-toestemming geslaagd");
process.exit(fouten.length ? 1 : 0);
