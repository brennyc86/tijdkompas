// Tijdkompas — test van bestanden bij taken in de app (v161), met nagebootste Firestore en een nagebootst doorgeefluik:
//  - js/bestanden.js: uploaden (alleen toegestane soorten, hooguit 20 MB, met de inlog als Authorization), downloadlink, weg;
//  - de AI-link: bestanden staan bij de taak (zonder link; die zet het doorgeefluik er bij het lezen bij);
//  - een taak met bestanden weggooien → de bestanden gaan ook weg; een taak naar een andere lijst verplaatsen → niet;
//    een lijst weggooien → eerst de bestanden (zolang de lijst er nog is), dan de lijst.
// (Een bestand dat een agent terugzet, en het taakvenster: zie tests/ai-terug.mjs.)
// Draai met:  cd tests && node bestanden.mjs
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const mem = {};
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://brennyc86.github.io/tijdkompas/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.message || e)));

// ---------- nagebootst doorgeefluik ----------
const vragen = [];   // [pad, opties]
let antwoord = () => new Response("{}", { status: 404 });
zet("fetch", async (url, o = {}) => { const u = new URL(String(url)); vragen.push([u.pathname + u.search, o]); return antwoord(u, o); });

// ---------- nagebootst Firestore ----------
const store = new Map(), subs = [];
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const snap = (r) => {
  if (r.col) { const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v)))
      .map(([k, v]) => ({ id: k.split("/").pop(), data: () => structuredClone(v), ref: { path: k } })); return { docs, forEach: f => docs.forEach(f) }; }
  return { id: r.path.split("/").pop(), data: () => structuredClone(store.get(r.path)), exists: () => store.has(r.path) };
};
const lever = () => subs.forEach(([r, cb]) => cb(snap(r)));
const DEL = Symbol("del"), volgorde = [];
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o) => { store.set(r.path, { ...(store.get(r.path) || {}), ...o }); },
  updateDoc: async () => {}, deleteDoc: async (r) => { volgorde.push("weg " + r.path); store.delete(r.path); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { volgorde.push("weg " + p); store.delete(p); continue; }
      const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); }
      setTimeout(lever, 5); } }; },
};
const U = "uidA", B1 = "babcdefgh001", B2 = "babcdefgh002", B3 = "babcdefgh003";
const bm = (id, extra = {}) => ({ id, naam: id + ".pdf", grootte: 1234, type: "application/pdf", van: "ik", door: "", tijd: "2026-12-07T10:00:00.000Z", ...extra });
store.set("gebruikers/" + U, { instellingen: {}, aiToegang: [{ id: "k".repeat(40), aid: "a1", naam: "Claude", toegang: [] }] });
store.set("lijsten/L1", { naam: "Werk", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L2", { naam: "Privé", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L3", { naam: "Weg", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Presentatie", type: "taak", status: "open", bestanden: [bm(B1, { van: "ai", door: "Claude" })], ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } });
store.set("lijsten/L1/items/t2", { titel: "Verhuist", type: "taak", status: "open", bestanden: [bm(B2)] });
store.set("lijsten/L3/items/t3", { titel: "In weg-lijst", type: "taak", status: "open", bestanden: [bm(B3)] });
store.set("lijsten/L2/items/t4", { titel: "Foto's delen", type: "taak", status: "open", ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } });

const { opslag, bewaar } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const Bst = await import(ROOT + "/js/bestanden.js");
const { CONFIG } = await import(ROOT + "/js/config.js");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "a@example.com", displayName: "A", emailVerified: true, providerData: [] });
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
await wacht(300);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
const T = (id) => opslag.d.taken.find(x => x.id === id);
if (T("t1")?.bestanden?.[0]?.id !== B1) fout("laden: bestanden van de taak niet overgenomen");

