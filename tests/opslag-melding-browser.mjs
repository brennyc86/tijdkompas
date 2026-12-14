// Tijdkompas — browsertest (Playwright, lokaal; niet in Actions; serveert de repo zelf via ctx.route) van v228 in de echte app, op
// 1280 en 390 px:
//  - ingelogd met Microsoft, geen map → vaste melding bovenin ("Nog niet alles wordt in je eigen opslag bewaard", privacy en
//    controleerbaarheid, knop 'OneDrive koppelen' en 'Instellen'), binnen de breedte van het scherm, knoppen tikbaar;
//  - cookies voor je eigen opslag uit → de knop geeft het venster "Dit kan nu niet door je cookie-instellingen"; Annuleren verandert niets;
//    Naar cookie-instellingen → bovenaan 'Cookies voor OneDrive activeren' (in beeld); die zet alleen koppel.map aan en probeert het
//    opnieuw (het inlogvenster van Microsoft gaat open);
//  - Instellen → Instellingen → Agenda's & accounts → Je eigen opslag (kopje in beeld);
//  - map werkt → melding weg; testbv (beheerd) en Demo: nooit; Lokaal: korte uitleg in de eigen balk;
//  - welkomstpagina met inloggen uit: Inloggen met Google geeft het venster (niet een uitgeschakelde knop).
// Inlog en Firestore zijn nagebootst. Draai met:  cd tests && node opslag-melding-browser.mjs   (TK_SHOT=<map> maakt schermafdrukken)
import { createRequire } from "module";
import { ITEMS } from "../js/toestemming.js";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(process.env.TK_ROOT || new URL("..", import.meta.url).pathname) + "/";
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const SHOT = process.env.TK_SHOT || "";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);
const ALLES = ITEMS.filter(i => i.groep !== "nodig").map(i => i.id);
const ZONDER_MAP = ALLES.filter(x => x !== "koppel.map");
const MS = { email: "ik@outlook.com" };
// een tweede (Google-)account zonder map: in de cloud bekend, zodat de app hem niet weghaalt; later zetten we hier de map aan
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["taken"] };

