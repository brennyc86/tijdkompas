// Tijdkompas — test van het doorgeefluik (worker/agenda-doorgeef.js) zonder uitrollen: het seintje van een agent staat bij de
// AI-link alleen versleuteld (T1, v153). Controleert:
//  - POST /sein/versleutel: alleen met een geldig Firebase-ID-token (anders 401), alleen vanuit Tijdkompas, strikte invoer,
//    zonder TK_SLEUTEL een duidelijke 503;
//  - versleutelen en ontsleutelen lukt, en een blob van AI-link A wordt op AI-link B geweigerd;
//  - de blob is niet te openen met de sleutel van de Google-koppeling (eigen afgeleide sleutel);
//  - het seintje (webhook en de automatische AI) werkt met de blob, en het oude leesbare 'sein' nog in de overgang;
//  - in antwoorden, foutmeldingen en meldingen staat nooit een API-sleutel of het geheime webhook-adres.
// Draai met:  cd tests && node worker-sein.mjs
//
// Firestore, Google (sleutels voor het ID-token), de AI en de webhook worden nagebootst; er gaat niets het internet op.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { webcrypto } from "crypto";

if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [];
const fout = (x) => { fouten.push(x); };
const bron = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8")
  + "\nexport { seinAdres, zonderGeheim, ontsleutel, versleutel, geefAi };";
const W = await import("data:text/javascript;base64," + Buffer.from(bron).toString("base64"));
const worker = W.default;

// ---------- nagebootst Firebase-ID-token (RS256) ----------
const b64u = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const paar = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const vreemd = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", paar.publicKey)), kid: "k1" };
async function token(uid = "uidA", sleutel = paar.privateKey, extra = {}) {
  const nu = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: "RS256", kid: "k1", typ: "JWT" }));
  const p = b64u(JSON.stringify({ aud: "brennycc86-apps", iss: "https://securetoken.google.com/brennycc86-apps", sub: uid, iat: nu - 10, exp: nu + 3600, ...extra }));
  const s = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", sleutel, new TextEncoder().encode(h + "." + p));
  return `${h}.${p}.${b64u(new Uint8Array(s))}`;
}

// ---------- nagebootst internet ----------
const A = "a".repeat(40), B = "b".repeat(40), HOST = "https://tijdkompas-agenda.test";
const API = "AIzaSyGEHEIMgeheimGEHEIMgeheim12345", ONDERWERP = "tk-geheim-onderwerp-9f8e7d";
const ENV = { TK_SLEUTEL: "een-lange-geheime-test-zin-voor-het-doorgeefluik-1234" };
let aiDocs = {};                 // sleutel → Firestore-velden
let meldingen = new Map();       // id → velden
const aanroepen = [];            // [url, opties]
let aiAntwoord = () => new Response("{}", { status: 500 });
let webhook = () => new Response("ok");
const fsBasis = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
globalThis.fetch = async (url, opties = {}) => {
  url = String(url); aanroepen.push([url, opties]);
  if (url.startsWith("https://www.googleapis.com/service_accounts/v1/jwk/")) return new Response(JSON.stringify({ keys: [jwk] }));
  if (url.startsWith(fsBasis)) {
    const pad = url.slice(fsBasis.length);
    const m = pad.match(/^\/ai\/([A-Za-z0-9_-]+)(\/meldingen)?/);
    if (m && m[2] && opties.method === "POST") { meldingen.set(pad.split("documentId=")[1], JSON.parse(opties.body).fields); return new Response("{}"); }
    if (m && m[2]) return new Response(JSON.stringify({ documents: [...meldingen].map(([id, fields]) => ({ name: id, fields })) }));
    if (m && aiDocs[m[1]]) return new Response(JSON.stringify({ fields: aiDocs[m[1]] }));
    return new Response("{}", { status: 404 });
  }
  if (url.startsWith("https://ntfy.sh/")) return webhook(url, opties);
  return aiAntwoord(url, opties);
};
const versleutelVraag = (body, { origin = "https://brennyc86.github.io", methode = "POST", env = ENV } = {}) =>
  worker.fetch(new Request(HOST + "/sein/versleutel", { method: methode, headers: { Origin: origin, "Content-Type": "application/json" }, ...(methode === "POST" ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}) }), env, {});
