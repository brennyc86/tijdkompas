// Tijdkompas — koppelingen met Google (Google Identity Services) en Microsoft (MSAL / Microsoft Graph).
// Inloggen op Tijdkompas zelf loopt via Firebase (cloud.js). Een koppeling geeft toegang voor één of meer doelen:
//   "agenda"  agenda's lezen en ingeplande blokken wegschrijven
//   "schijf"  een eigen, verborgen map in Google Drive / OneDrive om lijsten in op te slaan (schijf.js)
// Alles draait in de browser: Google Identity Services (token-client) en MSAL.js (Microsoft).
// Er is geen eigen server; tokens blijven op dit apparaat.
import { CONFIG } from "./config.js";
import { modus, sfx, mag } from "./toestemming.js";

const G_SCOPES = {
  basis: ["openid", "email", "profile"],
  agenda: ["https://www.googleapis.com/auth/calendar.readonly",    // agenda's + afspraken lezen
           "https://www.googleapis.com/auth/calendar.events"],     // ingeplande blokken wegschrijven
  schijf: ["https://www.googleapis.com/auth/drive.appdata"],       // alleen de eigen verborgen app-map, niet je andere bestanden
  taken:  ["https://www.googleapis.com/auth/tasks"],               // Google Taken lezen en bijwerken
  map:    ["https://www.googleapis.com/auth/drive.file"],          // v193 schil: zichtbare map "Tijdkompas", alleen bestanden die Tijdkompas zelf maakte
};
// v226: geen enkel recht dat met mail te maken heeft (Brendan, 14 dec 2026: "juist als je veel meer kan met die machtiging dan kan er
// misschien meer dan ik zou willen"; ook makkelijker voor de IT van een werkgever). Tot v225 stond hier ook MailboxSettings.Read, alleen
// voor de kleuren van je Outlook-categorieën: die komen nu uit een vaste tabel (outlookKleur). Elke aanvraag (ook de stille) vraagt alleen
// deze set; een koppeling die het oude recht al had blijft werken (MSAL geeft een sleutel met méér rechten ook voor deze set), een
// koppeling zonder dat recht ook. Zet hier nooit een recht bij zonder test: tests/outlook-rechten.mjs.
const M_SCOPES = { basis: ["User.Read"], agenda: ["Calendars.ReadWrite"], schijf: ["Files.ReadWrite.AppFolder"], taken: ["Tasks.ReadWrite"], map: ["Files.ReadWrite.AppFolder"] };
const DOELNAAM = { agenda: "je agenda", schijf: "de Tijdkompas-map in je Drive", taken: "je takenlijsten", map: "de map Tijdkompas in je Drive" };
const scopesVoor = (tabel, doelen) => [...new Set([...tabel.basis, ...doelen.flatMap(d => tabel[d] || [])])];
// v193 schil: het doel "map" (je eigen map Tijdkompas) staat per apparaat in tk_schilacc, NIET in de doelen die naar de cloud gaan:
// oudere versies (live) kennen "map" niet en zouden bij opnieuw koppelen struikelen.
const SCHILACC = "tk_schilacc" + sfx;
const schilIds = () => { try { return JSON.parse(localStorage.getItem(SCHILACC) || "[]"); } catch { return []; } };
export const schilAan = (id) => schilIds().includes(id);
export function zetSchil(id, aan) {
  const l = schilIds().filter(x => x !== id); if (aan) l.push(id);
  try { localStorage.setItem(SCHILACC, JSON.stringify(l)); } catch {}
}
/** Waarvoor is deze koppeling? Oudere koppelingen waren alleen voor de agenda. */
export const doelenVan = (v) => { const d = (v.doelen || ["agenda"]).filter(x => x !== "map"); return schilAan(v.id) ? [...d, "map"] : d; };
export const heeft = (v, doel) => doelenVan(v).includes(doel);
// MSAL staat in de app zelf (gecontroleerd tegen de officiële npm-hash van @azure/msal-browser 3.28.1), en de browser
// controleert bij elk laden of het bestand nog precies hetzelfde is (Subresource Integrity). Geen externe CDN.
const MSAL_URL = new URL("vendor/msal-browser-3.28.1.min.js", import.meta.url).href;
const MSAL_SRI = "sha384-B5PXeUfgiegchZiX5iMRssMrHd9NfPhFnITob1HyW1CY76udptWpBsniaDsH/+BY";

/**
 * Bij uitloggen: alle toegangssleutels op dit apparaat wissen (Google-tokens, Microsoft-cache van MSAL),
 * zodat iemand die na jou deze browser gebruikt niet bij je agenda's, takenlijsten of Drive kan.
 */
export function vergeetSleutels() {
  try {
    for (const k of Object.keys(localStorage)) {
      if (k === SLEUTELS || k === VSLEUTEL || k === VAN || k.startsWith("tk_toegang") || k.startsWith("msal.") || /login\.(windows\.net|microsoftonline\.com)/.test(k)) localStorage.removeItem(k);
    }
    for (const k of Object.keys(sessionStorage)) if (k.startsWith("msal.") || /login\.(windows\.net|microsoftonline\.com)/.test(k)) sessionStorage.removeItem(k);
  } catch {}
  gClient = null; msal = null;
}

export class VerlopenFout extends Error {
  constructor(v) { super(`Sessie van ${v.email} is verlopen`); this.verbinding = v; }
}
/** Geen verbinding met Google/Microsoft (offline, net uit de slaapstand, wifi wisselt): geen echte fout, later vanzelf opnieuw.
 *  De browser zegt dan alleen "Failed to fetch" (Chrome), "NetworkError when attempting to fetch resource" (Firefox) of "Load failed" (Safari). */
export class NetwerkFout extends Error {
  constructor(v) { super(`${v?.soort === "ms" ? "Microsoft" : "Google"} was even niet bereikbaar${v?.email ? ` voor ${v.email}` : ""} (geen internet?) — Tijdkompas probeert het straks opnieuw`); this.name = "NetwerkFout"; this.verbinding = v; }
}
/** v220: Google weigert omdat de toegangssleutel een toestemming (scope) mist, bijv. "The granted scopes do not give access to all of
 *  the requested spaces." Gebeurt als een blijvende koppeling (vernieuwsleutel) gemaakt is vóór de map Tijdkompas er was: elke
 *  vernieuwde sleutel heeft dan wel de agenda en de app-opslag (drive.appdata), maar niet de map (drive.file). Geen fout van een
 *  bestand: alles wat dat doel nodig heeft lukt pas na één keer opnieuw toestemming geven (toestemmingOpnieuw). */
