// Tijdkompas — browsertest (Playwright, lokaal; niet in Actions; serveert de repo zelf via page.route) v215: één map Tijdkompas.
// Google Drive wordt aan de Node-kant nagebootst (elke aanvraag duurt even, zoeken op naam loopt 500 ms achter), zodat
// twee tabbladen écht dezelfde Drive zien en de echte navigator.locks en localStorage van Chromium delen.
//  1. twee tabbladen doen tegelijk wat de welkomstbalk na 'Toestemming geven' doet (kopie + kluis) → één map, elk bestand één keer
//  2. de hele app opent met Brendans situatie (een map met LEESMIJ/overzicht/kopie en een lege, waar dit apparaat naar wees) →
//     de lege map gaat vanzelf naar de prullenbak, de bestanden blijven, en er verschijnt één melding "Dubbele map Tijdkompas opgeruimd"
// Met TK_ROOT=<map met de code van v214> draait deel 1 op die code en laat het twee mappen zien.
// Draai met:  cd tests && node schil-dubbel-browser.mjs
import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
const require = createRequire(import.meta.url);
const ROOT = process.env.TK_ROOT ? path.resolve(process.env.TK_ROOT) + "/" : new URL("..", import.meta.url).pathname;
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);
const wacht = (ms) => new Promise(r => setTimeout(r, ms));

// ---------- Google Drive (Node-kant) ----------
const MAPTYPE = "application/vnd.google-apps.folder";
const drive = new Map(), LAG = 500;
let nr = 0, tik = Date.parse("2026-12-13T09:00:00Z"), gewist = 0;
const stempel = () => new Date(tik += 1000).toISOString();
const maak = (staat, inhoud = "") => { const id = (staat.mimeType === MAPTYPE ? "m" : "f") + ++nr; const nu = stempel();
  drive.set(id, { id, staat: { trashed: false, createdTime: nu, modifiedTime: nu, ...staat }, vorig: null, sinds: Date.now(), inhoud }); return id; };
const wijzig = (f, w) => { f.vorig = { ...f.staat, parents: [...f.staat.parents] }; Object.assign(f.staat, w); f.sinds = Date.now(); };
const zoekStaat = (f) => Date.now() - f.sinds >= LAG ? f.staat : f.vorig;
const meta = (f) => ({ id: f.id, ...f.staat, parents: [...f.staat.parents] });
function googleDrive(m, u, body) {
  if (m === "DELETE") { gewist++; return [204, ""]; }
  const deel = u.pathname.split("/");
  if (u.pathname.startsWith("/upload/drive/v3/files")) {
    const id = deel[5];
    if (m === "PATCH") { const f = drive.get(id); if (!f) return [404, {}]; f.inhoud = body; wijzig(f, { modifiedTime: stempel() }); return [200, { id }]; }
    const delen = body.split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const md = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    return [200, { id: maak({ name: md.name, parents: md.parents, mimeType: "application/json" }, inhoud) }];
  }
  const id = deel[4];
  if (!id && m === "GET") {
    const qs = u.searchParams.get("q") || "", app = u.searchParams.get("spaces") === "appDataFolder";
    const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes(`mimeType='${MAPTYPE}'`);
    const r = [...drive.values()].map(f => ({ f, s: zoekStaat(f) })).filter(({ s }) => s && !s.trashed
      && (app ? s.parents.includes("appDataFolder") : !s.parents.includes("appDataFolder")) && (!naam || s.name === naam) && (!ouder || s.parents.includes(ouder)) && (!map || s.mimeType === MAPTYPE));
    r.sort((a, b) => a.s.createdTime.localeCompare(b.s.createdTime));
    return [200, { files: r.map(({ f, s }) => ({ id: f.id, name: s.name, mimeType: s.mimeType, createdTime: s.createdTime, modifiedTime: s.modifiedTime })) }];
  }
  if (!id && m === "POST") { const b = JSON.parse(body); return [200, { id: maak({ name: b.name, parents: b.parents, mimeType: b.mimeType }) }]; }
  const f = drive.get(id); if (!f) return [404, { error: "niet gevonden" }];
  if (m === "GET") return [200, u.searchParams.get("alt") === "media" ? f.inhoud : meta(f)];
  if (m === "PATCH") {
    const b = JSON.parse(body || "{}"), w = {};
    if (b.trashed !== undefined) w.trashed = !!b.trashed;
    if (b.name) w.name = b.name;
    const bij = u.searchParams.get("addParents"), af = u.searchParams.get("removeParents");
    if (bij || af) w.parents = [...f.staat.parents.filter(p => p !== af), ...(bij ? [bij] : [])];
    wijzig(f, w); return [200, meta(f)];
  }
  return [400, {}];
}
const levend = () => [...drive.values()].filter(f => f.staat.mimeType === MAPTYPE && f.staat.name === "Tijdkompas" && !f.staat.trashed);
const namen = (map) => [...drive.values()].filter(f => f.staat.parents.includes(map) && !f.staat.trashed).map(f => f.staat.name).sort();

