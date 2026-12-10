// Tijdkompas — browsertest (lokaal, niet in Actions) van de dagknoppen boven 'Vandaag in je agenda' (v191).
// Vandaag staat precies in het midden en verschuift niet bij 3, 4 (links of rechts doorspoelen) of 5 knoppen; ◀ en ▶ staan er
// direct naast; alles past ook op 390 px. De 4/5-knopstanden maken we na met dezelfde knop als de app ('◀◀ MA 14-12'), omdat
// de demodata niet elke stand heeft; wanneer de app doorspoelknoppen toont, test vandaag-agenda.mjs.
// Draai met:  cd tests && node vandaag-nav.mjs
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);

const browser = await pw.chromium.launch({ executablePath: chrome });
for (const breed of [1280, 390, 360]) {
  console.log(`— ${breed}px`);
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: breed, height: 900 }, ...(breed < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await alsIngelogdeBrowser(ctx);
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  const app = await ctx.newPage();
  const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
  await app.goto("https://tk.test/#vandaag"); await app.waitForTimeout(800);
  await app.evaluate(async () => { const m = await import("/js/data.js"); m.opslag.demo(); m.bewaar(); });
  await app.reload(); await app.waitForTimeout(1200);
  if (!(await app.locator(".vdnav").count())) { fout("geen dagknoppen op Vandaag"); await ctx.close(); continue; }
  const stand = (welke) => app.evaluate((welke) => {
    const nav = document.querySelector(".vdnav"), l = nav.querySelector(".vdnavl"), r = nav.querySelector(".vdnavr");
    nav.querySelectorAll(".vdspoel").forEach(b => b.remove());
    const knop = (w, html) => { const b = document.createElement("button"); b.type = "button"; b.className = "knop vdspoel"; b.dataset.w = w; b.innerHTML = html; return b; };
    if (welke.includes("l")) l.prepend(knop("-3", '<span class="vdpijl2" aria-hidden="true">◀◀</span> WO 09-12'));
    if (welke.includes("r")) r.append(knop("3", 'MA 14-12 <span class="vdpijl2" aria-hidden="true">▶▶</span>'));
    const n = nav.getBoundingClientRect(), v = nav.querySelector(".vdnu").getBoundingClientRect();
    const knoppen = [...nav.querySelectorAll(".knop")].map(b => b.getBoundingClientRect());
    const vorige = nav.querySelector("[data-w='-1']").getBoundingClientRect(), volgende = nav.querySelector("[data-w='1']").getBoundingClientRect();
    return { aantal: knoppen.length, midden: v.left + v.width / 2, navMidden: n.left + n.width / 2, vorige: vorige.left, volgende: volgende.left,
             navB: Math.round(n.width), kb: knoppen.map(k => Math.round(k.width)), binnen: knoppen.every(k => k.left >= n.left - 0.5 && k.right <= n.right + 0.5 && k.left >= 0 && k.right <= innerWidth), eenRij: knoppen.every(k => Math.abs(k.top - knoppen[0].top) < 3),
             overlap: knoppen.some((a, i) => knoppen.some((b, j) => i < j && a.left < b.right - 0.5 && b.left < a.right - 0.5)) };
  }, welke);
  const standen = {};
  for (const welke of ["", "l", "r", "lr"]) standen[welke || "-"] = await stand(welke);
  const s = Object.values(standen);
  if (s.map(x => x.aantal).join(",") !== "3,4,4,5") fout("standen niet 3/4/4/5 knoppen: " + JSON.stringify(s.map(x => x.aantal)));
  if (s.some(x => Math.abs(x.midden - x.navMidden) > 0.75)) fout("Vandaag niet precies in het midden: " + JSON.stringify(s.map(x => [x.midden, x.navMidden])));
  else if (s.some(x => Math.abs(x.midden - s[0].midden) > 0.5 || Math.abs(x.vorige - s[0].vorige) > 0.5 || Math.abs(x.volgende - s[0].volgende) > 0.5)) fout("knoppen verschuiven bij 3/4/5 knoppen: " + JSON.stringify(s));
  else ok("Vandaag precies in het midden; Vandaag, ◀ en ▶ verschuiven niet bij 3, 4 (links of rechts) of 5 knoppen");
  if (s.some(x => !x.binnen || !x.eenRij || x.overlap)) fout("knoppen passen niet in één rij binnen beeld: " + JSON.stringify(s.map(x => ({ binnen: x.binnen, rij: x.eenRij, overlap: x.overlap, nav: x.navB, kb: x.kb }))));
  else ok("alle knoppen in één rij binnen beeld, niets over elkaar");
  if (process.env.TK_SHOTS) await app.locator(".vdnav").screenshot({ path: `${process.env.TK_SHOTS}/tk-vdnav-${breed}.png` });
  if (pagFout.length) fout("paginafouten: " + pagFout.join(" | "));
  await ctx.close();
}
await browser.close();
if (fouten.length) { console.log(`FOUT (${fouten.length})`); process.exit(1); }
console.log("✓ vandaag-nav-test geslaagd");
