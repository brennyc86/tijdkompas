// Tijdkompas — test v245/v246: rechter kolom, onder elke agent alleen wat nu speelt: echt aan het werk (naam + balkje),
// volgens de planning binnen 30 min ('start 22:45') en voltooid < 5 min ('voltooid'). Oude 'bezig' zonder activiteit: weg.
// v247/v248: klik op een naam → kaart midden in beeld en omlijnd, met één klik, ook ver weg en als de pagina tijdens het scrollen verandert.
// Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node rechts-agenttaken-browser.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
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
const LANG = "Een heel erg lange taaknaam die nooit op één regel in de smalle rechter kolom past, ook niet op 1920";

async function vul(page) {
  await page.evaluate(async (LANG) => {
    const m = await import("/js/data.js"); m.opslag.demo(); const D = m.opslag.d; D.demo = false;
    const iso = (min) => new Date(Date.now() + min * 60000).toISOString(), ov = D.overzichten[0].id;
    D.aiToegang = [{ id: "c".repeat(40), aid: "aClaude", naam: "Claude", toegang: [] }, { id: "d".repeat(40), aid: "aGrok", naam: "Grok", toegang: [] }];
    const basis = D.taken[0];
    const T = (id, titel, status, agent, log, meer = {}) => ({ ...basis, id, titel, project: null, overzicht: ov, status: "open", klaarOp: null, links: [], wachtOp: [], deadline: null, streef: null, schatting: null,
      ai: { aan: true, agent, status, deeltaken: [], log, chat: [], opmerking: "" }, ...meer });
    const L = (min, tekst, door = "Claude") => ({ id: "l" + Math.random().toString(36).slice(2), t: iso(min), door, tekst });
    D.taken.push(
      T("b40", "Logo maken", "bezig", "aClaude", [L(-20, "Status: AI is bezig"), L(-10, "Voortgang: 40%")]),
      T("blang", LANG, "bezig", "aClaude", [L(-30, "Status: AI is bezig")], { schatting: 60 }),
      T("bzonder", "Zonder schatting", "bezig", "aClaude", [L(-5, "Status: AI is bezig")]),
      T("v2", "Net klaar", "beoordelen", "aClaude", [L(-30, "Status: AI is bezig"), L(-2, "Status: Ter beoordeling")]),
      T("v4", "Bijna weg", "beoordelen", "aClaude", [L(-30, "Status: AI is bezig"), L(-4.5, "Status: Ter beoordeling")]),
      T("v7", "Al lang klaar", "beoordelen", "aClaude", [L(-30, "Status: AI is bezig"), L(-7, "Status: Ter beoordeling")]),
      T("vgeen", "Klaar zonder logregel", "beoordelen", "aClaude", [L(-30, "Status: AI is bezig")]),
      T("vaf", "Goedgekeurd", "beoordelen", "aClaude", [L(-30, "Status: AI is bezig"), L(-1, "Status: Ter beoordeling")], { status: "klaar", klaarOp: iso(-0.5) }),
      T("open1", "Eerste in de rij", "open", "aClaude", [L(-30, "Aangemaakt door jou", "jij")]),
      T("p20", "Over twintig minuten", "open", "aClaude", [L(-30, "Aangemaakt door jou", "jij")], { aiPlan: { stand: "datum", start: iso(20) } }),
      T("p45", "Over drie kwartier", "open", "aClaude", [L(-30, "Aangemaakt door jou", "jij")], { aiPlan: { stand: "datum", start: iso(45) } }),
      T("oud", "Oude bezig met schatting", "bezig", "aClaude", [L(-3 * 1440, "Status: AI is bezig")], { schatting: 60 }),
      T("oud2", "Oude bezig zonder schatting", "bezig", "aClaude", [L(-120, "Status: AI is bezig")]),
      T("lang", "Lange klus", "bezig", "aClaude", [L(-120, "Status: AI is bezig"), L(-100, "Voortgang: 20%, nog 6 uur")]),
      T("vraag", "Wacht op jou", "bezig", "aClaude", [L(-6, "Status: AI is bezig")], { ai: { aan: true, agent: "aClaude", status: "bezig", deeltaken: [], log: [L(-6, "Status: AI is bezig")], opmerking: "",
        chat: [{ id: "q1", t: iso(-3), van: "ai", naam: "Claude", tekst: "Welke kleur?", vraag: true }] } }),
      T("g1", "Grok-werk", "bezig", "aGrok", [L(-8, "Status: AI is bezig", "Grok"), L(-4, "Voortgang: 70%", "Grok")]));
    m.bewaar(); localStorage.setItem("tk_actief", JSON.stringify(D.overzichten.map(o => o.id)));
  }, LANG);
}
const lees = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#rechts [data-ragent]")].map(a => [a.dataset.ragent,
  [...a.querySelectorAll("[data-rtaak]")].map(r => { const n = r.querySelector(".rtnaam"), b = r.querySelector(".rtbalk"), v = r.querySelector(".rtvoltooid, .rtstart"), rb = a.getBoundingClientRect();
    return { id: r.dataset.rtaak, naam: n.textContent, afgekapt: n.scrollWidth > n.clientWidth + 1, ellipsis: getComputedStyle(n).textOverflow, balk: b ? (b.getAttribute("aria-valuenow") ?? "?") : null,
      onbekend: !!b?.classList.contains("onbekend"), voltooid: r.querySelector(".rtvoltooid")?.textContent || null, kleurV: v ? getComputedStyle(v).color : null, kleurB: b ? getComputedStyle(b.querySelector("i")).backgroundColor : null,
      gat: b || v ? Math.round((b || v).getBoundingClientRect().left - n.getBoundingClientRect().right) : null, binnen: (b || v) ? (b || v).getBoundingClientRect().right <= rb.right + 0.5 : true,
      hoog: Math.round(r.getBoundingClientRect().height) }; })])));

