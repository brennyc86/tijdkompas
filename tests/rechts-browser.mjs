// Tijdkompas — test v243: de rechter kolom op grote schermen (springknoppen met aantallen, gebruik van je agents).
// Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node rechts-browser.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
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

// demo-gegevens + twee agents: Claude met 5 uur/week uit de statusregel, Grok met tokens en een bereikte limiet
async function vul(page) {
  await page.evaluate(async () => {
    const m = await import("/js/data.js"); m.opslag.demo(); const D = m.opslag.d; D.demo = false;
    const iso = (min) => new Date(Date.now() + min * 60000).toISOString(), ov = D.overzichten[0].id;
    D.aiToegang = [{ id: "c".repeat(40), aid: "aClaude", naam: "Claude", toegang: [] }, { id: "d".repeat(40), aid: "aGrok", naam: "Grok", toegang: [] },
      { id: "e".repeat(40), aid: "aGem", naam: "Gemini", toegang: [] }];
    D.aiGebruik = { aClaude: { dienst: "claude", t: iso(-5), five_hour: { pct: 42, reset: iso(130) }, seven_day: { pct: 93, reset: iso(3000) } },
      aGrok: { dienst: "grok", t: iso(-3), tokens: { over: 25000, limiet: 100000, reset: iso(40) } } };
    D.aiWacht = { aGrok: { soort: "limiet", tekst: "rate limit", waar: "", tot: iso(60), t: iso(-12), naam: "Grok", door: "", taak: "algemeen" } };
    const basis = D.taken[0], T = (id, titel, status, agent, meer = {}) => ({ ...basis, id, titel, project: null, overzicht: ov, status: "open", klaarOp: null, links: [], wachtOp: [], deadline: null, streef: null,
      ai: { aan: true, agent, status, deeltaken: [], log: [{ id: "l" + id, t: iso(-20), door: "Claude", tekst: "Status: AI is bezig" }], chat: [], opmerking: "", ...meer } });
    D.taken.push(T("ra1", "Rechter kolom bouwen", "bezig", "aClaude"), T("ra2", "Logo's vergelijken", "beoordelen", "aClaude"),
      T("ra3", "Vraagje", "bezig", "aClaude", { chat: [{ id: "q1", t: iso(-10), van: "ai", naam: "Claude", tekst: "Welke kleur?", vraag: true }] }),
      T("ra4", "Grok-klus", "open", "aGrok"));
    m.bewaar(); localStorage.setItem("tk_actief", JSON.stringify(D.overzichten.map(o => o.id)));
  });
}
const kolom = (page) => page.evaluate(() => {
  const a = document.getElementById("rechts"), r = a?.getBoundingClientRect(), m = document.getElementById("main").getBoundingClientRect();
  return { zichtbaar: !!a && !a.hidden && getComputedStyle(a).display !== "none" && r.width > 0, links: r?.left, breed: r?.width, mainRechts: m.right, mainBreed: m.width,
    knoppen: [...document.querySelectorAll("#rechts [data-rsprong]")].map(b => ({ naam: b.querySelector(".rsnaam").textContent, aantal: b.querySelector(".rsaantal")?.textContent || "" })),
    agents: [...document.querySelectorAll("#rechts [data-ragent]")].map(x => ({ aid: x.dataset.ragent, tekst: x.innerText.replace(/\s+/g, " "), meters: [...x.querySelectorAll("[role=meter]")].map(e => +e.getAttribute("aria-valuenow")) })),
    paginaBreed: document.documentElement.scrollWidth };
});

