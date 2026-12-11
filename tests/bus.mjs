// Tijdkompas — test v196 schil-fase 4: AI-link als versleutelde brievenbus (js/bus.js + worker /bus/<sleutel>). Draait in Actions.
//  - app (js/bus.js) en doorgeefluik versleutelen precies hetzelfde: wat de app schrijft kan het doorgeefluik lezen en andersom
//  - in de nagebootste Firestore staat nergens leesbare inhoud en nergens de sleutel zelf (document-id = hash)
//  - GET /bus/<sleutel>: taken ontsleuteld voor de agent, met wachtende post; POST: melding gecontroleerd en versleuteld opgeslagen
//  - verkeerde sleutel/onbekende link → 404; ongeldige melding → 400 en niets opgeslagen; /ai/<sleutel> werkt ongewijzigd
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;   // Node 18 (lokaal); Node 22+ heeft hem al
const B = await import(ROOT + "/js/bus.js");
const bron = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { busId as wBusId, busVersleutel, busOntsleutel };";
const W = await import("data:text/javascript;base64," + Buffer.from(bron).toString("base64"));

const SL = "Ab3_" + "x".repeat(36), ANDER = "Zz9-" + "y".repeat(36);
const GEHEIM = "Offerte voor klant Jansen 12.345 euro";

// ---------- 1. versleutelen ----------
const id = await B.busId(SL);
if (!/^[A-Za-z0-9_-]{43}$/.test(id) || id.includes(SL.slice(0, 10))) fout("busId heeft niet de vorm van een hash: " + id);
if (id === await B.busId(ANDER)) fout("twee sleutels geven hetzelfde id");
if (id !== await W.wBusId(SL)) fout("app en doorgeefluik rekenen een ander id uit");
const inhoud = JSON.stringify({ agent: "Claude", taken: [{ id: "t1", titel: GEHEIM }], intern: ["k1"] });
const blob = await B.versleutel(SL, inhoud);
if (!/^b1\.[A-Za-z0-9+/=]+$/.test(blob) || blob.includes("Jansen") || Buffer.from(blob.slice(3), "base64").toString("latin1").includes("Jansen")) fout("blob is niet versleuteld");
if (blob === await B.versleutel(SL, inhoud)) fout("zelfde tekst geeft zelfde blob (iv niet willekeurig)");
if (await W.busOntsleutel(SL, blob) !== inhoud) fout("doorgeefluik kan wat de app versleutelde niet lezen");
if (await B.ontsleutel(SL, await W.busVersleutel(SL, inhoud)) !== inhoud) fout("app kan wat het doorgeefluik versleutelde niet lezen");
try { await B.ontsleutel(ANDER, blob); fout("verkeerde sleutel kon ontsleutelen"); } catch {}
try { await B.ontsleutel(SL, "b1." + blob.slice(3, -6) + "AAAA=="); fout("beschadigde blob werd geaccepteerd"); } catch {}
const groot = JSON.stringify({ taken: Array.from({ length: 4000 }, (_, i) => ({ id: "t" + i, titel: "Taak nummer " + i, omschrijving: "Zelfde soort tekst ".repeat(20) })) });
const gb = await B.versleutel(SL, groot);
if (gb.length > groot.length / 3) fout(`niet ingepakt: ${groot.length} → ${gb.length}`);
if (await B.ontsleutel(SL, gb) !== groot) fout("groot stuk komt niet goed terug");

