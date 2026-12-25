// Tijdkompas — test (v250): de onderbalk op de telefoon reageert altijd op één tik.
// Drie oorzaken waardoor een tik onderin "soms" niet aankwam:
//  1. Eén lange regel zonder spaties (een link of pad in een logregel van een agent op het AI-scherm) maakte de pagina veel breder
//     dan het scherm. De vaste onderbalk werd dan even breed (1500 px), schoof deels buiten beeld (ook naar onderen, na scrollen),
//     en tikken kwamen op de pagina terecht in plaats van op een knop.
//  2. Een tik terwijl de pagina na het scrollen nog nagleed: de browser stopt dan alleen het glijden en stuurt geen klik.
//  3. Bij elke weergave (synchronisatie, AI-melding…) sprong de onderbalk terug naar de actieve knop, ook als je hem net opzij had
//     geschoven: dan tikte je op een andere knop dan je bedoelde.
// Deze test controleert alle drie op telefoonformaat met echte aanrakingen (CDP-touch), op 360, 390 en 800 px breed.
// Nodig: Chromium via playwright-core (geen webserver: de test serveert de repo zelf via page.route).
// Draai met:  cd tests && node mobiel-nav-soepel.mjs     (optioneel: TK_PLAYWRIGHT, TK_CHROME)
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";

const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = "https://tk.test/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
async function serveer(ctx) {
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
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };

// lange pagina's en AI-projecten waarvan de laatste logregel een lange link/pad zonder spaties bevat
async function zetData(page) {
  await page.evaluate(async () => {
    const m = await import("/js/data.js");
    m.opslag.demo();
    const d = m.opslag.d, lijst = d.overzichten[0].id, nu = Date.now();
    let n = 0; const id = () => "s" + (++n).toString(36);
    d.aiToegang = [{ aid: "a-claude", naam: "Claude" }];
    const lang = "https://github.com/voorbeeld/project/blob/main/tests/" + "heel-lang-bestandsnaam-zonder-spaties-".repeat(8) + "einde.mjs";
    for (let p = 0; p < 6; p++) {
      const pr = { id: id(), type: "project", titel: "AI-project " + p, notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 0, werkelijk: 0, status: "open", links: [], gedeeldMet: [], gemaakt: new Date(nu - 9e8).toISOString(), overzicht: lijst,
        ai: { aan: true, agent: "a-claude", status: "bezig", chat: [], log: [{ id: id(), t: new Date(nu - 6e5).toISOString(), door: "Claude", tekst: "Bezig met " + lang }] } };
      d.projecten.push(pr);
      for (let t = 0; t < 8; t++) d.taken.push({ id: id(), type: "taak", titel: `Taak ${p}.${t}`, notitie: "", urgent: t % 2 === 0, belangrijk: true, deadline: "", streef: "", schatting: 30, werkelijk: 0, status: "open", links: [], gedeeldMet: [], wie: ["ik"], wachtOp: [], gemaakt: new Date(nu - 5e8).toISOString(), project: pr.id, overzicht: lijst,
        ai: { aan: true, agent: "a-claude", status: "bezig", chat: [], log: [{ id: id(), t: new Date(nu - 3e5).toISOString(), door: "Claude", tekst: "Pad: /home/gebruiker/" + "map/".repeat(30) + "bestand.txt" }] } });
    }
    for (let i = 0; i < 40; i++) d.taken.push({ id: id(), type: "taak", titel: "Losse taak " + i, notitie: "", urgent: i % 2 === 0, belangrijk: i % 3 === 0, deadline: "", streef: "", schatting: 15, werkelijk: 0, status: "open", links: [], gedeeldMet: [], wie: ["ik"], wachtOp: [], gemaakt: new Date(nu - i * 864e5).toISOString(), project: null, overzicht: lijst });
    d.demo = false;
    m.bewaar();
  });
}

const knop = (page, v) => page.evaluate((v) => { const a = document.querySelector(`#nav a[data-v="${v}"]`), r = a.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, links: r.left, rechts: r.right }; }, v);
// een knop in beeld schuiven zoals je met je duim doet (zonder vloeiend schuiven)
const inBeeld = (page, v) => page.evaluate((v) => { const n = document.getElementById("nav"), a = n.querySelector(`a[data-v="${v}"]`);
  const r = a.getBoundingClientRect(), nr = n.getBoundingClientRect(); n.style.scrollBehavior = "auto"; n.scrollLeft += (r.left - nr.left) - (nr.width - r.width) / 2; }, v);
const hash = (page) => page.evaluate(() => location.hash.slice(1));

