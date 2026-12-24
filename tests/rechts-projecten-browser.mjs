// Tijdkompas — test v244: rechter kolom, onder het kopje waar je bent de projecten in dat stuk (alleen bij dat kopje).
// Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node rechts-projecten-browser.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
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
const SHOTS = process.env.TK_SHOTS;

// demo + AI-taken verdeeld over projecten; 'Website vernieuwen' wordt langlopend met een deelproject
async function vul(page) {
  await page.evaluate(async () => {
    const m = await import("/js/data.js"); m.opslag.demo(); const D = m.opslag.d; D.demo = false;
    const iso = (min) => new Date(Date.now() + min * 60000).toISOString(), ov = D.overzichten[0].id;
    const P = (titel) => D.projecten.find(p => p.titel === titel);
    const pres = P("Presentatie boordcomputer"), site = P("Website vernieuwen"), boot = P("Boot winterklaar");
    site.looptijd = "lang";
    D.projecten.push({ ...site, id: "deelsite", titel: "Nieuwe huisstijl", looptijd: "kort", ouder: site.id, deadline: null, streef: null });
    D.taken.push({ ...D.taken.find(t => t.project === site.id), id: "tdeel1", titel: "Kleuren kiezen", project: "deelsite", status: "open", klaarOp: null, ai: null },
      { ...D.taken.find(t => t.project === site.id), id: "tdeel2", titel: "Logo schetsen", project: "deelsite", status: "open", klaarOp: null, ai: null });
    D.aiToegang = [{ id: "c".repeat(40), aid: "aClaude", naam: "Claude", toegang: [] }];
    const basis = D.taken[0], T = (id, titel, status, project, meer = {}) => ({ ...basis, id, titel, project, overzicht: project ? D.projecten.find(p => p.id === project).overzicht : ov, status: "open", klaarOp: null, links: [], wachtOp: [], deadline: null, streef: null,
      ai: { aan: true, agent: "aClaude", status, deeltaken: [], log: [{ id: "l" + id, t: iso(-20), door: "Claude", tekst: "Status: AI is bezig" }], chat: [], opmerking: "", ...meer } });
    D.taken.push(T("b1", "Slides nakijken", "beoordelen", pres.id), T("b2", "Demo-script", "beoordelen", pres.id),
      T("b3", "Teksten herschreven", "beoordelen", site.id), T("b4", "Losse klus klaar", "beoordelen", null),
      T("w1", "Opstelling testen", "bezig", pres.id), T("w2", "Zeilen opmeten", "bezig", boot.id), T("w3", "Handout maken", "open", pres.id),
      T("q1", "Vraag over kleur", "bezig", site.id, { chat: [{ id: "qq", t: iso(-10), van: "ai", naam: "Claude", tekst: "Welke kleur?", vraag: true }] }));
    m.bewaar(); localStorage.setItem("tk_actief", JSON.stringify(D.overzichten.map(o => o.id)));
    localStorage.setItem("tk_takenFilter", JSON.stringify({ status: "open", groep: "project", zoek: "" }));
  });
}
const lees = (page) => page.evaluate(() => {
  const vis = (e) => !!e && !e.closest("[hidden]") && e.getClientRects().length > 0;
  return {
    knoppen: [...document.querySelectorAll("#rechts [data-rsprong]")].map(b => ({ i: +b.dataset.rsprong, naam: b.querySelector(".rsnaam").textContent, actief: b.classList.contains("actief"), exp: b.getAttribute("aria-expanded") })),
    lijsten: [...document.querySelectorAll("#rechts [data-rsubsvan]")].map(l => ({ van: +l.dataset.rsubsvan, open: vis(l), subs: [...l.querySelectorAll("[data-rsub]")].map(b => ({ id: b.dataset.rsub, naam: b.querySelector(".rsnaam").textContent, aantal: b.querySelector(".rsaantal")?.textContent ?? "", actief: b.classList.contains("actief") })) })),
    paginaBreed: document.documentElement.scrollWidth,
  };
});
const kop = (k, naam) => k.knoppen.find(x => x.naam === naam);
const lijstVan = (k, naam) => k.lijsten.find(l => l.van === kop(k, naam)?.i);
const scrollNaar = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); scrollTo(0, scrollY + e.getBoundingClientRect().top - 80); }, sel);

