// Tijdkompas — hoe je Tijdkompas gebruikt (modus) en wat het in je browser mag bewaren (cookie-/opslagkeuze), v182.
//
// Modus (per browser; Demo per tabblad):
//   cloud   je logt in (Google/Microsoft/e-mail); je planning staat in je account, deze browser heeft een kopie (tijdkompas_v1)
//   lokaal  alleen in deze browser (tijdkompas_lokaal), nooit naar de cloud: Firebase wordt niet eens geladen
//   demo    voorbeelddata in dit tabblad (sessionStorage tijdkompas_demo); niets blijft bewaard, niets gaat naar buiten
// Elke modus heeft eigen sleutels voor gegevens, koppelingen en herstelpunten, zodat lokaal, demo en je account nooit door
// elkaar lopen (sfx).
//
// Opslag: elk ding dat Tijdkompas (of een inlogdienst die het gebruikt) in je browser bewaart staat hieronder in ITEMS, met
// wat het concreet doet. Noodzakelijke dingen staan altijd aan; de rest per groep of los aan/uit. Sommige dingen hebben een
// ander nodig (vereist): aanzetten trekt dat mee aan, uitzetten zet wat ervan afhangt mee uit (met een kleine melding).
// Wat uit staat wordt echt niet bewaard: setItem, indexedDB.open en caches.open worden hier bewaakt (installeer()).
// Geen DOM; de schermen staan in welkom.js.

// ---------- modus ----------
const lees = (opslag, k) => { try { return opslag?.getItem(k) ?? null; } catch { return null; } };
export function leesModus() {
  if (lees(globalThis.sessionStorage, "tk_modus") === "demo") return "demo";
  if (lees(globalThis.localStorage, "tk_modus") === "lokaal") return "lokaal";
  return "cloud";
}
export const modus = leesModus();
/** Achtervoegsel voor sleutels die per modus apart moeten (koppelingen, schijf, herstelpunten) */
export const sfx = modus === "cloud" ? "" : "_" + modus;
export const DATASLEUTEL = { cloud: "tijdkompas_v1", lokaal: "tijdkompas_lokaal", demo: "tijdkompas_demo" }[modus];
/** Andere modus kiezen: onthouden en de pagina opnieuw openen (een schone start; nooit gegevens meenemen) */
export function kiesModus(m, { herlaad = true, hash = "#vandaag" } = {}) {
  try {
    if (m === "demo") sessionStorage.setItem("tk_modus", "demo");
    else { sessionStorage.removeItem("tk_modus"); sessionStorage.removeItem("tijdkompas_demo"); }
    if (m === "lokaal") localStorage.setItem("tk_modus", "lokaal");
    else if (m === "cloud") localStorage.removeItem("tk_modus");
  } catch {}
  if (herlaad) { try { history.replaceState(null, "", location.pathname + location.search + hash); } catch {} location.reload(); }
}

