// Tijdkompas — browsertest (v184): concept-antwoorden aan een agent en de knop ✓ Gelezen.
//  - zodra er tekst in een antwoordvak staat (typen of inspreken) is ✓ Gelezen uit en lichter; leeg → weer aan;
//  - het concept wordt na een korte pauze bewaard (aiConcept), met label 'concept bewaard', en komt terug na herladen,
//    ook als je het tabblad direct na het typen sluit/herlaadt (pagehide);
//  - na versturen is het concept weg; in het taakvenster staat het concept in het vak en is goedkeuren uit zolang er tekst staat;
//  - het bekijk-tabblad bewaart via het open Tijdkompas-tabblad en zet het concept terug bij heropenen;
//  - ontsmet() houdt alleen geldige concepten over.
// Draai met:  cd tests && node concept.mjs   (geen webserver nodig; TK_URL mag)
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

const browser = await pw.chromium.launch({ executablePath: chrome });
const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
await alsIngelogdeBrowser(ctx);
if (!process.env.TK_URL) await ctx.route("**/*", (r) => {
  const u = new URL(r.request().url());
  if (u.host === "test.voorbeeld.nl") return r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><h1>Test</h1>" });
  if (u.host !== "tk.test") return r.abort();
  const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
  r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
});

const app = await ctx.newPage();
const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
await app.goto(URL0 + "#ai"); await app.waitForTimeout(800);
await app.evaluate(async () => {
  const m = await import("/js/data.js");
  m.opslag.demo();
  const d = m.opslag.d, lijst = d.overzichten[0].id, nu = Date.now(), iso = (min) => new Date(nu - min * 6e4).toISOString();
  d.aiToegang = [{ aid: "a-claude", naam: "Claude" }];
  const t = (id, titel, ai, extra = {}) => ({ id, type: "taak", titel, overzicht: lijst, status: "open", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 30, werkelijk: 0, links: [], gedeeldMet: [], wie: [],
    ai: { aan: true, agent: "a-claude", status: "bezig", deeltaken: [], chat: [], log: [], opmerking: "", ...ai }, ...extra });
  d.taken.push(
    t("bm", "Bericht zonder vraag", { chat: [{ id: "c1", t: iso(5), van: "ai", naam: "Claude", tekst: "Ik ben begonnen met de kop." }] }),
    t("bv", "Vraag over kleur", { chat: [{ id: "c2", t: iso(4), van: "ai", naam: "Claude", vraag: true, tekst: "Blauw of groen?" }] }),
    t("bk", "Ter beoordeling met test", { status: "beoordelen", log: [{ id: "l1", t: iso(3), door: "Claude", tekst: "Status: Ter beoordeling — Testlink: https://test.voorbeeld.nl/x/" }] }));
  m.bewaar();
});
await app.reload(); await app.waitForTimeout(1200);

