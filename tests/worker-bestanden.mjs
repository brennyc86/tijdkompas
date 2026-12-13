// Tijdkompas — test van bestanden bij taken in het doorgeefluik (worker/agenda-doorgeef.js), zonder uitrollen. Firestore,
// Google (sleutels voor het ID-token) en Workers KV worden nagebootst; er gaat niets het internet op. Controleert:
//  - zonder KV-koppeling staan bestanden uit (503), de rest werkt; de daglimiet van KV geeft een nette 429;
//  - uploaden vanuit de app alleen ingelogd, vanuit Tijdkompas, en alleen bij een taak die jij volgens Firebase kunt lezen;
//    naam, type (lijst toegestane extensies), grootte (20 MB) en aantal (30 per taak) begrensd;
//  - downloadlinks: ondertekend, verlopen, niet te verbouwen naar een ander bestand of een andere taak; altijd met nosniff
//    en een sandbox-CSP; html/svg kunnen er niet eens in;
//  - verwijderen: alleen als het bestand bij jouw taak hoort, of de taak is weggegooid uit een lijst waar jij in zit;
//  - de agent: uploaden alleen bij taken op zijn eigen link, komt binnen als melding (met 'bestand'), en een agent kan zelf
//    geen 'bestand' in een gewone melding zetten; op de AI-link staat bij elk bestand een downloadlink.
// Draai met:  cd tests && node worker-bestanden.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { webcrypto } from "crypto";

if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const bron = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { bestandNaam, BESTAND_TYPES };";
const W = await import("data:text/javascript;base64," + Buffer.from(bron).toString("base64"));
const worker = W.default;

// ---------- nagebootst Firebase-ID-token ----------
const b64u = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const paar = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", paar.publicKey)), kid: "k1" };
async function token(uid) {
  const nu = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: "RS256", kid: "k1", typ: "JWT" }));
  const p = b64u(JSON.stringify({ aud: "brennycc86-apps", iss: "https://securetoken.google.com/brennycc86-apps", sub: uid, iat: nu - 10, exp: nu + 3600 }));
  const s = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", paar.privateKey, new TextEncoder().encode(h + "." + p));
  return `${h}.${p}.${b64u(new Uint8Array(s))}`;
}
const uidUit = (auth) => { try { return JSON.parse(Buffer.from(String(auth).replace(/^Bearer /, "").split(".")[1], "base64").toString()).sub; } catch { return ""; } };

// ---------- nagebootste Workers KV (zoals Cloudflare: waarde max. 25 MiB, metadata max. 1024 bytes) ----------
let kvVol = false;   // daglimiet bereikt
function nieuweKV() {
  const m = new Map();
  return { m,
    async put(k, v, o = {}) {
      if (kvVol) throw new Error("KV put() limit exceeded for the day.");
      const b = v instanceof Uint8Array ? v : new Uint8Array(await new Response(v).arrayBuffer());
      if (b.byteLength > 25 * 1024 * 1024) throw new Error("Value too large");
      if (JSON.stringify(o.metadata || {}).length > 1024) throw new Error("Metadata too large");
      m.set(k, { bytes: b, metadata: structuredClone(o.metadata || null) });
    },
    async getWithMetadata(k, o = {}) { const x = m.get(k); if (!x) return { value: null, metadata: null };
      return { value: o.type === "stream" ? new Response(x.bytes).body : x.bytes, metadata: x.metadata }; },
    async get(k) { return (await this.getWithMetadata(k)).value; },
    async delete(k) { if (kvVol) throw new Error("KV delete() limit exceeded for the day."); m.delete(k); },
    async list({ prefix = "", limit = 1000 } = {}) { return { keys: [...m].filter(([k]) => k.startsWith(prefix)).slice(0, limit).map(([name, x]) => ({ name, metadata: x.metadata })) }; },
  };
}

