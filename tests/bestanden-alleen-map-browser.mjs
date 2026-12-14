// Tijdkompas — browsertest (Playwright, lokaal; niet in Actions; serveert de repo zelf via ctx.route) van v224 in de echte app:
// op test.tijdkompas.nl leest en opent Tijdkompas bestanden alleen uit je eigen map (beleid.bestandenAlleenMap).
//  1. bestand bij Tijdkompas én in je map → opent in je Drive, zonder de Worker te vragen; regel 'oude kopie bij Tijdkompas'
//  2. ⬇ downloaden → de inhoud uit je Drive, zonder de Worker
//  3. taak voor AI-agent Claude → regel 'kopie bij Tijdkompas voor de AI-agent', opent toch uit je Drive
//  4. oud bestand alleen bij Tijdkompas → eerst naar je Drive gekopieerd (Worker alleen om te kopiëren), dan geopend in je Drive
//  5. bestand dat niet meer in je map staat (en geen kopie) → melding met 'prullenbak' en de knop 'Prullenbak openen'
//  6. bekijk-tabblad → het bestand van de agent opent in je Drive
//  7. Instellingen → Je eigen opslag: 'Tijdkompas opent je bestanden alleen uit je map'
//  9. de regel bij een bestand staat op een eigen regel: de bestandsnaam blijft leesbaar (1280 en 390 px; TK_SHOT=<map> = schermafdrukken)
//  8. live (onbekend adres = live): nog steeds eerst de kopie bij Tijdkompas; is die al weg (Worker: 404), dan je Drive
// Inlog, Firestore, Google Drive (aan de Node-kant) en de Worker zijn nagebootst. Draai met:  cd tests && node bestanden-alleen-map-browser.mjs
// Met TK_ROOT=<map met de code van v223> faalt hij (daar opent test nog de kopie bij Tijdkompas).
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(process.env.TK_ROOT || new URL("..", import.meta.url).pathname) + "/";
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
const WORKER = "tijdkompas-agenda.brennycc86.workers.dev";
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken"], token: "tok", verloopt: Date.now() + 24 * 3600e3 };
const DRIVE = (fid) => `https://drive.google.com/file/d/${fid}/view`;