const sv = (s) => ({ stringValue: s });
const geheimIn = (x) => { const t = typeof x === "string" ? x : JSON.stringify(x); return t.includes(API) || t.includes(ONDERWERP) || /AIza[A-Za-z0-9_-]{10,}/.test(t); };

// ---------- 1. POST /sein/versleutel ----------
const SEIN_AUTO = `${HOST}/ai/${A}/auto?ai=gemini&sleutel=${API}`;
let r = await versleutelVraag({ idToken: await token(), ai: A, sein: SEIN_AUTO });
let j = await r.json().catch(() => ({}));
if (r.status !== 200 || !/^v1\.[A-Za-z0-9+/=]{40,4000}$/.test(j.blob || "")) fout(`versleutelen lukt niet: ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
const blobA = j.blob || "";
if (geheimIn(j) || blobA.includes("sleutel")) fout("antwoord van /sein/versleutel bevat de sleutel leesbaar");
if (r.headers.get("Access-Control-Allow-Origin") !== "https://brennyc86.github.io") fout("CORS-kop voor Tijdkompas ontbreekt");
// v178: ook het eigen domein (tijdkompas.nl, met en zonder www) mag; een andere site niet
for (const o of ["https://tijdkompas.nl", "https://www.tijdkompas.nl", "https://test.tijdkompas.nl", "https://testbv.tijdkompas.nl"]) {   // v192: testomgevingen
  const r2 = await versleutelVraag({ idToken: await token(), ai: A, sein: SEIN_AUTO }, { origin: o });
  if (r2.status !== 200 || r2.headers.get("Access-Control-Allow-Origin") !== o) fout(`v178: ${o} niet toegestaan (${r2.status}, ${r2.headers.get("Access-Control-Allow-Origin")})`);
}
for (const o of ["https://tijdkompas.nl.boos.example", "http://tijdkompas.nl", "https://neptijdkompas.nl", "https://boos.tijdkompas.nl", "http://test.tijdkompas.nl"]) {
  const r2 = await versleutelVraag({ idToken: await token(), ai: A, sein: SEIN_AUTO }, { origin: o });
  if (r2.status !== 403) fout(`v178: vreemde herkomst ${o} niet geweigerd (${r2.status})`);
}

// zonder of met een ongeldig ID-token: 401
for (const [wat, t] of [["geen token", undefined], ["onzin", "abc.def.ghi"], ["andere sleutel", await token("uidA", vreemd.privateKey)],
                        ["verlopen", await token("uidA", paar.privateKey, { exp: Math.floor(Date.now() / 1000) - 60 })],
                        ["ander project", await token("uidA", paar.privateKey, { aud: "ander-project" })]]) {
  r = await versleutelVraag({ idToken: t, ai: A, sein: SEIN_AUTO }); j = await r.json().catch(() => ({}));
  if (r.status !== 401) fout(`/sein/versleutel met ${wat}: ${r.status} (verwacht 401)`);
  if (j.blob) fout(`/sein/versleutel met ${wat}: toch een blob`);
}
// strikte invoer: 400
for (const [wat, body] of [["korte AI-link", { ai: "kort", sein: SEIN_AUTO }], ["AI-link met rare tekens", { ai: A.slice(0, 39) + "/", sein: SEIN_AUTO }],
                           ["http", { ai: A, sein: "http://ntfy.sh/x" }], ["javascript", { ai: A, sein: "javascript:alert(1)" }],
                           ["spatie", { ai: A, sein: "https://ntfy.sh/a b" }], ["te lang", { ai: A, sein: "https://ntfy.sh/" + "x".repeat(600) }]]) {
  r = await versleutelVraag({ idToken: await token(), ...body });
  if (r.status !== 400) fout(`/sein/versleutel met ${wat}: ${r.status} (verwacht 400)`);
}
r = await versleutelVraag("geen json");
if (r.status !== 400) fout(`/sein/versleutel zonder JSON: ${r.status}`);
// zonder TK_SLEUTEL: duidelijke 503, geen blob
r = await versleutelVraag({ idToken: await token(), ai: A, sein: SEIN_AUTO }, { env: {} }); j = await r.json().catch(() => ({}));
if (r.status !== 503 || !/TK_SLEUTEL/.test(j.fout || "")) fout(`zonder TK_SLEUTEL: ${r.status} ${j.fout}`);
// alleen vanuit Tijdkompas en alleen POST
r = await versleutelVraag({ idToken: await token(), ai: A, sein: SEIN_AUTO }, { origin: "https://kwaad.example" });
if (r.status !== 403) fout(`/sein/versleutel vanaf een andere site: ${r.status} (verwacht 403)`);
r = await versleutelVraag(null, { methode: "GET" });
if (r.status !== 405) fout(`/sein/versleutel met GET: ${r.status} (verwacht 405)`);

// ---------- 2. ontsleutelen: alleen voor dezelfde AI-link, niet met de Google-sleutel ----------
let a = await W.seinAdres(A, { seinBlob: sv(blobA) }, ENV);
if (a.url !== SEIN_AUTO) fout(`ontsleutelen op link A gaf ${JSON.stringify(a).slice(0, 120)}`);
a = await W.seinAdres(B, { seinBlob: sv(blobA) }, ENV);
if (a.status !== 403 || a.url) fout(`blob van A op link B: ${JSON.stringify(a)}`);
a = await W.seinAdres(A, { seinBlob: sv(blobA) }, { TK_SLEUTEL: "een-andere-geheime-zin-xxxxxxxxxxxxxxxxxxxx" });
if (a.url) fout("blob te openen met een andere TK_SLEUTEL");
a = await W.seinAdres(A, { seinBlob: sv(blobA) }, {});
if (a.status !== 503 || a.url) fout("zonder TK_SLEUTEL toch een adres");
let googleOpen = true;
try { await W.ontsleutel(blobA, ENV, "google"); } catch { googleOpen = false; }
if (googleOpen) fout("seintje-blob is te openen met de sleutel van de Google-koppeling");
const gBlob = await W.versleutel({ rt: "x", uid: "uidA" }, ENV);   // blob van de Google-koppeling (standaard doel)
a = await W.seinAdres(A, { seinBlob: sv(gBlob) }, ENV);
if (a.url) fout("een Google-koppelingsblob werd als seintje geopend");
a = await W.seinAdres(A, { seinBlob: sv(blobA.slice(0, -6) + "AAAAAA") }, ENV);
if (a.url || a.status !== 400) fout(`gewijzigde blob: ${JSON.stringify(a)}`);
// OVERGANG: oud leesbaar 'sein' werkt nog zolang er geen blob is
a = await W.seinAdres(A, { sein: sv("https://ntfy.sh/oud") }, ENV);
if (a.url !== "https://ntfy.sh/oud") fout("overgang: oud 'sein'-veld wordt niet meer gelezen");
a = await W.seinAdres(A, { sein: sv("https://ntfy.sh/oud"), seinBlob: sv(blobA) }, ENV);
if (a.url !== SEIN_AUTO) fout("blob heeft geen voorrang op een oud 'sein'-veld");

// ---------- 3. POST /ai/<sleutel>/sein met de blob ----------
const inhoud = (agent) => sv(JSON.stringify({ agent, aandacht: [{ taak: "t1", titel: "Iets", reden: "nieuw" }], taken: [{ id: "t1", titel: "Iets", status: "open" }] }));
const sein = (sleutel) => worker.fetch(new Request(`${HOST}/ai/${sleutel}/sein`, { method: "POST" }), ENV, {});
// blob van A, maar op link B gezet (gekopieerd door iemand die beide links kent): geweigerd
aiDocs[B] = { json: inhoud("Gemini"), seinBlob: sv(blobA) }; aanroepen.length = 0;
r = await sein(B); j = await r.json();
if (r.status !== 403 || !/andere AI-link/.test(j.fout || "")) fout(`blob van A op link B via /sein: ${r.status} ${JSON.stringify(j)}`);
if (aanroepen.some(([u]) => u.includes("generativelanguage"))) fout("blob van A op link B: de AI werd toch aangeroepen");

// automatische AI via de blob: de sleutel gaat (alleen) naar de AI; een fout van de AI die de sleutel herhaalt, lekt niet
aiDocs[A] = { json: inhoud("Gemini"), seinBlob: sv(blobA) }; meldingen = new Map(); aanroepen.length = 0;
aiAntwoord = () => new Response(JSON.stringify({ error: { message: `API key not valid: ${API}. Please pass a valid API key (key=${API}).` } }), { status: 400 });
r = await sein(A); j = await r.json();
const naarAi = aanroepen.filter(([u]) => u.includes("generativelanguage"));
if (!naarAi.length) fout("automatische AI via de blob niet aangeroepen");
else if (naarAi[0][1].headers?.Authorization !== `Bearer ${API}`) fout("automatische AI: sleutel uit de blob niet gebruikt");
if (naarAi.some(([u]) => u.includes(API))) fout("API-sleutel in een adres naar de AI");
if (r.status === 200) fout("fout van de AI werd als gelukt gemeld");
if (geheimIn(j)) fout("API-sleutel in het antwoord van /sein: " + JSON.stringify(j).slice(0, 300));
if (geheimIn([...meldingen.values()])) fout("API-sleutel in een opgeslagen melding");
// netwerkfout met de sleutel in de tekst
aiAntwoord = () => { throw new Error(`verbinding met ?key=${API} verbroken`); };
meldingen = new Map(); r = await sein(A); j = await r.json();
if (geheimIn(j) || geheimIn([...meldingen.values()])) fout("API-sleutel in een netwerkfout: " + JSON.stringify(j).slice(0, 300));
// gelukt: geen sleutel in het antwoord
aiAntwoord = () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ meldingen: [{ taak: "t1", status: "bezig", tekst: "ok" }] }) } }] }));
meldingen = new Map(); r = await sein(A); j = await r.json();
if (r.status !== 200 || !j.auto) fout(`automatische AI via de blob: ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
if (geheimIn(j) || geheimIn([...meldingen.values()])) fout("API-sleutel in een gelukt antwoord of melding");

// webhook (bijv. een geheim ntfy-onderwerp) via de blob
const SEIN_NTFY = `https://ntfy.sh/${ONDERWERP}`;
r = await versleutelVraag({ idToken: await token(), ai: A, sein: SEIN_NTFY }); const blobN = (await r.json()).blob;
aiDocs[A] = { json: inhoud("Claude"), seinBlob: sv(blobN) }; aanroepen.length = 0; webhook = () => new Response("ok");
r = await sein(A); j = await r.json();
if (r.status !== 200 || !aanroepen.some(([u]) => u === SEIN_NTFY)) fout(`webhook via de blob: ${r.status} ${JSON.stringify(j)}`);
webhook = () => { throw new Error(`kon ${SEIN_NTFY} niet bereiken`); };
r = await sein(A); j = await r.json();
if (r.status !== 502 || geheimIn(j)) fout(`webhook-fout lekt het adres of klopt niet: ${r.status} ${JSON.stringify(j)}`);
// OVERGANG: oude AI-link met alleen een leesbaar 'sein' werkt nog
aiDocs[A] = { json: inhoud("Claude"), sein: sv("https://ntfy.sh/oud-onderwerp") }; aanroepen.length = 0; webhook = () => new Response("ok");
r = await sein(A);
if (r.status !== 200 || !aanroepen.some(([u]) => u === "https://ntfy.sh/oud-onderwerp")) fout("overgang: seintje via oud 'sein'-veld werkt niet meer");
// GET van de AI-link geeft geen seintje-adres of blob terug
aiDocs[A] = { json: inhoud("Claude"), seinBlob: sv(blobA) };
r = await worker.fetch(new Request(`${HOST}/ai/${A}`), ENV, {}); j = await r.text();
if (geheimIn(j) || j.includes(blobA) || /"sein/.test(j)) fout("GET van de AI-link toont het seintje of de blob");

// ---------- 4. zonderGeheim ----------
const proef = `a sk-proj-ABCDEFGHIJ1234 b sk-or-v1-abcdef123456 c ${API} d xai-ABCDEFGH12345 e Bearer abc.def.ghijkl f https://x/y?ai=gemini&sleutel=GEHEIMPJE123&model=m g ?key=XYZ12345678`;
const weg = W.zonderGeheim(proef, "GEHEIMPJE123");
for (const s of ["sk-proj-ABCDEFGHIJ1234", "sk-or-v1-abcdef123456", API, "xai-ABCDEFGH12345", "abc.def.ghijkl", "GEHEIMPJE123", "XYZ12345678"])
  if (weg.includes(s)) fout(`zonderGeheim laat ${s} staan: ${weg}`);
if (!/model=m/.test(weg)) fout("zonderGeheim haalt te veel weg");

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ worker-sein-test geslaagd");
process.exit(fouten.length ? 1 : 0);