// ---------- nagebootst Firestore ----------
const HOST = "https://tijdkompas-agenda.test", APP = "https://brennyc86.github.io";
const SLEUTEL = "s".repeat(40), ANDER = "t".repeat(40);
const leden = { L1: ["uidA"], L2: ["uidB"] };
const items = new Map();          // "L1/T1" → velden (Firestore-vorm)
let aiDocs = {}, meldingen = new Map();
const sv = (s) => ({ stringValue: s });
const bestandenVeld = (ids) => ({ bestanden: { arrayValue: { values: ids.map(id => ({ mapValue: { fields: { id: sv(id), naam: sv("x.pdf") } } })) } } });
const fsBasis = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.startsWith("https://www.googleapis.com/service_accounts/v1/jwk/")) return new Response(JSON.stringify({ keys: [jwk] }));
  if (!url.startsWith(fsBasis)) return new Response("onbekend", { status: 599 });
  const pad = url.slice(fsBasis.length);
  const it = pad.match(/^\/lijsten\/([^/]+)\/items\/([^/?]+)$/);
  if (it) {
    const uid = uidUit(o.headers?.Authorization || "");
    if (!(leden[it[1]] || []).includes(uid)) return new Response("{}", { status: 403 });
    const v = items.get(it[1] + "/" + it[2]);
    return v ? new Response(JSON.stringify({ fields: v })) : new Response("{}", { status: 404 });
  }
  const m = pad.match(/^\/ai\/([A-Za-z0-9_-]+)(\/meldingen)?/);
  if (m && m[2] && o.method === "POST") { meldingen.set(pad.split("documentId=")[1], JSON.parse(o.body).fields); return new Response("{}"); }
  if (m && m[2]) return new Response(JSON.stringify({ documents: [...meldingen].map(([id, fields]) => ({ name: id, fields })) }));
  if (m && aiDocs[m[1]]) return new Response(JSON.stringify({ fields: aiDocs[m[1]] }));
  return new Response("{}", { status: 404 });
};

const R2 = nieuweKV();
const ENV = { TK_SLEUTEL: "een-lange-geheime-test-zin-voor-het-doorgeefluik-1234", BESTANDEN: R2 };
const ZONDER = { TK_SLEUTEL: ENV.TK_SLEUTEL };
const pdf = (n = 1000) => new Uint8Array(n).fill(65);
const upload = async ({ uid = "uidA", lijst = "L1", taak = "T1", naam = "schets.pdf", body = pdf(), origin = APP, env = ENV, tok } = {}) => {
  const h = { Origin: origin, "Content-Type": "application/pdf" };
  const t = tok ?? (uid ? await token(uid) : ""); if (t) h.Authorization = "Bearer " + t;
  const r = await worker.fetch(new Request(`${HOST}/bestand?lijst=${lijst}&taak=${taak}&naam=${encodeURIComponent(naam)}`, { method: "POST", headers: h, body }), env, {});
  return [r, await r.json().catch(() => ({}))];
};
const appVraag = async (wat, body, { origin = APP, env = ENV } = {}) => {
  const r = await worker.fetch(new Request(`${HOST}/bestand/${wat}`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) }), env, {});
  return [r, await r.json().catch(() => ({}))];
};
const haal = (url, env = ENV) => worker.fetch(new Request(url), env, {});

// ---------- 1. zonder KV-koppeling ----------
items.set("L1/T1", { titel: sv("Presentatie") });
{
  const [r] = await upload({ env: ZONDER });
  if (r.status !== 503) fout(`zonder bucket: upload gaf ${r.status} in plaats van 503`);
}

