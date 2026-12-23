// Tijdkompas — test v241: reageren op een taakje in 'Voor jou te doen', in beeld (telefoon- en computerformaat):
// 💬 Reageer / vraag opent een tekstvak, versturen zet je bericht bij het taakje, het antwoord van de agent staat eronder,
// alles past op het scherm. Browsertest (Playwright, lokaal; niet in Actions); serveert de repo zelf.
// Draai met:  cd tests && node reageren-browser.mjs     (optioneel: TK_URL, TK_PLAYWRIGHT, TK_CHROME, TK_SHOTS=<map>)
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
    await page.goto(URL0 + "#vandaag");
    await page.evaluate(async () => {
      const m = await import("/js/data.js"); m.opslag.demo(); const D = m.opslag.d; D.demo = false;
      const ov = D.overzichten[0].id, basis = D.taken[0], nu = new Date(Date.now() - 6e4).toISOString();
      const ai = (agent, x = {}) => ({ aan: true, agent, status: "bezig", deeltaken: [], log: [{ id: "l1", t: nu, door: "Claude", tekst: "Status: AI is bezig" }], chat: [], opmerking: "", ...x });
      const T = (id, titel, extra) => ({ ...basis, id, titel, project: "pd", overzicht: ov, status: "open", klaarOp: null, links: [], wachtOp: [], deadline: null, streef: null, ...extra });
      D.aiToegang = [{ id: "c".repeat(40), aid: "aClaude", naam: "Claude", toegang: [] }];
      D.projecten = [{ ...D.projecten[0], id: "pd", titel: "Nieuwe domeinen", overzicht: ov, status: "open", looptijd: "kort", ai: ai("aClaude") }];
      D.taken = [
        T("t1", "Mailserver inrichten", { ai: ai("aClaude", { deeltaken: [{ id: "d0", titel: "DNS aanpassen", klaar: true }, { id: "d1", titel: "🖐 Reverse DNS instellen in Hetzner", klaar: false }] }),
          deeltaakInfo: { "🖐 Reverse DNS instellen in Hetzner": "1. Ga naar console.hetzner.com → je project → Servers.\n2. Tab Networking → ⋯ bij het IPv4-adres → Edit Reverse DNS." } }),
        T("t2", "Worker tijdkompas-agenda bijwerken", { omschrijving: "1. Open dash.cloudflare.com", aiHerkomst: { taak: "t1" }, ai: { ...ai("handmatig"), log: [{ id: "l2", t: nu, door: "Claude", tekst: "Aangemaakt door Claude: dit moet jij doen" }] } }),
      ];
      m.bewaar(); localStorage.setItem("tk_actief", JSON.stringify(D.overzichten.map(o => o.id)));
    });
    await page.reload(); await page.waitForSelector("#main h1");
    await page.evaluate(() => { location.hash = "#ai"; }); await page.waitForSelector("#main .voorjou");
    const schot = async (n) => { if (process.env.TK_SHOTS) await page.screenshot({ path: `${process.env.TK_SHOTS}/${n}-${width}.png`, fullPage: true }); };
    ok(await page.locator('#main [data-voorjoureageer="t1:d1"]').count() === 1 && await page.locator('#main [data-voorjoureageer="t2"]').count() === 1, "knop 💬 Reageer / vraag bij beide taakjes");
    await page.click('#main [data-voorjoureageer="t1:d1"]');
    const vak = page.locator('#main textarea[data-voorjoutekst="t1:d1"]');
    ok(await vak.count() === 1, "tekstvak opent");
    ok(await page.evaluate(() => document.activeElement?.dataset?.voorjoutekst === "t1:d1"), "tekstvak heeft de focus");
    await vak.fill("Ik zie geen tab Networking. Waar zit die?");
    await page.click('#main [data-voorjoustuur="t1:d1"]'); await page.waitForTimeout(200);
    let st = await page.evaluate(async () => { const m = await import("/js/data.js"); const t = m.opslag.d.taken.find(x => x.id === "t1"); const r = document.querySelector('#main [data-voorjou="t1:d1"]');
      return { c: t.ai.chat.at(-1), tekst: r?.innerText || "", vak: !!r?.querySelector("textarea[data-voorjoutekst]"), toast: document.querySelector("#toast")?.innerText || "" }; });
    ok(st.c?.over === "🖐 Reverse DNS instellen in Hetzner" && st.c.van === "ik", "bericht staat in het gesprek van de taak, met over");
    ok(/tab Networking/.test(st.tekst) && /Claude antwoordt hier/.test(st.tekst) && !st.vak, "bericht zichtbaar bij het taakje, tekstvak dicht");
    ok(/Verstuurd naar Claude/.test(st.toast), "melding: " + st.toast.replace(/\s+/g, " "));
    // antwoord van de agent (zoals aiVerwerk het zet)
    await page.evaluate(async () => { const m = await import("/js/data.js"); const t = m.opslag.d.taken.find(x => x.id === "t1");
      t.ai = { ...t.ai, chat: [...t.ai.chat, { id: "a1", t: new Date().toISOString(), van: "ai", naam: "Claude", tekst: "Klik eerst op je server in de lijst; daarna zie je bovenaan de tabs, waaronder Networking. Zie https://docs.hetzner.com/", vraag: false, over: "🖐 Reverse DNS instellen in Hetzner" }] }; m.bewaar(); });
    await page.waitForTimeout(200);
    const info = await page.evaluate(() => { const r = document.querySelector('#main [data-voorjou="t1:d1"]'), b = document.querySelector("#main .voorjou");
      return { los: !!document.querySelector("#main .aiberichten"), tekst: r?.innerText || "", ai: !!r?.querySelector('.voorjougesprek [data-ai-gegenereerd="ja"]'), link: !!r?.querySelector('.voorjougesprek a[href^="https://docs.hetzner.com"]'),
        scroll: document.documentElement.scrollWidth, rechts: b.getBoundingClientRect().right, knoppen: [...b.querySelectorAll("button")].every(k => k.getBoundingClientRect().right <= innerWidth + 1) }; });
    ok(/waaronder Networking/.test(info.tekst) && !/antwoordt hier/.test(info.tekst), "antwoord van de agent bij het taakje");
    ok(info.ai && info.link, "antwoord gemarkeerd als AI, link klikbaar");
    ok(!info.los, "antwoord staat niet nog eens los onder 'Nieuwe berichten'");
    ok(info.scroll <= width && info.rechts <= width && info.knoppen, `past op het scherm (${info.scroll} px)`);
    await page.click('#main [data-voorjoureageer="t2"]');
    await page.locator('#main textarea[data-voorjoutekst="t2"]').fill("Eerst de KV of eerst de Worker?");
    await schot("reageren");
    await page.click('#main [data-voorjoustuur="t2"]'); await page.waitForTimeout(200);
    st = await page.evaluate(async () => { const m = await import("/js/data.js"); return { c: m.opslag.d.taken.find(x => x.id === "t1").ai.chat.at(-1), tekst: document.querySelector('#main [data-voorjou="t2"]')?.innerText || "" }; });
    ok(st.c?.over === "#t2" && /eerst de Worker/.test(st.tekst), "handmatige taak: bericht via de AI-taak waar hij vandaan kwam, zichtbaar bij het taakje");
    await schot("reageren-na");
    ok(!paginaFouten.length, "geen fouten in de pagina " + paginaFouten.join(" | "));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(fouten ? `✗ ${fouten} fout(en)` : "✓ reageren-browser geslaagd");
process.exit(fouten ? 1 : 0);
