// Tijdkompas — bestanden bij taken (schets, sjabloon, resultaat van een agent).
// Het bestand zelf staat in Cloudflare Workers KV achter het doorgeefluik (worker/agenda-doorgeef.js, "Bestanden bij taken");
// in het taakdocument staan alleen de gegevens (veld 'bestanden': id, naam, grootte, type, van, door, tijd).
// Toegang regelt Firebase: het doorgeefluik leest de taak met jouw inlog. Wie de taak niet kan zien, kan er ook niets mee.
import { CONFIG } from "./config.js";
import { idToken } from "./cloud.js";
import { GRENS, veiligBestandId } from "./veilig.js";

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
/** Eén bestand uploaden bij item x (in lijst x.overzicht) → gegevens voor x.bestanden */
export async function bestandUpload(x, file) {
  const naam = String(file?.name || "").trim() || "foto.jpg";
  if (!BESTAND_EXT.includes(extVan(naam))) throw new Error(`„${naam}”: dit soort bestand kan niet (wel: ${BESTAND_EXT.join(", ")})`);
  if (file.size > BESTAND_MAX) throw new Error(`„${naam}” is te groot (hooguit 20 MB)`);
  if (!file.size) throw new Error(`„${naam}” is leeg`);
  const t = await token();
  const q = new URLSearchParams({ lijst: x.overzicht, taak: x.id, naam });
  const j = await vraag(`/bestand?${q}`, { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": file.type || "application/octet-stream" }, body: file });
  if (!veiligBestandId(j.bestand?.id)) throw new Error("Onverwacht antwoord van het doorgeefluik");
  return { ...j.bestand, van: "ik", door: "" };
}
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