// ---------- 2. uploaden vanuit de app ----------
let id1 = "";
{
  const [r, j] = await upload();
  if (r.status !== 200 || !/^b[a-z0-9]{8,40}$/.test(j.bestand?.id || "")) fout(`upload: ${r.status} ${JSON.stringify(j)}`);
  id1 = j.bestand?.id || "";
  const o = R2.m.get(`taken/T1/${id1}`);
  if (!o || o.metadata.naam !== "schets.pdf" || o.metadata.van !== "ik" || o.metadata.uid !== "uidA") fout("upload: niet (goed) in de bucket: " + JSON.stringify(o?.metadata));
  if (j.bestand?.grootte !== 1000 || j.bestand?.type !== "application/pdf") fout("upload: grootte/type klopt niet: " + JSON.stringify(j.bestand));
  if (r.headers.get("Access-Control-Allow-Origin") !== APP) fout("upload: CORS-kop ontbreekt");
  for (const [wat, opt, st] of [
    ["zonder inlog", { uid: "" }, 401], ["onzin-token", { tok: "a.b.c" }, 401], ["geen lid van de lijst", { uid: "uidB" }, 403],
    ["taak bestaat (nog) niet", { taak: "T9" }, 409], ["van een andere site", { origin: "https://kwaad.example" }, 403],
    ["html", { naam: "pagina.html" }, 400], ["svg", { naam: "plaatje.svg" }, 400], ["exe", { naam: "setup.exe" }, 400], ["zonder extensie", { naam: "leesmij" }, 400],
    ["leeg", { body: new Uint8Array(0) }, 400], ["te groot", { body: new Uint8Array(20 * 1000 * 1000 + 1) }, 413], ["ongeldige taak-id", { taak: "a.b" }, 400],
  ]) {
    const n0 = R2.m.size, [r2] = await upload(opt);
    if (r2.status !== st) fout(`upload ${wat}: ${r2.status} in plaats van ${st}`);
    if (R2.m.size !== n0) fout(`upload ${wat}: toch iets in de bucket gezet`);
  }
  // 20 MB (de grens) lukt, en de metadata blijft onder de 1024 bytes van KV, ook met een lange naam met accenten
  const [rg, jg] = await upload({ body: new Uint8Array(20 * 1000 * 1000), naam: "é".repeat(110) + ".pdf" });
  if (rg.status !== 200) fout(`upload van 20 MB met lange naam: ${rg.status} ${JSON.stringify(jg)}`);
  else R2.m.delete(`taken/T1/${jg.bestand.id}`);
  // naam met mappen en rare tekens: alleen de naam zelf blijft over, de sleutel in de bucket is altijd taken/<taak>/<id>
  const [r3, j3] = await upload({ naam: "../../geheim/<script>.pdf" });
  if (r3.status !== 200 || /[\/<>]/.test(j3.bestand?.naam || "/")) fout(`upload rare naam: ${r3.status} ${j3.bestand?.naam}`);
  if ([...R2.m.keys()].some(k => !/^taken\/T1\/b[a-z0-9]+$/.test(k))) fout("bucket-sleutel niet volgens taken/<taak>/<id>: " + [...R2.m.keys()]);
  // hooguit 30 per taak
  items.set("L1/T2", { titel: sv("Vol") });
  for (let i = 0; i < 30; i++) R2.m.set(`taken/T2/bvol${String(i).padStart(6, "0")}`, { bytes: pdf(1), metadata: { naam: "x.pdf" } });
  const [r4] = await upload({ taak: "T2" });
  if (r4.status !== 409) fout(`upload bij 30 bestanden: ${r4.status} in plaats van 409`);
  const [r5] = await (async () => { items.set("L1/T3", { ...bestandenVeld(Array.from({ length: 30 }, (_, i) => "bx" + String(i).padStart(8, "0"))) }); return upload({ taak: "T3" }); })();
  if (r5.status !== 409) fout(`upload bij 30 bestanden in het taakdocument: ${r5.status} in plaats van 409`);
}