const browser = await pw.chromium.launch({ executablePath: chrome });
async function context(host, breed, { aan = ALLES, account = true, modus = "" } = {}) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: breed, height: breed < 600 ? 844 : 900 }, isMobile: breed < 600, hasTouch: breed < 600 });
  await ctx.addInitScript(({ aan, account, modus }) => {
    try {
      if (!sessionStorage.getItem("tk_init")) {
        sessionStorage.setItem("tk_init", "1");
        localStorage.setItem("tk_toestemming", JSON.stringify({ v: 2, t: new Date().toISOString(), aan }));
        if (account) localStorage.setItem("tk_account", "1");
        if (modus === "lokaal") localStorage.setItem("tk_modus", "lokaal");
        if (modus === "demo") sessionStorage.setItem("tk_modus", "demo");
      }
    } catch {}
  }, { aan, account, modus });
  const popups = [];
  ctx.on("page", p => popups.push(p));
  await ctx.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.host === "login.microsoftonline.com") return r.fulfill({ status: 200, contentType: "text/html", body: "<title>Microsoft</title>Inloggen bij Microsoft (nagebootst)" });
    if (u.host !== host) return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  return { ctx, popups };
}
/** Inloggen nabootsen (Firestore in het geheugen), zoals in bestanden-bron-browser.mjs */
async function login(app, providerData, koppelingen = []) {
  return app.evaluate(async ({ providerData, koppelingen }) => {
    const store = new Map(), subs = [];
    const pad = (...p) => p.filter(x => typeof x === "string").join("/");
    const snap = (r) => {
      if (r.col) { const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v)))
          .map(([k, v]) => ({ id: k.split("/").pop(), data: () => structuredClone(v), ref: { path: k } })); return { docs, forEach: f => docs.forEach(f) }; }
      return { id: r.path.split("/").pop(), data: () => structuredClone(store.get(r.path)), exists: () => store.has(r.path) };
    };
    const lever = () => subs.forEach(([r, cb]) => cb(snap(r)));
    const DEL = Symbol("del");
    const F = {
      doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
      where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }), arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
      getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
      setDoc: async (r, o) => { store.set(r.path, { ...(store.get(r.path) || {}), ...o }); setTimeout(lever, 5); },
      updateDoc: async () => {}, deleteDoc: async (r) => { store.delete(r.path); },
      onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
      writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
        commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
          const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); }
          setTimeout(lever, 5); } }; },
    };
    const U = "uidIk";
    store.set("gebruikers/" + U, { instellingen: {}, koppelingen });
    store.set("lijsten/L1", { naam: "Privé", eigenaar: U, leden: [U], ledenInfo: {} });
    store.set("lijsten/L1/items/t1", { titel: "Boot keuren", type: "taak", status: "open" });
    const C = await import("/js/cloud.js");
    let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
    await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
    await cb({ uid: U, email: providerData[0]?.email || "ik@example.com", displayName: "Ik", emailVerified: true, providerData });
    for (let i = 0; i < 40 && !C.cloudGeladen(); i++) await new Promise(z => setTimeout(z, 100));
    location.hash = "#taken"; await new Promise(z => setTimeout(z, 50)); location.hash = "#vandaag";
    return C.cloudGeladen();
  }, { providerData, koppelingen }).catch(e => "fout: " + e.message);
}
const keuze = (app) => app.evaluate(() => (JSON.parse(localStorage.getItem("tk_toestemming") || "{}").aan || []).sort());
const schot = async (app, naam) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await app.screenshot({ path: path.join(SHOT, naam + ".png") }); } };
/** Staat het element helemaal binnen de breedte van het scherm, en is het (bij een knop) groot genoeg om aan te tikken? */
async function inBeeld(app, sel, naam, { tik = false } = {}) {
  const r = await app.locator(sel).first().boundingBox().catch(() => null), b = app.viewportSize().width;
  if (!r) { fout(`${naam}: niet zichtbaar (${sel})`); return false; }
  if (r.x < -1 || r.x + r.width > b + 1) { fout(`${naam}: steekt buiten het scherm (${Math.round(r.x)}–${Math.round(r.x + r.width)} van ${b})`); return false; }
  if (tik && (r.height < 32 || r.width < 60)) { fout(`${naam}: te klein om aan te tikken (${Math.round(r.width)}×${Math.round(r.height)})`); return false; }
  return true;
}

