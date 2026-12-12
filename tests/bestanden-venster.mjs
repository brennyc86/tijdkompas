// Tijdkompas — browsertest (Playwright, lokaal; niet in Actions; serveert de repo zelf via page.route) van foto's toevoegen in het
// taakvenster (v213 spoedfix), met nagebootste inlog, Firestore en Worker tijdkompas-agenda:
//  - twee foto's (één grote telefoonfoto) kiezen terwijl de cloud tijdens het uploaden alles opnieuw opbouwt (nieuwe objecten):
//    beide komen bij de échte taak, in de cloud en op de AI-link; de grote foto gaat verkleind (≤ 2560 px, JPEG) naar de Worker;
//  - een mislukte upload geeft een melding die blijft staan (⚠️, ook bij 🔔) en zet niets bij de taak.
// Zonder de fix (bijv. TK_ROOT naar een stand van vóór v213) raken de foto's kwijt en faalt deze test.
// Draai met:  cd tests && node bestanden-venster.mjs
import { createRequire } from "module";
import { alsIngelogdeBrowser } from "./browser-start.mjs";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(process.env.TK_ROOT || new URL("..", import.meta.url).pathname) + "/";
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);
const WORKER = "tijdkompas-agenda.brennycc86.workers.dev";

const browser = await pw.chromium.launch({ executablePath: chrome });
for (const breed of [390, 1280]) {
  console.log(`— ${breed}px`);
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: breed, height: 860 }, ...(breed < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await alsIngelogdeBrowser(ctx);
  const uploads = [];          // { naam, grootte, type, body }
  let antwoord = "goed", app = null, n = 0;
  await ctx.route("**/*", async (r) => {
    const req = r.request(), u = new URL(req.url());
    const cors = { "Access-Control-Allow-Origin": "https://tk.test", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET, POST", "Vary": "Origin" };
    if (u.host === WORKER) {
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors, body: "" });
      if (u.pathname === "/bestand" && req.method() === "POST") {
        const body = req.postDataBuffer() || Buffer.alloc(0), naam = u.searchParams.get("naam");
        uploads.push({ naam, grootte: body.length, type: req.headers()["content-type"], body, auth: req.headers()["authorization"] });
        // tijdens het uploaden bouwt de cloud alles opnieuw op (zoals bij een seintje van een ander apparaat)
        await app.evaluate(() => window.__tkLever()).catch(() => {}); await new Promise(z => setTimeout(z, 200));
        if (antwoord === "te groot") return r.fulfill({ status: 413, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ fout: "Bestand is te groot (hooguit 20 MB)" }) });
        n++;
        return r.fulfill({ status: 200, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ bestand: { id: "bvenster0000" + n, naam, grootte: body.length, type: "image/jpeg", tijd: new Date().toISOString() } }) });
      }
      return r.fulfill({ status: 404, headers: { ...cors, "Content-Type": "application/json" }, body: "{}" });
    }
    if (u.host !== "tk.test") return r.abort();
    const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
  });
  app = await ctx.newPage();
  const pagFout = []; app.on("pageerror", e => pagFout.push(e.message));
  await app.goto("https://tk.test/#taken"); await app.waitForTimeout(1000);

  // nagebootste Firestore + inlog (zelfde opzet als tests/bestanden.mjs)
  const geladen = await app.evaluate(async () => {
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
    const U = "uidVenster";
    store.set("gebruikers/" + U, { instellingen: {}, aiToegang: [{ id: "k".repeat(40), aid: "a1", naam: "Claude", toegang: ["L1"] }] });
    store.set("lijsten/L1", { naam: "Privé takenlijst", eigenaar: U, leden: [U], ledenInfo: {} });
    store.set("lijsten/L1/items/t4", { titel: "Foto's delen met de agent", type: "taak", status: "open", urgent: true, belangrijk: true,
      ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } });
    window.__tkStore = store; window.__tkLever = lever;
    const C = await import("/js/cloud.js");
    let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
    await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
    await cb({ uid: U, email: "venster@example.com", displayName: "Venster", emailVerified: true, providerData: [] });
    for (let i = 0; i < 40 && !C.cloudGeladen(); i++) await new Promise(z => setTimeout(z, 100));
    return C.cloudGeladen();
  });
  if (!geladen) { fout("opzet: nagebootste cloud niet geladen"); await ctx.close(); continue; }
  await app.evaluate(() => { location.hash = "#taken"; }); await app.waitForTimeout(600);

  // taakvenster openen (zoals een tik op de taak)
  const rij = app.locator('.item[data-id="t4"] .ititel').first();
  if (!(await rij.count())) { fout("opzet: taak niet in Taken"); await ctx.close(); continue; }
  await rij.click(); await app.waitForTimeout(400);
  const kies = app.locator("dialog[open] input[data-bestandkies][multiple]");
  if (!(await kies.count())) { fout("geen knop 📎 Bestand toevoegen in het taakvenster: " + (await app.locator("dialog[open] .bestanden").innerText().catch(() => "?"))); await ctx.close(); continue; }
  // vóór het kiezen: de cloud bouwt alles al eens opnieuw op (venster houdt nu een oude kopie vast)
  await app.evaluate(async () => { window.__tkStore.set("lijsten/L1/items/t9", { titel: "Van een ander apparaat", type: "taak", status: "open" }); window.__tkLever(); await new Promise(z => setTimeout(z, 200)); });

  // twee foto's: een grote telefoonfoto (4032 × 3024) en een kleine
  const [groot, klein] = await app.evaluate(async () => {
    const maak = async (w, h, q) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
      const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = Math.random() * 255; d.data[i + 1] = (i >> 10) % 256; d.data[i + 2] = 120; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
      const b = await new Promise(z => c.toBlob(z, "image/jpeg", q)); const s = new Uint8Array(await b.arrayBuffer()); let t = ""; for (let i = 0; i < s.length; i += 0x8000) t += String.fromCharCode(...s.subarray(i, i + 0x8000)); return btoa(t); };
    return [await maak(4032, 3024, 0.92), await maak(640, 480, 0.8)];
  });
  const grootBuf = Buffer.from(groot, "base64");
  await kies.setInputFiles([{ name: "IMG_4101.JPG", mimeType: "image/jpeg", buffer: grootBuf }, { name: "IMG_4102.jpeg", mimeType: "image/jpeg", buffer: Buffer.from(klein, "base64") }]);
  for (let i = 0; i < 60 && uploads.length < 2; i++) await app.waitForTimeout(100);
  await app.waitForTimeout(1500);

  const st = await app.evaluate(async () => {
    const { opslag } = await import("/js/data.js"), C = await import("/js/cloud.js");
    const t = opslag.d.taken.find(x => x.id === "t4");
    const ag = opslag.d.aiToegang[0];
    const kaart = JSON.parse(C.aiDocVoor(ag, "", "uidVenster").doc.json).taken.find(x => x.id === "t4");
    return { geheugen: (t?.bestanden || []).map(b => b.id), cloud: (window.__tkStore.get("lijsten/L1/items/t4")?.bestanden || []).map(b => b.id),
             link: (kaart?.bestanden || []).filter(b => b.van === "eigenaar").map(b => b.naam),
             venster: [...document.querySelectorAll("dialog[open] .bestandrij")].map(r => r.innerText.replace(/\s+/g, " ").trim()),
             toast: document.querySelector("#toast.aan")?.textContent || "" };
  });
  const ids = ["bvenster00001", "bvenster00002"];
  if (uploads.length !== 2) fout(`aantal uploads naar de Worker: ${uploads.length}`);
  else {
    const g = uploads[0];
    if (g.naam !== "IMG_4101.jpg" || g.type !== "image/jpeg" || g.grootte >= grootBuf.length || g.auth !== "Bearer nep-token") fout(`grote foto niet verkleind verstuurd: ${g.naam} ${g.type} ${g.grootte} van ${grootBuf.length}`);
    else ok(`grote foto verkleind verstuurd: ${(grootBuf.length / 1e6).toFixed(1)} MB → ${(g.grootte / 1e6).toFixed(1)} MB (${g.naam})`);
    if (uploads[1].naam !== "IMG_4102.jpeg") fout("kleine foto: naam veranderd " + uploads[1].naam);
  }
  if (!ids.every(id => st.geheugen.includes(id))) fout("foto's niet bij de echte taak (kwijt): " + JSON.stringify(st.geheugen)); else ok("beide foto's bij de echte taak");
  if (!ids.every(id => st.cloud.includes(id))) fout("foto's niet in de cloud: " + JSON.stringify(st.cloud)); else ok("beide foto's in de cloud (Firestore)");
  if (st.link.length !== 2) fout("foto's niet op de AI-link: " + JSON.stringify(st.link)); else ok("beide foto's op de AI-link (van: eigenaar)");
  if (st.venster.length !== 2) fout("taakvenster toont niet 2 bestanden: " + JSON.stringify(st.venster)); else ok("taakvenster toont beide bestanden");
  if (!/2 bestanden toegevoegd/.test(st.toast)) fout("geen melding '2 bestanden toegevoegd': " + st.toast);

  // mislukte upload: melding blijft staan (⚠️) en staat bij 🔔; niets bij de taak
  antwoord = "te groot";
  await app.locator("dialog[open] input[data-bestandkies][multiple]").setInputFiles([{ name: "IMG_4103.jpeg", mimeType: "image/jpeg", buffer: Buffer.from(klein, "base64") }]);
  await app.waitForTimeout(1500);
  const st2 = await app.evaluate(async () => {
    const { opslag } = await import("/js/data.js");
    const t = document.querySelector("#toast");
    return { toast: t?.textContent || "", aan: !!t?.classList.contains("aan"), vast: !!t?.classList.contains("vast"), melding: (opslag.d.meldingen || [])[0]?.tekst || "",
             n: (opslag.d.taken.find(x => x.id === "t4")?.bestanden || []).length };
  });
  await app.waitForTimeout(5000);
  const nogZichtbaar = await app.evaluate(() => !!document.querySelector("#toast.aan"));
  if (!/niet toegevoegd/.test(st2.toast) || !/IMG_4103\.jpeg/.test(st2.toast) || !/te groot/.test(st2.toast) || !st2.vast) fout("mislukte upload: geen duidelijke melding die blijft staan: " + JSON.stringify(st2));
  else if (!nogZichtbaar) fout("mislukte upload: melding verdwijnt vanzelf");
  else ok("mislukte upload: melding blijft staan — " + st2.toast.replace(/\s*(Details|✕)\s*/g, " ").trim());
  if (!/niet toegevoegd/.test(st2.melding)) fout("mislukte upload: niet bij 🔔");
  if (st2.n !== 2) fout("mislukte upload: toch iets bij de taak (" + st2.n + ")");
  if (pagFout.length) fout("fouten op de pagina: " + pagFout.join(" | "));
  await ctx.close();
}
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ bestanden-venster geslaagd");
process.exit(fouten.length ? 1 : 0);
