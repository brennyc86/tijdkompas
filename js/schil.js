// Tijdkompas — de "schil" (v193, schil-fase 1 uit het ontwerp): je gegevens ook in je eigen Google Drive of OneDrive.
//
// Een zichtbare map "Tijdkompas" met een LEESMIJ, een leesbaar overzicht en een volledige kopie van je eigen lijsten, taken,
// projecten, koers en instellingen. Fase 1 is ALLEEN KOPIËREN: de Tijdkompas-cloud (Firestore) blijft de bron en wordt hier
// nooit gewijzigd of gewist. Na elke kopie leest Tijdkompas het bestand terug en vergelijkt het met wat het schreef ("gecontroleerd").
//   Google     map "Tijdkompas" in Mijn Drive, scope drive.file: Tijdkompas ziet alleen bestanden die het zelf maakte, niet de rest
//   Microsoft  de app-map "Apps › Tijdkompas" in OneDrive (Files.ReadWrite.AppFolder), ook alleen die map
// Taken (Google Taken / To Do, met projecten als taak) en agenda (Google Agenda / Outlook) lopen via de bestaande koppelingen.
// De verwijzing (dienst-account + map-id) staat op dit apparaat; elk apparaat vindt de map terug op naam (Google) of vast pad (MS).
// Geheime dingen (agenda-abonneerlinks, AI-toegang, koppelingen met tokens) gaan nooit mee in de kopie.
import { opslag, isIk } from "./data.js";
import { verbindingen, heeft, api, VerlopenFout, isNetwerkFout, isToestemmingFout } from "./koppeling.js";
import { modus, sfx } from "./toestemming.js";
import { omgeving, beleid } from "./omgeving.js";

export const MAPNAAM = "Tijdkompas";
export const KOPIE = "tijdkompas-kopie.json", OVERZICHT = "Tijdkompas-overzicht.txt", LEESMIJ = "LEESMIJ.txt", GEDEELD = "tijdkompas-gedeeld.json";
const OPSLAG = "tk_schil" + sfx;
/** v221 (Brendan: "alle data naar je map"): alles gaat mee, behalve de voorbeeldvlag. Tot v220 gingen agenten, gekoppelde accounts,
 *  abonnementen, afspraken en meldingen niet mee. Geheime velden gaan er nog steeds af (die staan versleuteld in de kluis). */
export const NIET_MEE = ["demo"];
/** Geheime velden per onderdeel (zoals js/geheimen.js), plus alles wat naar een sleutel ruikt; ze worden vervangen door geheim: "in je kluis" */
export const GEHEIM = { aiToegang: ["id", "sein", "seinBlob", "seinH"], feeds: ["id"], agendaLinks: ["url"], koppelingen: ["blijvend", "token", "verloopt", "blijvendHier"] };
const GEHEIMVELD = /sleutel|token|secret|geheim|wachtwoord|password|api.?key/i;
export function zonderGeheim(k, w) {
  if (!GEHEIM[k] || !Array.isArray(w)) return w;
  return w.map(x => {
    if (!x || typeof x !== "object") return x;
    const r = {}; let had = false;
    for (const [f, y] of Object.entries(x)) { if (GEHEIM[k].includes(f) || GEHEIMVELD.test(f)) had = true; else r[f] = y; }
    return had ? { ...r, geheim: "in je kluis" } : r;
  });
}

// stand[vId] = { map, mapT, gecontroleerd, tellers, t }; melding = korte tekst voor één toast (bijv. na zelf herstellen)
// prullenbak[vId] = { id, t }: v216 de map Tijdkompas van dat account staat in de prullenbak van Google Drive (terugzetten aanbieden)
// toestemming[vId] = doel ("map" / "schijf"): v220 Google gaf de sleutel zonder die toestemming (scope); knop Toestemming geven
export const schil = { bezig: false, fout: {}, stand: {}, melding: "", herstelFout: "", prullenbak: {}, toestemming: {} };
const luisteraars = new Set();
export const opSchil = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });
const standDaar = () => { try { return JSON.parse(localStorage.getItem(OPSLAG) || "{}") || {}; } catch { return {}; } };
Object.assign(schil.stand, standDaar());
// v215: een ander tabblad kan intussen een andere map gekozen hebben (na zelf herstellen): de nieuwste keuze (mapT) blijft staan
const bewaarStand = () => { try {
  for (const [id, x] of Object.entries(standDaar())) { const h = schil.stand[id]; if (h && x?.map && (x.mapT || 0) > (h.mapT || 0)) { h.map = x.map; h.mapT = x.mapT; } }
  localStorage.setItem(OPSLAG, JSON.stringify(schil.stand));
} catch {} };

/** app.js zet hier of alles geladen is (ingelogd: cloud volledig geladen, zonder laadfouten): nooit een halve stand kopiëren.
 *  v225: hoofd() zet profiel.js: de gekozen hoofdopslag van je profiel ({ id, v }: v = verbinding waarmee dit apparaat erbij kan,
 *  eigen map of losse toegang) of null (niets gekozen, of je bent een gelinkt account); email() = waarmee je bent ingelogd. */
export const schilHaak = { klaar: () => true, hoofd: () => null, email: () => "" };
// v202: in een beheerde omgeving (beleid.eigenOpslag false, bijv. testbv) nooit naar een privé-Drive/OneDrive
export const eigenOpslagMag = () => beleid.eigenOpslag !== false;
export const schilVerbindingen = () => eigenOpslagMag() ? verbindingen().filter(v => heeft(v, "map")) : [];
// ---------- v225: één hoofdopslag ----------
// Heb je een hoofdopslag gekozen (Instellingen → Hoofdopslag van je profiel), dan schrijft Tijdkompas alleen nog dáár. De andere
// mappen op dit apparaat blijven zoals ze waren (na een verhuizing staat er alleen een briefje Tijdkompas-verhuisd.txt bij).
// Niets gekozen: zoals vóór v225 (de kopie naar elke map die aan staat).
const hoofdNu = () => { try { const h = schilHaak.hoofd?.(); return h?.id ? h : null; } catch { return null; } };
/** De mappen waar Tijdkompas de kopie (en LEESMIJ, overzicht, gedeelde lijsten, herstelpunten) in zet */
export function schrijfMappen() {
  const l = schilVerbindingen(), h = hoofdNu();
  return h ? l.filter(v => v.id === h.id) : l;
}
/** De map voor wat maar op één plek staat (bestanden bij taken, schil-lijsten): de gekozen hoofdopslag (ook via losse toegang),
 *  anders de map van het account waarmee je bent ingelogd, anders de eerste map */
export function hoofdMap(email = "") {
  if (!eigenOpslagMag()) return null;
  const h = hoofdNu(), l = schilVerbindingen();
  if (h) return l.find(v => v.id === h.id) || h.v || null;
  let m = String(email || "").toLowerCase();
  if (!m) try { m = String(schilHaak.email?.() || "").toLowerCase(); } catch {}
  return l.find(v => String(v.email || "").toLowerCase() === m) || l[0] || null;
}
/** Alle mappen waar dit apparaat bij kan (om te lezen): je eigen mappen, plus de hoofdopslag als die alleen via losse toegang kan */
export function alleMappen() {
  const l = schilVerbindingen(), h = hoofdNu();
  return h?.v && !l.some(v => v.id === h.v.id) && eigenOpslagMag() ? [...l, h.v] : l;
}
export const dienstNaam = (v) => v.soort === "ms" ? "OneDrive (Apps › Tijdkompas)" : "Google Drive (map Tijdkompas)";
/** v230: waar je de map vindt, in gewone taal */
export const mapPlek = (v) => v.soort === "ms" ? "OneDrive › Mijn bestanden › Apps › Tijdkompas" : "Google Drive › Mijn Drive › Tijdkompas";

// ---------- inhoud ----------
export function stabiel(x) {
  if (Array.isArray(x)) return "[" + x.map(stabiel).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + stabiel(x[k])).join(",") + "}";
  return JSON.stringify(x ?? null);
}
const vanMij = (o) => !o.eigenaar || isIk(o.eigenaar);

