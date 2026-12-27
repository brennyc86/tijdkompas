// Tijdkompas — "Goedkeuren en promoten" (v253) voor software met versies (zoals BKOS).
// Een agent meldt een betaversie (bijv. 0.2.261227.4) en de eigenaar wil soms meerdere kleine aanpassingen samen tot een nieuwe
// stabiele versie promoten. Net als bij de testlink staat de huidige stabiele versie gewoon in de tekst van de agent (een regel
// "Stabiele versie: 0.2.5" of "stabiel blijft 0.2.5"): geen nieuw veld in de Worker of Firestore nodig, en een oud apparaat kan
// hem niet kwijtraken.

// "Stabiele versie: 0.2.5", "stabiele_versie: 0.2.5", "stabiel blijft v0.2.5", "stabiel is 0.2.5", "stable: 0.2.5"
// Alleen precies drie delen (een betaversie 0.2.261227.4 telt niet als stabiel).
const STABIEL = /(?:stabiele[ _-]?versie|stabiel|stable(?:[ _-]?version)?)\s*(?:blijft|is|=|:)?\s*["']?v?(\d{1,4})\.(\d{1,4})\.(\d{1,6})(?![.\d])/gi;
const VERSIE = /\b\d{1,4}\.\d{1,4}\.\d{1,6}(?:\.\d+)?\b/;

/** Alle tekst bij een taak die iets over versies kan zeggen: titel, omschrijving, en wat de agent schreef (nieuwste eerst) */
function bronnen(x) {
  const ai = x?.ai || {};
  const vanAgent = [...(ai.log || []).filter(l => l && l.door && l.door !== "jij"), ...(ai.chat || []).filter(m => m && m.van === "ai")]
    .sort((a, b) => String(b.t || "").localeCompare(String(a.t || ""))).map(b => String(b.tekst || ""));
  return [...vanAgent, String(x?.omschrijving || ""), String(x?.titel || "")];
}
/** Laatste stabiele versie in een stuk tekst ("" als die er niet is) */
export function stabielUitTekst(t) {
  let uit = "";
  for (const m of String(t || "").matchAll(STABIEL)) uit = `${+m[1]}.${+m[2]}.${+m[3]}`;
  return uit;
}
/** De huidige stabiele versie van deze taak: de nieuwste melding van de agent wint, daarna omschrijving en titel */
export function stabieleVersie(x) {
  for (const t of bronnen(x)) { const v = stabielUitTekst(t); if (v) return v; }
  return "";
}
/** Volgende patch, minor en major ([] als v geen x.y.z is) */
export function volgendeVersies(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || "").trim()); if (!m) return [];
  const [a, b, c] = [+m[1], +m[2], +m[3]];
  return [`${a}.${b}.${c + 1}`, `${a}.${b + 1}.0`, `${a + 1}.0.0`];
}
/** Mag een zelf getypt versienummer? (1.2.3, eventueel met een vierde deel of -achtervoegsel; geen spaties of rare tekens) */
export function geldigeVersie(v) {
  return /^v?\d{1,4}(\.\d{1,6}){1,3}(-[0-9A-Za-z.]{1,20})?$/.test(String(v || "").trim());
}
/** Software met versies? Regel: er is een stabiele versie gemeld, óf de taak of een (hoofd)project heet BKOS, óf de tekst noemt
 *  een betaversie (het woord beta/bèta samen met een versienummer x.y.z). Alleen een getal als 5.222.103.179 (IP-adres) is dus niet genoeg. */
export function heeftVersies(x, projectTitels = []) {
  if (stabieleVersie(x)) return true;
  if ([String(x?.titel || ""), ...projectTitels].some(t => /\bbkos\b/i.test(t))) return true;
  return bronnen(x).some(t => /\bb[eè]ta\b/i.test(t) && VERSIE.test(t));
}
