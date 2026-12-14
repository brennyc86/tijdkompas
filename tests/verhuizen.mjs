// Tijdkompas — test v225: je hoofdopslag verhuizen van Google Drive naar OneDrive en terug, zonder dat er iets achterblijft of kwijtraakt.
// Nagebootst: Firestore, de Worker tijdkompas-agenda (bestanden-KV), Google Drive (map Tijdkompas, appProperties, app-opslag) en
// OneDrive (Apps › Tijdkompas, nep-onedrive.mjs, MSAL). Draait zichzelf twee keer: VAN=google (Drive → OneDrive) en VAN=ms (andersom).
//  W1 halverwege mislukt (één bestand gaat niet over) → fout; wijzer, kluis, bestanden en schrijfmappen blijven waar ze waren; op de
//     oude plek is niets veranderd
//  W2 opnieuw → verder waar het bleef (wat al overkwam, gaat niet opnieuw); alles staat op de nieuwe plek en is gecontroleerd: kopie,
//     gedeelde lijsten, LEESMIJ, overzicht, kluis (samengevoegd), tijdkompas-lijsten.json, herstelpunt en ander bestand, de bestanden
//     bij je taken (zelfde inhoud), volledigheidscontrole; dan pas de wijzer; oude plek ongewijzigd + Tijdkompas-verhuisd.txt
//  W3 daarna schrijft Tijdkompas alleen nog op de nieuwe plek (kopie, nieuw bestand); de oude plek blijft zoals hij was
//  W4 terug naar de oude plek: daar samengevoegd (niets kwijt), de tussenplek blijft staan met een briefje
// Draai met:  cd tests && node verhuizen.mjs
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const HIER = fileURLToPath(import.meta.url), ROOT = process.env.TK_ROOT || path.resolve(path.dirname(HIER), "..");
if (!process.env.VAN) {
  let mis = 0;
  for (const van of ["google", "ms"]) {
    console.log(`== ${van === "ms" ? "OneDrive → Google Drive" : "Google Drive → OneDrive"} ==`);
    const r = spawnSync(process.execPath, [HIER], { env: { ...process.env, VAN: van }, encoding: "utf8", timeout: 300e3 });
    process.stdout.write(r.stdout || ""); process.stdout.write(r.stderr || "");
    if (r.status !== 0) mis++;
  }
  console.log(mis ? "✗ verhuizen MISLUKT" : "✓ verhuizen geslaagd (Google Drive → OneDrive en OneDrive → Google Drive, nagebootst)");
  process.exit(mis ? 1 : 0);
}
const { nepOneDrive, nepMsal } = await import("./nep-onedrive.mjs");
const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });

const VG = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "schijf"], token: "tok", verloopt: Date.now() + 24 * 3600e3 };
const VM = { id: "ms:ik@werk.nl", soort: "ms", email: "ik@werk.nl", naam: "Werk", doelen: ["agenda"], homeAccountId: "h1" };
const VAN_MS = process.env.VAN === "ms", VAN = VAN_MS ? VM : VG, NAAR = VAN_MS ? VG : VM;
const naam = (v) => v.soort === "ms" ? "OneDrive" : "Google Drive";
const mem = { tk_verbindingen: JSON.stringify([VG, VM]), tk_schilacc: JSON.stringify([VAN.id]) };
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible", scripts: [] });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
nepMsal(ROOT, { username: VM.email });