export class ToestemmingFout extends Error {
  constructor(v, doel, tekst = "") {
    super(`Google gaf Tijdkompas geen toegang (meer) tot ${DOELNAAM[doel] || doel} voor ${v?.email || "dit account"}. Geef één keer opnieuw toestemming: ${doel === "map" || doel === "schijf"
      ? "Instellingen → Agenda's & accounts → Je eigen opslag → Toestemming geven" : "Instellingen → Agenda's & accounts → koppel dit Google-account opnieuw"}.`);
    this.name = "ToestemmingFout"; this.status = 403; this.doel = doel; this.verbinding = v; this.google = String(tekst).slice(0, 300);
    this.sleutel = String(v?.token || "").slice(-12);   // welke toegangssleutel het was (een nieuwe sleutel = opnieuw proberen)
  }
}
const SCOPEFOUT = /granted scopes do not|insufficient authentication scopes|ACCESS_TOKEN_SCOPE_INSUFFICIENT|"insufficientScopes"/i;
/** Welk doel had deze Google-aanroep nodig? (voor de melding en de knop Toestemming geven) */
function doelVanUrl(url, opties) {
  const u = String(url), body = typeof opties?.body === "string" ? opties.body : "";
  if (/appDataFolder/.test(u) || /"appDataFolder"/.test(body)) return "schijf";
  if (/googleapis\.com\/(upload\/)?drive\//.test(u)) return "map";
  if (/googleapis\.com\/calendar\//.test(u)) return "agenda";
  if (/googleapis\.com\/tasks\//.test(u)) return "taken";
  return "map";
}
/** Is dit een fout door een ontbrekende toestemming (scope)? */
export const isToestemmingFout = (e) => e instanceof ToestemmingFout || e?.name === "ToestemmingFout";
/** Is dit een netwerkfout (fetch kwam niet aan of het antwoord werd onderweg geblokkeerd)? */
export const isNetwerkFout = (e) => e instanceof NetwerkFout || (e instanceof TypeError && /failed to fetch|networkerror|load failed|network request failed|netwerk/i.test(e.message || ""));
const pauze = (ms) => new Promise(ok => setTimeout(ok, ms));

// ---------- client-ID's (config.js, of zelf ingevuld op dit apparaat) ----------
export function ids() {
  let eigen = {};
  try { eigen = JSON.parse(localStorage.getItem("tk_clientids") || "{}"); } catch {}
  return { google: eigen.google || CONFIG.googleClientId || "", microsoft: eigen.microsoft || CONFIG.microsoftClientId || "" };
}
export function zetIds(v) { try { localStorage.setItem("tk_clientids", JSON.stringify(v)); } catch {} gClient = null; msal = null; }

// ---------- verbindingen (per apparaat) ----------
// Welke koppelingen er zijn (account, doelen) hoort bij het hele Tijdkompas en gaat via de app mee naar de cloud
// (koppelHaak), zodat elke inlog en elk apparaat ze ziet. De toegangssleutels (tokens) blijven op het apparaat.
// v182: per modus apart (Lokaal: tk_verbindingen_lokaal …), zodat Lokaal nooit de koppelingen van je account gebruikt
const VSLEUTEL = "tk_verbindingen" + sfx, VAN = "tk_verbindingenVan" + sfx;
export const koppelHaak = { wijzig: null, geheimenInKluis: () => false };   // v211: geheimenInKluis zet cloud.js (geheimen.js)
export function verbindingen() { if (modus === "demo") return []; try { return JSON.parse(localStorage.getItem(VSLEUTEL) || "[]"); } catch { return []; } }   // Demo: nooit je echte agenda's
const zonderSleutel = ({ token, verloopt, blijvendHier, ...r }) => blijvendHier ? (({ blijvend, ...x }) => x)(r) : r;
export const gedeeldeKoppelingen = () => verbindingen().map(zonderSleutel);
// Sleutels per koppeling apart bewaard, zodat ze bij wisselen van account of Tijdkompas op dit apparaat niet verloren gaan
const SLEUTELS = "tk_sleutels" + sfx;
function sleutels() { try { return JSON.parse(localStorage.getItem(SLEUTELS) || "{}"); } catch { return {}; } }
function bewaarV(lijst, stil = false) {
  try { localStorage.setItem(VSLEUTEL, JSON.stringify(lijst)); } catch {}
  const s = sleutels(); let anders = false;
  for (const v of lijst) if (v.token && s[v.id]?.token !== v.token) { s[v.id] = { token: v.token, verloopt: v.verloopt }; anders = true; }
  if (anders) try { localStorage.setItem(SLEUTELS, JSON.stringify(s)); } catch {}
  if (!stil) koppelHaak.wijzig?.(lijst.map(zonderSleutel));
}
/**
 * Neemt de koppelingen uit de cloud over (gemaakt vanuit een ander account of apparaat van dit Tijdkompas).
 * Sleutels die dit apparaat al had blijven bewaard. eigenaar = id van het Tijdkompas.
 * Geeft de lijst terug die naar de cloud moet als er hier iets bij kwam (anders null).
 */
export function neemGedeeldeOver(metas, eigenaar) {
  const lokaal = verbindingen();
  let van = null; try { van = localStorage.getItem(VAN); } catch {}
  let uit;
  if (!Array.isArray(metas)) uit = van && van !== eigenaar ? [] : lokaal;                    // cloud kent nog niets: eigen koppelingen meenemen
  else {
    const s = sleutels();
    uit = metas.map(m => { const l = lokaal.find(x => x.id === m.id) || (s[m.id] && { ...s[m.id] });
      // v211: staat de vernieuwsleutel niet (meer) in de cloud (geheimen in de kluis), dan houdt dit apparaat de zijne, zonder hem terug te sturen
      const houd = koppelHaak.geheimenInKluis?.() && !m.blijvend && l?.blijvend ? { blijvend: l.blijvend, blijvendHier: true } : {};
      return l?.token ? { ...m, ...houd, token: l.token, verloopt: l.verloopt } : { ...m, ...houd }; });
    if (!van) for (const l of lokaal) if (!uit.some(x => x.id === l.id)) uit.push(l);       // gemaakt zonder in te loggen: erbij
  }
  try { localStorage.setItem(VAN, eigenaar); } catch {}
  if (JSON.stringify(uit) !== JSON.stringify(lokaal)) bewaarV(uit, true);
  const naarCloud = uit.map(zonderSleutel);
  return JSON.stringify(naarCloud) !== JSON.stringify(metas ?? null) ? naarCloud : null;
}
function werkV(v) {
  if (v.doelen?.includes("map")) { zetSchil(v.id, true); v = { ...v, doelen: v.doelen.filter(x => x !== "map") }; }   // v193: "map" alleen op dit apparaat
  const l = verbindingen(); const i = l.findIndex(x => x.id === v.id); if (i >= 0) l[i] = v; else l.push(v); bewaarV(l); return v; }
export const primair = () => verbindingen().find(v => v.primair && v.soort === "google") || null;
export const isVerlopen = (v) => v.soort === "google" && (!v.token || Date.now() > v.verloopt);

function laadScript(src, integriteit = "") {
  return new Promise((ok, fout) => {
    if ([...document.scripts].some(s => s.src === src && s.dataset.geladen)) return ok();
    const s = document.createElement("script"); s.src = src; s.async = true;
    if (integriteit) { s.integrity = integriteit; s.crossOrigin = "anonymous"; }
    s.onload = () => { s.dataset.geladen = "1"; ok(); }; s.onerror = () => fout(new Error("Kon " + src + " niet laden"));
    document.head.appendChild(s);
  });
}

// Scripts vooraf laden: een inlog-popup moet direct bij de klik openen, anders blokkeert de browser hem
export function voorbereiden() {
  if (ids().google && !koppelenUit("google")) googleClient().catch(() => {});
  if (ids().microsoft && !koppelenUit("microsoft")) msClient().catch(() => {});
}
/** v182: mag er gekoppeld worden? "" = ja, anders de reden (Demo, of uitgezet in de cookie-instellingen) */
export function koppelenUit(soort) {
  if (modus === "demo") return "In de Demo kun je niets koppelen: kies Lokaal of log in.";
  if (!mag("koppel." + soort)) return `Koppelen met ${soort === "google" ? "Google" : "Microsoft"} staat uit in je cookie-instellingen (Instellingen → Cookies en opslag).`;
  return "";
}
/** v228: de fout bij koppelenUit, met e.cookies = de functie (toestemming.js FUNCTIES) als het aan de cookie-instellingen ligt: de app
 *  toont dan het venster "Dit kan nu niet door je cookie-instellingen" (welkom.js vraagCookies) in plaats van alleen deze tekst. */
function uitFout(soort) {
  const e = new Error(koppelenUit(soort));
  if (modus !== "demo") e.cookies = soort === "google" ? "koppel-google" : "koppel-microsoft";
  return e;
}
/** v228: na het aanzetten van de cookies: wacht (kort) tot de inlog van Google of Microsoft geladen is, zodat een nieuwe poging meteen
 *  het venster kan openen (de browser staat dat alleen vlak na een klik toe). Lukt het niet binnen ms, dan gewoon door. */
export function klaarVoorKoppelen(soort, ms = 4000) {
  if (koppelenUit(soort === "ms" ? "microsoft" : soort)) return Promise.resolve(false);
  const p = (soort === "ms" ? (ids().microsoft ? msClient() : null) : (ids().google ? googleClient() : null));
  if (!p) return Promise.resolve(false);
  return Promise.race([p.then(() => true, () => false), new Promise(ok => setTimeout(() => ok(false), ms))]);
}

// ================= Google =================
let gClient = null, gWacht = null, gStart = 0;
/** v187: begrijpelijke fout als het Google-venster niet goed ging (GIS: popup_closed / popup_failed_to_open).
 *  Gaat het venster binnen 2 seconden dicht, dan heeft de gebruiker het niet zelf gesloten: tegengehouden, of in een
 *  geïnstalleerde app (PWA) waar het venster de app niet terug kan vinden. f.venster = het soort fout. */
export function gVensterFout(e, sinds, standaard) {
  const type = e?.type || "", host = location.host;
  const pwa = typeof matchMedia === "function" && (matchMedia("(display-mode: standalone)").matches || navigator.standalone === true);
  let tekst;
  if (type === "popup_failed_to_open") tekst = `Je browser hield het Google-venster tegen. Sta pop-ups toe voor ${host} en probeer het opnieuw.`;
  else if (type === "popup_closed") tekst = Date.now() - (sinds || 0) < 2000
    ? (pwa ? `Het Google-venster ging meteen weer dicht. In de geïnstalleerde app lukt dat soms niet: open ${host} in je browser en probeer het daar.`
           : `Het Google-venster ging meteen weer dicht (tegengehouden door de browser of een extensie?). Sta pop-ups toe voor ${host} en probeer het opnieuw.`)
    : `Venster gesloten voordat Google klaar was. Probeer het opnieuw: kies in het venster je account en klik op Doorgaan.${pwa ? ` Lukt het in de app niet, probeer het dan in je browser op ${host}.` : ""}`;
  else tekst = e?.message || type || standaard;
  const f = new Error(tekst); f.venster = type; return f;
}
async function googleClient() {
  if (gClient) return gClient;
  if (koppelenUit("google")) throw uitFout("google");
  await laadScript("https://accounts.google.com/gsi/client");
  gClient = google.accounts.oauth2.initTokenClient({
    client_id: ids().google, scope: scopesVoor(G_SCOPES, ["agenda"]).join(" "), include_granted_scopes: true,
    callback: (r) => gWacht?.(r),
    error_callback: (e) => gWacht?.({ fout: gVensterFout(e, gStart, "Inloggen mislukt") }),
  });
  return gClient;
}
function vraagGoogleToken(opties) {
  if (!ids().google) return Promise.reject(new Error("Google-koppeling is nog niet ingesteld (client-ID ontbreekt)"));
  if (koppelenUit("google")) return Promise.reject(uitFout("google"));
  if (!gClient) { googleClient().catch(() => {}); return Promise.reject(new Error("Google wordt nog geladen — klik nog een keer")); }
  return new Promise((ok, fout) => {
    gWacht = (r) => { gWacht = null; r.fout ? fout(r.fout) : r.error ? fout(new Error(r.error_description || r.error)) : ok(r); };
    gStart = Date.now(); gClient.requestAccessToken(opties);   // opent de popup: moet synchroon binnen de klik gebeuren
  });
}
function bewaarToken(v, r) { v.token = r.access_token; v.verloopt = Date.now() + (r.expires_in - 120) * 1000; }

/** Koppelt een Google-account voor de gevraagde doelen (["agenda"], ["schijf"] of beide). Bestaande doelen blijven behouden. */
export async function koppelGoogle(doelen = ["agenda"], email = "") {
  // met email: hetzelfde account uitbreiden (bijv. agenda erbij); anders een account kiezen
  const oudV = email ? verbindingen().find(x => x.id === "google:" + email) : null;
  const alle = [...new Set([...(oudV ? doelenVan(oudV) : []), ...doelen])];
  const r = await vraagGoogleToken(email ? { prompt: "", hint: email, login_hint: email, scope: scopesVoor(G_SCOPES, alle).join(" ") }
                                         : { prompt: "select_account", scope: scopesVoor(G_SCOPES, doelen).join(" ") });
  const info = await (await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + r.access_token } })).json();
  const oud = verbindingen().find(x => x.id === "google:" + info.email);
  // include_granted_scopes: het token bevat ook eerder gegeven toestemmingen — kijk wat er nu werkelijk mag
  const mag = (d) => G_SCOPES[d].every(s => google.accounts.oauth2.hasGrantedAllScopes(r, s));
  const nu = [...new Set([...(oud ? doelenVan(oud) : []), ...doelen])].filter(mag);
  const v = { ...(oud || {}), id: "google:" + info.email, soort: "google", email: info.email, naam: info.name || info.email, foto: info.picture || "",
              primair: oud?.primair ?? !primair(), doelen: nu, rechten: { agenda: nu.includes("agenda") } };
  bewaarToken(v, r);
  if (!nu.includes("map")) zetSchil(v.id, false);   // v193: geen toestemming voor de map (meer): schil uit op dit apparaat
  werkV(v);
  const geweigerd = doelen.filter(d => !nu.includes(d));
  if (geweigerd.length === doelen.length) throw new Error(`Je hebt geen toestemming gegeven voor ${geweigerd.map(d => DOELNAAM[d] || d).join(" en ")}. Probeer opnieuw en vink het aan.`);
  return v;
}
// ---------- blijvende Google-koppeling (via het doorgeefluik) ----------
// Google geeft de browser alleen sleutels van 1 uur. Met 'blijvend verbinden' wisselt het doorgeefluik een eenmalige code
// in voor een vernieuwsleutel en geeft die versleuteld terug (v.blijvend). Alleen het doorgeefluik kan hem openen, en alleen
// voor dezelfde Tijdkompas-inlog. Daarmee haalt de app ongemerkt een nieuwe toegangssleutel, ook na dagen.
export const blijvendHaak = { idToken: null };   // de app zet hier een functie die het Firebase-ID-token geeft
async function doorgeefluik(pad, body) {
  let r;
  // Kent het (live) doorgeefluik deze functie nog niet, dan kan de browser het antwoord weigeren (CORS) en zegt hij alleen
  // "Failed to fetch"; dat is geen fout van de gebruiker: de aanroepers vallen dan stil terug op de gewone werkwijze.
  try { r = await fetch(CONFIG.icsProxy + "/google/" + pad, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}); }
  catch (e) { const f = new Error("Doorgeefluik niet bereikbaar"); f.netwerk = true; throw f; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const f = new Error(j.fout || `Doorgeefluik ${r.status}`); f.status = r.status; throw f; }
  return j;
}
let blijvendStand = null;
/** Is het doorgeefluik ingesteld voor blijvende koppelingen? (één keer per sessie gevraagd) */
export function blijvendMogelijk() {
  // niet bereikbaar (offline)? Dan niet voor de hele sessie 'nee' onthouden: een volgende keer opnieuw vragen
  if (!blijvendStand) blijvendStand = doorgeefluik("status").then(j => !!j.klaar).catch(e => { if (e.netwerk) setTimeout(() => { blijvendStand = null; }, 0); return false; });
  return blijvendStand;
}
/** Blijvend verbinden: moet binnen een klik starten (Google opent een venster). */
export function maakBlijvend(v, extra = []) {   // v220 extra: doelen die er nu bij komen (bijv. "schijf" na een ontbrekende toestemming)
  if (!ids().google) return Promise.reject(new Error("Google-koppeling is nog niet ingesteld"));
  if (!window.google?.accounts?.oauth2) { googleClient().catch(() => {}); return Promise.reject(new Error("Google wordt nog geladen — klik nog een keer")); }
  const start = Date.now();
  const code = new Promise((ok, fout) => {
    google.accounts.oauth2.initCodeClient({
      client_id: ids().google, scope: scopesVoor(G_SCOPES, [...new Set([...doelenVan(v), ...extra])]).join(" "), ux_mode: "popup", select_account: false,
      login_hint: v.email, hint: v.email, include_granted_scopes: true,
      callback: (r) => r.error ? fout(new Error(r.error_description || r.error)) : ok(r.code),
      error_callback: (e) => fout(gVensterFout(e, start, "Verbinden mislukt")),
    }).requestCode();
  });
  return code.then(async (c) => {
    const idToken = await blijvendHaak.idToken?.();
    if (!idToken) throw new Error("Log eerst in op Tijdkompas");
    const r = await doorgeefluik("ruil", { code: c, idToken });
    if (r.email && r.email.toLowerCase() !== String(v.email).toLowerCase()) throw new Error(`Je koos ${r.email}; kies ${v.email}`);
    const nv = { ...(verbindingen().find(x => x.id === v.id) || v), blijvend: r.blob, blijvendHier: false };   // nieuw: wel naar de cloud (of de kluis)
    if (extra.length) nv.doelen = [...new Set([...(nv.doelen || ["agenda"]), ...extra])];
    bewaarToken(nv, r); return werkV(nv);
  });
}
const stilBezig = new Map(), stilNetwerk = new Set();   // stilNetwerk: laatste stille vernieuwing mislukte alleen door het netwerk
/** Ongemerkt een nieuwe toegangssleutel halen met de blijvende koppeling; null als dat niet kan. */
export function vernieuwStil(v) {
  if (v?.soort !== "google" || !v.blijvend || !blijvendHaak.idToken) return Promise.resolve(null);
  if (stilBezig.has(v.id)) return stilBezig.get(v.id);
  const p = (async () => {
    stilNetwerk.delete(v.id);
    try {
      const idToken = await blijvendHaak.idToken(); if (!idToken) return null;
      const r = await doorgeefluik("vernieuw", { blob: v.blijvend, idToken });
      const nv = { ...(verbindingen().find(x => x.id === v.id) || v) }; bewaarToken(nv, r); return werkV(nv);
    } catch (e) {
      if (e.netwerk || isNetwerkFout(e)) stilNetwerk.add(v.id);
      // ingetrokken of onleesbaar: niet blijven proberen (dan weer gewoon 'opnieuw verbinden')
      if (e.status === 410) { const nv = { ...(verbindingen().find(x => x.id === v.id) || v) }; delete nv.blijvend; werkV(nv); }
      return null;
    } finally { stilBezig.delete(v.id); }
  })();
  stilBezig.set(v.id, p); return p;
}
// ---------- v212 toegang tot de opslag van een ander (gelinkt) account (koppelen fase 2) ----------
// Bijv. werk (account 2) schrijft in de map Tijdkompas van privé (account 1, de hoofdopslag) en leest daar de kluis.
// Zo'n "losse" verbinding hoort NIET bij de koppelingen van dit account (die gaan naar de cloud en zijn voor agenda/taken):
// alleen het token en (Google) een eigen blijvende sleutel staan op dit apparaat in tk_toegang. De blijvende sleutel maakt
// het doorgeefluik met de inlog van DIT account (uid); alleen deze inlog kan er een nieuwe toegangssleutel mee halen.
// Alleen de map (drive.file / Files.ReadWrite.AppFolder) en de app-opslag van de kluissleutel (drive.appdata).
const TOEGANG = "tk_toegang" + sfx;
export const TOEGANG_DOELEN = ["map", "schijf"];
const toegangLees = () => { try { return JSON.parse(localStorage.getItem(TOEGANG) || "{}") || {}; } catch { return {}; } };
const toegangZet = (x) => { try { localStorage.setItem(TOEGANG, JSON.stringify(x)); } catch {} };
/** Alle losse verbindingen op dit apparaat: [{ id, soort, email, los: true, token?, verloopt?, blijvend?, homeAccountId? }] */
export const toegangen = () => Object.values(toegangLees()).map(x => ({ ...x, los: true, doelen: TOEGANG_DOELEN }));
/** De losse verbinding voor een koppeling (meta: { id, soort, email }) of null als er op dit apparaat nog geen toegang is */
export function losVerbinding(meta) {
  const x = toegangLees()[meta?.id];
  return x && (x.token || x.blijvend || x.homeAccountId) ? { ...x, los: true, doelen: TOEGANG_DOELEN } : null;
}
function losBewaar(v) {
  const alle = toegangLees(), { los, doelen, ...r } = v;
  alle[v.id] = { ...(alle[v.id] || {}), ...r, t: new Date().toISOString() }; toegangZet(alle);
  return { ...alle[v.id], los: true, doelen: TOEGANG_DOELEN };
}
export function toegangWeg(id) { const alle = toegangLees(); delete alle[id]; toegangZet(alle); }
const losStil = new Map();
/** Ongemerkt een nieuwe sleutel voor een losse Google-verbinding (eigen blijvende sleutel via het doorgeefluik); null als dat niet kan */
export function losVernieuwStil(v) {
  if (v?.soort !== "google" || !v.blijvend || !blijvendHaak.idToken) return Promise.resolve(null);
  if (losStil.has(v.id)) return losStil.get(v.id);
  const p = (async () => {
    try {
      const idToken = await blijvendHaak.idToken(); if (!idToken) return null;
      const r = await doorgeefluik("vernieuw", { blob: v.blijvend, idToken });
      const nv = { ...v }; bewaarToken(nv, r); return losBewaar(nv);
    } catch (e) {
      if (e.status === 410 || e.status === 403) { const nv = { ...v }; delete nv.blijvend; losBewaar(nv); }   // ingetrokken of van een andere inlog
      if (e.netwerk || isNetwerkFout(e)) throw new NetwerkFout(v);
      return null;
    } finally { losStil.delete(v.id); }
  })();
  losStil.set(v.id, p); return p;
}
/**
 * Toegang vragen voor de opslag van een ander account (meta = { id, soort, email }).
 * stil: zonder venster (Google: eigen blijvende sleutel; Microsoft: ssoSilent met loginHint), geeft null als dat niet lukt.
 * niet stil (moet binnen een klik starten): één venster met login_hint; Google met blijvende sleutel als het doorgeefluik dat kan.
 */
