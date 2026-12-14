// Tijdkompas — test v221/v222: staat écht alles in je eigen map, vanzelf (zonder klik), in Google Drive én in OneDrive?
// Nagebootst: Firestore, het doorgeefluik (Workers KV, Worker 216), Google Drive (map Tijdkompas, appProperties, prullenbak) en
// OneDrive (Apps › Tijdkompas, nep-onedrive.mjs, MSAL nagebootst). Draait zichzelf twee keer: DIENST=google en DIENST=ms.
//  V1 na het laden, zonder klik: kopie (lijsten, taken met AI-gesprek, projecten, mappen, koers, planningsblokken, afspraken,
//     locaties, werktijden, boodschappen, instellingen, gekoppelde accounts, agenten, abonnementen, meldingen), gedeelde lijsten
//     en bestanden (eigen + uit een gedeelde lijst) in je map; volledigheidscontrole "Alles staat in je map ✓"
//  V2 geen enkel geheim (AI-link, seintje, vernieuwsleutel, abonneerlink, agendalink) in welk bestand in je map dan ook
//  V3 iets ontbreekt in je map (taak uit de kopie gehaald, bestand weggegooid) → de controle zegt precies wat, en herstelt het vanzelf
//  V4 (OneDrive) nieuw bestand-id na een kopie bij Tijdkompas → de map Bestanden/<id> krijgt de nieuwe naam en is terug te vinden
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const HIER = fileURLToPath(import.meta.url), ROOT = process.env.TK_ROOT || path.resolve(path.dirname(HIER), "..");
if (!process.env.DIENST) {
  let mis = 0;
  for (const dienst of ["google", "ms"]) {
    console.log(`== ${dienst === "ms" ? "OneDrive" : "Google Drive"} ==`);
    const r = spawnSync(process.execPath, [HIER], { env: { ...process.env, DIENST: dienst }, encoding: "utf8", timeout: 240e3 });
    process.stdout.write(r.stdout || ""); process.stdout.write(r.stderr || "");
    if (r.status !== 0) mis++;
  }
  console.log(mis ? "✗ volledig MISLUKT" : "✓ volledig geslaagd (Google Drive en OneDrive)");
  process.exit(mis ? 1 : 0);
}
const MS = process.env.DIENST === "ms";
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
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible", scripts: [] });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
if (MS) nepMsal(ROOT, { username: V.email });

// ---------- Google Drive (alleen wat de app gebruikt) ----------
const MAPTYPE = "application/vnd.google-apps.folder";
const drive = new Map(), sessies = new Map();
let nr = 0;
const maak = (meta, inhoud = null) => { const id = (meta.mimeType === MAPTYPE ? "m" : "f") + ++nr; drive.set(id, { id, trashed: false, createdTime: new Date(Date.now() + nr).toISOString(), parents: [], appProperties: {}, ...meta, inhoud }); return id; };
const metaVan = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, trashed: f.trashed, parents: f.parents, createdTime: f.createdTime, modifiedTime: f.createdTime, size: f.inhoud ? String(f.inhoud.length) : undefined, webViewLink: `https://drive.google.com/file/d/${f.id}/view`, appProperties: f.appProperties });
const antw = (x, status = 200, kop = {}) => new Response(x instanceof Uint8Array ? x : typeof x === "string" ? x : JSON.stringify(x), { status, headers: kop });
const alsBytes = async (body) => body instanceof Uint8Array ? body : typeof body === "string" ? new TextEncoder().encode(body) : new Uint8Array(await new Response(body).arrayBuffer());
const od = nepOneDrive({ token: "ms-tok" });

