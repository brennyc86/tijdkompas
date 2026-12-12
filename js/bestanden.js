// Tijdkompas — bestanden bij taken (schets, sjabloon, resultaat van een agent).
// Het bestand zelf staat in Cloudflare Workers KV achter het doorgeefluik (worker/agenda-doorgeef.js, "Bestanden bij taken");
// in het taakdocument staan alleen de gegevens (veld 'bestanden': id, naam, grootte, type, van, door, tijd).
// Toegang regelt Firebase: het doorgeefluik leest de taak met jouw inlog. Wie de taak niet kan zien, kan er ook niets mee.
import { CONFIG } from "./config.js";
import { idToken } from "./cloud.js";
import { GRENS, veiligBestandId } from "./veilig.js";
import { actueel, bewaar, opslag } from "./data.js";

export const BESTAND_MAX = 20 * 1000 * 1000;   // KV: hooguit 25 MiB per waarde; wij houden marge
// Zelfde lijst als BESTAND_TYPES in het doorgeefluik (geen html, svg of programma's)
export const BESTAND_EXT = ["pdf", "png", "jpg", "jpeg", "gif", "webp", "heic", "txt", "md", "csv", "json", "zip", "docx", "dotx", "xlsx", "xltx",
  "pptx", "potx", "doc", "xls", "ppt", "odt", "ods", "odp", "mp3", "m4a", "wav", "mp4", "mov"];
export const bestandAccept = BESTAND_EXT.map(e => "." + e).join(",");
const extVan = (naam) => (String(naam || "").match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || "").toLowerCase();

/** Kan dit item bestanden krijgen? → "" (ja) of de reden waarom niet */
export function bestandenKunnen(x, { ingelogd, lijst }) {
  if (!CONFIG.icsProxy) return "Bestanden werken alleen met het doorgeefluik.";
  if (!ingelogd) return "Log in om bestanden toe te voegen; ze staan dan in je Tijdkompas-cloud.";
  if (!lijst || lijst.opslag) return "Deze lijst staat in je eigen Drive/OneDrive; bestanden kunnen alleen bij lijsten in de Tijdkompas-cloud.";
  if ((x?.bestanden || []).length >= GRENS.bestanden) return `Hooguit ${GRENS.bestanden} bestanden per taak.`;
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
/** Eén bestand uploaden bij item x (in lijst x.overzicht) → gegevens voor x.bestanden */
export async function bestandUpload(x, file) {
  const naam = bestandsnaam(file);
  if (!BESTAND_EXT.includes(extVan(naam))) throw new Error(`„${naam}”: dit soort bestand kan niet (wel: ${BESTAND_EXT.join(", ")})`);
  if (file.size > BESTAND_MAX) throw new Error(`„${naam}” is te groot (hooguit 20 MB)`);
  if (!file.size) throw new Error(`„${naam}” is leeg`);
  const t = await token();
  const q = new URLSearchParams({ lijst: x.overzicht, taak: x.id, naam });
  const j = await vraag(`/bestand?${q}`, { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": file.type || "application/octet-stream" }, body: file });
  if (!veiligBestandId(j.bestand?.id)) throw new Error("Onverwacht antwoord van het doorgeefluik");
  return { ...j.bestand, van: "ik", door: "" };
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
        bestandWeg(echt.overzicht, echt.id, b.id).catch(() => {});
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

/** Tijdelijke downloadlink (1 uur) voor een bestand bij item x */
export async function bestandLink(x, id) {
  const j = await vraag("/bestand/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await token(), lijst: x.overzicht, taak: x.id, id }) });
  if (!/^https:\/\//.test(String(j.url || "")) || !String(j.url).startsWith(CONFIG.icsProxy + "/bestand/")) throw new Error("Onverwacht antwoord van het doorgeefluik");
  return j.url;
}
/** Bestand uit de bucket halen (lijst + taak-id: ook voor een taak die net is weggegooid) */
export async function bestandWeg(lijst, taak, id) {
  return vraag("/bestand/weg", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await token(), lijst, taak, id }) });
}
export const grootteTekst = (n) => !n ? "" : n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} kB` : `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
export const bestandIcoon = (type = "") => /^image\//.test(type) ? "🖼️" : /pdf/.test(type) ? "📕" : /presentation|powerpoint/.test(type) ? "📊"
  : /sheet|excel|csv/.test(type) ? "📈" : /word|text|markdown/.test(type) ? "📝" : /^audio\//.test(type) ? "🎵" : /^video\//.test(type) ? "🎬" : /zip/.test(type) ? "🗜️" : "📄";
