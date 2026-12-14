// Tijdkompas — test v216: bestanden bij taken in je eigen map (Google Drive: map Tijdkompas › Bestanden), niet meer bij Tijdkompas.
// Nagebootst: Firestore, Google Drive (hervatbaar uploaden in delen, appProperties, prullenbak; DELETE = fout) en het doorgeefluik
// (Workers KV, met en zonder 'bestand-cors'). Geen echte diensten. Draait in Actions.
//  A  nieuw bestand in een eigen lijst → alleen in je map (teruggelezen, vingerafdruk), geen kopie bij Tijdkompas
//  B  gedeelde lijst / taak voor een AI-agent → kopie bij Tijdkompas én in je map, zelfde id
//  C  zonder eigen map, of in een beheerde omgeving → zoals tot v215 alleen bij Tijdkompas
//  D  oude bestanden: zonder nieuwe Worker niets (wacht), met → gekopieerd + gecontroleerd; kopie bij Tijdkompas blijft
//  E  kopie in je map niet gelijk → niets bijgewerkt, wel een melding
//  F  opruimen bij Tijdkompas: niet op test, alleen na controle, niet bij gedeelde lijst of AI-taak, niet als de map afwijkt
//  G  AI-link: alleen bestanden die de agent kan downloaden; bestand alleen in je map bij een AI-taak → kopie bij Tijdkompas erbij
//  H  openen/downloaden uit je map, weghalen = prullenbak, weggegooide taak → bestand naar de prullenbak
//  I  map Tijdkompas in de prullenbak → nieuwe map + aanbod; terugzetten → samengevoegd, bestanden terug
//  J  wat er in Firestore staat: alleen gegevens (naam, plek, vingerafdruk), nooit de inhoud
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken"], token: "nep", verloopt: Date.now() + 24 * 3600e3 };
const mem = { tk_verbindingen: JSON.stringify([G]), tk_schilacc: JSON.stringify([G.id]) };
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};

// ---------- nagebootste Google Drive ----------
const MAPTYPE = "application/vnd.google-apps.folder";
const drive = new Map(), sessies = new Map(), log = [];
const stoor = { anders: false };   // anders: teruglezen geeft andere inhoud
let nr = 0;
const maak = (meta, inhoud = null) => { const id = (meta.mimeType === MAPTYPE ? "m" : "f") + ++nr; drive.set(id, { id, trashed: false, createdTime: new Date(Date.now() + nr).toISOString(), parents: [], appProperties: {}, ...meta, inhoud }); return id; };
const metaVan = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, trashed: f.trashed, parents: f.parents, createdTime: f.createdTime, size: f.inhoud ? String(f.inhoud.length) : undefined, webViewLink: `https://drive.google.com/file/d/${f.id}/view`, appProperties: f.appProperties });
const antw = (x, status = 200, kop = {}) => new Response(x instanceof Uint8Array ? x : typeof x === "string" ? x : JSON.stringify(x), { status, headers: kop });
// v223: ook een nep-bestand ({ arrayBuffer }) zoals foto() hieronder: de kopie bij Tijdkompas krijgt dan de echte inhoud
const alsBytes = async (body) => body instanceof Uint8Array ? body : typeof body === "string" ? new TextEncoder().encode(body) : typeof body?.arrayBuffer === "function" ? new Uint8Array(await body.arrayBuffer()) : new Uint8Array(await new Response(body).arrayBuffer());

// ---------- nagebootst doorgeefluik (Workers KV) ----------
const PROXY = "https://tijdkompas-agenda.brennycc86.workers.dev";
const W = { kan: ["ai-naar-bus"], kv: new Map(), weg: [] };
let bnr = 0;

