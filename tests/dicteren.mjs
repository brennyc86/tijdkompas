// Tijdkompas — browsertest (lokaal, niet in Actions) van dicteren terwijl je typt (v190, js/spraak.js).
// Echte toetsaanslagen in Chromium; de spraakherkenning wordt nagebootst (headless heeft geen microfoon).
// Controleert: dicteren blijft aan bij typen/Enter/cursor verplaatsen, tekst komt op de cursorplek, wat je zelf typt of
// verbetert wordt niet overschreven, tussenresultaat schuift mee, herstart na stilte van de browser, zelf stoppen = stoppen.
// Draai met:  cd tests && node dicteren.mjs   (ook op 390 px met aanraakscherm, zoals Chrome op Android)
import { createRequire } from "module";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);
const PAGINA = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/style.css"></head><body><main id="main" style="padding:30px"></main>
<script type="module">
  window.__rec = [];
  class Nep { constructor() { window.__rec.push(this); this.starts = 0; } start() { this.starts++; } stop() { this.gestopt = true; setTimeout(() => this.onend?.(), 0); } abort() {}
    zeg(delen) { this.onresult?.({ resultIndex: 0, results: delen.map(([t, f]) => Object.assign([{ transcript: t }], { isFinal: f })) }); } }
  window.webkitSpeechRecognition = Nep; window.SpeechRecognition = undefined;
  const S = await import("/js/spraak.js");
  window.__S = S; S.spraakStart();
  document.querySelector("#main").innerHTML = S.spraakVak('<textarea data-aiantwoord="t1" rows="6" style="width:100%;font:16px monospace">Begin.</textarea>');
  window.__klaar = true;
