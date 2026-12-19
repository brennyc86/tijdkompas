// Tijdkompas — browsertest (v232): planning van AI-taken op het AI-scherm (1280 en 390 px): blok per agent, schatting,
// startmoment en max %, Nu uitvoeren (aandacht 'nu' op de AI-link), Niet deze periode, Op/na datum, periodes instellen en de stand.
// Draai met:  cd tests && node aiplan-browser.mjs   (geen webserver nodig; lokaal, niet in Actions)
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const URL0 = process.env.TK_URL || "https://tk.test/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); };
const ok = (x) => console.log("  ✓ " + x);
const SHOT = process.env.TK_SHOT || "";

const browser = await pw.chromium.launch({ executablePath: chrome });
for (const breedte of [1280, 390]) {
  console.log(`— ${breedte} px`);
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: breedte, height: 900 } });
  await alsIngelogdeBrowser(ctx);
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  const app = await ctx.newPage();
  const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
  app.on("dialog", d => d.accept());
  await app.goto(URL0 + "#ai"); await app.waitForTimeout(800);
  await app.evaluate(async () => {
    const m = await import("/js/data.js");
    m.opslag.demo();
    const d = m.opslag.d, lijst = d.overzichten[0].id;
    d.aiToegang = [{ aid: "a-claude", naam: "Claude" }, { aid: "a-grok", naam: "Grok" }];
    const t = (id, titel, o = {}, agent = "a-claude") => ({ id, type: "taak", titel, overzicht: lijst, status: "open", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 30, werkelijk: 0, links: [], gedeeldMet: [], wie: [],
      ai: { aan: true, agent, status: "open", deeltaken: [], chat: [], log: [], opmerking: "" }, ...o });
    d.taken.push(t("p1", "Doen-klus", { urgent: true, omschrijving: "Repareer de synchronisatie van de agenda" }),
      t("p2", "Plannen-klus", { omschrijving: "Nieuwe pagina met uitleg" }),
      t("p3", "Zout-klus", { belangrijk: false, impact: false, inspanning: true }),
      t("p4", "Bezig-klus", {}, "a-claude"), t("g1", "Grok-klus", {}, "a-grok"));
    d.taken.find(x => x.id === "p4").ai.status = "bezig";
    m.bewaar();
  });
  await app.evaluate(() => { location.hash = "#vandaag"; }); await app.waitForTimeout(200);
  await app.evaluate(() => { location.hash = "#ai"; }); await app.waitForTimeout(500);

  const blok = () => app.evaluate(() => {
    const b = document.querySelector(".aiplan"); if (!b) return null;
    return { agenten: [...b.querySelectorAll("[data-aipagent]")].map(a => a.dataset.aipagent), rijen: [...b.querySelectorAll("[data-aiprij]")].map(r => ({ id: r.dataset.aiprij,
      start: r.querySelector(".aipstart")?.textContent.trim(), max: r.querySelector(".aipmax")?.textContent.trim(), schat: r.querySelector(".aipschat")?.textContent.trim(), klasse: r.querySelector(".aipklasse")?.textContent.trim() })),
      tekst: b.textContent, breed: document.documentElement.scrollWidth };
  });
  let b = await blok();
  if (!b) { fout("geen planningsblok op het AI-scherm"); continue; }
  if (b.agenten.join() === "a-claude,a-grok") ok("blok per agent (Claude en Grok)"); else fout("agenten: " + b.agenten);
  if (!b.rijen.some(r => r.id === "p4") && b.rijen.some(r => r.id === "p1")) ok("alleen open taken die nog moeten beginnen"); else fout("rijen: " + JSON.stringify(b.rijen.map(r => r.id)));
  if (/Stel eerst de periodes in/.test(b.tekst)) ok("zonder periodes: eerst de periodes invullen staat erbij"); else fout("melding zonder periodes ontbreekt");
  if (b.rijen.every(r => /≈ \d+ p/.test(r.schat) && r.max === "max ?%" && r.start)) ok("schatting en start per taak; zonder periodes geen verzonnen max % (max ?%)"); else fout(JSON.stringify(b.rijen));
  if (b.breed <= breedte + 1) ok("past in de breedte"); else fout(`breder dan het scherm: ${b.breed}`);

  // v234: Claude Code meldt 'gebruik' (5 uur + week met reset): de periodes en de reset gaan dan vanzelf
  const nuMs = Date.now(), r5u = new Date(nuMs + 2 * 36e5).toISOString(), rWk = new Date(nuMs + 3 * 864e5).toISOString();
  await app.evaluate(async ([r5u, rWk]) => { const m = await import("/js/data.js"); m.opslag.d.aiGebruik = { "a-claude": { dienst: "claude", t: new Date(Date.now() - 6e4).toISOString(),
    five_hour: { pct: 30, reset: r5u }, seven_day: { pct: 40, reset: rWk } } }; m.bewaar(); }, [r5u, rWk]);
  await app.evaluate(() => { location.hash = "#vandaag"; }); await app.waitForTimeout(150); await app.evaluate(() => { location.hash = "#ai"; }); await app.waitForTimeout(400);
  b = await blok();
  const claudeTekst = b.tekst.split("Grok")[0];
  if (/5 uur:/.test(claudeTekst) && /week:/.test(claudeTekst) && (claudeTekst.match(/automatisch \(uit gebruik/g) || []).length === 2 && !/Stel eerst de periodes in/.test(claudeTekst)) ok("met gebruik: vanzelf 5 uur + week, 'automatisch (uit gebruik, …)'"); else fout("auto: " + claudeTekst.slice(0, 300));
  if (b.rijen.filter(r => r.id.startsWith("p")).every(r => /max \d+%/.test(r.max))) ok("max % zonder iets in te stellen"); else fout("max: " + JSON.stringify(b.rijen));
  // eigen resetmoment voor de week (herstel): za 13:00 jouw tijd; meer instellingen: tempo 15, zout vanaf 30 uur
  await app.click('[data-aipagent="a-claude"] [data-aipbudget]');
  const d0 = await app.evaluate(() => ({ rijen: document.querySelectorAll("#aipdlg [data-aiprij2]").length, auto: document.querySelectorAll('#aipdlg input[value="auto"]:checked').length, meerDicht: !document.querySelector("#aipdlg details").open }));
  if (d0.rijen === 2 && d0.auto === 2 && d0.meerDicht) ok("dialoog: 5 uur + week op automatisch, meer instellingen ingeklapt"); else fout("dialoog: " + JSON.stringify(d0));
  await app.click('#aipdlg [name="bron1"][value="zelf"]'); await app.waitForTimeout(100);
  const velden = await app.evaluate(() => [...document.querySelectorAll('#aipdlg [data-aiprij2="1"] .aipvelden [name]')].map(x => x.name).join());
  if (velden === "dag1,tijd1,utc1") ok("1 week: alleen dag en tijd (en UTC)"); else fout("velden week: " + velden);
  await app.fill('#aipdlg [name="aantal0"]', "1"); await app.dispatchEvent('#aipdlg [name="aantal0"]', "change"); await app.waitForTimeout(100);
  await app.selectOption('#aipdlg [name="eenheid0"]', "maand"); await app.waitForTimeout(100);
  await app.click('#aipdlg [name="bron0"][value="zelf"]').catch(() => {});
  const vm = await app.evaluate(() => [...document.querySelectorAll('#aipdlg [data-aiprij2="0"] .aipvelden [name]')].map(x => x.name).join());
  if (vm === "dvm0,tijd0,utc0") ok("maand: dag van de maand en tijd"); else fout("velden maand: " + vm);
  await app.fill('#aipdlg [name="aantal0"]', "3"); await app.dispatchEvent('#aipdlg [name="aantal0"]', "change"); await app.waitForTimeout(100);
  const vm3 = await app.evaluate(() => [...document.querySelectorAll('#aipdlg [data-aiprij2="0"] .aipvelden [name]')].map(x => x.name).join());
  if (vm3 === "datum0,tijd0,utc0") ok("3 maanden: een datum en tijd"); else fout("velden 3 maanden: " + vm3);
  await app.fill('#aipdlg [name="aantal0"]', "5"); await app.dispatchEvent('#aipdlg [name="aantal0"]', "change"); await app.waitForTimeout(50);
  await app.selectOption('#aipdlg [name="eenheid0"]', "uur"); await app.waitForTimeout(100);
  await app.click('#aipdlg [name="bron0"][value="auto"]'); await app.waitForTimeout(100);
  await app.selectOption('#aipdlg [name="dag1"]', "6"); await app.fill('#aipdlg [name="tijd1"]', "13:00");
  if (SHOT) await app.screenshot({ path: `${SHOT}/periodes-${breedte}.png` });
  await app.click("#aipdlg details summary");
  await app.fill('#aipdlg [name="gtempo"]', "15"); await app.fill('#aipdlg [name="gvanaf6"]', "30");
  await app.fill('#aipdlg [name="nvan"]', "22:30"); await app.fill('#aipdlg [name="npct"]', "8");
  await app.click("#aipdlg [data-aipbewaar]"); await app.waitForTimeout(300);
  const cfg = await app.evaluate(async () => (await import("/js/data.js")).opslag.d.instellingen.aiPlan?.["a-claude"]);
  if (cfg?.periodes?.length === 2 && !cfg.periodes[0].eigen && cfg.periodes[0].eenheid === "uur" && cfg.periodes[0].aantal === 5 && cfg.periodes[1].eigen?.dag === 6 && cfg.periodes[1].eigen.tijd === "13:00" && cfg.periodes[1].uren === 168) ok("bewaard: 5 uur automatisch, week met eigen reset (za 13:00); 'uren' blijft voor oudere versies"); else fout("periodes: " + JSON.stringify(cfg));
  if (cfg?.grens?.tempo === 15 && cfg.grens.vanaf?.[6] === 30 && cfg.grens.start == null) ok("verbruiksgrens: alleen wat je invult wordt bewaard (rest standaard)"); else fout("grens: " + JSON.stringify(cfg?.grens));
  if (cfg?.nacht?.van === "22:30" && cfg.nacht.pct === 8 && !cfg.nacht.tot && cfg.nacht.tz && cfg.nacht.aan == null) ok("nachtvenster bewaard (22:30, 8% per nacht, tijdzone " + cfg.nacht.tz + ")"); else fout("nacht: " + JSON.stringify(cfg?.nacht));
  const info = await app.evaluate(() => { const d = document.querySelector('.aiplan details.aipinfo'); return d ? { dicht: !d.open, tekst: d.textContent } : null; });
  if (info?.dicht && /elke keer opnieuw berekend met je huidige verbruik/.test(info.tekst) && /valt nooit weg/.test(info.tekst)) ok("ⓘ Hoe plant dit? (ingeklapt) legt het opnieuw rekenen uit"); else fout("uitleg: " + JSON.stringify(info));
  if (/'s nachts 22:30–07:00, max 8%\/nacht · opmaken vanaf/.test((await blok()).tekst)) ok("nachtvenster en opmaakfase in beeld"); else fout("nacht niet in beeld: " + (await blok()).tekst.slice(0, 400));
  const bt = (await blok()).tekst.split("Grok")[0];
  if (/eigen resetmoment/.test(bt) && /automatisch \(uit gebruik/.test(bt)) ok("in beeld: eigen resetmoment (week) en automatisch (5 uur)"); else fout("bron in beeld: " + bt.slice(0, 300));
  const wkReset = await app.evaluate(async () => { const a = await import("/js/aiplan.js"), m = await import("/js/data.js"); return a.budgetVan(m.opslag.d.instellingen.aiPlan["a-claude"], m.opslag.d.aiGebruik["a-claude"], Date.now()).hoofd.reset; });
  if (new Date(wkReset).getDay() === 6 && new Date(wkReset).getHours() === 13 && wkReset > Date.now()) ok("weekreset volgt je eigen regel: " + new Date(wkReset).toString().slice(0, 21)); else fout("weekreset " + new Date(wkReset));
  if (/grens nu \d+% · 's nachts .* · 98% vóór de reset/.test((await blok()).tekst)) ok("grens van nu staat in beeld"); else fout("grens niet in beeld");
  b = await blok();
  if (!/Stel eerst de periodes in/.test(b.tekst.split("Grok")[0]) && /Stel eerst de periodes in/.test(b.tekst.split("Grok")[1] || "")) ok("Grok houdt zijn eigen (lege) budget"); else fout("budget per agent klopt niet");
  if (b.rijen.find(r => r.id === "p3")?.klasse.includes("Zout") && b.rijen.find(r => r.id === "p3")?.start !== "nu") ok("zout wacht tot het eind van de periode: " + b.rijen.find(r => r.id === "p3").start); else fout("zout: " + JSON.stringify(b.rijen.find(r => r.id === "p3")));

  // snelle stand
  await app.fill('[data-aipagent="a-claude"] [data-aippct="1"]', "55");
  await app.click('[data-aipagent="a-claude"] [data-aipstand]'); await app.waitForTimeout(200);
  const pct = await app.evaluate(async () => (await import("/js/data.js")).opslag.d.instellingen.aiPlan["a-claude"].periodes[1].pct);
  if (pct === 55) ok("stand snel bijwerken"); else fout("stand: " + pct);

  // Nu uitvoeren → aandacht 'nu' (seintje)
  await app.click('[data-aiprij="p3"] [data-aipnu]'); await app.waitForTimeout(200);
  const nu = await app.evaluate(async () => { const m = await import("/js/data.js"), c = await import("/js/cloud.js"); const x = m.opslag.d.taken.find(t => t.id === "p3");
    return { plan: x.aiPlan, aandacht: c.aiAandacht([x]) }; });
  if (nu.plan?.stand === "nu" && nu.aandacht[0]?.reden === "nu" && /\|u\|/.test(nu.aandacht[0].k)) ok("Nu uitvoeren: aandacht 'nu' met een nieuwe sleutel (seintje)"); else fout("nu: " + JSON.stringify(nu));
  b = await blok();
  if (b.rijen.find(r => r.id === "p3")?.start === "nu") ok("staat nu op 'nu'"); else fout("na nu: " + JSON.stringify(b.rijen.find(r => r.id === "p3")));

  // Niet deze periode (ook bij een Doen-taak)
  await app.click('[data-aiprij="p1"] [data-aipvolgende]'); await app.waitForTimeout(200);
  const vp = await app.evaluate(async () => (await import("/js/data.js")).opslag.d.taken.find(t => t.id === "p1").aiPlan);
  if (vp?.stand === "volgendePeriode" && Date.parse(vp.start) === wkReset) ok("Doen-taak 'niet deze periode': start bij de reset"); else fout("volgende: " + JSON.stringify(vp));

  // Op/na datum + max %
  await app.click('[data-aiprij="p2"] .aipmax');
  const over2w = new Date(Date.now() + 14 * 864e5); over2w.setSeconds(0, 0); const lok2 = new Date(over2w - over2w.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  await app.fill('#aipdlg [name="start"]', lok2); await app.fill('#aipdlg [name="max"]', "70");
  if (SHOT) await app.screenshot({ path: `${SHOT}/aipdlg-${breedte}.png` });
  await app.click("#aipdlg [data-aipbewaar]"); await app.waitForTimeout(200);
  const dp = await app.evaluate(async () => (await import("/js/data.js")).opslag.d.taken.find(t => t.id === "p2").aiPlan);
  if (dp?.stand === "datum" && dp.max === 70 && Math.abs(Date.parse(dp.start) - over2w.getTime()) < 6e4) ok("op/na datum (over 2 weken) en max 70%"); else fout("datum: " + JSON.stringify(dp));
  b = await blok();
  if (b.rijen.find(r => r.id === "p2")?.max === "max 70%") ok("max % aangepast in beeld"); else fout(JSON.stringify(b.rijen.find(r => r.id === "p2")));

  // op de AI-link: budget en plan per agent
  const link = await app.evaluate(async () => { const c = await import("/js/cloud.js"); const t = (await import("/js/data.js")).opslag.d.aiToegang;
    const j = (a) => JSON.parse(c.aiDocVoor(a, "").doc.json); return { claude: j(t[0]), grok: j(t[1]) }; });
  const pl = (j, id) => j.taken.find(x => x.id === id)?.plan;
  if (link.claude.budget?.ingesteld && link.claude.budget.periodes.length === 2 && link.grok.budget?.ingesteld === false) ok("budget per agent op de AI-link"); else fout("budget: " + JSON.stringify([link.claude.budget, link.grok.budget]));
  if (pl(link.claude, "p2")?.stand === "datum" && pl(link.claude, "p2").maxProcent === 70 && pl(link.claude, "p3")?.stand === "nu" && !pl(link.claude, "p4") && /^\d{4}-/.test(pl(link.claude, "p1")?.start)) ok("plan per taak op de AI-link"); else fout("plan: " + JSON.stringify(link.claude.taken.map(x => [x.id, x.plan])));
  if (link.claude.aandacht.some(a => a.taak === "p3" && a.reden === "nu")) ok("aandacht 'nu' op de AI-link"); else fout("aandacht: " + JSON.stringify(link.claude.aandacht));

  // verbruik van de agent verwerken (één keer, ook bij dubbel verwerken)
  const vb = await app.evaluate(async () => { const a = await import("/js/app.js"); const m = { id: "mv1", taak: "p2", verbruik: JSON.stringify({ tokens: 250000, minuten: 20 }) };
    await a.aiVerwerk({ lees: async () => [m, m], wis: async () => {} }); return (await import("/js/data.js")).opslag.d.taken.find(t => t.id === "p2").aiVerbruik; });
  if (vb?.tokens === 250000 && vb.minuten === 20 && vb.log.length === 1) ok("verbruik verwerkt, één keer"); else fout("verbruik: " + JSON.stringify(vb));

  // v233: alles vanaf Plannen uitstellen
  await app.click('[data-aipagent="a-claude"] [data-aipuitstel]');
  const over2d = new Date(Date.now() + 2 * 864e5); over2d.setSeconds(0, 0); const lok3 = new Date(over2d - over2d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  await app.fill('#aipdlg [name="tot"]', lok3); await app.click("#aipdlg [data-aipbewaar]"); await app.waitForTimeout(200);
  const us = await app.evaluate(async () => { const c = await import("/js/cloud.js"); const t = (await import("/js/data.js")).opslag.d.aiToegang;
    return { cfg: (await import("/js/data.js")).opslag.d.instellingen.aiPlan["a-claude"].uitstelTot, link: JSON.parse(c.aiDocVoor(t[0], "").doc.json).budget.grens, tekst: document.querySelector(".aiplan").textContent }; });
  if (Math.abs(Date.parse(us.cfg) - over2d.getTime()) < 6e4 && us.link?.plannen_en_lager_niet_voor === us.cfg && /Plannen en lager pas vanaf/.test(us.tekst)) ok("Plannen e.v. uitstellen: bewaard, in beeld en op de AI-link"); else fout("uitstel: " + JSON.stringify(us).slice(0, 300));
  await app.click('[data-aipagent="a-claude"] [data-aipuitstel]'); await app.click("#aipdlg [data-aipweg]"); await app.waitForTimeout(200);
  if (!(await app.evaluate(async () => (await import("/js/data.js")).opslag.d.instellingen.aiPlan["a-claude"].uitstelTot))) ok("uitstel opheffen"); else fout("uitstel niet opgeheven");

  if (SHOT) { await app.evaluate(() => document.querySelector(".aiplan")?.scrollIntoView()); await app.screenshot({ path: `${SHOT}/aiplan-${breedte}.png`, fullPage: false }); }
  if (pagFout.length) fout("paginafouten: " + pagFout.join(" | ")); else ok("geen paginafouten");
  await ctx.close();
}
await browser.close();
console.log(fouten.length ? `✗ ${fouten.length} fout(en)` : "✓ aiplan-browsertest geslaagd");
process.exit(fouten.length ? 1 : 0);