const browser = await pw.chromium.launch({ executablePath: chrome });
try {
  for (const [width, height] of [[1440, 900], [1920, 1080]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height } });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag"); await vul(page);
    await page.goto(URL0 + "#ai"); await page.reload(); await page.waitForSelector("#main h1"); await page.waitForTimeout(400);
    // ---------- AI-scherm ----------
    let k = await lees(page);
    console.log("    AI-kopjes:", k.knoppen.map(x => x.naam).join(" | "));
    const tb = lijstVan(k, "🤖 Ter beoordeling");
    ok(tb && tb.subs.length === 3, `Ter beoordeling heeft een lijstje per project (${tb?.subs.map(s => s.naam + " " + s.aantal).join("; ")})`);
    const sn = Object.fromEntries((tb?.subs || []).map(s => [s.naam.replace(/^\S+\s/, ""), s.aantal]));
    ok(sn["Presentatie boordcomputer"] === "2" && sn["Website vernieuwen"] === "1" && sn["taken"] === "1", `aantallen per project kloppen (${JSON.stringify(sn)})`);
    ok(k.lijsten.every(l => l.subs.length >= 2), "alleen lijstjes met minstens twee projecten");
    // in beeld: alleen het lijstje van het kopje waar je bent
    await scrollNaar(page, "#main .aibeoordeel:not(.voorjou):not(.aivragen):not(.aiberichten) h3"); await page.waitForTimeout(300);
    k = await lees(page);
    let act = k.knoppen.find(x => x.actief);
    ok(act?.naam === "🤖 Ter beoordeling", `actief kopje: ${act?.naam}`);
    ok(lijstVan(k, "🤖 Ter beoordeling").open && k.lijsten.filter(l => l.open).length === 1, `alleen dat lijstje staat open (${k.lijsten.filter(l => l.open).length} open)`);
    ok(kop(k, "🤖 Ter beoordeling").exp === "true", "aria-expanded=true bij het open kopje");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechtsproj-ai-${width}.png` });
    // klik op het tweede project → springt naar dat projectkopje en licht op
    const doel = tb.subs[1];
    await page.click(`#rechts [data-rsub="${doel.id}"]`); await page.waitForTimeout(900);
    const sp = await page.evaluate((naam) => { const e = [...document.querySelectorAll("#main .aibeoordeel:not(.voorjou):not(.aivragen):not(.aiberichten) .aiprojkop")].find(x => x.textContent.includes(naam.replace(/^\S+\s/, ""))); const r = e.getBoundingClientRect(); return { top: r.top, max: document.documentElement.scrollHeight - innerHeight, y: scrollY }; }, doel.naam);
    ok(Math.abs(sp.top - 70) < 14 || sp.y >= sp.max - 2, `klik springt naar het projectkopje (op ${Math.round(sp.top)} px)`);
    k = await lees(page);
    const tb2 = lijstVan(k, "🤖 Ter beoordeling");
    ok(tb2.open && tb2.subs.find(s => s.id === doel.id)?.actief && tb2.subs.filter(s => s.actief).length === 1, `het gekozen project licht op (${tb2.subs.filter(s => s.actief).map(s => s.naam)})`);
    ok(kop(k, "🤖 Ter beoordeling").actief, "het hoofdstuk blijft oplichten");
    await page.waitForTimeout(800);   // na een klik blijft de keuze even vast (vloeiend scrollen)
    // naar 'Je AI-agenten': dat lijstje open (Mee bezig + Klaar samengevoegd), Ter beoordeling dicht
    await scrollNaar(page, "#aiGebruik"); await page.waitForTimeout(100);
    const hAg = await page.evaluate(() => [...document.querySelectorAll("#main h3")].findIndex(h => /Je AI-agenten/.test(h.textContent)));
    if (hAg >= 0) {
      await page.evaluate(() => { const h = [...document.querySelectorAll("#main h3")].find(h => /Je AI-agenten/.test(h.textContent)); scrollTo(0, scrollY + h.getBoundingClientRect().top - 80); }); await page.waitForTimeout(300);
      k = await lees(page);
      act = k.knoppen.find(x => x.actief);
      const ag = lijstVan(k, act?.naam);
      ok(/Je AI-agenten/.test(act?.naam || "") && ag?.open, `Je AI-agenten actief met eigen lijstje (${ag?.subs.map(s => s.naam + " " + s.aantal).join("; ")})`);
      const presN = ag?.subs.filter(s => /Presentatie/.test(s.naam));
      ok(presN?.length === 1 && presN[0].aantal === "2", `zelfde project in 'Mee bezig' en 'Klaar' = één knopje, opgeteld (${presN?.map(s => s.aantal)})`);
      ok(!lijstVan(k, "🤖 Ter beoordeling").open, "Ter beoordeling is weer ingeklapt");
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechtsproj-ai-agenten-${width}.png` });
    } else ok(false, "kopje Je AI-agenten niet gevonden");
    // ---------- Taken (per project): deelproject onder het hoofdproject ----------
    await page.goto(URL0 + "#taken"); await page.waitForTimeout(400);
    k = await lees(page);
    console.log("    Taken-kopjes:", k.knoppen.map(x => x.naam).join(" | "));
    ok(!kop(k, "Nieuwe huisstijl"), "deelproject staat niet meer als los kopje");
    const ws = lijstVan(k, "Website vernieuwen");
    // één deelproject = minder dan twee onderdelen: geen lijstje (regel 'minstens twee')
    ok(!ws, "Website vernieuwen met één deelproject: geen lijstje (minstens twee)");
    // tweede deelproject erbij
    await page.evaluate(async () => { const m = await import("/js/data.js"); const D = m.opslag.d; const s = D.projecten.find(p => p.id === "deelsite");
      D.projecten.push({ ...s, id: "deelsite2", titel: "Nieuwe teksten" }); m.bewaar(); });
    await page.reload(); await page.waitForSelector("#main h1"); await page.waitForTimeout(400);
    await page.evaluate(() => { const h = document.querySelector('#main h2[data-proj]:not([data-subvan])'); const w = [...document.querySelectorAll("#main h2[data-proj]")].find(x => /Website vernieuwen/.test(x.textContent) && !x.dataset.subvan); scrollTo(0, scrollY + w.getBoundingClientRect().top - 80); });
    await page.waitForTimeout(300);
    k = await lees(page);
    const ws2 = lijstVan(k, "Website vernieuwen");
    ok(ws2?.open && ws2.subs.map(s => s.naam).sort().join() === "Nieuwe huisstijl,Nieuwe teksten", `Website vernieuwen: deelprojecten eronder (${ws2?.subs.map(s => s.naam + " " + s.aantal).join("; ")})`);
    ok(ws2?.subs.find(s => s.naam === "Nieuwe huisstijl")?.aantal === "2", "aantal taken van het deelproject klopt");
    ok(k.lijsten.filter(l => l.open).length === 1, "alleen dat lijstje open");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechtsproj-taken-${width}.png` });
    // in het deelproject scrollen: hoofdproject blijft actief, deelproject licht op
    await page.evaluate(() => { const h = [...document.querySelectorAll("#main h2[data-subvan]")].find(x => /Nieuwe huisstijl/.test(x.textContent)); scrollTo(0, scrollY + h.getBoundingClientRect().top - 80); });
    await page.waitForTimeout(300);
    k = await lees(page);
    const onder = await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 4);
    const wsSubs = lijstVan(k, "Website vernieuwen")?.subs || [];
    if (onder && !kop(k, "Website vernieuwen")?.actief) console.log("    (overgeslagen: pagina te kort om het deelproject bovenaan te krijgen; onderaan licht het laatste kopje op, zoals in v243)");
    else ok(kop(k, "Website vernieuwen")?.actief && (wsSubs.find(s => s.naam === "Nieuwe huisstijl")?.actief || (onder && wsSubs.filter(s => s.actief).length === 1)),
      `in een deelproject: hoofdproject actief, deelproject licht op (actief: ${k.knoppen.find(x => x.actief)?.naam}; ${wsSubs.filter(s => s.actief).map(s => s.naam)}${onder ? ", pagina onderaan" : ""})`);
    // ---------- Vandaag: geen projectindeling → geen lijstjes ----------
    await page.goto(URL0 + "#vandaag"); await page.waitForTimeout(400);
    k = await lees(page);
    ok(k.knoppen.length >= 2 && !k.lijsten.length, `Vandaag: geen projectlijstjes (${k.knoppen.length} kopjes)`);
    ok(k.paginaBreed <= width, "niets buiten beeld");
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
  // ---------- klein scherm: geen kolom ----------
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag"); await vul(page); await page.reload(); await page.waitForSelector("#main h1");
    for (const v of ["ai", "taken"]) {
      await page.goto(URL0 + "#" + v); await page.waitForTimeout(300);
      const k = await lees(page);
      ok(!k.knoppen.length && !k.lijsten.length && k.paginaBreed <= width, `${v}: geen kolom, pagina past (${k.paginaBreed} px)`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechtsproj-${v}-${width}.png`, fullPage: false });
    }
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ rechter kolom, projecten per kopje: alles goed");
process.exit(fouten ? 1 : 0);
