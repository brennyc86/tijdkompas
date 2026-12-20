// Tijdkompas — test v238: de voortgangsbalk in beeld (takenlijst, AI-scherm, project, taakvenster) op telefoon- en computerformaat.
// Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node voortgang-browser.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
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
try {
  for (const [width, height] of [[320, 640], [390, 844], [1280, 900]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.clock.install({ time: new Date("2026-12-20T14:00:00+01:00") });
    await page.goto(URL0 + "#taken");
    await page.evaluate(async () => {
      const m = await import("/js/data.js"); m.opslag.demo(); const D = m.opslag.d; D.demo = false;
      const iso = (min) => new Date(Date.now() + min * 60000).toISOString(), ov = D.overzichten[0].id;
      const regel = (min, tekst) => ({ id: "l" + Math.abs(min), t: iso(min), door: "Claude", tekst }), B = "Status: AI is bezig — Opgepakt.";
      const basis = D.taken[0], T = (id, titel, schatting, log, ai = {}, meer = {}) => ({ ...basis, id, titel, project: "pv", overzicht: ov, status: "open", klaarOp: null, schatting, links: [], wachtOp: [], deadline: null, streef: null,
        ai: { aan: true, agent: "aClaude", status: "bezig", deeltaken: [], log, chat: [], opmerking: "", ...ai }, ...meer });
      D.aiToegang = [{ id: "c".repeat(40), aid: "aClaude", naam: "Claude", toegang: [] }, { id: "d".repeat(40), aid: "aGrok", naam: "Grok", toegang: [] }];
      D.projecten = [{ ...D.projecten[0], id: "pv", titel: "Voortgangsproef", overzicht: ov, status: "open", looptijd: "kort" }];
      D.taken = [T("v1", "Loopt volgens schatting", 40, [regel(-20, B)]),
        T("v2", "Door de AI bijgesteld", 40, [regel(-60, B), regel(-4, "Voortgang: 60%, nog 20 min")]),
        T("v3", "Zonder schatting", 0, [regel(-85, B)]),
        T("v4", "Wacht op jou", 40, [regel(-20, B)], { chat: [{ id: "q1", t: iso(-10), van: "ai", naam: "Claude", tekst: "Welke kleur?", vraag: true }] }),
        T("v5", "Duurt te lang", 40, [regel(-300, B)]),
        T("v6", "Wacht op limiet", 40, [regel(-20, B)], { agent: "aGrok" }),
        T("v7", "Klaar gemeld", 40, [regel(-20, B), regel(-2, "Status: Ter beoordeling — Klaar.")], { status: "beoordelen" }),
        T("v8", "Nog niet begonnen", 40, [], { status: "open" })];
      D.aiWacht = { aGrok: { soort: "limiet", tekst: "", waar: "", tot: iso(60), t: iso(-12), naam: "Grok", door: "", taak: "algemeen" } };
      m.bewaar(); localStorage.setItem("tk_actief", JSON.stringify(D.overzichten.map(o => o.id)));
    });
    await page.clock.runFor(1000); await page.reload(); await page.waitForSelector("#main h1");
    const lees = (wortel) => page.evaluate(w => Object.fromEntries([...document.querySelectorAll(w + " [data-aibalk]")].map(e => [e.dataset.aibalk,
      { tekst: e.querySelector(".aibalktekst").textContent, pct: e.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow") ?? null, breed: Math.round(e.getBoundingClientRect().width), rechts: e.getBoundingClientRect().right }])), wortel);
    const keur = (b, waar) => {
      ok(b.v1?.pct === "50" && /± 50%, geschat · nog ± 20/.test(b.v1.tekst), `${waar}: ${b.v1?.tekst}`);
      ok(b.v2?.pct === "68" && /bevestigd 13:56/.test(b.v2.tekst), `${waar}: ${b.v2?.tekst}`);
      ok(b.v3 && b.v3.pct === null && /1u25 bezig, nog geen schatting|1.*25.*bezig, nog geen schatting/.test(b.v3.tekst), `${waar}: ${b.v3?.tekst}`);
      ok(b.v4?.pct === "25" && /staat stil: wacht op jouw antwoord/.test(b.v4.tekst), `${waar}: ${b.v4?.tekst}`);
      ok(b.v5?.pct === "98" && /langer dan geschat/.test(b.v5.tekst), `${waar}: ${b.v5?.tekst}`);
      ok(b.v6?.pct === "20" && /staat stil: limiet bereikt, verder om 15:00/.test(b.v6.tekst), `${waar}: ${b.v6?.tekst}`);
      ok(!b.v7 && !b.v8, `${waar}: geen balk bij 'ter beoordeling' en 'niet begonnen'`);
      ok(Object.values(b).every(x => x.rechts <= width && x.breed > 100), `${waar}: balken binnen het scherm`);
    };
    const schot = async (n) => { if (process.env.TK_SHOTS) await page.screenshot({ path: `${process.env.TK_SHOTS}/${n}-${width}.png`, fullPage: true }); };
    keur(await lees("#main"), "Taken"); await schot("balk-taken");
    ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width, "pagina niet breder dan het scherm");
    const rijen = await page.evaluate(() => { window.__rij = document.querySelector('[data-id="v1"]'); return document.querySelectorAll("#main .item").length; });
    await page.clock.runFor(4 * 60000);
    const na = await lees("#main");
    ok(na.v1.pct === "60" && na.v2.pct === "76" && na.v4.pct === "25" && na.v5.pct === "98" && na.v6.pct === "20", `loopt vanzelf door na 4 min: ${na.v1.pct}% en ${na.v2.pct}%; stilstaand blijft staan`);
    ok(await page.evaluate(() => window.__rij?.isConnected) && rijen > 0, "zonder de lijst opnieuw te tekenen");

    await page.evaluate(() => document.querySelector('#main [data-id="v2"] .ititel').click()); await page.clock.runFor(500); await page.waitForSelector("dialog[open] #editForm");
    let v = await page.evaluate(() => document.querySelector("dialog[open] .aibalk.groot")?.innerText || "");
    ok(/± 76%, geschat/.test(v) && /laatst bevestigd door Claude: 13:56 \(60%, nog 20/.test(v) && /volgende controle vanaf ± 14:11/.test(v), "taakvenster: " + v.replace(/\s+/g, " "));
    if (process.env.TK_SHOTS) await (await page.$("dialog[open] .aibalk.groot")).screenshot({ path: `${process.env.TK_SHOTS}/balk-venster-${width}.png` });
    await page.clock.runFor(2 * 60000);
    ok(/± 80%/.test(await page.evaluate(() => document.querySelector("dialog[open] .aibalk.groot").innerText)), "loopt ook in het open venster door");
    await page.click("#editForm [data-sluit]"); await page.clock.runFor(500);
    await page.evaluate(() => document.querySelector('#main [data-id="v7"] .ititel').click()); await page.clock.runFor(500); await page.waitForSelector("dialog[open] #editForm");
    v = await page.evaluate(() => document.querySelector("dialog[open] .aibalk.groot")?.innerText || "");
    ok(/100%, klaar gemeld door Claude/.test(v), "taakvenster bij 'ter beoordeling': " + v.trim());
    await page.click("#editForm [data-sluit]"); await page.clock.runFor(500);

    await page.evaluate(() => { location.hash = "#ai"; }); await page.clock.runFor(1000);
    const a = await lees("#main"); ok(a.v1?.pct && a.v2?.pct && a.v5?.pct === "98", `AI-scherm: ${Object.keys(a).join(", ")}`); await schot("balk-ai");
    ok(!paginaFouten.length, "geen fouten in de pagina " + paginaFouten.join(" | "));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ voortgang-browser geslaagd");
process.exit(fouten ? 1 : 0);