// ---------- 3. downloadlink ----------
items.set("L1/T1", { titel: sv("Presentatie"), ...bestandenVeld([id1]) });
{
  const tok = await token("uidA");
  const [r, j] = await appVraag("link", { idToken: tok, lijst: "L1", taak: "T1", id: id1 });
  if (r.status !== 200 || !String(j.url || "").startsWith(`${HOST}/bestand/T1/${id1}?tot=`)) fout(`link: ${r.status} ${JSON.stringify(j)}`);
  const d = await haal(j.url);
  const inhoud = new Uint8Array(await d.arrayBuffer());
  if (d.status !== 200 || inhoud.byteLength !== 1000) fout(`download: ${d.status}, ${inhoud.byteLength} bytes`);
  // v190: een PDF opent meteen in de browser (inline, met naam); de PDF-lezer werkt niet in een sandbox, dus daar alleen frame-ancestors
  if (d.headers.get("X-Content-Type-Options") !== "nosniff" || d.headers.get("Content-Type") !== "application/pdf" || d.headers.get("Content-Security-Policy") !== "frame-ancestors 'none'") fout("pdf: nosniff, type of CSP klopt niet: " + d.headers.get("Content-Security-Policy"));
  if (!/^inline; filename\*=UTF-8''schets\.pdf$/.test(d.headers.get("Content-Disposition") || "")) fout("pdf niet inline met de naam: " + d.headers.get("Content-Disposition"));
  // v216: de app mag het bestand lezen (CORS) om het naar de eigen map te kopiëren; andere sites niet
  const metHerkomst = (o) => worker.fetch(new Request(j.url + "&dl=1", { headers: { Origin: o } }), ENV, {});
  const c1 = await metHerkomst("https://test.tijdkompas.nl"), c2 = await metHerkomst("https://kwaad.example");
  if (c1.status !== 200 || c1.headers.get("Access-Control-Allow-Origin") !== "https://test.tijdkompas.nl") fout("v216: geen CORS voor Tijdkompas zelf: " + c1.headers.get("Access-Control-Allow-Origin"));
  if (c2.headers.get("Access-Control-Allow-Origin")) fout("v216: CORS voor een andere site");
  const ver = await worker.fetch(new Request(`${HOST}/versie`, { headers: { Origin: "https://tijdkompas.nl" } }), ENV, {});
  if (!(await ver.json()).kan?.includes("bestand-cors")) fout("v216: /versie noemt bestand-cors niet");
  const dl = await haal(j.url + "&dl=1");
  if (dl.status !== 200 || !/^attachment; filename\*=UTF-8''schets\.pdf$/.test(dl.headers.get("Content-Disposition") || "") || !/sandbox/.test(dl.headers.get("Content-Security-Policy") || "")) fout("dl=1: geen download met sandbox: " + dl.headers.get("Content-Disposition"));
  const u = new URL(j.url), s = u.searchParams.get("s"), tot = u.searchParams.get("tot");
  const ander = R2.m.keys().next().value.split("/")[2] === id1 ? [...R2.m.keys()][1].split("/")[2] : [...R2.m.keys()][0].split("/")[2];
  for (const [wat, url, st] of [
    ["handtekening veranderd", j.url.replace(/s=./, "s=" + (s[0] === "A" ? "B" : "A")), 403],
    ["zonder handtekening", `${HOST}/bestand/T1/${id1}?tot=${tot}`, 403],
    ["later verloopt", `${HOST}/bestand/T1/${id1}?tot=${+tot + 1000}&s=${s}`, 403],
    ["verlopen", `${HOST}/bestand/T1/${id1}?tot=${Date.now() - 1000}&s=${s}`, 403],
    ["ander bestand, zelfde handtekening", `${HOST}/bestand/T1/${ander}?tot=${tot}&s=${s}`, 403],
    ["andere taak, zelfde handtekening", `${HOST}/bestand/T2/${id1}?tot=${tot}&s=${s}`, 403],
  ]) { const x = await haal(url); if (x.status !== st) fout(`download ${wat}: ${x.status} in plaats van ${st}`); }
  if ((await haal(j.url, ZONDER)).status !== 503) fout("download zonder bucket: geen 503");
  const [r2] = await appVraag("link", { idToken: await token("uidB"), lijst: "L1", taak: "T1", id: id1 });
  if (r2.status !== 403) fout(`link voor niet-lid: ${r2.status}`);
  const [r3] = await appVraag("link", { idToken: tok, lijst: "L1", taak: "T1", id: ander });
  if (r3.status !== 403) fout(`link voor bestand dat niet bij de taak hoort: ${r3.status}`);
  const [r4] = await appVraag("link", { lijst: "L1", taak: "T1", id: id1 });
  if (r4.status !== 401) fout(`link zonder inlog: ${r4.status}`);
  // afbeelding: in de browser te bekijken (inline), maar wel met sandbox
  const [, jp] = await upload({ naam: "foto.png" });
  items.set("L1/T1", { ...bestandenVeld([id1, jp.bestand.id]) });
  const [, jl] = await appVraag("link", { idToken: tok, lijst: "L1", taak: "T1", id: jp.bestand.id });
  const dp = await haal(jl.url);
  if (dp.headers.get("Content-Type") !== "image/png" || !/^inline/.test(dp.headers.get("Content-Disposition") || "") || !/sandbox/.test(dp.headers.get("Content-Security-Policy") || "")) fout("afbeelding niet inline als image/png met sandbox");
  // tekst: inline als text/plain met sandbox; Word e.d.: download
  for (const [naam, disp, type] of [["notities.md", /^inline/, "text/plain; charset=utf-8"], ["brief.docx", /^attachment/, null]]) {
    const [, jx] = await upload({ naam });
    items.set("L1/T1", { ...bestandenVeld([id1, jp.bestand.id, jx.bestand.id]) });
    const [, lx] = await appVraag("link", { idToken: tok, lijst: "L1", taak: "T1", id: jx.bestand.id });
    const dx = await haal(lx.url);
    if (!disp.test(dx.headers.get("Content-Disposition") || "") || (type && dx.headers.get("Content-Type") !== type) || !/sandbox/.test(dx.headers.get("Content-Security-Policy") || "")) fout(`${naam}: ${dx.headers.get("Content-Disposition")} / ${dx.headers.get("Content-Type")}`);
  }
}