// ---------- wat er bewaard wordt ----------
export const GROEPEN = [
  { id: "nodig", naam: "Noodzakelijk", vast: true,
    uitleg: "Zonder dit werkt Tijdkompas niet. Het blijft in je eigen browser en gaat nergens heen." },
  { id: "inlog", naam: "Inloggen en beveiliging",
    uitleg: "Om in te loggen met Google (of Microsoft/e-mail) en ingelogd te blijven. Zonder dit kun je Tijdkompas alleen Lokaal of als Demo gebruiken." },
  { id: "sync", naam: "Synchronisatie met je account",
    uitleg: "Een kopie van je account-planning in deze browser, zodat Tijdkompas snel opent en ook offline werkt. Nodig om in te loggen." },
  { id: "herstel", naam: "Herstelpunten",
    uitleg: "Reservekopieën op dit apparaat, zodat je verdwenen projecten of een gesloten lijst kunt terughalen." },
  { id: "koppel", naam: "Koppelingen met agenda's en takenlijsten",
    uitleg: "Om je Google- of Microsoft-agenda, takenlijst of Drive/OneDrive aan Tijdkompas te koppelen." },
  { id: "cache", naam: "Sneller laden",
    uitleg: "Tijdelijk onthouden wat Tijdkompas bij andere diensten opvroeg (reistijden, adressen, prijzen), zodat het niet steeds opnieuw hoeft." },
  { id: "voorkeur", naam: "Voorkeuren",
    uitleg: "Hoe jij Tijdkompas op dit apparaat hebt ingesteld (thema, filters, voorleesstem). Uit = elke keer de standaard." },
];
/** vereist = andere items die nodig zijn; sleutels/db/cache = waar het staat (voor bewaken en opruimen) */
export const ITEMS = [
  // noodzakelijk
  { id: "nodig.keuze", groep: "nodig", naam: "Je keuzes hier", waar: "localStorage: tk_toestemming",
    wat: "Onthoudt welke groepen je hier aan- of uitzette, zodat je dit niet elke keer opnieuw hoeft te kiezen.", sleutels: ["tk_toestemming"] },
  { id: "nodig.modus", groep: "nodig", naam: "Lokaal, Demo of Inloggen", waar: "localStorage: tk_modus (Demo: sessionStorage; tk_naInlog)",
    wat: "Onthoudt of je Tijdkompas lokaal, als demo of met inloggen gebruikt, zodat je de volgende keer meteen goed uitkomt (en, heel even, dat je vanuit Lokaal of Demo naar inloggen ging).", sleutels: ["tk_modus", "tk_naInlog"] },
  { id: "nodig.lokaal", groep: "nodig", naam: "Je lokale planning", waar: "localStorage: tijdkompas_lokaal",
    wat: "Alleen als je Lokaal kiest: al je lijsten, taken en instellingen, uitsluitend in deze browser. Gaat nooit naar de cloud. (Koppelingen en herstelpunten van Lokaal staan apart, met _lokaal achter de naam, en vallen onder hun eigen groep.)", sleutels: ["tijdkompas_lokaal"] },
  { id: "nodig.demo", groep: "nodig", naam: "Demo van dit tabblad", waar: "sessionStorage: tijdkompas_demo",
    wat: "Alleen in de Demo: wat je verandert, zolang dit tabblad open is. Sluit je het tabblad, dan is het weg.", sleutels: ["tijdkompas_demo"] },
  { id: "nodig.app", groep: "nodig", naam: "De app zelf", waar: "service worker + Cache Storage: tijdkompas-vNNN, tijdkompas-kanaal",
    wat: "De bestanden van Tijdkompas (geen gegevens van jou), zodat het snel opent, offline werkt en updates krijgt; in een beheerde omgeving ook welke versie je gekozen hebt (tijdkompas-kanaal).", caches: [/^tijdkompas-v\d+$/, "tijdkompas-kanaal"] },
  // inloggen en beveiliging
  { id: "inlog.google", groep: "inlog", naam: "Inlogvenster van Google of Microsoft", waar: "cookies van accounts.google.com, login.microsoftonline.com/login.live.com en brennycc86-apps.firebaseapp.com (derde partij)",
    wat: "Bij het inloggen opent Google of Microsoft (via Firebase) een eigen venster. Die zetten daar hun eigen cookies (bijv. SID, HSID, __Secure-3PSID, NID bij Google) om te weten met welk account je inlogt en om misbruik tegen te gaan. Die beheren Google en Microsoft, niet Tijdkompas." },
  { id: "inlog.sessie", groep: "inlog", naam: "Ingelogd blijven", waar: "IndexedDB: firebaseLocalStorageDb, firebase-heartbeat-database; sessionStorage: firebase:*",
    wat: "Firebase (van Google) bewaart een beveiligd inlogbewijs (geen wachtwoord), zodat je ingelogd blijft en alleen jij bij je planning kunt.",
    vereist: ["inlog.google", "sync.kopie", "sync.firestore"], db: ["firebaseLocalStorageDb", "firebase-heartbeat-database", "firebase-installations-database"], sleutels: [/^firebase:/] },
  { id: "inlog.account", groep: "inlog", naam: "Je was hier ingelogd", waar: "localStorage: tk_account",
    wat: "Onthoudt dat je op dit apparaat bent ingelogd, zodat je meteen je planning ziet in plaats van deze welkomstpagina.", vereist: ["inlog.sessie"], sleutels: ["tk_account"] },
  { id: "inlog.mail", groep: "inlog", naam: "Inloggen met een mail-link", waar: "localStorage: tk_inlogmail",
    wat: "Je e-mailadres, alleen zolang je wacht op de inloglink die je per mail kreeg (daarna weg).", vereist: ["inlog.sessie"], sleutels: ["tk_inlogmail"] },
  { id: "inlog.koppel", groep: "inlog", naam: "Accounts linken", waar: "localStorage: tk_koppel_<account>",
    wat: "Een lopende koppelcode (10 minuten geldig) als je een tweede account, bijv. werk en privé, aan je Tijdkompas linkt.", vereist: ["inlog.sessie"], sleutels: [/^tk_koppel_/] },
  // synchronisatie
  { id: "sync.kopie", groep: "sync", naam: "Kopie van je account-planning", waar: "localStorage: tijdkompas_v1, tk_titels, tk_seinwacht",
    wat: "Je lijsten, taken en instellingen uit je account, zodat Tijdkompas meteen opent en offline werkt; plus de titels van lijsten die in je eigen Drive/OneDrive staan, en seintjes aan je AI-agenten die nog verstuurd moeten worden (alleen welke agent en welke taak, geen inhoud).", sleutels: ["tijdkompas_v1", "tk_titels", "tk_seinwacht"] },
  { id: "sync.firestore", groep: "sync", naam: "Offline-wachtrij", waar: "IndexedDB: firestore/[DEFAULT]/brennycc86-apps/main",
    wat: "Firestore (van Google) bewaart je lijsten en de wijzigingen die nog verstuurd moeten worden als je even geen internet hebt.", db: [/^firestore\//] },
  // herstelpunten
  { id: "herstel.punten", groep: "herstel", naam: "Herstelpunten", waar: "IndexedDB: tijdkompas_herstel (Lokaal: tijdkompas_herstel_lokaal)",
    wat: "Elke paar uur een kopie van je gegevens op dit apparaat (de laatste 12), om verdwenen projecten terug te halen. Bij uitloggen gaan ze weg.", db: [/^tijdkompas_herstel/] },
  { id: "herstel.gesloten", groep: "herstel", naam: "Gesloten lijsten", waar: "localStorage: tijdkompas_gesloten",
    wat: "Een lijst die je sluit, kun je 30 dagen lang terugzetten (met alles wat erin zat).", sleutels: ["tijdkompas_gesloten"] },
  // koppelingen
  { id: "koppel.verbindingen", groep: "koppel", naam: "Je koppelingen", waar: "localStorage: tk_verbindingen, tk_verbindingenVan, tk_sleutels, tk_reisStand, tk_clientids, tk_toegang, tk_wachtrij, tk_verhuis",
    wat: "Welke agenda's en takenlijsten je koppelde, met de toegangssleutels (alleen op dit apparaat, niet in je account), en hoe het wegschrijven van reistijden ging. Ook de toegang tot de opslag van je andere (gelinkte) account, de wachtrij van wat Tijdkompas daar nog moet wegschrijven, en of het verhuizen van je hoofdopslag nog niet af is (tk_verhuis).",
    sleutels: ["tk_verbindingen", "tk_verbindingenVan", "tk_sleutels", "tk_reisStand", "tk_clientids", "tk_toegang", "tk_wachtrij", "tk_verhuis"] },
  { id: "koppel.google", groep: "koppel", naam: "Google Agenda, Taken en Drive", waar: "script en cookies van accounts.google.com (derde partij)",
    wat: "Voor het koppelen laadt Tijdkompas de inlog van Google (Google Identity Services); Google zet daarbij zijn eigen cookies.", vereist: ["koppel.verbindingen"] },
  { id: "koppel.microsoft", groep: "koppel", naam: "Outlook, To Do en OneDrive", waar: "localStorage/sessionStorage: msal.*; cookies van login.microsoftonline.com",
    wat: "De inlogbibliotheek van Microsoft (MSAL) onthoudt je Microsoft-sessie, zodat de koppeling blijft werken zonder steeds opnieuw in te loggen.", vereist: ["koppel.verbindingen"],
    sleutels: [/^msal\./, /login\.(windows\.net|microsoftonline\.com)/] },
  // v228: de schakelaar en stand van "Je eigen opslag" (de map Tijdkompas) hoorden tot v227 stilletjes bij Voorkeuren (tk_*): wie alleen
  // koppelingen toestond, kon zijn map niet aanzetten. erf: wie vóór v228 koos (keuze v1), krijgt dit mee als dat oude onderdeel aan stond.
  { id: "koppel.map", groep: "koppel", naam: "Je eigen opslag (map Tijdkompas)", waar: "localStorage: tk_schilacc, tk_schil, tk_schillijst",
    wat: "Dat je op dit apparaat je gegevens in je eigen map Tijdkompas in Google Drive of OneDrive bewaart (welk account), wanneer daar voor het laatst een gecontroleerde kopie in kwam, en de stand van je schil-lijsten. Zonder dit kan Tijdkompas niets in je eigen opslag zetten.",
    vereist: ["koppel.verbindingen"], sleutels: ["tk_schilacc", "tk_schil", "tk_schillijst"], erf: "voorkeur.weergave" },
  { id: "koppel.schijf", groep: "koppel", naam: "Lijsten in je eigen Drive/OneDrive", waar: "localStorage: tk_schijf, tk_bron",
    wat: "Welke versie van een lijst in je eigen Drive of OneDrive dit apparaat het laatst zag, zodat twee apparaten elkaars werk niet overschrijven. Op de testomgeving ook of je eigen map op dit apparaat de enige bron is (tk_bron).", vereist: ["koppel.verbindingen"], sleutels: ["tk_schijf", "tk_bron"] },
  // sneller laden
  { id: "cache.reis", groep: "cache", naam: "Reistijden en adressen", waar: "localStorage: tk_routes_v1, tk_geo_v1",
    wat: "Berekende reistijden en gevonden adressen (30 dagen), zodat ze niet steeds opnieuw bij OpenStreetMap, PDOK of Google Maps opgevraagd worden.", sleutels: ["tk_routes_v1", "tk_geo_v1"] },
  { id: "cache.prijzen", groep: "cache", naam: "Prijzen voor je boodschappen", waar: "Cache Storage: tk-prijzen",
    wat: "De prijzenlijst van supermarkten (Checkjebon), hooguit een dag bewaard, zodat hij niet bij elke keer openen opnieuw gedownload wordt.", caches: ["tk-prijzen"] },
  // voorkeuren
  { id: "voorkeur.weergave", groep: "voorkeur", naam: "Weergave en filters", waar: "localStorage: tk_thema, tk_actief, tk_instTab, tk_takenFilter, tk_bs_* en andere tk_*",
    wat: "Je thema, welke lijsten bovenaan aan staan, je filters, het laatst geopende tabblad en welke versie je laatst zag.", sleutels: [/^tk_/] },
  { id: "voorkeur.voorlezen", groep: "voorkeur", naam: "Voorleesstem", waar: "localStorage: tk_voorlezen2",
    wat: "Welke stem en snelheid je op dit apparaat koos voor het voorlezen.", sleutels: ["tk_voorlezen2", "tk_voorlezen"] },
  { id: "voorkeur.ai", groep: "voorkeur", naam: "Laatste AI-limiet", waar: "localStorage: tk-ailimiet",
    wat: "Wanneer een AI-agent voor het laatst zijn limiet bereikte (alleen ter info op het AI-scherm).", sleutels: ["tk-ailimiet"] },
];
const NODIG = ITEMS.filter(i => i.groep === "nodig").map(i => i.id);
const OPTIONEEL = ITEMS.filter(i => i.groep !== "nodig").map(i => i.id);
export const itemNaam = (id) => ITEMS.find(i => i.id === id)?.naam || id;

const past = (p, x) => typeof p === "string" ? p === x : p.test(x);
/** Bij welk item hoort deze localStorage-/sessionStorage-sleutel? (de eerste die past; tk_* als laatste) */
export function itemVanSleutel(k) {
  k = String(k);
  if (k === "tijdkompas_lokaal") return "nodig.lokaal";
  if (k === "tijdkompas_demo") return "nodig.demo";
  const b = k.replace(/_(lokaal|demo)$/, "");          // koppelingen van Lokaal (tk_verbindingen_lokaal): zelfde item als in je account
  for (const i of ITEMS) if (i.id !== "voorkeur.weergave" && (i.sleutels || []).some(p => past(p, b))) return i.id;
  return /^tk_/.test(b) ? "voorkeur.weergave" : null;
}
export const itemVanDb = (n) => ITEMS.find(i => (i.db || []).some(p => past(p, String(n))))?.id || null;
export const itemVanCache = (n) => ITEMS.find(i => (i.caches || []).some(p => past(p, String(n))))?.id || null;

// ---------- je keuze ----------
const KEUZE = "tk_toestemming", KEUZE_V = 2;
function leesKeuze() { try { const x = JSON.parse(lees(globalThis.localStorage, KEUZE) || "null"); return x && Array.isArray(x.aan) ? erfNieuw(x) : null; } catch { return null; } }
/** v228: een keuze van vóór een nieuw onderdeel (v < KEUZE_V): het nieuwe onderdeel staat aan als het oude onderdeel waar zijn sleutels
 *  eerst onder vielen (erf) aan stond, en alles wat het nodig heeft ook. Zo verandert er voor niemand iets door de nieuwe indeling. */
function erfNieuw(x) {
  if ((x.v || 1) >= KEUZE_V) return x;
  const aan = new Set(x.aan);
  for (const i of ITEMS) if (i.erf && aan.has(i.erf) && (i.vereist || []).every(v => aan.has(v))) aan.add(i.id);
  return { ...x, aan: [...aan] };
}
/** Al eerder gebruikt (van vóór deze keuze): dan stond alles aan. Tot je kiest blijft dat zo, zodat er niets wegvalt. */
function bestaandeGebruiker() {
  try { const ls = globalThis.localStorage; if (!ls) return false;
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k === "tijdkompas_v1" || (/^tk_/.test(k) && !["tk_modus", "tk_toestemming", "tk_naInlog"].includes(k))) return true; } } catch {}
  return false;
}
let keuze = leesKeuze();
const voorlopig = !keuze && bestaandeGebruiker();      // bestaande gebruiker zonder keuze: alles aan tot hij kiest
export const toestemming = {
  /** Heb je al gekozen? (anders verschijnt de melding) */
  get gekozen() { return !!keuze; },
  /** Bestaande gebruiker die nog niet koos: alles staat aan zoals voorheen */
  get voorlopig() { return !keuze && voorlopig; },
  /** Welke optionele items aan staan */
  get aan() { return new Set(keuze ? keuze.aan.filter(id => OPTIONEEL.includes(id)) : voorlopig ? OPTIONEEL : []); },
};
export const mag = (id) => !id || NODIG.includes(id) || !ITEMS.some(i => i.id === id) || toestemming.aan.has(id);
export const magGroep = (g) => ITEMS.filter(i => i.groep === g).every(i => mag(i.id));
export const magSleutel = (k) => mag(itemVanSleutel(k));