const browser = await pw.chromium.launch({ executablePath: chrome });
try {
  for (const W of [360, 390, 800]) {
    console.log(`— ${W} px`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: W, height: 800 }, isMobile: W < 700, hasTouch: true, deviceScaleFactor: 2 });
    await serveer(ctx);
    await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage();
    const paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag");
    await zetData(page);
    await page.reload(); await page.waitForSelector("#nav a.actief");
    const cdp = await ctx.newCDPSession(page);

    // 1. geen pagina breder dan het scherm; de onderbalk blijft precies schermbreed en onderin in beeld
    for (const v of ["vandaag", "ai", "matrix", "projecten", "taken", "agenda", "boodschappen", "inzicht", "koers", "instellingen"]) {
      await page.evaluate(v => { location.hash = v; }, v); await page.waitForTimeout(250);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(150);
      const st = await page.evaluate(() => { const r = document.getElementById("nav").getBoundingClientRect(), vv = visualViewport;
        return { sw: document.documentElement.scrollWidth, iw: innerWidth, vw: Math.round(vv.width), navw: Math.round(r.width), onder: Math.round(r.bottom - (vv.offsetTop + vv.height)) }; });
      if (st.sw > st.vw + 1 || st.iw > st.vw + 1) fout(`${W}: pagina ${v} is ${st.sw} px breed (scherm ${st.vw} px)`);
      if (st.navw > st.vw + 1) fout(`${W}: op ${v} is de onderbalk ${st.navw} px breed (scherm ${st.vw} px)`);
      if (Math.abs(st.onder) > 1) fout(`${W}: op ${v} staat de onderbalk ${st.onder} px buiten beeld`);
    }
    // de lange link in de logregel breekt af binnen het scherm (en wordt niet weggeknipt)
    await page.evaluate(() => { location.hash = "ai"; }); await page.waitForTimeout(300);
    const breed = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll(".aileesinhoud")].map(e => Math.round(e.scrollWidth - e.clientWidth))));
    if (breed > 1) fout(`${W}: een logregel op het AI-scherm steekt ${breed} px uit`);

    // 2. tikken terwijl de pagina na het scrollen nog nagleidt (alleen waar de onderbalk onderin staat)
    if (W < 860) {
      for (const [van, naar] of [["taken", "projecten"], ["ai", "taken"], ["taken", "ai"], ["projecten", "vandaag"], ["ai", "matrix"]]) {
        await page.evaluate(v => { location.hash = v; }, van); await page.waitForTimeout(300);
        await inBeeld(page, naar);
        const k = await knop(page, naar);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: W / 2, y: 560 }] });
        for (let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: W / 2, y: 560 - i * 60 }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        const y0 = await page.evaluate(() => scrollY);
        await page.touchscreen.tap(k.x, k.y);
        await page.waitForTimeout(150);
        const y1 = await page.evaluate(() => scrollY);
        if (y0 < 50 && y1 < 50) fout(`${W}: de pagina ${van} scrolde niet (test klopt niet)`);
        const h = await hash(page);
        if (h !== naar) fout(`${W}: tik op ${naar} terwijl ${van} nog nagleed kwam niet aan (pagina bleef '${h}')`);
      }
      // een gewone tik opent de pagina precies één keer (geen dubbele stap in de geschiedenis)
      await page.evaluate(() => { location.hash = "vandaag"; }); await page.waitForTimeout(250);
      const l0 = await page.evaluate(() => history.length);
      await inBeeld(page, "taken"); const kt = await knop(page, "taken");
      await page.touchscreen.tap(kt.x, kt.y); await page.waitForTimeout(250);
      const l1 = await page.evaluate(() => history.length);
      if (await hash(page) !== "taken") fout(`${W}: gewone tik op Taken opent Taken niet`);
      if (l1 - l0 > 1) fout(`${W}: één tik gaf ${l1 - l0} stappen in de geschiedenis`);

      // 3. onderbalk opzij geschoven; een weergave op de achtergrond (bijv. synchronisatie) laat hem staan
      await page.evaluate(() => { location.hash = "vandaag"; }); await page.waitForTimeout(300);
      const sl = await page.evaluate(() => { const n = document.getElementById("nav"); n.style.scrollBehavior = "auto"; n.scrollLeft = n.scrollWidth; return n.scrollLeft; });
      if (sl > 10) {
        await page.evaluate(async () => { const m = await import("/js/data.js"); m.opslag.d.taken[0].notitie = "bijgewerkt"; m.bewaar(); });
        await page.waitForTimeout(400);
        const na = await page.evaluate(() => document.getElementById("nav").scrollLeft);
        if (Math.abs(na - sl) > 2) fout(`${W}: de onderbalk sprong bij een weergave terug (${Math.round(sl)} → ${Math.round(na)} px)`);
        // naar een andere pagina: dan wel de actieve knop in beeld
        await inBeeld(page, "koers"); const kk = await knop(page, "koers");
        await page.touchscreen.tap(kk.x, kk.y); await page.waitForTimeout(300);
        await page.evaluate(() => { const n = document.getElementById("nav"); n.style.scrollBehavior = "auto"; n.scrollLeft = 0; });
        await page.evaluate(() => { location.hash = "instellingen"; }); await page.waitForTimeout(400);
        const ik = await knop(page, "instellingen");
        if (ik.rechts > W + 1 || ik.links < -1) fout(`${W}: na wisselen naar Instellingen staat die knop niet in beeld`);
      } else console.log("  (onderbalk past helemaal, schuiven niet getest)");
    }
    if (paginaFouten.length) fout(`${W}: fouten in de pagina: ${[...new Set(paginaFouten)].slice(0, 3).join(" | ")}`);
    await ctx.close();
  }
} finally { await browser.close(); }

if (fouten.length) { console.log(`✗ onderbalk telefoon: ${fouten.length} probleem/problemen`); process.exit(1); }
console.log("✓ onderbalk telefoon: geen te brede pagina, tik komt aan ook tijdens nagliden, balk springt niet terug");
