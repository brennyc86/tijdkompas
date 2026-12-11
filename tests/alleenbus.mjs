// Tijdkompas — test v197: "alleen nog versleuteld" (opruimen na de live-gang) zonder tweede Worker- of regelsversie.
// Doorgeefluik (worker/agenda-doorgeef.js, nagebootste Firestore):
//   W1 ai/<sleutel> is een grafsteen (alleenBus) → GET /ai/<sleutel> geeft de brievenbus (ontsleuteld), POST gaat versleuteld de bus in
//   W2 /bus/<sleutel>/sein: seintje-adres uit de (versleutelde) seinBlob in de brievenbus; ook via de oude /ai-link
//   W3 /bus/<sleutel>/auto: automatische AI leest de brievenbus en zet zijn antwoord versleuteld in de bus
//   W4 /bus/<sleutel>/bestand: bestand bij een taak uit de brievenbus, melding versleuteld; /versie zegt wat het kan
//   W5 zonder grafsteen werkt /ai/<sleutel> precies zoals voor v192 (leesbaar document, leesbare meldingen)
// App (js/cloud.js aiBijwerken, nagebootste Firestore + regels):
//   A1 testomgeving → nooit een grafsteen (deelt de database met live); brievenbus mét seinBlob
//   A2 live, oud doorgeefluik (geen /versie) → geen grafsteen
//   A3 live, doorgeefluik 197, nieuwe regels → grafsteen; niets leesbaars meer; nieuwe taak → één seintje via de bus; geen lus
//   A4 grafsteen + testomgeving → de app zet hem nooit terug naar leesbaar
//   A5 live, oude regels (grafsteen geweigerd) → gewoon het leesbare document zoals voorheen, geen lus
//   A6 oude regels voor de brievenbus (seinBlob geweigerd) → brievenbus zonder seintje
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.message || e)));
const B = await import(ROOT + "/js/bus.js");

// =============================== doorgeefluik ===============================
let doFetch = null;
globalThis.fetch = (...a) => doFetch(...a);
const bronW = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { versleutel as wVersleutel };";
const W = await import("data:text/javascript;base64," + Buffer.from(bronW).toString("base64"));
const ENV = { TK_SLEUTEL: "een-lange-geheime-test-zin-voor-het-doorgeefluik-1234" };
const FSB = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
const SL = "Gr4f_" + "s".repeat(35), GEHEIM = "Offerte Jansen 12.345 euro", WEBHOOK = "https://ntfy.sh/geheim-onderwerp-xyz";
const id = await B.busId(SL);
const docs = new Map(), extern = [];
let aiAntwoord = null;
doFetch = async (url, o = {}) => {
  url = String(url);
  if (!url.startsWith(FSB)) {
    extern.push({ url, body: o.body || "" });
    if (url.startsWith("https://generativelanguage.googleapis.com")) return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(aiAntwoord) } }] }));
    return new Response("{}");
  }
  const pad = url.slice(FSB.length + 1).split("?")[0];
  if (o.method === "POST") { docs.set(pad + "/" + url.split("documentId=")[1], JSON.parse(o.body).fields); return new Response("{}"); }
  if (/\/(post|meldingen)$/.test(pad)) return new Response(JSON.stringify({ documents: [...docs].filter(([k]) => k.startsWith(pad + "/")).map(([k, fields]) => ({ name: k, fields })) }));
  return docs.has(pad) ? new Response(JSON.stringify({ fields: docs.get(pad) })) : new Response("{}", { status: 404 });
};
const vraag = (pad, init, env = ENV) => W.default.fetch(new Request("https://w.example" + pad, init), env, { waitUntil() {} });
const inhoud = { agent: "Gemini", taken: [{ id: "t1", titel: GEHEIM, status: "open" }], aandacht: [{ taak: "t1", titel: GEHEIM, reden: "nieuw" }] };
const seinBlob = await W.wVersleutel({ ai: SL, sein: WEBHOOK }, ENV, "sein");
docs.set(`aibus/${id}`, { eigenaar: { stringValue: "uid1" }, blob: { stringValue: await B.versleutel(SL, JSON.stringify(inhoud)) }, hash: { stringValue: "h" },
  bijgewerkt: { stringValue: "2026-12-11T10:00:00Z" }, seinBlob: { stringValue: seinBlob } });