// ---------- Google Drive (Node-kant): wat de app voor de map en de bestanden gebruikt ----------
const MAPTYPE = "application/vnd.google-apps.folder";
let drive, sessies, nr;
const maak = (meta, inhoud = null) => { const id = (meta.mimeType === MAPTYPE ? "m" : "f") + ++nr; drive.set(id, { id, trashed: false, createdTime: new Date(Date.now() + nr).toISOString(), parents: [], appProperties: {}, ...meta, inhoud }); return id; };
const metaVan = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, trashed: f.trashed, parents: f.parents, createdTime: f.createdTime, modifiedTime: f.createdTime, size: f.inhoud ? String(f.inhoud.length) : undefined, webViewLink: DRIVE(f.id), appProperties: f.appProperties });
function googleDrive(m, u, body) {   // → [status, json | Buffer, kopteksten]
  if (m === "DELETE") return [500, { error: "DEFINITIEF WISSEN" }];
  const deel = u.pathname.split("/");
  if (u.pathname.startsWith("/upload/drive/v3/files")) {
    const uid = u.searchParams.get("upload_id");
    if (uid) {   // een deel van een hervatbare upload
      const s = sessies.get(uid); if (!s) return [404, {}];
      const [, a, b, tot] = /bytes (\d+)-(\d+)\/(\d+)/.exec(s.range()).map(Number);
      s.delen.push([a, body]);
      if (b + 1 < tot) return [308, ""];
      const alles = Buffer.alloc(tot); for (const [p, d] of s.delen) d.copy(alles, p);
      if (s.id) { drive.get(s.id).inhoud = alles; return [200, { id: s.id }]; }
      return [200, { id: maak({ ...s.meta, mimeType: s.type }, alles) }];
    }
    const id = deel[5];
    if (u.searchParams.get("uploadType") === "resumable") {
      const meta = JSON.parse(body.toString() || "{}"), sid = String(++nr);
      sessies.set(sid, { id, meta: id ? {} : meta, type: "application/octet-stream", delen: [], range: () => "" });
      if (id && meta.trashed === false && drive.get(id)) drive.get(id).trashed = false;
      return [200, "", { Location: `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=${sid}` }];
    }
    if (m === "PATCH") { const f = drive.get(id); if (!f) return [404, {}]; f.inhoud = body; return [200, { id }]; }
    const tekst = body.toString(), delen = tekst.split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const md = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    return [200, { id: maak({ name: md.name, parents: md.parents || [], mimeType: md.mimeType || "application/json", appProperties: md.appProperties || {} }, Buffer.from(inhoud)) }];
  }
  const id = deel[4];
  if (!id && m === "GET") {
    const qs = u.searchParams.get("q") || "", app = u.searchParams.get("spaces") === "appDataFolder";
    const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes(`mimeType='${MAPTYPE}'`);
    const aps = [...qs.matchAll(/appProperties has \{ key='([^']+)' and value='([^']+)' \}/g)];
    const r = [...drive.values()].filter(f => (!/trashed\s*=\s*false/.test(qs) || !f.trashed) && (app ? f.parents.includes("appDataFolder") : !f.parents.includes("appDataFolder"))
      && (!naam || f.name === naam) && (!ouder || f.parents.includes(ouder)) && (!map || f.mimeType === MAPTYPE) && aps.every(a => f.appProperties?.[a[1]] === a[2]));
    r.sort((a, b) => a.createdTime.localeCompare(b.createdTime));
    return [200, { files: r.map(metaVan) }];
  }
  if (!id && m === "POST") { const b = JSON.parse(body.toString()); return [200, { id: maak({ name: b.name, parents: b.parents || [], mimeType: b.mimeType, appProperties: b.appProperties || {} }) }]; }
  const f = drive.get(id); if (!f) return [404, { error: { code: 404, message: "File not found" } }];
  if (m === "GET") return u.searchParams.get("alt") === "media" ? [200, f.inhoud || Buffer.alloc(0)] : [200, metaVan(f)];
  if (m === "PATCH") {
    const b = JSON.parse(body.toString() || "{}");
    if (b.trashed !== undefined) f.trashed = !!b.trashed;
    if (b.name) f.name = b.name;
    if (b.appProperties) f.appProperties = { ...f.appProperties, ...b.appProperties };
    const bij = u.searchParams.get("addParents"), af = u.searchParams.get("removeParents");
    if (bij || af) f.parents = [...f.parents.filter(p => p !== af), ...(bij ? [bij] : [])];
    return [200, metaVan(f)];
  }
  return [400, {}];
}
const pdf = (tekst) => Buffer.from("%PDF-1.4\n% " + tekst + "\n%%EOF\n");

