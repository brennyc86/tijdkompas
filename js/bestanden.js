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
// v224 (testversie, beleid.bestandenAlleenMap: alleen op test.tijdkompas.nl): bestanden alleen uit je eigen map lezen en openen;
// de kopie bij Tijdkompas alleen nog om naar je map te kopiëren (alleenUitMap, bestandInJeMap). Live blijft v223.
// Toegang tot de kopie bij Tijdkompas regelt Firebase: het doorgeefluik leest de taak met jouw inlog.
import { CONFIG } from "./config.js";
import { idToken, lijstAlleenFamilie, opAiLink, workerKan, cloud } from "./cloud.js";
import { GRENS, veiligBestandId } from "./veilig.js";
import { actueel, bewaar, opslag } from "./data.js";
import { schil, schilVerbindingen, eigenOpslagMag, bestandNaarMap, bestandUitMap, bestandUitMapWeg, zoekBestandInMap, bestandIdInMap, bestandOpFid, schilHaak, dienstNaam, hoofdMap, alleMappen } from "./schil.js";
import { isTest, beleid } from "./omgeving.js";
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
/** De map waar nieuwe bestanden in komen: je eigen map (schil) op dit apparaat, het liefst van het account waarmee je bent ingelogd.
 *  v225: heb je een hoofdopslag gekozen, dan die (ook als dit apparaat er alleen via losse toegang bij kan). */
export function mapVoorBestanden() {
  if (!eigenOpslagMag()) return null;                 // beheerde omgeving (testbv/kantoor): nooit naar een privé-Drive
  return hoofdMap(String(cloud.gebruiker?.email || ""));
}
/** De map (verbinding) waar dit bestand staat, als die op dit apparaat gekoppeld is (v225: ook de hoofdopslag via losse toegang) */
export const verbindingVan = (b) => b?.map ? alleMappen().find(v => v.id === b.map) || null : null;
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
  // v224: opent Tijdkompas bestanden alleen uit je map, dan zonder map ook geen nieuwe bestanden (die zou je niet kunnen openen)
  if (!map && alleenUitMap()) return "Bestanden staan alleen in je eigen map. Zet eerst 'Je eigen opslag' aan (Instellingen → Agenda's & accounts → Je eigen opslag).";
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
  if (!r.ok) { const e = new Error(`„${b.naam}” kon niet worden opgehaald (${r.status})`); e.status = r.status; throw e; }
  return new Uint8Array(await r.arrayBuffer());
}
/** v224: link om de kopie bij Tijdkompas te openen (live, volgorde van v223). De Worker ondertekent ook een link naar een kopie die
 *  al weg is; tot v223 kwam dan pas in het nieuwe tabblad "Bestand bestaat niet (meer)", zonder terugval op je map. Kan de Worker
 *  bestanden aan de app geven (bestand-cors), dan eerst kijken of de kopie er nog is (HEAD, zonder de inhoud); weg → fout, zodat de
 *  app je map opent (wijze.terug). Lukt dat kijken niet (oude Worker, netwerk), dan de link zoals in v223. */
export async function kvOpenLink(x, b, { dl = false } = {}) {
  const url = await bestandLink(x, b.id);
  if (await workerKan("bestand-cors").catch(() => false)) {
    const r = await fetch(url, { method: "HEAD" }).catch(() => null);
    if (r && (r.status === 404 || r.status === 410)) { const e = new Error(`„${b.naam}” staat niet (meer) bij Tijdkompas`); e.status = r.status; throw e; }
  }
  return url + (dl ? "&dl=1" : "");
}
/** Het bestand uit je map lezen (op fid, anders zoeken op bestand-id; ook uit de prullenbak) → Uint8Array of null */
async function uitMap(v, b) {
  let fid = b.fid, u = fid ? await bestandUitMap(v, fid) : null;
  if (!u) { fid = (await zoekBestandInMap(v, b.id))?.fid; u = fid ? await bestandUitMap(v, fid) : null; }
  return u;
}
/** Inhoud om te kopiëren (en op live ook om te tonen) → Uint8Array. v223: eerst de kopie bij Tijdkompas (als die er is), dan je
 *  map als terugval. v224: met alleenUitMap alleen nog om naar (of van) je map te kopiëren; tonen gaat dan via bestandBytes. */