const browser = await pw.chromium.launch({ executablePath: chrome });
try {
  // ---------- groot scherm ----------
  for (const [width, height] of [[1440, 900], [1920, 1080]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height } });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag"); await vul(page); await page.reload(); await page.waitForSelector("#main h1");
    let k = await kolom(page);
    ok(k.zichtbaar && k.links >= k.mainRechts - 1 && k.breed >= 279 && k.breed <= Math.max(300, width - 1499), `kolom rechts naast de inhoud (${Math.round(k.links)} ≥ ${Math.round(k.mainRechts)}, ${Math.round(k.breed)} px breed)`);
    ok(k.paginaBreed <= width, "pagina niet breder dan het scherm");
    const fabR = await page.evaluate(() => document.getElementById("nieuwKnop").getBoundingClientRect().right);
    ok(fabR <= k.links - 8, `＋-knop links van de kolom (${Math.round(fabR)} ≤ ${Math.round(k.links)})`);
    const kn = Object.fromEntries(k.knoppen.map(x => [x.naam, x.aantal]));
    console.log("    knoppen:", JSON.stringify(k.knoppen));
    ok(kn["Vandaag gepland"] === "0 taken", `Vandaag gepland: ${kn["Vandaag gepland"]}`);
    ok(/^\d+ taken?$/.test(kn["⚡ Doen, nog niet ingepland"] || ""), `Doen: ${kn["⚡ Doen, nog niet ingepland"]}`);
    const doenEcht = await page.evaluate(() => { const h = [...document.querySelectorAll("#main h3")].find(x => x.dataset.sprong === "⚡ Doen, nog niet ingepland"); return h.nextElementSibling.querySelectorAll(".item").length; });
    ok(kn["⚡ Doen, nog niet ingepland"] === `${doenEcht} ${doenEcht === 1 ? "taak" : "taken"}`, `aantal klopt met de rijen eronder (${doenEcht})`);
    ok(/^\d+ (afspraak|afspraken)$/.test(kn["Vandaag in je agenda"] || ""), `agenda: ${kn["Vandaag in je agenda"]}`);
    ok(/^\d+ doel(en)?$/.test(kn["🎯 Koers"] || ""), `Koers telt doelen: ${kn["🎯 Koers"]}`);
    ok(/deadlines?$/.test(kn["Deadlines (7 dagen)"] || ""), `deadlines: ${kn["Deadlines (7 dagen)"]}`);
    // springen
    const voor = await page.evaluate(() => scrollY);
    await page.click('#rechts [data-rsprong]:has-text("Deadlines")'); await page.waitForTimeout(900);
    const sp = await page.evaluate(() => { const h = [...document.querySelectorAll("#main h3")].find(x => x.dataset.sprong === "Deadlines (7 dagen)"); return { top: h.getBoundingClientRect().top, y: scrollY, max: document.documentElement.scrollHeight - innerHeight }; });
    ok(sp.y > voor && (Math.abs(sp.top - 70) < 12 || sp.y >= sp.max - 2), `knop springt naar het kopje (kop op ${Math.round(sp.top)} px, scroll ${sp.y})`);
    await page.click('#rechts [data-rsprong]:has-text("Doen")'); await page.waitForTimeout(900);
    const act = await page.evaluate(() => document.querySelector("#rechts .rsprongknop.actief .rsnaam")?.textContent);
    ok(act === "⚡ Doen, nog niet ingepland", `kopje waar je bent licht op: ${act}`);
    const kSticky = await page.evaluate(() => document.getElementById("rechts").getBoundingClientRect().top);
    ok(kSticky >= 40 && kSticky <= 60, `kolom blijft staan bij scrollen (boven op ${Math.round(kSticky)} px)`);
    // agents
    const ag = Object.fromEntries(k.agents.map(x => [x.aid, x]));
    ok(ag.aClaude && ag.aClaude.meters.join() === "42,93", `Claude: meters 5 uur en week (${ag.aClaude?.meters})`);
    ok(/2 bezig/.test(ag.aClaude?.tekst) && /1 te beoordelen/.test(ag.aClaude?.tekst), `Claude: taken (${ag.aClaude?.tekst})`);
    ok(ag.aGrok && ag.aGrok.meters.join() === "75" && /limiet tot/.test(ag.aGrok.tekst) && /25K over/.test(ag.aGrok.tekst) && /1 open/.test(ag.aGrok.tekst), `Grok: tokens + limiet (${ag.aGrok?.tekst})`);
    ok(ag.aGem && !ag.aGem.meters.length && /geen verbruik bekend/.test(ag.aGem.tekst), `Gemini zonder gegevens: eerlijk 'geen verbruik bekend'`);
    ok(await page.evaluate(() => document.querySelector('#rechts .aimeter.vol')?.getAttribute("aria-valuenow")) === "93", "93% kleurt als vol");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechts-vandaag-${width}.png` });
    // Alle details → AI-scherm bij Gebruik en limieten
    await page.click("#rechts [data-rnaar]"); await page.waitForTimeout(1200);
    const naar = await page.evaluate(() => ({ hash: location.hash, top: document.getElementById("aiGebruik")?.getBoundingClientRect().top }));
    ok(naar.hash === "#ai" && naar.top != null && naar.top < 200, `Alle details → AI-scherm, Gebruik en limieten in beeld (${Math.round(naar.top)} px)`);
    k = await kolom(page);
    const kn2 = Object.fromEntries(k.knoppen.map(x => [x.naam, x.aantal]));
    console.log("    AI-knoppen:", JSON.stringify(k.knoppen));
    ok(kn2["❓ Vragen"] === "1 vraag", `AI: vragen ${kn2["❓ Vragen"]}`);
    ok(kn2["🤖 Ter beoordeling"] === "1 taak", `AI: ter beoordeling ${kn2["🤖 Ter beoordeling"]}`);
    ok(kn2["Je agenten"] === "3 agents" && "Gebruik en limieten" in kn2, `AI: agenten ${kn2["Je agenten"]} + Gebruik en limieten`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechts-ai-${width}.png` });
    for (const v of ["taken", "matrix", "agenda", "projecten", "boodschappen", "instellingen"]) {
      await page.goto(URL0 + "#" + v); await page.waitForTimeout(300);
      k = await kolom(page);
      ok(k.zichtbaar && k.paginaBreed <= width, `${v}: kolom staat er (${k.knoppen.length} knoppen), niets buiten beeld`);
      if (v === "matrix") ok(k.knoppen.length === 4 && k.knoppen.every(x => /^\d+ (taak|taken|item|items|project|projecten)$/.test(x.aantal)), `Matrix: vier vakken met aantal (${k.knoppen.map(x => x.naam + " " + x.aantal).join("; ")})`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechts-${v}-${width}.png` });
    }
    await page.goto(URL0 + "#taken"); await page.waitForTimeout(300);
    k = await kolom(page);
    const tb = await page.evaluate(() => { const r = document.querySelector("#main .titelbalk .rechts")?.getBoundingClientRect(); return r ? { h: r.height, w: r.width } : null; });
    ok(tb && tb.h > 20 && tb.h < 80 && tb.w > 50, `Taken: '＋ Project' rechts in de titelbalk ongewijzigd (${tb && Math.round(tb.w) + "×" + Math.round(tb.h)})`);
    ok(k.knoppen.some(x => /taken?$/.test(x.aantal)), `Taken: per project het aantal (${k.knoppen.map(x => x.naam + " " + x.aantal).join("; ")})`);
    // smaller maken → kolom weg, weer breder → terug
    await page.setViewportSize({ width: 1100, height }); await page.waitForTimeout(300);
    k = await kolom(page);
    ok(!k.zichtbaar && k.paginaBreed <= 1100, "smaller dan 1360 px: kolom weg");
    await page.setViewportSize({ width, height }); await page.waitForTimeout(300);
    ok((await kolom(page)).zichtbaar, "weer breed: kolom terug");
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
  // ---------- telefoon en kleiner scherm: niets verandert ----------
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag"); await vul(page); await page.reload(); await page.waitForSelector("#main h1");
    for (const v of ["vandaag", "ai", "taken"]) {
      await page.goto(URL0 + "#" + v); await page.waitForTimeout(300);
      const k = await kolom(page);
      ok(!k.zichtbaar && !k.knoppen.length && k.paginaBreed <= width, `${v}: geen kolom, pagina past (${k.paginaBreed} px)`);
      const mainBreed = await page.evaluate(() => document.getElementById("main").getBoundingClientRect().width);
      ok(width < 700 ? mainBreed >= width - 1 : mainBreed >= width - 201, `${v}: inhoud even breed als voorheen (${Math.round(mainBreed)} px)`);
      if (v === "taken") { const tb = await page.evaluate(() => { const r = document.querySelector("#main .titelbalk .rechts")?.getBoundingClientRect(); return r ? { h: r.height, w: r.width } : null; });
        ok(tb && tb.h > 20 && tb.h < 80 && tb.w > 50, `Taken: '＋ Project' in de titelbalk zichtbaar (${tb && Math.round(tb.w) + "×" + Math.round(tb.h)})`); }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechts-${v}-${width}.png` });
    }
    const fab = await page.evaluate(() => { const r = document.getElementById("nieuwKnop").getBoundingClientRect(); return innerWidth - r.right; });
    ok(fab >= 14 && fab <= 26, `＋-knop op zijn oude plek (${Math.round(fab)} px van rechts)`);
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ rechter kolom: alles goed");
process.exit(fouten ? 1 : 0);
