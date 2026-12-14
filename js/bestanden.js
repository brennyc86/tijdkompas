// Tijdkompas — bestanden bij taken (schets, sjabloon, foto, resultaat van een agent).
// In het taakdocument staan alleen de gegevens (veld 'bestanden': id, naam, grootte, type, van, door, tijd, en sinds v216 waar het staat).
//
// v216 (Brendan, 13 dec 2026: "alle inhoud staat uitsluitend in het account van de gebruiker"): het bestand zelf staat in je
// eigen map (Google Drive: map Tijdkompas › Bestanden; OneDrive: Apps › Tijdkompas › Bestanden), niet meer bij Tijdkompas.
//   b.map = verbinding-id (bijv. "google:jij@gmail.com") van de map waar het staat, b.fid = id daar, b.web = link om het daar te openen,
//   b.h   = SHA-256 van de inhoud (hex, 32 tekens): zo is na kopiëren en vóór opruimen te controleren dat de kopie gelijk is,
//   b.kv  = false als er geen kopie (meer) bij Tijdkompas staat (Cloudflare Workers KV achter Worker tijdkompas-agenda);
//           ontbreekt het, dan staat er wel een (zo was het tot v215).
// Bij Tijdkompas staat alleen nog een kopie als dat moet: in een lijst die je met iemand buiten je eigen Tijdkompas deelt (die
// ander kan niet in jouw Drive), en bij een taak op de AI-link van een agent (die moet het kunnen downloaden). Oude bestanden uit
// KV worden vanzelf naar je map gekopieerd (teruggelezen en gecontroleerd); weghalen uit KV doe je zelf, na akkoord.
// v223: zolang er een kopie bij Tijdkompas staat, leest en opent Tijdkompas die (de oude bron); je map is dan de terugval.
// Weghalen uit KV kan op live nog niet (opruimenMag).
// Toegang tot de kopie bij Tijdkompas regelt Firebase: het doorgeefluik leest de taak met jouw inlog.
import { CONFIG } from "./config.js";
import { idToken, lijstAlleenFamilie, opAiLink, workerKan, cloud } from "./cloud.js";
import { GRENS, veiligBestandId } from "./veilig.js";
import { actueel, bewaar, opslag } from "./data.js";
import { schil, schilVerbindingen, eigenOpslagMag, bestandNaarMap, bestandUitMap, bestandUitMapWeg, zoekBestandInMap, bestandIdInMap, schilHaak, dienstNaam } from "./schil.js";
import { isTest } from "./omgeving.js";
import { VerlopenFout, isNetwerkFout, isToestemmingFout, verbindingen } from "./koppeling.js";

export const BESTAND_MAX = 20 * 1000 * 1000;   // KV: hooguit 25 MiB per waarde; wij houden marge (ook voor je map: zelfde grens)
// Zelfde lijst als BESTAND_TYPES in het doorgeefluik (geen html, svg of programma's)
const OFFICE = "application/vnd.openxmlformats-officedocument.";
export const BESTAND_TYPES = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", heic: "image/heic",
  txt: "text/plain", md: "text/markdown", csv: "text/csv", json: "application/json",
  zip: "application/zip", docx: OFFICE + "wordprocessingml.document", dotx: OFFICE + "wordprocessingml.template",
  xlsx: OFFICE + "spreadsheetml.sheet", xltx: OFFICE + "spreadsheetml.template", pptx: OFFICE + "presentationml.presentation",
  potx: OFFICE + "presentationml.template", doc: "application/msword", xls: "application/vnd.ms-excel", ppt: "application/vnd.ms-powerpoint",
  odt: "application/vnd.oasis.opendocument.text", ods: "application/vnd.oasis.opendocument.spreadsheet", odp: "application/vnd.oasis.opendocument.presentation",
  mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", mp4: "video/mp4", mov: "video/quicktime",
};
export const BESTAND_EXT = Object.keys(BESTAND_TYPES);
export const bestandAccept = BESTAND_EXT.map(e => "." + e).join(",");
const extVan = (naam) => (String(naam || "").match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || "").toLowerCase();
/** Zelfde schoonmaak als bestandNaam() in het doorgeefluik: geen mappen, stuurtekens of rare tekens; hooguit 120 tekens */
export const schoneNaam = (n) => String(n || "").split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "_").replace(/\s+/g, " ").trim().slice(-120);
const nieuwBestandId = () => "b" + Date.now().toString(36) + [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, "0")).join("");
/** SHA-256 van de inhoud, hex (32 tekens is genoeg om te vergelijken) */
export async function inhoudHash(bytes) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...h].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