const gel = app.locator('[data-aigelezen="bm"]'), vakM = app.locator('textarea[data-aiantwoord="bm"]');
if (!(await gel.count()) || !(await vakM.count())) fout("bericht met ✓ Gelezen en antwoordvak niet in beeld");
if (await gel.isDisabled()) fout("✓ Gelezen staat uit terwijl het vak leeg is");
// 1. typen → Gelezen meteen uit en lichter
await vakM.click(); await vakM.pressSequentially("Eerste deel van", { delay: 10 });
if (!(await gel.isDisabled()) || !(await gel.evaluate(b => b.classList.contains("conceptblok") && parseFloat(getComputedStyle(b).opacity) < 0.6))) fout("✓ Gelezen niet uit/lichter tijdens typen");
else ok("✓ Gelezen uit en lichter zodra er tekst staat");
await app.waitForTimeout(1100);
const concept = (id) => app.evaluate(async (id) => (await import("/js/data.js")).opslag.d.aiConcept?.[id]?.tekst ?? null, id);
const opgeslagen = (id) => app.evaluate((id) => JSON.parse(localStorage.getItem("tijdkompas_v1") || "{}").aiConcept?.[id]?.tekst ?? null, id);
if (await concept("bm") !== "Eerste deel van" || await opgeslagen("bm") !== "Eerste deel van") fout("concept niet bewaard: " + await concept("bm"));
else ok("concept bewaard in de gegevens en in de browser");
const label = app.locator(".aiberichten .conceptlabel");
if (!/concept bewaard/.test(await label.textContent().catch(() => ""))) fout("label 'concept bewaard' ontbreekt");
// 2. leegmaken → Gelezen weer aan, concept weg
await vakM.fill(""); await app.waitForTimeout(50);
if (await gel.isDisabled()) fout("✓ Gelezen blijft uit na leegmaken");
await app.waitForTimeout(1000);
if (await concept("bm") !== null) fout("leeg vak: concept niet weggehaald");
if (await label.count()) fout("label blijft staan bij een leeg vak");
// 3. typen en meteen herladen (binnen de pauze): pagehide bewaart het toch
await vakM.fill("Snel getypt en weg");
await app.reload(); await app.waitForTimeout(1200);
if (await app.locator('textarea[data-aiantwoord="bm"]').inputValue() !== "Snel getypt en weg") fout("concept niet terug na direct herladen: " + await app.locator('textarea[data-aiantwoord="bm"]').inputValue());
else if (!(await app.locator('[data-aigelezen="bm"]').isDisabled())) fout("na herladen met concept: ✓ Gelezen staat aan");
else ok("concept terug na herladen (ook direct na typen), ✓ Gelezen uit");
if (process.env.TK_SHOTS) await app.locator(".aiberichten").screenshot({ path: process.env.TK_SHOTS + "/tk-concept.png" });
// 4. inspreken (spraak.js zet de tekst en stuurt een input-event) bij de vraag
await app.evaluate(() => { const v = document.querySelector('textarea[data-aiantwoord="bv"]'); v.value = "Groen, denk ik"; v.dispatchEvent(new Event("input", { bubbles: true })); });
await app.waitForTimeout(1000);
if (await concept("bv") !== "Groen, denk ik") fout("ingesproken tekst niet als concept bewaard");
else ok("ingesproken tekst wordt ook bewaard");
// 5. versturen → concept weg
await app.locator('[data-aiantwoordstuur="bm"]').click(); await app.waitForTimeout(400);
if (await concept("bm") !== null || await opgeslagen("bm") !== null) fout("concept niet weg na versturen");
else ok("concept weg na versturen");
// 6. taakvenster: concept van de vraag staat in het eerste vak; in het gesprek van 'bk' typen → goedkeuren uit
await app.locator('[data-aiopen="bv"]').first().click(); await app.waitForTimeout(500);
const vakken = await app.$$eval("#dlg textarea[data-concept='bv']", l => l.map(t => t.value));
if (vakken[0] !== "Groen, denk ik" || vakken.slice(1).some(Boolean)) fout("taakvenster: concept niet (alleen) in het eerste vak: " + JSON.stringify(vakken));
else ok("taakvenster toont het concept");
await app.keyboard.press("Escape"); await app.waitForTimeout(300);
await app.locator('[data-aiopen="bk"]').first().click(); await app.waitForTimeout(500);
const goed = app.locator("#dlg [data-aigoed='bk'],#dlg [data-aigoedlive='bk']").first();
if (await goed.isDisabled()) fout("taakvenster: goedkeuren uit zonder tekst");
await app.locator("#dlg textarea[data-concept='bk']").last().fill("Nog niet goed: de kop");
if (!(await goed.isDisabled())) fout("taakvenster: goedkeuren niet uit terwijl je een bericht schrijft");
else ok("taakvenster: goedkeuren uit tijdens schrijven");
await app.locator("#dlg textarea[data-concept='bk']").last().fill(""); await app.waitForTimeout(900);
await app.keyboard.press("Escape"); await app.waitForTimeout(300);
// 7. bekijk-tabblad: typen → bewaard via Tijdkompas; heropenen → terug in het vak
const bk = await ctx.newPage();
await bk.goto(URL0 + "bekijk.html?taak=bk"); await bk.waitForTimeout(1200);
await bk.locator("#terug").click(); await bk.locator("#terugtekst").fill("Vanuit het bekijk-tabblad");
if (!(await bk.locator("#goed").isDisabled())) fout("bekijk: goedkeuren niet uit tijdens schrijven");
await bk.waitForTimeout(2000);
if (await concept("bk") !== "Vanuit het bekijk-tabblad") fout("bekijk: concept niet bewaard in Tijdkompas: " + await concept("bk"));
if (!/concept bewaard/.test(await bk.locator("#conceptlabel").textContent().catch(() => ""))) fout("bekijk: label 'concept bewaard' ontbreekt");
await bk.close();
const bk2 = await ctx.newPage();
await bk2.goto(URL0 + "bekijk.html?taak=bk"); await bk2.waitForTimeout(1200);
if (await bk2.locator("#terugtekst").inputValue() !== "Vanuit het bekijk-tabblad" || await bk2.locator("#terugvak").isHidden()) fout("bekijk: concept niet terug bij heropenen");
else if (!(await bk2.locator("#goed").isDisabled())) fout("bekijk: goedkeuren aan met concept");
else ok("bekijk-tabblad: concept bewaard en terug, goedkeuren uit");
await bk2.locator("#terugstuur").click(); await bk2.waitForTimeout(1500);
if (await concept("bk") !== null) fout("bekijk: concept niet weg na terugsturen");
await bk2.close();
// 8. ontsmet: alleen geldige concepten
const o = await app.evaluate(async () => { const { ontsmet } = await import("/js/veilig.js");
  return ontsmet({ overzichten: [], aiConcept: { goed: { tekst: "hoi", t: "2026-12-09T10:00:00Z", x: 1 }, "../slecht": { tekst: "x" }, leeg: { tekst: "  " }, lang: { tekst: "a".repeat(5000) }, raar: "tekst" } }).aiConcept; });
if (Object.keys(o).sort().join() !== "goed,lang" || "x" in o.goed || o.lang.tekst.length !== 4000) fout("ontsmet aiConcept: " + JSON.stringify(Object.keys(o)));
else ok("ontsmet houdt alleen geldige concepten over");
if (pagFout.length) fout("paginafouten: " + pagFout.join(" | "));
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ concept-test geslaagd");
process.exit(fouten.length ? 1 : 0);