zet("fetch", async (url, o = {}) => {
  const u = new URL(String(url)), m = (o.method || "GET").toUpperCase();
  if (u.origin === PROXY) {
    if (u.pathname === "/versie") return antw({ versie: W.kan.includes("bestand-cors") ? 216 : 202, kan: W.kan });
    if (u.pathname === "/bestand" && m === "POST") {
      if (o.headers?.Authorization !== "Bearer nep-token") return antw({ fout: "geen inlog" }, 401);
      const id = "bkv" + String(++bnr).padStart(6, "0"), naam = u.searchParams.get("naam"), taak = u.searchParams.get("taak");
      const bytes = await alsBytes(o.body);
      W.kv.set(`taken/${taak}/${id}`, bytes);
      return antw({ bestand: { id, naam, grootte: bytes.length, type: "image/jpeg", tijd: new Date().toISOString() } });
    }
    if (u.pathname === "/bestand/link") { const b = JSON.parse(o.body); return antw({ url: `${PROXY}/bestand/${b.taak}/${b.id}?tot=${Date.now() + 1e6}&s=x` }); }
    if (u.pathname === "/bestand/weg") { const b = JSON.parse(o.body); W.weg.push(b.id); W.kv.delete(`taken/${b.taak}/${b.id}`); return antw({ ok: true }); }
    const g = u.pathname.match(/^\/bestand\/([^/]+)\/([^/]+)$/);
    if (g && m === "GET") {
      if (!W.kan.includes("bestand-cors")) throw new TypeError("Failed to fetch");   // oude Worker: geen CORS → de browser houdt het tegen
      const x = W.kv.get(`taken/${g[1]}/${g[2]}`); return x ? antw(x) : antw("weg", 404);
    }
    return antw({ fout: "onbekend" }, 404);
  }
  if (u.host === "upload.nep") {   // een deel van een hervatbare upload
    const s = sessies.get(u.pathname); if (!s) return antw({}, 404);
    const [, a, b, tot] = /bytes (\d+)-(\d+)\/(\d+)/.exec(o.headers["Content-Range"]).map(Number);
    s.delen.push([a, await alsBytes(o.body)]);
    if (b + 1 < tot) return antw("", 308);
    const alles = new Uint8Array(tot); for (const [p, d] of s.delen) alles.set(d, p);
    if (s.id) { drive.get(s.id).inhoud = alles; Object.assign(drive.get(s.id), s.meta); return antw({ id: s.id }); }
    return antw({ id: maak({ ...s.meta, mimeType: s.type }, alles) });
  }
  if (u.host !== "www.googleapis.com") { fout("onverwachte dienst: " + u.host); return antw({}, 500); }
  if (o.headers?.Authorization !== "Bearer nep") return antw({ error: "geen toegang" }, 401);
  log.push(`${m} ${u.pathname}${u.search}`);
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
  if (!u.pathname.startsWith("/drive/v3/files")) return antw({}, 404);
  const id = deel[4];
  if (!id && m === "GET") {
    const qs = u.searchParams.get("q") || "", app = u.searchParams.get("spaces") === "appDataFolder";
    const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes(`mimeType='${MAPTYPE}'`);
    const ap = /appProperties has \{ key='([^']+)' and value='([^']+)' \}/.exec(qs);
    const r = [...drive.values()].filter(f => (!/trashed=false/.test(qs) || !f.trashed) && (app ? f.parents.includes("appDataFolder") : !f.parents.includes("appDataFolder"))
      && (!naam || f.name === naam) && (!ouder || f.parents.includes(ouder)) && (!map || f.mimeType === MAPTYPE) && (!ap || f.appProperties?.[ap[1]] === ap[2]));
    r.sort((a, b) => a.createdTime.localeCompare(b.createdTime));
    return antw({ files: r.map(metaVan) });
  }
  if (!id && m === "POST") { const b = JSON.parse(o.body); return antw({ id: maak({ name: b.name, parents: b.parents, mimeType: b.mimeType, appProperties: b.appProperties || {} }) }); }
  const f = drive.get(id); if (!f) return antw({ error: "niet gevonden" }, 404);
  if (m === "GET") {
    if (u.searchParams.get("alt") !== "media") return antw(metaVan(f));
    if (stoor.anders && f.inhoud instanceof Uint8Array && f.parents.some(p => drive.get(p)?.name === "Bestanden")) return antw(new Uint8Array([...f.inhoud].reverse()));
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
const kvBestand = (id, naam, bytes) => { W.kv.set(`taken/t1/${id}`, bytes); return { id, naam, grootte: bytes.length, type: "image/jpeg", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" }; };
const OUD = new Uint8Array(5000).map((_, i) => (i * 7) % 251);
store.set("gebruikers/" + U, { instellingen: {}, aiToegang: [{ id: "k".repeat(40), aid: "a1", naam: "Claude", toegang: [] }] });
store.set("lijsten/L1", { naam: "Privé", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L2", { naam: "Samen", eigenaar: U, leden: [U, "uidX"], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Boot", type: "taak", status: "open", bestanden: [kvBestand("boud00000001", "oud.jpg", OUD)] });
store.set("lijsten/L1/items/t2", { titel: "Voor Claude", type: "taak", status: "open", ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } });
store.set("lijsten/L2/items/t3", { titel: "Samen doen", type: "taak", status: "open" });
store.set("lijsten/L1/items/t4", { titel: "Weg ermee", type: "taak", status: "open" });

const { opslag, bewaar } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const S = await import(ROOT + "/js/schil.js");
const B = await import(ROOT + "/js/bestanden.js");
const { CONFIG } = await import(ROOT + "/js/config.js");
const { beleid } = await import(ROOT + "/js/omgeving.js");
if (CONFIG.icsProxy !== PROXY) fout("opzet: doorgeefluik-adres is anders: " + CONFIG.icsProxy);
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "ik@example.com", displayName: "Ik", emailVerified: true, providerData: [] });
await wacht(300);
opslag.luister(({ stil } = {}) => { if (!stil) C.planSchrijven(); });   // zoals app.js: bewaren = straks naar de cloud
const T = (id) => opslag.d.taken.find(x => x.id === id);
const sha = async (u8) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", u8))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
const foto = (naam, n = 300000, zaad = 3) => { const b = new Uint8Array(n).map((_, i) => (i * zaad + 11) % 256); return { name: naam, size: n, type: "image/jpeg", arrayBuffer: async () => b.buffer.slice(0), bytes: b }; };
const inBestanden = () => [...drive.values()].filter(f => !f.trashed && f.parents.some(p => drive.get(p)?.name === "Bestanden" && drive.get(p)?.mimeType === MAPTYPE));
const cloudDoc = (p) => store.get(p);
const naCloud = async () => { await wacht(1600); };

// ---------- A: nieuw bestand in een eigen lijst ----------
console.log("A  nieuw bestand bij een taak in je eigen lijst");
{
  if (B.kopieBijTijdkompasNodig(T("t1"))) fout("A: eigen lijst zonder agent vraagt toch een kopie bij Tijdkompas");
  const f = foto("IMG_1.jpg", 5 * 1024 * 1024);   // groter dan 4 MB: in delen
  const r = await B.bestandenToevoegen(T("t1"), [f]);
  const b = r.gelukt[0];
  if (r.mislukt.length || !b) fout("A: upload mislukt: " + JSON.stringify(r.mislukt));
  else {
    if (b.map !== G.id || !b.fid || b.kv !== false || b.h !== await sha(f.bytes)) fout("A: gegevens van de plek kloppen niet: " + JSON.stringify(b));
    if (![...W.kv.keys()].every(k => k.includes("boud"))) fout("A: toch een kopie bij Tijdkompas gezet");
    const d = drive.get(b.fid);
    if (!d || d.appProperties?.bestand !== b.id || d.name !== "IMG_1.jpg" || await sha(d.inhoud) !== b.h) fout("A: bestand in je map klopt niet");
    if (drive.get(d.parents[0])?.name !== "Bestanden" || drive.get(drive.get(d.parents[0]).parents[0])?.name !== "Tijdkompas") fout("A: niet in Tijdkompas › Bestanden");
    if (!T("t1").bestanden.some(x => x.id === b.id)) fout("A: niet bij de taak");
    await naCloud();
    const c = (cloudDoc("lijsten/L1/items/t1").bestanden || []).find(x => x.id === b.id);
    if (!c || c.map !== G.id || c.kv !== false || c.fid !== b.fid) fout("A: niet (goed) in Firestore: " + JSON.stringify(c));
    if (JSON.stringify(cloudDoc("lijsten/L1/items/t1")).length > 3000) fout("A: inhoud van het bestand in Firestore?");
    ok("alleen in je map (in delen, teruggelezen, vingerafdruk), niet bij Tijdkompas; in Firestore alleen de gegevens");
  }
}

// ---------- B: gedeelde lijst en AI-taak ----------
console.log("B  gedeelde lijst en taak voor een AI-agent");
for (const [tid, reden] of [["t3", "gedeelde lijst"], ["t2", "AI-agent"]]) {
  if (B.kopieBijTijdkompasNodig(T(tid)) !== reden) fout(`B: ${tid} geeft '${B.kopieBijTijdkompasNodig(T(tid))}' i.p.v. '${reden}'`);
  const n0 = W.kv.size, r = await B.bestandenToevoegen(T(tid), [foto(`schets-${tid}.jpg`, 2000, 5)]), b = r.gelukt[0];
  if (!b || b.kv !== true || !b.map || !W.kv.has(`taken/${tid}/${b.id}`) || W.kv.size !== n0 + 1) fout(`B: ${reden}: niet bij Tijdkompas én in je map: ` + JSON.stringify(b || r.mislukt));
  else if (drive.get(b.fid)?.appProperties?.bestand !== b.id) fout(`B: ${reden}: in je map met een ander id`);
}
ok("kopie bij Tijdkompas (zodat de ander / de agent erbij kan) én in je map, met hetzelfde id");

// ---------- C: zonder eigen map / beheerde omgeving ----------
console.log("C  zonder eigen map, en in een beheerde omgeving");
{
  delete mem.tk_schilacc;
  let r = await B.bestandenToevoegen(T("t4"), [foto("zonder.jpg", 1000)]);
  if (r.gelukt[0]?.map || !W.kv.has(`taken/t4/${r.gelukt[0]?.id}`)) fout("C: zonder eigen map niet zoals vroeger bij Tijdkompas");
  mem.tk_schilacc = JSON.stringify([G.id]);
  beleid.eigenOpslag = false;
  r = await B.bestandenToevoegen(T("t4"), [foto("werk.jpg", 1000)]);
  if (r.gelukt[0]?.map || B.mapVoorBestanden()) fout("C: beheerde omgeving zet een bestand in een privé-Drive");
  delete beleid.eigenOpslag;
  ok("zonder eigen map, en met beleid.eigenOpslag false: alleen bij Tijdkompas, nooit in een privé-Drive");
}
await naCloud();

// ---------- D: oude bestanden naar je map ----------
console.log("D  oude bestanden (alleen bij Tijdkompas) naar je map");
{
  let st = await B.bestandenBijwerken();
  const oud = () => T("t1").bestanden.find(x => x.id === "boud00000001");
  if (oud().map || !st.wachtWorker) fout("D: met de oude Worker (geen bestand-cors) toch gekopieerd, of geen 'wacht op Worker'");
  W.kan.push("bestand-cors");                 // Brendan rolt de nieuwe Worker uit
  st = await B.bestandenBijwerken();
  if (oud().map) fout("D: het antwoord van /versie werd niet onthouden (elke keer opnieuw vragen)");
  C.workerKanVergeet();                       // 'Nu kopiëren' (of na 6 uur, of na herladen) vraagt het opnieuw
  st = await B.bestandenBijwerken();
  const b = oud();
  if (!b.map || b.kv !== true || b.h !== await sha(OUD)) fout("D: oud bestand niet (goed) gekopieerd: " + JSON.stringify(b) + " " + st.fout);
  else if (await sha(drive.get(b.fid).inhoud) !== b.h) fout("D: inhoud in je map anders dan bij Tijdkompas");
  if (!W.kv.has("taken/t1/boud00000001")) fout("D: kopie bij Tijdkompas weggehaald zonder akkoord");
  ok("zonder nieuwe Worker: wacht; daarna gekopieerd, teruggelezen en vergeleken; kopie bij Tijdkompas blijft");
}

// ---------- E: kopie niet gelijk ----------
console.log("E  de kopie in je map is niet gelijk");
{
  store.set("lijsten/L1/items/t5", { titel: "Nog een oude", type: "taak", status: "open", bestanden: [kvBestand("boud00000002", "oud2.jpg", OUD.slice(0, 900))] });
  W.kv.set("taken/t5/boud00000002", OUD.slice(0, 900)); W.kv.delete("taken/t1/boud00000002");
  lever(); await wacht(400);
  stoor.anders = true;
  const st = await B.bestandenBijwerken();
  stoor.anders = false;
  const b = T("t5")?.bestanden?.[0];
  if (!b || b.map) fout("E: afwijkende kopie toch als 'in je map' gemarkeerd: " + JSON.stringify(b));
  if (!/niet gelijk/.test(st.fout)) fout("E: geen melding: " + st.fout);
  await B.bestandenBijwerken();
  if (!T("t5").bestanden[0].map) fout("E: de volgende keer niet alsnog gekopieerd");
  ok("afwijkende kopie → niets gemarkeerd, wel een melding; de volgende keer alsnog");
}
await naCloud();

// ---------- F: opruimen bij Tijdkompas ----------
console.log("F  kopieën bij Tijdkompas opruimen (na akkoord)");
{
  const p = B.opruimenMag();
  if (p.mag || !/testomgeving/.test(p.waarom)) fout("F: op de testomgeving mag opruimen: " + JSON.stringify(p));
  mem.tk_testopruimen = "1";
  // de kopie in je map van t5 is intussen veranderd (bijv. zelf bewerkt): die mag niet weg
  const b5 = T("t5").bestanden[0]; drive.get(b5.fid).inhoud = new Uint8Array([1, 2, 3]);
  const r = await B.kopieenOpruimen();
  if (W.kv.has("taken/t1/boud00000001") || T("t1").bestanden.find(x => x.id === "boud00000001").kv !== false) fout("F: gecontroleerde kopie niet opgeruimd");
  if (!W.kv.has("taken/t5/boud00000002") || T("t5").bestanden[0].kv === false || r.overgeslagen < 1) fout("F: kopie weggehaald terwijl de map afwijkt");
  const b2 = T("t2").bestanden[0], b3 = T("t3").bestanden[0];
  if (!W.kv.has(`taken/t2/${b2.id}`) || b2.kv === false) fout("F: kopie bij een AI-taak weggehaald");
  if (!W.kv.has(`taken/t3/${b3.id}`) || b3.kv === false) fout("F: kopie in een gedeelde lijst weggehaald");
  delete mem.tk_testopruimen;
  ok("niet op test; alleen gecontroleerde kopieën, niet bij AI-taak of gedeelde lijst, niet als je map afwijkt");
}
await naCloud();

// ---------- G: de AI-link ----------
console.log("G  AI-link");
{
  const ag = opslag.d.aiToegang[0]; ag.toegang = ["L1"];
  // t1 krijgt nu een agent: het bestand dat alleen in je map staat (A) moet ook bij Tijdkompas komen
  T("t1").ai = { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] }; bewaar();
  let json = JSON.parse(C.aiDocVoor(ag, "", U).doc.json), kaart = json.taken.find(t => t.id === "t1");
  if ((kaart?.bestanden || []).some(b => !W.kv.has(`taken/t1/${b.id}`))) fout("G: AI-link noemt een bestand dat de agent niet kan downloaden");
  const voor = T("t1").bestanden.filter(b => b.kv === false).length;
  await B.bestandenBijwerken();
  const na = T("t1").bestanden;
  if (na.some(b => b.kv === false) || na.some(b => !W.kv.has(`taken/t1/${b.id}`))) fout("G: geen kopie bij Tijdkompas voor de agent: " + JSON.stringify(na));
  for (const b of na.filter(b => b.map)) if (drive.get(b.fid)?.appProperties?.bestand !== b.id) fout("G: nieuw id niet in je map bijgewerkt");
  json = JSON.parse(C.aiDocVoor(ag, "", U).doc.json); kaart = json.taken.find(t => t.id === "t1");
  if ((kaart?.bestanden || []).length !== na.length || voor < 1) fout("G: AI-link mist bestanden na de kopie");
  if (JSON.stringify(kaart).match(/"(map|fid|web|h|kv)"/)) fout("G: plek in je map staat op de AI-link");
  ok("AI-link alleen met wat de agent kan downloaden; bestand alleen in je map → kopie erbij; geen Drive-gegevens op de link");
}
await naCloud();

// ---------- H: openen, weghalen ----------
console.log("H  openen, downloaden en weghalen");
{
  const x = T("t2"), b = x.bestanden[0];
  // v224: deze test draait als test.tijdkompas.nl, en daar opent Tijdkompas alleen uit je map (ook met een kopie bij Tijdkompas,
  // hier een AI-taak). De volgorde van live (v223: kopie bij Tijdkompas eerst, je Drive als terugval) test bestanden-bron.mjs.
  const w = B.bestandOpenWijze(b, x);
  if (w.via !== "jemap" || w.v?.id !== b.map) fout("H: kopie bij Tijdkompas + je map: niet uit je map: " + JSON.stringify(w));
  const wm = B.bestandOpenWijze({ ...b, kv: false }, x);
  if (wm.via !== "jemap" || wm.v?.id !== b.map) fout("H: alleen in je map: niet uit je map: " + JSON.stringify(wm));
  const p = await B.bestandInJeMap(x, b);
  if (p.fid !== b.fid || !/^https:\/\/drive\.google\.com\//.test(p.web) || p.gekopieerd) fout("H: plek in je map klopt niet: " + JSON.stringify(p));
  const u = await B.bestandBytes(x, b);
  if (await sha(u) !== b.h) fout("H: downloaden (kopie bij Tijdkompas) geeft andere inhoud");
  const um = await B.bestandBytes(x, { ...b, kv: false });
  if (await sha(um) !== b.h) fout("H: downloaden uit je map geeft andere inhoud");
  const zonder = { ...b, map: "google:ander@example.com" };
  if (B.bestandOpenWijze({ ...zonder, kv: false, web: undefined }).via !== "") fout("H: bestand in de map van een ander account zonder uitleg");
  const n0 = log.length;
  await B.bestandOveralWeg(x, b);
  if (!drive.get(b.fid).trashed || W.kv.has(`taken/t2/${b.id}`)) fout("H: weghalen: niet in de prullenbak of kopie bij Tijdkompas blijft");
  if (!log.slice(n0).some(l => l.startsWith("PATCH"))) fout("H: weghalen niet via de prullenbak");
  // een weggegooide taak: het bestand in je map gaat naar de prullenbak (het oude bestand bij Tijdkompas weg, zoals altijd)
  const r = await B.bestandenToevoegen(T("t4"), [foto("taakweg.jpg", 1500, 9)]); const tb = r.gelukt[0];
  await naCloud();
  opslag.d.taken = opslag.d.taken.filter(t => t.id !== "t4"); bewaar(); await naCloud(); await wacht(300);
  if (!tb?.fid || !drive.get(tb.fid).trashed) fout("H: weggegooide taak: bestand niet naar de prullenbak van je map");
  ok("openen in je Drive en downloaden uit je map (op test ook met een kopie bij Tijdkompas), weghalen = prullenbak (nooit definitief)");
}

// ---------- I: map in de prullenbak ----------
console.log("I  je map Tijdkompas in de prullenbak");
{
  const meldingen = []; S.opSchil(() => { if (S.schil.melding) { meldingen.push(S.schil.melding); S.schil.melding = ""; } });
  const v = S.schilVerbindingen()[0];
  const oud = await S.mapVan(v);
  const telOud = inBestanden().length;
  drive.get(oud).trashed = true;
  S.vergeetMapGeheugen();
  const nieuw = await S.mapVan(v);
  if (nieuw === oud || !S.schil.prullenbak[v.id] || !meldingen.some(m => /prullenbak/.test(m))) fout("I: geen nieuwe map of geen aanbod: " + JSON.stringify(S.schil.prullenbak) + meldingen);
  const b = T("t1").bestanden.find(x => x.map);
  if (await sha(await B.bestandBytes(T("t1"), b)) !== b.h) fout("I: bestand in de map in de prullenbak niet meer te lezen");
  await S.mapTerugUitPrullenbak(v);
  S.vergeetMapGeheugen();
  const terug = await S.mapVan(v);
  const levend = [...drive.values()].filter(f => f.mimeType === MAPTYPE && f.name === "Tijdkompas" && !f.trashed);
  if (terug !== oud || levend.length !== 1 || S.schil.prullenbak[v.id]) fout(`I: na terugzetten ${levend.length} mappen (${terug} i.p.v. ${oud})`);
  if (inBestanden().length < telOud) fout("I: bestanden niet terug");
  ok("nieuwe map + aanbod en melding; bestanden blijven leesbaar; terugzetten → weer één map met alles");
}

// ---------- K: v217 lijsten die iemand anders met je deelt ----------
console.log("K  kopie van lijsten die anderen met je delen (v217)");
{
  const GEDEELD_BYTES = new Uint8Array(777).map((_, i) => i % 200);
  store.set("lijsten/LX", { naam: "Boodschappen van Sanne", eigenaar: "uidX", leden: ["uidX", U], ledenInfo: { uidX: { naam: "Sanne", email: "sanne@example.com" }, [U]: { naam: "Ik", email: "ik@example.com" } } });
  store.set("lijsten/LX/items/tx", { titel: "Melk halen", type: "taak", status: "open", bestanden: [{ id: "bgedeeld0001", naam: "bon.jpg", grootte: 777, type: "image/jpeg", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" }] });
  W.kv.set("taken/tx/bgedeeld0001", GEDEELD_BYTES);
  lever(); await wacht(500);
  if (!opslag.d.taken.some(t => t.id === "tx")) fout("K: opzet: gedeelde taak niet geladen");
  const voor = JSON.stringify(store.get("lijsten/LX/items/tx"));
  await B.bestandenBijwerken();
  const f = [...drive.values()].find(x => x.appProperties?.bestand === "bgedeeld0001" && !x.trashed);
  if (!f || await sha(f.inhoud) !== await sha(GEDEELD_BYTES)) fout("K: bestand uit de gedeelde lijst niet (goed) in je map");
  await naCloud();
  if (JSON.stringify(store.get("lijsten/LX/items/tx")) !== voor) fout("K: de taak van de ander is veranderd (plek van jouw map erin?)");
  if (!W.kv.has("taken/tx/bgedeeld0001")) fout("K: bestand van de ander bij Tijdkompas weggehaald");
  const v = S.schilVerbindingen()[0];
  await S.kopieer(v, opslag.d, { altijd: true });
  const g = [...drive.values()].find(x => x.name === "tijdkompas-gedeeld.json" && !x.trashed);
  let j = null; try { j = JSON.parse(new TextDecoder().decode(g.inhoud)); } catch {}
  const l = j?.lijsten?.find(o => o.id === "LX");
  if (!l || l.eigenaar !== "Sanne" || !l.taken.some(t => t.titel === "Melk halen")) fout("K: tijdkompas-gedeeld.json mist de gedeelde lijst: " + JSON.stringify(j)?.slice(0, 300));
  if (j?.lijsten?.some(o => o.id === "L1")) fout("K: je eigen lijst staat in het gedeeld-bestand");
  if (/"(feeds|aiToegang|koppelingen)"/.test(JSON.stringify(j))) fout("K: geheimen in het gedeeld-bestand");
  const ov = [...drive.values()].find(x => x.name === "Tijdkompas-overzicht.txt" && !x.trashed);
  if (!/Boodschappen van Sanne \(gedeeld door Sanne\)[\s\S]*Melk halen/.test(new TextDecoder().decode(ov.inhoud))) fout("K: overzicht toont de gedeelde lijst niet");
  if (!S.schil.stand[v.id]?.gecontroleerd) fout("K: kopie met gedeeld-bestand niet gecontroleerd");
  ok("gedeelde lijst als tijdkompas-gedeeld.json (teruggelezen) en in het overzicht; bestanden ook in je map; de taak van de ander blijft ongemoeid");
}

// ---------- J: Firestore ----------
console.log("J  wat er in Firestore staat");
{
  const alles = JSON.stringify([...store.values()]);
  if (/inhoud|base64/.test(alles) || alles.length > 20000) fout("J: verdacht veel of inhoud in Firestore");
  ok("alleen gegevens (naam, grootte, plek, vingerafdruk)");
}

console.log(fouten.length ? "✗ bestanden-map MISLUKT:\n- " + fouten.join("\n- ") : "✓ bestanden-map geslaagd");
process.exit(fouten.length ? 1 : 0);
