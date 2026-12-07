// Tijdkompas — test: de overgang naar het versleutelde seintje (T1) werkt in elke volgorde van uitrollen (v160).
// De app staat al live terwijl het doorgeefluik en/of firestore.rules nog oud zijn. Nagebootst (Firestore, regels, doorgeefluik):
//   1. oud doorgeefluik + oude regels   → 'sein' zoals vóór v153 (status quo), seintje gaat af, geen foutmelding
//   2. nieuw doorgeefluik + oude regels → blob geweigerd → toch 'sein' (status quo), seintje gaat af; niet in een lus
//   3. nieuw doorgeefluik + nieuwe regels → alleen 'seinBlob', geen 'sein'
//   4. oud doorgeefluik + nieuwe regels (verkeerde volgorde) → 'sein' geweigerd → zonder seintje, met uitleg; geen lus
//   5. doorgeefluik zonder TK_SLEUTEL (503) → als oud; seintje instellen kan tijdens de overgang gewoon
//   6. Firebase weigert het hele AI-document → foutmelding bij de agent, geen lus, geen crash
// Draai met:  cd tests && node overgang.mjs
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
const BLOB = "v1." + "QUJD".repeat(60);
let luik = "oud";                       // "oud" (405) | "nieuw" (blob) | "zonderSleutel" (503)
const vragen = [];                      // [pad]
zet("fetch", async (url, o = {}) => {
  const p = new URL(String(url)).pathname; vragen.push(p);
  if (p === "/sein/versleutel") {
    if (luik === "oud") return new Response("Niet toegestaan", { status: 405 });
    if (luik === "zonderSleutel") return new Response(JSON.stringify({ fout: "Het doorgeefluik is nog niet ingesteld om seintjes veilig te bewaren (TK_SLEUTEL ontbreekt)." }), { status: 503 });
    return new Response(JSON.stringify({ blob: BLOB }), { status: 200 });
  }
  if (/\/sein$/.test(p)) return new Response(JSON.stringify({ ok: true }), { status: 200 });
  return new Response("{}", { status: 200 });
});

// ---------- nagebootst Firestore met regels voor ai/{sleutel} ----------
let regels = "oud";                     // "oud": 'sein' mag, 'seinBlob' niet | "nieuw": andersom | "dicht": niets
const store = new Map(), subs = [], aiSchrijf = [];
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const snap = (r) => {
  if (r.col) { const docs = [...store].filter(([k, v]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1 && (!r.w || (v[r.w.f] || []).includes(r.w.v)))
      .map(([k, v]) => ({ id: k.split("/").pop(), data: () => structuredClone(v) })); return { docs, forEach: f => docs.forEach(f) }; }
  return { id: r.path.split("/").pop(), data: () => structuredClone(store.get(r.path)), exists: () => store.has(r.path) };
};
const geweigerd = () => Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" });
const aiMag = (d) => regels === "oud" ? !("seinBlob" in d) : regels === "nieuw" ? !("sein" in d) : false;
const DEL = Symbol("del");
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o) => {
    if (r.path.startsWith("ai/")) { aiSchrijf.push(structuredClone(o)); if (!aiMag(o)) throw geweigerd(); store.set(r.path, structuredClone(o)); return; }
    store.set(r.path, { ...(store.get(r.path) || {}), ...o });
  },
  updateDoc: async () => {}, deleteDoc: async (r) => { store.delete(r.path); },
  onSnapshot: (r, cb) => { subs.push([r, cb]); cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
      const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); } } }; },
};

const U = "uidA", SLEUTEL = "k".repeat(40), ADRES = "https://ntfy.sh/geheim-onderwerp-123";
store.set("gebruikers/" + U, { instellingen: {}, aiToegang: [{ id: SLEUTEL, aid: "a1", naam: "Claude", toegang: ["L1"], sein: ADRES }] });   // agent van vóór v153
store.set("lijsten/L1", { naam: "Werk", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Taak 1", type: "taak", status: "open", ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } });

const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "a@example.com", displayName: "A", emailVerified: true, providerData: [] });
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
await wacht(300);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
const ag = () => opslag.d.aiToegang.find(x => x.id === SLEUTEL);
if (!ag()?.sein) fout("opzet: agent zonder seintje");