/**
 * Wat er gebeurt als je <ids> aan- of uitzet: aan trekt wat vereist is mee aan, uit zet wat ervan afhangt mee uit.
 * → { aan: Set (nieuwe stand), mee: [{ id, aan, door }] } (mee = wat er extra mee veranderde, voor de kleine melding)
 */
export function pasToe(huidig, ids, aan) {
  const set = new Set(huidig), mee = [], gevraagd = new Set(ids);
  const zet = (id, door) => {
    if (NODIG.includes(id) || set.has(id) === aan) return;
    if (aan) set.add(id); else set.delete(id);
    if (!gevraagd.has(id)) mee.push({ id, aan, door });
    if (aan) for (const v of ITEMS.find(i => i.id === id)?.vereist || []) zet(v, id);
    else for (const i of ITEMS) if ((i.vereist || []).includes(id)) zet(i.id, id);
  };
  for (const id of ids) zet(id, null);
  return { aan: set, mee };
}
/** Je keuze vastleggen (alleen optionele items) */
export function bewaarKeuze(aan) {
  keuze = { v: KEUZE_V, t: new Date().toISOString(), aan: [...aan].filter(id => OPTIONEEL.includes(id)).sort() };
  try { localStorage.setItem(KEUZE, JSON.stringify(keuze)); } catch {}
  return keuze;
}
export const alles = () => new Set(OPTIONEEL);