// ---------- 2. doorgeefluik met nagebootste Firestore ----------
const FSB = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
const docs = new Map();                        // pad → fields
const geschreven = [];
docs.set(`aibus/${id}`, { eigenaar: { stringValue: "uid1" }, blob: { stringValue: blob }, hash: { stringValue: "h" }, bijgewerkt: { stringValue: "2026-12-11T10:00:00Z" } });
docs.set(`ai/${SL}`, { json: { stringValue: JSON.stringify({ agent: "Claude", taken: [{ id: "t1", titel: "oud pad" }] }) }, bijgewerkt: { stringValue: "x" } });
globalThis.fetch = async (url, opties = {}) => {
  url = String(url);
  if (!url.startsWith(FSB)) return new Response("{}", { status: 500 });
  const pad = url.slice(FSB.length + 1).split("?")[0];
  if (opties.method === "POST") {
    geschreven.push(opties.body);
    const doc = pad + "/" + url.split("documentId=")[1];
    docs.set(doc, JSON.parse(opties.body).fields); return new Response("{}");
  }
  if (/\/(post|meldingen)$/.test(pad)) return new Response(JSON.stringify({ documents: [...docs].filter(([k]) => k.startsWith(pad + "/")).map(([k, fields]) => ({ name: k, fields })) }));
  return docs.has(pad) ? new Response(JSON.stringify({ fields: docs.get(pad) })) : new Response("{}", { status: 404 });
};
const vraag = (pad, init) => W.default.fetch(new Request("https://w.example" + pad, init), {}, {});

let r = await vraag(`/bus/${SL}`), j = await r.json();
if (r.status !== 200 || j.taken?.[0]?.titel !== GEHEIM || !j.versleuteld || j.wachtend?.length !== 0) fout("GET /bus: " + r.status + " " + JSON.stringify(j).slice(0, 200));
r = await vraag(`/bus/${ANDER}`);
if (r.status !== 404) fout("onbekende brievenbus gaf " + r.status);
r = await vraag(`/bus/${SL}`, { method: "POST", body: JSON.stringify({ taak: "t1", status: "beoordelen", tekst: "Klaar: " + GEHEIM, door: "Claude", deeltaken: [{ titel: "Stap 1", klaar: true }] }) });
j = await r.json();
if (r.status !== 200 || !j.ok || !j.versleuteld) fout("POST /bus: " + r.status + " " + JSON.stringify(j));
const post = [...docs].filter(([k]) => k.startsWith(`aibus/${id}/post/`));
if (post.length !== 1 || Object.keys(post[0][1]).sort().join() !== "blob,tijd") fout("post niet (alleen als blob + tijd) opgeslagen: " + JSON.stringify(post));
if (geschreven.some(b => b.includes("Jansen") || b.includes("beoordelen") || b.includes(SL))) fout("leesbare inhoud of de sleutel in Firestore geschreven");
const m = JSON.parse(await B.ontsleutel(SL, post[0]?.[1].blob.stringValue));
if (m.taak !== "t1" || m.status !== "beoordelen" || !m.tekst.includes("Jansen") || JSON.parse(m.deeltaken)[0]?.klaar !== true || m.door !== "Claude") fout("post ontsleuteld klopt niet (zoals de app hem leest): " + JSON.stringify(m));
r = await vraag(`/bus/${SL}`); j = await r.json();
if (j.wachtend?.length !== 1 || j.wachtend[0].status !== "beoordelen" || !j.wachtend[0].tekst.includes("Jansen")) fout("wachtende post niet ontsleuteld bij GET: " + JSON.stringify(j.wachtend));
// ongeldige melding: 400 en niets opgeslagen
const n = docs.size;
r = await vraag(`/bus/${SL}`, { method: "POST", body: JSON.stringify({ taak: "t1", status: "klaar" }) });
if (r.status !== 400 || docs.size !== n) fout("ongeldige melding niet geweigerd of toch opgeslagen");
r = await vraag(`/bus/${SL}`, { method: "POST", body: "geen json" });
if (r.status !== 400) fout("kapotte body niet geweigerd");
// oude AI-link werkt ongewijzigd
r = await vraag(`/ai/${SL}`); j = await r.json();
if (r.status !== 200 || j.taken?.[0]?.titel !== "oud pad" || j.versleuteld) fout("/ai/<sleutel> werkt niet meer zoals voorheen: " + JSON.stringify(j).slice(0, 200));

if (fouten.length) { console.log("✗ bus-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ bus-test geslaagd");