// klok vooruit zetten (de app vraagt het doorgeefluik na een mislukte poging pas na 5 minuten opnieuw)
let scheef = 0; const echtNu = Date.now; Date.now = () => echtNu() + scheef;
const later = () => { scheef += 6 * 60e3; };
let nr = 1;
const nieuweTaak = () => { const id = "n" + nr++; opslag.d.taken.push({ id, titel: "Nieuw " + id, type: "taak", status: "open", overzicht: "L1", ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } }); };
const doc = () => store.get("ai/" + SLEUTEL) || {};
const seintjes = () => vragen.filter(p => p === `/ai/${SLEUTEL}/sein`).length;
const versleutelVragen = () => vragen.filter(p => p === "/sein/versleutel").length;
async function ronde(wat) {
  const s0 = seintjes(), w0 = aiSchrijf.length;
  nieuweTaak();
  await C.aiBijwerken();
  const stand = C.aiStand.get(SLEUTEL) || {};
  // nog drie keer zonder wijziging: niets meer schrijven (geen lus)
  const w1 = aiSchrijf.length;
  for (let i = 0; i < 3; i++) await C.aiBijwerken();
  if (aiSchrijf.length !== w1) fout(`${wat}: blijft schrijven zonder wijziging (${aiSchrijf.length - w1}×)`);
  return { stand, seintje: seintjes() - s0, pogingen: aiSchrijf.length - w0 };
}

// ---------- 0. eerste keer: document bestaat nog niet (geen seintje: er was niets 'oud') ----------
await C.aiBijwerken();
if (!("sein" in doc()) || doc().sein !== ADRES || "seinBlob" in doc()) fout(`0: eerste document zonder (leesbaar) seintje: ${Object.keys(doc())}`);

// ---------- 1. oud doorgeefluik + oude regels ----------
{
  const v0 = versleutelVragen();
  const r = await ronde("1");
  if (doc().sein !== ADRES || "seinBlob" in doc()) fout(`1: verwacht 'sein' zoals vóór v153, kreeg ${Object.keys(doc())}`);
  if (r.seintje !== 1) fout(`1: seintje ${r.seintje}× in plaats van 1×`);
  if (r.stand.seinFout || r.stand.fout) fout(`1: foutmelding bij de agent: ${r.stand.seinFout || r.stand.fout}`);
  if (versleutelVragen() - v0 > 0) fout("1: doorgeefluik binnen 5 minuten opnieuw gevraagd");
  // seintje opnieuw instellen tijdens de overgang: lukt (bewaard zoals vóór v153), geen fout
  const nieuwAdres = ADRES + "-2";
  const uit = await C.seinVastleggen(ag(), nieuwAdres).catch(e => (fout("1: seintje instellen gaf fout: " + e.message), null));
  if (uit !== "overgang" || ag().sein !== nieuwAdres || "seinBlob" in ag()) fout(`1: seintje niet als overgang bewaard (${uit}, ${JSON.stringify(ag()).slice(0, 120)})`);
  if (!C.seinBlobNodig(ag())) fout("1: na de overgang wordt het seintje later niet versleuteld");
  await ronde("1b");
  if (doc().sein !== nieuwAdres) fout("1b: nieuw adres niet op de link");
  // fouten die niets met de overgang te maken hebben blijven fouten (niets opslaan)
  const voor = ag().sein;
  try { await C.seinVastleggen(ag(), "http://onveilig.example"); fout("1: onveilig adres opgeslagen"); } catch {}
  if (ag().sein !== voor) fout("1: onveilig adres toch bewaard");
}

// ---------- 2. nieuw doorgeefluik, regels nog oud ----------
{
  luik = "nieuw"; later();
  const r = await ronde("2");
  if (!("sein" in doc()) || "seinBlob" in doc()) fout(`2: verwacht 'sein' (blob geweigerd door oude regels), kreeg ${Object.keys(doc())}`);
  if (r.pogingen !== 2) fout(`2: ${r.pogingen} schrijfpogingen in plaats van 2 (blob, dan leesbaar)`);
  if (r.seintje !== 1) fout(`2: seintje ${r.seintje}× in plaats van 1×`);
  if (r.stand.fout) fout("2: foutmelding: " + r.stand.fout);
  if (ag().seinBlob !== BLOB) fout("2: blob niet bewaard in het eigen document (migratie)");
}