// ---------- v228: per functie wat er precies nodig is ----------
// Wil je iets gebruiken waarvoor iets uit staat, dan geen stille weigering maar het venster "Dit kan nu niet door je cookie-instellingen"
// (welkom.js: vraagCookies), en in Cookies en opslag een knop "Cookies voor <naam> activeren" die alleen deze onderdelen aanzet
// (met wat ze nodig hebben, via pasToe). naam = zoals in die knop; waarom = in gewone taal waarom het nodig is.
export const FUNCTIES = {
  "inlog-google": { naam: "inloggen met Google", items: ["inlog.sessie"],
    waarom: "Google opent een eigen inlogvenster (met eigen cookies) en Firebase bewaart een beveiligd inlogbewijs, zodat je ingelogd blijft. Deze browser houdt een kopie van je planning bij, zodat Tijdkompas snel opent." },
  "inlog-microsoft": { naam: "inloggen met Microsoft", items: ["inlog.sessie"],
    waarom: "Microsoft opent (via Firebase) een eigen inlogvenster met eigen cookies, en Firebase bewaart een beveiligd inlogbewijs, zodat je ingelogd blijft. Deze browser houdt een kopie van je planning bij, zodat Tijdkompas snel opent." },
  "inlog": { naam: "inloggen", items: ["inlog.sessie"],
    waarom: "Bij het inloggen zetten Google of Microsoft eigen cookies en bewaart Firebase een beveiligd inlogbewijs, zodat je ingelogd blijft. Deze browser houdt een kopie van je planning bij, zodat Tijdkompas snel opent." },
  "opslag-google": { naam: "Google Drive", items: ["koppel.google", "koppel.map"], opslag: true,
    waarom: "Tijdkompas bewaart je gegevens in de map Tijdkompas in je eigen Google Drive. Daarvoor opent Google een eigen venster (met eigen cookies), en onthoudt dit apparaat de koppeling en dat je map aan staat. De toegangssleutel blijft op dit apparaat." },
  "opslag-microsoft": { naam: "OneDrive", items: ["koppel.microsoft", "koppel.map"], opslag: true,
    waarom: "Tijdkompas bewaart je gegevens in de map Apps › Tijdkompas in je eigen OneDrive. Daarvoor onthoudt de inlog van Microsoft je sessie, en onthoudt dit apparaat de koppeling en dat je map aan staat. De toegangssleutel blijft op dit apparaat." },
  "opslag": { naam: "Google Drive / OneDrive", items: ["koppel.google", "koppel.microsoft", "koppel.map"], opslag: true,
    waarom: "Tijdkompas bewaart je gegevens in een map Tijdkompas in je eigen Google Drive of OneDrive. Daarvoor zetten Google of Microsoft eigen cookies, en onthoudt dit apparaat de koppeling en dat je map aan staat. De toegangssleutel blijft op dit apparaat." },
  "koppel-google": { naam: "Google Agenda en Google Taken", items: ["koppel.google"], koppel: true,
    waarom: "Om je Google Agenda en Google Taken te koppelen opent Google een eigen venster (met eigen cookies), en onthoudt dit apparaat welke koppelingen je hebt, met de toegangssleutels (alleen op dit apparaat)." },
  "koppel-microsoft": { naam: "Outlook en To Do", items: ["koppel.microsoft"], koppel: true,
    waarom: "Om Outlook en To Do te koppelen onthoudt de inlog van Microsoft je sessie, en onthoudt dit apparaat welke koppelingen je hebt, met de toegangssleutels (alleen op dit apparaat)." },
  "schijf-google": { naam: "lijsten in je Google Drive", items: ["koppel.google", "koppel.schijf"], koppel: true,
    waarom: "Een lijst in je eigen Google Drive: Google opent een eigen venster (met eigen cookies), en dit apparaat onthoudt welke versie van de lijst het laatst zag, zodat twee apparaten elkaars werk niet overschrijven." },
  "schijf-microsoft": { naam: "lijsten in je OneDrive", items: ["koppel.microsoft", "koppel.schijf"], koppel: true,
    waarom: "Een lijst in je eigen OneDrive: de inlog van Microsoft onthoudt je sessie, en dit apparaat onthoudt welke versie van de lijst het laatst zag, zodat twee apparaten elkaars werk niet overschrijven." },
  "herstelpunten": { naam: "herstelpunten", items: ["herstel.punten"],
    waarom: "Elke paar uur een kopie van je gegevens op dit apparaat, zodat je verdwenen projecten kunt terughalen, en vóór een update of een grote wijziging een extra kopie." },
  "gesloten": { naam: "gesloten lijsten terugzetten", items: ["herstel.gesloten"],
    waarom: "Een lijst die je sluit, kun je dan 30 dagen lang terugzetten, ook na het herladen." },
};
/** Wat er voor deze functie nog aan moet (met wat het nodig heeft), in de volgorde van ITEMS; [] = het mag al */
export function functieNodig(f, huidig = toestemming.aan) {
  const x = FUNCTIES[f]; if (!x) return [];
  const na = pasToe(huidig, x.items, true).aan;
  return ITEMS.filter(i => na.has(i.id) && !huidig.has(i.id)).map(i => i.id);
}
export const functieMag = (f) => !functieNodig(f).length;
/** De stand na "Cookies voor <functie> activeren": alleen wat nodig is erbij, de rest blijft zoals het was */
export const functieAan = (f, huidig = toestemming.aan) => pasToe(huidig, FUNCTIES[f]?.items || [], true).aan;