// ---------- 4. verwijderen ----------
{
  const tok = await token("uidA");
  const [r0] = await appVraag("weg", { idToken: await token("uidB"), lijst: "L1", taak: "T1", id: id1 });
  if (r0.status !== 403 || !R2.m.has(`taken/T1/${id1}`)) fout(`verwijderen door niet-lid: ${r0.status}`);
  const [r1] = await appVraag("weg", { idToken: tok, lijst: "L1", taak: "T1", id: id1 });
  if (r1.status !== 200 || R2.m.has(`taken/T1/${id1}`)) fout(`verwijderen: ${r1.status}`);
  // taak weggegooid (Firebase: 404 voor een lid) → bestanden mogen weg
  R2.m.set("taken/T7/bweg00000001", { bytes: pdf(1), metadata: { naam: "x.pdf" } });
  const [r2] = await appVraag("weg", { idToken: tok, lijst: "L1", taak: "T7", id: "bweg00000001" });
  if (r2.status !== 200 || R2.m.has("taken/T7/bweg00000001")) fout(`verwijderen na weggegooide taak: ${r2.status}`);
  // bestaande taak die het bestand niet (meer) noemt: niet weghalen
  R2.m.set("taken/T1/bniet0000001", { bytes: pdf(1), metadata: { naam: "x.pdf" } });
  const [r3] = await appVraag("weg", { idToken: tok, lijst: "L1", taak: "T1", id: "bniet0000001" });
  if (r3.status !== 403 || !R2.m.has("taken/T1/bniet0000001")) fout(`verwijderen van bestand dat niet bij de taak hoort: ${r3.status}`);
}

