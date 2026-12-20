// Tijdkompas — test v237: ＋ Project in het takenoverzicht.
//  - de knop valt op telefoon- en computerformaat binnen het scherm en is echt aan te klikken;
//  - het formulier opent met de lijst die je nu bekijkt, en het project komt in die lijst;
//  - het nieuwe project staat zonder taken meteen in Taken, ook als de weergave anders stond (op datum, afgerond, zoekwoord),
//    en ook na herladen; annuleren verandert niets aan de weergave; zonder lijsten vraagt de app eerst om een lijst.
// Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node project-in-taken.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";

const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = process.env.TK_URL || "https://tk.test/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
async function serveer(ctx) {
  if (process.env.TK_URL) return;
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
}
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
let fouten = 0;
const ok = (c, x) => { console.log((c ? "  ✓ " : "  ✗ ") + x); if (!c) fouten++; };

const browser = await pw.chromium.launch({ executablePath: chrome });
const KNOP = '#main [data-actie="nieuwProject"]';
try {
  for (const [width, height] of [[320, 640], [390, 844], [1280, 900]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#taken");
    // twee lijsten; de tweede is de lijst die je nu bekijkt
    const lijsten = await page.evaluate(async () => {
      const m = await import("/js/data.js"); m.opslag.demo(); m.opslag.d.demo = false; m.bewaar();
      const ids = m.opslag.d.overzichten.map(o => o.id); localStorage.setItem("tk_actief", JSON.stringify([ids[1]])); return ids;
    });
    const herlaad = async () => { await page.waitForTimeout(400); await page.reload(); await page.waitForSelector("#main h1"); };
    const zetFilter = async (f) => { await page.evaluate(f => localStorage.setItem("tk_takenFilter", JSON.stringify(f)), f); await herlaad(); };
    const filter = () => page.evaluate(() => JSON.parse(localStorage.getItem("tk_takenFilter") || "null"));
    const project = (t) => page.evaluate(async t => { const p = (await import("/js/data.js")).opslag.d.projecten.find(p => p.titel === t); return p ? { lijst: p.overzicht } : null; }, t);
    const inBeeld = (t) => page.evaluate(t => [...document.querySelectorAll("#main .groepkop[data-type=project]")].some(k => k.querySelector("h2").textContent.includes(t) && k.getBoundingClientRect().height > 0), t);
    const maak = async (t) => { await page.click(KNOP); await page.waitForSelector("#editForm"); const l = await page.inputValue("#editForm [name=overzicht]");
      await page.fill("#editForm [name=titel]", t); await page.click('#editForm button[value="ok"]'); await page.waitForTimeout(300); return l; };
    await herlaad();

    const r = await page.locator(KNOP).boundingBox(), breed = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(r && r.x >= 0 && r.x + r.width <= width && breed <= width, `knop binnen het scherm (x ${Math.round(r?.x)}, breed ${Math.round(r?.width)}, pagina ${breed})`);
    if (process.env.TK_SHOTS) await page.screenshot({ path: `${process.env.TK_SHOTS}/taken-${width}.png` });
    const l = await maak("Proef leeg project");
    ok(l === lijsten[1], "formulier staat op de lijst die je nu bekijkt");
    ok((await project("Proef leeg project"))?.lijst === lijsten[1], "project staat in die lijst");
    ok(await inBeeld("Proef leeg project"), "project zonder taken staat meteen in Taken");
    if (process.env.TK_SHOTS) await page.screenshot({ path: `${process.env.TK_SHOTS}/taken-na-${width}.png`, fullPage: true });
    await herlaad();
    ok(await inBeeld("Proef leeg project"), "ook na herladen");

    let n = 0;
    for (const f of [{ status: "open", groep: "datum", zoek: "" }, { status: "klaar", groep: "project", zoek: "" }, { status: "alles", groep: "project", zoek: "zzz" }]) {
      await zetFilter(f);
      await page.click(KNOP); await page.waitForSelector("#editForm"); await page.click("#editForm [data-sluit]"); await page.waitForTimeout(200);
      ok(JSON.stringify(await filter()) === JSON.stringify(f), `annuleren laat de weergave staan (${f.groep}/${f.status}/${f.zoek || "-"})`);
      const t = "Proef weergave " + ++n; await maak(t);
      const na = await filter();
      ok(await inBeeld(t) && na.groep === "project" && !na.zoek && na.status === (f.status === "klaar" ? "open" : f.status), "na opslaan wel in beeld, in 'Per project'");
    }

    // vanuit Projecten blijft de weergave van Taken met rust
    await zetFilter({ status: "open", groep: "datum", zoek: "" });
    await page.evaluate(() => { location.hash = "#projecten"; }); await page.waitForTimeout(200);
    await maak("Proef via Projecten");
    ok(!!(await project("Proef via Projecten")) && (await filter()).groep === "datum", "vanuit Projecten: werkt als voorheen");

    // nog geen lijsten: eerst een lijst maken, geen project zonder lijst
    await page.evaluate(async () => { const m = await import("/js/data.js"); const d = m.opslag.d; d.overzichten = []; d.taken = []; d.projecten = []; m.bewaar(); location.hash = "#taken"; });
    await page.waitForTimeout(300); await page.click(KNOP); await page.waitForTimeout(300);
    ok(!(await page.$("dialog[open] #editForm")) && !!(await page.$("dialog[open]")), "zonder lijsten: eerst een lijst maken");
    ok(!paginaFouten.length, "geen fouten in de pagina " + paginaFouten.join(" | "));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ project-in-taken geslaagd");
process.exit(fouten ? 1 : 0);