/** De kopie van je eigen gegevens (zonder geheimen en zonder de inhoud van andermans lijsten) */
export function maakKopie(d = opslag.d, nu = new Date()) {
  const eigen = d.overzichten.filter(vanMij), ids = new Set(eigen.map(o => o.id));
  const gegevens = {};
  for (const [k, w] of Object.entries(d)) if (!NIET_MEE.includes(k)) gegevens[k] = zonderGeheim(k, w);
  gegevens.overzichten = eigen;
  gegevens.taken = d.taken.filter(x => ids.has(x.overzicht));
  gegevens.projecten = d.projecten.filter(x => ids.has(x.overzicht));
  gegevens.mappen = (d.mappen || []).filter(vanMij);
  gegevens.planning = (d.planning || []).filter(b => !b.overzicht || ids.has(b.overzicht));
  const tellers = { lijsten: eigen.length, taken: gegevens.taken.length, projecten: gegevens.projecten.length, mappen: gegevens.mappen.length, koers: (d.koers || []).length,
    planning: gegevens.planning.length, afspraken: (d.bezet || []).length };
  return {
    app: "tijdkompas", soort: "kopie", versie: 1, gemaakt: nu.toISOString(), omgeving: omgeving.id,
    uitleg: "Kopie van je Tijdkompas (alleen je eigen lijsten). Tijdkompas werkt dit bestand zelf bij; zie LEESMIJ.txt.",
    tellers,
    andermansLijsten: d.overzichten.filter(o => !vanMij(o)).map(o => ({ id: o.id, naam: o.naam || "" })),
    gegevens,
  };
}

/** v217: kopie van de lijsten die iemand anders met je deelt (de inhoud zoals jij hem ziet), zodat echt alles wat je in
 *  Tijdkompas ziet ook in je eigen map staat. Alleen een kopie: de lijst blijft van de eigenaar, wijzigen gaat in Tijdkompas.
 *  Geheime velden (zoals bij de kopie) gaan niet mee; de gegevens van bestanden wel (de bestanden zelf: submap Bestanden). */
export function maakGedeeld(d = opslag.d, nu = new Date()) {
  const lijsten = d.overzichten.filter(o => !vanMij(o) && !o.opslag);
  const naamVan = (o, u) => { const i = o.ledenInfo?.[u] || {}; return String(i.naam || i.email || "iemand").slice(0, 100); };
  return {
    app: "tijdkompas", soort: "gedeeld", versie: 1, gemaakt: nu.toISOString(), omgeving: omgeving.id,
    uitleg: "Kopie van lijsten die iemand anders met jou deelt, zoals jij ze in Tijdkompas ziet. De lijst blijft van de eigenaar; wijzigen gaat in Tijdkompas. Tijdkompas werkt dit bestand zelf bij; zie LEESMIJ.txt.",
    tellers: { lijsten: lijsten.length, taken: d.taken.filter(x => lijsten.some(o => o.id === x.overzicht)).length, projecten: d.projecten.filter(x => lijsten.some(o => o.id === x.overzicht)).length },
    lijsten: lijsten.map(o => ({
      id: o.id, naam: o.naam || "", kleur: o.kleur || "", icoon: o.icoon || "", eigenaar: naamVan(o, o.eigenaar),
      leden: (o.leden || []).map(u => naamVan(o, u)), mensen: o.mensen || [],
      projecten: d.projecten.filter(x => x.overzicht === o.id), taken: d.taken.filter(x => x.overzicht === o.id),
      koers: (d.koers || []).filter(a => a.gedeeld && a.doel?.soort === "lijst" && a.doel.id === o.id),
    })),
  };
}

/** Leesbaar overzicht (lijsten → projecten → open taken), zodat je ook zonder Tijdkompas ziet wat er staat */
export function maakOverzicht(k, gedeeld = null) {
  const g = k.gegevens, r = [`Tijdkompas — overzicht van ${new Date(k.gemaakt).toLocaleString("nl-NL")}`, "",
    `${k.tellers.lijsten} lijsten, ${k.tellers.projecten} projecten, ${k.tellers.taken} taken. Alles staat ook in ${KOPIE}.`, ""];
  const open = (x) => x.status !== "klaar";
  const regel = (x) => `${x.titel || "(zonder titel)"}${x.deadline ? `  [deadline ${x.deadline}]` : ""}`;
  // v217: ook de lijsten die anderen met je delen (staan in tijdkompas-gedeeld.json)
  const alle = [...g.overzichten, ...(gedeeld?.lijsten || []).map(o => ({ ...o, naam: `${o.naam || "Lijst"} (gedeeld door ${o.eigenaar})` }))];
  const proj = [...g.projecten, ...(gedeeld?.lijsten || []).flatMap(o => o.projecten.map(x => ({ ...x, overzicht: o.id })))];
  const tkn = [...g.taken, ...(gedeeld?.lijsten || []).flatMap(o => o.taken.map(x => ({ ...x, overzicht: o.id })))];
  for (const o of alle) {
    r.push(`== ${o.naam || "Lijst"} ==`);
    for (const p of proj.filter(p => p.overzicht === o.id && open(p))) {
      r.push(`  ◆ ${regel(p)}`);
      for (const t of tkn.filter(t => t.project === p.id && open(t))) r.push(`      - ${regel(t)}`);
    }
    for (const t of tkn.filter(t => t.overzicht === o.id && !t.project && open(t))) r.push(`  - ${regel(t)}`);
    r.push("");
  }
  return r.join("\n");
}