// ---------- 1. js/bestanden.js ----------
{
  const x = T("t1"), lijst = opslag.d.overzichten.find(o => o.id === "L1");
  if (Bst.bestandenKunnen(x, { ingelogd: true, lijst })) fout("bestandenKunnen: weigert een gewone cloud-lijst");
  if (!Bst.bestandenKunnen(x, { ingelogd: false, lijst })) fout("bestandenKunnen: zonder inlog toegestaan");
  if (!Bst.bestandenKunnen(x, { ingelogd: true, lijst: { ...lijst, opslag: "google" } })) fout("bestandenKunnen: lijst in eigen Drive toegestaan");
  if (!Bst.bestandenKunnen({ bestanden: Array(30).fill(0) }, { ingelogd: true, lijst })) fout("bestandenKunnen: 31e bestand toegestaan");
  const bestand = (naam, size = 1000, type = "application/pdf") => ({ name: naam, size, type });
  for (const [naam, size] of [["pagina.html", 10], ["x.svg", 10], ["groot.pdf", 20 * 1000 * 1000 + 1], ["leeg.pdf", 0]]) {
    const n0 = vragen.length;
    try { await Bst.bestandUpload(x, bestand(naam, size)); fout(`upload ${naam}: niet geweigerd`); } catch {}
    if (vragen.length !== n0) fout(`upload ${naam}: toch naar het doorgeefluik gestuurd`);
  }
  antwoord = (u, o) => u.pathname === "/bestand" ? new Response(JSON.stringify({ bestand: { id: "bnieuw000001", naam: "schets.pdf", grootte: 1000, type: "application/pdf", tijd: "2026-12-07T11:00:00.000Z" } })) : new Response("{}", { status: 404 });
  const b = await Bst.bestandUpload(x, bestand("schets.pdf")).catch(e => (fout("upload: " + e.message), null));
  const [p, o] = vragen.at(-1) || [];
  if (!p?.startsWith("/bestand?") || new URLSearchParams(p.split("?")[1]).get("taak") !== "t1" || new URLSearchParams(p.split("?")[1]).get("lijst") !== "L1") fout("upload: verkeerde vraag " + p);
  if (o?.headers?.Authorization !== "Bearer nep-token" || o?.method !== "POST") fout("upload: zonder inlog of geen POST");
  if (p?.includes("nep-token")) fout("upload: inlog-token in het adres");
  if (b?.id !== "bnieuw000001" || b?.van !== "ik") fout("upload: antwoord niet overgenomen " + JSON.stringify(b));
  antwoord = (u) => u.pathname === "/bestand/link" ? new Response(JSON.stringify({ url: CONFIG.icsProxy + "/bestand/t1/" + B1 + "?tot=1&s=x" })) : new Response("{}", { status: 404 });
  const url = await Bst.bestandLink(x, B1).catch(e => (fout("link: " + e.message), ""));
  if (!url.startsWith(CONFIG.icsProxy + "/bestand/")) fout("link: " + url);
  antwoord = () => new Response(JSON.stringify({ url: "https://kwaad.example/x" }));
  try { await Bst.bestandLink(x, B1); fout("link naar een andere site overgenomen"); } catch {}
  antwoord = () => new Response("Niet toegestaan", { status: 405 });
  try { await Bst.bestandUpload(x, bestand("schets.pdf")); fout("oud doorgeefluik: geen fout"); } catch (e) { if (!/nog niet aan/.test(e.message)) fout("oud doorgeefluik: onduidelijke fout: " + e.message); }
}

// ---------- 2. de AI-link ----------
{
  const ag = opslag.d.aiToegang[0];
  ag.toegang = ["L1"];
  const json = JSON.parse(C.aiDocVoor(ag, "", U).doc.json);
  const kaart = json.taken.find(t => t.id === "t1");
  const b = kaart?.bestanden?.[0];
  if (!b || b.id !== B1 || b.naam !== B1 + ".pdf" || b.van !== "agent" || b.door !== "Claude") fout("AI-link: bestand niet (goed) bij de taak: " + JSON.stringify(kaart?.bestanden));
  if (b && "url" in b) fout("AI-link: de app zet zelf een link (dat doet het doorgeefluik, vers)");
  if (!json.uitleg.some(r => /\/bestand\?taak=/.test(r))) fout("AI-link: uitleg over bestanden terugzetten ontbreekt");
}