// ---------- waar komt een bestand? ----------
const lijstVan = (x) => opslag.d.overzichten.find(o => o.id === x?.overzicht);
/** De map waar nieuwe bestanden in komen: je eigen map (schil) op dit apparaat, het liefst van het account waarmee je bent ingelogd */
export function mapVoorBestanden() {
  if (!eigenOpslagMag()) return null;                 // beheerde omgeving (testbv/kantoor): nooit naar een privé-Drive
  const l = schilVerbindingen();
  const mail = String(cloud.gebruiker?.email || "").toLowerCase();
  return l.find(v => String(v.email || "").toLowerCase() === mail) || l[0] || null;
}
/** De map (verbinding) waar dit bestand staat, als die op dit apparaat gekoppeld is */
export const verbindingVan = (b) => b?.map ? schilVerbindingen().find(v => v.id === b.map) || null : null;
/** Moet er (ook) een kopie bij Tijdkompas staan? → reden of "" (alleen in je eigen map) */
export function kopieBijTijdkompasNodig(x) {
  const l = lijstVan(x);
  if (l && !lijstAlleenFamilie(l)) return "gedeelde lijst";
  if (x?.id && opAiLink(x.id)) return "AI-agent";
  return "";
}
export const staatBijTijdkompas = (b) => b?.kv !== false;