// ---------- 5. de agent ----------
const kaarten = { agent: "Claude", taken: [{ id: "P1", soort: "project", titel: "Project", bestanden: [], taken: [{ id: "T1", soort: "taak", titel: "Presentatie", lijst_id: "L1", bestanden: [{ id: "", naam: "x" }] }] }] };
aiDocs[SLEUTEL] = { eigenaar: sv("uidA"), json: sv(JSON.stringify(kaarten)), bijgewerkt: sv("2026-12-07T10:00:00Z") };
const aiUpload = async ({ sleutel = SLEUTEL, taak = "T1", naam = "resultaat.pptx", body = pdf(500), env = ENV } = {}) => {
  const r = await worker.fetch(new Request(`${HOST}/ai/${sleutel}/bestand?taak=${taak}&naam=${encodeURIComponent(naam)}`, { method: "POST", headers: { "User-Agent": "test-agent" }, body }), env, {});
  return [r, await r.json().catch(() => ({}))];
};
{
  const [r, j] = await aiUpload();
  if (r.status !== 200 || !j.bestand?.id) fout(`agent-upload: ${r.status} ${JSON.stringify(j)}`);
  const o = R2.m.get(`taken/T1/${j.bestand?.id}`);
  if (!o || o.metadata.van !== "ai" || o.metadata.door !== "Claude") fout("agent-upload: metadata klopt niet");
  const m = [...meldingen.values()].at(-1) || {};
  let mb = null; try { mb = JSON.parse(m.bestand?.stringValue || "null"); } catch {}
  if (m.taak?.stringValue !== "T1" || mb?.id !== j.bestand?.id || mb?.naam !== "resultaat.pptx") fout("agent-upload: geen melding met het bestand: " + JSON.stringify(m));
  for (const [wat, opt, st] of [["taak niet op de link", { taak: "T8" }, 404], ["onbekende link", { sleutel: ANDER }, 404], ["html", { naam: "x.html" }, 400], ["zonder bucket", { env: ZONDER }, 503]]) {
    const n0 = R2.m.size, [r2] = await aiUpload(opt);
    if (r2.status !== st) fout(`agent-upload ${wat}: ${r2.status} in plaats van ${st}`);
    if (R2.m.size !== n0) fout(`agent-upload ${wat}: toch iets in de bucket gezet`);
  }
  // een agent kan zelf geen 'bestand' in een gewone melding zetten
  const n0 = meldingen.size;
  await worker.fetch(new Request(`${HOST}/ai/${SLEUTEL}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taak: "T1", tekst: "hoi", bestand: { id: "bnep00000001", naam: "nep.pdf" } }) }), ENV, {});
  const nieuw = [...meldingen.values()].slice(n0);
  if (nieuw.length !== 1 || "bestand" in nieuw[0]) fout("gewone melding kan 'bestand' zetten");
  // te veel onverwerkte meldingen: niets in de bucket laten staan
  for (let i = 0; i < 100; i++) meldingen.set("vol" + i, { taak: sv("T1"), tekst: sv("x") });
  const n1 = R2.m.size, [r3] = await aiUpload();
  if (r3.status !== 429 || R2.m.size !== n1) fout(`agent-upload bij volle meldingen: ${r3.status}, bucket ${n1} → ${R2.m.size}`);
  for (let i = 0; i < 100; i++) meldingen.delete("vol" + i);
}

// ---------- 6. de AI-link: downloadlinks bij de bestanden ----------
{
  const id = [...R2.m.keys()].find(k => R2.m.get(k).metadata.van === "ai").split("/")[2];
  kaarten.taken[0].taken[0].bestanden = [{ id, naam: "resultaat.pptx", van: "ai" }];
  aiDocs[SLEUTEL].json = sv(JSON.stringify(kaarten));
  const r = await worker.fetch(new Request(`${HOST}/ai/${SLEUTEL}`, { headers: { "User-Agent": "test" } }), ENV, {});
  const j = await r.json();
  const b = j.taken?.[0]?.taken?.[0]?.bestanden?.[0];
  if (!b?.url || !b.url.startsWith(`${HOST}/bestand/T1/${id}?`)) fout("AI-link: geen downloadlink bij het bestand: " + JSON.stringify(b));
  else if ((await haal(b.url)).status !== 200) fout("AI-link: downloadlink werkt niet");
  if (+new URL(b?.url || HOST).searchParams.get("tot") < Date.now() + 23 * 3600e3) fout("AI-link: downloadlink korter dan een dag geldig");
  if (j.taken?.[0]?.taken?.[0]?.bestanden?.length !== 1) fout("AI-link: bestanden-lijst veranderd");
  if (!(j.kan || []).includes("bestand")) fout("AI-link: 'kan' noemt bestanden niet");
  if (!(j.wachtend || []).some(w => w.bestand?.naam === "resultaat.pptx")) fout("AI-link: upload staat niet bij 'wachtend'");
  const r2 = await worker.fetch(new Request(`${HOST}/ai/${SLEUTEL}`, { headers: { "User-Agent": "test" } }), ZONDER, {});
  const j2 = await r2.json();
  if ((j2.kan || []).includes("bestand") || j2.taken?.[0]?.taken?.[0]?.bestanden?.[0]?.url) fout("AI-link zonder bucket: toch bestanden/links");
}

// ---------- 6b. daglimiet van KV: nette 429, niets half opgeslagen ----------
{
  kvVol = true;
  const n0 = R2.m.size, [r, j] = await upload({ naam: "na-limiet.pdf" });
  if (r.status !== 429 || !/limiet/.test(j.fout || "") || R2.m.size !== n0) fout(`daglimiet (app): ${r.status} ${j.fout}`);
  const [ra, ja] = await aiUpload();
  if (ra.status !== 429 || !/limiet/.test(ja.fout || "")) fout(`daglimiet (agent): ${ra.status} ${ja.fout}`);
  kvVol = false;
}
// ---------- 7. namen ----------
for (const [in_, uit] of [["rapport.PDF", "rapport.PDF"], ["a/b\\c.docx", "c.docx"], [".verborgen.pdf", null], ["x.pdf.exe", null], ["sjabloon.potx", "sjabloon.potx"]]) {
  const r = W.bestandNaam(in_);
  if ((r?.naam ?? null) !== uit) fout(`bestandNaam(${in_}) = ${r?.naam}, verwacht ${uit}`);
}
for (const ext of ["html", "htm", "svg", "js", "mjs", "xhtml", "xml", "exe", "bat", "sh"]) if (W.BESTAND_TYPES[ext]) fout(`type ${ext} toegestaan`);

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ worker-bestanden-test geslaagd");
process.exit(fouten.length ? 1 : 0);