for (const breed of [1280, 390]) {
  console.log(`— ${breed} px`);
  // ---------- 1. live, ingelogd met Microsoft, cookies voor je eigen opslag uit ----------
  {
    const { ctx, popups } = await context("tk.test", breed, { aan: ZONDER_MAP });
    const app = await ctx.newPage(); const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
    await app.goto("https://tk.test/#vandaag"); await app.waitForTimeout(800);
    const geladen = await login(app, [{ providerId: "microsoft.com", email: MS.email }], [G]);
    if (geladen !== true) { fout("opzet: nagebootste cloud niet geladen: " + geladen); await ctx.close(); continue; }
    await app.waitForTimeout(400);
    const balk = app.locator("#main > .opslagbalk");
    if (!(await balk.count())) fout("geen vaste melding bovenin");
    else {
      const t = await balk.innerText();
      if (!/Nog niet alles wordt in je eigen opslag bewaard/.test(t) || !/privacy en controleerbaarheid/.test(t)) fout("tekst van de melding: " + t);
      const eerste = await app.evaluate(() => document.querySelector("#main").firstElementChild?.className || "");
      if (!/opslagbalk/.test(eerste)) fout("melding staat niet bovenaan (" + eerste + ")");
      if (await inBeeld(app, "#main > .opslagbalk", "melding") && await inBeeld(app, '#main > .opslagbalk [data-actie="opslagKoppel"]', "knop OneDrive koppelen", { tik: breed < 600 })
          && await inBeeld(app, '#main > .opslagbalk [data-actie="naarEigenOpslag"]', "knop Instellen", { tik: breed < 600 })) ok(`melding bovenin, binnen beeld (${Math.round((await balk.boundingBox()).height)} px hoog)`);
      if (!/cookie-instellingen/.test(t)) fout("melding zegt niet dat het aan de cookie-instellingen ligt: " + t);
    }
    await schot(app, `melding-${breed}`);
    // het venster: Annuleren verandert niets
    const voor = await keuze(app);
    await app.locator('#main > .opslagbalk [data-actie="opslagKoppel"]').click(); await app.waitForTimeout(200);
    const vraag = app.locator("#cookievraag[open]");
    if (!(await vraag.count())) fout("geen venster 'Dit kan nu niet door je cookie-instellingen'");
    else {
      if (!/Dit kan nu niet door je cookie-instellingen/.test(await vraag.innerText()) || !/OneDrive/.test(await vraag.innerText())) fout("venster: tekst");
      await inBeeld(app, '#cookievraag [data-ckv="naar"]', "knop Naar cookie-instellingen", { tik: breed < 600 });
      await schot(app, `venster-${breed}`);
      await app.locator('#cookievraag .ckknoppen [data-ckv="annuleer"]').click(); await app.waitForTimeout(200);
      if (await app.locator("#cookievraag[open], #cookiedlg[open]").count() || JSON.stringify(await keuze(app)) !== JSON.stringify(voor)) fout("Annuleren veranderde iets");
      else ok("venster 'Dit kan nu niet door je cookie-instellingen'; Annuleren verandert niets");
    }
    // Naar cookie-instellingen → bovenaan 'Cookies voor OneDrive activeren' → alleen koppel.map aan, en opnieuw koppelen
    await app.locator('#main > .opslagbalk [data-actie="opslagKoppel"]').click(); await app.waitForTimeout(200);
    await app.locator('#cookievraag [data-ckv="naar"]').click(); await app.waitForTimeout(250);
    const act = app.locator("#cookiedlg[open] .ckroute .ckactiveer");
    if (!(await act.count()) || (await act.innerText()).trim() !== "Cookies voor OneDrive activeren") fout("geen knop 'Cookies voor OneDrive activeren' bovenaan");
    else {
      const vk = await act.boundingBox(), hoog = app.viewportSize().height;
      if (!vk || vk.y + vk.height > hoog) fout("knop 'Cookies voor OneDrive activeren' niet in beeld zonder scrollen"); else ok("cookie-instellingen: knop 'Cookies voor OneDrive activeren' bovenaan in beeld");
      await schot(app, `cookies-${breed}`);
      const n = popups.length;
      await act.click(); await app.waitForTimeout(2500);
      const na = await keuze(app), erbij = na.filter(x => !voor.includes(x)), weg = voor.filter(x => !na.includes(x));
      if (JSON.stringify(erbij) !== '["koppel.map"]' || weg.length) fout(`activeren zette aan ${JSON.stringify(erbij)}, uit ${JSON.stringify(weg)}`); else ok("activeren zet alleen 'Je eigen opslag' aan");
      if (await app.locator("#cookiedlg[open]").count()) fout("cookie-instellingen bleven open");
      const msPopup = popups.slice(n).some(p => /login\.microsoftonline\.com/.test(p.url()));
      const tst = await app.locator("#toast").innerText().catch(() => "");
      if (!msPopup && !/Microsoft/.test(tst)) fout("na activeren niet opnieuw geprobeerd (geen venster van Microsoft): " + tst + " " + popups.slice(n).map(p => p.url()));
      else ok("daarna opnieuw geprobeerd: " + (msPopup ? "inlogvenster van Microsoft geopend" : tst));
      for (const p of popups.slice(n)) await p.close().catch(() => {});
    }
    if (await app.locator("#main > .opslagbalk").count() && (await app.locator("#main > .opslagbalk").getAttribute("data-opslag")) !== "nooit") fout("melding na activeren: " + await app.locator("#main > .opslagbalk").getAttribute("data-opslag"));
    // Instellen → Je eigen opslag
    await app.locator('#main > .opslagbalk [data-actie="naarEigenOpslag"]').click(); await app.waitForTimeout(900);
    const kop = await app.locator("#eigenOpslag").boundingBox().catch(() => null);
    if (!/#instellingen/.test(app.url()) || !kop || kop.y < -2 || kop.y > app.viewportSize().height) fout("Instellen: niet naar Je eigen opslag (" + app.url() + ", " + JSON.stringify(kop) + ")");
    else ok("Instellen → Instellingen → Agenda's & accounts → Je eigen opslag (kopje in beeld)");
    if (!(await app.locator('.opslagnieuw [data-actie="opslagKoppel"][data-soort="ms"]').count())) fout("Je eigen opslag: geen knop 'OneDrive koppelen'");
    await schot(app, `instellen-${breed}`);
    // map werkt → melding weg
    // (de Google-API's zijn hier onbereikbaar: dat is 'even geen verbinding', geen reden voor de melding)
    await app.evaluate((g) => { localStorage.setItem("tk_verbindingen", JSON.stringify([{ ...g, token: "tok", verloopt: Date.now() + 24 * 3600e3 }]));
      localStorage.setItem("tk_schilacc", JSON.stringify([g.id])); location.hash = "#vandaag"; }, G);
    await app.waitForTimeout(400);
    // v230: de map telt pas als hij er echt staat (LEESMIJ.txt geschreven en teruggelezen): tot dan 'wordt aangemaakt'
    const bezig = await app.locator("#main > .opslagbalk").getAttribute("data-opslag").catch(() => "");
    if (bezig !== "bezig") fout("map aan maar nog niet bevestigd: geen 'wordt aangemaakt' (" + bezig + ")"); else ok("map aan, nog niet bevestigd → 'wordt aangemaakt'");
    await app.evaluate((id) => import("/js/schil.js").then(S => { S.schil.stand[id] = { klaar: Date.now(), map: "m1" }; delete S.schil.fout[id]; location.hash = "#vandaag-" + Date.now(); location.hash = "#vandaag"; }), G.id);
    await app.waitForTimeout(400);
    if (await app.locator("#main > .opslagbalk").count()) fout("melding blijft terwijl de map werkt: " + await app.locator("#main > .opslagbalk").getAttribute("data-opslag") + " " + await app.evaluate(() => localStorage.getItem("tk_verbindingen") + " / " + localStorage.getItem("tk_schilacc") + " / " + localStorage.getItem("tk_toestemming"))); else ok("map werkt → melding weg");
    // v230: Je eigen opslag: waar de map staat en 'Map openen', ook bij OneDrive (webUrl van de app-map)
    await app.evaluate(() => Promise.all([import("/js/schil.js"), import("/js/data.js")]).then(([S, D]) => {
      const M = { id: "ms:ik@outlook.com", soort: "ms", email: "ik@outlook.com", naam: "Ik", doelen: [], homeAccountId: "h1" };
      D.opslag.d.koppelingen = [...(D.opslag.d.koppelingen || []), M];   // koppelingen horen bij het hele Tijdkompas (anders haalt de afstemming hem weg)
      localStorage.setItem("tk_verbindingen", JSON.stringify([...JSON.parse(localStorage.getItem("tk_verbindingen")), M]));
      localStorage.setItem("tk_schilacc", JSON.stringify([...JSON.parse(localStorage.getItem("tk_schilacc")), M.id]));
      S.schil.stand[M.id] = { klaar: Date.now(), map: "approot", web: "https://onedrive.live.com/?id=APPROOT" };
      location.hash = "#instellingen";
    }));
    await app.waitForTimeout(500);
    await app.evaluate(() => document.getElementById("eigenOpslag")?.scrollIntoView({ block: "start" }));
    await app.waitForTimeout(200);
    const msRij = app.locator('.schilrij[data-verb="ms:ik@outlook.com"]');
    const open = await msRij.locator('a[href="https://onedrive.live.com/?id=APPROOT"]').count(), rijTekst = await msRij.textContent().catch(() => "");
    if (!open || !/Map openen/.test(rijTekst) || !/Mijn bestanden › Apps › Tijdkompas/.test(rijTekst) || !/map staat klaar/.test(rijTekst)) fout("OneDrive bij Je eigen opslag: geen 'Map openen', plek of stand: " + rijTekst.replace(/\s+/g, " ").slice(0, 300));
    else ok("Je eigen opslag: OneDrive met 'Map openen' en 'Mijn bestanden › Apps › Tijdkompas'");
    if (await app.locator("#main > .opslagbalk").count()) fout("melding terwijl beide mappen werken");
    await app.evaluate(() => document.querySelector('.schilrij[data-verb="ms:ik@outlook.com"]')?.scrollIntoView({ block: "center" }));
    await schot(app, `mappen-${breed}`);
    if (pagFout.length) fout("fouten op de pagina: " + pagFout.join(" | "));
    await ctx.close();
  }
  // ---------- 2. testbv (beheerd): nooit de melding ----------
  {
    const { ctx } = await context("testbv.tijdkompas.nl", breed);
    const app = await ctx.newPage(); await app.goto("https://testbv.tijdkompas.nl/#vandaag"); await app.waitForTimeout(800);
    const g = await login(app, [{ providerId: "microsoft.com", email: MS.email }]); await app.waitForTimeout(300);
    if (g !== true) fout("testbv: opzet " + g);
    else if (await app.locator(".opslagbalk").count()) fout("testbv: melding in een beheerde omgeving"); else ok("testbv: geen melding");
    await ctx.close();
  }
  // ---------- 3. Demo en Lokaal: geen melding; Lokaal: korte uitleg ----------
  for (const modus of ["demo", "lokaal"]) {
    const { ctx } = await context("tk.test", breed, { account: false, modus });
    const app = await ctx.newPage(); await app.goto("https://tk.test/#vandaag"); await app.waitForTimeout(900);
    const balk = await app.locator(".modusbalk").innerText().catch(() => "");
    if (await app.locator(".opslagbalk").count()) fout(`${modus}: vaste melding`);
    else if (modus === "lokaal" && !/eigen Google Drive of OneDrive/.test(balk)) fout("lokaal: geen korte uitleg over je eigen opslag: " + balk);
    else ok(`${modus}: geen vaste melding${modus === "lokaal" ? ", wel korte uitleg in de eigen balk" : ""}`);
    if (modus === "lokaal") { await inBeeld(app, ".modusbalk", "Lokaal-balk"); await schot(app, `lokaal-${breed}`); }
    await ctx.close();
  }
  // ---------- 4. welkomstpagina, inloggen uit: Inloggen met Google → het venster ----------
  {
    const { ctx } = await context("tk.test", breed, { aan: [], account: false });
    const app = await ctx.newPage(); await app.goto("https://tk.test/"); await app.waitForTimeout(900);
    const knop = app.locator('#welkom [data-welkom="google"]');
    if (await knop.isDisabled()) fout("welkom: Google-knop uitgeschakeld");
    await knop.click(); await app.waitForTimeout(250);
    if (!(await app.locator("#cookievraag[open]").count()) || !/inloggen met Google/.test(await app.locator("#cookievraag").innerText())) fout("welkom: geen venster bij inloggen met Google");
    else { ok("welkomstpagina: Inloggen met Google met inloggen uit → venster"); await inBeeld(app, "#cookievraag[open] .dlijf", "venster op de welkomstpagina"); await schot(app, `welkom-${breed}`); }
    await ctx.close();
  }
}
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ opslag-melding-browser geslaagd");
process.exit(fouten.length ? 1 : 0);