/** Kan dit item bestanden krijgen? → "" (ja) of de reden waarom niet */
export function bestandenKunnen(x, { ingelogd, lijst }) {
  if (!ingelogd) return "Log in om bestanden toe te voegen.";
  if (!lijst || lijst.opslag) return "Deze lijst staat in je eigen Drive/OneDrive; bestanden kunnen alleen bij lijsten in je Tijdkompas.";
  if ((x?.bestanden || []).length >= GRENS.bestanden) return `Hooguit ${GRENS.bestanden} bestanden per taak.`;
  const map = mapVoorBestanden(), kv = kopieBijTijdkompasNodig({ ...x, overzicht: lijst.id });
  if (!CONFIG.icsProxy && (kv || !map)) return "Bestanden werken hier alleen met je eigen map (Instellingen → Je eigen opslag).";
  return "";
}
async function vraag(pad, opties) {
  let r;
  try { r = await fetch(`${CONFIG.icsProxy}${pad}`, opties); }
  catch { throw new Error("Het doorgeefluik is niet bereikbaar (geen internet?)"); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 404 || r.status === 405) throw new Error("Bestanden staan nog niet aan in het doorgeefluik (nog niet bijgewerkt)");
  if (!r.ok) throw new Error(String(j.fout || `Mislukt (${r.status})`).slice(0, 200));
  return j;
}
async function token() {
  const t = await idToken();
  if (!t) throw new Error("Log eerst in op Tijdkompas");
  return t;
}
// Zonder extensie (sommige foto-kiezers): uit het soort afleiden
const EXT_VAN_TYPE = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/heic": "heic", "application/pdf": "pdf" };
function bestandsnaam(file) {
  const naam = String(file?.name || "").trim() || "foto";
  if (extVan(naam)) return naam;
  const ext = EXT_VAN_TYPE[String(file?.type || "").toLowerCase()];
  return ext ? `${naam}.${ext}` : naam;
}
/** Het bestand bij Tijdkompas zetten (Workers KV, via het doorgeefluik) → gegevens zoals het doorgeefluik ze geeft */
async function naarTijdkompas(x, file, naam) {
  const t = await token();
  const q = new URLSearchParams({ lijst: x.overzicht, taak: x.id, naam });
  const j = await vraag(`/bestand?${q}`, { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": file.type || "application/octet-stream" }, body: file });
  if (!veiligBestandId(j.bestand?.id)) throw new Error("Onverwacht antwoord van het doorgeefluik");
  return j.bestand;
}
/** In je map zetten, teruglezen en vergelijken → { map, fid, web, h } */
async function naarMapGecontroleerd(v, bid, naam, bytes, type) {
  const h = await inhoudHash(bytes);
  const m = await bestandNaarMap(v, bid, naam, bytes, type);
  const terug = await bestandUitMap(v, m.fid);
  if (!terug || terug.length !== bytes.length || await inhoudHash(terug) !== h) throw new Error(`de kopie in je ${dienstNaam(v)} is niet gelijk aan het origineel`);
  return { map: v.id, fid: m.fid, ...(m.web ? { web: m.web } : {}), h };
}
/** Eén bestand uploaden bij item x (in lijst x.overzicht) → gegevens voor x.bestanden */
export async function bestandUpload(x, file) {
  const naam = schoneNaam(bestandsnaam(file)), ext = extVan(naam);
  if (!naam || naam.startsWith(".") || !BESTAND_EXT.includes(ext)) throw new Error(`„${naam}”: dit soort bestand kan niet (wel: ${BESTAND_EXT.join(", ")})`);
  if (file.size > BESTAND_MAX) throw new Error(`„${naam}” is te groot (hooguit 20 MB)`);
  if (!file.size) throw new Error(`„${naam}” is leeg`);
  const v = mapVoorBestanden(), kv = kopieBijTijdkompasNodig(x);
  // zonder eigen map (of in een beheerde omgeving): zoals tot v215 alleen bij Tijdkompas
  if (!v) return { ...(await naarTijdkompas(x, file, naam)), van: "ik", door: "" };
  const bytes = new Uint8Array(await file.arrayBuffer()), type = BESTAND_TYPES[ext] || "application/octet-stream";
  // gedeelde lijst of AI-agent: eerst de kopie bij Tijdkompas (die geeft het id), dan in je map met hetzelfde id
  const basis = kv ? await naarTijdkompas(x, file, naam)
    : { id: nieuwBestandId(), naam, grootte: bytes.length, type, tijd: new Date().toISOString() };
  try {
    const m = await naarMapGecontroleerd(v, basis.id, basis.naam || naam, bytes, type);
    return { ...basis, van: "ik", door: "", ...m, kv: !!kv };
  } catch (e) {
    if (kv) return { ...basis, van: "ik", door: "" };   // staat bij Tijdkompas; het kopiëren naar je map gebeurt later vanzelf
    throw new Error(`niet in je eigen map gezet: ${e instanceof VerlopenFout ? "de koppeling met je map is verlopen (Instellingen → Je eigen opslag)" : isNetwerkFout(e) ? "geen verbinding" : e?.message || e}`);
  }
}
/**
 * v213 spoedfix: bestanden toevoegen aan item x, één voor één. Het bestand komt altijd bij de échte taak (actueel(x)).
 * Het taakvenster houdt de taak vast van toen het openging; elke synchronisatie (een seintje van een ander apparaat, het bewaren
 * van een concept-antwoord als de telefoon de foto-kiezer opent, de eerste upload zelf) maakt van alle taken nieuwe objecten.
 * Tot v208 kwam het bestand in die oude kopie: geüpload en in het venster te zien, maar nooit bij de taak in de cloud of op de AI-link.
 * Foto's worden eerst verkleind (verkleinFoto). voortgang({ naam, i, n }) vóór elk bestand, klaar(bestand) na elk gelukt bestand.
 * → { gelukt: [bestand…], mislukt: [{ naam, reden }] } — de aanroeper laat elke mislukte upload duidelijk zien.
 */
export async function bestandenToevoegen(x, files, { voortgang = () => {}, klaar = () => {} } = {}) {
  const lijst = [...(files || [])], gelukt = [], mislukt = [];
  const bestaat = (y) => opslag.d.taken.includes(y) || opslag.d.projecten.includes(y);
  for (const [i, f] of lijst.entries()) {
    const naam = bestandsnaam(f);
    if ((actueel(x)?.bestanden || []).length >= GRENS.bestanden) {
      lijst.slice(i).forEach(g => mislukt.push({ naam: bestandsnaam(g), reden: `hooguit ${GRENS.bestanden} bestanden per taak` }));
      break;
    }
    voortgang({ naam, i, n: lijst.length });
    try {
      const klein = await verkleinFoto(f);
      const b = await bestandUpload(actueel(x), klein);
      const echt = actueel(x);                                   // na het uploaden opnieuw: de cloud kan intussen alles vernieuwd hebben
      if (!bestaat(echt)) {                                      // taak intussen weggegooid: niet stil laten verdwijnen
        bestandOveralWeg(echt, b).catch(() => {});
        throw new Error("de taak bestaat niet meer");
      }
      echt.bestanden = [...(echt.bestanden || []).filter(y => y.id !== b.id), b];
      if (echt !== x) x.bestanden = echt.bestanden;               // het venster ziet hem ook
      bewaar();
      gelukt.push(b); klaar(b);
    } catch (e) {
      mislukt.push({ naam, reden: String(e?.message || e).replace(/^„[^”]*”:?\s*/, "") || "onbekende fout" });
    }
  }
  return { gelukt, mislukt };
}

/**
 * v213: foto's van een telefoon (iPhone: vaak HEIC, 2–8 MB, 12–48 megapixel) eerst verkleinen tot hooguit 2560 px aan de lange
 * kant, als JPEG (85%). Scheelt uploadtijd en opslag, een agent kan HEIC meestal niet lezen, en de locatie uit de foto (EXIF/GPS)
 * gaat er zo af. Een <img> houdt rekening met de draaiing (EXIF) van telefoonfoto's; data: omdat de CSP geen blob:-plaatjes toestaat.
 * Kan de browser de foto niet lezen (HEIC buiten Safari) of lukt het niet, dan gaat het origineel. PNG (schets, schermafbeelding)
 * blijft PNG en wordt alleen kleiner gemaakt als hij groter is dan 2560 px. → File (verkleind) of het originele bestand
 */
export const FOTO_MAX_PX = 2560, FOTO_KWALITEIT = 0.85;
const FOTO_KLEIN = 1.5 * 1000 * 1000;      // JPEG/WebP tot 2560 px en hooguit zoveel bytes: zo laten
export async function verkleinFoto(file, { maxPx = FOTO_MAX_PX, kwaliteit = FOTO_KWALITEIT } = {}) {
  const naam = bestandsnaam(file), ext = extVan(naam), type = String(file?.type || "").toLowerCase();
  const heic = ["heic", "heif"].includes(ext) || /^image\/hei[cf]/.test(type);
  const png = ext === "png";
  if (!heic && !png && !["jpg", "jpeg", "webp"].includes(ext)) return file;
  if (typeof Image === "undefined" || typeof FileReader === "undefined" || typeof File === "undefined" || typeof document?.createElement !== "function") return file;
  let beeld, doek;
  try { beeld = await laadBeeld(file); } catch { return file; }
  try {
    const w = beeld.naturalWidth || beeld.width, h = beeld.naturalHeight || beeld.height;
    if (!w || !h) return file;
    const schaal = Math.min(1, maxPx / Math.max(w, h));
    if (!heic && schaal === 1 && (png || file.size <= FOTO_KLEIN)) return file;
    const bw = Math.max(1, Math.round(w * schaal)), bh = Math.max(1, Math.round(h * schaal));
    doek = document.createElement("canvas");
    if (typeof doek?.getContext !== "function") return file;
    doek.width = bw; doek.height = bh;
    const g = doek.getContext("2d"); if (!g) return file;
    let uit = png ? "image/png" : "image/jpeg";
    if (!png) { g.fillStyle = "#fff"; g.fillRect(0, 0, bw, bh); }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(beeld, 0, 0, bw, bh);
    let blob = await naarBlob(doek, uit, kwaliteit);
    if (png && blob && blob.size > BESTAND_MAX) {                // reuzen-PNG: dan toch JPEG
      g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, bw, bh);
      uit = "image/jpeg"; blob = await naarBlob(doek, uit, kwaliteit);
    }
    if (!blob?.size || (!heic && schaal === 1 && blob.size >= file.size)) return file;
    const stam = naam.replace(/\.[A-Za-z0-9]{1,5}$/, "") || "foto";
    return new File([blob], `${stam}.${uit === "image/png" ? "png" : "jpg"}`, { type: uit, lastModified: file.lastModified || Date.now() });
  } catch { return file; }
  finally { if (doek) { doek.width = 0; doek.height = 0; } }     // iOS geeft het geheugen van een canvas anders traag terug
}
function laadBeeld(file) {
  return new Promise((ok, mis) => {
    const r = new FileReader();
    r.onerror = () => mis(r.error || new Error("niet te lezen"));
    r.onload = () => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => mis(new Error("geen afbeelding die deze browser kan lezen")); img.src = String(r.result); };
    r.readAsDataURL(file);
  });
}
const naarBlob = (doek, type, kwaliteit) => new Promise(ok => { try { doek.toBlob(b => ok(b), type, kwaliteit); } catch { ok(null); } });