export function leesmij(v) {
  const g = v.soort === "google";
  return `Tijdkompas — deze map is van jou
=================================

Deze map maakte Tijdkompas (https://tijdkompas.nl) in ${g ? "je Google Drive (Mijn Drive › Tijdkompas)" : "je OneDrive (Mijn bestanden › Apps › Tijdkompas)"}.
Tijdkompas bewaart je gegevens hier, in je eigen opslag, voor je privacy en zodat je zelf kunt zien en controleren
wat er wordt bewaard. Tijdkompas wil zo min mogelijk zelf opslaan.
Hij is van jou: je kunt hem bekijken, downloaden of weggooien. Gooi je hem weg, dan maakt Tijdkompas hem
bij de volgende keer opnieuw aan (zolang deze koppeling aan staat).

Staat hier alleen dit bestand? Dan is de map net aangemaakt: Tijdkompas zette hem meteen klaar, als bevestiging dat
het koppelen gelukt is. Je gegevens komen erin bij de eerste kopie (meestal binnen een paar minuten).

Wat staat erin?
- ${KOPIE}: een volledige kopie van al je eigen gegevens: lijsten, projecten, taken (met de gesprekken met je AI-agenten),
  koers, planning, afspraken, locaties, werktijden, boodschappen, instellingen, gekoppelde accounts, agenten en meldingen.
  Tijdkompas werkt hem regelmatig bij en controleert daarna of hij goed is aangekomen.
- ${OVERZICHT}: hetzelfde als leesbare lijst, voor als je Tijdkompas niet bij de hand hebt.
- tijdkompas-lijsten.json (als je schil-lijsten hebt): alles van die lijsten wat ${g ? "Google Taken" : "To Do"} niet kan
  bewaren (matrix, duur, streefdatum, wie, AI…). Dit bestand is de bron voor die lijsten. Wat bij een botsing werd overschreven,
  staat erin onder "conflicten".
- ${BESTANDENMAP}/ (als je bestanden of foto's bij taken zet): de bestanden zelf. Bij je eigen lijsten staan ze alleen hier.
  Bij een gedeelde lijst of een taak voor een AI-agent staat er ook een kopie bij Tijdkompas, zodat de anderen of de agent erbij
  kunnen. Oude bestanden van vóór versie 216 staan ook nog bij Tijdkompas, tot jij ze daar laat weghalen (Instellingen → Je eigen
  opslag). Gooi je een bestand of deze map weg, dan staat het eerst in je prullenbak; zet het daar terug als je het nog nodig hebt.
- tijdkompas-gedeeld.json (als iemand een lijst met je deelt): een kopie van die gedeelde lijsten, zoals jij ze ziet.
- tijdkompas-bron.json (alleen als je in de testversie 'Firestore niet meer gebruiken' aanzette): dan is dit bestand de bron van je
  eigen lijsten, taken en instellingen. Niet zelf wijzigen of weggooien; Tijdkompas voegt hierin de wijzigingen van je apparaten samen.
- ${LEESMIJ}: dit bestand.
- tijdkompas-kluis.json (als je de sleutelkluis gebruikt): je koppellinks en API-sleutels, versleuteld (AES-GCM).${g ? "" : `
- tijdkompas-kluissleutel.json: de sleutel van die kluis. LET OP: bij OneDrive kan die alleen in deze map staan. Wie bij je
  OneDrive kan, kan dus ook de kluis openen: de beveiliging is je Microsoft-account. Wil je meer, zet dan in Tijdkompas een extra
  kluiswachtwoord (Instellingen → Agenda's & accounts → Sleutelkluis); dan is dit bestand leeg. Verplaats of wijzig deze bestanden niet.`}

Wat staat er NIET in?
- Geheime links en sleutels (agenda-abonneerlinks, AI-toegang, inloggegevens): in de kopie staat daar "in je kluis"; ze staan
  versleuteld in de kluis.

Gooi je deze map weg?
- Dan staat hij eerst in je prullenbak. Tijdkompas ziet dat en biedt aan hem terug te zetten (Instellingen → Je eigen opslag).
- Tijdkompas bewaart nergens anders een kopie van je bestanden als vangnet: dit is jouw opslag. Op je apparaat staan wel
  herstelpunten van je lijsten en taken (Instellingen → Overig).

Waar kan Tijdkompas bij?
${g ? "- Alleen bij bestanden die Tijdkompas zelf heeft gemaakt (Google-toestemming 'drive.file'), niet bij je andere bestanden."
    : "- Alleen bij deze app-map (Microsoft-toestemming 'Files.ReadWrite.AppFolder'), niet bij je andere bestanden."}
- Je taken staan in ${g ? "Google Taken" : "Microsoft To Do"} en je ingeplande blokken in ${g ? "Google Agenda" : "Outlook"},
  via de koppelingen in Tijdkompas (Instellingen → Koppelingen).

Toegang intrekken: ${g ? "https://myaccount.google.com/permissions" : "https://myapps.microsoft.com (of account.live.com/consent/Manage)"}
De Tijdkompas-cloud houdt (nog) een eigen kopie als reserve; die wordt pas later en alleen na jouw akkoord opgeruimd.
`;
}

// ---------- Google Drive (drive.file) ----------
const GD = "https://www.googleapis.com/drive/v3/files", GU = "https://www.googleapis.com/upload/drive/v3/files";
const MAPTYPE = "application/vnd.google-apps.folder";
const q = (s) => encodeURIComponent(s);
const isId = (id) => typeof id === "string" && /^[A-Za-z0-9_-]{1,200}$/.test(id);

// ---------- v215: precies één map Tijdkompas per account ----------
// Oorzaak van twee mappen (v193–v214): na 'Toestemming geven' startten de kopie (kopieerAlles → googleMap) en de kluis
// (kluisStart → leesUitMap → googleMap) tegelijk. Beide zochten de map, vonden hem (nog) niet en maakten er elk een: in de ene
// kwamen LEESMIJ, overzicht en kopie, de andere bleef leeg. Hetzelfde kon met twee tabbladen, of na het maken als Google de nieuwe
// map nog niet in de zoekresultaten had (zoeken op naam loopt soms even achter; opvragen op id is altijd actueel). Nu:
//  1. alles wat met de map van een Google-account werkt loopt via één slot (navigator.locks: ook over tabbladen heen; zonder
//     navigator.locks per tabblad een wachtrij), zodat er nooit twee keer tegelijk "zoeken of maken" loopt;
//  2. de map-id staat in de verborgen app-opslag van het account (WIJZER, appDataFolder via drive.appdata) en op dit apparaat;
//     die worden eerst gelezen en op id gecontroleerd; zoeken op naam vult aan;
//  3. vindt Tijdkompas meer dan één eigen map Tijdkompas (twee apparaten tegelijk, of van vóór v215), dan herstelt het zelf:
//     de map met bestanden (anders de oudste) blijft, de bestanden uit de andere gaan daarheen, een lege dubbele map gaat naar
//     de prullenbak (niet definitief gewist). Daarna dubbele bestanden in de map samenvoegen (zie ruimDubbeleBestandenOp).
// OneDrive heeft dit probleem niet: de map is de vaste app-map (special/approot) en bestanden worden op pad geschreven
// (PUT op hetzelfde pad = hetzelfde bestand), dus daar kan niets dubbel ontstaan.
export const WIJZER = "tijdkompas-map.json";
const ketting = new Map();   // naam → laatste werk in dit tabblad (alleen als de browser geen navigator.locks heeft)
export const SLOT_WACHT = 120e3;
/** Voert werk() uit met een slot op naam: ook over tabbladen heen (navigator.locks), anders binnen dit tabblad op volgorde.
 *  Niet nesten met dezelfde naam (dan wacht het op zichzelf). */
export function slot(naam, werk) {
  const locks = globalThis.navigator?.locks;
  if (typeof locks?.request === "function") {
    const opties = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? { signal: AbortSignal.timeout(SLOT_WACHT) } : {};
    let begonnen = false;
    return locks.request(naam, opties, () => { begonnen = true; return werk(); }).catch(e => {
      if (!begonnen && (e?.name === "AbortError" || e?.name === "TimeoutError")) throw new Error("je map Tijdkompas is bezig in een ander tabblad; straks opnieuw");
      throw e;
    });
  }
  const voor = ketting.get(naam) || Promise.resolve();
  const nu = voor.then(() => werk());
  ketting.set(naam, nu.catch(() => {}));
  return nu;
}
const mapSlot = (v, werk) => v.soort === "google" ? slot("tijdkompas-map:" + v.id, werk) : werk();

// verborgen app-opslag van het Google-account (appDataFolder, drive.appdata); ook gebruikt door kluis.js voor de kluissleutel
/** Alle bestanden met deze naam in de app-opslag, oudste eerst: [{ id, tekst }] (meerdere = ooit tegelijk gemaakt) */
export async function appdataAlle(v, naam) {
  const r = await api(v, `${GD}?spaces=appDataFolder&q=${q(`name='${naam}' and trashed=false`)}&fields=files(id,createdTime)&orderBy=createdTime`);
  const uit = [];
  for (const f of r.files || []) if (isId(f.id)) uit.push({ id: f.id, tekst: await api(v, `${GD}/${f.id}?alt=media`, { tekst: true }) });
  return uit;
}
/** Schrijft in het oudste bestand met deze naam (of maakt het); dubbele worden nooit weggegooid (lezen voegt samen) */
export async function appdataZet(v, naam, tekst) {
  const r = await api(v, `${GD}?spaces=appDataFolder&q=${q(`name='${naam}' and trashed=false`)}&fields=files(id,createdTime)&orderBy=createdTime`);
  const id = (r.files || []).map(f => f.id).find(isId);
  if (id) { await api(v, `${GU}/${id}?uploadType=media`, { method: "PATCH", body: tekst, headers: { "Content-Type": "application/json" } }); return id; }
  const grens = "tk" + Math.random().toString(36).slice(2);
  const body = `--${grens}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: naam, parents: ["appDataFolder"] })}\r\n` +
               `--${grens}\r\nContent-Type: application/json\r\n\r\n${tekst}\r\n--${grens}--`;
  return (await api(v, `${GU}?uploadType=multipart&fields=id`, { method: "POST", body, headers: { "Content-Type": `multipart/related; boundary=${grens}` } })).id;
}
const wijzerLaatst = new Map();   // vId → map-id dat in de wijzer staat (zoals laatst gelezen/geschreven)
async function wijzerLees(v) {
  if (!heeft(v, "schijf")) return [];
  try {
    const ids = (await appdataAlle(v, WIJZER)).map(x => { try { const j = JSON.parse(x.tekst); return j?.tk === "mapwijzer" && isId(j.map) ? j.map : ""; } catch { return ""; } }).filter(Boolean);
    wijzerLaatst.set(v.id, ids[0] || "");
    return ids;
  } catch (e) { if (e instanceof VerlopenFout) throw e; return []; }   // app-opslag even niet te lezen: dan alleen op id en op naam
}
async function wijzerZet(v, id) {
  if (!heeft(v, "schijf") || wijzerLaatst.get(v.id) === id) return;
  try {
    await appdataZet(v, WIJZER, JSON.stringify({ tk: "mapwijzer", v: 1, map: id, t: new Date().toISOString(),
      uitleg: "Welke map 'Tijdkompas' in je Google Drive de map van Tijdkompas is. Tijdkompas werkt dit zelf bij." }));
    wijzerLaatst.set(v.id, id);
  } catch {}   // lukt het nu niet, dan de volgende keer; de map zelf werkt gewoon
}

const MAPVELDEN = "id,name,mimeType,trashed,createdTime";
/** De map op id (altijd actueel, anders dan zoeken), of null als hij weg/in de prullenbak/geen map is */
async function mapInfo(v, id) {
  if (!isId(id)) return null;
  const m = await api(v, `${GD}/${id}?fields=${MAPVELDEN}`, { weg: true });
  return m && !m.trashed && (!m.mimeType || m.mimeType === MAPTYPE) ? m : null;
}
/** Alles wat (zichtbaar voor Tijdkompas) in een map staat */
async function inhoud(v, map) {
  const uit = []; let blad = "";
  do {
    const r = await api(v, `${GD}?q=${q(`'${map}' in parents and trashed=false`)}&fields=nextPageToken,files(id,name,mimeType,createdTime,modifiedTime)&orderBy=createdTime&pageSize=1000&spaces=drive${blad ? "&pageToken=" + q(blad) : ""}`);
    uit.push(...(r.files || []).filter(f => isId(f.id))); blad = r.nextPageToken || "";
  } while (blad);
  return uit;
}

const mapMemo = new Map();   // vId → { id, vol: laatste volledige controle }: niet bij elke aanroep opnieuw zoeken
const VOL = 10 * 60e3;
/** De map Tijdkompas van dit account. Alleen aanroepen binnen mapSlot(v, …). Elke keer op id gecontroleerd (nooit schrijven in
 *  een map die net in de prullenbak ging); alles nalopen (app-opslag, zoeken, dubbele) hooguit eens per 10 minuten per tabblad,
 *  of als een ander tabblad intussen een andere map koos. */
async function kiesMap(v) {
  const m = mapMemo.get(v.id), hier = standDaar()[v.id]?.map || schil.stand[v.id]?.map || "";
  if (m && m.id === hier && Date.now() - m.vol < VOL && await mapInfo(v, m.id)) return m.id;
  return volledigeKeuze(v, hier);
}
async function volledigeKeuze(v, hier) {
  const wijzers = await wijzerLees(v);
  const r = await api(v, `${GD}?q=${q(`name='${MAPNAAM}' and mimeType='${MAPTYPE}' and 'root' in parents and trashed=false`)}&fields=files(id,createdTime)&orderBy=createdTime&spaces=drive`);
  const kandidaten = [...new Set([...wijzers, hier, ...(r.files || []).map(f => f.id)].filter(isId))];
  const mappen = [];
  for (const id of kandidaten) { const x = await mapInfo(v, id); if (x) mappen.push(x); }
  let id;
  if (!mappen.length) {
    // v216: stond de bekende map in de prullenbak (zelf weggegooid)? Dan blijft Tijdkompas werken met een nieuwe map, maar biedt het
    // aan de oude terug te zetten (Instellingen → Je eigen opslag): daar staan je bestanden en kluis nog in. Nooit een kopie bij de
    // beheerder als vangnet; de herstelpunten op dit apparaat blijven.
    for (const oud of [...new Set([...wijzers, hier].filter(isId))]) {
      const x = await api(v, `${GD}/${oud}?fields=${MAPVELDEN}`, { weg: true }).catch(() => null);
      if (x?.trashed && (!x.mimeType || x.mimeType === MAPTYPE)) {
        if (!schil.prullenbak[v.id]) zegHersteld("Je map Tijdkompas staat in de prullenbak van Google Drive. Zet hem terug via Instellingen → Je eigen opslag (je bestanden staan erin).");
        schil.prullenbak[v.id] = { id: oud, t: Date.now() }; break;
      }
    }
    id = (await api(v, `${GD}?fields=id`, { method: "POST", body: JSON.stringify({ name: MAPNAAM, mimeType: MAPTYPE, parents: ["root"],
      description: "Je eigen gegevens uit Tijdkompas (zie LEESMIJ.txt)", appProperties: { tijdkompas: "map" } }) })).id;
  } else if (mappen.length === 1) id = mappen[0].id;
  else id = await herstelMappen(v, mappen);
  const st = (schil.stand[v.id] ||= {}); st.map = id; st.mapT = Date.now(); bewaarStand();
  mapMemo.set(v.id, { id, vol: Date.now() });
  await wijzerZet(v, id);
  if (mappen.length === 1 && await ruimDubbeleBestandenOp(v, id).catch(e => { schil.herstelFout = String(e?.message || e); return 0; })) zegHersteld("Dubbele bestanden in je map Tijdkompas opgeruimd");
  return id;
}

/** Meer dan één eigen map Tijdkompas: alles naar één map, lege dubbele naar de prullenbak. Geeft de map die blijft. */
async function herstelMappen(v, mappen) {
  const met = [];
  for (const m of mappen) met.push({ ...m, bestanden: await inhoud(v, m.id) });
  // de map met bestanden, anders de oudste (bij gelijke stand op id: elk apparaat kiest dezelfde)
  met.sort((a, b) => (b.bestanden.length > 0) - (a.bestanden.length > 0) || String(a.createdTime || "").localeCompare(String(b.createdTime || "")) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const hoofd = met[0];
  let weg = 0;
  for (const m of met.slice(1)) {
    const gedaan = new Set();
    try {
      // twee rondes: een ander tabblad of apparaat kan er net nog iets in gezet hebben
      for (let ronde = 0; ronde < 2; ronde++) {
        for (const f of ronde ? await inhoud(v, m.id) : m.bestanden) {
          if (gedaan.has(f.id)) continue;
          const x = await api(v, `${GD}/${f.id}?addParents=${hoofd.id}&removeParents=${m.id}&fields=id,parents`, { method: "PATCH", body: "{}" });
          if (Array.isArray(x?.parents) && (!x.parents.includes(hoofd.id) || x.parents.includes(m.id))) throw new Error(`verplaatsen van ${f.name || f.id} niet bevestigd`);
          gedaan.add(f.id);
        }
      }
      // alleen een map waar (voor Tijdkompas) niets meer in staat gaat naar de prullenbak; nooit definitief wissen
      if (!(await inhoud(v, m.id)).filter(f => !gedaan.has(f.id)).length) {
        await api(v, `${GD}/${m.id}?fields=id`, { method: "PATCH", body: JSON.stringify({ trashed: true }) }); weg++;
      }
    } catch (e) { if (e instanceof VerlopenFout) throw e; schil.herstelFout = String(e?.message || e); }   // die map blijft staan; de volgende keer verder
  }
  const n = await ruimDubbeleBestandenOp(v, hoofd.id).catch(e => { schil.herstelFout = String(e?.message || e); return 0; });
  if (weg) zegHersteld("Dubbele map Tijdkompas opgeruimd"); else if (n) zegHersteld("Dubbele bestanden in je map Tijdkompas opgeruimd");
  return hoofd.id;
}

// ---------- dubbele bestanden in de map ----------
/** naam → async (v, versies) → { hoofd: id, tekst? } | null. versies: [{ id, naam, tekst, gemaakt, gewijzigd }], oudste eerst.
 *  hoofd houdt de naam (met tekst als die gegeven is: samengevoegd); de andere worden bewaard onder een andere naam.
 *  null = niet samen te voegen: dan houdt de nieuwste de naam en blijven de andere bewaard. Gezet door kluis.js en schillijst.js. */
export const samenvoegers = new Map();
/** Bestanden die Tijdkompas elke keer opnieuw maakt uit de cloud (kopie, overzicht, LEESMIJ): de nieuwste is de stand */
export const hermaakt = (naam) => naam === LEESMIJ || naam === GEDEELD || /^Tijdkompas-overzicht(-[^/]+)?\.txt$/.test(naam) || /^tijdkompas-kopie(-[^/]+)?\.json$/.test(naam);
export function reserveNaam(naam, f) {
  const datum = String(f.gewijzigd || f.modifiedTime || new Date().toISOString()).slice(0, 10), kort = String(f.id).slice(-6);
  if (naam === "tijdkompas-kluis.json") return `tijdkompas-kluis-oud-${datum}-${kort}.json`;
  const p = naam.lastIndexOf(".");
  return p > 0 ? `${naam.slice(0, p)}-dubbel-${datum}-${kort}${naam.slice(p)}` : `${naam}-dubbel-${datum}-${kort}`;
}
const tijd = (f) => String(f.gewijzigd || f.modifiedTime || f.gemaakt || f.createdTime || "");
/** Eén naam staat meer dan eens in de map: samenvoegen. Met inhoud gaat nooit iets weg: dan samenvoegen en/of bewaren onder
 *  een andere naam. Alleen precies gelijke bestanden, en oudere kopieën van wat Tijdkompas toch opnieuw maakt (hermaakt), gaan
 *  naar de prullenbak (niet definitief). Geeft het id dat de naam houdt. */
async function ruimNaamOp(v, map, naam, bestanden) {
  const versies = [];
  for (const f of bestanden) versies.push({ id: f.id, naam, tekst: await googleLees(v, f.id), gemaakt: f.createdTime || "", gewijzigd: f.modifiedTime || "" });
  const nieuwste = versies.reduce((a, b) => tijd(b) >= tijd(a) ? b : a);
  const prullenbak = (x) => api(v, `${GD}/${x.id}?fields=id`, { method: "PATCH", body: JSON.stringify({ trashed: true }) });
  if (versies.every(x => x.tekst === versies[0].tekst)) { for (const x of versies.slice(1)) await prullenbak(x); return versies[0].id; }
  if (hermaakt(naam)) { for (const x of versies) if (x !== nieuwste) await prullenbak(x); return nieuwste.id; }
  let r = null;
  try { r = await samenvoegers.get(naam)?.(v, versies); } catch { r = null; }
  const hoofd = versies.find(x => x.id === r?.hoofd) || nieuwste;
  if (r && typeof r.tekst === "string") {
    await googleSchrijfId(v, hoofd.id, map, naam, r.tekst, "application/json");
    if (await googleLees(v, hoofd.id) !== r.tekst) throw new Error(`samenvoegen van ${naam} niet gecontroleerd; er is niets hernoemd`);
  }
  for (const x of versies) if (x !== hoofd) await api(v, `${GD}/${x.id}?fields=id`, { method: "PATCH", body: JSON.stringify({ name: reserveNaam(naam, x) }) });
  return hoofd.id;
}
/** Alle namen in de map die meer dan eens voorkomen samenvoegen; geeft hoeveel namen dubbel waren (melden doet de aanroeper) */
async function ruimDubbeleBestandenOp(v, map) {
  const per = new Map();
  for (const f of await inhoud(v, map)) if (f.mimeType !== MAPTYPE && f.name) per.set(f.name, [...(per.get(f.name) || []), f]);
  let n = 0;
  for (const [naam, lijst] of per) if (lijst.length > 1) { bestandMemo.set(map + "/" + naam, await ruimNaamOp(v, map, naam, lijst)); n++; }
  return n;
}
/** Eén korte melding (app.js toont hem als toast) */
function zegHersteld(tekst) { schil.melding = tekst; meld(); }

const bestandMemo = new Map();   // "map/naam" → id: een net gemaakt bestand staat soms nog niet in de zoekresultaten
/** Id van het bestand met deze naam in de map ("" als het er niet is); staat het er meer dan eens, dan eerst samenvoegen */
async function bestandIn(v, map, naam) {
  const sl = map + "/" + naam, m = bestandMemo.get(sl);
  if (m) {
    const x = await api(v, `${GD}/${m}?fields=id,name,trashed,parents`, { weg: true });
    if (x && !x.trashed && (!x.name || x.name === naam) && (!Array.isArray(x.parents) || x.parents.includes(map))) return m;
    bestandMemo.delete(sl);
  }
  const r = await api(v, `${GD}?q=${q(`name='${naam}' and '${map}' in parents and trashed=false`)}&fields=files(id,name,createdTime,modifiedTime)&orderBy=createdTime&spaces=drive`);
  const f = (r.files || []).filter(x => isId(x.id));
  let id = f[0]?.id || "";
  if (f.length > 1) {
    try { id = await ruimNaamOp(v, map, naam, f); zegHersteld("Dubbele bestanden in je map Tijdkompas opgeruimd"); }
    catch (e) { if (e instanceof VerlopenFout) throw e; schil.herstelFout = String(e?.message || e); }   // dan het oudste (overal hetzelfde)
  }
  if (id) bestandMemo.set(sl, id);
  return id;
}
// Grote bestanden (> 4 MB) in delen uploaden: Google accepteert in één keer tot 5 MB, OneDrive tot 4 MB.
// Een deel is 3840 KiB: een veelvoud van 256 KiB (Google) én 320 KiB (OneDrive).
export const GROOT = 4 * 1024 * 1024, BROK = 3840 * 1024;
async function delenNaar(plek, bytes, dienst) {
  let antwoord = null;
  for (let a = 0; a < bytes.length; a += BROK) {
    const b = Math.min(a + BROK, bytes.length);
    const x = await fetch(plek, { method: "PUT", body: bytes.slice(a, b), headers: { "Content-Range": `bytes ${a}-${b - 1}/${bytes.length}` } });
    if (x.status === 308 || x.status === 202) continue;            // Google: 308, OneDrive: 202 = volgende deel
    if (!x.ok) throw new Error(`${dienst} ${x.status} bij uploaden in delen`);
    antwoord = await x.json().catch(() => ({}));
  }
  return antwoord || {};
}
async function googleInDelen(v, id, map, naam, tekst, type) {
  const bytes = new TextEncoder().encode(tekst);
  const r = await api(v, id ? `${GU}/${id}?uploadType=resumable&fields=id` : `${GU}?uploadType=resumable&fields=id`, { method: id ? "PATCH" : "POST",
    body: JSON.stringify(id ? {} : { name: naam, parents: [map] }), ruw: true,
    headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": type, "X-Upload-Content-Length": String(bytes.length) } });
  const plek = r.ok && r.headers.get("Location");
  if (!plek) throw new Error(`Google ${r.status}: uploaden in delen kon niet starten`);
  return (await delenNaar(plek, bytes, "Google")).id || id;
}
const groot = (tekst) => tekst.length > GROOT / 4 && new TextEncoder().encode(tekst).length > GROOT;
/** Nieuwe inhoud in een bestaand bestand (op id) */
async function googleSchrijfId(v, id, map, naam, tekst, type) {
  if (groot(tekst)) return googleInDelen(v, id, map, naam, tekst, type);
  await api(v, `${GU}/${id}?uploadType=media&fields=id`, { method: "PATCH", body: tekst, headers: { "Content-Type": type } }); return id;
}
/** Alleen binnen mapSlot: anders kunnen twee schrijvers tegelijk elk een nieuw bestand met dezelfde naam maken */
async function googleZet(v, map, naam, tekst, type) {
  const id = await bestandIn(v, map, naam);
  if (id) return googleSchrijfId(v, id, map, naam, tekst, type);
  let nid;
  if (groot(tekst)) nid = await googleInDelen(v, null, map, naam, tekst, type);
  else {
    const grens = "tk" + Math.random().toString(36).slice(2);
    const body = `--${grens}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: naam, parents: [map] })}\r\n` +
                 `--${grens}\r\nContent-Type: ${type}\r\n\r\n${tekst}\r\n--${grens}--`;
    nid = (await api(v, `${GU}?uploadType=multipart&fields=id`, { method: "POST", body, headers: { "Content-Type": `multipart/related; boundary=${grens}` } })).id;
  }
  if (isId(nid)) bestandMemo.set(map + "/" + naam, nid);
  return nid;
}
const googleLees = (v, id) => api(v, `${GD}/${id}?alt=media`, { tekst: true });

// ---------- OneDrive (Apps › Tijdkompas) ----------
const MG = "https://graph.microsoft.com/v1.0/me/drive/special/approot";
async function msZet(v, naam, tekst, type) {
  if (tekst.length > GROOT / 4 && new TextEncoder().encode(tekst).length > GROOT) {
    const s = await api(v, `${MG}:/${encodeURIComponent(naam)}:/createUploadSession`, { method: "POST", body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace" } }) });
    if (!s?.uploadUrl) throw new Error("OneDrive gaf geen uploadadres");
    return (await delenNaar(s.uploadUrl, new TextEncoder().encode(tekst), "OneDrive")).id || naam;   // uploadUrl: zonder Authorization
  }
  const r = await api(v, `${MG}:/${encodeURIComponent(naam)}:/content`, { method: "PUT", body: tekst, headers: { "Content-Type": type } });
  return r?.id || naam;
}
async function msLees(v, naam) {
  const meta = await api(v, `${MG}:/${encodeURIComponent(naam)}`, { weg: true });
  if (!meta) return null;
  const r = await fetch(meta["@microsoft.graph.downloadUrl"]);
  if (!r.ok) throw new Error("OneDrive " + r.status);
  return r.text();
}

// ---------- algemeen: een bestand in de map van dit account (voor de schil-lijst) ----------
/** Schrijft een bestand in de map (Google: map Tijdkompas; OneDrive: Apps › Tijdkompas). Grote bestanden in delen. Geeft het bestand-id. */
export async function schrijfInMap(v, naam, tekst, type = "application/json") {
  if (v.soort !== "google") return msZet(v, naam, tekst, type);
  return mapSlot(v, async () => googleZet(v, await kiesMap(v), naam, tekst, type));
}
/** Leest een bestand uit de map (of null als het er niet is) */
export async function leesUitMap(v, naam) {
  if (v.soort !== "google") return msLees(v, naam);
  return mapSlot(v, async () => { const id = await bestandIn(v, await kiesMap(v), naam); return id ? googleLees(v, id) : null; });
}
/** v218: versie van een bestand in de map (Google: modifiedTime + version, OneDrive: eTag), om te zien of een ander apparaat
 *  het veranderde zonder het hele bestand te lezen; "" als het er niet is */
export async function bestandVersie(v, naam) {
  if (v.soort !== "google") { const m = await api(v, `${MG}:/${encodeURIComponent(naam)}?$select=eTag,lastModifiedDateTime`, { weg: true }); return m ? String(m.eTag || m.lastModifiedDateTime || "") : ""; }
  return mapSlot(v, async () => {
    const id = await bestandIn(v, await kiesMap(v), naam); if (!id) return "";
    const m = await api(v, `${GD}/${id}?fields=id,modifiedTime,version`, { weg: true });
    return m ? `${m.modifiedTime || ""}|${m.version || ""}` : "";
  });
}
/** v225: de losse bestanden in de map (niet de submappen, zoals Bestanden) → [{ naam, id }], om bij verhuizen alles mee te nemen.
 *  Google: wat Tijdkompas zelf in de map Tijdkompas zette (drive.file); OneDrive: Apps › Tijdkompas. */
export async function lijstMap(v) {
  if (v.soort === "google") return mapSlot(v, async () => (await inhoud(v, await kiesMap(v))).filter(f => f.mimeType !== MAPTYPE && f.name).map(f => ({ naam: String(f.name), id: f.id })));
  const uit = [];
  let url = `${MG}/children?$select=id,name,file,folder&$top=999`;
  while (url) {
    const r = await api(v, url, { weg: true });
    if (!r) break;
    for (const f of r.value || []) if (f?.name && !f.folder) uit.push({ naam: String(f.name), id: String(f.id || "") });
    url = /^https:\/\/graph\.microsoft\.com\//.test(String(r["@odata.nextLink"] || "")) ? r["@odata.nextLink"] : "";
  }
  return uit;
}
/** De map Tijdkompas van dit Google-account (zoeken of maken, en zo nodig zelf herstellen); voor tests en de instellingen */
export const mapVan = (v) => mapSlot(v, () => kiesMap(v));
/** Vergeet wat dit tabblad over de map weet (zoals na het opnieuw laden van de pagina): de volgende keer alles nalopen */
export function vergeetMapGeheugen() { mapMemo.clear(); bestandMemo.clear(); wijzerLaatst.clear(); subMemo.clear(); }
/** v216: de oude map Tijdkompas uit de prullenbak terugzetten. Daarna staan er even twee mappen; de volgende keer voegt Tijdkompas
 *  ze zelf samen (herstelMappen: de oudste met bestanden blijft, niets gaat verloren). */
export async function mapTerugUitPrullenbak(v) {
  const p = schil.prullenbak[v.id]; if (!p || v.soort !== "google") return false;
  await mapSlot(v, async () => {
    await api(v, `${GD}/${p.id}?fields=id`, { method: "PATCH", body: JSON.stringify({ trashed: false }) });
    mapMemo.delete(v.id); delete schil.prullenbak[v.id];
    const st = (schil.stand[v.id] ||= {}); st.map = p.id; st.mapT = Date.now(); bewaarStand();
    await wijzerZet(v, p.id);
  });
  await mapVan(v);
  meld();
  return true;
}

// ---------- v216: bestanden bij taken in je eigen map (submap Bestanden) ----------
// Google: map Tijdkompas › Bestanden (drive.file: alleen wat Tijdkompas zelf maakte), elk bestand met appProperties
//         { tijdkompas: "bestand", bestand: <bestand-id> }, zodat het ook zonder opgeslagen bestand-id (fid) terug te vinden is.
// OneDrive: Apps › Tijdkompas › Bestanden › <bestand-id> › <naam> (vast pad: schrijven op hetzelfde pad = hetzelfde bestand).
// Binair, in delen boven 4 MB. Weghalen = naar de prullenbak (Google / OneDrive), nooit definitief.
export const BESTANDENMAP = "Bestanden";
const subMemo = new Map();   // "map/Bestanden" → id
async function submap(v, map) {
  const sl = map + "/" + BESTANDENMAP, m = subMemo.get(sl);
  if (m && await mapInfo(v, m)) return m;
  const r = await api(v, `${GD}?q=${q(`name='${BESTANDENMAP}' and mimeType='${MAPTYPE}' and '${map}' in parents and trashed=false`)}&fields=files(id,createdTime)&orderBy=createdTime&spaces=drive`);
  let id = (r.files || []).map(f => f.id).find(isId);
  if (!id) id = (await api(v, `${GD}?fields=id`, { method: "POST", body: JSON.stringify({ name: BESTANDENMAP, mimeType: MAPTYPE, parents: [map],
    description: "Bestanden bij je taken in Tijdkompas", appProperties: { tijdkompas: "bestanden" } }) })).id;
  if (!isId(id)) throw new Error("Google gaf geen map Bestanden");
  subMemo.set(sl, id); return id;
}
const alsBytes = (b) => b instanceof Uint8Array ? b : new Uint8Array(b);
const BID = /^b[a-z0-9]{8,40}$/, MSID = /^[A-Za-z0-9!._-]{1,200}$/;
const MI = "https://graph.microsoft.com/v1.0/me/drive/items/";
const webGoogle = (id) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
/** Het bestand met dit bestand-id in je map (ook als het in de prullenbak staat) → { fid, web, trashed } of null */
export async function zoekBestandInMap(v, bid) {
  if (!BID.test(String(bid))) return null;
  if (v.soort === "google") {
    const r = await api(v, `${GD}?q=${q(`appProperties has { key='bestand' and value='${bid}' }`)}&fields=files(id,trashed,webViewLink)&spaces=drive`);
    const f = (r.files || []).filter(x => isId(x.id)).sort((a, b) => (a.trashed ? 1 : 0) - (b.trashed ? 1 : 0))[0];
    return f ? { fid: f.id, web: String(f.webViewLink || webGoogle(f.id)), trashed: !!f.trashed } : null;
  }
  const r = await api(v, `${MG}:/${BESTANDENMAP}/${bid}:/children?$select=id,name,webUrl`, { weg: true });
  const f = (r?.value || []).find(x => MSID.test(String(x.id)));
  return f ? { fid: String(f.id), web: String(f.webUrl || ""), trashed: false } : null;
}
/** v224: een bestand in je map op zijn id in Drive/OneDrive (fid) → { fid, web, trashed } of null als het er niet (meer) is.
 *  Direct op id: loopt niet achter zoals zoeken (een net gezet bestand is meteen te vinden). OneDrive: weggegooid = weg (het staat
 *  dan in de prullenbak van OneDrive, daar kan Tijdkompas niet bij). */
export async function bestandOpFid(v, fid) {
  if (v.soort === "google") {
    if (!isId(fid)) return null;
    const f = await api(v, `${GD}/${fid}?fields=id,trashed,webViewLink`, { weg: true });
    return f && isId(f.id) ? { fid: f.id, web: String(f.webViewLink || webGoogle(f.id)), trashed: !!f.trashed } : null;
  }
  if (!MSID.test(String(fid))) return null;
  const f = await api(v, MI + encodeURIComponent(fid) + "?$select=id,webUrl,deleted", { weg: true });
  return f && MSID.test(String(f.id || "")) && !f.deleted ? { fid: String(f.id), web: String(f.webUrl || ""), trashed: false } : null;
}
/** Zet een bestand in de submap Bestanden → { fid, web, grootte }. Staat er al een bestand met dit bestand-id, dan krijgt dat
 *  de nieuwe inhoud (nooit twee). naam: zoals het in je Drive/OneDrive komt te staan. */
export async function bestandNaarMap(v, bid, naam, bytes, type = "application/octet-stream") {
  bytes = alsBytes(bytes);
  if (!BID.test(String(bid))) throw new Error("ongeldig bestand-id");
  if (!bytes.length) throw new Error("leeg bestand");
  if (v.soort === "google") return mapSlot(v, async () => {
    const ouder = await submap(v, await kiesMap(v));
    const er = await zoekBestandInMap(v, bid);
    const r = await api(v, er ? `${GU}/${er.fid}?uploadType=resumable&fields=id` : `${GU}?uploadType=resumable&fields=id`, {
      method: er ? "PATCH" : "POST", ruw: true,
      body: JSON.stringify(er ? { trashed: false } : { name: naam, parents: [ouder], appProperties: { tijdkompas: "bestand", bestand: bid } }),
      headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": type, "X-Upload-Content-Length": String(bytes.length) } });
    const plek = r.ok && r.headers.get("Location");
    if (!plek) throw new Error(`Google ${r.status}: uploaden kon niet starten`);
    const id = (await delenNaar(plek, bytes, "Google")).id || er?.fid;
    if (!isId(id)) throw new Error("Google gaf geen bestand terug");
    const m = await api(v, `${GD}/${id}?fields=id,size,webViewLink`);
    return { fid: id, web: String(m?.webViewLink || webGoogle(id)), grootte: +m?.size || bytes.length };
  });
  // v222: staat er al een bestand met dit id (ook met een andere naam), dan dat bijwerken: nooit twee in Bestanden/<id>
  const er = await zoekBestandInMap(v, bid).catch(e => { if (e instanceof VerlopenFout || isNetwerkFout(e)) throw e; return null; });
  const pad = er ? MI + encodeURIComponent(er.fid) : `${MG}:/${BESTANDENMAP}/${bid}/${encodeURIComponent(naam)}`;
  const sep = er ? "/" : ":/";
  let item;
  if (bytes.length > GROOT) {
    const s = await api(v, `${pad}${sep}createUploadSession`, { method: "POST", body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace" } }) });
    if (!s?.uploadUrl) throw new Error("OneDrive gaf geen uploadadres");
    item = await delenNaar(s.uploadUrl, bytes, "OneDrive");
  } else item = await api(v, `${pad}${sep}content`, { method: "PUT", body: bytes, headers: { "Content-Type": type } });
  if (!MSID.test(String(item?.id || ""))) throw new Error("OneDrive gaf geen bestand terug");
  return { fid: String(item.id), web: String(item.webUrl || ""), grootte: +item.size || bytes.length };
}
/** Leest een bestand uit je map (op id; ook als het in de prullenbak staat, zolang de dienst het nog heeft) → Uint8Array of null */
export async function bestandUitMap(v, fid) {
  if (v.soort === "google") {
    if (!isId(fid)) return null;
    const r = await api(v, `${GD}/${fid}?alt=media`, { ruw: true });
    if (r.status === 404 || r.status === 410) return null;
    if (!r.ok) throw new Error(`Google ${r.status} bij het lezen van een bestand`);
    return new Uint8Array(await r.arrayBuffer());
  }
  if (!MSID.test(String(fid))) return null;
  const meta = await api(v, MI + encodeURIComponent(fid), { weg: true });
  if (!meta?.["@microsoft.graph.downloadUrl"]) return null;
  const r = await fetch(meta["@microsoft.graph.downloadUrl"]);
  if (!r.ok) throw new Error("OneDrive " + r.status);
  return new Uint8Array(await r.arrayBuffer());
}
/** Een bestand uit je map naar de prullenbak (niet definitief weg) */
export async function bestandUitMapWeg(v, fid) {
  if (v.soort === "google") { if (isId(fid)) await api(v, `${GD}/${fid}?fields=id`, { method: "PATCH", body: JSON.stringify({ trashed: true }), weg: true }); return; }
  if (MSID.test(String(fid))) await api(v, MI + encodeURIComponent(fid), { method: "DELETE", weg: true });   // OneDrive: naar de prullenbak
}
/** Na een nieuw bestand-id (kopie bij Tijdkompas kreeg een eigen id): het kenmerk in je map bijwerken.
 *  Google: appProperties; v222 OneDrive: de map Bestanden/<id> krijgt de nieuwe naam (het pad ís daar het kenmerk). */
export async function bestandIdInMap(v, fid, bid) {
  if (!BID.test(String(bid))) return;
  if (v.soort === "google") {
    if (!isId(fid)) return;
    await api(v, `${GD}/${fid}?fields=id`, { method: "PATCH", body: JSON.stringify({ appProperties: { bestand: bid } }) });
    return;
  }
  if (!MSID.test(String(fid))) return;
  const f = await api(v, MI + encodeURIComponent(fid) + "?$select=id,parentReference", { weg: true });
  const ouder = String(f?.parentReference?.id || "");
  if (!MSID.test(ouder)) return;
  await api(v, MI + encodeURIComponent(ouder), { method: "PATCH", body: JSON.stringify({ name: bid, "@microsoft.graph.conflictBehavior": "fail" }) });
}

/** v221: alle bestanden van Tijdkompas in je map → Map(bestand-id → { fid, naam }) (voor de volledigheidscontrole).
 *  Google: één zoekvraag op appProperties (waar het bestand ook staat, niet in de prullenbak); OneDrive: de mappen in
 *  Apps › Tijdkompas › Bestanden (map = bestand-id) waar iets in staat. */
export async function bestandIdsInMap(v) {
  const uit = new Map();
  if (v.soort === "google") {
    let blad = "";
    do {
      const r = await api(v, `${GD}?q=${q("appProperties has { key='tijdkompas' and value='bestand' } and trashed=false")}&fields=nextPageToken,files(id,name,appProperties)&pageSize=1000&spaces=drive${blad ? "&pageToken=" + q(blad) : ""}`);
      for (const f of r.files || []) { const bid = f.appProperties?.bestand; if (isId(f.id) && BID.test(String(bid || ""))) uit.set(bid, { fid: f.id, naam: String(f.name || "") }); }
      blad = r.nextPageToken || "";
    } while (blad);
    return uit;
  }
  let url = `${MG}:/${BESTANDENMAP}:/children?$select=id,name,folder&$top=999`;
  while (url) {
    const r = await api(v, url, { weg: true });
    if (!r) break;
    for (const f of r.value || []) if (BID.test(String(f.name || "")) && (f.folder?.childCount ?? 1) > 0) uit.set(f.name, { fid: String(f.id || ""), naam: "" });
    url = /^https:\/\/graph\.microsoft\.com\//.test(String(r["@odata.nextLink"] || "")) ? r["@odata.nextLink"] : "";
  }
  return uit;
}

// ---------- kopiëren met controle ----------
/** Schrijft LEESMIJ, overzicht en kopie naar één account en leest de kopie terug ter controle. */
// v212: achter = "-<account>" als een gelinkt account zijn kopie in de hoofdopslag van een ander account zet (eigen bestandsnamen,
// de LEESMIJ en de kopie van dat account blijven ongemoeid)
export const kopieNaam = (achter = "") => achter ? KOPIE.replace(".json", achter + ".json") : KOPIE;
export const overzichtNaam = (achter = "") => achter ? OVERZICHT.replace(".txt", achter + ".txt") : OVERZICHT;
export async function kopieer(v, d = opslag.d, { altijd = false, achter = "" } = {}) {
  const k = maakKopie(d), tekst = JSON.stringify(k);
  const st = (schil.stand[v.id + achter] ||= {});
  // Veel minder taken dan de vorige kopie (bijv. half geladen of iets misgegaan)? Dan de goede kopie niet automatisch overschrijven.
  const voor = (st.tellers?.taken || 0) + (st.tellers?.projecten || 0), na = k.tellers.taken + k.tellers.projecten;
  if (!altijd && voor >= 10 && na < voor / 2) throw new Error(`kopie overgeslagen: ${na} taken/projecten i.p.v. ${voor} bij de vorige kopie. Klopt dat, kies dan 'Nu kopiëren'`);
  // v217: lijsten die anderen met je delen, als eigen bestand (alleen in je eigen kopie, niet als gelinkt account in de opslag van een ander)
  const gd = achter ? null : maakGedeeld(d), gdTekst = gd && (gd.lijsten.length || st.gedeeld) ? JSON.stringify(gd) : "";
  let terug, gdTerug = "";
  if (v.soort === "google") {
    [terug, gdTerug] = await mapSlot(v, async () => {
      const map = await kiesMap(v); st.map = map;
      if (!achter) await googleZet(v, map, LEESMIJ, leesmij(v), "text/plain; charset=UTF-8");
      await googleZet(v, map, overzichtNaam(achter), maakOverzicht(k, gd), "text/plain; charset=UTF-8");
      const id = await googleZet(v, map, kopieNaam(achter), tekst, "application/json");
      const gid = gdTekst ? await googleZet(v, map, GEDEELD, gdTekst, "application/json") : "";
      return [await googleLees(v, id), gid ? await googleLees(v, gid) : ""];
    });
  } else {
    st.map = "approot";
    // v222: OneDrive maakt een weggegooide app-map bij de volgende keer stil opnieuw (leeg). Was er al een gecontroleerde kopie en
    // is nu alles weg, dan staat de oude map (met je bestanden) waarschijnlijk in de prullenbak van OneDrive: melden, niet stil doorgaan.
    if (!achter && st.gecontroleerd && st.t) {
      const leeg = !(await api(v, `${MG}:/${encodeURIComponent(KOPIE)}?$select=id`, { weg: true })) && !(await api(v, `${MG}:/${encodeURIComponent(LEESMIJ)}?$select=id`, { weg: true }));
      if (leeg) {
        if (!schil.prullenbak[v.id]) zegHersteld("Je map Apps › Tijdkompas in OneDrive is leeg: staat hij in de prullenbak van OneDrive? Zet hem daar terug (je bestanden staan erin). Tijdkompas zet je gegevens intussen opnieuw in de map.");
        schil.prullenbak[v.id] = { ms: true, t: Date.now() };
      } else if (schil.prullenbak[v.id]?.ms) delete schil.prullenbak[v.id];
    }
    if (!st.web) { const r = await api(v, `${MG}?$select=webUrl`, { weg: true }).catch(() => null); if (/^https:\/\//.test(String(r?.webUrl || ""))) st.web = String(r.webUrl); }
    if (!achter) await msZet(v, LEESMIJ, leesmij(v), "text/plain");
    await msZet(v, overzichtNaam(achter), maakOverzicht(k, gd), "text/plain");
    await msZet(v, kopieNaam(achter), tekst, "application/json");
    if (gdTekst) await msZet(v, GEDEELD, gdTekst, "application/json");
    terug = await msLees(v, kopieNaam(achter));
    if (gdTekst) gdTerug = await msLees(v, GEDEELD);
  }
  let goed = false;
  try { goed = stabiel(JSON.parse(terug)) === stabiel(k) && (!gdTekst || stabiel(JSON.parse(gdTerug)) === stabiel(gd)); } catch {}
  if (gd) st.gedeeld = gd.lijsten.length;
  st.t = k.gemaakt; st.tellers = k.tellers; st.gecontroleerd = goed;
  bewaarStand();
  if (!goed) throw new Error("De kopie in je " + dienstNaam(v) + " komt niet overeen met wat Tijdkompas schreef; probeer het opnieuw");
  return st;
}

// ---------- v230: de map meteen aanmaken (Brendan: "altijd wel die map aangemaakt hebben, ook als bevestiging dat het is gelukt") ----------
// Tot v229 kwam de map pas bij de eerste kopie, en die kon stil overslaan (alles nog niet geladen, een laadfout, of je hoofdopslag
// staat bij een ander account): dan stond er niets in je OneDrive terwijl Tijdkompas "gelukt" zei. Nu: meteen de map met LEESMIJ.txt,
// teruglezen ter controle, en pas dan "gelukt". OneDrive: een echte schrijfactie (PUT van LEESMIJ.txt in special/approot), want pas
// dan staat Apps › Tijdkompas er zeker; daarna de webUrl van de map (knop Map openen).
/** Is de map van dit account bevestigd (ooit klaargezet of een gecontroleerde kopie)? */
export const mapBevestigd = (v) => { const st = schil.stand[v?.id] || {}; return !!(st.klaar || st.gecontroleerd); };
/** Zet de map met LEESMIJ.txt klaar en controleert die. Gooit een fout (met de melding van Google of Microsoft) als het niet lukt. */
export async function mapKlaarzetten(v) {
  const st = (schil.stand[v.id] ||= {}), tekst = leesmij(v);
  let terug = null;
  if (v.soort === "google") {
    terug = await mapSlot(v, async () => {
      const map = await kiesMap(v); st.map = map;
      return googleLees(v, await googleZet(v, map, LEESMIJ, tekst, "text/plain; charset=UTF-8"));
    });
  } else {
    st.map = "approot";
    const r = await api(v, `${MG}:/${encodeURIComponent(LEESMIJ)}:/content`, { method: "PUT", body: tekst, headers: { "Content-Type": "text/plain" } });
    if (!r?.id) throw new Error("OneDrive gaf geen bestand terug voor LEESMIJ.txt");
    terug = await msLees(v, LEESMIJ);
    const m = await api(v, `${MG}?$select=webUrl`, { weg: true });
    if (/^https:\/\//.test(String(m?.webUrl || ""))) st.web = String(m.webUrl);
  }
  if (terug !== tekst) throw new Error(`LEESMIJ.txt in je ${dienstNaam(v)} komt niet overeen met wat Tijdkompas schreef; probeer het opnieuw`);
  st.klaar = Date.now();
  bewaarStand(); delete schil.fout[v.id]; delete schil.toestemming[v.id]; meld();
  return st;
}
/** Een fout bij de map of de kopie bij dit account onthouden (zoals de kopie dat al deed) */
export function noteerFout(v, e) {
  if (isToestemmingFout(e)) schil.toestemming[v.id] = e.doel;   // v220: geen onleesbare "Google 403", maar een knop
  schil.fout[v.id] = e instanceof VerlopenFout ? "verbinding verlopen" : isNetwerkFout(e) ? "even geen verbinding" : e?.message || String(e);
  meld();
}
const klaarBezig = new Map();
/** Map klaarzetten, maar nooit twee keer tegelijk voor hetzelfde account; een fout wordt onthouden (schil.fout) en doorgegeven */
export function mapKlaar(v) {
  if (klaarBezig.has(v.id)) return klaarBezig.get(v.id);
  const p = mapKlaarzetten(v).catch(e => { noteerFout(v, e); throw e; }).finally(() => klaarBezig.delete(v.id));
  klaarBezig.set(v.id, p);
  return p;
}
/** Elke map die op dit apparaat aan staat maar nog nooit bevestigd is: nu klaarzetten (bijv. na de update, of op een nieuw apparaat) */
export async function mappenKlaarzetten() {
  if (modus === "demo") return;
  for (const v of schilVerbindingen()) if (!mapBevestigd(v)) await mapKlaar(v).catch(() => {});
}

let loopt = null, laatsteHash = "";
/** Kopie naar alle gekoppelde schil-accounts (niet in demo, niet zonder koppeling). Meerdere aanroepen tegelijk worden er één. */
export function kopieerAlles({ altijd = false } = {}) {
  if (loopt) return loopt;
  if (modus === "demo" || opslag.d.demo || !schrijfMappen().length || !schilHaak.klaar()) return Promise.resolve();
  const h = stabiel(maakKopie(opslag.d, new Date(0))) + stabiel(maakGedeeld(opslag.d, new Date(0))) + schrijfMappen().map(v => v.id).join();
  if (!altijd && h === laatsteHash) return Promise.resolve();
  loopt = (async () => {
    schil.bezig = true; meld();
    try {
      let alles = true;
      for (const v of schrijfMappen()) {
        try { await kopieer(v, opslag.d, { altijd }); delete schil.fout[v.id]; delete schil.toestemming[v.id]; }
        catch (e) { alles = false; noteerFout(v, e); }
      }
      if (alles) laatsteHash = h;
    } finally { schil.bezig = false; loopt = null; meld(); }
  })();
  return loopt;
}

// ---------- automatisch: na wijzigingen (hooguit eens per 10 minuten) en bij het openen ----------
let timer = null, laatst = 0, gestart = false;
const MIN = 10 * 60e3;
function plan() {
  clearTimeout(timer);
  timer = setTimeout(() => { laatst = Date.now(); kopieerAlles(); }, Math.max(30e3, laatst + MIN - Date.now()));
}
export function startSchil() {
  if (gestart || !schilVerbindingen().length) return;
  gestart = true;
  opslag.luister(() => plan());
  setTimeout(() => { laatst = Date.now(); kopieerAlles(); }, 8e3);   // na het laden van de cloud
  setTimeout(() => { mappenKlaarzetten(); }, 3e3);                    // v230: een map die nog nooit bevestigd is meteen klaarzetten
}
