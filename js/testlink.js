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
/** v174: een link naar de live-versie van Tijdkompas is geen testomgeving. Telt dus niet als testlink, anders krijg je onterecht
 *  '🚀 Goedkeuren en live zetten'. v192: test.tijdkompas.nl en testbv.tijdkompas.nl zijn wél testomgevingen (exacte hostnamen hieronder). */
export function isTijdkompas(u) {
  try {
    const p = new URL(u), h = p.hostname.toLowerCase();
    // v178: ook het eigen domein (tijdkompas.nl, met of zonder www), daar staat de app in de root
    return (h === "brennyc86.github.io" && /^\/tijdkompas(\/|$)/i.test(p.pathname)) || h === "tijdkompas.nl" || h === "www.tijdkompas.nl";
  } catch { return false; }
}
/** Laatste testlink in een stuk tekst (of "") */
export function testlinkUitTekst(tekst) {
  let uit = "";
  for (const m of String(tekst || "").matchAll(PATROON)) { const u = veiligeTestlink(m[1]); if (u && !isTijdkompas(u)) uit = u; }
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
/** Sites die zich (vrijwel) nooit in een frame laten tonen (X-Frame-Options / frame-ancestors) of een inlog nodig hebben:
 *  dan meteen apart openen. v173: ook de eigen sites met inlog (WordPress e.d.): in een frame van een andere site stuurt de browser
 *  de inlog-cookies niet mee, dus je ziet daar een inlog- of foutpagina in plaats van wat er gebeurd is. */
const NIET_INSLUITBAAR = ["tijdkompas.nl", "autiuit.nl", "koster.cc", "brendan.koster.cc", "wordpress.com", "wp.com", "github.com", "gitlab.com", "bitbucket.org", "google.com", "accounts.google.com", "docs.google.com", "drive.google.com",
  "microsoft.com", "live.com", "office.com", "sharepoint.com", "onedrive.live.com", "1drv.ms", "figma.com", "notion.so", "x.com", "twitter.com",
  "facebook.com", "instagram.com", "linkedin.com", "youtube.com", "apple.com", "icloud.com", "dropbox.com", "chatgpt.com", "claude.ai"];
/** Een adres dat op een app of inlog lijkt: een zoekvraag (?aut=…&a=…; niet ?v=2 of utm_… om de cache te omzeilen), of een pad als /wp-admin, /login, /account, /dashboard, /beheer… */
const APPPAD = /(^|\/)(wp-admin|wp-login(\.php)?|admin|login|inloggen|log-in|signin|sign-in|account|mijn|my|dashboard|beheer|portal|app|auth|oauth|sso)(\/|$|\.)/i;
export function lijktApp(u) {
  try { const p = new URL(u); return [...p.searchParams.keys()].some(k => !/^(utm_.*|fbclid|gclid|v|ver|versie|version|t|cb|cache|nocache|_)$/i.test(k)) || APPPAD.test(p.pathname); } catch { return true; }
}
/** Kan de testomgeving in het bekijk-tabblad (frame)? Niet bij sites die dat weigeren of een inlog nodig hebben, en niet bij
 *  adressen die op een app/inlog lijken: die openen direct in een eigen tabblad (daar ben je wél ingelogd). */
export function insluitbaar(u) {
  try { const h = new URL(u).hostname.toLowerCase(); return !NIET_INSLUITBAAR.some(d => h === d || h.endsWith("." + d)) && !lijktApp(u); } catch { return false; }
}