// ---------- Google Drive (zoals in volledig.mjs) ----------
const MAPTYPE = "application/vnd.google-apps.folder";
const drive = new Map(), sessies = new Map();
let nr = 0;
const maak = (meta, inhoud = null) => { const id = (meta.mimeType === MAPTYPE ? "m" : "f") + ++nr; drive.set(id, { id, trashed: false, createdTime: new Date(Date.now() + nr).toISOString(), parents: [], appProperties: {}, ...meta, inhoud }); return id; };
const metaVan = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, trashed: f.trashed, parents: f.parents, createdTime: f.createdTime, modifiedTime: f.createdTime, size: f.inhoud ? String(f.inhoud.length) : undefined, webViewLink: `https://drive.google.com/file/d/${f.id}/view`, appProperties: f.appProperties });
const antw = (x, status = 200, kop = {}) => new Response(x instanceof Uint8Array ? x : typeof x === "string" ? x : JSON.stringify(x), { status, headers: kop });
const alsBytes = async (body) => body instanceof Uint8Array ? body : typeof body === "string" ? new TextEncoder().encode(body) : new Uint8Array(await new Response(body).arrayBuffer());
const od = nepOneDrive({ token: "ms-tok" });
// storing: schrijven op de nieuwe plek van een bestand-id mislukt (faal.bestand), en tellen hoe vaak elk bestand geüpload wordt
const faal = { bestand: "" }, uploads = {};
const telUpload = (tekst) => { for (const id of ["bpres0000001", "bgedeeld0001"]) if (tekst.includes(id)) { uploads[id] = (uploads[id] || 0) + 1; return id; } return ""; };

const PROXY = "https://tijdkompas-agenda.brennycc86.workers.dev";
const W = { kan: ["ai-naar-bus", "bestand-cors"], kv: new Map() };
let bnr = 0;
zet("fetch", async (url, o = {}) => {
  const u = new URL(String(url)), m = (o.method || "GET").toUpperCase();
  if (u.host === "graph.microsoft.com" && (m === "PUT" || m === "POST") && /Bestanden\//.test(decodeURIComponent(u.pathname))) {
    const id = telUpload(decodeURIComponent(u.pathname));
    if (id && id === faal.bestand) return antw({ error: { code: "serviceNotAvailable" } }, 503);
  }
  const odAntw = await od.fetchDeel(url, o); if (odAntw) return odAntw;
  if (u.origin === PROXY) {
    if (u.pathname === "/versie") return antw({ versie: 216, kan: W.kan });
    if (u.pathname === "/bestand" && m === "POST") {
      const id = "bkv" + String(++bnr).padStart(6, "0"), naam = u.searchParams.get("naam"), taak = u.searchParams.get("taak");
      const b = await alsBytes(o.body); W.kv.set(`taken/${taak}/${id}`, b);
      return antw({ bestand: { id, naam, grootte: b.length, type: "application/octet-stream", tijd: new Date().toISOString() } });
    }
    if (u.pathname === "/bestand/link") { const b = JSON.parse(o.body); return antw({ url: `${PROXY}/bestand/${b.taak}/${b.id}?tot=${Date.now() + 1e6}&s=x` }); }
    if (u.pathname === "/bestand/weg") return antw({ ok: true });
    const g = u.pathname.match(/^\/bestand\/([^/]+)\/([^/]+)$/);
    if (g && m === "GET") { const x = W.kv.get(`taken/${g[1]}/${g[2]}`); return x ? antw(x) : antw("weg", 404); }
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
  if (o.headers?.Authorization !== "Bearer tok") return antw({ error: "geen toegang" }, 401);
  if (m === "DELETE") { fout("DEFINITIEF GEWIST: " + u.pathname); return antw({}, 204); }
  const deel = u.pathname.split("/");
  if (u.pathname.startsWith("/upload/drive/v3/files")) {
    const id = deel[5];
    if (!id && m === "POST") {   // alleen bestanden bij taken tellen (appProperties.bestand), niet de kopie waar hun id ook in staat
      let md = {}; try { md = u.searchParams.get("uploadType") === "resumable" ? JSON.parse(o.body || "{}") : JSON.parse(String(o.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean)[0].split("\r\n\r\n")[1]); } catch {}
      const b = md.appProperties?.bestand ? telUpload(md.appProperties.bestand) : "";
      if (b && b === faal.bestand) return antw({ error: "tijdelijk" }, 503);
    }
    if (u.searchParams.get("uploadType") === "resumable") {
      const plek = "/sessie/" + ++nr, meta = JSON.parse(o.body || "{}");
      sessies.set(plek, { id, meta: id ? {} : meta, type: o.headers["X-Upload-Content-Type"], delen: [] });
      if (id && meta.trashed === false) drive.get(id).trashed = false;
      return antw("", 200, { Location: "https://upload.nep" + plek });
    }
    if (m === "PATCH") { drive.get(id).inhoud = await alsBytes(o.body); return antw({ id }); }
    const delen = String(o.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const md = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    return antw({ id: maak({ name: md.name, parents: md.parents, mimeType: "application/json", appProperties: md.appProperties || {} }, new TextEncoder().encode(inhoud)) });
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
  if (m === "GET") return u.searchParams.get("alt") !== "media" ? antw(metaVan(f)) : antw(f.inhoud instanceof Uint8Array ? f.inhoud : "");
  if (m === "PATCH") {
    const b = JSON.parse(o.body || "{}");
    if (b.trashed !== undefined) f.trashed = !!b.trashed;
    if (b.name) f.name = b.name;
    if (b.appProperties) f.appProperties = { ...f.appProperties, ...b.appProperties };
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
const diep = (a, b) => { const u = { ...(a || {}) }; for (const [k, v] of Object.entries(b)) { if (v === DEL) delete u[k]; else if (v && typeof v === "object" && !Array.isArray(v) && u[k] && typeof u[k] === "object" && !Array.isArray(u[k])) u[k] = diep(u[k], v); else u[k] = v; } return u; };
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o, opt) => { store.set(r.path, opt?.merge ? diep(store.get(r.path), o) : { ...(opt?.mergeFields ? store.get(r.path) : {}), ...o }); setTimeout(lever, 5); },
  updateDoc: async (r, o) => { store.set(r.path, diep(store.get(r.path), o)); setTimeout(lever, 5); },
  deleteDoc: async (r) => { store.delete(r.path); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
      const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); }
      setTimeout(lever, 5); } }; },
};
const U = "uidA";
const bytes = (n, z) => new Uint8Array(n).map((_, i) => (i * z + 3) % 251);
const PRES = bytes(5200, 7), BON = bytes(800, 11);
W.kv.set("taken/t1/bpres0000001", PRES); W.kv.set("taken/tx/bgedeeld0001", BON);
store.set("gebruikers/" + U, { schema: 1, instellingen: { weekStart: 1 }, profiel: { email: VG.email },
  koppelingen: [VG, VM].map(({ token, verloopt, ...r }) => r) });
