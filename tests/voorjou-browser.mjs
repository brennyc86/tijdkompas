// Tijdkompas — test v239: 'Voor jou te doen' in beeld op het AI-scherm (telefoon- en computerformaat): bovenaan, stappen, ✓ Gedaan
// met ongedaan maken, 🔊 voorlezen (leest de stappen), telling op Vandaag.
// Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node voorjou-browser.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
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
  for (const [width, height] of [[320, 640], [390, 844], [1280, 900]]) {
    console.log(`— ${width} px breed`);
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await serveer(ctx); await alsIngelogdeBrowser(ctx);
    const page = await ctx.newPage(), paginaFouten = [];
    page.on("pageerror", e => paginaFouten.push(String(e.message || e)));
    // voorlezen nabootsen: wat er gesproken wordt, komt in window.__gezegd
    await page.addInitScript(() => {
      window.__gezegd = [];
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      const s = { speaking: false, pending: false, paused: false, getVoices: () => [{ name: "Test NL", lang: "nl-NL", localService: true, default: true }],
        speak(u) { window.__gezegd.push(u.text); setTimeout(() => u.onend?.(), 5); }, cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {} };
      Object.defineProperty(window, "speechSynthesis", { value: s, configurable: true });
    });
    await page.goto(URL0 + "#vandaag");
    await page.evaluate(async () => {
      const m = await import("/js/data.js"); m.opslag.demo(); const D = m.opslag.d; D.demo = false;
      const ov = D.overzichten[0].id, basis = D.taken[0], nu = new Date().toISOString();
      const ai = (agent, x = {}) => ({ aan: true, agent, status: "bezig", deeltaken: [], log: [{ id: "l1", t: nu, door: "Claude", tekst: "Status: AI is bezig" }], chat: [], opmerking: "", ...x });
      const T = (id, titel, extra) => ({ ...basis, id, titel, project: "pd", overzicht: ov, status: "open", klaarOp: null, links: [], wachtOp: [], deadline: null, streef: null, ...extra });
      D.aiToegang = [{ id: "c".repeat(40), aid: "aClaude", naam: "Claude", toegang: [] }];
      D.projecten = [{ ...D.projecten[0], id: "pd", titel: "Nieuwe domeinen", overzicht: ov, status: "open", looptijd: "kort", ai: ai("aClaude") }];
      D.taken = [
        T("t1", "Mailserver inrichten", { ai: ai("aClaude", { deeltaken: [{ id: "d0", titel: "DNS aanpassen", klaar: true }, { id: "d1", titel: "🖐 Reverse DNS instellen in Hetzner", klaar: false }, { id: "d2", titel: "🖐 Voor jou: Barracuda aanmelden", klaar: false }] }),
          deeltaakInfo: { "🖐 Reverse DNS instellen in Hetzner": "1. Ga naar console.hetzner.com → je project → Servers.\n2. Tab Networking → ⋯ bij het IPv4-adres → Edit Reverse DNS.\n3. Vul mail.voorbeeld.nl in en klik Save.\nMeer: https://docs.hetzner.com/", "🖐 Voor jou: Barracuda aanmelden": "1. Open barracudacentral.org/rbl/removal-request\n2. Vul het IP-adres in." } }),
        T("t2", "🖐 Voor Brendan: Google Cloud – Drive API aanzetten", { omschrijving: "1. Open console.cloud.google.com\n2. APIs & Services → Library → Google Drive API → Enable", ai: { ...ai("handmatig"), log: [{ id: "l2", t: nu, door: "Claude", tekst: "Aangemaakt door Claude: dit moet jij doen" }] } }),
      ];
      m.bewaar(); localStorage.setItem("tk_actief", JSON.stringify(D.overzichten.map(o => o.id)));
    });
    await page.reload(); await page.waitForSelector("#main h1");
    const schot = async (n) => { if (process.env.TK_SHOTS) await page.screenshot({ path: `${process.env.TK_SHOTS}/${n}-${width}.png`, fullPage: true }); };
    const vandaag = await page.evaluate(() => document.querySelector("#main .aiaandacht")?.innerText || "");
    ok(/🖐 3 voor jou te doen/.test(vandaag), "Vandaag: " + vandaag.replace(/\s+/g, " "));
    await page.evaluate(() => { location.hash = "#ai"; }); await page.waitForSelector("#main .voorjou");
    const info = await page.evaluate(() => {
      const b = document.querySelector("#main .voorjou"), r = b.getBoundingClientRect(), eerste = document.querySelector("#main .paneel");
      return { rijen: [...b.querySelectorAll("[data-voorjou]")].map(x => x.dataset.voorjou), tekst: b.innerText, bovenaan: eerste === b || !!document.querySelector("#main .titelbalk + .voorjou, #main .titelbalk + * + .voorjou"),
        rechts: r.right, scroll: document.documentElement.scrollWidth, link: !!b.querySelector('.voorjoustappen a[href^="https://docs.hetzner.com"]'),
        knoppen: [...b.querySelectorAll("button")].every(k => k.getBoundingClientRect().right <= innerWidth + 1) };
    });
    ok(info.rijen.join() === "t1:d1,t1:d2,t2", "taakjes: " + info.rijen.join());
    ok(info.bovenaan, "blok staat bovenaan het AI-scherm");
    ok(/Reverse DNS instellen in Hetzner/.test(info.tekst) && /Edit Reverse DNS/.test(info.tekst) && /Barracuda aanmelden/.test(info.tekst) && !/Voor jou:|Voor Brendan:/.test(info.tekst), "titels opgeschoond, stappen zichtbaar");
    ok(/Mailserver inrichten/.test(info.tekst) && /Nieuwe domeinen/.test(info.tekst), "naam van de AI-taak en het project staan erbij");
    ok(info.link, "link in de stappen is klikbaar");
    ok(info.scroll <= width && info.rechts <= width && info.knoppen, `past op het scherm (${info.scroll} px)`);
    await schot("voorjou");
    // voorlezen
    await page.click('#main [data-voorjou="t1:d1"] [data-voorlees]'); await page.waitForTimeout(200);
    let gezegd = (await page.evaluate(() => window.__gezegd)).join(" ");
    ok(/Reverse DNS instellen in Hetzner/.test(gezegd) && /Hoort bij „Mailserver inrichten”/.test(gezegd) && /Stappen: 1\. Ga naar console/.test(gezegd) && /AI-agent Claude/.test(gezegd), "voorlezen: " + gezegd.slice(0, 160));
    await page.evaluate(() => { window.__gezegd = []; });
    await page.click('#main [data-voorlees="vj:alle"]'); await page.waitForTimeout(300);
    gezegd = (await page.evaluate(() => window.__gezegd)).join(" ");
    ok(/Reverse DNS/.test(gezegd) && /Barracuda/.test(gezegd) && /Drive API/.test(gezegd), "alles voorlezen leest alle drie");
    // afvinken + ongedaan
    await page.click('#main [data-voorjou="t1:d1"] [data-voorjouklaar]'); await page.waitForTimeout(200);
    let st = await page.evaluate(async () => { const m = await import("/js/data.js"); const t = m.opslag.d.taken.find(x => x.id === "t1"); return { klaar: t.ai.deeltaken.find(y => y.id === "d1").klaar, taak: t.status, rij: !!document.querySelector('#main [data-voorjou="t1:d1"]'), toast: document.querySelector("#toast")?.innerText || "" }; });
    ok(st.klaar && st.taak === "open" && !st.rij && /afgevinkt/.test(st.toast), "✓ Gedaan vinkt de deeltaak af (taak blijft open): " + st.toast.replace(/\s+/g, " "));
    await page.click("#toast button"); await page.waitForTimeout(200);
    st = await page.evaluate(async () => { const m = await import("/js/data.js"); return { klaar: m.opslag.d.taken.find(x => x.id === "t1").ai.deeltaken.find(y => y.id === "d1").klaar, rij: !!document.querySelector('#main [data-voorjou="t1:d1"]') }; });
    ok(!st.klaar && st.rij, "ongedaan maken zet hem terug");
    await page.click('#main [data-voorjou="t2"] [data-voorjouklaar]'); await page.waitForTimeout(200);
    st = await page.evaluate(async () => { const m = await import("/js/data.js"); return m.opslag.d.taken.find(x => x.id === "t2").status; });
    ok(st === "klaar", "handmatige taak afgerond met ✓ Gedaan");
    await schot("voorjou-na");
    ok(!paginaFouten.length, "geen fouten in de pagina " + paginaFouten.join(" | "));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ voorjou-browser geslaagd");
process.exit(fouten ? 1 : 0);