const browser = await pw.chromium.launch({ executablePath: chrome });
async function nieuweContext() {
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  await alsIngelogdeBrowser(ctx);
  await ctx.route("**/*", async (r) => {
    const q = r.request(), u = new URL(q.url()), cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE", "access-control-expose-headers": "*" };
    if (u.host === "www.googleapis.com") {
      if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors, body: "" });
      await wacht(25);
      const [status, x] = googleDrive(q.method(), u, q.postData() || "");
      return r.fulfill({ status, headers: cors, contentType: typeof x === "string" ? "text/plain" : "application/json", body: typeof x === "string" ? x : JSON.stringify(x) });
    }
    if (u.host !== "tk.test") return r.abort();
    if (u.pathname === "/leeg.html") return r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>leeg</title>" });
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  return ctx;
}
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken", "schijf"], token: "nep", verloopt: Date.now() + 24 * 3600e3 };
const zetOpslag = (extra = {}) => ({ tk_verbindingen: JSON.stringify([G]), tk_schilacc: JSON.stringify([G.id]), ...extra });

// ---------- 1. twee tabbladen tegelijk ----------
console.log("1  twee tabbladen doen tegelijk wat 'Toestemming geven' doet (kopie + kluis)");
{
  const ctx = await nieuweContext();
  const tabs = [await ctx.newPage(), await ctx.newPage()];
  const pagFout = [];
  for (const t of tabs) t.on("pageerror", e => pagFout.push(e.message));
  await tabs[0].goto("https://tk.test/leeg.html");
  await tabs[0].evaluate((o) => { for (const [k, w] of Object.entries(o)) localStorage.setItem(k, w); }, zetOpslag());
  await tabs[1].goto("https://tk.test/leeg.html");
  const klaar = await Promise.all(tabs.map(t => t.evaluate(async () => {
    const { opslag } = await import("/js/data.js");
    opslag.d.demo = false;
    opslag.d.overzichten = [{ id: "A", naam: "Privé", kleur: "#0a0", icoon: "🏠" }];
    opslag.d.taken = [{ id: "t1", type: "taak", titel: "Taak", overzicht: "A", status: "open" }]; opslag.d.projecten = [];
    window.S = await import("/js/schil.js"); window.K = await import("/js/kluis.js");
    return !!navigator.locks && window.S.schilVerbindingen().length;
  })));
  if (klaar.some(x => !x)) fout("1: opzet: geen navigator.locks of geen map-koppeling in een tabblad");
  const start = Date.now() + 300;
  await Promise.all(tabs.map(t => t.evaluate(async (start) => {
    await new Promise(r => setTimeout(r, Math.max(0, start - Date.now())));
    await Promise.all([window.S.kopieerAlles({ altijd: true }), window.K.kluisStart()]);
  }, start)));
  const l = levend();
  if (l.length !== 1) fout(`1: ${l.length} mappen (${l.map(m => namen(m.id).length + " bestanden").join(", ")})`);
  else if (namen(l[0].id).join("|") !== "LEESMIJ.txt|Tijdkompas-overzicht.txt|tijdkompas-kopie.json") fout("1: bestanden: " + namen(l[0].id));
  else ok("één map, elk bestand één keer, met twee tabbladen tegelijk");
  if (pagFout.length) fout("1: fouten op de pagina: " + pagFout.join(" | "));
  await ctx.close();
}
if (process.env.TK_ROOT) { await browser.close(); console.log(fouten.length ? "✗ (verwacht met de oude code)" : "geen dubbele map"); process.exit(fouten.length ? 1 : 0); }