store.set("lijsten/L1", { naam: "Privé", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Presentatie maken", type: "taak", status: "open",
  bestanden: [{ id: "bpres0000001", naam: "presentatie.pptx", grootte: PRES.length, type: "application/octet-stream", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" }] });
store.set("lijsten/L1/items/t2", { titel: "Zeilen kopen", type: "taak", status: "open" });
store.set("lijsten/LX", { naam: "Boodschappen van Sanne", eigenaar: "uidX", leden: ["uidX", U], ledenInfo: { uidX: { naam: "Sanne", email: "sanne@example.com" }, [U]: { naam: "Ik", email: VG.email } } });
store.set("lijsten/LX/items/tx", { titel: "Melk halen", type: "taak", status: "open", bestanden: [{ id: "bgedeeld0001", naam: "bon.jpg", grootte: BON.length, type: "image/jpeg", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" }] });

const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const S = await import(ROOT + "/js/schil.js");
const B = await import(ROOT + "/js/bestanden.js");
const K = await import(ROOT + "/js/kluis.js");
const VL = await import(ROOT + "/js/volledig.js");
const SL = await import(ROOT + "/js/schillijst.js");
const P = await import(ROOT + "/js/profiel.js");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: VG.email, displayName: "Ik", emailVerified: true, providerData: [] });
await wacht(400);
opslag.luister(({ stil } = {}) => { if (!stil) C.planSchrijven(); });
P.startProfiel();
const T = (id) => opslag.d.taken.find(x => x.id === id);
const tot = async (f, ms = 6000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await wacht(25); } return false; };
const dec = (x) => x instanceof Uint8Array ? new TextDecoder().decode(x) : String(x ?? "");
const gMap = () => [...drive.values()].find(f => f.mimeType === MAPTYPE && f.name === "Tijdkompas" && !f.trashed && !f.parents.includes("appDataFolder"));
// alles wat in een map staat: { pad: tekst } (OneDrive: paden; Google: map Tijdkompas en zijn submappen)
const inhoudVan = (v) => {
  if (v.soort === "ms") return Object.fromEntries([...od.inhoud].map(([p, x]) => [p, dec(x)]));
  const map = gMap(); if (!map) return {};
  const uit = {};
  const loop = (ouder, pre) => { for (const f of drive.values()) if (!f.trashed && f.parents.includes(ouder)) f.mimeType === MAPTYPE ? loop(f.id, pre + f.name + "/") : uit[pre + f.name] = dec(f.inhoud); };
  loop(map.id, ""); return uit;
};
const lees = (v, n) => inhoudVan(v)[n] ?? null;
const bestandIn = (v, bid) => v.soort === "ms" ? [...od.inhoud].find(([p]) => p.startsWith(`Bestanden/${bid}/`))?.[1]
  : [...drive.values()].find(f => !f.trashed && f.appProperties?.bestand === bid)?.inhoud;
const gelijk = (a, b) => a instanceof Uint8Array && a.length === b.length && a.every((x, i) => x === b[i]);
const doc = () => store.get("gebruikers/" + U);

// ---------- opzet: zoals iemand die al een tijd met zijn eigen map op VAN werkt ----------
console.log(`opzet: alles op ${naam(VAN)} (${VAN.email}); kluis, schil-lijsten, herstelpunt, bestanden`);
const lus = B.bestandenAuto({ na: 60, kijk: 20 }); opslag.luister(() => lus.wijziging());
const vlus = VL.startVolledig({ kijk: 30, rust: 80, elke: 300 });
if (!await tot(() => VL.volledig.stand[VAN.id]?.goed && !VL.volledig.stand[VAN.id]?.bezig, 12000)) fout("opzet: niet alles in de map: " + VL.samenvatting(VL.volledig.stand[VAN.id] || {}));
lus.stop(); vlus.stop();
await tot(() => !B.bestandStand.bezig && !S.schil.bezig, 4000);
await K.kluisStart(); await K.kluisMaak();
await K.itemErbij({ naam: "Grok", soort: "api", waarde: "xai-SLEUTEL-1" });
await wacht(3500);   // het profiel ziet de kluis en zet de plek in je document
if (K.kluis.v?.id !== VAN.id || doc().kluisPlek?.id !== VAN.id) fout("opzet: kluis niet op " + naam(VAN) + ": " + JSON.stringify([K.kluis.v?.id, doc().kluisPlek]));
const LIJSTEN = { soort: "schil-lijsten", versie: 1, gewijzigd: "2026-12-10T10:00:00.000Z", lijsten: { L1: { naam: "Privé", bron: VG.id + "|GL1", sinds: "2026-12-01T10:00:00.000Z" } },
  items: { t2: { id: "t2", titel: "Zeilen kopen", type: "taak", status: "open", overzicht: "L1", duur: 45, urgent: true, belangrijk: true } }, conflicten: [] };
await S.schrijfInMap(VAN, SL.LIJSTBESTAND, JSON.stringify(LIJSTEN));
await S.schrijfInMap(VAN, "tijdkompas-herstelpunt-voor-v224.json", JSON.stringify({ soort: "herstelpunt", gegevens: { taken: [{ id: "t9", titel: "Oude taak" }] } }));
await S.schrijfInMap(VAN, "mijn-notities.txt", "Niet vergeten: boot in het water");
const oudVoor = inhoudVan(VAN);
for (const n of ["tijdkompas-kopie.json", "tijdkompas-gedeeld.json", S.LEESMIJ, S.OVERZICHT, K.KLUISBESTAND, SL.LIJSTBESTAND, "tijdkompas-herstelpunt-voor-v224.json", "mijn-notities.txt"])
  if (oudVoor[n] == null) fout("opzet: " + n + " ontbreekt op " + naam(VAN));
if (!bestandIn(VAN, "bpres0000001") || !bestandIn(VAN, "bgedeeld0001")) fout("opzet: bestanden niet in " + naam(VAN));
if (T("t1")?.bestanden?.[0]?.map !== VAN.id) fout("opzet: bestand bij t1 niet in " + naam(VAN) + ": " + JSON.stringify(T("t1")?.bestanden?.[0]));
// de nieuwe plek: map aan voor NAAR (zoals 'Je eigen opslag' aanzetten bij dat account), maar nog niets gekopieerd
mem.tk_schilacc = JSON.stringify([VAN.id, NAAR.id]);
if (!P.opslagOpties().some(o => o.id === NAAR.id)) fout("opzet: " + NAAR.id + " niet als opslag te kiezen");
if (fouten.length) { console.log("✗ verhuizen MISLUKT in de opzet:\n- " + fouten.join("\n- ")); process.exit(1); }
ok(`${Object.keys(oudVoor).length} bestanden op ${naam(VAN)}, kluis daar, ${naam(NAAR)} nog leeg`);
const zonderBriefje = (o) => Object.fromEntries(Object.entries(o).filter(([p]) => p !== P.VERHUISD));
const anders = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(p => a[p] !== b[p]);

// ---------- W1 ----------
console.log(`W1 halverwege mislukt (bon.jpg gaat niet naar ${naam(NAAR)}) → niets omgezet`);
{
  const f0 = fouten.length;
  faal.bestand = "bgedeeld0001";
  const m = P.opslagOpties().find(o => o.id === NAAR.id);
  let fe = null; try { await P.kiesHoofdopslag(m); } catch (e) { fe = e; }
  faal.bestand = "";
  if (!fe) fout("W1: wisselen 'gelukt' terwijl een bestand niet overkwam");
  else if (!/bon\.jpg/.test(fe.message)) fout("W1: fout noemt het bestand niet: " + fe.message);
  if (doc().hoofdopslag) fout("W1: wijzer toch omgezet: " + JSON.stringify(doc().hoofdopslag));
  if (doc().kluisPlek?.id !== VAN.id || K.kluis.v?.id !== VAN.id) fout("W1: kluis verhuisd");
  if (T("t1").bestanden[0].map !== VAN.id) fout("W1: bestand bij de taak omgezet");
  if (S.schrijfMappen().map(v => v.id).sort().join() !== [VAN.id, NAAR.id].sort().join()) fout("W1: schrijfmappen veranderd: " + S.schrijfMappen().map(v => v.id));
  if (anders(inhoudVan(VAN), oudVoor).length) fout("W1: op de oude plek veranderde iets: " + anders(inhoudVan(VAN), oudVoor));
  if (!P.verhuisStand.fout || P.verhuisStand.bezig) fout("W1: geen foutmelding voor het scherm: " + JSON.stringify(P.verhuisStand));
  if (!JSON.parse(mem.tk_verhuis || "null")?.fout) fout("W1: fout niet bewaard op dit apparaat");
  if (!bestandIn(NAAR, "bpres0000001")) fout("W1: wat wél lukte (presentatie) staat niet op de nieuwe plek");
  if (fouten.length === f0) ok(`fout („${fe.message.slice(0, 80)}…”); wijzer, kluis en bestanden blijven op ${naam(VAN)}; daar niets veranderd`);
}

// ---------- W2 ----------
console.log(`W2 opnieuw → verder waar het bleef; alles op ${naam(NAAR)}, dan pas de wijzer`);
let verslag = [];
{
  const f0 = fouten.length, presVoor = uploads.bpres0000001 || 0;
  await K.itemErbij({ naam: "Tussendoor", soort: "api", waarde: "TUSSEN-2" });   // de kluis veranderde intussen (op de oude plek, daar staat hij nog)
  const oudNu = inhoudVan(VAN);
  const m = P.opslagOpties().find(o => o.id === NAAR.id);
  try { verslag = await P.kiesHoofdopslag(m); } catch (e) { fout("W2: tweede poging mislukt: " + e.message); }
  await wacht(100);
  if ((uploads.bpres0000001 || 0) !== presVoor) fout("W2: presentatie opnieuw geüpload (stond er al)");
  const n = inhoudVan(NAAR);
  const kopie = JSON.parse(n["tijdkompas-kopie.json"] || "null");
  if (!kopie?.gegevens?.taken?.some(t => t.id === "t2")) fout("W2: geen (volledige) kopie");
  if (!JSON.parse(n["tijdkompas-gedeeld.json"] || "null")?.lijsten?.some(o => o.id === "LX")) fout("W2: gedeelde lijsten niet mee");
  if (!n[S.LEESMIJ] || !n[S.OVERZICHT]) fout("W2: LEESMIJ of overzicht niet mee");
  const lijsten = JSON.parse(n[SL.LIJSTBESTAND] || "null");
  if (lijsten?.items?.t2?.duur !== 45 || !lijsten?.lijsten?.L1 || !lijsten?.overgenomen?.[VAN.id]) fout("W2: tijdkompas-lijsten.json niet (goed) mee: " + JSON.stringify(lijsten).slice(0, 200));
  if (n["tijdkompas-herstelpunt-voor-v224.json"] !== oudVoor["tijdkompas-herstelpunt-voor-v224.json"]) fout("W2: herstelpunt niet mee");
  if (n["mijn-notities.txt"] !== oudVoor["mijn-notities.txt"]) fout("W2: eigen bestand (mijn-notities.txt) niet mee");
  if (n[P.VERHUISD]) fout("W2: briefje op de nieuwe plek");
  if (!gelijk(bestandIn(NAAR, "bpres0000001"), PRES) || !gelijk(bestandIn(NAAR, "bgedeeld0001"), BON)) fout("W2: bestanden niet (gelijk) op de nieuwe plek");
  // kluis: op de nieuwe plek, samengevoegd, met een eigen accountsleutel daar
  if (!n[K.KLUISBESTAND] || /xai-SLEUTEL|TUSSEN-2/.test(n[K.KLUISBESTAND])) fout("W2: kluis niet (versleuteld) op de nieuwe plek");
  const kn = await K.leesKluisVan(NAAR);
  if (kn.status !== "open" || K.kluis.v?.id !== NAAR.id || !["Grok", "Tussendoor"].every(x => K.kluis.items.some(i => i.naam === x))) fout("W2: kluis op de nieuwe plek niet te openen of niet compleet: " + kn.status + " " + K.kluis.items.map(i => i.naam));
  // de wijzer
  if (doc().hoofdopslag?.id !== NAAR.id || doc().kluisPlek?.id !== NAAR.id || !doc().kluisPlek.vast) fout("W2: wijzer niet omgezet: " + JSON.stringify([doc().hoofdopslag, doc().kluisPlek]));
  if (T("t1").bestanden[0].map !== NAAR.id || !T("t1").bestanden[0].fid) fout("W2: bestand bij de taak niet naar de nieuwe plek: " + JSON.stringify(T("t1").bestanden[0]));
  if (S.schrijfMappen().map(v => v.id).join() !== NAAR.id) fout("W2: schrijft nog naar: " + S.schrijfMappen().map(v => v.id));
  if (P.verhuisStand.fout || mem.tk_verhuis) fout("W2: foutmelding blijft staan");
  // de oude plek: alles nog precies zo, plus het briefje
  const o = inhoudVan(VAN);
  if (anders(zonderBriefje(o), oudNu).length) fout("W2: op de oude plek veranderde iets: " + anders(zonderBriefje(o), oudNu));
  if (!/verhuisd/i.test(o[P.VERHUISD] || "")) fout("W2: geen briefje Tijdkompas-verhuisd.txt op de oude plek");
  const ko = await K.leesKluisVan(VAN);
  if (ko.status !== "open") fout("W2: oude kluis niet meer te openen: " + ko.status);
  const s = await VL.controleer(NAAR, opslag.d, { bestanden: true });
  if (!s.goed) fout("W2: volledigheidscontrole op de nieuwe plek: " + VL.samenvatting(s));
  if (fouten.length === f0) ok(`alles op ${naam(NAAR)} (${Object.keys(n).length} bestanden), gecontroleerd; wijzer om; ${naam(VAN)} ongewijzigd + briefje — ${verslag.length} regels in het verslag`);
}

// ---------- W3 ----------
console.log(`W3 daarna alleen nog op ${naam(NAAR)}`);
{
  const f0 = fouten.length, oud = JSON.stringify(inhoudVan(VAN));
  T("t2").titel = "Zeilen kopen (nieuw)"; opslag.bewaar?.();
  await S.kopieerAlles({ altijd: true });
  if (!JSON.parse(lees(NAAR, "tijdkompas-kopie.json") || "{}").gegevens?.taken?.some(t => t.titel === "Zeilen kopen (nieuw)")) fout("W3: kopie niet bijgewerkt op de nieuwe plek");
  const r = await B.bestandenToevoegen(T("t2"), [{ name: "tekening.pdf", size: 1000, type: "application/pdf", arrayBuffer: async () => bytes(1000, 5).buffer }]);
  const b = r.gelukt[0];
  if (!b || b.map !== NAAR.id || !bestandIn(NAAR, b.id)) fout("W3: nieuw bestand niet op de nieuwe plek: " + JSON.stringify(b || r.mislukt));
  if (JSON.stringify(inhoudVan(VAN)) !== oud) fout("W3: er werd nog op de oude plek geschreven");
  await VL.controleerAlles?.();
  if (Object.keys(VL.volledig.stand).some(id => id === VAN.id && VL.volledig.stand[id].t > Date.now() - 2000)) fout("W3: de oude plek wordt nog gecontroleerd");
  if (fouten.length === f0) ok(`kopie en nieuw bestand alleen op ${naam(NAAR)}; ${naam(VAN)} blijft zoals hij was`);
}

// ---------- W4 ----------
console.log(`W4 terug naar ${naam(VAN)}: samengevoegd, niets kwijt`);
{
  const f0 = fouten.length;
  await K.itemErbij({ naam: "Alleen op de nieuwe plek", soort: "api", waarde: "NIEUW-3" });
  const tussen = inhoudVan(NAAR);
  const m = P.opslagOpties().find(o => o.id === VAN.id);
  try { await P.kiesHoofdopslag(m); } catch (e) { fout("W4: terug mislukt: " + e.message); }
  await wacht(100);
  const namen = K.kluis.items.map(i => i.naam);
  if (K.kluis.v?.id !== VAN.id || !["Grok", "Tussendoor", "Alleen op de nieuwe plek"].every(x => namen.includes(x))) fout("W4: kluis niet terug of niet compleet: " + namen);
  if (doc().hoofdopslag?.id !== VAN.id || doc().hoofdopslag.vorige?.id !== NAAR.id) fout("W4: wijzer niet terug");
  const b2 = T("t2").bestanden?.find(b => b.naam === "tekening.pdf");
  if (!b2 || b2.map !== VAN.id || !bestandIn(VAN, b2.id)) fout("W4: het nieuwe bestand is niet mee terug: " + JSON.stringify(b2));
  if (!JSON.parse(lees(VAN, "tijdkompas-kopie.json") || "{}").gegevens?.taken?.some(t => t.titel === "Zeilen kopen (nieuw)")) fout("W4: kopie op de oude plek niet bijgewerkt");
  const t = inhoudVan(NAAR);
  if (anders(zonderBriefje(t), zonderBriefje(tussen)).length || !t[P.VERHUISD]) fout("W4: tussenplek niet ongemoeid (met briefje): " + anders(zonderBriefje(t), zonderBriefje(tussen)));
  if (S.schrijfMappen().map(v => v.id).join() !== VAN.id) fout("W4: schrijfmappen: " + S.schrijfMappen().map(v => v.id));
  if (fouten.length === f0) ok(`terug op ${naam(VAN)}: kluis samengevoegd, nieuw bestand mee; ${naam(NAAR)} blijft staan met briefje`);
}

console.log(fouten.length ? `✗ verhuizen (${naam(VAN)} → ${naam(NAAR)}) MISLUKT:\n- ` + fouten.join("\n- ") : `✓ verhuizen (${naam(VAN)} → ${naam(NAAR)}) geslaagd`);
process.exit(fouten.length ? 1 : 0);