const PROXY = "https://tijdkompas-agenda.brennycc86.workers.dev";
const W = { kan: ["ai-naar-bus", "bestand-cors"], kv: new Map() };
let bnr = 0;
zet("fetch", async (url, o = {}) => {
  const u = new URL(String(url)), m = (o.method || "GET").toUpperCase();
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
const GEHEIMEN = ["AILINKGEHEIM", "GEHEIM-SEIN", "REFRESH-GEHEIM", "FEED-GEHEIM", "AGENDA-GEHEIM"];
const bytes = (n, z) => new Uint8Array(n).map((_, i) => (i * z + 3) % 251);
const PRES = bytes(5200, 7), BON = bytes(800, 11);
W.kv.set("taken/t1/bpres0000001", PRES); W.kv.set("taken/tx/bgedeeld0001", BON);
const morgen = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
store.set("gebruikers/" + U, {
  instellingen: { thema: "donker", weekStart: 1 }, locaties: [{ id: "thuis", naam: "Thuis", icoon: "🏠", reistijd: 0 }, { id: "haven", naam: "Haven", icoon: "⛵", reistijd: 25 }],
  beschikbaar: [{ dagen: [1, 2, 3, 4, 5], van: "07:00", tot: "22:00" }], boodschappen: { items: [{ id: "bo1", tekst: "Melk", aantal: 1, klaar: false }], geleerd: {}, historie: {}, ketens: [], voorkeur: {}, favorieten: [] },
  koers: [{ id: "k1", titel: "Gezond leven" }],
  planning: [{ id: "pl1", taak: "t1", overzicht: "L1", start: morgen + "T09:00", eind: morgen + "T10:00", vast: true }],
  bezet: [{ id: "e1", titel: "Tandarts", start: morgen + "T14:00", eind: morgen + "T15:00", plaats: "" }],
  aiToegang: [{ id: "AILINKGEHEIM" + "x".repeat(26), aid: "a1", naam: "Claude", toegang: ["L1"], sein: "https://ntfy.example/GEHEIM-SEIN" }],
  koppelingen: [{ ...(({ token, verloopt, ...r }) => r)(V), blijvend: "REFRESH-GEHEIM" }],
  feeds: [{ id: "FEED-GEHEIM-" + "f".repeat(30), naam: "Werkrooster", lijsten: ["L1"] }],
  agendaLinks: [{ id: "al1", naam: "Rooster", url: "https://example.com/AGENDA-GEHEIM.ics" }],
  meldingen: [{ id: "m1", k: "x", tekst: "Kopie gelukt", gelezen: false, t: "2026-12-14T10:00:00Z" }],
});
store.set("lijsten/L1", { naam: "Privé", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("mappen/M1", { naam: "Thuis", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L1/items/p1", { titel: "Boot winterklaar", type: "project", status: "open" });
store.set("lijsten/L1/items/t1", { titel: "Presentatie maken", type: "taak", status: "open", project: "p1",
  ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [{ id: "l1", tekst: "Begonnen" }], chat: [{ id: "c1", van: "ai", tekst: "Hoe lang moet hij zijn?" }] },
  bestanden: [{ id: "bpres0000001", naam: "presentatie.pptx", grootte: PRES.length, type: "application/vnd.openxmlformats-officedocument.presentationml.presentation", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" }] });
store.set("lijsten/L1/items/t2", { titel: "Zeilen kopen", type: "taak", status: "open" });
store.set("lijsten/LX", { naam: "Boodschappen van Sanne", eigenaar: "uidX", leden: ["uidX", U], ledenInfo: { uidX: { naam: "Sanne", email: "sanne@example.com" }, [U]: { naam: "Ik", email: V.email } } });
store.set("lijsten/LX/items/tx", { titel: "Melk halen", type: "taak", status: "open", bestanden: [{ id: "bgedeeld0001", naam: "bon.jpg", grootte: BON.length, type: "image/jpeg", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" }] });

const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const S = await import(ROOT + "/js/schil.js");
const B = await import(ROOT + "/js/bestanden.js");
const VL = await import(ROOT + "/js/volledig.js").catch(() => null);
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: V.email, displayName: "Ik", emailVerified: true, providerData: [] });
await wacht(400);
opslag.luister(({ stil } = {}) => { if (!stil) C.planSchrijven(); });
const T = (id) => opslag.d.taken.find(x => x.id === id);
const tot = async (f, ms = 6000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await wacht(25); } return false; };
const dec = (x) => x instanceof Uint8Array ? new TextDecoder().decode(x) : String(x ?? "");
// alle bestanden in je map: [naam/pad, tekst]
const inDeMap = () => MS ? [...od.inhoud].map(([p, x]) => [p, dec(x)])
  : [...drive.values()].filter(f => !f.trashed && f.mimeType !== MAPTYPE && !f.parents.includes("appDataFolder")).map(f => [f.name, dec(f.inhoud)]);
const leesMap = (naam) => { const x = inDeMap().find(([p]) => p === naam); return x ? x[1] : null; };
const bestandInMap = (bid) => MS ? [...od.inhoud.keys()].some(p => p.startsWith(`Bestanden/${bid}/`))
  : [...drive.values()].some(f => !f.trashed && f.appProperties?.bestand === bid);
if (!VL) { fout("geen js/volledig.js (volledigheidscontrole)"); console.log("✗ volledig MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }

// zoals app.js: alles vanzelf
const lus = B.bestandenAuto({ na: 60, kijk: 20 }); opslag.luister(() => lus.wijziging());
const vlus = VL.startVolledig({ kijk: 30, rust: 80, elke: 300 });
const st = () => VL.volledig.stand[V.id];

// ---------- V1 + V2 ----------
console.log("V1 na het laden, zonder klik: alles in je map; V2 geen geheimen");
{
  const goed = await tot(() => st()?.goed && !st()?.bezig, 12000);
  if (!goed) fout("V1: na het laden zonder klik niet 'alles in je map': " + VL.samenvatting(st() || {}) + " " + JSON.stringify(st()?.ontbreekt || st()?.fout || null).slice(0, 400));
  const k = JSON.parse(leesMap("tijdkompas-kopie.json") || "null"), g = k?.gegevens || {};
  const heeft = (sl, f) => (g[sl] || []).some(f);
  const checks = [["lijsten", heeft("overzichten", o => o.id === "L1")], ["taken", heeft("taken", t => t.id === "t2")], ["projecten", heeft("projecten", p => p.id === "p1")],
    ["AI-gesprek bij de taak", heeft("taken", t => t.id === "t1" && t.ai?.chat?.[0]?.tekst === "Hoe lang moet hij zijn?")], ["mappen", heeft("mappen", m => m.id === "M1")],
    ["koers", heeft("koers", a => a.id === "k1")], ["planningsblokken", heeft("planning", b => b.id === "pl1")], ["afspraken", heeft("bezet", e => e.titel === "Tandarts")],
    ["locaties", heeft("locaties", l => l.id === "haven")], ["werktijden", (g.beschikbaar || []).length === 1], ["boodschappen", g.boodschappen?.items?.[0]?.tekst === "Melk"],
    ["instellingen", g.instellingen?.weekStart === 1], ["gekoppelde accounts", heeft("koppelingen", v => v.id === V.id && v.email === V.email)],
    ["agenten", heeft("aiToegang", a => a.aid === "a1" && a.naam === "Claude")], ["abonnementen", heeft("feeds", f => f.naam === "Werkrooster")],
    ["agendalinks", heeft("agendaLinks", l => l.naam === "Rooster")], ["meldingen", heeft("meldingen", m => m.id === "m1")]];
  const mist = checks.filter(([, ja]) => !ja).map(([n]) => n);
  if (!k) fout("V1: geen tijdkompas-kopie.json in je map");
  else if (mist.length) fout("V1: niet in de kopie: " + mist.join(", "));
  const gd = JSON.parse(leesMap("tijdkompas-gedeeld.json") || "null");
  if (!gd?.lijsten?.some(o => o.id === "LX" && o.taken.some(t => t.titel === "Melk halen"))) fout("V1: gedeelde lijst niet in je map");
  if (!bestandInMap("bpres0000001") || !bestandInMap("bgedeeld0001")) fout("V1: bestanden niet (allemaal) in je map");
  if (!/^Alles staat in je map ✓ — 2 taken, 1 lijsten, 1 projecten.*2 bestanden.*1 gedeelde lijsten.*1 AI-gesprekken/.test(VL.samenvatting(st()))) fout("V1: samenvatting: " + VL.samenvatting(st()));
  if (!fouten.length) ok(`${MS ? "OneDrive" : "Google Drive"}: ${VL.samenvatting(st())}`);
  const lek = GEHEIMEN.filter(gh => inDeMap().some(([, t]) => t.includes(gh)));
  if (lek.length) fout("V2: geheim in je map: " + lek.join(", "));
  else if (!(g.koppelingen?.[0]?.geheim && g.aiToegang?.[0]?.geheim)) fout("V2: geen aanduiding 'geheim in je kluis'");
  else ok("geen AI-link, seintje, vernieuwsleutel, abonneerlink of agendalink in je map (wel 'in je kluis')");
}

// ---------- V3 ----------
console.log("V3 iets ontbreekt in je map → precies gemeld en vanzelf hersteld");
{
  const f0 = fouten.length;
  // iemand haalde een taak uit de kopie en gooide een bestand weg
  const k = JSON.parse(leesMap("tijdkompas-kopie.json")); k.gegevens.taken = k.gegevens.taken.filter(t => t.id !== "t2");
  const tekst = JSON.stringify(k);
  if (MS) { od.inhoud.set("tijdkompas-kopie.json", tekst); for (const p of [...od.inhoud.keys()]) if (p.startsWith("Bestanden/bpres0000001/")) od.inhoud.delete(p); }
  else {
    for (const f of drive.values()) { if (f.name === "tijdkompas-kopie.json" && !f.trashed) f.inhoud = new TextEncoder().encode(tekst); if (f.appProperties?.bestand === "bpres0000001") f.trashed = true; }
  }
  const s = await VL.controleer(S.schilVerbindingen()[0]);
  const zin = VL.samenvatting(s);
  if (s.goed || !/ontbreekt: 1 taken \(„Zeilen kopen”\)/.test(zin) || !/ontbreekt: 1 bestanden \(„presentatie\.pptx”\)/.test(zin)) fout("V3: controle meldt niet precies wat ontbreekt: " + zin);
  else ok("gemeld: " + zin.slice(0, 160));
  // geen klik: de volgende ronde herstelt het (kopie opnieuw, bestand terug uit de prullenbak of uit de kopie bij Tijdkompas)
  vlus.nu();
  const goed = await tot(() => st()?.goed && !st()?.bezig, 8000);
  if (!goed) fout("V3: niet vanzelf hersteld: " + VL.samenvatting(st() || {}));
  if (!JSON.parse(leesMap("tijdkompas-kopie.json") || "{}").gegevens?.taken?.some(t => t.id === "t2")) fout("V3: taak niet terug in de kopie");
  if (!bestandInMap("bpres0000001")) fout("V3: bestand niet terug in je map");
  if (fouten.length === f0) ok("vanzelf hersteld: " + VL.samenvatting(st()).slice(0, 80));
}

// ---------- V4 (OneDrive) ----------
if (MS) {
  console.log("V4 OneDrive: nieuw bestand-id → map Bestanden/<id> hernoemd");
  const v = S.schilVerbindingen()[0];
  const z = await S.zoekBestandInMap(v, "bpres0000001");
  await S.bestandIdInMap(v, z?.fid, "bnieuw0000001");
  const n = await S.zoekBestandInMap(v, "bnieuw0000001"), oud = await S.zoekBestandInMap(v, "bpres0000001");
  if (!z || !n || n.fid !== z.fid || oud) fout("V4: hernoemen van Bestanden/<id> mislukt: " + JSON.stringify({ z, n, oud }));
  else ok("Bestanden/bpres0000001 → Bestanden/bnieuw0000001, zelfde bestand");
}

lus.stop(); vlus.stop();
await tot(() => !B.bestandStand.bezig && !st()?.bezig && !S.schil.bezig, 4000);

// ---------- V5: nieuw bestand (groot, in delen) alleen in je map; zelfde id met een andere naam → nooit twee ----------
console.log("V5 nieuw bestand bij een eigen taak: alleen in je map (in delen), en nooit twee bestanden met hetzelfde id");
{
  const f0 = fouten.length, v = S.schilVerbindingen()[0];
  const groot = bytes(5 * 1024 * 1024 + 123, 17);
  const r = await B.bestandenToevoegen(T("t2"), [{ name: "tekening.pdf", size: groot.length, type: "application/pdf", arrayBuffer: async () => groot.buffer.slice(0) }]);
  const b = r.gelukt[0];
  if (!b || r.mislukt.length) fout("V5: uploaden mislukt: " + JSON.stringify(r.mislukt));
  else {
    if (b.map !== V.id || b.kv !== false || !b.fid) fout("V5: niet (alleen) in je map: " + JSON.stringify(b));
    if ([...W.kv.keys()].some(k => k.includes(b.id))) fout("V5: toch een kopie bij Tijdkompas");
    const terug = await B.bestandBytes(T("t2"), b);
    if (terug.length !== groot.length || terug[123456] !== groot[123456]) fout("V5: teruglezen uit je map geeft iets anders");
    await S.bestandNaarMap(v, b.id, "tekening-nieuw.pdf", groot.slice(0, 1000), "application/pdf");
    const n = MS ? [...od.inhoud.keys()].filter(p => p.startsWith(`Bestanden/${b.id}/`)).length : [...drive.values()].filter(f => !f.trashed && f.appProperties?.bestand === b.id).length;
    if (n !== 1) fout(`V5: ${n} bestanden met hetzelfde id in je map`);
    // v224: dit is test.tijdkompas.nl: openen alleen uit je map (bestandInJeMap geeft de plek in je Drive/OneDrive)
    const bb = T("t2").bestanden.find(x => x.id === b.id), w = B.bestandOpenWijze(bb, T("t2"));
    const p = w.via === "jemap" ? await B.bestandInJeMap(T("t2"), bb) : null;
    if (!p || p.gekopieerd || !/^https:\/\/(drive\.google\.com|onedrive\.live\.com)\//.test(p.web || "")) fout("V5: openen niet via je " + (MS ? "OneDrive" : "Drive") + ": " + JSON.stringify([w, p]));
  }
  if (fouten.length === f0) ok("5 MB in delen naar je map, teruggelezen; opnieuw met een andere naam = hetzelfde bestand; openen in je " + (MS ? "OneDrive" : "Drive"));

  // ---------- V6: weghalen = prullenbak ----------
  console.log("V6 weghalen = naar de prullenbak (nooit definitief)");
  const f6 = fouten.length;
  if (b) {
    await B.bestandOveralWeg(T("t2"), T("t2").bestanden.find(x => x.id === b.id));
    T("t2").bestanden = T("t2").bestanden.filter(x => x.id !== b.id);
    if (MS ? !od.prullenbak.some(([p]) => p.startsWith(`Bestanden/${b.id}/`)) || [...od.inhoud.keys()].some(p => p.startsWith(`Bestanden/${b.id}/`))
           : ![...drive.values()].some(f => f.trashed && f.appProperties?.bestand === b.id)) fout("V6: niet in de prullenbak");
  }
  if (fouten.length === f6) ok(MS ? "OneDrive: in de prullenbak van OneDrive" : "Google: in de prullenbak van Drive");
}

// ---------- V7: de hele map weggegooid ----------
console.log("V7 de map Tijdkompas weggegooid → melding (en Tijdkompas werkt verder)");
{
  const f7 = fouten.length, meldingen = []; S.opSchil(() => { if (S.schil.melding) { meldingen.push(S.schil.melding); S.schil.melding = ""; } });
  if (MS) { for (const p of [...od.inhoud.keys()]) { od.prullenbak.push([p, od.inhoud.get(p)]); od.inhoud.delete(p); } }
  else { for (const f of drive.values()) if (f.mimeType === MAPTYPE && f.name === "Tijdkompas") f.trashed = true; S.vergeetMapGeheugen(); }
  await S.kopieerAlles({ altijd: true });
  if (!S.schil.prullenbak[V.id] || !meldingen.some(m => /prullenbak/.test(m))) fout("V7: geen melding dat de map in de prullenbak staat: " + JSON.stringify([S.schil.prullenbak, meldingen]));
  if (!leesMap("tijdkompas-kopie.json")) fout("V7: Tijdkompas werkt niet verder (geen nieuwe kopie)");
  if (MS && !/^https:\/\//.test(S.schil.stand[V.id]?.web || "")) fout("V7: geen link 'Map openen' voor OneDrive");
  if (fouten.length === f7) ok("melding 'staat in de prullenbak' + nieuwe kopie" + (MS ? "; link naar de map in OneDrive" : ""));
}

console.log(fouten.length ? `✗ volledig (${MS ? "OneDrive" : "Google Drive"}) MISLUKT:\n- ` + fouten.join("\n- ") : `✓ volledig (${MS ? "OneDrive" : "Google Drive"}) geslaagd`);
process.exit(fouten.length ? 1 : 0);
