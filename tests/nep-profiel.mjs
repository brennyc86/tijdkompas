// Tijdkompas — gedeelde nabootsing voor de tests van koppelen fase 2/3 (v212): browser-globals, Firestore, Google Drive per
// Google-account (eigen map + verborgen app-opslag), de userinfo van Google, Google Identity Services en het doorgeefluik
// (blijvende sleutel per Tijdkompas-inlog). Geen echte diensten. Importeer dit bestand vóór de modules van de app.
import path from "path";
import { fileURLToPath } from "url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
export const wacht = (ms) => new Promise(r => setTimeout(r, ms));
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
export const mem = {};
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL(process.env.TK_ADRES || "https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible", scripts: [] });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));

// ---------- Firestore (alles-of-niets per pakket, set met merge = diep samenvoegen) ----------
export const store = new Map();
const subs = [];
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const snap = (r) => {
  if (r.col) { const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v)))
      .map(([k, v]) => ({ id: k.split("/").pop(), data: () => structuredClone(v), ref: { path: k } })); return { docs, forEach: f => docs.forEach(f) }; }
  return { id: r.path.split("/").pop(), data: () => structuredClone(store.get(r.path)), exists: () => store.has(r.path) };
};
export const lever = () => subs.forEach(([r, cb]) => cb(snap(r)));
const DEL = Symbol("del");
const diep = (a, b) => { const u = { ...(a || {}) }; for (const [k, v] of Object.entries(b)) { if (v === DEL) delete u[k]; else if (v && typeof v === "object" && !Array.isArray(v) && u[k] && typeof u[k] === "object" && !Array.isArray(u[k])) u[k] = diep(u[k], v); else u[k] = v; } return u; };
export const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o, opt) => { store.set(r.path, opt?.merge ? diep(store.get(r.path), o) : { ...(opt?.mergeFields ? store.get(r.path) : {}), ...o }); setTimeout(lever, 5); },
  updateDoc: async (r, o) => { store.set(r.path, diep(store.get(r.path), o)); setTimeout(lever, 5); }, deleteDoc: async (r) => { store.delete(r.path); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); setTimeout(() => cb(snap(r)), 0); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => {
      for (const [s, p, o] of ops) {
        if (s === "del") { store.delete(p); continue; }
        const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b);
      }
      setTimeout(lever, 5);
    } }; },
};

// ---------- Google: Drive per account (map Tijdkompas + appDataFolder), userinfo, tokens ----------
// tokens: token → e-mail van het Google-account. drives: e-mail → Map(id → bestand)
export const tokens = new Map(), drives = new Map(), verzoeken = [];
export const stoor = { upload: 0, uploadFout: 0 };   // upload: N keer een fout bij uploaden (uploadFout = status), -1 = geen netwerk
let nr = 0;
const driveVan = (email) => { if (!drives.has(email)) drives.set(email, new Map()); return drives.get(email); };
const antw = (x, status = 200) => new Response(typeof x === "string" ? x : JSON.stringify(x), { status });
export const bestandIn = (email, naam) => [...driveVan(email).values()].find(f => f.name === naam && !f.trashed && !f.parents.includes("appDataFolder"));
export const appdataIn = (email, naam) => [...driveVan(email).values()].find(f => f.name === naam && f.parents.includes("appDataFolder"));
export function zetBestand(email, naam, inhoud, ouder = null) {
  const dr = driveVan(email);
  let map = ouder || [...dr.values()].find(f => f.map && f.name === "Tijdkompas")?.id;
  if (!map) { map = "m" + ++nr; dr.set(map, { id: map, name: "Tijdkompas", parents: ["root"], map: true }); }
  const er = [...dr.values()].find(f => f.name === naam && f.parents.includes(map));
  if (er) er.inhoud = inhoud; else { const id = "f" + ++nr; dr.set(id, { id, name: naam, parents: [map], inhoud }); }
}
// het doorgeefluik: blijvende sleutel = "v1." + base64({ uid, email }); vernieuw alleen voor dezelfde inlog (uid)
export const worker = { uid: () => "", ingetrokken: new Set(), versie: 202 };
const blob = (x) => "v1." + Buffer.from(JSON.stringify(x)).toString("base64").padEnd(48, "=");
const uitBlob = (b) => { try { return JSON.parse(Buffer.from(String(b).slice(3).replace(/=+$/, ""), "base64").toString()); } catch { return null; } };
export const nieuwToken = (email) => { const t = "tok-" + email + "-" + ++nr; tokens.set(t, email); return t; };