/** Wat van uitgezette items nog in de browser staat weggooien (sleutels, databases, caches). Geen gegevens van je account:
 *  die staan in de cloud. Lokale planning (Lokaal) en Demo zijn noodzakelijk en blijven altijd. */
export async function ruimOp(ids) {
  const weg = new Set(ids);
  for (const opslag of [globalThis.localStorage, globalThis.sessionStorage]) {
    try { for (let i = opslag.length - 1; i >= 0; i--) { const k = opslag.key(i); if (k && weg.has(itemVanSleutel(k))) opslag.removeItem(k); } } catch {}
  }
  try {
    const dbs = (await globalThis.indexedDB?.databases?.()) || [];
    for (const { name } of dbs) if (name && weg.has(itemVanDb(name))) await new Promise(ok => { try { const r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = () => ok(); setTimeout(ok, 1500); } catch { ok(); } });
  } catch {}
  try { for (const n of (await globalThis.caches?.keys?.()) || []) if (weg.has(itemVanCache(n))) await caches.delete(n); } catch {}
}

// ---------- bewaken: wat uit staat, wordt echt niet bewaard ----------
let geinstalleerd = false;
export function installeer() {
  if (geinstalleerd) return; geinstalleerd = true;
  const S = globalThis.Storage?.prototype;
  if (S?.setItem) {
    const orig = S.setItem;
    S.setItem = function (k, v) { if (!magSleutel(k)) return; return orig.call(this, k, v); };
  }
  const idb = globalThis.indexedDB;
  if (idb?.open) {
    const orig = idb.open.bind(idb);
    try {
      idb.open = (naam, ...r) => {
        if (mag(itemVanDb(naam))) return orig(naam, ...r);
        const req = { result: undefined, error: new Error("Uitgezet in je cookie-instellingen"), readyState: "done", onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null,
          addEventListener(t, f) { if (t === "error") setTimeout(() => f({ target: req }), 0); }, removeEventListener() {} };
        setTimeout(() => req.onerror?.({ target: req }), 0);
        return req;
      };
    } catch {}
  }
  const c = globalThis.caches;
  if (c?.open) {
    const orig = c.open.bind(c);
    try { c.open = (naam) => mag(itemVanCache(naam)) ? orig(naam) : Promise.reject(new Error("Uitgezet in je cookie-instellingen")); } catch {}
  }
}
installeer();
