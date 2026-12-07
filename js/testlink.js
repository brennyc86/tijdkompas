// Tijdkompas — de testlink van een AI-taak (v166).
// Zet een agent zijn werk eerst in een testomgeving met een openbare link, dan zet hij in zijn toelichting ('tekst') of bericht
// een regel "Testlink: https://…". Tijdkompas haalt die link uit het logboek/gesprek van de taak; er is dus geen nieuw veld
// in het doorgeefluik of de Firestore-regels nodig, en een oud apparaat kan hem niet kwijtraken (hij staat in de tekst).
// Gebruikt door app.js (knop "Bekijken en testen") en bekijk.js (het bekijk-tabblad).

const PATROON = /(?:test-?link|test-?omgeving|bekijk(?:en)?(?: en testen)?)\s*[:=]\s*(https:\/\/[^\s<>"'`]+)/gi;

/** Alleen https, zonder inloggegevens in de link; leeg als het niet deugt */
export function veiligeTestlink(u) {
  try {
    const p = new URL(String(u ?? "").replace(/[.,;:!?)\]]+$/, ""));
    return p.protocol === "https:" && !p.username && !p.password && p.hostname.includes(".") ? p.href : "";
  } catch { return ""; }
}
/** Laatste testlink in een stuk tekst (of "") */
export function testlinkUitTekst(tekst) {
  let uit = "";
  for (const m of String(tekst || "").matchAll(PATROON)) uit = veiligeTestlink(m[1]) || uit;
  return uit;
}
/** De nieuwste testlink die de agent bij deze taak meldde (logboek en gesprek, alleen wat van de agent komt) */
export function testlinkVan(x) {
  const ai = x?.ai || {};
  const bronnen = [...(ai.log || []).filter(l => l && l.door && l.door !== "jij"), ...(ai.chat || []).filter(m => m && m.van === "ai")]
    .sort((a, b) => String(b.t || "").localeCompare(String(a.t || "")));
  for (const b of bronnen) { const u = testlinkUitTekst(b.tekst); if (u) return u; }
  return "";
}
/** Sites die zich (vrijwel) nooit in een frame laten tonen (X-Frame-Options / frame-ancestors): dan meteen apart openen */
const NIET_INSLUITBAAR = ["github.com", "gitlab.com", "bitbucket.org", "google.com", "accounts.google.com", "docs.google.com", "drive.google.com",
  "microsoft.com", "live.com", "office.com", "sharepoint.com", "onedrive.live.com", "1drv.ms", "figma.com", "notion.so", "x.com", "twitter.com",
  "facebook.com", "instagram.com", "linkedin.com", "youtube.com", "apple.com", "icloud.com", "dropbox.com", "chatgpt.com", "claude.ai"];
export function insluitbaar(u) {
  try { const h = new URL(u).hostname.toLowerCase(); return !NIET_INSLUITBAAR.some(d => h === d || h.endsWith("." + d)); } catch { return false; }
}