export async function vraagToegang(meta, { stil = false, blijvend = false } = {}) {
  if (!meta?.id || !meta.email) throw new Error("onbekend account");
  const oud = losVerbinding(meta) || { id: meta.id, soort: meta.soort, email: meta.email };
  if (meta.soort === "ms") {
    if (!ids().microsoft) throw new Error("Microsoft-koppeling is nog niet ingesteld");
    const pca = await msClient(), scopes = scopesVoor(M_SCOPES, TOEGANG_DOELEN);
    let r;
    if (stil) { try { r = await pca.ssoSilent({ scopes, loginHint: meta.email }); } catch { return null; } }
    else { msVrijmaken(); r = await pca.loginPopup({ scopes, loginHint: meta.email }); }
    if (String(r.account?.username || "").toLowerCase() !== meta.email.toLowerCase()) { if (stil) return null; throw new Error(`Je koos ${r.account?.username}; kies ${meta.email}`); }
    return losBewaar({ ...oud, homeAccountId: r.account.homeAccountId });
  }
  const scope = scopesVoor(G_SCOPES, TOEGANG_DOELEN).join(" "), start = Date.now();
  // eigen token-client (niet de gedeelde gClient: die kan in dezelfde klik al een andere koppeling vernieuwen)
  const tokenVraag = (opties) => new Promise((ok, fout) => google.accounts.oauth2.initTokenClient({
    client_id: ids().google, scope, include_granted_scopes: true,
    callback: (r) => r.error ? fout(new Error(r.error_description || r.error)) : ok(r),
    error_callback: (e) => fout(gVensterFout(e, start, "Toestemming mislukt")),
  }).requestAccessToken(opties));
  const metToken = async (r) => {
    const info = await (await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + r.access_token } })).json().catch(() => ({}));
    if (String(info.email || "").toLowerCase() !== meta.email.toLowerCase()) throw new Error(`Je koos ${info.email || "een ander account"}; kies ${meta.email}`);
    if (!TOEGANG_DOELEN.every(d => G_SCOPES[d].every(x => google.accounts.oauth2.hasGrantedAllScopes(r, x)))) throw new Error(`Zet in het venster van Google beide vinkjes aan (map Tijdkompas en de verborgen app-opslag) voor ${meta.email}`);
    const nv = { ...oud }; bewaarToken(nv, r); return losBewaar(nv);
  };
  if (stil) {
    if (oud.token && Date.now() < oud.verloopt) return { ...oud, los: true, doelen: TOEGANG_DOELEN };
    const nv = await losVernieuwStil(oud).catch(() => null); if (nv) return nv;
    // stil === "klik": binnen een klik ongemerkt vragen met login_hint en prompt 'none' (Google toont dan nooit een scherm;
    // lukt het niet — niet ingelogd bij Google in deze browser, nog geen toestemming — dan komt er een fout en tonen we de knop)
    if (stil !== "klik" || !ids().google || !window.google?.accounts?.oauth2) return null;
    try { return await metToken(await tokenVraag({ prompt: "none", hint: meta.email, login_hint: meta.email })); } catch { return null; }
  }
  if (!ids().google) throw new Error("Google-koppeling is nog niet ingesteld (client-ID ontbreekt)");
  if (!window.google?.accounts?.oauth2) { googleClient().catch(() => {}); throw new Error("Google wordt nog geladen — klik nog een keer"); }
  if (blijvend) {   // één venster: code → doorgeefluik → toegangssleutel + blijvende sleutel (voor deze inlog)
    const code = await new Promise((ok, fout) => google.accounts.oauth2.initCodeClient({
      client_id: ids().google, scope, ux_mode: "popup", select_account: false, login_hint: meta.email, hint: meta.email, include_granted_scopes: true,
      callback: (r) => r.error ? fout(new Error(r.error_description || r.error)) : ok(r.code),
      error_callback: (e) => fout(gVensterFout(e, start, "Toestemming mislukt")),
    }).requestCode());
    const idToken = await blijvendHaak.idToken?.(); if (!idToken) throw new Error("Log eerst in op Tijdkompas");
    const r = await doorgeefluik("ruil", { code, idToken });
    if (String(r.email || "").toLowerCase() !== meta.email.toLowerCase()) throw new Error(`Je koos ${r.email || "een ander account"}; kies ${meta.email}`);
    const nv = { ...oud, blijvend: r.blob }; bewaarToken(nv, r); return losBewaar(nv);
  }
  return metToken(await tokenVraag({ prompt: "", hint: meta.email, login_hint: meta.email }));
}