docs.set(`ai/${SL}`, { eigenaar: { stringValue: "uid1" }, alleenBus: { booleanValue: true }, bijgewerkt: { stringValue: "x" } });
const busPost = () => [...docs].filter(([k]) => k.startsWith(`aibus/${id}/post/`));
const aiPost = () => [...docs].filter(([k]) => k.startsWith(`ai/${SL}/meldingen/`));

// W1
let r = await vraag(`/ai/${SL}`), j = await r.json();
if (r.status !== 200 || j.taken?.[0]?.titel !== GEHEIM || !j.versleuteld) fout("W1: GET /ai bij grafsteen geeft de brievenbus niet: " + r.status + " " + JSON.stringify(j).slice(0, 150));
r = await vraag(`/ai/${SL}`, { method: "POST", body: JSON.stringify({ taak: "t1", status: "bezig", tekst: "Begonnen", door: "Gemini" }) });
if (r.status !== 200 || busPost().length !== 1 || aiPost().length) fout(`W1: POST /ai bij grafsteen niet in de bus (${r.status}, bus ${busPost().length}, leesbaar ${aiPost().length})`);
j = await (await vraag(`/ai/${SL}`)).json();
if (j.wachtend?.[0]?.status !== "bezig") fout("W1: wachtende melding niet zichtbaar via /ai: " + JSON.stringify(j.wachtend));
if ([...docs].some(([k, v]) => JSON.stringify(v).includes("Jansen") || JSON.stringify(v).includes("Begonnen"))) fout("W1: leesbare inhoud in Firestore");
// W2
for (const pad of [`/bus/${SL}/sein`, `/ai/${SL}/sein`]) {
  extern.length = 0;
  r = await vraag(pad, { method: "POST" });
  if (r.status !== 200 || extern.length !== 1 || extern[0].url !== WEBHOOK || !extern[0].body.includes("Offerte")) fout(`W2: seintje via ${pad.split("/")[1]}: ${r.status} ${JSON.stringify(extern).slice(0, 200)}`);
}
// W3: automatische AI (seintje wijst naar /bus/<sleutel>/auto op dit doorgeefluik zelf)
docs.delete(...busPost().map(([k]) => k));
for (const [k] of busPost()) docs.delete(k);
aiAntwoord = { meldingen: [{ taak: "t1", status: "beoordelen", tekst: "Klaar met de offerte" }] };
extern.length = 0;
r = await vraag(`/bus/${SL}/auto?ai=gemini&sleutel=${"A".repeat(30)}`, { method: "POST" }); j = await r.json();
const autoPost = await Promise.all(busPost().map(async ([, v]) => JSON.parse(await B.ontsleutel(SL, v.blob.stringValue))));
if (r.status !== 200 || !autoPost.some(m => m.status === "beoordelen" && m.door === "Gemini") || aiPost().length) fout("W3: /bus/auto zette het antwoord niet versleuteld in de bus: " + r.status + " " + JSON.stringify(j).slice(0, 200));
if (!extern.some(x => x.url.startsWith("https://generativelanguage") && x.body.includes("Offerte"))) fout("W3: AI kreeg de taken uit de brievenbus niet");
for (const [k] of busPost()) docs.delete(k);
const blobAuto = await W.wVersleutel({ ai: SL, sein: `https://w.example/bus/${SL}/auto?ai=gemini&sleutel=${"A".repeat(30)}` }, ENV, "sein");
docs.get(`aibus/${id}`).seinBlob = { stringValue: blobAuto };
r = await vraag(`/ai/${SL}/sein`, { method: "POST" }); j = await r.json();
if (r.status !== 200 || !j.auto || !busPost().length) fout("W3: seintje naar de eigen /bus/auto werd niet hier afgehandeld: " + JSON.stringify(j).slice(0, 200));
for (const [k] of busPost()) docs.delete(k);
// W4: bestand
const kv = new Map();
const ENVB = { ...ENV, BESTANDEN: { list: async ({ prefix }) => ({ keys: [...kv.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })) }), put: async (k, v, o) => { kv.set(k, { v, o }); }, delete: async k => kv.delete(k), get: async () => null, getWithMetadata: async () => ({ value: null }) } };
r = await vraag(`/bus/${SL}/bestand?taak=t1&naam=offerte.pdf`, { method: "POST", body: new Uint8Array([37, 80, 68, 70, 45]) }, ENVB); j = await r.json();
const bp = await Promise.all(busPost().map(async ([, v]) => JSON.parse(await B.ontsleutel(SL, v.blob.stringValue))));
if (r.status !== 200 || kv.size !== 1 || !bp.some(m => m.bestand && JSON.parse(m.bestand).naam === "offerte.pdf")) fout("W4: bestand via de bus: " + r.status + " " + JSON.stringify(j).slice(0, 200));
r = await vraag(`/bus/${SL}/bestand?taak=onbekend&naam=x.pdf`, { method: "POST", body: new Uint8Array([1]) }, ENVB);
if (r.status !== 404) fout("W4: bestand bij een taak die niet in de bus staat: " + r.status);
r = await W.default.fetch(new Request("https://w.example/versie", { headers: { Origin: "https://tijdkompas.nl" } }), ENV, {}); j = await r.json();
if (j.versie < 198 || !j.kan?.includes("ai-naar-bus")) fout("W4: /versie: " + JSON.stringify(j));
// W5: zonder grafsteen zoals altijd
const SL2 = "Oud_" + "o".repeat(36);
docs.set(`ai/${SL2}`, { eigenaar: { stringValue: "uid1" }, json: { stringValue: JSON.stringify({ agent: "Claude", taken: [{ id: "t9", titel: "leesbaar" }] }) }, bijgewerkt: { stringValue: "x" } });
j = await (await vraag(`/ai/${SL2}`)).json();
if (j.taken?.[0]?.titel !== "leesbaar" || j.versleuteld) fout("W5: /ai zonder grafsteen veranderd");
r = await vraag(`/ai/${SL2}`, { method: "POST", body: JSON.stringify({ taak: "t9", tekst: "hoi" }) });
if (r.status !== 200 || ![...docs.keys()].some(k => k.startsWith(`ai/${SL2}/meldingen/`))) fout("W5: melding op /ai zonder grafsteen niet leesbaar opgeslagen (v192 leest alleen die)");
r = await vraag(`/ai/${"N".repeat(40)}`);
if (r.status !== 404) fout("W5: onbekende link gaf " + r.status);