// ---------- 3. nieuw doorgeefluik + nieuwe regels ----------
{
  regels = "nieuw";
  const r = await ronde("3");
  if ("sein" in doc() || doc().seinBlob !== BLOB) fout(`3: verwacht alleen seinBlob, kreeg ${Object.keys(doc())}`);
  if (JSON.stringify(doc()).includes("ntfy.sh")) fout("3: adres leesbaar op de AI-link");
  if (r.pogingen !== 1 || r.seintje !== 1 || r.stand.seinFout || r.stand.fout) fout(`3: ${JSON.stringify(r)}`);
}

// ---------- 4. oud doorgeefluik + nieuwe regels (verkeerde volgorde van uitrollen) ----------
{
  luik = "oud"; later();
  await C.seinVastleggen(ag(), ADRES + "-4").catch(e => fout("4: seintje instellen: " + e.message));   // oud doorgeefluik: overgang
  const r = await ronde("4");
  if ("sein" in doc() || "seinBlob" in doc()) fout(`4: verwacht geen seintje-veld, kreeg ${Object.keys(doc())}`);
  if (r.pogingen !== 2) fout(`4: ${r.pogingen} schrijfpogingen in plaats van 2`);
  if (r.seintje !== 0) fout("4: seintje verstuurd terwijl het niet op de link staat");
  if (!/doorgeefluik/.test(r.stand.seinFout || "")) fout(`4: geen uitleg bij de agent (${r.stand.seinFout})`);
  if (r.stand.fout) fout("4: foutmelding: " + r.stand.fout);
  if (doc().json && !JSON.parse(doc().json).taken.some(x => x.titel.startsWith("Nieuw"))) fout("4: taken niet bijgewerkt op de link");
  // doorgeefluik alsnog bijgewerkt → vanzelf versleuteld
  luik = "nieuw"; later();
  await ronde("4b");
  if (doc().seinBlob !== BLOB || "sein" in doc()) fout(`4b: na bijwerken doorgeefluik niet versleuteld: ${Object.keys(doc())}`);
}

// ---------- 5. doorgeefluik zonder TK_SLEUTEL (503) ----------
{
  luik = "zonderSleutel"; regels = "oud"; later();
  const uit = await C.seinVastleggen(ag(), ADRES + "-5").catch(e => (fout("5: " + e.message), null));
  if (uit !== "overgang") fout("5: 503 niet als overgang behandeld");
  await ronde("5");
  if (doc().sein !== ADRES + "-5") fout(`5: verwacht 'sein', kreeg ${Object.keys(doc())}`);
}

// ---------- 6. Firebase weigert het hele document ----------
{
  regels = "dicht";
  const w0 = aiSchrijf.length;
  nieuweTaak();
  await C.aiBijwerken().catch(e => fout("6: aiBijwerken gooide: " + e.message));
  const stand = C.aiStand.get(SLEUTEL) || {};
  if (!stand.fout) fout("6: geen foutmelding bij de agent");
  if (aiSchrijf.length - w0 > 2) fout(`6: ${aiSchrijf.length - w0} pogingen in één ronde`);
}

// ---------- 7. veiligheid: blob en leesbaar adres nooit samen; zonder overgang nooit leesbaar ----------
{
  const t = { ...ag(), sein: ADRES };
  const a = C.aiDocVoor(t, BLOB, U, ADRES).doc, b = C.aiDocVoor(t, "", U).doc, c = C.aiDocVoor(t, "", U, "javascript:alert(1)").doc;
  if ("sein" in a) fout("7: 'sein' naast een geldige blob");
  if ("sein" in b) fout("7: 'sein' zonder overgang");
  if ("sein" in c) fout("7: ongeldig adres als 'sein'");
  if (C.aiDocVoor(t, "", U, ADRES).doc.hash === b.hash) fout("7: leesbaar adres telt niet mee in de hash");
}

Date.now = echtNu;
console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ overgang-test geslaagd");
process.exit(fouten.length ? 1 : 0);