// ---------- 2b. v213 spoedfix: foto's bij een taak die het taakvenster nog als oude kopie vasthoudt ----------
// Het venster houdt de taak vast van toen het openging. Elke synchronisatie (een seintje van een ander apparaat, het bewaren van
// een concept-antwoord als de telefoon de foto-kiezer opent, het uploaden van de eerste foto zelf) bouwt alle taken opnieuw op als
// nieuwe objecten. De oude code (app.js t/m v208) zette het bestand in die oude kopie: upload gelukt, in het venster te zien, maar
// nooit bij de taak in de cloud en dus ook niet op de AI-link. Met TK_ZONDER_FIX=1 draait deze test de oude code (en faalt hij).
{
  const oudeManier = async (x, files) => {   // letterlijk de lus uit app.js v208 (bestandenToevoegen)
    for (const f of files) { try { const b = await Bst.bestandUpload(x, f); x.bestanden = [...(x.bestanden || []), b]; bewaar(); } catch {} }
    return { gelukt: [], mislukt: [] };
  };
  const toevoegen = process.env.TK_ZONDER_FIX ? oudeManier : Bst.bestandenToevoegen;
  opslag.luister(({ stil } = {}) => { if (!stil) C.planSchrijven(); });   // zoals app.js: bewaren = straks naar de cloud
  if (typeof toevoegen !== "function") fout("bestandenToevoegen ontbreekt in js/bestanden.js");
  const venster = T("t4");                                     // zoals het taakvenster hem vasthoudt
  store.set("lijsten/L2/items/t9", { titel: "Van een ander apparaat", type: "taak", status: "open" }); lever(); await wacht(150);
  if (T("t4") === venster) fout("opzet: de cloud bouwde de taken niet opnieuw op (dan test dit niets)");
  let n = 0;
  antwoord = async (u) => {
    if (u.pathname !== "/bestand") return new Response("{}", { status: 404 });
    n++; lever(); await wacht(100);                            // tijdens het uploaden bouwt de cloud alles opnieuw op
    return new Response(JSON.stringify({ bestand: { id: "bfoto000000" + n, naam: `IMG_000${n}.jpg`, grootte: 2500000, type: "image/jpeg", tijd: "2026-12-12T15:57:0" + n + ".000Z" } }));
  };
  const foto = (naam) => ({ name: naam, size: 2500000, type: "image/jpeg" });
  const r = typeof toevoegen === "function" ? await toevoegen(venster, [foto("IMG_0001.jpg"), foto("IMG_0002.jpg")]).catch(e => (fout("toevoegen: " + e.message), {})) : {};
  await wacht(800);
  const inCloud = (store.get("lijsten/L2/items/t4")?.bestanden || []).map(b => b.id);
  const inGeheugen = (T("t4")?.bestanden || []).map(b => b.id);
  for (const id of ["bfoto0000001", "bfoto0000002"]) {
    if (!inGeheugen.includes(id)) fout(`oude kopie: ${id} niet bij de echte taak (wel geüpload, dus kwijt): ${JSON.stringify(inGeheugen)}`);
    if (!inCloud.includes(id)) fout(`oude kopie: ${id} niet in de cloud: ${JSON.stringify(inCloud)}`);
  }
  if (!process.env.TK_ZONDER_FIX && (r.gelukt?.length !== 2 || r.mislukt?.length)) fout("toevoegen: uitkomst klopt niet " + JSON.stringify(r));
  const ag = opslag.d.aiToegang[0]; const toegangVoor = ag.toegang; ag.toegang = ["L1", "L2"];
  const kaart = JSON.parse(C.aiDocVoor(ag, "", U).doc.json).taken.find(t => t.id === "t4");
  ag.toegang = toegangVoor;
  const opLink = (kaart?.bestanden || []).filter(b => b.van === "eigenaar").map(b => b.id);
  if (!["bfoto0000001", "bfoto0000002"].every(id => opLink.includes(id))) fout("AI-link: de foto's van de eigenaar staan er niet bij: " + JSON.stringify(kaart?.bestanden));
  // een mislukte upload: uitkomst met de reden (de app laat die als waarschuwing staan), de rest gaat door
  if (!process.env.TK_ZONDER_FIX) {
    antwoord = (u) => u.pathname === "/bestand" ? new Response(JSON.stringify({ fout: "Bestand is te groot (hooguit 20 MB)" }), { status: 413 }) : new Response("{}", { status: 404 });
    const r2 = await Bst.bestandenToevoegen(T("t4"), [foto("IMG_0003.jpg"), { name: "virus.exe", size: 10, type: "" }]).catch(e => (fout("toevoegen (fout): " + e.message), {}));
    if (r2.mislukt?.length !== 2 || r2.gelukt?.length || !/te groot/.test(r2.mislukt?.[0]?.reden) || r2.mislukt?.[0]?.naam !== "IMG_0003.jpg" || !/kan niet/.test(r2.mislukt?.[1]?.reden || ""))
      fout("mislukte upload: geen duidelijke uitkomst " + JSON.stringify(r2));
    if ((T("t4")?.bestanden || []).length !== 2) fout("mislukte upload: toch iets bij de taak gezet");
    // node kent geen <img>/canvas: verkleinen laat het bestand dan ongemoeid (in de browser: tests/foto-verkleinen.mjs)
    const f = foto("IMG_0004.HEIC");
    if (await Bst.verkleinFoto(f) !== f) fout("verkleinFoto zonder browser: bestand niet ongemoeid gelaten");
  }
}

