// Tijdkompas — browsertest (lokaal, niet in Actions) van het updatekanaal (v210) met een échte service worker.
// Een kopie van de repo wordt geserveerd als https://testbv.tijdkompas.nl:<poort> (eigen certificaat via openssl; Chrome: adres naar
// 127.0.0.1 en certificaatfouten negeren; Playwright-routes gelden niet voor de service worker, daarom een echte server),
// zodat de app het beheerde kanaal 'handmatig' van testbv gebruikt. Daarna zetten we 'op de server' een nieuwe versie neer en kijken:
//  - de app blijft op de oude versie (ook na herladen), met de balk "Update naar vX beschikbaar" en de wijzigingen
//  - Bijwerken maakt eerst een herstelpunt "vóór update" en laadt dan de nieuwe versie
//  - Instellingen → Overig → Updates toont de versie, het kanaal en het herstelpunt om terug te zetten (op 1280 en 390 px)
// Draai met:  cd tests && node update-browser.mjs   (TK_SHOTS=<map> voor schermafbeeldingen)
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import os from "os";
import path from "path";
import https from "https";
import { execFileSync } from "child_process";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);

// kopie van de app (zonder tests/tools/node_modules) die we als 'server' kunnen veranderen
const MAP = fs.mkdtempSync(path.join(process.env.TK_TMP || os.tmpdir(), "tk-update-"));
for (const n of fs.readdirSync(ROOT)) if (!["tests", "tools", "node_modules", ".git", "worker"].includes(n)) fs.cpSync(path.join(ROOT, n), path.join(MAP, n), { recursive: true });
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", MAP + "/key.pem", "-out", MAP + "/cert.pem", "-days", "2", "-subj", "/CN=testbv.tijdkompas.nl", "-addext", "subjectAltName=DNS:testbv.tijdkompas.nl"], { stdio: "ignore" });
const server = https.createServer({ key: fs.readFileSync(MAP + "/key.pem"), cert: fs.readFileSync(MAP + "/cert.pem") }, (q, r) => {
  const u = new URL(q.url, "http://x");
  const p = path.join(MAP, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
  if (!p.startsWith(MAP) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPE[path.extname(p)] || "application/octet-stream", "cache-control": "no-cache" }); r.end(fs.readFileSync(p));
});
await new Promise(k => server.listen(0, "127.0.0.1", k));
const POORT = server.address().port, HOST = `testbv.tijdkompas.nl:${POORT}`, URLBASIS = `https://${HOST}/`;
const swNu = fs.readFileSync(path.join(MAP, "sw.js"), "utf8"), NU = +swNu.match(/tijdkompas-v(\d+)/)[1], NIEUW = NU + 1;