// ---------- 2. de hele app met Brendans situatie ----------
console.log("2  de app opent met een map met 3 bestanden en een lege");
{
  drive.clear();
  const leeg = maak({ name: "Tijdkompas", parents: ["root"], mimeType: MAPTYPE });
  const vol = maak({ name: "Tijdkompas", parents: ["root"], mimeType: MAPTYPE });
  const inh = { "LEESMIJ.txt": "leesmij", "Tijdkompas-overzicht.txt": "overzicht", "tijdkompas-kopie.json": "{\"app\":\"tijdkompas\"}" };
  for (const [n, t] of Object.entries(inh)) maak({ name: n, parents: [vol], mimeType: "text/plain" }, t);
  await wacht(LAG + 50);
  const ctx = await nieuweContext();
  await ctx.addInitScript((o) => { if (!sessionStorage.getItem("tk_testgezet")) { for (const [k, w] of Object.entries(o)) localStorage.setItem(k, w); sessionStorage.setItem("tk_testgezet", "1"); } },
    zetOpslag({ tk_schil: JSON.stringify({ [G.id]: { map: leeg } }) }));
  const app = await ctx.newPage();
  const pagFout = [];
  app.on("pageerror", e => pagFout.push(e.message));
  await app.goto("https://tk.test/index.html");
  let toasts = [];
  for (let i = 0; i < 40 && !drive.get(leeg).staat.trashed; i++) await wacht(250);
  await wacht(1500);
  toasts = await app.evaluate(() => [...document.querySelectorAll(".toast, #toast, [class*=toast]")].map(e => e.textContent.trim()).filter(Boolean));
  if (!drive.get(leeg).staat.trashed) fout("2: de lege map is niet naar de prullenbak gegaan");
  if (drive.get(vol).staat.trashed || namen(vol).join("|") !== Object.keys(inh).sort().join("|")) fout("2: de map met bestanden is aangetast: " + namen(vol));
  for (const [n, t] of Object.entries(inh)) if (![...drive.values()].some(f => f.staat.parents.includes(vol) && f.staat.name === n && f.inhoud === t)) fout("2: " + n + " veranderd");
  const hersteld = toasts.filter(t => /Dubbele map Tijdkompas opgeruimd/.test(t));
  if (hersteld.length !== 1) fout("2: melding niet (één keer) getoond: " + JSON.stringify(toasts));
  if (levend().length !== 1) fout("2: aantal mappen: " + levend().length);
  if (pagFout.length) fout("2: fouten op de pagina: " + pagFout.join(" | "));
  if (!fouten.some(x => x.startsWith("2:"))) ok("lege map vanzelf in de prullenbak, bestanden ongemoeid, melding: " + hersteld[0]);
  await app.screenshot({ path: path.join(process.env.TK_SCHERM || "/tmp", "schil-dubbel-app.png") }).catch(() => {});
  await ctx.close();
}
if (gewist) fout(`er is ${gewist} keer iets definitief gewist`);
await browser.close();
console.log(fouten.length ? "✗ schil-dubbel-browsertest MISLUKT" : "✓ schil-dubbel-browsertest geslaagd");
process.exit(fouten.length ? 1 : 0);
