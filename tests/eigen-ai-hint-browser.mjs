// Browsertest (Playwright, lokaal; niet in Actions; serveert de repo zelf) v256: bij de AI-agenten (Instellingen → Agenda's &
// accounts) staat de uitleg "Jouw AI, jouw keuze" (wat naar je AI-dienst gaat, voorwaarden van die dienst, gratis Gemini traint),
// met een werkende link naar privacy.html#ai-google; op 1280 en 390 px binnen beeld.
// TK_PLAYWRIGHT / TK_CHROME zoals in de andere browsertests.
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = "https://tk.test/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);
const browser = await pw.chromium.launch({ executablePath: chrome });
for (const [b, h] of [[1280, 900], [390, 844]]) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: b, height: h } });
  await alsIngelogdeBrowser(ctx);
  await ctx.addInitScript(() => localStorage.setItem("tk_instTab", JSON.stringify("koppelingen")));
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  const app = await ctx.newPage(), pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
  await app.goto(URL0 + "#instellingen"); await app.waitForTimeout(900);
  // naar het tabblad Agenda's & accounts (de knop in de tabs)
  const tab = app.locator('.tabs[data-actie="instTab"] button[data-w="koppelingen"]');
  if (await tab.count()) { await tab.click(); await app.waitForTimeout(500); }
  const hint = app.locator("#aiEigenDienst");
  if (!(await hint.count())) { fout(`${b}px: uitleg #aiEigenDienst ontbreekt`); await ctx.close(); continue; }
  const tekst = await hint.innerText();
  for (const w of ["Jouw AI, jouw keuze", "alleen naar de AI-dienst die jij koppelt", "voorwaarden van die dienst", "gratis Gemini-API", "traint niets"])
    if (!tekst.includes(w)) fout(`${b}px: uitleg mist "${w}"`);
  const href = await hint.locator("a").getAttribute("href");
  if (href !== "privacy.html#ai-google") fout(`${b}px: link ${href}`);
  await hint.scrollIntoViewIfNeeded();
  const vak = await hint.boundingBox();
  const breed = await app.evaluate(() => document.documentElement.scrollWidth);
  if (!vak || vak.x < 0 || vak.x + vak.width > b + 1) fout(`${b}px: uitleg buiten beeld ${JSON.stringify(vak)}`);
  if (breed > b + 1) fout(`${b}px: pagina breder dan scherm (${breed})`);
  if (process.env.TK_SHOT) await app.screenshot({ path: `${process.env.TK_SHOT}/eigen-ai-${b}.png` });
  if (pagFout.length) fout(`${b}px: paginafout ${pagFout[0]}`);
  if (!fouten.length) ok(`${b}px: uitleg 'Jouw AI, jouw keuze' bij de AI-agenten, link naar privacy.html#ai-google, binnen beeld`);
  await ctx.close();
}
await browser.close();
if (fouten.length) { console.log(`✗ eigen-ai-hint-test: ${fouten.length} fout(en)`); process.exit(1); }
console.log("✓ eigen-ai-hint-test geslaagd");