const browser = await pw.chromium.launch({ executablePath: chrome });
for (const host of ["test.tijdkompas.nl", "tk.test"]) {
  const live = host === "tk.test";
  console.log(`— ${live ? "live (onbekend adres = live)" : "test.tijdkompas.nl"}`);
  drive = new Map(); sessies = new Map(); nr = 0;
  const tk = maak({ name: "Tijdkompas", mimeType: MAPTYPE, parents: ["root"], appProperties: { tijdkompas: "map" } });
  const bm = maak({ name: "Bestanden", mimeType: MAPTYPE, parents: [tk], appProperties: { tijdkompas: "bestanden" } });
  const inMap = (bid, naam, inhoud) => maak({ name: naam, mimeType: "application/pdf", parents: [bm], appProperties: { tijdkompas: "bestand", bestand: bid } }, inhoud);
  const F1 = inMap("bbeide000001", "keuring.pdf", pdf("keuring uit je map"));
  const F2 = inMap("bmap00000001", "offerte.pdf", pdf("offerte uit je map"));
  const F3 = inMap("bschets00001", "schets.pdf", pdf("schets uit je map"));
  const KV = { "t1/bbeide000001": pdf("keuring bij Tijdkompas"), "t2/bschets00001": pdf("schets bij Tijdkompas"), "t3/boud00000001": pdf("oud bestand bij Tijdkompas") };
  const W = { weg: new Set() };   // weg: kopieën bij Tijdkompas die al weg zijn (HEAD/GET → 404)

  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  await alsIngelogdeBrowser(ctx);
  await ctx.addInitScript((g) => { try { localStorage.setItem("tk_verbindingen", JSON.stringify([g])); localStorage.setItem("tk_schilacc", JSON.stringify([g.id])); } catch {} }, G);
  const verzoeken = [];   // wat er (buiten de app zelf) gevraagd werd
  await ctx.route("**/*", async (r) => {
    const req = r.request(), u = new URL(req.url()), m = req.method();
    const cors = { "Access-Control-Allow-Origin": "https://" + host, "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, HEAD", "Access-Control-Expose-Headers": "Location", "Vary": "Origin" };
    if (u.host === WORKER) {
      if (m === "OPTIONS") return r.fulfill({ status: 204, headers: cors, body: "" });
      verzoeken.push(m + " worker" + u.pathname);
      if (u.pathname === "/versie") return r.fulfill({ status: 200, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ versie: 216, kan: ["ai-naar-bus", "bestand-cors"] }) });
      if (u.pathname === "/bestand/link") {
        const b = JSON.parse(req.postData() || "{}");
        return r.fulfill({ status: 200, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ url: `https://${WORKER}/bestand/${b.taak}/${b.id}?tot=${Date.now() + 1e6}&s=x` }) });
      }
      const g = u.pathname.match(/^\/bestand\/([^/]+)\/([^/]+)$/);
      if (g) {
        const k = g[1] + "/" + g[2], x = !W.weg.has(k) && KV[k];
        if (!x) return r.fulfill({ status: 404, headers: { ...cors, "Content-Type": "text/plain" }, body: m === "HEAD" ? "" : "Bestand bestaat niet (meer)" });
        // een tabblad dat de link opent krijgt tekst (de headless browser zou een pdf als download behandelen)
        return r.fulfill({ status: 200, headers: { ...cors, "Content-Type": req.isNavigationRequest() ? "text/plain" : "application/pdf" }, body: m === "HEAD" ? "" : x });
      }
      return r.fulfill({ status: 404, headers: { ...cors, "Content-Type": "application/json" }, body: "{}" });
    }
    if (u.host === "www.googleapis.com") {
      if (m === "OPTIONS") return r.fulfill({ status: 204, headers: cors, body: "" });
      verzoeken.push(m + " gapi" + u.pathname + (u.searchParams.get("alt") === "media" ? "?media" : ""));
      if (u.searchParams.get("upload_id")) { const s = sessies.get(u.searchParams.get("upload_id")); if (s) s.range = () => req.headers()["content-range"]; }
      const [status, x, kop = {}] = googleDrive(m, u, req.postDataBuffer() || Buffer.alloc(0));
      return r.fulfill({ status, headers: { ...cors, ...kop }, contentType: Buffer.isBuffer(x) ? "application/octet-stream" : typeof x === "string" ? "text/plain" : "application/json", body: Buffer.isBuffer(x) || typeof x === "string" ? x : JSON.stringify(x) });
    }
    if (u.host === "drive.google.com") { verzoeken.push("GET drive" + u.pathname); return r.fulfill({ status: 200, contentType: "text/html", body: "<title>Drive</title>Drive" }); }
    if (u.host === "oauth2.googleapis.com") return r.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    if (u.host !== host) return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  const app = await ctx.newPage();
  const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
  await app.goto(`https://${host}/#taken`); await app.waitForTimeout(1000);

  const geladen = await app.evaluate(async ({ g, f1, f2, f3 }) => {
    const drive = (fid) => "https://drive.google.com/file/d/" + fid + "/view";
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
      where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }), arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
      getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
      setDoc: async (r, o) => { store.set(r.path, { ...(store.get(r.path) || {}), ...o }); setTimeout(lever, 5); },
      updateDoc: async (r, o) => { const b = { ...(store.get(r.path) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(r.path, b); setTimeout(lever, 5); },
      deleteDoc: async (r) => { store.delete(r.path); },
      onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
      writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
        commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
          const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); }
          setTimeout(lever, 5); } }; },
    };
    const U = "uidMap", h = "a".repeat(32);
    const basis = (id, naam, extra = {}) => ({ id, naam, grootte: 40, type: "application/pdf", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z", ...extra });
    store.set("gebruikers/" + U, { instellingen: {}, koppelingen: [(({ token, verloopt, ...r }) => r)(g)], aiToegang: [{ id: "k".repeat(40), aid: "a1", naam: "Claude", toegang: [] }] });
    store.set("lijsten/L1", { naam: "Privé takenlijst", eigenaar: U, leden: [U], ledenInfo: {} });
    store.set("lijsten/L1/items/t1", { titel: "Boot keuren", type: "taak", status: "open", urgent: true, belangrijk: true, bestanden: [
      basis("bbeide000001", "keuring.pdf", { map: g.id, fid: f1, web: drive(f1), h }),                 // bij Tijdkompas én in je map (kv ontbreekt)
      basis("bmap00000001", "offerte.pdf", { map: g.id, fid: f2, web: drive(f2), h, kv: false }),      // alleen in je map
      basis("bweg00000001", "weg.pdf", { map: g.id, fid: "fweg", web: drive("fweg"), h, kv: false }),  // stond in je map, is daar helemaal weg
    ] });
    store.set("lijsten/L1/items/t2", { titel: "Schets voor Claude", type: "taak", status: "open", urgent: true, belangrijk: true,
      ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [{ van: "ik", t: "2026-12-10T10:00:00.000Z", tekst: "Maak een schets" }, { van: "ai", t: "2026-12-11T10:00:00.000Z", tekst: "Hier is de schets" }] },
      bestanden: [basis("bschets00001", "schets.pdf", { van: "ai", door: "Claude", tijd: "2026-12-11T10:00:01.000Z", map: g.id, fid: f3, web: drive(f3), h, kv: true })] });
    window.__tkStore = store; window.__tkLever = lever; window.__tkBasis = basis;
    const C = await import("/js/cloud.js");
    let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
    await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
    await cb({ uid: U, email: g.email, displayName: "Ik", emailVerified: true, providerData: [] });
    for (let i = 0; i < 40 && !C.cloudGeladen(); i++) await new Promise(z => setTimeout(z, 100));
    return C.cloudGeladen();
  }, { g: G, f1: F1, f2: F2, f3: F3 }).catch(e => "fout: " + e.message);
  if (geladen !== true) { fout("opzet: nagebootste cloud niet geladen: " + geladen); await ctx.close(); continue; }
  // wachten tot de eerste ronde 'bestanden naar je map' (vanzelf, na het laden) klaar is
  for (let i = 0; i < 40; i++) { if (await app.evaluate(async () => (await import("/js/bestanden.js")).bestandStand.laatst > 0)) break; await app.waitForTimeout(250); }

  const openTaak = async (tid) => {
    await app.keyboard.press("Escape"); await app.waitForTimeout(150);
    await app.evaluate(() => { location.hash = "#taken"; }); await app.waitForTimeout(500);
    const rij = app.locator(`.item[data-id="${tid}"] .ititel`).first();
    if (!(await rij.count())) return false;
    await rij.click(); await app.waitForTimeout(400); return true;
  };
  const plekRegel = (bid) => app.evaluate((bid) => document.querySelector(`dialog[open] .bestandrij button[data-bestandopen="${bid}"]:not([data-bestanddl])`)?.closest(".bestandrij")?.querySelector(".bestandplek")?.textContent || "", bid);
  const open = async (bid, wachtOp = /drive\.google\.com|workers\.dev/) => {
    const knop = app.locator(`dialog[open] button[data-bestandopen="${bid}"]:not([data-bestanddl])`).first();
    if (!(await knop.count())) return { fout: "geen knop voor " + bid };
    verzoeken.length = 0;
    const [tab] = await Promise.all([ctx.waitForEvent("page", { timeout: 5000 }).catch(() => null), knop.click()]);
    if (tab) await tab.waitForURL(wachtOp, { timeout: 8000 }).catch(() => {});
    await app.waitForTimeout(400);
    const url = !tab ? "(geen tabblad)" : tab.isClosed() ? "(dicht)" : tab.url(); if (tab && !tab.isClosed()) await tab.close();
    const toast = await app.evaluate(() => { const t = document.querySelector("#toast.aan"); return t ? { tekst: t.textContent, knoppen: [...t.querySelectorAll("button")].map(b => b.textContent) } : null; });
    return { url, verzoeken: [...verzoeken], toast };
  };
  const naarWorker = (v) => v.filter(x => / worker\/bestand/.test(x));

  if (!live) {
    // ---------- 1. bestand bij Tijdkompas én in je map ----------
    if (!(await openTaak("t1"))) { fout("opzet: taak t1 niet in Taken"); await ctx.close(); continue; }
    const regel1 = await plekRegel("bbeide000001");
    let r = await open("bbeide000001");
    if (r.url !== DRIVE(F1) || naarWorker(r.verzoeken).length) fout("1: niet uit je Drive, of toch de kopie bij Tijdkompas gevraagd: " + JSON.stringify(r));
    else if (!/oude kopie bij Tijdkompas/.test(regel1)) fout("1: regel bij het bestand ontbreekt: " + regel1);
    else ok("bij Tijdkompas én in je map → geopend in je Drive, zonder de Worker; regel: „" + regel1 + "”");

    // ---------- 2. downloaden ----------
    verzoeken.length = 0;
    const knopDl = app.locator('dialog[open] button[data-bestandopen="bmap00000001"][data-bestanddl]').first();
    const dl = await Promise.all([app.waitForEvent("download", { timeout: 6000 }), knopDl.click()]).then(([d]) => d).catch(e => null);
    const inhoud = dl ? fs.readFileSync(await dl.path()).toString() : "";
    if (!/offerte uit je map/.test(inhoud) || naarWorker(verzoeken).length) fout("2: downloaden niet uit je Drive: " + JSON.stringify({ inhoud, verzoeken }));
    else ok("⬇ downloaden → inhoud uit je Drive (" + dl.suggestedFilename() + "), zonder de Worker");

    // ---------- 5. helemaal weg uit je map ----------
    r = await open("bweg00000001", /drive\.google\.com|workers\.dev|about:blank#nooit/);
    if (r.url !== "(dicht)" || naarWorker(r.verzoeken).length || !/prullenbak van Google Drive/.test(r.toast?.tekst || "") || !r.toast.knoppen.includes("Prullenbak openen"))
      fout("5: weg uit je map: geen nette melding met 'Prullenbak openen' (of het tabblad bleef open): " + JSON.stringify(r));
    else ok("weg uit je map (geen kopie) → tabblad weer dicht, melding: " + r.toast.tekst.slice(0, 90) + "… [Prullenbak openen]");

    // ---------- 3. taak voor een AI-agent ----------
    if (!(await openTaak("t2"))) fout("opzet: taak t2 niet in Taken");
    else {
      const regel3 = await plekRegel("bschets00001");
      r = await open("bschets00001");
      if (r.url !== DRIVE(F3) || naarWorker(r.verzoeken).length) fout("3: AI-taak: niet uit je Drive: " + JSON.stringify(r));
      else if (!/kopie bij Tijdkompas voor de AI-agent/.test(regel3)) fout("3: regel 'kopie bij Tijdkompas voor de AI-agent' ontbreekt: " + regel3);
      else ok("AI-taak → geopend in je Drive; regel: „" + regel3 + "”");
      // de regel staat op een eigen regel: de bestandsnaam blijft leesbaar (1280 en 390 px)
      for (const breed of [1280, 390]) {
        await app.setViewportSize({ width: breed, height: 860 }); await app.waitForTimeout(300);
        const maat = await app.evaluate(() => [...document.querySelectorAll("dialog[open] .bestandrij")].map(r => ({ naam: r.querySelector(".linkknop")?.getBoundingClientRect().width || 0,
          plek: r.querySelector(".bestandplek")?.getBoundingClientRect() || null, rij: r.getBoundingClientRect() })));
        if (!maat.length || maat.some(m => m.naam < 40 || (m.plek && (m.plek.width < m.rij.width * 0.6 || m.plek.right > m.rij.right + 1))))
          fout(`9: ${breed} px: bestandsnaam onleesbaar of regel past niet: ` + JSON.stringify(maat.map(m => [Math.round(m.naam), m.plek && Math.round(m.plek.width), Math.round(m.rij.width)])));
        else ok(`${breed} px: bestandsnaam leesbaar, regel eronder over de hele breedte`);
        if (process.env.TK_SHOT) await app.evaluate(() => document.querySelector("dialog[open] .bestanden")?.scrollIntoView({ block: "center" }));
        if (process.env.TK_SHOT) await app.screenshot({ path: `${process.env.TK_SHOT}/alleen-map-${breed}.png` });
      }
      await app.setViewportSize({ width: 1280, height: 900 });
    }

    // ---------- 4. oud bestand, alleen bij Tijdkompas ----------
    await app.evaluate(() => { window.__tkStore.set("lijsten/L1/items/t3", { titel: "Oud bestand", type: "taak", status: "open", urgent: true, belangrijk: true,
      bestanden: [window.__tkBasis("boud00000001", "oud.pdf", { grootte: undefined })] }); window.__tkLever(); });
    await app.waitForTimeout(600);
    if (!(await openTaak("t3"))) fout("opzet: taak t3 niet in Taken");
    else {
      const regel4 = await plekRegel("boud00000001");
      r = await open("boud00000001");
      const nieuw = [...drive.values()].find(f => f.appProperties?.bestand === "boud00000001");
      const kv = naarWorker(r.verzoeken);
      if (!nieuw || r.url !== DRIVE(nieuw.id) || !/oud bestand bij Tijdkompas/.test(String(nieuw.inhoud))) fout("4: niet naar je Drive gekopieerd en daar geopend: " + JSON.stringify({ r, nieuw: nieuw?.id }));
      else if (kv.some(v => /^GET worker\/bestand\/t3\//.test(v)) && !r.verzoeken.some(v => /^PUT gapi\/upload/.test(v))) fout("4: kopie bij Tijdkompas gelezen zonder naar je Drive te schrijven: " + JSON.stringify(r.verzoeken));
      else if (!/nog niet in je map/.test(regel4)) fout("4: regel 'nog niet in je map' ontbreekt: " + regel4);
      else ok(`alleen bij Tijdkompas → ${kv.length ? "eerst naar je Drive gekopieerd (Worker alleen om te kopiëren)" : "al vanzelf in je Drive"}, dan geopend in je Drive${r.toast ? "; melding: " + r.toast.tekst : ""}`);
      const st = await app.evaluate(async () => { const { opslag } = await import("/js/data.js"); const b = opslag.d.taken.find(t => t.id === "t3")?.bestanden?.[0]; return { map: b?.map, fid: b?.fid, kv: b?.kv }; });
      if (!st.map || st.fid !== nieuw?.id || st.kv !== true) fout("4: plek niet in de taak gezet: " + JSON.stringify(st));
    }
    await app.keyboard.press("Escape"); await app.waitForTimeout(200);

    // ---------- 6. bekijk-tabblad ----------
    const bk = await ctx.newPage();
    await bk.goto(`https://${host}/bekijk.html?taak=t2`); await bk.waitForTimeout(1500);
    await bk.locator("#terug").click().catch(() => {}); await bk.waitForTimeout(300);
    const kb = bk.locator('#terugcitaat .bsinds button.linkknop');
    if (!(await kb.count())) fout("6: bekijk-tabblad: bestand van de agent niet klikbaar");
    else {
      verzoeken.length = 0;
      const [tab] = await Promise.all([ctx.waitForEvent("page", { timeout: 5000 }), kb.first().click()]);
      await tab.waitForURL(/drive\.google\.com|workers\.dev/, { timeout: 8000 }).catch(() => {});
      const url = tab.isClosed() ? "(dicht)" : tab.url(); if (!tab.isClosed()) await tab.close();
      if (url !== DRIVE(F3) || naarWorker(verzoeken).length) fout("6: bekijk-tabblad: niet uit je Drive: " + JSON.stringify({ url, verzoeken }));
      else ok("bekijk-tabblad: bestand van de agent → geopend in je Drive, zonder de Worker");
    }
    await bk.close();

    // ---------- 7. Instellingen ----------
    await app.evaluate(() => { localStorage.setItem("tk_instTab", JSON.stringify("koppelingen")); location.hash = "#instellingen"; }); await app.waitForTimeout(500);
    await app.locator('[data-actie="instTab"] button[data-w="koppelingen"]').first().click().catch(() => {});
    await app.waitForTimeout(800);
    const tekst = await app.evaluate(() => { const h = [...document.querySelectorAll("h4")].find(h => /Bestanden bij je taken/.test(h.textContent)); return h ? h.parentElement.innerText : ""; });
    if (!/Tijdkompas opent je bestanden alleen uit je map/.test(tekst) || /opent Tijdkompas die; je map is dan de reserve/.test(tekst)) fout("7: uitleg in Instellingen klopt niet: " + tekst.slice(0, 300));
    else ok("Instellingen → Je eigen opslag: 'Tijdkompas opent je bestanden alleen uit je map'");
  } else {
    // ---------- 8. live: nog de volgorde van v223; kopie weg → je Drive ----------
    if (!(await openTaak("t1"))) { fout("opzet: taak t1 niet in Taken"); await ctx.close(); continue; }
    let r = await open("bbeide000001");
    if (!/workers\.dev\/bestand\/t1\/bbeide000001/.test(r.url || "")) fout("8: live: niet eerst de kopie bij Tijdkompas: " + JSON.stringify(r));
    else ok("live: bestand bij Tijdkompas én in je map → de kopie bij Tijdkompas (zoals v223)");
    W.weg.add("t1/bbeide000001");
    r = await open("bbeide000001");
    if (r.url !== DRIVE(F1) || !r.verzoeken.includes("HEAD worker/bestand/t1/bbeide000001")) fout("8: live: kopie bij Tijdkompas weg → niet je Drive (of niet gekeken): " + JSON.stringify(r));
    else ok("live: kopie bij Tijdkompas al weg (Worker 404) → hetzelfde tabblad opent je Drive (v224: eerst even kijken)");
    if (await plekRegel("bbeide000001")) fout("8: live: regel bij het bestand (hoort alleen op test)");
  }
  if (pagFout.length) fout("fouten op de pagina: " + pagFout.join(" | "));
  await ctx.close();
}
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ bestanden-alleen-map-browser geslaagd");
process.exit(fouten.length ? 1 : 0);