async function leesVoorKopie(x, b) {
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
/** Inhoud van een bestand om te tonen of te downloaden → Uint8Array.
 *  v224 (alleenUitMap, testversie): alleen uit je eigen map; staat het er nog niet, dan eerst erheen kopiëren (bestandInJeMap).
 *  Anders (live): v223, eerst de kopie bij Tijdkompas (als die er is), dan je map als terugval. */
export async function bestandBytes(x, b) {
  if (!alleenUitMap()) return leesVoorKopie(x, b);
  const p = await bestandInJeMap(x, b);
  let u;
  try { u = await bestandUitMap(p.v, p.fid); } catch (e) { throw alsMapFout(e, b, p.v); }
  if (!u) throw prullenbakFout(b, p.v);
  return u;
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
 *  v223: staat er een kopie bij Tijdkompas, dan die (via "kv"); terug = de plek in je map, voor als de kopie niet te openen is.
 *  v224 (alleenUitMap): { via: "jemap", v } (open met bestandInJeMap(x, b): eerst naar je map als het er nog niet staat) of
 *  { via: "", reden, actie }; nooit "kv". x = de taak (eigen lijst of een lijst die iemand met je deelt). */
export function bestandOpenWijze(b, x = null) {
  if (alleenUitMap()) return mapOpenWijze(b, x);
  const m = mapWijze(b);
  if (staatBijTijdkompas(b)) return m ? { via: "kv", terug: m } : { via: "kv" };
  if (m) return m;
  return { via: "", reden: `„${b?.naam || "bestand"}” staat in de map van ${String(b?.map || "").replace(/^\w+:/, "") || "een ander account"}; koppel die map op dit apparaat (Instellingen → Je eigen opslag)` };
}

// ---------- v224: alleen uit je eigen map (testversie) ----------
/**
 * v224 (Brendan, 14 dec 2026: een testversie die bestanden niet meer uit de oude bron leest). Staat beleid.bestandenAlleenMap aan
 * (js/omgeving.js: test aan, live uit), dan leest en opent Tijdkompas een bestand alleen uit je eigen map (Google Drive: Tijdkompas ›
 * Bestanden; OneDrive: Apps › Tijdkompas › Bestanden). De kopie bij Tijdkompas (Workers KV) wordt dan alleen nog gelezen om een
 * bestand naar je map te kopiëren, nooit om het te tonen. Een kopie bij Tijdkompas blijft waar een ander erbij moet (gedeelde lijst,
 * taak op de AI-link); jij opent ook die uit je map. In een beheerde omgeving (geen eigen opslag) nooit.
 */
export const alleenUitMap = () => !!beleid.bestandenAlleenMap && eigenOpslagMag();
/** v224: een bestand is niet uit je map te openen. actie = wat je kunt doen: "toestemming" (Google: één keer opnieuw toestemming
 *  geven; verbinding + doel), "koppelen" (Instellingen → Je eigen opslag), "prullenbak" (zelf terugzetten; prullenbak = link als
 *  die er is), "" (straks opnieuw proberen) */
export class MapBestandFout extends Error {
  constructor(tekst, { actie = "", v = null, doel = "map", prullenbak = "" } = {}) {
    super(tekst); this.name = "MapBestandFout"; this.actie = actie; this.verbinding = v; this.doel = doel; this.prullenbak = prullenbak;
  }
}
const PRULLENBAK = { google: "https://drive.google.com/drive/trash" };
const korteDienst = (v) => v?.soort === "ms" ? "OneDrive" : "Google Drive";
const plekNaam = (v) => v?.soort === "ms" ? "OneDrive (Apps › Tijdkompas › Bestanden)" : "Google Drive (map Tijdkompas › Bestanden)";
const prullenbakFout = (b, v) => new MapBestandFout(`„${b?.naam || "bestand"}” staat niet (meer) in je ${plekNaam(v)}, en er is geen kopie om het terug te zetten. Kijk in de prullenbak van ${korteDienst(v)}, zet het daar terug en open het opnieuw.`,
  { actie: "prullenbak", v, prullenbak: PRULLENBAK[v?.soort] || "" });
/** Een fout bij je map → MapBestandFout met wat er mis is en wat je kunt doen */
function alsMapFout(e, b, v) {
  if (e instanceof MapBestandFout) return e;
  const naam = `„${b?.naam || "bestand"}”`;
  if (isToestemmingFout(e) && v?.id) schil.toestemming[v.id] = e.doel || "map";   // dan staat de knop ook in Instellingen → Je eigen opslag
  if (isToestemmingFout(e)) return new MapBestandFout(`${naam} kan niet uit je map worden geopend: Google gaf Tijdkompas geen toegang (meer) tot je map Tijdkompas van ${v?.email || "dit account"}. Geef één keer opnieuw toestemming (Instellingen → Agenda's & accounts → Je eigen opslag → Toestemming geven).`,
    { actie: "toestemming", v, doel: e.doel || "map" });
  if (e instanceof VerlopenFout) return new MapBestandFout(`${naam} kan niet uit je map worden geopend: de koppeling met je ${korteDienst(v)}${v?.email ? ` (${v.email})` : ""} is verlopen. Koppel hem opnieuw: Instellingen → Agenda's & accounts → Je eigen opslag.`, { actie: "koppelen", v });
  if (isNetwerkFout(e)) return new MapBestandFout(`${naam} kan nu niet uit je map worden geopend: ${korteDienst(v)} is even niet bereikbaar (geen internet?). Probeer het zo opnieuw.`, { v });
  return new MapBestandFout(`${naam} kan niet uit je map worden geopend: ${kort(e)}`, { v });
}
const eigenLijst = (x) => !x || lijstAlleenFamilie(lijstVan(x));
/** v224: uit welke map open je dit bestand? → { via: "jemap", v } of { via: "", reden, actie } */
function mapOpenWijze(b, x) {
  const naam = `„${b?.naam || "bestand"}”`, vb = verbindingVan(b);
  if (vb) return { via: "jemap", v: vb };
  // in de map van een ander account van jezelf (bijv. een werkaccount) dat hier niet gekoppeld is: niet naar deze map kopiëren
  if (b?.map && eigenLijst(x)) return { via: "", actie: "koppelen", reden: `${naam} staat in de map van ${String(b.map).replace(/^\w+:/, "")}; koppel die map op dit apparaat (Instellingen → Agenda's & accounts → Je eigen opslag)` };
  const v = mapVoorBestanden();
  if (!v) return { via: "", actie: "koppelen", reden: `${naam} opent alleen uit je eigen map, en op dit apparaat is nog geen map gekoppeld. Zet 'Je eigen opslag' aan (Instellingen → Agenda's & accounts → Je eigen opslag); daarna zet Tijdkompas het bestand erin.` };
  return { via: "jemap", v };   // nog niet in je map (alleen bij Tijdkompas, of uit een lijst van een ander): eerst erheen kopiëren
}
const inMapMemo = new Map();   // "verbinding|bestand-id" → fid in die map (deze sessie; zoeken op bestand-id loopt bij Google even achter)
const bezigMet = new Map();    // "verbinding|bestand-id" → Promise: nooit twee kopieën tegelijk van hetzelfde bestand naar dezelfde map
function eenKeer(sleutel, f) {
  if (bezigMet.has(sleutel)) return bezigMet.get(sleutel);
  const p = (async () => f())().finally(() => bezigMet.delete(sleutel));
  bezigMet.set(sleutel, p);
  return p;
}
/**
 * v224: zorg dat dit bestand in je eigen map staat en geef de plek → { v, fid, web, gekopieerd, bron } (bron: "kv" | "prullenbak").
 *  1. de map: waar het bestand volgens de taak staat (als die hier gekoppeld is), anders je eigen map (bestand dat nog alleen bij
 *     Tijdkompas staat, of uit een lijst die iemand met je deelt);
 *  2. staat het daar (op fid: direct; anders op bestand-id), niet in de prullenbak → klaar; er wordt niets gekopieerd of uit de
 *     kopie bij Tijdkompas gelezen;
 *  3. anders eerst erheen kopiëren: uit de kopie bij Tijdkompas (alleen om te kopiëren), of uit de prullenbak van je map (Google;
 *     het staat daarna weer gewoon in je map), teruggelezen en vergeleken. In je eigen lijsten komt de plek in de taak; bij een
 *     lijst van een ander verandert er aan de taak niets (zoals bij het kopiëren van gedeelde lijsten, v217);
 *  4. lukt het niet → MapBestandFout met wat er mis is en wat je kunt doen.
 */
export async function bestandInJeMap(x, b) {
  const w = mapOpenWijze(b, x);
  if (!w.via) throw new MapBestandFout(w.reden, { actie: w.actie });
  const v = w.v, sleutel = v.id + "|" + b.id, eigen = eigenLijst(x) && (!b.map || b.map === v.id);
  try {
    let er = null, weg = null;
    const fid = (b.map === v.id && b.fid) || inMapMemo.get(sleutel);
    if (fid) { const f = await bestandOpFid(v, fid); if (f && !f.trashed) er = f; else if (f) weg = f; }
    if (!er) { const z = await zoekBestandInMap(v, b.id); if (z && !z.trashed) er = z; else if (z && !weg) weg = z; }
    if (er) {
      inMapMemo.set(sleutel, er.fid);
      if (eigen && b.map === v.id && b.fid !== er.fid && zetBij(x, b.id, { fid: er.fid, ...(er.web ? { web: er.web } : {}) })) bewaar();
      return { v, fid: er.fid, web: er.web || (b.map === v.id ? b.web || "" : ""), gekopieerd: false, bron: "" };
    }
    // de hele map Tijdkompas staat in de prullenbak (Google): niet losse bestanden eruit halen, eerst de map terug
    if (weg && v.soort === "google" && schil.prullenbak[v.id])
      throw new MapBestandFout(`„${b.naam}” staat in je oude map Tijdkompas, en die staat in de prullenbak van Google Drive. Zet de map terug: Instellingen → Agenda's & accounts → Je eigen opslag → Oude map terugzetten.`, { actie: "koppelen", v });
    // niet (meer) in je map: eerst erheen kopiëren
    const m = await eenKeer(sleutel, async () => {
      let bytes = null, bron = "", kvFout = null;
      if (staatBijTijdkompas(b) && CONFIG.icsProxy) {
        try {
          bytes = await uitTijdkompas(x, b); bron = "kv";
          if (b.grootte && bytes.length !== b.grootte) throw new Error(`„${b.naam}” kwam niet compleet binnen`);
        } catch (e) { bytes = null; kvFout = e; }
      }
      if (!bytes && weg) { bytes = await bestandUitMap(v, weg.fid); bron = "prullenbak"; }
      if (!bytes) {
        if (kvFout && kvFout.status !== 404 && kvFout.status !== 410)
          throw new MapBestandFout(`„${b.naam}” staat nog niet in je ${plekNaam(v)}, en kopiëren lukte nu niet: ${kort(kvFout)}. Tijdkompas probeert het vanzelf opnieuw; probeer het straks nog eens.`, { v });
        throw prullenbakFout(b, v);
      }
      return { ...(await naarMapGecontroleerd(v, b.id, b.naam, bytes, b.type)), bron };
    });
    inMapMemo.set(sleutel, m.fid);
    if (eigen && zetBij(x, b.id, { map: m.map, fid: m.fid, ...(m.web ? { web: m.web } : {}), h: m.h, ...(b.map ? {} : { kv: true }) })) bewaar();
    return { v, fid: m.fid, web: m.web || "", gekopieerd: true, bron: m.bron || "kv" };
  } catch (e) { throw alsMapFout(e, b, v); }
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
          const nu = (actueel(x)?.bestanden || []).find(y => y.id === b.id) || b;   // v224: misschien net bij het openen gekopieerd
          if (!nu.map && kanCors) {                            // 1. van Tijdkompas naar je map
            const m = await eenKeer(v.id + "|" + b.id, async () => {
              const bytes = await leesVoorKopie(x, b);
              if (b.grootte && bytes.length !== b.grootte) throw new Error(`„${b.naam}” kwam niet compleet binnen`);
              return naarMapGecontroleerd(v, b.id, b.naam, bytes, b.type);
            });
            inMapMemo.set(v.id + "|" + b.id, m.fid);
            if (zetBij(x, b.id, { map: m.map, fid: m.fid, ...(m.web ? { web: m.web } : {}), h: m.h, kv: true })) { bewaar(); gekopieerd++; }
          } else if (b.map && !staatBijTijdkompas(b) && kopieBijTijdkompasNodig(x) === "AI-agent" && CONFIG.icsProxy) {   // 2. de agent moet erbij
            const bv = verbindingVan(b); if (!bv) continue;
            const bytes = await leesVoorKopie(x, b);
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
          const sl = v.id + "|" + b.id;
          if (!inMapMemo.has(sl) && !(await zoekBestandInMap(v, b.id))) {
            const m = await eenKeer(sl, async () => naarMapGecontroleerd(v, b.id, b.naam, await leesVoorKopie(x, b), b.type));
            inMapMemo.set(sl, m.fid); gekopieerd++;
          }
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
      // om te kopiëren: ook uit de kopie bij Tijdkompas (v224: ook met alleenUitMap); nooit tegelijk met openen hetzelfde bestand
      const m = await eenKeer(v.id + "|" + b.id, async () => naarMapGecontroleerd(v, b.id, b.naam, await leesVoorKopie(x, b), b.type));
      inMapMemo.set(v.id + "|" + b.id, m.fid);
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

// ---------- v225: verhuizen van je hoofdopslag (Google Drive ↔ OneDrive) ----------
/**
 * Elk bestand bij je taken (eigen lijsten én lijsten die iemand met je deelt) in de map naar zetten, teruggelezen en vergeleken
 * (SHA-256). Verandert NIETS aan je taken en niets op de oude plek: geeft het plan terug (voor je eigen lijsten de nieuwe plek
 * van elk bestand), dat profiel.js pas toepast als alles op de nieuwe plek gecontroleerd is (bestandenPlanToepassen).
 * Staat een bestand er al (zelfde id, zelfde inhoud), dan wordt het overgeslagen: zo kan een verhuizing die halverwege stopte
 * later gewoon verder. Lezen: uit de map waar het staat, anders uit een andere map op dit apparaat (ook de prullenbak van Google),
 * anders uit de kopie bij Tijdkompas. Is een bestand nergens te vinden, dan stopt het verhuizen met een duidelijke melding.
 * → { plan: [{ item, bid, eigen, map, fid, web, h, kv }], n, al, gekopieerd }
 */
export async function bestandenNaarMap(naar, { voortgang = () => {} } = {}) {
  const alle = [...eigenItems(), ...gedeeldeItems()].flatMap(x => x.bestanden.map(b => [x, b]));
  const plan = [], mislukt = [];
  let i = 0, al = 0, gekopieerd = 0;
  for (const [x, b] of alle) {
    voortgang({ stap: "bestanden", i: ++i, n: alle.length, naam: b.naam });
    try {
      let m = null;
      const z = await zoekBestandInMap(naar, b.id);
      if (z && !z.trashed) {
        const u = await bestandUitMap(naar, z.fid);
        const h = u ? await inhoudHash(u) : "";
        if (u && (b.h ? h === b.h : (!b.grootte || u.length === b.grootte))) { m = { map: naar.id, fid: z.fid, ...(z.web ? { web: z.web } : {}), h }; al++; }
      }
      if (!m) {
        const bytes = await leesVoorVerhuizen(x, b, naar);
        m = await naarMapGecontroleerd(naar, b.id, b.naam, bytes, b.type || BESTAND_TYPES[extVan(b.naam)] || "application/octet-stream");
        gekopieerd++;
      }
      plan.push({ item: x.id, bid: b.id, eigen: eigenLijst(x), ...m, kv: b.map ? undefined : true });
    } catch (e) {
      if (e instanceof VerlopenFout || isNetwerkFout(e) || isToestemmingFout(e)) throw e;   // de rest zou om dezelfde reden mislukken
      mislukt.push({ naam: b.naam, reden: kort(e) });
    }
  }
  if (mislukt.length) {
    const e = new Error(`${mislukt.length} ${mislukt.length === 1 ? "bestand kon" : "bestanden konden"} niet naar de nieuwe plek: ${mislukt.slice(0, 5).map(m => `„${m.naam}” (${m.reden})`).join("; ")}${mislukt.length > 5 ? "; …" : ""}`);
    e.mislukt = mislukt; throw e;
  }
  return { plan, n: alle.length, al, gekopieerd };
}
/** Een bestand lezen om te verhuizen: waar het staat, anders in een andere map op dit apparaat, anders de kopie bij Tijdkompas.
 *  Liefst de versie die klopt met de vingerafdruk (h) in de taak; anders de eerste die te lezen is. */
async function leesVoorVerhuizen(x, b, naar) {
  const kandidaten = [];
  const vb = verbindingVan(b);
  if (vb && vb.id !== naar.id) kandidaten.push(async () => uitMap(vb, b));
  for (const v of alleMappen().filter(v => v.id !== naar.id && v.id !== vb?.id))
    kandidaten.push(async () => { const z = await zoekBestandInMap(v, b.id); return z ? bestandUitMap(v, z.fid) : null; });
  if (staatBijTijdkompas(b) && CONFIG.icsProxy) kandidaten.push(async () => uitTijdkompas(x, b));
  let eerste = null, fout = null;
  for (const k of kandidaten) {
    let u = null;
    try { u = await k(); } catch (e) { if (e instanceof VerlopenFout || isToestemmingFout(e)) throw e; fout = e; continue; }
    if (!u?.length) continue;
    if (!b.h || await inhoudHash(u) === b.h) return u;
    eerste ||= u;
  }
  if (eerste) return eerste;
  throw fout && !(fout.status === 404 || fout.status === 410) ? fout : new Error("nergens te vinden (ook niet op de oude plek of bij Tijdkompas); zet het terug uit de prullenbak, of haal het weg bij de taak");
}
/** Na de controle: bij je eigen lijsten staat elk bestand voortaan op de nieuwe plek (de oude plek blijft ongewijzigd) */
export function bestandenPlanToepassen(plan) {
  let n = 0;
  for (const p of plan || []) {
    if (!p.eigen) continue;   // lijst van een ander: de taak blijft van hem; jouw kopie staat in je map (op bestand-id te vinden)
    const x = [...opslag.d.taken, ...opslag.d.projecten].find(y => y.id === p.item);
    if (x && zetBij(x, p.bid, { map: p.map, fid: p.fid, web: p.web, h: p.h, ...(p.kv ? { kv: true } : {}) })) n++;
  }
  if (n) bewaar();
  return n;
}
