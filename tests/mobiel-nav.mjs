// Tijdkompas — test: op een telefoon is elk menu-item onderin (Vandaag, AI, Matrix, Projecten, Taken, …) met één tik te openen.
// Eerder ving een onzichtbare melding (#toast, midden onderin, over de onderbalk heen) de tikken op Projecten/Taken op.
// Deze test zet rijke data neer (veel AI-projecten met deelprojecten, gesprekken, afgeronde taken, 'ook tonen in'),
// laat eerst een melding zien (en weer verdwijnen) en tikt dan op verschillende schermbreedtes elk menu-item aan:
//  - welk element vangt de tik op het midden van de knop (elementFromPoint)? Dat moet de knop zelf zijn;
//  - is het tikvlak groot genoeg (minstens 44 px hoog, en niet smaller dan 32 px);
//  - opent na de tik de juiste pagina, zonder melding 'kon niet worden opgebouwd'.
// Nodig: een lokale webserver in de repo (python3 -m http.server 18732) en Chromium via playwright-core.
// Draai met:  cd tests && node mobiel-nav.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_AIDATA=<json van de AI-link>)
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";

const require = createRequire(import.meta.url);
// Zonder TK_URL serveert de test de repo zelf via page.route (geen webserver nodig), zoals spraak-browser.mjs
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
const aiData = process.env.TK_AIDATA ? JSON.parse(fs.readFileSync(process.env.TK_AIDATA, "utf8")) : null;

const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };

// rijke data in de pagina zetten (zelfde vorm als de echte opslag)
async function zetData(page, ai) {
  await page.evaluate(async (ai) => {
    const m = await import("/js/data.js");
    m.opslag.demo();
    const d = m.opslag.d, lijst = d.overzichten[0].id, ander = d.overzichten[1]?.id || lijst;
    const nu = Date.now(), dag = 864e5;
    let n = 0; const id = () => "t" + (++n).toString(36) + Math.random().toString(36).slice(2, 6);
    d.aiToegang = [{ aid: "a-claude", naam: "Claude" }, { aid: "a-grok", naam: "Grok" }];
    const chat = (k) => Array.from({ length: k }, (_, i) => ({ id: id(), t: new Date(nu - (k - i) * 36e5).toISOString(), door: i % 2 ? "Claude" : "ik", tekst: "Bericht " + i + " — ".repeat(3) + "x".repeat(200) }));
    const log = (k) => Array.from({ length: k }, (_, i) => ({ id: id(), t: new Date(nu - (k - i) * 36e5).toISOString(), door: "Claude", tekst: "Logregel " + i + ": " + "y".repeat(300) }));
    const bron = ai?.taken?.length ? ai.taken.filter(x => x.soort === "project") : Array.from({ length: 7 }, (_, i) => ({ titel: "Project " + i, omschrijving: "Omschrijving ".repeat(80), taken: Array.from({ length: 6 + i * 5 }, (_, j) => ({ titel: `Taak ${i}.${j}`, omschrijving: "Uitleg ".repeat(40), status: ["bezig", "goedgekeurd", "beoordelen", "open"][j % 4] })) }));
    const st = { bezig: "bezig", beoordelen: "beoordelen", open: "open", vraag: "open" };
    for (let pi = 0; pi < 2; pi++) {   // twee lange projecten (zoals 'AutiUit.nl'), met de AI-projecten als deelprojecten
      const lang = { ...{ id: id(), titel: pi ? "AutiUit.nl" : "Websites", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 0, werkelijk: 0, status: "open", links: [], gedeeldMet: [], gemaakt: new Date(nu - 40 * dag).toISOString() }, type: "project", looptijd: "lang", overzicht: lijst, icoon: pi ? "🧩" : "🌐", ...(pi ? { ookIn: [ander] } : {}) };
      d.projecten.push(lang);
      bron.forEach((bp, bi) => {
        if (bi % 2 !== pi) return;
        const p = { id: id(), type: "project", titel: bp.titel, omschrijving: String(bp.omschrijving || "").slice(0, 3000), notitie: "", urgent: bi % 3 === 0, belangrijk: true, deadline: bi % 2 ? new Date(nu + bi * dag).toISOString().slice(0, 10) : "", streef: "", schatting: 0, werkelijk: 0, status: bp.status === "goedgekeurd" ? "klaar" : "open", ...(bp.status === "goedgekeurd" ? { klaarOp: new Date(nu - bi * dag).toISOString() } : {}), links: [], gedeeldMet: [], gemaakt: new Date(nu - 30 * dag).toISOString(), overzicht: lijst, ouder: lang.id, ai: { aan: true, agent: bi % 3 ? "a-claude" : "a-grok", status: "bezig", chat: chat(6), log: log(12) } };
        d.projecten.push(p);
        (bp.taken || []).forEach((bt, ti) => {
          const klaar = bt.status === "goedgekeurd";
          d.taken.push({ id: id(), type: "taak", titel: bt.titel, omschrijving: String(bt.omschrijving || "").slice(0, 3000), notitie: "", urgent: ti % 4 === 0, belangrijk: ti % 3 !== 0, deadline: ti % 5 ? "" : new Date(nu + ti * dag).toISOString().slice(0, 10), streef: "", schatting: 30, werkelijk: klaar ? 25 : 0,
            status: klaar ? "klaar" : "open", ...(klaar ? { klaarOp: new Date(nu - (ti % 9) * dag - ti * 6e5).toISOString(), klaarDoor: "ik" } : {}), links: [], gedeeldMet: [], wie: ["ik"], wachtOp: [], gemaakt: new Date(nu - 20 * dag).toISOString(),
            project: p.id, overzicht: lijst, ...(ti % 7 === 3 ? { ookIn: [ander] } : {}),
            ai: { aan: true, agent: p.ai.agent, status: st[bt.status] || "bezig", chat: chat(ti % 5), log: log(ti % 8), ...(bt.status === "beoordelen" ? { opmerking: "Klaar, graag bekijken" } : {}) },
            deeltaken: (bt.deeltaken || []).slice(0, 10) });
        });
      });
    }
    for (let i = 0; i < 40; i++) d.taken.push({ id: id(), type: "taak", titel: "Losse taak " + i, notitie: "", urgent: i % 2 === 0, belangrijk: i % 3 === 0, deadline: "", streef: "", schatting: 15, werkelijk: 0, status: i % 4 ? "open" : "klaar", ...(i % 4 ? {} : { klaarOp: new Date(nu - i * dag / 3).toISOString() }), links: [], gedeeldMet: [], wie: ["ik"], wachtOp: [], gemaakt: new Date(nu - i * dag).toISOString(), project: null, overzicht: i % 2 ? lijst : ander });
    d.demo = false;
    m.bewaar();
  }, ai);
}

