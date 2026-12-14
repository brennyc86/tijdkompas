// Tijdkompas — browsertest (Playwright, lokaal; niet in Actions; serveert de repo zelf via ctx.route) van v223 in de echte app:
//  - een bestand dat (ook) bij Tijdkompas staat opent uit de kopie bij Tijdkompas (Worker tijdkompas-agenda), niet uit je Drive;
//  - lukt de kopie bij Tijdkompas niet (Worker geeft een fout), dan opent hetzelfde tabblad het bestand in je Drive (terugval);
//  - een bestand dat alleen in je map staat opent in je Drive, zonder de Worker te vragen;
//  - Instellingen → Agenda's & accounts → Je eigen opslag: op live (hier https://tk.test) geen knop 'Kopieën bij Tijdkompas weghalen',
//    op test.tijdkompas.nl wel (uitgeschakeld, met uitleg), zolang tk_testopruimen niet aan staat.
// Inlog, Firestore, Google Drive en de Worker zijn nagebootst. Draai met:  cd tests && node bestanden-bron-browser.mjs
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
const WORKER = "tijdkompas-agenda.brennycc86.workers.dev";
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken"], token: "tok", verloopt: Date.now() + 24 * 3600e3 };
const DRIVE = (fid) => `https://drive.google.com/file/d/${fid}/view`;