const browser = await pw.chromium.launch({ executablePath: chrome, args: ["--host-resolver-rules=MAP testbv.tijdkompas.nl 127.0.0.1", "--ignore-certificate-errors"] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
  await alsIngelogdeBrowser(ctx);
  await ctx.route("**/*", (r) => new URL(r.request().url()).host === HOST ? r.continue() : r.abort());   // niets naar buiten (Firebase e.d.)
  const app = await ctx.newPage();
  const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
  await app.goto(URLBASIS + "#vandaag"); await app.waitForTimeout(800);
  await app.evaluate(async () => {
    const m = await import("/js/data.js");
    m.opslag.d.demo = false;   // eigen gegevens (geen voorbeelddata): daar hoort een herstelpunt bij
    for (const t of ["Offerte sturen", "Rapport lezen", "Bellen met Jan"]) m.opslag.d.taken.push(m.nieuweTaak({ titel: t, overzicht: m.opslag.d.overzichten[0]?.id }));
    m.bewaar();
    await navigator.serviceWorker.ready;
  });
  await app.reload(); await app.waitForTimeout(1500);
  const swAan = await app.evaluate(() => !!navigator.serviceWorker.controller);
  if (!swAan) fout("service worker niet actief op testbv");
  const label = () => app.locator("#versieLabel").textContent();
  if ((await label()).trim() !== "v" + NU) fout(`versielabel ${await label()} i.p.v. v${NU}`); else ok(`testbv draait v${NU} via de service worker`);
  if (await app.locator("#updatebalk").count()) fout("updatebalk zonder update");

  // 'op de server' een nieuwe versie
  fs.writeFileSync(path.join(MAP, "sw.js"), swNu.replace(`tijdkompas-v${NU}`, `tijdkompas-v${NIEUW}`));
  fs.appendFileSync(path.join(MAP, "js/app.js"), `\n// merk-v${NIEUW}\n`);
  const vj = JSON.parse(fs.readFileSync(path.join(MAP, "versies.json"), "utf8"));
  vj.versies.unshift({ v: NIEUW, datum: "2026-12-13", wijzigingen: ["Proefwijziging voor de browsertest"] });
  fs.writeFileSync(path.join(MAP, "versies.json"), JSON.stringify(vj));
  await app.evaluate(async () => { const u = await import("/js/update.js"); await u.controleerUpdate({ zoek: true }); });
  await app.waitForTimeout(2500);
  await app.evaluate(async () => { const u = await import("/js/update.js"); await u.controleerUpdate(); });
  await app.waitForTimeout(500);
  const balk = app.locator("#updatebalk");
  if (!(await balk.count()) || !(await balk.textContent()).includes(`Update naar v${NIEUW} beschikbaar`)) fout("geen balk 'Update naar v" + NIEUW + " beschikbaar': " + (await balk.count() ? await balk.textContent() : "(geen balk)"));
  else ok(`balk: 'Update naar v${NIEUW} beschikbaar'`);
  const oudApp = () => app.evaluate(() => fetch("js/app.js").then(r => r.text()).then(t => t.includes("merk-v")));
  if (await oudApp()) fout("app.js van de nieuwe versie al in gebruik vóór Bijwerken");
  await app.reload(); await app.waitForTimeout(2500);
  if (await oudApp() || (await label()).trim().startsWith("v" + NIEUW)) fout("na herladen al op de nieuwe versie (zonder Bijwerken)");
  else ok(`na herladen nog steeds v${NU} (label '${(await label()).trim()}')`);
  if (!(await app.locator("#updatebalk").count())) fout("balk weg na herladen");
  await app.locator("#updatebalk [data-update=wat]").click(); await app.waitForTimeout(600);
  const wat = await app.locator("#updatebalk .updatewat").textContent();
  if (!wat.includes("Proefwijziging voor de browsertest") || !wat.includes("herstelpunt")) fout("'Wat verandert er?' zonder wijzigingen/uitleg: " + wat.slice(0, 200)); else ok("'Wat verandert er?' toont de wijzigingen uit versies.json en de uitleg over het herstelpunt");
  if (process.env.TK_SHOTS) await app.screenshot({ path: `${process.env.TK_SHOTS}/tk-update-balk.png` });
  // Later: balk weg tot de volgende start
  await app.locator("#updatebalk [data-update=later]").click();
  if (await app.locator("#updatebalk").count()) fout("Later: balk blijft staan");
  await app.reload(); await app.waitForTimeout(2500);
  if (!(await app.locator("#updatebalk").count())) fout("na Later + herladen geen balk meer");
  // Bijwerken
  await Promise.all([app.waitForEvent("load", { timeout: 15000 }), app.locator("#updatebalk [data-update=bij]").click()]);
  await app.waitForTimeout(2500);
  if (!(await oudApp()) || (await label()).trim() !== "v" + NIEUW) fout(`na Bijwerken niet op v${NIEUW} (label '${(await label()).trim()}')`);
  else ok(`Bijwerken: daarna v${NIEUW}`);
  if (await app.locator("#updatebalk").count()) fout("balk staat er nog na Bijwerken");
  const hp = await app.evaluate(() => new Promise(k => { const r = indexedDB.open("tijdkompas_herstel"); r.onupgradeneeded = () => r.result.createObjectStore("punten", { keyPath: "t" }); r.onsuccess = () => { const q = r.result.transaction("punten").objectStore("punten").getAll(); q.onsuccess = () => k(q.result.map(h => ({ reden: h.reden, update: h.update, n: h.n }))); }; r.onerror = () => k([]); }));
  const nTaken = await app.evaluate(async () => (await import("/js/data.js")).opslag.d.taken.length);
  const vh = hp.find(h => h.update?.naar === "v" + NIEUW);
  if (!vh || vh.reden !== `vóór update naar v${NIEUW}` || vh.update.van !== "v" + NU || vh.n < 3) fout(`geen herstelpunt 'vóór update' met de taken (nu ${nTaken} taken): ` + JSON.stringify(hp));
  else ok(`herstelpunt '${vh.reden}' (toen v${NU}, ${vh.n} taken) vóór het bijwerken`);
  // Instellingen → Overig → Updates
  for (const breed of [1280, 390]) {
    await app.setViewportSize({ width: breed, height: 900 });
    await app.goto(URLBASIS + "#instellingen"); await app.waitForTimeout(1200);
    await app.locator('[data-actie=instTab] [data-w=overig]').click(); await app.waitForTimeout(800);
    if (process.env.TK_SHOTS) await app.screenshot({ path: `${process.env.TK_SHOTS}/tk-update-inst-${breed}-heel.png` }).catch(() => {});
    const kop = app.locator("#updates");
    if (!(await kop.count())) { fout(`${breed}px: geen kop Updates in Instellingen`); continue; }
    const blok = await app.evaluate(() => { const k = document.querySelector("#updates"); let t = ""; for (let e = k.nextElementSibling; e && e.tagName !== "H3" && !e.matches("p.hint:last-child"); e = e.nextElementSibling) t += e.textContent + "\n"; return t; });
    if (!(await app.locator("details.updateterug").evaluate(d => d.open))) await app.locator("details.updateterug summary").click();
    const rij = app.locator("details.updateterug [data-actie=herstelpunt][data-soort=alles]");
    if (!blok.includes(`v${NIEUW}`) || !/Handmatig/.test(blok) || !(await rij.count()) || !/niet de app/.test(blok)) fout(`${breed}px: Updates-blok onvolledig: ${blok.slice(0, 300)}`);
    else {
      const b = await rij.first().boundingBox();
      if (!b || b.x < 0 || b.x + b.width > breed) fout(`${breed}px: knop Terugzetten buiten beeld`);
      else ok(`${breed}px: Instellingen → Updates: versie, kanaal (handmatig), uitleg en ⏪ Terugzetten van het herstelpunt`);
    }
    if (process.env.TK_SHOTS) { await app.evaluate(() => document.querySelector("#updates").scrollIntoView()); await app.screenshot({ path: `${process.env.TK_SHOTS}/tk-update-inst-${breed}.png` }).catch(() => {}); }
  }
  // Terugzetten via het herstelpunt (bevestigen)
  app.on("dialog", d => d.accept());
  await app.evaluate(async () => { const m = await import("/js/data.js"); m.opslag.d.taken.push(m.nieuweTaak({ titel: "Na de update erbij" })); m.bewaar(); });
  await app.locator("details.updateterug [data-actie=herstelpunt][data-soort=alles]").first().click(); await app.waitForTimeout(800);
  const titels = await app.evaluate(async () => (await import("/js/data.js")).opslag.d.taken.map(t => t.titel));
  if (titels.includes("Na de update erbij") || !titels.includes("Offerte sturen")) fout("terugzetten van het herstelpunt werkte niet: " + titels.join(", "));
  else ok("⏪ Terugzetten: gegevens terug naar vóór de update");
  if (pagFout.length) fout("paginafouten: " + [...new Set(pagFout)].join(" | "));
  await ctx.close();
} finally { await browser.close(); server.close(); fs.rmSync(MAP, { recursive: true, force: true }); }
console.log(fouten.length ? `\n✗ ${fouten.length} fout(en)` : "\n✓ update-browsertest geslaagd");
process.exit(fouten.length ? 1 : 0);