/**
 * v220: één keer opnieuw toestemming geven voor een doel (moet binnen een klik starten: Google opent een venster).
 * Blijvende Google-koppeling: een nieuwe vernieuwsleutel mét dit doel (maakBlijvend vraagt alle doelen van de koppeling, met
 * include_granted_scopes); alleen een gewone sleutel zou na een uur weer worden vervangen door een sleutel zonder dit doel.
 */
export function toestemmingOpnieuw(v, doel) {
  const nu = verbindingen().find(x => x.id === v?.id) || v;
  if (!nu?.email) return Promise.reject(new Error("onbekende koppeling"));
  if (nu.soort === "ms") return koppelMs([doel], nu.email);
  if (nu.blijvend) return maakBlijvend(nu, heeft(nu, doel) ? [] : [doel]);
  return koppelGoogle([doel], nu.email);
}

export async function vernieuw(v) {
  if (v.soort === "ms") { await msToken(v, true); return v; }
  const stil = await vernieuwStil(v); if (stil) return stil;
  const r = await vraagGoogleToken({ prompt: "", hint: v.email, login_hint: v.email, scope: scopesVoor(G_SCOPES, doelenVan(v)).join(" ") });
  bewaarToken(v, r); return werkV(v);
}

// ================= Microsoft =================
let msal = null;
// Een eerder Microsoft-venster dat gesloten of geblokkeerd werd, kan een "bezig"-vlag laten hangen; dan weigert
// MSAL elke nieuwe poging (interaction_in_progress). Vlak voor een nieuwe, door een klik gestarte poging ruimen we die op.
function msVrijmaken() {
  for (const opslag of [sessionStorage, localStorage]) {
    try { for (const k of Object.keys(opslag)) if (k.includes("interaction.status")) opslag.removeItem(k); } catch {}
  }
}
async function msClient() {
  if (msal) return msal;
  if (koppelenUit("microsoft")) throw uitFout("microsoft");
  await laadScript(MSAL_URL, MSAL_SRI);
  const pca = new window.msal.PublicClientApplication({
    auth: { clientId: ids().microsoft, authority: "https://login.microsoftonline.com/common", redirectUri: new URL("auth.html", location.href).href },
    cache: { cacheLocation: "localStorage" },
  });
  await pca.initialize();
  msal = pca; return pca;
}
/** Koppelt een Microsoft-account (werk/school of persoonlijk) voor de gevraagde doelen. Bestaande doelen blijven behouden. */
export async function koppelMs(doelen = ["agenda"], email = "") {
  if (!ids().microsoft) throw new Error("Microsoft-koppeling is nog niet ingesteld (client-ID ontbreekt)");
  if (koppelenUit("microsoft")) throw uitFout("microsoft");
  if (!msal) { msClient().catch(() => {}); throw new Error("Microsoft wordt nog geladen — klik nog een keer"); }
  const oudV = email ? verbindingen().find(x => x.id === "ms:" + email.toLowerCase()) : null;
  const alle = [...new Set([...(oudV ? doelenVan(oudV) : []), ...doelen])];
  msVrijmaken();
  const r = await msal.loginPopup({ scopes: M_SCOPES.basis.concat(alle.flatMap(d => M_SCOPES[d])), ...(email ? { loginHint: email } : { prompt: "select_account" }) });
  const a = r.account, id = "ms:" + a.username.toLowerCase(), oud = verbindingen().find(x => x.id === id);
  return werkV({ ...(oud || {}), id, soort: "ms", email: a.username, naam: a.name || a.username, homeAccountId: a.homeAccountId, primair: false,
                 doelen: [...new Set([...(oud ? doelenVan(oud) : []), ...doelen])] });
}
async function msToken(v, interactief = false) {
  const pca = await msClient();
  let account = pca.getAccountByHomeId(v.homeAccountId);
  if (!account && interactief) {          // gekoppeld op een ander apparaat of met een ander account: hier één keer aanmelden
    msVrijmaken();
    const r = await pca.loginPopup({ scopes: scopesVoor(M_SCOPES, doelenVan(v)), loginHint: v.email, prompt: "select_account" });
    account = r.account; werkV({ ...v, homeAccountId: account.homeAccountId });
    return r.accessToken;
  }
  if (!account) throw new VerlopenFout(v);
  const scopes = scopesVoor(M_SCOPES, doelenVan(v));
  try { return (await pca.acquireTokenSilent({ scopes, account })).accessToken; }
  catch (e) {
    // geen verbinding is iets anders dan een verlopen sessie: dan niet om opnieuw inloggen vragen
    if (!interactief && /network|connectivity|timed_out/i.test(`${e?.errorCode || ""} ${e?.message || ""}`)) throw new NetwerkFout(v);
    if (!interactief) throw new VerlopenFout(v);
    msVrijmaken();
    return (await pca.acquireTokenPopup({ scopes, account })).accessToken;
  }
}
/** Haalt één doel weg van een koppeling; zonder doelen wordt de koppeling helemaal verbroken. */
export async function zonderDoel(v, doel) {
  if (doel === "map") return zetSchil(v.id, false);
  const rest = (v.doelen || ["agenda"]).filter(d => d !== doel && d !== "map");
  if (!rest.length) return ontkoppel(v);
  werkV({ ...v, doelen: rest, rechten: { agenda: rest.includes("agenda") } });
}