const browser = await pw.chromium.launch({ executablePath: chrome });
for (const host of ["tk.test", "test.tijdkompas.nl"]) {
  const live = host === "tk.test";
  console.log(`— ${live ? "live (onbekend adres = live)" : "test.tijdkompas.nl"}`);
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
  await alsIngelogdeBrowser(ctx);
  await ctx.addInitScript((g) => { try { localStorage.setItem("tk_verbindingen", JSON.stringify([g])); localStorage.setItem("tk_schilacc", JSON.stringify([g.id])); } catch {} }, G);
  const verzoeken = [];   // wat er (buiten de app zelf) gevraagd werd
  const W = { link: "goed" };
  await ctx.route("**/*", async (r) => {
    const req = r.request(), u = new URL(req.url());
    const cors = { "Access-Control-Allow-Origin": "https://" + host, "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET, POST", "Vary": "Origin" };
    if (u.host === WORKER) {
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors, body: "" });
      verzoeken.push(req.method() + " worker" + u.pathname);
      if (u.pathname === "/versie") return r.fulfill({ status: 200, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ versie: 216, kan: ["ai-naar-bus", "bestand-cors"] }) });
      if (u.pathname === "/bestand/link") {
        if (W.link !== "goed") return r.fulfill({ status: 500, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ fout: "KV even niet bereikbaar" }) });
        const b = JSON.parse(req.postData() || "{}");
        return r.fulfill({ status: 200, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ url: `https://${WORKER}/bestand/${b.taak}/${b.id}?tot=${Date.now() + 1e6}&s=x` }) });
      }
      if (/^\/bestand\/[^/]+\/[^/]+$/.test(u.pathname)) return r.fulfill({ status: 200, headers: { ...cors, "Content-Type": "text/plain" }, body: "kopie bij Tijdkompas" });
      return r.fulfill({ status: 404, headers: { ...cors, "Content-Type": "application/json" }, body: "{}" });
    }
    if (u.host === "drive.google.com") { verzoeken.push("GET drive" + u.pathname); return r.fulfill({ status: 200, contentType: "text/html", body: "<title>Drive</title>Drive" }); }
    if (u.host === "www.googleapis.com" || u.host === "oauth2.googleapis.com") return r.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    if (u.host !== host) return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  const app = await ctx.newPage();
  const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
  await app.goto(`https://${host}/#taken`); await app.waitForTimeout(1000);

  const geladen = await app.evaluate(async ({ g }) => {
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
      updateDoc: async () => {}, deleteDoc: async (r) => { store.delete(r.path); },
      onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
      writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
        commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
          const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); }
          setTimeout(lever, 5); } }; },
    };
    const U = "uidBron", h = "a".repeat(32);
    const basis = (id, naam) => ({ id, naam, grootte: 1200, type: "application/pdf", van: "ik", door: "", tijd: "2026-12-01T10:00:00.000Z" });
    store.set("gebruikers/" + U, { instellingen: {}, koppelingen: [(({ token, verloopt, ...r }) => r)(g)] });
    store.set("lijsten/L1", { naam: "Privé takenlijst", eigenaar: U, leden: [U], ledenInfo: {} });
    store.set("lijsten/L1/items/t1", { titel: "Boot keuren", type: "taak", status: "open", urgent: true, belangrijk: true, bestanden: [
      { ...basis("bbeide000001", "keuring.pdf"), map: g.id, fid: "f1", web: drive("f1"), h },                 // bij Tijdkompas én in je map (kv ontbreekt)
      { ...basis("bmap00000001", "offerte.pdf"), map: g.id, fid: "f2", web: drive("f2"), h, kv: false },     // alleen in je map
    ] });
    window.__tkStore = store; window.__tkLever = lever;
    const C = await import("/js/cloud.js");
    let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
    await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
    await cb({ uid: U, email: g.email, displayName: "Ik", emailVerified: true, providerData: [] });
    for (let i = 0; i < 40 && !C.cloudGeladen(); i++) await new Promise(z => setTimeout(z, 100));
    return C.cloudGeladen();
  }, { g: G }).catch(e => "fout: " + e.message);
  if (geladen !== true) { fout("opzet: nagebootste cloud niet geladen: " + geladen); await ctx.close(); continue; }

  // ---------- openen ----------
  await app.evaluate(() => { location.hash = "#taken"; }); await app.waitForTimeout(600);
  const rij = app.locator('.item[data-id="t1"] .ititel').first();
  if (!(await rij.count())) { fout("opzet: taak niet in Taken"); await ctx.close(); continue; }
  await rij.click(); await app.waitForTimeout(400);
  const open = async (bid) => {
    const knop = app.locator(`dialog[open] button[data-bestandopen="${bid}"]:not([data-bestanddl])`).first();
    if (!(await knop.count())) return { fout: "geen knop voor " + bid };
    verzoeken.length = 0;
    const [tab] = await Promise.all([ctx.waitForEvent("page", { timeout: 5000 }), knop.click()]);
    await tab.waitForURL(/workers\.dev|drive\.google\.com/, { timeout: 5000 }).catch(() => {});
    await app.waitForTimeout(300);
    const url = tab.url(); await tab.close();
    return { url, verzoeken: [...verzoeken] };
  };
  if (live) {
    let r = await open("bbeide000001");
    if (!/workers\.dev\/bestand\/t1\/bbeide000001/.test(r.url || "") || r.verzoeken.some(v => v.includes("drive"))) fout("bij Tijdkompas + in je map: niet uit de kopie bij Tijdkompas geopend: " + JSON.stringify(r));
    else ok("bestand bij Tijdkompas én in je map → geopend uit de kopie bij Tijdkompas (" + r.url.split("?")[0] + ")");
    W.link = "fout";
    r = await open("bbeide000001");
    if (r.url !== DRIVE("f1") || !r.verzoeken.includes("POST worker/bestand/link")) fout("kopie bij Tijdkompas lukt niet: geen terugval naar je Drive: " + JSON.stringify(r));
    else ok("kopie bij Tijdkompas lukt niet → hetzelfde tabblad opent het bestand in je Drive (terugval)");
    W.link = "goed";
    r = await open("bmap00000001");
    if (r.url !== DRIVE("f2") || r.verzoeken.some(v => v.includes("/bestand"))) fout("alleen in je map: niet in je Drive geopend, of toch de Worker gevraagd: " + JSON.stringify(r));
    else ok("alleen in je map → geopend in je Drive, zonder de Worker");
  }
  await app.keyboard.press("Escape"); await app.waitForTimeout(200);

  // ---------- Instellingen → Agenda's & accounts → Je eigen opslag ----------
  await app.evaluate(async () => { localStorage.setItem("tk_instTab", JSON.stringify("koppelingen")); });
  await app.evaluate(() => { location.hash = "#instellingen"; }); await app.waitForTimeout(400);
  await app.locator('[data-actie="instTab"] button[data-w="koppelingen"]').first().click().catch(() => {});
  await app.waitForTimeout(800);
  const st = await app.evaluate(() => {
    const k = document.querySelector('[data-actie="bestandenOpruimen"]');
    const blok = [...document.querySelectorAll("h4")].find(h => /Bestanden bij je taken/.test(h.textContent));
    const tekst = blok ? blok.parentElement.innerText : "";
    return { knop: !!k, uit: !!k?.disabled, blok: !!blok, voorlopig: /Die kopie blijft voorlopig staan/.test(tekst), opent: /opent Tijdkompas die; je map is dan de reserve/.test(tekst), hint: /Op de testomgeving niet/.test(tekst) };
  });
  if (!st.blok) fout("blok 'Bestanden bij je taken' niet gevonden in Je eigen opslag");
  else if (live) {
    if (st.knop) fout("live: knop 'Kopieën bij Tijdkompas weghalen' staat er");
    else if (!st.voorlopig || !st.opent) fout("live: uitleg ontbreekt: " + JSON.stringify(st));
    else ok("live: geen knop 'Kopieën bij Tijdkompas weghalen'; uitleg: kopie bij Tijdkompas opent, je map is de reserve, kopie blijft voorlopig staan");
  } else {
    if (!st.knop || !st.uit || !st.hint) fout("test: knop niet uitgeschakeld met uitleg: " + JSON.stringify(st));
    else ok("test: knop staat er, uitgeschakeld, met uitleg (alleen met tk_testopruimen)");
  }
  if (pagFout.length) fout("fouten op de pagina: " + pagFout.join(" | "));
  await ctx.close();
}
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ bestanden-bron-browser geslaagd");
process.exit(fouten.length ? 1 : 0);
