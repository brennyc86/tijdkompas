// Tijdkompas — test v240: 'Voor jou te doen' met de vorm van echte gegevens (geanonimiseerd): twee niveaus projecten
// (Webservers → Alles naar Virtualmin), een taak die je zelf aanmaakte en aan een agent gaf, taken ter beoordeling én taken die je al
// goedkeurde terwijl er nog een 🖐-taakje open stond (dat moet blijven staan tot je het afvinkt).
// Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node voorjou-diep-browser.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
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
const pw = require(process.env.TK_PLAYWRIGHT || "/home/claude/tools/browsertest/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
let fouten = 0;
const ok = (c, x) => { console.log((c ? "  ✓ " : "  ✗ ") + x); if (!c) fouten++; };

const browser = await pw.chromium.launch({ executablePath: chrome });
try {
  for (const [width, height] of [[390, 844], [1280, 900]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag");
    await page.evaluate(async () => {
      const m = await import("/js/data.js"); m.opslag.demo(); const D = m.opslag.d; D.demo = false;
      const prive = D.overzichten[0].id, nu = new Date().toISOString(), basis = D.taken[0], bp = D.projecten[0];
      D.overzichten[0].naam = "Privé takenlijst";
      const ai = (status, x = {}) => ({ aan: true, agent: "aClaude", status, deeltaken: [], log: [{ id: "l" + Math.random(), t: nu, door: "Claude", tekst: "Status" }], chat: [], opmerking: "", ...x });
      const dl = (...l) => l.map(([titel, klaar], i) => ({ id: "d" + i, titel, klaar }));
      const T = (id, titel, project, extra) => ({ ...basis, id, titel, project, overzicht: prive, status: "open", klaarOp: null, links: [], wachtOp: [], deadline: null, streef: null, ...extra });
      D.aiToegang = [{ id: "c".repeat(40), aid: "aClaude", naam: "Claude", toegang: [] }];
      D.projecten = [
        { ...bp, id: "pServ", titel: "Webservers", overzicht: prive, status: "open", looptijd: "lang", ouder: null, ai: ai("bezig") },
        { ...bp, id: "pVirt", titel: "Alles naar Virtualmin", overzicht: prive, status: "open", looptijd: "kort", ouder: "pServ", ai: ai("bezig") },
      ];
      const klaar = { status: "klaar", klaarOp: nu };
      D.taken = [
        // door de eigenaar zelf aangemaakt (geen 'Aangemaakt door'), eigen agent erop, ter beoordeling
        T("tVirt", "Over naar Virtualmin", "pVirt", { ai: { ...ai("beoordelen", { deeltaken: dl(["🖐 Server A schoon installeren met Rebuild (Hetzner)", true], ["🖐 Inloggen op server A en je wachtwoord wijzigen", false], ["🖐 Reverse DNS van beide servers zetten", false], ["🖐 Inloggen op het paneel van server A en je wachtwoord wijzigen", false]) }), log: [{ id: "lj", t: nu, door: "jij", tekst: "Aan Claude gegeven" }] },
          deeltaakInfo: { "🖐 Reverse DNS van beide servers zetten": "1. https://console.hetzner.com → je project → server → Networking → Edit Reverse DNS" } }),
        // taak in het project zonder eigen agent (via het project), al goedgekeurd terwijl er nog een 🖐 open staat
        T("tVerh", "Alles verhuizen nar server B", "pVirt", { ...klaar, ai: { ...ai("beoordelen", { deeltaken: dl(["Overzicht", true], ["🖐 Reverse DNS van server B op server.voorbeeld.nl (Hetzner)", false]) }), aan: false, agent: "" } }),
        T("tDns", "DNS omzetten naar server B", "pVirt", { ...klaar, ai: ai("beoordelen", { deeltaken: dl(["🖐 Sites en webmail nalopen", false]) }) }),
        // losse taken
        T("tDom", "Nieuwe domeinen", null, { ...klaar, ai: ai("beoordelen", { deeltaken: dl(["🖐 Voor jou: inloggen op het portaal", false], ["🖐 Voor jou: API-token aanmaken bij de registrar", true]) }) }),
        T("tBkos", "App-domein", null, { ai: ai("beoordelen", { deeltaken: dl(["🖐 Firebase: app.voorbeeld.nl toevoegen", false]) }) }),
        // goedgekeurd en alle 🖐 af: hoort er niet meer bij
        T("tTerug", "Taakjes terug van AI", null, { ...klaar, ai: ai("beoordelen", { deeltaken: dl(["🖐 Worker bijwerken", true]) }) }),
      ];
      m.bewaar(); localStorage.setItem("tk_actief", JSON.stringify(D.overzichten.map(o => o.id)));
    });
    await page.reload(); await page.waitForSelector("#main h1");
    await page.evaluate(() => { location.hash = "#ai"; }); await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const b = document.querySelector("#main .voorjou");
      return { rijen: b ? [...b.querySelectorAll("[data-voorjou]")].map(x => x.dataset.voorjou).sort() : [], tekst: b?.innerText || "", vandaag: "" };
    });
    const verwacht = ["tVirt:d1", "tVirt:d2", "tVirt:d3", "tVerh:d1", "tDns:d0", "tDom:d0", "tBkos:d0"].sort();
    ok(info.rijen.join() === verwacht.join(), "taakjes: " + info.rijen.join());
    ok(/Reverse DNS van beide servers zetten/.test(info.tekst) && /Edit Reverse DNS/.test(info.tekst), "reverse DNS met stappen in beeld");
    ok(/Webservers/.test(info.tekst), "gegroepeerd onder het hoofdproject Webservers");
    if (process.env.TK_SHOTS) await page.screenshot({ path: `${process.env.TK_SHOTS}/voorjou-diep-${width}.png`, fullPage: true });
    // afvinken bij een goedgekeurde taak: blijft goedgekeurd, rij weg
    const k = '#main [data-voorjou="tVerh:d1"] [data-voorjouklaar]';
    if (await page.$(k)) {
      await page.click(k); await page.waitForTimeout(200);
      const st = await page.evaluate(async () => { const m = await import("/js/data.js"); const t = m.opslag.d.taken.find(x => x.id === "tVerh"); return { klaar: t.ai.deeltaken[1].klaar, status: t.status, rij: !!document.querySelector('#main [data-voorjou="tVerh:d1"]') }; });
      ok(st.klaar && st.status === "klaar" && !st.rij, "afvinken bij goedgekeurde taak: taakje af, taak blijft goedgekeurd");
    } else ok(false, "geen knop voor de goedgekeurde taak");
    // Vandaag-telling
    await page.evaluate(() => { location.hash = "#vandaag"; }); await page.waitForTimeout(300);
    const vandaag = await page.evaluate(() => document.querySelector("#main .aiaandacht")?.innerText || "");
    ok(/🖐 6 voor jou te doen/.test(vandaag), "Vandaag: " + vandaag.replace(/\s+/g, " "));
    ok(!paginaFouten.length, "geen fouten in de pagina " + paginaFouten.join(" | "));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ voorjou-diep-browser geslaagd");
process.exit(fouten ? 1 : 0);