const knoppen = (page) => page.$$eval("#nav a", as => as.map(a => { const r = a.getBoundingClientRect(), s = getComputedStyle(a); return { v: a.dataset.v, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, zichtbaar: s.display !== "none" && r.width > 0 && s.visibility !== "hidden", inBeeld: r.left >= -1 && r.right <= innerWidth + 1 }; }));
// v171: de onderbalk schuift opzij; een knop eerst in beeld schuiven (zoals je met je duim doet)
const inBeeld = (page, v) => page.evaluate((v) => { const n = document.getElementById("nav"), a = n.querySelector(`a[data-v="${v}"]`); if (!a) return;
  const r = a.getBoundingClientRect(), nr = n.getBoundingClientRect(); n.style.scrollBehavior = "auto"; n.scrollLeft += (r.left - nr.left) - (nr.width - r.width) / 2; n.dispatchEvent(new Event("scroll")); }, v);
const vanger = (page, x, y) => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); const a = e?.closest?.("#nav a"); return a ? "nav:" + a.dataset.v : (e ? (e.id ? "#" + e.id : e.tagName.toLowerCase() + (e.className ? "." + String(e.className).split(" ").join(".") : "")) : "niets"); }, [x, y]);

const browser = await pw.chromium.launch({ executablePath: chrome });
const maten = [
  { naam: "320 (klein Android)", width: 320, height: 640, safe: 0 },
  { naam: "360 (Android)", width: 360, height: 740, safe: 0 },
  { naam: "390 (iPhone, beginscherm-app)", width: 390, height: 844, safe: 34 },
  { naam: "412 (Pixel)", width: 412, height: 915, safe: 0 },
  { naam: "800 (tablet staand)", width: 800, height: 1100, safe: 0 },
];
try {
  for (const mt of maten) {
    console.log(`— ${mt.naam}`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: mt.width, height: mt.height }, isMobile: mt.width < 700, hasTouch: true, deviceScaleFactor: 2,
      userAgent: mt.safe ? "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" : undefined });
    await serveer(ctx);
    await alsIngelogdeBrowser(ctx);   // v182: geen welkomstpagina, alles toegestaan
    const page = await ctx.newPage();
    const paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    await page.goto(URL0 + "#vandaag");
    await zetData(page, aiData);
    if (mt.safe) await page.addStyleTag({ content: `#nav{padding-bottom:calc(4px + ${mt.safe}px)!important}` });   // safe-area van een iPhone nabootsen (env() kan een headless browser niet zetten)
    await page.reload(); await page.waitForSelector("#nav a.actief");
    // een melding laten verschijnen en weer verdwijnen: de lege plek mag daarna geen tikken meer opvangen
    await page.evaluate(() => { const t = document.getElementById("toast"); t.textContent = "Taak afgerond — Ongedaan maken? Dit is een lange melding die over twee regels loopt op een telefoon"; const b = document.createElement("button"); b.className = "knop klein"; b.textContent = "Ongedaan"; t.append(" ", b); t.classList.add("aan"); });
    await page.waitForTimeout(300);
    await page.evaluate(() => document.getElementById("toast").classList.remove("aan"));
    await page.waitForTimeout(400);
    // ook een tweede ronde mét een zichtbare melding: dan moet de knop eronder nog steeds te raken zijn
    for (const ronde of ["melding weg", "melding zichtbaar"]) {
      if (ronde === "melding zichtbaar") { await page.evaluate(() => document.getElementById("toast").classList.add("aan")); await page.waitForTimeout(350); }
      const alle = (await knoppen(page)).filter(k => k.zichtbaar);
      if (mt.width < 860 && !alle.some(k => k.v === "instellingen")) fout(`${mt.naam}: Instellingen niet in de onderbalk`);
      if (mt.width < 860 && alle.length < 10) fout(`${mt.naam}: maar ${alle.length} knoppen in de onderbalk`);
      // er is meer dan in beeld past: dan een zichtbaar teken aan de rand (en de rand vangt geen tikken op)
      if (ronde === "melding weg" && mt.width < 860) {
        await page.evaluate(() => { const n = document.getElementById("nav"); n.style.scrollBehavior = "auto"; n.scrollLeft = 0; n.dispatchEvent(new Event("scroll")); });
        const rand = await page.evaluate(() => { const n = document.getElementById("nav"); return { meer: n.scrollWidth > n.clientWidth + 2, rechts: n.classList.contains("meerrechts"), teken: getComputedStyle(n, "::after").opacity }; });
        if (rand.meer && (!rand.rechts || rand.teken !== "1")) fout(`${mt.naam}: er is meer in de onderbalk, maar geen teken aan de rand (${JSON.stringify(rand)})`);
        if (rand.meer) await page.screenshot({ path: `${process.env.TK_SHOTS || "/tmp"}/tk-nav-${mt.width}.png` });
      }
      const ks = [];
      for (const k0 of alle) { await inBeeld(page, k0.v); const k = (await knoppen(page)).find(x => x.v === k0.v);
        if (!k?.inBeeld) { fout(`${mt.naam}: ${k0.v} niet in beeld te schuiven`); continue; }
        ks.push(k);
        if (mt.width < 860 && ronde === "melding weg") {
          if (k.h < 48) fout(`${mt.naam}: knop ${k.v} is maar ${Math.round(k.h)} px hoog (minimaal 48)`);
          if (k.w < 56) fout(`${mt.naam}: knop ${k.v} is maar ${Math.round(k.w)} px breed (minimaal 56)`);
        }
        for (const [x, y] of [[k.x, k.y], [k.x, k.y + k.h / 4]]) {
          const wie = await vanger(page, x, y);
          if (wie !== "nav:" + k.v) fout(`${mt.naam} (${ronde}): tik op ${k.v} (${Math.round(x)},${Math.round(y)}) komt bij ${wie}`);
        }
      }
      // elk item aantikken (tap = echte aanraking) en kijken of de juiste pagina opent
      for (const k of ks) {
        await inBeeld(page, k.v);
        const nu = (await knoppen(page)).find(x => x.v === k.v);
        if (!nu?.zichtbaar || !nu.inBeeld) { fout(`${mt.naam}: ${k.v} niet aan te tikken`); continue; }
        await page.touchscreen.tap(nu.x, nu.y);
        await page.waitForTimeout(120);
        const st = await page.evaluate(() => ({ hash: location.hash.slice(1), actief: document.querySelector("#nav a.actief")?.dataset.v, kapot: !!document.querySelector("#main .paneel.waarsch") && /kon niet goed worden opgebouwd/.test(document.querySelector("#main").textContent), leeg: !document.querySelector("#main")?.children.length }));
        if (st.hash !== k.v) fout(`${mt.naam} (${ronde}): na tik op ${k.v} staat de pagina op '${st.hash}'`);
        else if (st.kapot) fout(`${mt.naam} (${ronde}): pagina ${k.v} kon niet worden opgebouwd`);
        else if (st.leeg) fout(`${mt.naam} (${ronde}): pagina ${k.v} is leeg`);
      }
      // Taken ↔ Afgerond (tabjes bovenaan op mobiel) en terug naar Projecten
      await inBeeld(page, "taken");
      await page.touchscreen.tap(...(await knoppen(page)).filter(x => x.v === "taken").map(x => [x.x, x.y])[0]);
      await page.waitForTimeout(100);
      const tab = await page.$(".takentabs a[href='#afgerond'], #nav a.navsub[href='#afgerond']");
      const tb = tab && await tab.boundingBox();
      if (tb && tb.width) { await page.touchscreen.tap(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.waitForTimeout(100);
        if (await page.evaluate(() => location.hash) !== "#afgerond") fout(`${mt.naam}: Afgerond opent niet`); }
      await inBeeld(page, "projecten");
      const pk = (await knoppen(page)).find(x => x.v === "projecten");
      await page.touchscreen.tap(pk.x, pk.y); await page.waitForTimeout(100);
      if (await page.evaluate(() => location.hash) !== "#projecten") fout(`${mt.naam}: vanaf Afgerond opent Projecten niet`);
    }
    // ⚙️ rechtsboven in de kopbalk (telefoon): zichtbaar, groot genoeg, opent Instellingen
    if (mt.width < 860) {
      await page.goto(URL0 + "#vandaag"); await page.waitForTimeout(300);
      const kb = await page.locator("#kopInst").boundingBox();
      if (!kb || kb.width < 36 || kb.x + kb.width > mt.width) fout(`${mt.naam}: ⚙️ in de kopbalk ontbreekt of valt buiten beeld (${JSON.stringify(kb)})`);
      else { await page.touchscreen.tap(kb.x + kb.width / 2, kb.y + kb.height / 2); await page.waitForTimeout(200);
        if (await page.evaluate(() => location.hash) !== "#instellingen") fout(`${mt.naam}: ⚙️ in de kopbalk opent Instellingen niet`);
        // de actieve knop (Instellingen, helemaal rechts) schuift vanzelf in beeld
        const ik = (await knoppen(page)).find(x => x.v === "instellingen");
        if (!ik?.inBeeld) fout(`${mt.naam}: op Instellingen staat de knop onderin niet in beeld`); }
    } else if (await page.locator("#kopInst").isVisible()) fout(`${mt.naam}: ⚙️ in de kopbalk op een groot scherm`);
    if (paginaFouten.length) fout(`${mt.naam}: fouten in de pagina: ${[...new Set(paginaFouten)].slice(0, 3).join(" | ")}`);
    await ctx.close();
  }
} finally { await browser.close(); }

if (fouten.length) { console.log(`✗ mobiele navigatie: ${fouten.length} probleem/problemen`); process.exit(1); }
console.log("✓ mobiele navigatie: elk menu-item opent met één tik");