const browser = await pw.chromium.launch({ executablePath: chrome });
try {
  for (const [width, height] of [[1440, 900], [1920, 1080]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height } });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.clock.install();
    await page.goto(URL0 + "#vandaag"); await vul(page); await page.reload(); await page.waitForSelector("#main h1"); await page.waitForTimeout(300);
    let k = await lees(page);
    const c = Object.fromEntries((k.aClaude || []).map(r => [r.id, r]));
    console.log("    Claude:", (k.aClaude || []).map(r => `${r.naam.slice(0, 20)}=${r.voltooid || r.balk}`).join(" | "));
    // zelfde percentage als de grote balk bij de taak (zelfde berekening: 40% na 10 min → ± 80% nu)
    const hoofd = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#main [data-aibalk] [role=progressbar]")].map(e => [e.closest("[data-aibalk]").dataset.aibalk, e.getAttribute("aria-valuenow")])));
    ok(c.b40 && +c.b40.balk > 40 && (hoofd.b40 == null || hoofd.b40 === c.b40.balk), `bezig met 'Voortgang: 40%' 10 min geleden: ${c.b40?.balk}% (balk bij de taak: ${hoofd.b40 ?? "niet in beeld"})`);
    ok(c.blang && +c.blang.balk >= 45 && +c.blang.balk <= 55, `bezig met geschatte tijd 60 min, 30 min bezig: ± 50% (${c.blang?.balk})`);
    ok(c.bzonder?.onbekend, "bezig zonder schatting: balkje zonder percentage (gestreept)");
    ok(c.blang?.afgekapt && c.blang.ellipsis === "ellipsis", "lange naam afgekapt met …");
    ok(Object.values(c).every(r => r.hoog <= 22), `één regel per taak (hoogste ${Math.max(...Object.values(c).map(r => r.hoog))} px)`);
    ok(Object.values(c).every(r => r.gat != null && r.gat >= 0 && r.gat <= 10 && r.binnen), `balk/voltooid direct achter de naam en binnen het blok (${Object.values(c).map(r => r.gat).join(",")})`);
    ok(c.b40 && c.b40.gat <= 10, "korte naam: balkje direct erachter (niet uitgelijnd naar rechts)");
    ok(c.v2?.voltooid === "voltooid" && !c.v2.balk, "2 min geleden klaar gemeld: 'voltooid' i.p.v. balk");
    ok(c.v2?.kleurV === c.b40?.kleurB, `'voltooid' in de kleur van de balk (${c.v2?.kleurV} = ${c.b40?.kleurB})`);
    ok(c.v4?.voltooid === "voltooid", "4,5 min geleden: nog 'voltooid'");
    ok(!c.v7, "7 min geleden: weg");
    ok(!c.vgeen, "klaar zonder betrouwbaar tijdstip: niet getoond (niet vanaf het laden gerekend)");
    ok(c.vaf?.voltooid === "voltooid", "al goedgekeurd (afgerond) binnen 5 min: 'voltooid'");
    const st = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#rechts [data-ragent="aClaude"] .rtaak.straks')].map(r => [r.dataset.rtaak, r.querySelector(".rtstart").textContent])));
    const klok20 = await page.evaluate(() => new Date(Math.round((Date.now() + 20 * 60000) / 300000) * 300000).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }));
    ok(st.open1 === "start nu", `planning: eerste in de rij → '${st.open1}'`);
    ok(st.p20 === "start " + klok20 && !c.p20.balk && !c.p20.voltooid, `planning over 20 min → '${st.p20}' (verwacht 'start ${klok20}'), geen balk`);
    ok(!c.p45, "planning over 45 min: (nog) niet getoond");
    ok(!c.oud && !c.oud2, "oude 'bezig' zonder activiteit (3 dagen / 2 uur stil): niet getoond");
    ok(c.lang && +c.lang.balk > 20, `lange klus: 100 min geen bericht, maar volgens eigen melding nog uren bezig → getoond (${c.lang?.balk}%)`);
    ok(!c.vraag, "bezig maar wacht op jouw antwoord: niet getoond");
    const volg = (k.aClaude || []).map(r => r.id), pos = (id) => volg.indexOf(id);
    ok(pos("b40") < pos("open1") && pos("p20") < pos("v2"), `volgorde: aan het werk, dan gepland, dan voltooid (${volg.join(",")})`);
    ok(!c.g1 && (k.aGrok || []).length === 1 && k.aGrok[0].id === "g1" && +k.aGrok[0].balk >= 70, `Grok-taak alleen onder Grok (${k.aGrok?.map(r => r.balk)}%)`);
    ok(await page.evaluate(() => /\d+ bezig/.test(document.querySelector('#rechts [data-ragent="aClaude"] .rtaken')?.textContent || "")), "regel 'n bezig · …' staat er nog");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/rechts-agenttaken-${width}.png` });
    if (SHOTS) await page.locator('#rechts [data-rblok="agenten"]').screenshot({ path: `${SHOTS}/rechts-agenttaken-blok-${width}.png` });
    // na een tijdje: zonder opnieuw laden verdwijnt 'Bijna weg' (4,5 → 5,5 min) en loopt de balk op
    const scroll0 = await page.evaluate(() => { const r = document.getElementById("rechts"); return r.scrollTop; });
    await page.clock.fastForward("01:00"); await page.waitForTimeout(300);
    k = await lees(page);
    const c2 = Object.fromEntries((k.aClaude || []).map(r => [r.id, r]));
    ok(!c2.v4 && c2.v2?.voltooid === "voltooid", "na 1 minuut (vanzelf ververst): 'Bijna weg' verdwenen, 'Net klaar' nog 'voltooid'");
    ok(+c2.blang?.balk > +c.blang?.balk, `balkje loopt vanzelf op (${c.blang?.balk} → ${c2.blang?.balk})`);
    await page.clock.fastForward("03:00"); await page.waitForTimeout(300);
    k = await lees(page);
    ok(!(k.aClaude || []).some(r => r.id === "v2" || r.id === "vaf"), "na 5 minuten: alle 'voltooid' weg");
    await page.clock.fastForward("14:00"); await page.waitForTimeout(300);
    k = await lees(page);
    ok((k.aClaude || []).some(r => r.id === "p45"), `na 18 minuten: taak die over ± 27 min start verschijnt vanzelf (${(k.aClaude || []).map(r => r.id)})`);
    ok(await page.evaluate((s) => document.getElementById("rechts").scrollTop === s, scroll0), "kolom springt niet bij verversen");
    // op het AI-scherm hetzelfde blok
    await page.goto(URL0 + "#ai"); await page.waitForTimeout(300);
    k = await lees(page);
    ok((k.aClaude || []).some(r => r.id === "b40"), "AI-scherm: lijstje staat er ook");
    const gelijk = await page.evaluate(() => [...document.querySelectorAll("#rechts [data-rtaak]")].filter(r => r.querySelector(".rtbalk:not(.onbekend)")).map(r => {
      const m = document.querySelector(`#main [data-aibalk="${r.dataset.rtaak}"] [role=progressbar]`); return m ? [r.querySelector(".rtbalk").getAttribute("aria-valuenow"), m.getAttribute("aria-valuenow")] : null; }).filter(Boolean));
    ok(gelijk.length >= 2 && gelijk.every(([a, b]) => a === b), `AI-scherm: balkje rechts = balk bij de taak (${gelijk.map(x => x.join("=")).join(", ")})`);
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
  // ---------- v247: klik op een taaknaam → naar de kaart op het AI-scherm, midden in beeld ----------
  for (const [width, height] of [[1440, 900], [1920, 1080]]) {
    console.log(`— klikken, ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height } });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag"); await vul(page);
    // 'Net klaar' in een project dat op het AI-scherm uit staat; 'Bijna weg' gedempt
    await page.evaluate(async () => { const m = await import("/js/data.js"); const D = m.opslag.d;
      const pres = D.projecten.find(p => p.titel === "Presentatie boordcomputer"); D.taken.find(t => t.id === "v2").project = pres.id;
      D.instellingen = { ...(D.instellingen || {}), aiProjUit: [pres.id], aiGedempt: { v4: new Date().toISOString() } }; m.bewaar(); });
    await page.reload(); await page.waitForSelector("#main h1"); await page.waitForTimeout(300);
    const midden = (sel) => page.evaluate((sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect();
      return { mid: Math.round(r.top + r.height / 2), half: Math.round(innerHeight / 2), y: scrollY, max: document.documentElement.scrollHeight - innerHeight, focus: document.activeElement === el, flits: el.classList.contains("rflits"), hash: location.hash }; }, sel);
    const goedMidden = (m) => m && (Math.abs(m.mid - m.half) <= 40 || m.y <= 1 || m.y >= m.max - 1);
    const knop = await page.evaluate(() => { const b = document.querySelector('#rechts [data-rnaartaak="b40"]'); return b ? { tag: b.tagName, type: b.type, label: b.getAttribute("aria-label") } : null; });
    ok(knop?.tag === "BUTTON" && knop.type === "button" && /naar de taak/.test(knop.label || ""), `taaknaam is een knop met uitleg (${knop?.label})`);
    for (const [id, sel, wat] of [["b40", '#main .item[data-id="b40"]', "aan het werk (vanaf Vandaag)"], ["blang", '#main .item[data-id="blang"]', "aan het werk, lange naam"],
      ["v2", '#main .aiklaar[data-id="v2"]', "voltooid, project staat uit"], ["v4", '#main .aiklaar[data-id="v4"]', "voltooid, gedempt"],
      ["p20", '#main .item[data-id="p20"]', "start over 20 min"]]) {
      await page.click(`#rechts [data-rnaartaak="${id}"]`); await page.waitForTimeout(1200);
      const m = await midden(sel);
      ok(m && m.hash === "#ai" && goedMidden(m) && m.focus && m.flits, `${wat}: kaart midden in beeld, focus en oplichten (${m ? `midden ${m.mid} / ${m.half}, focus ${m.focus}, flits ${m.flits}` : "niet gevonden"})`);
      if (id === "v2" && SHOTS) await page.screenshot({ path: `${SHOTS}/rechts-klik-v2-${width}.png` });
    }
    const raket = await page.evaluate(() => !!document.querySelector('#main .aiklaar[data-id="v2"] [data-aigoed]'));
    ok(raket, "bij de kaart staat de goedkeurknop (raketje)");
    const inst = await page.evaluate(async () => { const m = await import("/js/data.js"); return { uit: m.opslag.d.instellingen.aiProjUit.length, demp: Object.keys(m.opslag.d.instellingen.aiGedempt || {}).length }; });
    ok(inst.uit === 1 && inst.demp === 1, "je instellingen (project uit, gedempt) zijn niet veranderd");
    // afgerond (goedgekeurd) staat niet meer op het AI-scherm: dan opent het taakvenster
    await page.click('#rechts [data-rnaartaak="vaf"]'); await page.waitForTimeout(800);
    ok(await page.evaluate(() => !!document.querySelector("dialog[open]")), "al goedgekeurd: het taakvenster gaat open");
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
  // ---------- v248: lange pagina, doel ver weg, vloeiend scrollen, en de pagina verandert tijdens het scrollen ----------
  for (const [width, height] of [[1440, 900], [1920, 1080]]) {
    console.log(`— ver scrollen, ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, reducedMotion: "no-preference" });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag"); await vul(page);
    // 40 extra taken ter beoordeling (lange pagina) en een taak waar aan gewerkt wordt in een project dat uit staat
    await page.evaluate(async () => { const m = await import("/js/data.js"); const D = m.opslag.d;
      const iso = (min) => new Date(Date.now() + min * 60000).toISOString(), b = D.taken.find(t => t.id === "b40");
      const pres = D.projecten.find(p => p.titel === "Presentatie boordcomputer");
      for (let i = 0; i < 40; i++) D.taken.push({ ...b, id: "extra" + i, titel: "Extra klus " + i, ai: { ...b.ai, status: "beoordelen", log: [{ id: "x" + i, t: iso(-60), door: "Claude", tekst: "Status: Ter beoordeling" }] } });
      D.taken.push({ ...b, id: "pv", titel: "Verweg in uitgezet project", project: pres.id, ai: { ...b.ai, log: [{ id: "pv1", t: iso(-3), door: "Claude", tekst: "Status: AI is bezig" }] } });
      D.instellingen = { ...(D.instellingen || {}), aiProjUit: [pres.id] }; m.bewaar(); });
    await page.reload(); await page.waitForSelector("#main h1"); await page.waitForTimeout(300);
    const staat = (id) => page.evaluate((id) => { const el = document.querySelector(`#main .item[data-id="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect();
      return { mid: Math.round(r.top + r.height / 2), half: Math.round(innerHeight / 2), y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight, focus: document.activeElement === el, flits: el.classList.contains("rflits"), hash: location.hash }; }, id);
    const goed = (m) => m && (Math.abs(m.mid - m.half) <= 30 || m.y <= 1 || m.y >= m.max - 1);
    const storingen = {
      geen: async () => {},
      "render tijdens het scrollen": async () => { for (const t of [150, 250, 200]) { await page.waitForTimeout(t); await page.evaluate(async () => { const m = await import("/js/data.js"); m.bewaar(); }); } },
      "pagina groeit tijdens het scrollen": async () => { await page.waitForTimeout(200); await page.evaluate(() => { const d = document.createElement("div"); d.style.height = "900px"; d.className = "testblok"; document.getElementById("main").prepend(d); }); },
    };
    for (const [id, wat] of [["b40", "ver weg"], ["pv", "ver weg, project uitgezet"]]) for (const [naam, storing] of Object.entries(storingen)) {
      await page.goto(URL0 + "#vandaag"); await page.waitForTimeout(250); await page.evaluate(() => scrollTo(0, 0));
      await page.click(`#rechts [data-rnaartaak="${id}"]`);
      await page.waitForTimeout(120);
      const vroeg = await staat(id);
      await storing();
      let m = null; for (let i = 0; i < 30; i++) { await page.waitForTimeout(100); m = await staat(id); if (goed(m) && m.flits) break; }
      ok(!vroeg?.flits, `${wat}, ${naam}: nog niet omlijnd zolang hij onderweg is`);
      ok(m && m.hash === "#ai" && goed(m) && m.flits && m.focus, `${wat}, ${naam}: met één klik midden in beeld en omlijnd (${m ? `midden ${m.mid} / ${m.half}, scroll ${m.y} van ${m.max}, flits ${m.flits}, focus ${m.focus}` : "niet gevonden"})`);
      await page.waitForTimeout(600);
      const later = await staat(id);
      ok(goed(later), `${wat}, ${naam}: blijft daarna in het midden staan (${later?.mid} / ${later?.half})`);
      if (SHOTS && naam === "render tijdens het scrollen") await page.screenshot({ path: `${SHOTS}/rechts-ver-${id}-${width}.png` });
    }
    // zelf scrollen tijdens het springen: dan stopt het (geen gevecht om de scrollbalk)
    await page.goto(URL0 + "#vandaag"); await page.waitForTimeout(250); await page.evaluate(() => scrollTo(0, 0));
    await page.click('#rechts [data-rnaartaak="b40"]'); await page.waitForTimeout(150);
    await page.mouse.move(600, 400); await page.mouse.wheel(0, -400); await page.waitForTimeout(150);
    const y1 = await page.evaluate(() => scrollY); await page.mouse.wheel(0, -300); await page.waitForTimeout(1500);
    const y2 = await page.evaluate(() => scrollY);
    ok(y2 <= y1, `zelf scrollen breekt het springen af (${Math.round(y1)} → ${Math.round(y2)})`);
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag"); await vul(page); await page.reload(); await page.waitForSelector("#main h1");
    for (const v of ["vandaag", "ai"]) {
      await page.goto(URL0 + "#" + v); await page.waitForTimeout(300);
      const n = await page.evaluate(() => ({ rij: document.querySelectorAll("[data-rtaak]").length, breed: document.documentElement.scrollWidth }));
      ok(!n.rij && n.breed <= width, `${v}: geen kolom en geen lijstje (${n.breed} px)`);
    }
    ok(!paginaFouten.length, "geen fouten in de pagina" + (paginaFouten.length ? ": " + paginaFouten.join(" | ") : ""));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ rechter kolom, taken per agent: alles goed");
process.exit(fouten ? 1 : 0);