const echteFetch = globalThis.fetch;
zet("fetch", async (url, opties = {}) => {
  const u = new URL(String(url)), m = (opties.method || "GET").toUpperCase();
  if (u.host.endsWith("workers.dev")) {
    if (u.pathname === "/versie") return antw({ versie: worker.versie, kan: ["ai-naar-bus", "feed-hash"] });
    const b = JSON.parse(opties.body || "{}");
    if (u.pathname === "/google/status") return antw({ klaar: true });
    if (u.pathname === "/google/ruil") { const x = JSON.parse(b.code); const t = nieuwToken(x.email); return antw({ access_token: t, expires_in: 3600, email: x.email, blob: blob({ uid: worker.uid(), email: x.email }) }); }
    if (u.pathname === "/google/vernieuw") {
      const x = uitBlob(b.blob); if (!x) return antw({ fout: "onleesbaar" }, 410);
      if (x.uid !== worker.uid()) return antw({ fout: "andere inlog" }, 403);
      if (worker.ingetrokken.has(x.email)) return antw({ fout: "ingetrokken" }, 410);
      return antw({ access_token: nieuwToken(x.email), expires_in: 3600 });
    }
    return antw({ fout: "onbekend" }, 404);
  }
  const wie = tokens.get(String(opties.headers?.Authorization || "").replace("Bearer ", ""));
  if (u.host === "www.googleapis.com") verzoeken.push(`${m} ${u.pathname} ${wie || "?"}`);
  if (u.host === "www.googleapis.com" && u.pathname === "/oauth2/v3/userinfo") return wie ? antw({ email: wie, name: wie }) : antw({}, 401);
  if (u.host === "www.googleapis.com" && u.pathname.startsWith("/upload/drive/v3/files") || u.host === "www.googleapis.com" && u.pathname.startsWith("/drive/v3/files")) {
    if (!wie) return antw({ error: "geen toegang" }, 401);
    const dr = driveVan(wie);
    if (u.pathname.startsWith("/upload/")) {
      if (stoor.upload) { stoor.upload--; if (stoor.uploadFout === -1) throw new TypeError("Failed to fetch"); return antw({ error: "stoor" }, stoor.uploadFout || 500); }
      const id = u.pathname.split("/")[5];
      if (m === "PATCH") { dr.get(id).inhoud = opties.body; return antw({ id }); }
      const delen = String(opties.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
      const meta = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
      const nid = "f" + ++nr; dr.set(nid, { id: nid, name: meta.name, parents: meta.parents, inhoud }); return antw({ id: nid });
    }
    const id = u.pathname.split("/")[4];
    if (!id && m === "GET") {
      const q = u.searchParams.get("q") || "", naam = /name='([^']+)'/.exec(q)?.[1], ouder = /'([^']+)' in parents/.exec(q)?.[1], app = u.searchParams.get("spaces") === "appDataFolder";
      const map = q.includes("mimeType='application/vnd.google-apps.folder'");
      return antw({ files: [...dr.values()].filter(f => f.name === naam && !f.trashed && (app ? f.parents.includes("appDataFolder") : f.parents.includes(ouder)) && (!map || f.map)).map(f => ({ id: f.id })) });
    }
    if (!id && m === "POST") { const b = JSON.parse(opties.body), nid = "m" + ++nr; dr.set(nid, { id: nid, name: b.name, parents: b.parents, map: true }); return antw({ id: nid }); }
    const f = dr.get(id); if (!f) return antw({ error: "weg" }, 404);
    if (u.searchParams.get("alt") === "media") return antw(f.inhoud);
    return antw({ id: f.id, trashed: !!f.trashed });
  }
  if (echteFetch && /^(127\.0\.0\.1|localhost)/.test(u.host)) return echteFetch(url, opties);
  return antw({ error: "onbekend " + url }, 500);
});

// ---------- Google Identity Services (venster nagebootst): gis.kies = welk account de gebruiker kiest; gis.ingelogd = bij Google in deze browser ----------
export const gis = { kies: "", ingelogd: new Set(), vensters: [] };
globalThis.google = { accounts: { oauth2: {
  initTokenClient: (c) => ({ requestAccessToken: (o = {}) => {
    gis.vensters.push({ soort: "token", prompt: o.prompt, hint: o.login_hint });
    const email = o.prompt === "none" ? (gis.ingelogd.has(o.login_hint) ? o.login_hint : "") : (gis.kies || o.login_hint);
    setTimeout(() => email ? c.callback({ access_token: nieuwToken(email), expires_in: 3600, scope: c.scope }) : c.error_callback({ type: "popup_closed" }), 1);
  } }),
  initCodeClient: (c) => ({ requestCode: () => { gis.vensters.push({ soort: "code", hint: c.login_hint }); setTimeout(() => c.callback({ code: JSON.stringify({ email: gis.kies || c.login_hint }) }), 1); } }),
  hasGrantedAllScopes: (r, s) => String(r.scope || "").split(" ").includes(s),
  revoke: () => {},
} } };

// ---------- de kluis van een ander account maken (zoals kluis.js hem schrijft: accountsleutel in de app-opslag) ----------
export async function maakKluisVoor(email, items) {
  const K = await import(ROOT + "/js/kluis.js");
  const raw = crypto.getRandomValues(new Uint8Array(32)), id = "abcdEFGH1234";
  const key = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  const b = await K.sluit(key, new Uint8Array(0), 0, { items, weg: {} }); b.kdf = { alg: "accountsleutel", id };
  zetBestand(email, K.KLUISBESTAND, JSON.stringify(b));
  const dr = driveVan(email), sid = "f" + ++nr;
  dr.set(sid, { id: sid, name: K.SLEUTELBESTAND, parents: ["appDataFolder"], inhoud: JSON.stringify({ tk: "kluissleutel", v: 1, sleutels: { [id]: Buffer.from(raw).toString("base64") } }) });
}
export const resultaat = (naam) => { console.log(fouten.length ? `✗ ${naam} MISLUKT:\n- ` + fouten.join("\n- ") : `✓ ${naam} geslaagd`); process.exit(fouten.length ? 1 : 0); };