// =============================== app ===============================
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const mem = {};
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};

const BLOB = "v1." + "QUJD".repeat(60);
let luikVersie = 0;
const vragen = [];
doFetch = async (url, o = {}) => {
  const p = new URL(String(url)).pathname; vragen.push(p);
  if (p === "/sein/versleutel") return new Response(JSON.stringify({ blob: BLOB }));
  if (p === "/versie") return luikVersie ? new Response(JSON.stringify({ versie: luikVersie, kan: ["ai-naar-bus"] })) : new Response("Niet toegestaan", { status: 403 });
  if (/\/sein$/.test(p)) return new Response(JSON.stringify({ ok: true }));
  return new Response("{}");
};
let regelsGraf = true, regelsBusSein = true;
const store = new Map(), schrijf = [];
const pad = (...p) => p.filter(x => typeof x === "string").join("/");
const snap = (r) => {
  if (r.col) { const d = [...store].filter(([k]) => k.startsWith(r.path + "/") && k.split("/").length === r.path.split("/").length + 1).map(([k, v]) => ({ id: k.split("/").pop(), data: () => structuredClone(v), ref: { path: k } })); return { docs: d, forEach: f => d.forEach(f) }; }
  return { id: r.path.split("/").pop(), data: () => structuredClone(store.get(r.path)), exists: () => store.has(r.path) };
};
const geweigerd = () => Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" });
const DEL = Symbol("del");
const F = {
  doc: (db, ...p) => ({ path: pad(...p) }), collection: (db, ...p) => ({ path: pad(...p), col: true }),
  where: (f, op, v) => ({ f, v }), query: (c, w) => ({ ...c, w }),
  arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => DEL,
  getDoc: async (r) => snap(r), getDocFromServer: async (r) => snap(r), getDocs: async (c) => snap({ ...c, col: true }),
  setDoc: async (r, o) => {
    if (r.path.startsWith("ai/")) {   // zoals firestore.rules (v197)
      schrijf.push([r.path, structuredClone(o)]);
      const graf = o.alleenBus === true, wasGraf = store.get(r.path)?.alleenBus === true;
      if (wasGraf || (graf && !regelsGraf) || "sein" in o) throw geweigerd();
      store.set(r.path, structuredClone(o)); return;
    }
    if (r.path.startsWith("aibus/")) { schrijf.push([r.path, structuredClone(o)]); if ("seinBlob" in o && !regelsBusSein) throw geweigerd(); store.set(r.path, structuredClone(o)); return; }
    store.set(r.path, { ...(store.get(r.path) || {}), ...o });
  },
  updateDoc: async () => {}, deleteDoc: async (r) => { store.delete(r.path); },
  onSnapshot: (r, cb) => { cb(snap(r)); return () => {}; },
  writeBatch: () => { const ops = []; return { set: (r, o, opt) => ops.push([opt ? "merge" : "set", r.path, o]), delete: r => ops.push(["del", r.path]), update: (r, o) => ops.push(["upd", r.path, o]),
    commit: async () => { for (const [s, p, o] of ops) { if (s === "del") { store.delete(p); continue; }
      const b = s === "set" ? {} : { ...(store.get(p) || {}) }; for (const [k, v] of Object.entries(o)) v === DEL ? delete b[k] : b[k] = v; store.set(p, b); } } }; },
};
const U = "uidA", S = "k".repeat(40), ADRES = "https://ntfy.sh/geheim-onderwerp-123";
store.set("gebruikers/" + U, { instellingen: {}, aiToegang: [{ id: S, aid: "a1", naam: "Claude", toegang: ["L1"], sein: ADRES }] });
store.set("lijsten/L1", { naam: "Werk", eigenaar: U, leden: [U], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Taak Jansen", type: "taak", status: "open", ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } });
const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
let testOmgeving = true; C.alleenBusHaak.isTest = () => testOmgeving;
let cb; const A = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: U, email: "a@example.com", displayName: "A", emailVerified: true, providerData: [] });
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
await wacht(300);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
let scheef = 0; const echtNu = Date.now; Date.now = () => echtNu() + scheef;
let nr = 1;
const nieuweTaak = () => { const t = "n" + nr++; opslag.d.taken.push({ id: t, titel: "Nieuw " + t, type: "taak", status: "open", overzicht: "L1", ai: { aan: true, agent: "a1", status: "open", deeltaken: [], log: [], chat: [] } }); };
const aiDoc = () => store.get("ai/" + S) || {}, busDoc = () => store.get("aibus/" + (busIdS)) || {};
const busIdS = await B.busId(S);
const seintjes = (soort) => vragen.filter(p => p === `/${soort}/${S}/sein`).length;
async function ronde() { nieuweTaak(); await C.aiBijwerken(); const n = schrijf.length; for (let i = 0; i < 3; i++) await C.aiBijwerken(); return schrijf.length - n; }