// ---------- 3. weggooien, verplaatsen, lijst weg ----------
{
  const weg = () => vragen.filter(([p]) => p === "/bestand/weg").map(([, o]) => JSON.parse(o.body));
  antwoord = (u) => { if (u.pathname === "/bestand/weg") volgorde.push("bestand weg"); return new Response(JSON.stringify({ ok: true })); };
  // verplaatsen: t2 naar L2 → bestand blijft
  T("t2").overzicht = "L2"; C.planSchrijven(); await wacht(800);
  if (!store.has("lijsten/L2/items/t2") || store.has("lijsten/L1/items/t2")) fout("verplaatsen: taak niet verhuisd (opzet)");
  if (weg().length) fout("verplaatsen: bestanden weggehaald: " + JSON.stringify(weg()));
  // weggooien: t1 → bestand B1 weg, met lijst + taak + inlog
  opslag.d.taken = opslag.d.taken.filter(x => x.id !== "t1"); C.planSchrijven(); await wacht(800);
  const w = weg();
  if (w.length !== 1 || w[0].id !== B1 || w[0].taak !== "t1" || w[0].lijst !== "L1" || w[0].idToken !== "nep-token") fout("weggooien: bestand niet (goed) weggehaald: " + JSON.stringify(w));
  // hele lijst weg: eerst het bestand, dan de lijst
  volgorde.length = 0;
  opslag.d.overzichten = opslag.d.overzichten.filter(o => o.id !== "L3"); opslag.d.taken = opslag.d.taken.filter(x => x.overzicht !== "L3");
  C.planSchrijven(); await wacht(800);
  const iB = volgorde.indexOf("bestand weg"), iL = volgorde.indexOf("weg lijsten/L3");
  if (!weg().some(x => x.id === B3)) fout("lijst weg: bestand niet weggehaald");
  else if (iL < 0 || iB > iL) fout("lijst weg: bestand pas ná de lijst weggehaald (dan mag het niet meer): " + volgorde);
}

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ bestanden-test geslaagd");
process.exit(fouten.length ? 1 : 0);