</script></body></html>`;

const browser = await pw.chromium.launch({ executablePath: chrome });
for (const breed of [1280, 390]) {
  console.log(`— ${breed}px`);
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: breed, height: 800 }, ...(breed < 500 ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    if (u.pathname === "/dicteer.html") return r.fulfill({ status: 200, contentType: "text/html", body: PAGINA });
    const p = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: { ".js": "text/javascript", ".css": "text/css" }[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  const pg = await ctx.newPage();
  const paginaFout = []; pg.on("pageerror", e => paginaFout.push(e.message));
  await pg.goto("https://tk.test/dicteer.html"); await pg.waitForFunction(() => window.__klaar);
  const vak = pg.locator("textarea"), waarde = () => vak.inputValue();
  const zeg = (delen) => pg.evaluate((d) => window.__rec.at(-1).zeg(d), delen);
  const tik = (sel) => breed < 500 ? pg.tap(sel) : pg.click(sel);

  await tik("[data-inspreek]");
  if (!(await pg.evaluate(() => window.__rec.length))) { fout("🎤 start niets: " + JSON.stringify(await pg.evaluate(() => ({ knop: document.querySelectorAll("[data-inspreek]").length, html: document.querySelector("#main").innerHTML.slice(0, 300) }))) + paginaFout.join("|")); await ctx.close(); continue; }
  await zeg([["hallo", false]]);
  if (await waarde() !== "Begin. Hallo") fout(`tussenresultaat achteraan: "${await waarde()}"`);
  // in het vak tikken (achteraan), twee keer Enter: het luisteren blijft aan, het tussenresultaat blijft staan
  await vak.focus(); await pg.keyboard.press("End"); await pg.keyboard.press("Control+End");
  await pg.keyboard.press("Enter"); await pg.keyboard.press("Enter");
  if (!(await pg.evaluate(() => window.__S.spraakActief()))) fout("na Enter is het dicteren uit");
  await zeg([["hallo wereld", true]]);
  let w = await waarde();
  if (w !== "Begin. Hallo wereld\n\n") fout(`vaste tekst op de plek van het tussenresultaat, Enters erachter blijven: ${JSON.stringify(w)}`);
  await zeg([["hallo wereld", true], ["tweede alinea", false]]);
  await zeg([["hallo wereld", true], ["tweede alinea", true]]);
  w = await waarde();
  if (w !== "Begin. Hallo wereld\n\nTweede alinea") fout(`nieuwe alinea op de cursor (met hoofdletter): ${JSON.stringify(w)}`);
  else ok("twee keer Enter tussendoor: nieuwe alinea, dicteren bleef aan");
  // cursor halverwege zetten en zelf iets typen, terwijl er een tussenresultaat achteraan staat
  await zeg([["hallo wereld", true], ["tweede alinea", true], ["met nog", false]]);
  w = await waarde();
  if (w !== "Begin. Hallo wereld\n\nTweede alinea met nog") fout(`tussenresultaat achteraan: ${JSON.stringify(w)}`);
  await pg.evaluate(() => { const t = document.querySelector("textarea"); t.focus(); t.setSelectionRange(6, 6); });
  await pg.keyboard.type(" Zelf getypt.");
  await zeg([["hallo wereld", true], ["tweede alinea", true], ["met nog meer", true]]);
  w = await waarde();
  if (w !== "Begin. Zelf getypt. Hallo wereld\n\nTweede alinea met nog meer") fout(`zelf getypte tekst overschreven of tussenresultaat niet meegeschoven: ${JSON.stringify(w)}`);
  else ok("zelf typen halverwege: niets overschreven, gedicteerde tekst schoof mee");
  // daarna dicteren gaat verder waar je cursor nu staat (na 'Zelf getypt.')
  await zeg([["hallo wereld", true], ["tweede alinea", true], ["met nog meer", true], ["en dit", true]]);
  w = await waarde();
  if (w !== "Begin. Zelf getypt. En dit Hallo wereld\n\nTweede alinea met nog meer") fout(`dicteren op de cursorplek: ${JSON.stringify(w)}`);
  else ok("dicteren gaat verder op de plek van je cursor");
  // een woord in het tussenresultaat zelf verbeteren: dat blijft jouw tekst
  await pg.evaluate(() => { const t = document.querySelector("textarea"); t.setSelectionRange(t.value.length, t.value.length); });
  await zeg([["hallo wereld", true], ["tweede alinea", true], ["met nog meer", true], ["en dit", true], ["foute tekst", false]]);
  await pg.keyboard.press("Control+End");
  w = await waarde();
  if (!w.endsWith(" foute tekst")) fout(`tussenresultaat aan het eind: ${JSON.stringify(w)}`);
  await pg.keyboard.press("Backspace"); await pg.keyboard.press("Backspace"); await pg.keyboard.press("Backspace"); await pg.keyboard.press("Backspace"); await pg.keyboard.press("Backspace");
  await pg.keyboard.type("goed");
  await zeg([["hallo wereld", true], ["tweede alinea", true], ["met nog meer", true], ["en dit", true], ["foute tekst", false]]);
  w = await waarde();
  await zeg([["hallo wereld", true], ["tweede alinea", true], ["met nog meer", true], ["en dit", true], ["foute tekst", true]]);   // dezelfde zin, nu definitief
  await zeg([["hallo wereld", true], ["tweede alinea", true], ["met nog meer", true], ["en dit", true], ["foute tekst", true], ["verder", true]]);
  w = await waarde();
  if (!w.endsWith(" foute goed verder") || /foute tekst/.test(w)) fout(`verbetering in het tussenresultaat overschreven: ${JSON.stringify(w)}`);
  else ok("verbetering in het tussenresultaat blijft staan (jouw versie wint), daarna gaat dicteren gewoon door");
  // de browser stopt zelf (stilte): verder luisteren; zelf stoppen: echt uit
  const voor = await pg.evaluate(() => window.__rec.at(-1).starts);
  await pg.evaluate(() => window.__rec.at(-1).onend());
  const na = await pg.evaluate(() => ({ starts: window.__rec.at(-1).starts, aan: window.__S.spraakActief(), status: !!document.querySelector(".spraakvak.luistert .spraakstatus") }));
  if (na.starts !== voor + 1 || !na.aan || !na.status) fout("na stilte van de browser niet opnieuw gestart: " + JSON.stringify(na));
  else ok("browser stopte zelf (stilte): luistert gewoon verder");
  await tik("[data-inspreek]"); await pg.waitForTimeout(100);
  const uit = await pg.evaluate(() => ({ aan: window.__S.spraakActief(), starts: window.__rec.at(-1).starts }));
  if (uit.aan || uit.starts !== voor + 1) fout("zelf stoppen werkt niet: " + JSON.stringify(uit));
  else ok("🎤 nogmaals = stoppen (geen herstart)");
  if (paginaFout.length) fout("fouten op de pagina: " + paginaFout.join(" | "));
  await ctx.close();
}
await browser.close();
if (fouten.length) { console.log(`FOUT (${fouten.length})`); process.exit(1); }
console.log("✓ dicteer-test geslaagd");
