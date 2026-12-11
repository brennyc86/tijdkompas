// Tijdkompas — test v202 doorgeefluik: geheimen van gebruikers hoeven niet meer in Firestore (ook niet versleuteld).
//  S1 POST …/sein met {"seinBlob"} in de body: seintje gaat af zonder seinBlob in het document (ai/ én bus)
//  S2 een leesbaar adres in de body wordt genegeerd (anders kan iedereen met de AI-link het doorgeefluik overal heen sturen);
//     blob van een andere AI-link → 403; zonder body werkt het oude veld nog (v199 live)
//  S3 /auto via een seintje-blob uit de body: de API-sleutel komt uit de blob, staat nergens in Firestore
//  F2 app en doorgeefluik rekenen dezelfde feed-id uit
//  F1 abonneerlink: document-id = hash van de sleutel (feedId); oude links (id = sleutel) werken nog; onbekend → 404
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
const B = await import(ROOT + "/js/bus.js");
const bron = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { versleutel as wVersleutel, feedId };";
const W = await import("data:text/javascript;base64," + Buffer.from(bron).toString("base64"));
const ENV = { TK_SLEUTEL: "een-lange-geheime-test-zin-voor-het-doorgeefluik-1234" };
const FSB = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
const docs = new Map(), extern = [];
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (!url.startsWith(FSB)) { extern.push({ url, body: o.body || "" });
    if (url.startsWith("https://api.x.ai")) return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ meldingen: [{ taak: "t1", status: "bezig", tekst: "ok" }] }) } }] }));
    return new Response("{}"); }
  const pad = url.slice(FSB.length + 1).split("?")[0];
  if (o.method === "POST") { docs.set(pad + "/" + url.split("documentId=")[1], JSON.parse(o.body).fields); return new Response("{}"); }
  if (/\/(post|meldingen)$/.test(pad)) return new Response(JSON.stringify({ documents: [...docs].filter(([k]) => k.startsWith(pad + "/")).map(([k, fields]) => ({ name: k, fields })) }));
  return docs.has(pad) ? new Response(JSON.stringify({ fields: docs.get(pad) })) : new Response("{}", { status: 404 });
};
const vraag = (pad, init) => W.default.fetch(new Request("https://w.example" + pad, init), ENV, { waitUntil() {} });
const SL = "Gh7_" + "a".repeat(36), ANDER = "Ot8_" + "b".repeat(36), WEBHOOK = "https://ntfy.sh/geheim-onderwerp-77";
const inhoud = { agent: "Grok", taken: [{ id: "t1", titel: "Iets" }], aandacht: [{ taak: "t1", titel: "Iets", reden: "nieuw" }] };
docs.set(`ai/${SL}`, { eigenaar: { stringValue: "u1" }, json: { stringValue: JSON.stringify(inhoud) }, bijgewerkt: { stringValue: "x" } });   // zonder seinBlob
const id = await B.busId(SL);
docs.set(`aibus/${id}`, { eigenaar: { stringValue: "u1" }, blob: { stringValue: await B.versleutel(SL, JSON.stringify(inhoud)) }, hash: { stringValue: "h" }, bijgewerkt: { stringValue: "x" } });
const blob = await W.wVersleutel({ ai: SL, sein: WEBHOOK }, ENV, "sein");
const post = (pad, body) => vraag(pad, { method: "POST", ...(body ? { body: JSON.stringify(body) } : {}) });

// S1
for (const p of [`/ai/${SL}/sein`, `/bus/${SL}/sein`]) {
  extern.length = 0;
  const r = await post(p, { seinBlob: blob });
  if (r.status !== 200 || extern.length !== 1 || extern[0].url !== WEBHOOK) fout(`S1: seintje met blob in de body via ${p.split("/")[1]}: ${r.status} ${JSON.stringify(extern).slice(0, 150)}`);
}
// S2
extern.length = 0;
let r = await post(`/ai/${SL}/sein`, { sein: "https://evil.example/x" });
if (r.status === 200 || extern.length) fout("S2: leesbaar adres uit de body gebruikt");
r = await post(`/ai/${SL}/sein`, { seinBlob: await W.wVersleutel({ ai: ANDER, sein: WEBHOOK }, ENV, "sein") });
if (r.status !== 403 || extern.length) fout("S2: blob van een andere AI-link niet geweigerd: " + r.status);
docs.get(`ai/${SL}`).seinBlob = { stringValue: blob };
r = await post(`/ai/${SL}/sein`);
if (r.status !== 200 || extern.length !== 1) fout("S2: oud veld seinBlob in het document werkt niet meer (v199)");
delete docs.get(`ai/${SL}`).seinBlob;
// S3 automatische AI: adres met eigen API-sleutel alleen in de blob
extern.length = 0;
const KEY = "xai-" + "K".repeat(30);
const autoBlob = await W.wVersleutel({ ai: SL, sein: `https://w.example/ai/${SL}/auto?ai=grok&sleutel=${KEY}` }, ENV, "sein");
r = await post(`/ai/${SL}/sein`, { seinBlob: autoBlob }); const j = await r.json();
if (r.status !== 200 || !j.auto || !extern.some(x => x.url.startsWith("https://api.x.ai"))) fout("S3: /auto via blob in de body: " + r.status + " " + JSON.stringify(j).slice(0, 200));
if (JSON.stringify([...docs]).includes(KEY)) fout("S3: API-sleutel in Firestore beland");
// F1
const FS1 = "Fd1_" + "f".repeat(36), FS2 = "Fd2_" + "e".repeat(36);
const ics = "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n";
const fid = await W.feedId(FS1);
if (!/^[A-Za-z0-9_-]{43}$/.test(fid) || fid.includes(FS1)) fout("F1: feedId geen hash van 43 tekens: " + fid);
docs.set(`feeds/${fid}`, { ics: { stringValue: ics } });
docs.set(`feeds/${FS2}`, { ics: { stringValue: ics } });
r = await vraag(`/feed/${FS1}.ics`);
if (r.status !== 200 || !(await r.text()).startsWith("BEGIN:VCALENDAR")) fout("F1: feed op hash niet gevonden: " + r.status);
r = await vraag(`/feed/${FS2}.ics`);
if (r.status !== 200) fout("F1: oude feed (id = sleutel) werkt niet meer: " + r.status);
r = await vraag(`/feed/${"Z".repeat(40)}.ics`);
if (r.status !== 404) fout("F1: onbekende feed gaf " + r.status);
r = await vraag(`/feed/${fid}.ics`);   // de hash zelf is geen geldige link (dan zou de document-id weer de sleutel zijn)
if (r.status === 200) fout("F1: de hash zelf werkt als abonneerlink");

// F2 de app rekent dezelfde document-id uit als het doorgeefluik
{
  const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
  const mem = {};
  zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
  zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
  zet("navigator", { onLine: true }); zet("window", globalThis); zet("location", new URL("https://tijdkompas.nl/"));
  zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
  zet("addEventListener", () => {}); zet("confirm", () => false); zet("indexedDB", undefined);
  const C = await import(ROOT + "/js/cloud.js");
  for (const k of [FS1, FS2, "x".repeat(32)]) if (await C.feedId(k) !== await W.feedId(k)) fout("F2: app en doorgeefluik rekenen een andere feed-id uit");
}

if (fouten.length) { console.log("✗ worker-geheimen-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ worker-geheimen-test geslaagd");
process.exit(0);