/** Tijdelijke downloadlink (1 uur) voor de kopie bij Tijdkompas van een bestand bij item x */
export async function bestandLink(x, id) {
  const j = await vraag("/bestand/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await token(), lijst: x.overzicht, taak: x.id, id }) });
  if (!/^https:\/\//.test(String(j.url || "")) || !String(j.url).startsWith(CONFIG.icsProxy + "/bestand/")) throw new Error("Onverwacht antwoord van het doorgeefluik");
  return j.url;
}
/** De kopie bij Tijdkompas weghalen (lijst + taak-id: ook voor een taak die net is weggegooid) */
export async function bestandWeg(lijst, taak, id) {
  return vraag("/bestand/weg", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await token(), lijst, taak, id }) });
}
/** Een bestand helemaal weg: in je map naar de prullenbak, en de kopie bij Tijdkompas weg (als die er is) */
export async function bestandOveralWeg(x, b) {
  if (b?.map) {
    const v = verbindingVan(b);
    if (!v) throw new Error(`dit bestand staat in de map van ${b.map.replace(/^\w+:/, "")}; koppel die map op dit apparaat (Instellingen → Je eigen opslag) om het weg te halen`);
    const fid = b.fid || (await zoekBestandInMap(v, b.id))?.fid;
    if (fid) await bestandUitMapWeg(v, fid);
  }
  if (staatBijTijdkompas(b) && CONFIG.icsProxy) await bestandWeg(x.overzicht, x.id, b.id);
}
// v223 leesvolgorde (Brendan, 14 dec 2026: live mag pas "op voorwaarde dat de bestanden nog wel gelezen worden van de oude bron"):
// zolang er een kopie bij Tijdkompas staat (staatBijTijdkompas), lezen en openen we die; je map is dan alleen de terugval (en de
// kopie). Een bestand dat alleen in je map staat (kv: false, nieuw in een eigen lijst) komt gewoon uit je map.
/** De kopie bij Tijdkompas lezen (Workers KV, via het doorgeefluik) → Uint8Array */
async function uitTijdkompas(x, b) {
  if (!CONFIG.icsProxy) throw new Error("het doorgeefluik (Worker tijdkompas-agenda) staat hier niet aan");
  if (!(await workerKan("bestand-cors"))) throw new Error("het doorgeefluik (Worker tijdkompas-agenda) is nog niet bijgewerkt om bestanden aan de app te geven");
  const r = await fetch(await bestandLink(x, b.id) + "&dl=1");
  if (!r.ok) throw new Error(`„${b.naam}” kon niet worden opgehaald (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}
/** Het bestand uit je map lezen (op fid, anders zoeken op bestand-id; ook uit de prullenbak) → Uint8Array of null */
async function uitMap(v, b) {
  let fid = b.fid, u = fid ? await bestandUitMap(v, fid) : null;
  if (!u) { fid = (await zoekBestandInMap(v, b.id))?.fid; u = fid ? await bestandUitMap(v, fid) : null; }
  return u;
}
/** Inhoud van een bestand → Uint8Array. v223: eerst de kopie bij Tijdkompas (als die er is), dan je map als terugval. */
export async function bestandBytes(x, b) {
  const v = verbindingVan(b);
  let kvFout = null;
  if (staatBijTijdkompas(b)) {
    try { return await uitTijdkompas(x, b); }
    catch (e) { if (!v) throw e; kvFout = e; }        // terugval: je map (als die hier gekoppeld is)
  }
  if (v) {
    const u = await uitMap(v, b);
    if (u) return u;
    if (kvFout) throw kvFout;
    throw new Error(`„${b.naam}” staat niet meer in je map (gooide je het weg? Kijk in de prullenbak van ${dienstNaam(v)})`);
  }
  throw new Error(`„${b.naam}” staat in de map van ${String(b.map || "").replace(/^\w+:/, "")}; koppel die map op dit apparaat (Instellingen → Je eigen opslag)`);
}
/** Hoe open je dit bestand in je map? → { via: "web" | "map", v?, url? } of null */
function mapWijze(b) {
  const v = verbindingVan(b);
  if (v && b.web) return { via: "web", url: b.web, v };
  if (v) return { via: "map", v };
  if (b?.web) return { via: "web", url: b.web };
  return null;
}
/** Hoe open je dit bestand? → { via: "kv", terug? } | { via: "map" | "web", v?, url? } | { via: "", reden }.
 *  v223: staat er een kopie bij Tijdkompas, dan die (via "kv"); terug = de plek in je map, voor als de kopie niet te openen is. */
export function bestandOpenWijze(b) {
  const m = mapWijze(b);
  if (staatBijTijdkompas(b)) return m ? { via: "kv", terug: m } : { via: "kv" };
  if (m) return m;
  return { via: "", reden: `„${b?.naam || "bestand"}” staat in de map van ${String(b?.map || "").replace(/^\w+:/, "") || "een ander account"}; koppel die map op dit apparaat (Instellingen → Je eigen opslag)` };
}

// ---------- v216: bestaande bestanden naar je map, en de kopieën bij Tijdkompas opruimen ----------
// stand: tellers voor Instellingen → Je eigen opslag. Alleen bestanden in lijsten van je eigen Tijdkompas (jij + gelinkte accounts);
// bestanden in een lijst die iemand anders met je deelt horen bij die lijst (zie de kopie van gedeelde lijsten, fase 3).
// v220: mislukt = [{ naam, reden }] van de laatste ronde (één fout houdt de rest niet tegen); gekopieerd = aantal in die ronde;
// toestemming = { v, doel, sleutel } als Google de map weigerde omdat de sleutel die toestemming mist (dan wachten tot er een
// nieuwe sleutel is: na 'Toestemming geven', of de volgende vernieuwde sleutel).
export const bestandStand = { bezig: false, fout: "", gedeeld: 0, inMap: 0, alleenTijdkompas: 0, opruimbaar: 0, beide: 0, wachtWorker: false, laatst: 0, opgeruimd: 0,
  mislukt: [], gekopieerd: 0, toestemming: null };
const luisteraars = new Set();
export const opBestanden = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });
const gedeeldKlaar = new Set();   // bestand-id's uit gedeelde lijsten die in deze sessie al in je map bleken te staan
const gedeeldeItems = () => [...opslag.d.taken, ...opslag.d.projecten].filter(x => (x.bestanden || []).length && lijstVan(x) && !lijstAlleenFamilie(lijstVan(x)) && !lijstVan(x).opslag);
const eigenItems = () => [...opslag.d.taken, ...opslag.d.projecten].filter(x => (x.bestanden || []).length && lijstAlleenFamilie(lijstVan(x)) && !lijstVan(x)?.opslag);
export function telBestanden() {
  let inMap = 0, alleenTijdkompas = 0, opruimbaar = 0, beide = 0;
  for (const x of eigenItems()) for (const b of x.bestanden) {
    if (!b.map) { alleenTijdkompas++; continue; }
    inMap++;
    if (staatBijTijdkompas(b)) { beide++; if (!kopieBijTijdkompasNodig(x) && b.h) opruimbaar++; }
  }
  Object.assign(bestandStand, { inMap, alleenTijdkompas, opruimbaar, beide });
  return bestandStand;
}
/** Zet bij item x (actueel) het bestand met dit id bij; geeft false als het er niet meer is */
function zetBij(x, id, w) {
  const echt = actueel(x), b = (echt?.bestanden || []).find(y => y.id === id);
  if (!b || !(opslag.d.taken.includes(echt) || opslag.d.projecten.includes(echt))) return false;
  Object.assign(b, w);
  for (const k of Object.keys(w)) if (w[k] === undefined) delete b[k];
  return true;
}
const sleutelVan = (v) => String(verbindingen().find(x => x.id === v?.id)?.token || "").slice(-12);
/** Wacht dit account op toestemming (en is er sindsdien geen nieuwe sleutel)? Dan heeft opnieuw proberen geen zin. */
const wachtOpToestemming = (v) => !!bestandStand.toestemming && bestandStand.toestemming.v === v.id && bestandStand.toestemming.sleutel === sleutelVan(v) && !!sleutelVan(v);
const kort = (e) => String(e?.message || e).replace(/^„[^”]*”:?\s*/, "").slice(0, 300) || "onbekende fout";
let loopt = null;
/**
 * Alles bijwerken (vanzelf na het laden, na wijzigingen en elke paar minuten zolang er iets te doen is; meerdere aanroepen tegelijk
 * worden er één):
 *  1. bestanden die alleen bij Tijdkompas staan → kopie in je map, teruggelezen en vergeleken (de kopie bij Tijdkompas blijft);
 *  2. een bestand dat alleen in je map staat, bij een taak die (nu) op de AI-link van een agent staat → ook een kopie bij
 *     Tijdkompas, anders kan de agent hem niet downloaden.
 * Niets wordt hier weggehaald. v220: een fout bij één bestand houdt de rest niet tegen (aan het eind: bestandStand.mislukt);
 * weigert Google de map omdat de sleutel die toestemming mist (ToestemmingFout), dan stopt het kopiëren naar de map (de rest
 * zou om dezelfde reden mislukken) en komt er één duidelijke melding met de knop Toestemming geven.
 */
export function bestandenBijwerken({ handmatig = false } = {}) {
  if (loopt) return loopt;
  loopt = (async () => {
    const v = mapVoorBestanden();
    if (!v || !cloud.gebruiker || !schilHaak.klaar()) { telBestanden(); return bestandStand; }
    if (!handmatig && wachtOpToestemming(v)) { telBestanden(); return bestandStand; }
    bestandStand.bezig = true; bestandStand.fout = ""; meld();
    const mislukt = [], fout = (b, e, extra = "") => mislukt.push({ naam: String(b.naam || "bestand") + extra, reden: kort(e) });
    let gekopieerd = 0, geweigerd = null;
    try {
      const kanCors = await workerKan("bestand-cors");
      bestandStand.wachtWorker = !kanCors && eigenItems().some(x => x.bestanden.some(b => !b.map));
      for (const x of eigenItems()) for (const b of [...x.bestanden]) {
        if (geweigerd) break;
        try {
          if (!b.map && kanCors) {                             // 1. van Tijdkompas naar je map
            const bytes = await bestandBytes(x, b);
            if (b.grootte && bytes.length !== b.grootte) throw new Error(`„${b.naam}” kwam niet compleet binnen`);
            const m = await naarMapGecontroleerd(v, b.id, b.naam, bytes, b.type);
            if (zetBij(x, b.id, { ...m, kv: true })) { bewaar(); gekopieerd++; }
          } else if (b.map && !staatBijTijdkompas(b) && kopieBijTijdkompasNodig(x) === "AI-agent" && CONFIG.icsProxy) {   // 2. de agent moet erbij
            const bv = verbindingVan(b); if (!bv) continue;
            const bytes = await bestandBytes(x, b);
            const file = typeof File !== "undefined" ? new File([bytes], b.naam, { type: b.type }) : new Blob([bytes], { type: b.type });
            const nieuw = await naarTijdkompas(actueel(x), file, b.naam);
            if (zetBij(x, b.id, { id: nieuw.id, kv: true })) { bewaar(); await bestandIdInMap(bv, b.fid, nieuw.id).catch(() => {}); }
            else await bestandWeg(x.overzicht, x.id, nieuw.id).catch(() => {});
          }
        } catch (e) {
          if (e instanceof VerlopenFout) throw e;
          if (isToestemmingFout(e)) { geweigerd = e; break; }
          fout(b, e);
        }
      }
      // 3. v217: bestanden in lijsten die iemand anders met je deelt → ook een kopie in je map (de taak zelf blijft van de ander:
      //    daar verandert niets; in je map te vinden op bestand-id, zie tijdkompas-gedeeld.json). Eens per sessie per bestand.
      if (kanCors && !geweigerd) for (const x of gedeeldeItems()) for (const b of x.bestanden) {
        if (gedeeldKlaar.has(b.id) || geweigerd) continue;
        try {
          if (!(await zoekBestandInMap(v, b.id))) { await naarMapGecontroleerd(v, b.id, b.naam, await bestandBytes(x, b), b.type); gekopieerd++; }
          gedeeldKlaar.add(b.id);
        } catch (e) { if (e instanceof VerlopenFout) throw e; if (isToestemmingFout(e)) { geweigerd = e; break; } fout(b, e, " (gedeelde lijst)"); }
      }
      bestandStand.gedeeld = gedeeldKlaar.size;
      if (geweigerd) {
        bestandStand.toestemming = { v: v.id, doel: geweigerd.doel, sleutel: geweigerd.sleutel || sleutelVan(v) };
        schil.toestemming[v.id] = geweigerd.doel;
        bestandStand.fout = geweigerd.message;
      } else {
        if (bestandStand.toestemming?.v === v.id) { bestandStand.toestemming = null; if (schil.toestemming[v.id] === "map") delete schil.toestemming[v.id]; }
        bestandStand.fout = mislukt.length ? (mislukt.length === 1 ? `„${mislukt[0].naam}”: ${mislukt[0].reden}` : `${mislukt.length} bestanden niet gekopieerd: ${mislukt.map(m => `„${m.naam}”`).join(", ")}`) : "";
      }
    } catch (e) { bestandStand.fout = e instanceof VerlopenFout ? "de koppeling met je map is verlopen" : isNetwerkFout(e) ? "even geen verbinding" : String(e?.message || e); }
    finally { bestandStand.mislukt = mislukt; bestandStand.gekopieerd = gekopieerd; bestandStand.bezig = false; bestandStand.laatst = Date.now(); telBestanden(); loopt = null; meld(); }
    return bestandStand;
  })();
  return loopt;
}
/** v221: bestanden die volgens de volledigheidscontrole niet (meer) in je map staan, er opnieuw in zetten: uit de kopie bij
 *  Tijdkompas (v223: die eerst, als die er is) of uit je map (ook uit de prullenbak, Google zet het dan terug). Bestanden zonder plek in je map doet bestandenBijwerken.
 *  → { gelukt, mislukt: [{ naam, reden }] }. Haalt nooit iets weg. */
export async function bestandenHerstel(ids) {
  const v = mapVoorBestanden(), gelukt = [], mislukt = [];
  if (!v || !ids?.size) return { gelukt, mislukt };
  for (const x of [...eigenItems(), ...gedeeldeItems()]) for (const b of [...x.bestanden]) {
    if (!ids.has(b.id) || !b.map) continue;
    try {
      const bytes = await bestandBytes(x, b);
      const m = await naarMapGecontroleerd(v, b.id, b.naam, bytes, b.type);
      if (lijstAlleenFamilie(lijstVan(x)) && zetBij(x, b.id, { map: m.map, fid: m.fid, ...(m.web ? { web: m.web } : {}), h: m.h })) bewaar();
      gelukt.push(b.naam);
    } catch (e) {
      if (e instanceof VerlopenFout || isToestemmingFout(e)) throw e;
      mislukt.push({ naam: String(b.naam || "bestand"), reden: kort(e) });
    }
  }
  return { gelukt, mislukt };
}
/** Is er nog iets te doen voor bestandenBijwerken? (bestanden alleen bij Tijdkompas, wachten op de Worker, of iets mislukt) */
export const bestandenTeDoen = () => { telBestanden(); return !!(bestandStand.alleenTijdkompas || bestandStand.wachtWorker || bestandStand.mislukt.length); };
/**
 * v220: vanzelf, zonder klik. Na het laden (zodra alles echt geladen is), na wijzigingen (hooguit eens per minuut) en zolang er
 * nog iets te doen is elke paar minuten opnieuw (een net bijgewerkte Worker of een nieuwe sleutel wordt zo vanzelf opgemerkt).
 * app.js roept start() één keer aan en wijziging() bij elke wijziging. Geeft { wijziging, nu, stop }.
 */
export function bestandenAuto({ na = 60e3, elke = 3 * 60e3, kijk = 15e3, zichtbaar = () => globalThis.document?.visibilityState !== "hidden" } = {}) {
  let timer = null, wanneer = 0, eerste = false, laatsteRonde = 0, zonder = 0;
  // zonder = rondes achter elkaar waarin alleen iets mislukte: dan steeds wat langer wachten (hooguit 8× zo lang)
  const draai = () => { timer = null; wanneer = 0; laatsteRonde = Date.now();
    bestandenBijwerken().then(st => { zonder = st.mislukt.length && !st.gekopieerd ? zonder + 1 : 0; }).catch(() => {}); };
  const straks = (ms) => {
    const t = Date.now() + ms;
    if (timer && wanneer <= t) return;                   // er staat al een eerdere ronde klaar
    clearTimeout(timer); wanneer = t; timer = setTimeout(draai, ms);
  };
  const hartslag = setInterval(() => {
    const v = mapVoorBestanden();
    if (!v || !cloud.gebruiker || !schilHaak.klaar() || bestandStand.bezig) return;
    if (!eerste) { eerste = true; straks(1e3); return; }  // net alles geladen: meteen (niet wachten op een wijziging)
    if (!zichtbaar()) return;
    if (bestandStand.toestemming && !wachtOpToestemming(v)) { straks(1e3); return; }   // nieuwe sleutel (toestemming gegeven?)
    if (Date.now() - laatsteRonde >= elke * 2 ** Math.min(zonder, 3) && bestandenTeDoen()) straks(1e3);
  }, kijk);
  return { wijziging: () => straks(na), nu: () => straks(0), stop: () => { clearInterval(hartslag); clearTimeout(timer); } };
}
/** Mag je de kopieën bij Tijdkompas opruimen? → { mag, waarom, verborgen? }.
 *  v223: zelfde soort poort als het leegmaken van Firestore (leegMag in js/mapbron.js). Op live (tijdkompas.nl, github.io) nooit:
 *  daar is de kopie bij Tijdkompas nog de bron waar bestanden uit gelezen worden (Brendans voorwaarde voor live), en de knop staat
 *  er niet (verborgen). Op de testomgeving alleen met localStorage.tk_testopruimen = "1": test deelt de database met tijdkompas.nl,
 *  dus alleen met een testaccount. Pas na de test met een versie zonder oude bron gaat deze poort op live open. */
export function opruimenMag() {
  if (!isTest) return { mag: false, verborgen: true, waarom: "Nog niet: Tijdkompas opent je bestanden voorlopig uit de kopie bij Tijdkompas; je map is de reserve. Weghalen komt pas na de test van de versie die alles uit je map leest." };
  if (globalThis.localStorage?.getItem("tk_testopruimen") !== "1") return { mag: false, waarom: "Op de testomgeving niet: die deelt je gegevens met tijdkompas.nl, en daar opent Tijdkompas bestanden nog uit de kopie bij Tijdkompas. Alleen met een testaccount (tk_testopruimen)." };
  if (!mapVoorBestanden()) return { mag: false, waarom: "Zet eerst 'Je eigen opslag' aan." };
  if (!schilHaak.klaar()) return { mag: false, waarom: "Nog niet al je gegevens zijn geladen." };
  if (!telBestanden().opruimbaar) return { mag: false, waarom: "Er is niets op te ruimen." };
  return { mag: true, waarom: "" };
}
/**
 * Na akkoord: de kopieën bij Tijdkompas weghalen van bestanden die gecontroleerd in je map staan, in je eigen lijsten, niet bij een
 * AI-agent. Per bestand eerst opnieuw uit je map lezen en met de vingerafdruk (b.h) vergelijken; klopt dat niet, dan blijft de kopie.
 * → { weg, overgeslagen }
 */
export async function kopieenOpruimen() {
  const p = opruimenMag(); if (!p.mag) throw new Error(p.waarom);
  let weg = 0, overgeslagen = 0;
  for (const x of eigenItems()) for (const b of [...x.bestanden]) {
    if (!b.map || !staatBijTijdkompas(b) || !b.h || kopieBijTijdkompasNodig(x)) continue;
    try {
      const v = verbindingVan(b); if (!v) { overgeslagen++; continue; }
      const u = await bestandUitMap(v, b.fid || (await zoekBestandInMap(v, b.id))?.fid);
      if (!u || await inhoudHash(u) !== b.h) { overgeslagen++; continue; }
      await bestandWeg(x.overzicht, x.id, b.id);
      if (zetBij(x, b.id, { kv: false })) { bewaar(); weg++; }
    } catch (e) { if (e instanceof VerlopenFout) throw e; overgeslagen++; }
  }
  bestandStand.opgeruimd += weg; telBestanden(); meld();
  return { weg, overgeslagen };
}

export const grootteTekst = (n) => !n ? "" : n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} kB` : `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
export const bestandIcoon = (type = "") => /^image\//.test(type) ? "🖼️" : /pdf/.test(type) ? "📕" : /presentation|powerpoint/.test(type) ? "📊"
  : /sheet|excel|csv/.test(type) ? "📈" : /word|text|markdown/.test(type) ? "📝" : /^audio\//.test(type) ? "🎵" : /^video\//.test(type) ? "🎬" : /zip/.test(type) ? "🗜️" : "📄";