export async function ontkoppel(v) {
  try {
    if (v.soort === "google" && v.token && window.google?.accounts) google.accounts.oauth2.revoke(v.token, () => {});
    if (v.soort === "ms") { const pca = await msClient(); const a = pca.getAccountByHomeId(v.homeAccountId); if (a) await pca.clearCache({ account: a }); }
  } catch {}
  zetSchil(v.id, false);
  let l = verbindingen().filter(x => x.id !== v.id);
  if (v.primair) { const g = l.find(x => x.soort === "google"); if (g) g.primair = true; }
  bewaarV(l);
}
export function maakPrimair(v) { bewaarV(verbindingen().map(x => ({ ...x, primair: x.id === v.id }))); }

// ================= API-aanroepen =================
export async function api(v, url, opties = {}) {
  let token;
  if (v.los) {   // v212: toegang tot de opslag van een ander account (alleen op dit apparaat, nooit in je koppelingen)
    v = losVerbinding(v) || v;
    if (v.soort === "google" && isVerlopen(v)) { const nv = await losVernieuwStil(v); if (!nv) throw new VerlopenFout(v); v = nv; }
  }
  if (v.soort === "google") {
    // lukte stil vernieuwen alleen niet door het netwerk, dan is de koppeling niet verlopen: straks opnieuw
    if (!v.los && isVerlopen(v)) { const nv = await vernieuwStil(v); if (!nv) throw stilNetwerk.has(v.id) ? new NetwerkFout(v) : new VerlopenFout(v); v = nv; }
    token = v.token;
  }
  else token = await msToken(v);
  const headers = { Authorization: "Bearer " + token, ...(opties.headers || {}) };
  if (typeof opties.body === "string" && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  let r;
  try { r = await fetch(url, { ...opties, headers }); }
  catch (e) {
    if (!isNetwerkFout(e)) throw e;
    // net wakker of wifi wisselt: lezen één keer opnieuw na een korte pauze (schrijven niet: misschien kwam het wél aan)
    if ((opties.method || "GET").toUpperCase() !== "GET") throw new NetwerkFout(v);
    await pauze(2500);
    try { r = await fetch(url, { ...opties, headers }); } catch (e2) { throw isNetwerkFout(e2) ? new NetwerkFout(v) : e2; }
  }
  if (r.status === 401) {
    if (v.los) {
      if (v.soort === "google") losBewaar({ ...v, verloopt: 0 });
      if (v.blijvend && !opties._nogmaals && v.soort === "google") { const nv = await losVernieuwStil({ ...v, verloopt: 0 }).catch(() => null); if (nv) return api(nv, url, { ...opties, _nogmaals: true }); }
    }
    else if (v.soort === "google") {
      werkV({ ...v, verloopt: 0 });
      if (v.blijvend && !opties._nogmaals) { const nv = await vernieuwStil({ ...v, verloopt: 0 }); if (nv) return api(nv, url, { ...opties, _nogmaals: true }); }
    }
    throw new VerlopenFout(v);
  }
  // v220: ontbrekende toestemming (scope) bij Google → ToestemmingFout (ook bij ruw), niet een onleesbare "Google 403: {…}"
  if (r.status === 403 && v.soort === "google") {
    const t = await r.clone().text().catch(() => "");
    if (SCOPEFOUT.test(t)) throw new ToestemmingFout({ ...v, token }, doelVanUrl(url, opties), t);
  }
  if (opties.ruw) return r;   // v193: het hele antwoord (kopteksten, 308 bij uploaden in delen)
  if ((r.status === 404 || r.status === 410) && opties.weg) return null;
  if (!r.ok) { const f = new Error(`${v.soort === "ms" ? "Microsoft" : "Google"} ${r.status}: ${(await r.text()).slice(0, 180)}`); f.status = r.status; throw f; }
  if (r.status === 204 || opties.tekst) return opties.tekst ? r.text() : null;
  return r.json();
}
const G = "https://www.googleapis.com/calendar/v3", M = "https://graph.microsoft.com/v1.0";
const enc = encodeURIComponent;

/** Agenda's van een account: [{id, naam, kleur, primair, schrijf}] */
export async function agendaLijst(v) {
  if (v.soort === "google") {
    const r = await api(v, `${G}/users/me/calendarList?minAccessRole=reader&maxResults=250`);
    return (r.items || []).map(c => ({ id: c.id, naam: c.summaryOverride || c.summary, kleur: c.backgroundColor || "#888",
      primair: !!c.primary, schrijf: c.accessRole === "owner" || c.accessRole === "writer",
      info: /#(holiday|contacts|weeknum)@/.test(c.id) }));
  }
  const r = await api(v, `${M}/me/calendars?$top=100&$select=id,name,hexColor,canEdit,isDefaultCalendar`);
  return (r.value || []).map(c => ({ id: c.id, naam: c.name, kleur: c.hexColor || "#6f9fd8", primair: !!c.isDefaultCalendar, schrijf: !!c.canEdit,
    info: /verjaardag|birthday|feestdag|holiday/i.test(c.name) }));
}

// Kleuren van losse afspraken, zoals je ze in Google of Outlook hebt gegeven.
// Outlook (v226): de kleur van een categorie staat in je postvakinstellingen (masterCategories, recht MailboxSettings.Read), en dat
// recht vragen we niet meer. Een afspraak noemt alleen de naam van de categorie. Vaste vertaling: de standaardcategorieën van Outlook
// ("Rode categorie", "Blue category", …) en een naam die alleen een kleur is ("Groen", "Donkerblauw") krijgen de kleur van die preset
// (preset0–preset24); een eigen naam ("Werk") geen eigen kleur, dan geldt de kleur van de lijst of agenda in Tijdkompas.
const OUTLOOK_KLEUR = ["#d13438", "#ca5010", "#8e562e", "#c19c00", "#498205", "#038387", "#7a7a00", "#0078d4", "#8764b8", "#a4262c", "#69797e", "#4a5459", "#7a7574",
  "#5d5a58", "#393939", "#750b1c", "#8e4002", "#5c2e10", "#986f0b", "#0b6a0b", "#005b70", "#4b5320", "#004e8c", "#5c2e91", "#6e0811"];
const OUTLOOK_PRESET = { rood: 0, rode: 0, red: 0, oranje: 1, orange: 1, bruin: 2, bruine: 2, brown: 2, geel: 3, gele: 3, yellow: 3,
  groen: 4, groene: 4, green: 4, blauwgroen: 5, blauwgroene: 5, teal: 5, olijf: 6, olijfgroen: 6, olijfgroene: 6, olive: 6,
  blauw: 7, blauwe: 7, blue: 7, paars: 8, paarse: 8, purple: 8, cranberry: 9, staal: 10, steel: 10, grijs: 12, grijze: 12, gray: 12, grey: 12,
  zwart: 14, zwarte: 14, black: 14 };
// donkere variant: preset0–9 → 15–24, staal 10 → 11, grijs 12 → 13
const donkerPreset = (p) => p <= 9 ? p + 15 : p === 10 || p === 12 ? p + 1 : p;
/** Kleur bij de naam van een Outlook-categorie, zonder iets aan Microsoft te vragen ("" = geen vaste kleur) */
export function outlookKleur(naam) {
  let w = String(naam || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z]+/)
    .filter(x => x && x !== "categorie" && x !== "category");
  let donker = false;
  if (w.length === 2 && (w[0] === "donker" || w[0] === "dark")) { donker = true; w = [w[1]]; }
  if (w.length !== 1) return "";
  let p = OUTLOOK_PRESET[w[0]];
  const m = /^(?:donker|dark)(.+)$/.exec(w[0]);
  if (p == null && m && OUTLOOK_PRESET[m[1]] != null) { donker = true; p = OUTLOOK_PRESET[m[1]]; }
  if (p == null) return "";
  return OUTLOOK_KLEUR[donker ? donkerPreset(p) : p] || "";
}
const kleurCache = new Map();
async function googleKleuren(v) {
  if (kleurCache.has(v.id)) return kleurCache.get(v.id);
  let k = {};
  try { const r = await api(v, `${G}/colors`); k = Object.fromEntries(Object.entries(r.event || {}).map(([id, c]) => [id, c.background])); }
  catch (e) { if (e instanceof VerlopenFout) throw e; }   // zonder kleuren gaat het ook
  kleurCache.set(v.id, k); return k;
}

/** Afspraken in [van, tot): [{extId, start, eind, titel, plaats, eigen, kleur}] — herhalingen uitgeklapt, hele-dag-items overgeslagen */
export async function haalAfspraken(v, agendaId, van, tot) {
  const uit = [];
  if (v.soort === "google") {
    const kleuren = await googleKleuren(v);
    let pagina = "";
    do {
      const r = await api(v, `${G}/calendars/${enc(agendaId)}/events?singleEvents=true&orderBy=startTime&maxResults=2500` +
        `&timeMin=${enc(van.toISOString())}&timeMax=${enc(tot.toISOString())}` + (pagina ? `&pageToken=${enc(pagina)}` : ""));
      for (const e of r.items || []) {
        if (e.status === "cancelled" || !e.start?.dateTime) continue;
        if (e.transparency === "transparent") continue;          // staat op "beschikbaar"
        if ((e.attendees || []).some(a => a.self && a.responseStatus === "declined")) continue;
        uit.push({ extId: e.id, start: new Date(e.start.dateTime).toISOString(), eind: new Date(e.end.dateTime).toISOString(),
                   titel: e.summary || "Bezet", plaats: e.location || "", eigen: !!e.extendedProperties?.private?.tijdkompas, kleur: (e.colorId && kleuren[e.colorId]) || "", herhalend: !!e.recurringEventId });
      }
      pagina = r.nextPageToken;
    } while (pagina);
    return uit;
  }
  let url = `${M}/me/calendars/${enc(agendaId)}/calendarView?startDateTime=${enc(van.toISOString())}&endDateTime=${enc(tot.toISOString())}` +
            `&$top=500&$select=id,subject,start,end,showAs,isAllDay,isCancelled,location,categories,type`;
  while (url) {
    const r = await api(v, url, { headers: { Prefer: 'outlook.timezone="UTC"' } });
    for (const e of r.value || []) {
      if (e.isAllDay || e.isCancelled || e.showAs === "free") continue;
      uit.push({ extId: e.id, start: new Date(e.start.dateTime.replace(/Z?$/, "Z")).toISOString(), eind: new Date(e.end.dateTime.replace(/Z?$/, "Z")).toISOString(),
                 titel: e.subject || "Bezet", plaats: e.location?.displayName || "", eigen: (e.categories || []).includes("Tijdkompas"),
                 kleur: (e.categories || []).map(outlookKleur).find(Boolean) || "", herhalend: e.type === "occurrence" || e.type === "exception" });
    }
    url = r["@odata.nextLink"] || "";
  }
  return uit;
}

/** Afspraak aanmaken of bijwerken; geeft het id in de externe agenda terug */
export async function zetAfspraak(v, agendaId, ev, bestaandId) {
  if (v.soort === "google") {
    const body = JSON.stringify({ summary: ev.titel, description: ev.omschrijving, location: ev.plaats || undefined,
      start: { dateTime: ev.start }, end: { dateTime: ev.eind }, ...(ev.tkId ? { extendedProperties: { private: { tijdkompas: ev.tkId } } } : {}),
      // voorlopig: Google toont een eigen afspraak niet gestreept, wel als jij zelf "misschien" hebt gezegd — dus jezelf als
      // deelnemer met "misschien" (alleen in je hoofdagenda, zonder uitnodiging), plus een eigen kleur (grafiet)
      ...(ev.voorlopig ? { status: "tentative", transparency: "opaque", colorId: "8", guestsCanSeeOtherGuests: false,
        ...(ev.misschien && (agendaId === v.email || agendaId === "primary") ? { attendees: [{ email: v.email, responseStatus: "tentative" }] } : {}) } : {}) });
    if (bestaandId) {
      // een eigen blok dat van voorlopig naar definitief gaat (weekplanning → dag ingepland): weer bevestigd, zonder grafietkleur
      const patch = ev.tkId && !ev.voorlopig ? JSON.stringify({ ...JSON.parse(body), status: "confirmed", colorId: null }) : body;
      const r = await api(v, `${G}/calendars/${enc(agendaId)}/events/${enc(bestaandId)}`, { method: "PATCH", body: patch, weg: true });
      if (r) return r.id;
    }
    return (await api(v, `${G}/calendars/${enc(agendaId)}/events`, { method: "POST", body })).id;
  }
  const utc = (iso) => new Date(iso).toISOString().slice(0, 19);
  const body = JSON.stringify({ subject: ev.titel, body: { contentType: "text", content: ev.omschrijving },
    start: { dateTime: utc(ev.start), timeZone: "UTC" }, end: { dateTime: utc(ev.eind), timeZone: "UTC" },
    location: ev.plaats ? { displayName: ev.plaats } : undefined, ...(ev.tkId ? { categories: ["Tijdkompas"], isReminderOn: false } : {}), ...(ev.voorlopig ? { showAs: "tentative" } : ev.tkId ? { showAs: "busy" } : {}) });   // zonder tkId: een gewone afspraak
  if (bestaandId) {
    const r = await api(v, `${M}/me/events/${enc(bestaandId)}`, { method: "PATCH", body, weg: true });
    if (r) return r.id;
  }
  return (await api(v, `${M}/me/calendars/${enc(agendaId)}/events`, { method: "POST", body })).id;
}
/** Titel, locatie en/of tijden van een bestaande afspraak aanpassen (de rest — beschrijving, genodigden — blijft zoals het was) */
export async function wijzigAfspraak(v, agendaId, id, { titel, plaats, start, eind }) {
  if (v.soort === "google") {
    const body = { ...(titel != null ? { summary: titel } : {}), ...(plaats != null ? { location: plaats } : {}), ...(start ? { start: { dateTime: start } } : {}), ...(eind ? { end: { dateTime: eind } } : {}) };
    return api(v, `${G}/calendars/${enc(agendaId)}/events/${enc(id)}`, { method: "PATCH", body: JSON.stringify(body) });
  }
  const utc = (iso) => new Date(iso).toISOString().slice(0, 19);
  const body = { ...(titel != null ? { subject: titel } : {}), ...(plaats != null ? { location: { displayName: plaats } } : {}), ...(start ? { start: { dateTime: utc(start), timeZone: "UTC" } } : {}), ...(eind ? { end: { dateTime: utc(eind), timeZone: "UTC" } } : {}) };
  return api(v, `${M}/me/events/${enc(id)}`, { method: "PATCH", body: JSON.stringify(body) });
}
/** Alleen de tijden van een bestaande afspraak aanpassen (verder blijft alles zoals het was) */
export async function verplaatsAfspraak(v, agendaId, id, start, eind) {
  if (v.soort === "google")
    return api(v, `${G}/calendars/${enc(agendaId)}/events/${enc(id)}`, { method: "PATCH", body: JSON.stringify({ start: { dateTime: start }, end: { dateTime: eind } }) });
  const utc = (iso) => new Date(iso).toISOString().slice(0, 19);
  return api(v, `${M}/me/events/${enc(id)}`, { method: "PATCH", body: JSON.stringify({ start: { dateTime: utc(start), timeZone: "UTC" }, end: { dateTime: utc(eind), timeZone: "UTC" } }) });
}
export async function verwijderAfspraak(v, agendaId, id) {
  if (v.soort === "google") await api(v, `${G}/calendars/${enc(agendaId)}/events/${enc(id)}`, { method: "DELETE", weg: true });
  else await api(v, `${M}/me/events/${enc(id)}`, { method: "DELETE", weg: true });
}

// ================= Takenlijsten: Google Taken en Microsoft To Do (Outlook-taken) =================
const GT = "https://tasks.googleapis.com/tasks/v1";
const datum = (x) => (x ? String(x).slice(0, 10) : "");
const zonderHtml = (s) => String(s || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();

/** Takenlijsten van een account: [{id, naam, standaard}] */
export async function takenlijsten(v) {
  if (v.soort === "google") {
    const r = await api(v, `${GT}/users/@me/lists?maxResults=100`);
    return (r.items || []).map((l, i) => ({ id: l.id, naam: l.title, standaard: i === 0 }));   // de eerste is je standaardlijst
  }
  const uit = [];
  let url = `${M}/me/todo/lists?$top=100`;
  while (url) { const r = await api(v, url); for (const l of r.value || []) uit.push({ id: l.id, naam: l.displayName, standaard: l.wellknownListName === "defaultList", gemarkeerd: l.wellknownListName === "flaggedEmails" }); url = r["@odata.nextLink"] || ""; }
  return uit;
}

/** v225: een nieuwe takenlijst maken (bij verhuizen van een lijst) → id */
export async function maakTakenlijst(v, naam) {
  naam = String(naam || "Tijdkompas").slice(0, 100);
  if (v.soort === "google") return (await api(v, `${GT}/users/@me/lists`, { method: "POST", body: JSON.stringify({ title: naam }) })).id;
  return (await api(v, `${M}/me/todo/lists`, { method: "POST", body: JSON.stringify({ displayName: naam }) })).id;
}

/** Taken in een lijst: [{id, titel, notitie, deadline "JJJJ-MM-DD", klaar, klaarOp}] */
export async function haalTaken(v, lijstId) {
  const uit = [];
  if (v.soort === "google") {
    let pagina = "";
    do {
      const r = await api(v, `${GT}/lists/${enc(lijstId)}/tasks?showCompleted=true&showHidden=true&maxResults=100` + (pagina ? `&pageToken=${enc(pagina)}` : ""));
      for (const t of r.items || []) {
        if (t.deleted) continue;
        uit.push({ id: t.id, titel: t.title || "", notitie: t.notes || "", deadline: datum(t.due), klaar: t.status === "completed", klaarOp: t.completed || "", parent: t.parent || "" });
      }
      pagina = r.nextPageToken;
    } while (pagina);
    return uit;
  }
  let url = `${M}/me/todo/lists/${enc(lijstId)}/tasks?$top=100`;
  while (url) {
    const r = await api(v, url);
    for (const t of r.value || []) uit.push({ id: t.id, titel: t.title || "", notitie: t.body?.contentType === "html" ? zonderHtml(t.body.content) : (t.body?.content || "").trim(),
      deadline: datum(t.dueDateTime?.dateTime), klaar: t.status === "completed", ster: t.importance === "high",
      klaarOp: t.completedDateTime?.dateTime ? new Date(t.completedDateTime.dateTime.replace(/Z?$/, "Z")).toISOString() : "" });
    url = r["@odata.nextLink"] || "";
  }
  return uit;
}

/**
 * Taak aanmaken of bijwerken; geeft het externe id terug.
 * t = {titel, notitie, deadline, klaar, parent?} (Google: parent = bovenliggende taak, zo worden projecten taken met subtaken)
 *   of {…, ster} (Microsoft: ster = "belangrijk" in To Do).
 */
export async function zetTaak(v, lijstId, t, bestaandId) {
  if (v.soort === "google") {
    const body = JSON.stringify({ title: t.titel, notes: t.notitie || "", due: t.deadline ? t.deadline + "T00:00:00.000Z" : null,
      status: t.klaar ? "completed" : "needsAction", ...(t.klaar ? {} : { completed: null }) });
    if (bestaandId) { const r = await api(v, `${GT}/lists/${enc(lijstId)}/tasks/${enc(bestaandId)}`, { method: "PATCH", body, weg: true }); if (r) return r.id; }
    return (await api(v, `${GT}/lists/${enc(lijstId)}/tasks` + (t.parent ? `?parent=${enc(t.parent)}` : ""), { method: "POST", body })).id;
  }
  const body = JSON.stringify({ title: t.titel, body: { content: t.notitie || "", contentType: "text" }, importance: t.ster ? "high" : "normal",
    dueDateTime: t.deadline ? { dateTime: t.deadline + "T00:00:00", timeZone: "UTC" } : null, status: t.klaar ? "completed" : "notStarted" });
  if (bestaandId) { const r = await api(v, `${M}/me/todo/lists/${enc(lijstId)}/tasks/${enc(bestaandId)}`, { method: "PATCH", body, weg: true }); if (r) return r.id; }
  return (await api(v, `${M}/me/todo/lists/${enc(lijstId)}/tasks`, { method: "POST", body })).id;
}
/** Google: taak onder een andere taak hangen (parent "" = bovenste niveau) */
export async function verplaatsTaak(v, lijstId, id, parent) {
  if (v.soort !== "google") return;
  await api(v, `${GT}/lists/${enc(lijstId)}/tasks/${enc(id)}/move` + (parent ? `?parent=${enc(parent)}` : ""), { method: "POST" });
}
export async function verwijderTaak(v, lijstId, id) {
  if (v.soort === "google") await api(v, `${GT}/lists/${enc(lijstId)}/tasks/${enc(id)}`, { method: "DELETE", weg: true });
  else await api(v, `${M}/me/todo/lists/${enc(lijstId)}/tasks/${enc(id)}`, { method: "DELETE", weg: true });
}