// A1 testomgeving: nooit een grafsteen, ook niet met een nieuw doorgeefluik
luikVersie = 198;
await C.aiBijwerken(); let extra = await ronde();
if (aiDoc().alleenBus || !aiDoc().json) fout("A1: testomgeving zette een grafsteen");
if (!busDoc().blob || busDoc().seinBlob !== BLOB) fout("A1: brievenbus zonder seinBlob: " + Object.keys(busDoc()));
if (extra) fout("A1: blijft schrijven zonder wijziging");
if (vragen.includes("/versie")) fout("A1: testomgeving vroeg toch /versie");
// A2 live, oud doorgeefluik
testOmgeving = false; luikVersie = 0;
extra = await ronde();
if (aiDoc().alleenBus || !aiDoc().json) fout("A2: grafsteen terwijl het doorgeefluik het niet kan");
// A5 live, nieuw doorgeefluik, oude regels (grafsteen geweigerd)
scheef += 31 * 60e3; luikVersie = 198; regelsGraf = false;
extra = await ronde();
if (aiDoc().alleenBus || !aiDoc().json?.includes("Nieuw n3")) fout("A5: oude regels: leesbaar document niet bijgewerkt");
if (extra) fout("A5: lus bij geweigerde grafsteen (" + extra + "×)");
// A3 live, nieuw doorgeefluik, nieuwe regels
scheef += 31 * 60e3; regelsGraf = true;
const s0 = seintjes("bus"), sa0 = seintjes("ai");
extra = await ronde();
if (aiDoc().alleenBus !== true || Object.keys(aiDoc()).sort().join() !== "alleenBus,bijgewerkt,eigenaar") fout("A3: geen kale grafsteen: " + JSON.stringify(aiDoc()).slice(0, 200));
if (JSON.stringify([...store].filter(([k]) => k.startsWith("ai/"))).includes("Jansen")) fout("A3: nog leesbare inhoud in ai/");
const inBus = JSON.parse(await B.ontsleutel(S, busDoc().blob));
if (!JSON.stringify(inBus).includes("Nieuw n4")) fout("A3: brievenbus niet bijgewerkt");
if (extra) fout("A3: blijft schrijven (" + extra + "×)");
const s1 = seintjes("bus");
await ronde();
if (seintjes("bus") - s1 !== 1 || seintjes("ai") !== sa0) fout(`A3: nieuwe taak na grafsteen gaf ${seintjes("bus") - s1} seintje(s) via de bus en ${seintjes("ai") - sa0} via ai (verwacht 1 en 0)`);
// A4 grafsteen + testomgeving: niet terugzetten
testOmgeving = true;
const n4 = schrijf.filter(([p]) => p.startsWith("ai/")).length;
await ronde();
if (schrijf.filter(([p]) => p.startsWith("ai/")).length !== n4 || aiDoc().alleenBus !== true) fout("A4: testomgeving probeerde de grafsteen te overschrijven");
// A6 oude regels voor de brievenbus: zonder seinBlob
regelsBusSein = false;
await ronde();
if ("seinBlob" in busDoc() || !JSON.parse(await B.ontsleutel(S, busDoc().blob)).taken) fout("A6: brievenbus niet bijgewerkt zonder seinBlob bij oude regels");
// intrekken haalt grafsteen en brievenbus weg
await C.aiWeg(S);
if (store.has("ai/" + S) || store.has("aibus/" + busIdS)) fout("intrekken liet grafsteen of brievenbus staan");

if (fouten.length) { console.log("✗ alleenbus-test MISLUKT:\n- " + [...new Set(fouten)].join("\n- ")); process.exit(1); }
console.log("✓ alleenbus-test geslaagd");
process.exit(0);
