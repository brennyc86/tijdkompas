// Tijdkompas — datamodel en opslag
// Altijd lokaal in localStorage; met een Google-login wordt dezelfde blob ook in je eigen
// Google Drive (verborgen app-map) bewaard, zodat al je apparaten dezelfde planning zien.

import { ontsmet } from "./veilig.js";
import { modus, DATASLEUTEL } from "./toestemming.js";

// v182: per modus een eigen plek (toestemming.js): tijdkompas_v1 = kopie van je account (en, zonder inlog, de oude lokale
// planning van vóór v182), tijdkompas_lokaal = Lokaal (nooit naar de cloud), Demo alleen in dit tabblad (sessionStorage).
const SLEUTEL = DATASLEUTEL;
const OPSLAG = () => modus === "demo" ? sessionStorage : localStorage;

// Wie is er ingelogd (Firebase-uid), of null in lokale modus.
// ik = het Tijdkompas (hoofdaccount) waarvan je de gegevens ziet; familie = alle inlogs die daarbij horen
// (bijv. je privé-, werk- en hobby-account), zodat taken van elk van die inlogs als "van mij" tellen.
export const sessie = { ik: null, familie: [], email: "" };   // email: waarmee je nu bent ingelogd
/** Herstelpunten (kopieën van al je gegevens) op dit apparaat: IndexedDB-database. Eén naam voor app.js en cloud.js. */
export const HP_DB = modus === "lokaal" ? "tijdkompas_herstel_lokaal" : "tijdkompas_herstel";   // Demo maakt er geen (app.js)

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const KWADRANTEN = {
  doen:      { naam: "Doen",       sub: "Urgent · Belangrijk",          urgent: true,  belangrijk: true  },
  plannen:   { naam: "Plannen",    sub: "Niet urgent · Belangrijk",     urgent: false, belangrijk: true  },
  delegeren: { naam: "Delegeren",  sub: "Urgent · Niet belangrijk",     urgent: true,  belangrijk: false },
  schrappen: { naam: "Schrappen",  sub: "Niet urgent · Niet belangrijk", urgent: false, belangrijk: false },
};

// Tweede matrix: impact × inspanning (item.impact / item.inspanning: true = veel, false = weinig, ontbreekt = nog niet ingedeeld)
export const IMPACTVAKKEN = {
  quickwin: { naam: "Quick wins",    sub: "Veel impact · Weinig inspanning",   icoon: "⚡", impact: true,  inspanning: false, kleur: "var(--q-plannen)" },
  groot:    { naam: "Grote klussen", sub: "Veel impact · Veel inspanning",     icoon: "🏔️", impact: true,  inspanning: true,  kleur: "var(--accent)" },
  opvul:    { naam: "Opvullers",     sub: "Weinig impact · Weinig inspanning", icoon: "🧩", impact: false, inspanning: false, kleur: "var(--q-delegeren)" },
  vermijd:  { naam: "Niet doen",     sub: "Weinig impact · Veel inspanning",   icoon: "🪨", impact: false, inspanning: true,  kleur: "var(--q-schrappen)" },
};
/** In welk vak van de impact/inspanning-matrix staat dit? null = nog niet ingedeeld */
export function impactVak(item) {
  if (typeof item?.impact !== "boolean" || typeof item?.inspanning !== "boolean") return null;
  return item.impact ? (item.inspanning ? "groot" : "quickwin") : (item.inspanning ? "vermijd" : "opvul");
}

export function kwadrant(item) {
  if (item.urgent && item.belangrijk) return "doen";
  if (item.belangrijk) return "plannen";
  if (item.urgent) return "delegeren";
  return "schrappen";
}

const STANDAARD_INST = {
  blokMax: 90,          // langste aaneengesloten blok (min)
  blokMin: 15,          // kortste blok (min)
  doenModus: "vragen",
  klaarModus: "vragen", // eerder klaar: vragen | voren (alles naar voren halen) | vorenUitloop (idem, met uitloop)  // een taak die in Doen komt: vragen | weg (anderen wijken) | schuif (alles schuift op)
  agendaDoel: "taak",   // waar ingeplande blokken standaard komen: taak | lijst | vast (zie sync.js)
  vasteAgenda: "",
  raster: 30,           // plannen per half uur: blokken beginnen op een heel of half uur (de rest is pauze)
  buffer: 0,            // extra pauze na een afspraak/blok, bovenop het afronden (min)
  vulgraad: 70,         // max % van de beschikbare tijd per dag inplannen (ruimte voor onverwacht)
  horizon: 14,          // dagen vooruit inplannen
  kalibratie: true,     // schattingen corrigeren met je eigen historie
  schrappenInplannen: false,
};

function leeg() {
  return { versie: 2, mappen: [], koers: [], overzichten: [], projecten: [], taken: [], bezet: [], planning: [],
           locaties: basisLocaties(), beschikbaar: basisBeschikbaar(), afwezig: {}, afspraakRegels: [], verborgen: {}, rolKeuzes: {}, herinneringen: {}, buitenOk: {}, agendas: {}, extern: {}, takenlijsten: {},
           instellingen: { ...STANDAARD_INST }, demo: false, gewijzigd: new Date().toISOString() };
}

// Locaties: reistijd = enkele reis vanaf huis, in minuten
function basisLocaties() {
  return [
    { id: "thuis",   naam: "Thuis",   icoon: "🏠", reistijd: 0 },
    { id: "kantoor", naam: "Kantoor", icoon: "🏢", reistijd: 30 },
  ];
}
// Wanneer ben je überhaupt beschikbaar (wakker, niet slapen/eten)? Vrije-tijd-lijsten plannen hierbinnen.
function basisBeschikbaar() {
  return [{ dagen: [1, 2, 3, 4, 5], van: "07:00", tot: "22:30" }, { dagen: [6, 0], van: "08:30", tot: "22:30" }];
}

// Oudere opslag bijwerken naar het huidige model
function normaliseer(d) {
  const n = { ...leeg(), ...d };
  n.instellingen = { ...STANDAARD_INST, ...(d.instellingen || {}) };
  // van vóór het half-uur-raster: de oude pauze van 10 min zat in het afronden, dus weg
  if (d.instellingen && d.instellingen.raster == null) { n.instellingen.raster = 30; n.instellingen.buffer = 0; }
  for (const k of ["overzichten", "projecten", "taken", "bezet", "planning"]) n[k] ||= [];
  if (!Array.isArray(d.locaties) || !d.locaties.length) n.locaties = basisLocaties();
  if (!n.locaties.some(l => l.id === "thuis")) n.locaties.unshift({ id: "thuis", naam: "Thuis", icoon: "🏠", reistijd: 0 });
  if (!Array.isArray(d.beschikbaar) || !d.beschikbaar.length) n.beschikbaar = basisBeschikbaar();
  n.agendas ||= {}; n.extern ||= {}; n.reisExtern ||= {}; n.reistijden ||= {}; n.takenlijsten ||= {}; n.agendaLinks ||= [];
  for (const o of n.overzichten) {
    o.modus ||= (o.id === "werk" || /werk|kantoor|baan/i.test(o.naam)) ? "vast" : "vrij";
    o.locatie ??= "";
    o.tijden ||= [];
    o.doelAgenda ??= null;
    o.mensen ||= [];                     // mensen zonder Tijdkompas aan wie je taken kunt toewijzen (alleen namen)
    if (o.verdeling !== "verdelen") o.verdeling = "samen";   // samen: alles wordt bij iedereen ingepland · verdelen: pas als het aan jou is toegewezen
  }
  // Mappen: een boom waarin lijsten staan (een lijst bevat nooit een lijst)
  n.mappen = Array.isArray(d.mappen) ? d.mappen : [];
  n.koers = Array.isArray(d.koers) ? d.koers : [];
  // v5 had "lijst onder lijst" (ouder): die groep wordt een map met dezelfde naam, met de lijst zelf erin
  for (const o of n.overzichten) {
    if (!o.ouder) continue;
    const g = n.overzichten.find(x => x.id === o.ouder);
    if (g) {
      const mid = "m_" + g.id;
      if (!n.mappen.some(m => m.id === mid)) n.mappen.push({ id: mid, naam: g.naam, icoon: "📁", kleur: g.kleur, ouder: g.map || "" });
      g.map = mid; o.map = mid;
    }
  }
  for (const o of n.overzichten) delete o.ouder;
  const mapIds = new Set(n.mappen.map(m => m.id));
  for (const m of n.mappen) {
    m.ouder ||= ""; m.icoon ||= "📁"; m.kleur ||= "#8a978e";
    if (!mapIds.has(m.ouder)) m.ouder = "";
  }
  for (const m of n.mappen) {                          // kringen breken (map in zijn eigen submap)
    const gezien = new Set([m.id]); let x = n.mappen.find(y => y.id === m.ouder);
    while (x) { if (gezien.has(x.id)) { m.ouder = ""; break; } gezien.add(x.id); x = n.mappen.find(y => y.id === x.ouder); }
  }
  for (const o of n.overzichten) if (!mapIds.has(o.map)) o.map = "";
  for (const a of n.koers) { a.taken ||= []; a.nee ||= []; a.doel ||= { soort: "", id: "" }; a.status ||= "loopt";
    if (a.doel.soort === "map" && !mapIds.has(a.doel.id) || a.doel.soort === "lijst" && !n.overzichten.some(o => o.id === a.doel.id)) a.doel = { soort: "", id: "" }; }
  for (const t of n.taken) {
    if (!Array.isArray(t.wie)) t.wie = t.toegewezen ? [t.toegewezen] : ["ik"];   // wie doet het (leeg = de hele groep)
    delete t.toegewezen;
    if (!Array.isArray(t.wachtOp)) t.wachtOp = [];
  }
  n.afspraakPlaats = d.afspraakPlaats && typeof d.afspraakPlaats === "object" ? d.afspraakPlaats : {};
  n.tochTonen = d.tochTonen && typeof d.tochTonen === "object" ? d.tochTonen : {};
  n.medisch = d.medisch && typeof d.medisch === "object" ? d.medisch : {};
  n.afspraakVerzoeken = Array.isArray(d.afspraakVerzoeken) ? d.afspraakVerzoeken : [];
  n.afspraakGedaan = d.afspraakGedaan && typeof d.afspraakGedaan === "object" ? d.afspraakGedaan : {};
  // boodschappenlijst (persoonlijk, met je andere apparaten gedeeld via je gebruikersdocument)
  const bs = d.boodschappen && typeof d.boodschappen === "object" ? d.boodschappen : {};
  n.boodschappen = { items: Array.isArray(bs.items) ? bs.items : [], geleerd: bs.geleerd || {}, historie: bs.historie || {}, ketens: Array.isArray(bs.ketens) ? bs.ketens : [], voorkeur: bs.voorkeur || {}, favorieten: Array.isArray(bs.favorieten) ? bs.favorieten : [] };
  delete n.accounts;
  n.versie = 2;
  return ontsmet(n);   // gedeelde en externe gegevens: alleen veilige id's, kleuren, iconen en links
}

let data = laad();
const luisteraars = new Set();

function laad() {
  try {
    const ruw = OPSLAG().getItem(SLEUTEL);
    if (ruw) {
      const d = JSON.parse(ruw);
      if (d.demo && (d.versie || 1) < 2) return demoData();   // oude voorbeelddata: vervangen door nieuwe
      return normaliseer(d);
    }
  } catch (e) { /* privévenster of beschadigd: begin met demo */ }
  if (modus === "lokaal") {
    // Lokaal begint leeg. Stond er van vóór v182 een planning in deze browser zonder inlog (tijdkompas_v1, geen voorbeelddata
    // en geen lijsten van een account), dan begint Lokaal met een kopie daarvan; tijdkompas_v1 zelf blijft ongemoeid.
    const oud = oudeLokalePlanning();
    if (oud) { const d = normaliseer(oud); try { localStorage.setItem(SLEUTEL, JSON.stringify(d)); } catch {} return d; }
    return leeg();
  }
  return demoData();
}
/** De planning van vóór v182 die zonder inlog in deze browser stond (tijdkompas_v1): geen voorbeelddata, met inhoud, en
 *  geen lijst met een eigenaar (dan is het een kopie van een account). Anders null. */
export function oudeLokalePlanning() {
  try {
    const d = JSON.parse(localStorage.getItem("tijdkompas_v1") || "null");
    if (!d || d.demo || !Array.isArray(d.overzichten)) return null;
    if (d.overzichten.some(o => o?.eigenaar) || (d.mappen || []).some(m => m?.eigenaar)) return null;
    return (d.taken?.length || d.projecten?.length || d.overzichten.length) ? d : null;
  } catch { return null; }
}

/** Titel van een ingepland blok: bij een taak in een project "Project: taak" (zo staat het ook in je agenda) */
export function blokTitel(it) {
  const p = it?.type === "taak" && it.project ? data.projecten.find(x => x.id === it.project) : null;
  const ic = (x) => projectIcoon(x) ? projectIcoon(x) + " " : "";    // het icoon van het project komt vooraan, ook in je agenda (deelproject: dat van het grote project)
  const naam = (x) => (x?.kort || "").trim() || x?.titel || "";       // korte naam (als die er is) houdt de agenda overzichtelijk
  return p ? `${ic(p)}${naam(p)}: ${it.titel}` : it?.type === "project" ? `${ic(it)}${naam(it)}` : it?.titel || "";
}
// Blokken volgen de (nieuwe) naam van hun taak en project
function blokTitelsBij() {
  for (const b of data.planning || []) {
    if (!b.item || b.soort === "reis") continue;
    const it = data.taken.find(t => t.id === b.item) || data.projecten.find(x => x.id === b.item);
    if (it) { const t = blokTitel(it); if (t && b.titel !== t) b.titel = t; }
  }
}

export function bewaar({ stil = false } = {}) {
  blokTitelsBij();
  if (!stil) data.gewijzigd = new Date().toISOString();
  try { OPSLAG().setItem(SLEUTEL, JSON.stringify(data)); } catch (e) {}
  luisteraars.forEach(f => f({ stil }));
}

/** v184: alleen wegschrijven in deze browser, zonder iemand te seinen (dus zonder hertekenen) — voor concept-antwoorden
 *  tijdens het typen; de aanroeper regelt zelf de synchronisatie */
export function bewaarStil() { try { OPSLAG().setItem(SLEUTEL, JSON.stringify(data)); } catch (e) {} }

export const opslag = {
  get d() { return data; },
  luister(f) { luisteraars.add(f); },
  vervang(nieuw, opties) { data = normaliseer(nieuw); bewaar(opties); },
  wis() { const ik = sessie.ik; const oud = data; data = leeg(); data.overzichten = [];
          if (ik) { // gedeelde lijsten en mappen van anderen blijven gewoon staan
            data.koppelingen = [];   // ook de koppelingen weg, voor al je inlogs en apparaten
            const anders = oud.overzichten.filter(o => o.eigenaar && !isIk(o.eigenaar)), ids = new Set(anders.map(o => o.id));
            data.overzichten.push(...anders);
            data.mappen = (oud.mappen || []).filter(m => m.eigenaar && !isIk(m.eigenaar));
            data.taken = oud.taken.filter(t => ids.has(t.overzicht)); data.projecten = oud.projecten.filter(p => ids.has(p.overzicht));
          }
          bewaar(); },
  demo() { data = demoData(); bewaar(); },
};

// ---------- opvragen ----------
export const overzicht = id => data.overzichten.find(o => o.id === id);
export const locatie = id => data.locaties.find(l => l.id === id);
// Waar vindt dit plaats? taak → project → lijst ("" = geen vaste plek)
export function effectieveLocatie(item) {
  if (item.locatie) return item.locatie;
  const p = item.project ? data.projecten.find(x => x.id === item.project) : null;
  if (p?.locatie) return p.locatie;
  return overzicht(item.overzicht)?.locatie || "";
}
export const project = id => data.projecten.find(p => p.id === id);
export const taak = id => data.taken.find(t => t.id === id);
export const takenVan = pid => data.taken.filter(t => t.project === pid);
// ---------- kort- en langlopende projecten ----------
// kort: een duidelijk eind (iets wat je oplevert, vaak met deadline). lang: doorlopend, zonder (zicht op een) eind; op te
// knippen in kortlopende deelprojecten (tussendoelen), die met `ouder` naar het langlopende project wijzen.
export const isLang = p => p?.type === "project" && p.looptijd === "lang";
export const deelprojecten = pid => data.projecten.filter(p => p.ouder === pid && p.id !== pid);
export const ouderVan = p => { const o = p?.ouder ? project(p.ouder) : null; return isLang(o) && o.id !== p.id ? o : null; };
/** Het icoon dat bij een project hoort: zijn eigen, of dat van het langlopende project waar het onder valt */
export const projectIcoon = p => p?.icoon || ouderVan(p)?.icoon || "";
/** Een project dat zelf (als één blok werk) ingepland wordt: kortlopend, zonder open taken */
export const zelfInTePlannen = p => p?.type === "project" && !isLang(p) && !p.ai?.aan && !data.taken.some(t => t.project === p.id && t.status !== "klaar");
/** Alle taken onder een project, ook die in zijn deelprojecten (voor een langlopend project) */
export const allesVan = pid => [...takenVan(pid), ...(isLang(project(pid)) ? deelprojecten(pid).flatMap(dp => takenVan(dp.id)) : [])];

export function projectVoortgang(p) {
  const tk = isLang(p) ? allesVan(p.id) : takenVan(p.id);
  const klaar = tk.filter(t => t.status === "klaar").length;
  const schatTaken = tk.reduce((s, t) => s + (t.schatting || 0), 0);
  const werkelijk = tk.reduce((s, t) => s + (t.werkelijk || 0), 0) + (p.werkelijk || 0);
  return { totaal: tk.length, klaar, schatTaken, werkelijk, pct: tk.length ? Math.round(klaar / tk.length * 100) : (p.status === "klaar" ? 100 : 0) };
}

// ---------- wijzigen ----------
function basis() { return { id: uid(), titel: "", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "",
                       schatting: 0, werkelijk: 0, status: "open", links: [], gedeeldMet: [], gemaakt: new Date().toISOString() }; }

// Nieuw begin: zonder lijsten — je maakt ze zelf (of ze ontstaan door een takenlijst te koppelen)
export function startData() { return leeg(); }

export function nieuweTaak(v = {}) {
  const t = { ...basis(), project: null, overzicht: data.overzichten[0]?.id, wie: [mijnId()], wachtOp: [], ...v, type: "taak" };
  if (t.project && !v.overzicht) t.overzicht = project(t.project)?.overzicht || t.overzicht;
  data.taken.push(t); bewaar(); return t;
}
export function nieuwProject(v = {}) {
  const p = { ...basis(), overzicht: data.overzichten[0]?.id, ...v, type: "project" };
  data.projecten.push(p); bewaar(); return p;
}
/** Het actuele object met dit id. Na een synchronisatie (vervang) zijn alle taken nieuwe objecten; een venster dat al open
 *  stond, houdt dan nog de oude kopie vast. Wat je daarin afvinkt of wijzigt, moet op de echte taak terechtkomen. */
/**
 * v204 spoedfix: tijdens het afstemmen met Google Taken / To Do mag de cloud de gegevens niet vervangen door een nieuw object
 * (cloud.js bouw wacht dan even). Anders schreef het afstemmen zijn uitkomst (gekoppeld id, "bekend", afvinken, tijdstip
 * "Laatst") in een oude kopie die daarna weggegooid werd: taken bleven open, kwamen dubbel binnen of "Laatst" bleef staan.
 * Hooguit 90 s (vastgelopen netwerk), daarna gaat de cloud gewoon door.
 */
export const afstemmen = { tot: 0 };
/**
 * v208: schemaversie van de gegevens. Gaat alleen omhoog als een nieuwe versie gegevens zo verandert dat een oudere versie
 * ze verkeerd zou kunnen opslaan. Ziet een app in de cloud een hoger schema dan hij kent, dan schrijft hij niets meer
 * (cloud.js) en vraagt hij om te verversen: een oudere app overschrijft nooit gegevens van een nieuwere.
 */
export const SCHEMA = 2;   // v211: het hoogste schema dat deze app begrijpt (2 = geheimen in de kluis, zie js/geheimen.js)
export const SCHEMA_GEWOON = 1;   // wat de app gewoonlijk schrijft (2 alleen als je de geheimen uit de cloud liet wissen)
export const afstemmenBezig = () => Date.now() < afstemmen.tot;
export function actueel(item) {
  if (!item?.id) return item;
  return data.taken.find(x => x.id === item.id) || data.projecten.find(x => x.id === item.id) || item;
}
export function werkBij(item, v) { const x = actueel(item); Object.assign(x, v); if (x !== item) Object.assign(item, v); bewaar(); }

export function verwijder(item) {
  item = actueel(item);
  data.koers.forEach(a => { a.taken = a.taken.filter(x => x !== item.id); });
  data.taken.forEach(t => { if (t.wachtOp?.includes(item.id)) t.wachtOp = t.wachtOp.filter(x => x !== item.id); });
  if (item.type === "project") {
    data.taken.forEach(t => { if (t.project === item.id) t.project = null; }); // taken blijven los bestaan
    data.projecten.forEach(p => { if (p.ouder === item.id) p.ouder = ""; });   // deelprojecten blijven als losse projecten
    data.projecten = data.projecten.filter(p => p !== item);
    data.planning = data.planning.filter(b => b.item !== item.id);
  } else {
    data.taken = data.taken.filter(t => t !== item);
    data.planning = data.planning.filter(b => b.item !== item.id);
  }
  bewaar();
}

export function koppel(t, pid) {
  t.project = pid || null;
  if (pid) t.overzicht = project(pid).overzicht;
  bewaar();
}

/** Afronden. voor = de AI-toestand vlak vóór het afronden ({ ai, opmerking }), als de aanroeper die al veranderde (goedkeuren);
 *  anders wordt hij hier vastgelegd. Zo kan heropenen de taak terugzetten waar hij stond (bijv. weer ter beoordeling). */
export function rondAf(item, minuten, op = new Date(), voor = null) {
  const kopie = item; item = actueel(item);
  if (item.status !== "klaar") {
    const v = voor || (isAi(item) && AISTATUS[item.ai?.status] ? { ai: item.ai.status, ...(item.ai.opmerking ? { opmerking: item.ai.opmerking } : {}) } : null);
    if (v?.ai && AISTATUS[v.ai]) item.voorAf = { ai: v.ai, ...(v.opmerking ? { opmerking: String(v.opmerking).slice(0, 2000) } : {}) }; else delete item.voorAf;
    if (kopie !== item) { if (item.voorAf) kopie.voorAf = item.voorAf; else delete kopie.voorAf; }
  }
  if (kopie !== item) Object.assign(kopie, { status: "klaar" });        // ook het venster dat hem nog vasthoudt
  item.status = "klaar"; item.klaarOp = new Date(op).toISOString(); item.klaarDoor = mijnId();
  if (minuten != null) item.werkelijk = minuten;
  delete item.gepland;
  data.planning = data.planning.filter(b => !(b.item === item.id && new Date(b.start) > new Date()));
  bewaar();
}
/** Waar stond deze AI-taak vóór het afronden? Uit voorAf (sinds v148), anders afgeleid uit het logboek (oudere taken):
 *  de laatste statusmelding van de agent, of 'open' als jij hem daarna terugstuurde. */
export function voorAfVan(item) {
  if (item?.voorAf?.ai && AISTATUS[item.voorAf.ai]) return item.voorAf;
  if (!item?.ai) return null;
  const namen = Object.fromEntries(Object.entries(AISTATUS).map(([k, v]) => [v, k]));
  for (const l of [...(item.ai.log || [])].reverse()) {
    const tekst = String(l.tekst || "");
    if (l.door === "jij" && /^Teruggestuurd/.test(tekst)) return { ai: "open", opmerking: tekst.replace(/^Teruggestuurd:\s*/, "").slice(0, 2000) };
    if (l.door && l.door !== "jij") { const m = tekst.match(/Status: (Nog te doen|AI is bezig|Ter beoordeling)/); if (m) return { ai: namen[m[1]] }; }
  }
  return null;
}
/** Heropenen: terug naar open, en een AI-taak terug naar waar hij stond vóór het afronden/goedkeuren. Geeft die AI-status terug (of ""). */
export function heropen(item) {
  const kopie = item; item = actueel(item);
  const was = item.status === "klaar", v = was ? voorAfVan(item) : null;
  item.status = "open"; delete item.klaarOp; delete item.klaarDoor; delete item.voorAf;
  if (v && item.ai && isAi(item)) {
    const log = [...(item.ai.log || []), { id: "h" + Date.now().toString(36), t: new Date().toISOString(), door: "jij", tekst: `Heropend — weer: ${AISTATUS[v.ai]}` }].slice(-30);
    item.ai = { ...item.ai, status: v.ai, opmerking: v.ai === "open" ? (v.opmerking || item.ai.opmerking || "") : (item.ai.opmerking || ""), log };
  }
  if (kopie !== item) { kopie.status = "open"; delete kopie.klaarOp; delete kopie.klaarDoor; delete kopie.voorAf; if (item.ai) kopie.ai = item.ai; }
  bewaar();
  return v && item.ai && isAi(item) ? v.ai : "";
}

// ---------- mappen ----------
export const map = id => data.mappen.find(m => m.id === id);
export const submappen = (id = "") => data.mappen.filter(m => (m.ouder || "") === id);
export const lijstenIn = (id = "") => data.overzichten.filter(o => (o.map || "") === id);
/** Alle lijst-id's in deze map en alle mappen daaronder */
export function lijstenOnder(id) {
  const uit = lijstenIn(id).map(o => o.id);
  for (const m of submappen(id)) uit.push(...lijstenOnder(m.id));
  return uit;
}
export function mappenOnder(id) { return submappen(id).flatMap(m => [m.id, ...mappenOnder(m.id)]); }
/** Pad van de hoofdmap tot en met deze map */
export function mapPad(id) { const uit = []; let m = map(id); while (m && uit.length < 50) { uit.unshift(m); m = map(m.ouder); } return uit; }
export const diepteVan = (mapId) => mapPad(mapId).length;
/** Boom plat gemaakt: [{soort: "map"|"lijst", x, diepte}] — eerst mappen, dan lijsten */
export function boom(id = "", diepte = 0) {
  const uit = [];
  for (const m of submappen(id)) uit.push({ soort: "map", x: m, diepte }, ...boom(m.id, diepte + 1));
  for (const o of lijstenIn(id)) uit.push({ soort: "lijst", x: o, diepte });
  return uit;
}
/** Lijsten in boomvolgorde */
export const lijstVolgorde = () => boom().filter(r => r.soort === "lijst").map(r => r.x);
/** Lijst-id's voor een sleutel uit de lijstkeuze: "m:<map>" of een lijst-id */
export const idsVan = (sleutel) => sleutel.startsWith("m:") ? lijstenOnder(sleutel.slice(2)) : [sleutel];

// ---------- wie doet wat ----------
// Persoon-id's: Firebase-uid (lid van een gedeelde lijst), "ik" (zonder inloggen) of "~Naam" (iemand zonder Tijdkompas)
export const mijnId = () => sessie.ik || "ik";
export const isIk = id => id === "ik" || (!!sessie.ik && id === sessie.ik) || (!!id && (sessie.familie || []).includes(id));
/** Leden van een lijst of map behalve jij (en je eigen andere inlogs) */
export const anderen = x => (x?.leden || []).filter(u => !isIk(u));
export function personen(o) {
  if (!o) return [{ id: mijnId(), naam: "Ik", ik: true }];
  const uit = [{ id: mijnId(), naam: "Ik", ik: true }];
  for (const u of o.leden || []) if (!isIk(u)) uit.push({ id: u, naam: o.ledenInfo?.[u]?.naam || o.ledenInfo?.[u]?.email || "Lid", lid: true });
  for (const n of o.mensen || []) uit.push({ id: "~" + n, naam: n });
  return uit;
}
export function naamVanPersoon(id, o) {
  if (isIk(id)) return "ik";
  if (id?.startsWith("~")) return id.slice(1);
  for (const x of o ? [o] : data.overzichten) { const l = x.ledenInfo?.[id]; if (l) return l.naam || l.email; }
  return "iemand";
}
// ---------- AI-taken ----------
// item.ai = { aan, status: "open" | "bezig" | "beoordelen", deeltaken: [{ id, titel, klaar }], log: [{ id, t, door, tekst }], opmerking }
// Een AI met jouw AI-link mag eraan werken, eigen deeltaken bijhouden en hem "ter beoordeling" zetten; afvinken doe jij.
// Taken in een AI-project horen er ook bij (zonder dat je ze elk apart hoeft aan te wijzen).
export const AISTATUS = { open: "Nog te doen", bezig: "AI is bezig", beoordelen: "Ter beoordeling" };
export const aiProject = t => t?.type === "taak" && t.project ? data.projecten.find(p => p.id === t.project && p.ai?.aan) || null : null;
export const isAi = t => !!(t?.ai?.aan || aiProject(t));
/** Aan welke agent (AI-toegang) is dit gegeven? Bij een taak in een AI-project: de agent van het project */
export const aiAgent = t => (t?.ai?.aan && t.ai.agent) || aiProject(t)?.ai?.agent || "";
// v197: "Handmatig" = de eigenaar zelf (geen AI-link). Een taak of deeltaak kan een eigen agent hebben die afwijkt van die van het
// project (aiAgent kijkt eerst naar de taak zelf); zo kan ook één taak in een Grok-project voor Claude of voor jou (handmatig) zijn.
export const HANDMATIG = "handmatig", HANDNAAM = "Voor jou";
export const isHandmatig = t => aiAgent(t) === HANDMATIG;
// v239: een deeltaak van een agent die de eigenaar zelf moet doen ("Voor jou te doen" op het AI-scherm). Herkend aan het 🖐 aan het
// begin van de titel: de agent zet `voor_eigenaar: true` (dan zet de app het 🖐 ervoor) of begint de titel zelf met 🖐 (oude manier).
// Bewust in de titel en niet in een eigen veld: oudere apparaten en de AI-link houden de titel heel, een extra veld zouden ze wegschrijven.
export const HAND_TEKEN = "🖐";
export const isVoorJouDeel = y => /^\s*🖐/u.test(String(y?.titel ?? y ?? ""));
/** Titel zonder 🖐 en zonder "Voor jou:" / "Voor Brendan:" / "Voor de eigenaar:" ervoor (om te tonen en voor te lezen) */
export const voorJouTitel = t => String(t || "").replace(/^\s*🖐\uFE0F?\s*/u, "").replace(/^[Vv]oor\s+(?:jou|de eigenaar|[A-Z][\p{L}-]{1,30})\s*:\s*/u, "").trim() || String(t || "").trim();
/** Wijkt de agent van deze taak af van die van zijn project? → de agent van het project (anders "") */
export const afwijkendVan = t => { const p = aiProject(t); return p && t?.ai?.aan && t.ai.agent && t.ai.agent !== p.ai.agent ? p.ai.agent : ""; };
/** Alle agenten die je een taak kunt geven: je eigen, plus (ingelogd) die van je gekoppelde accounts — app.js vult dit in */
export const agentHaak = { alle: () => data.aiToegang || [] };
export const agentNaam = aid => aid === HANDMATIG ? HANDNAAM : agentHaak.alle().find(a => a.aid === aid)?.naam || "AI";
export const aiStatus = t => t?.ai?.status && AISTATUS[t.ai.status] ? t.ai.status : "open";

const wieVan = t => Array.isArray(t.wie) ? t.wie : (t.toegewezen ? [t.toegewezen] : [mijnId()]);
/** Is dit (ook) mijn taak? Een lijst zonder anderen is altijd van jou. */
// Samen: alles wat niet uitdrukkelijk van een ander is. Verdelen: alleen wat (ook) aan jou is toegewezen.
export function isMijn(t) {
  if (isAi(t) && !isHandmatig(t)) return false;    // werk voor de AI: niet in jouw agenda inplannen (handmatig = voor jou: wel)
  if (t.type === "project") return true;
  const w = wieVan(t);
  if (w.some(isIk)) return true;
  return !w.length && overzicht(t.overzicht)?.verdeling !== "verdelen";
}
export const isTeam = t => t.type !== "project" && !wieVan(t).length;
export const wie = wieVan;

// ---------- afhankelijkheden: taak A wacht op taak B ----------
/** De open taken waar deze taak nog op wacht */
export const wachtNogOp = t => (t.wachtOp || []).map(taak).filter(x => x && x.status !== "klaar");
/** Open taken die op deze taak wachten */
export const wachtenOp = t => data.taken.filter(x => x.status !== "klaar" && (x.wachtOp || []).includes(t.id));
/** Zou "a wacht op b" een kringetje maken? */
export function maaktKring(a, b) {
  const gezien = new Set(), stapel = [b];
  while (stapel.length) {
    const x = stapel.pop(); if (x === a) return true;
    if (gezien.has(x)) continue; gezien.add(x);
    stapel.push(...(taak(x)?.wachtOp || []));
  }
  return false;
}

// ---------- links (mail e.d.) ----------
export function linkInfo(url) {
  let h = "";
  try { h = new URL(url).hostname; } catch { return { soort: "link", label: url, icoon: "🔗" }; }
  if (h === "mail.google.com") return { soort: "gmail", label: "Gmail", icoon: "✉️" };
  if (/outlook\.(office|office365|live)\.com$/.test(h) || h === "outlook.cloud.microsoft") return { soort: "outlook", label: "Outlook", icoon: "📧" };
  if (h === "docs.google.com" || h === "drive.google.com") return { soort: "drive", label: "Google Drive", icoon: "📄" };
  if (h.endsWith("sharepoint.com") || h.endsWith("onedrive.live.com")) return { soort: "ms", label: "SharePoint/OneDrive", icoon: "📄" };
  if (h === "github.com") return { soort: "github", label: "GitHub", icoon: "🐙" };
  return { soort: "link", label: h.replace(/^www\./, ""), icoon: "🔗" };
}

// ---------- kalibratie: hoe goed schat je? ----------
export function kalibratie(overzichtId) {
  const af = data.taken.filter(t => t.status === "klaar" && t.schatting > 0 && t.werkelijk > 0 && (!overzichtId || t.overzicht === overzichtId));
  if (af.length < 3) return { factor: 1, n: af.length };
  const s = af.reduce((a, t) => a + t.schatting, 0), w = af.reduce((a, t) => a + t.werkelijk, 0);
  return { factor: w / s, n: af.length };
}

// ---------- demo ----------
function basisOverzichten() {
  return [
    { id: "werk", naam: "Werk", kleur: "#d8a24e", icoon: "💼", modus: "vast", locatie: "kantoor", doelAgenda: null, tijden: [
        { dagen: [1, 2, 4], van: "09:00", tot: "17:00", locatie: "kantoor" },
        { dagen: [3, 5], van: "08:30", tot: "16:30", locatie: "thuis" } ] },
    { id: "prive", naam: "Privé", kleur: "#6fb38a", icoon: "🏠", modus: "vrij", locatie: "thuis", doelAgenda: null, tijden: [] },
  ];
}

function dagPlus(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

function demoData() {
  const d = leeg(); d.demo = true; d.overzichten = basisOverzichten();
  d.locaties.push({ id: "haven", naam: "Jachthaven", icoon: "⚓", reistijd: 25 }, { id: "club", naam: "Clubhuis", icoon: "🏛️", reistijd: 15 });
  d.overzichten.push(
    { id: "boot", naam: "Boot", kleur: "#6f9fd8", icoon: "⛵", modus: "vrij", locatie: "haven", doelAgenda: null, tijden: [] },
    { id: "club", naam: "Zeilvereniging", kleur: "#c48ed8", icoon: "🏛️", modus: "vast", locatie: "club", doelAgenda: null,
      tijden: [{ dagen: [3], van: "19:30", tot: "22:00", locatie: "club" }] });
  const P = (v) => { const p = { ...basis(), type: "project", locatie: "", ...v }; d.projecten.push(p); return p; };
  const T = (v) => { const t = { ...basis(), type: "taak", project: null, locatie: "", ...v }; d.taken.push(t); return t; };

  const pres = P({ overzicht: "werk", titel: "Presentatie boordcomputer", urgent: true, belangrijk: true, deadline: dagPlus(6), streef: dagPlus(4), schatting: 480,
                   notitie: "Demo voor klant, inclusief testopstelling.", links: [{ url: "https://mail.google.com/mail/u/0/#inbox", label: "Uitnodiging klant" }] });
  d.overzichten[0].mensen = ["Sanne"];
  const slides = T({ overzicht: "werk", project: pres.id, titel: "Slides opzetten", urgent: true, belangrijk: true, schatting: 120, deadline: dagPlus(4) });
  const opst = T({ overzicht: "werk", project: pres.id, titel: "Testopstelling controleren", urgent: true, belangrijk: true, schatting: 90, deadline: dagPlus(5), locatie: "kantoor", wie: ["~Sanne"] });
  T({ overzicht: "werk", project: pres.id, titel: "Generale repetitie", urgent: false, belangrijk: true, schatting: 60, streef: dagPlus(5), wie: ["ik", "~Sanne"], wachtOp: [slides.id, opst.id] });
  T({ overzicht: "werk", project: pres.id, titel: "Offerte-concept", urgent: false, belangrijk: true, schatting: 45, werkelijk: 70, status: "klaar", klaarOp: new Date().toISOString() });

  const site = P({ overzicht: "werk", titel: "Website vernieuwen", urgent: false, belangrijk: true, streef: dagPlus(30), schatting: 900 });
  T({ overzicht: "werk", project: site.id, titel: "Teksten NL/EN nalopen", schatting: 120, belangrijk: true });
  T({ overzicht: "werk", project: site.id, titel: "Portfolio-foto's kiezen", schatting: 60, belangrijk: true, werkelijk: 50, status: "klaar" });

  T({ overzicht: "werk", titel: "Reageren op leveranciersmail", urgent: true, belangrijk: false, schatting: 15,
      links: [{ url: "https://outlook.office.com/mail/inbox", label: "Mail leverancier" }] });
  T({ overzicht: "werk", titel: "Reiskosten declareren", urgent: true, belangrijk: false, schatting: 20, deadline: dagPlus(2) });
  T({ overzicht: "werk", titel: "Tijdschrijven bijwerken", schatting: 15, werkelijk: 25, status: "klaar", urgent: true, belangrijk: false });

  const boot = P({ overzicht: "boot", titel: "Boot winterklaar", urgent: false, belangrijk: true, deadline: dagPlus(20), schatting: 600 });
  T({ overzicht: "boot", project: boot.id, titel: "Motor conserveren", schatting: 180, belangrijk: true });
  T({ overzicht: "boot", project: boot.id, titel: "Zeilen naar zeilmaker", schatting: 90, belangrijk: true, urgent: true, deadline: dagPlus(8) });
  T({ overzicht: "boot", project: boot.id, titel: "Winterzeil bestellen", schatting: 30, werkelijk: 30, status: "klaar", belangrijk: true, locatie: "thuis" });

  T({ overzicht: "club", titel: "Wedstrijdkalender bespreken", schatting: 60, belangrijk: true, deadline: dagPlus(9) });

  T({ overzicht: "prive", titel: "Verzekering vergelijken", schatting: 60, belangrijk: true, streef: dagPlus(10) });
  T({ overzicht: "prive", titel: "Verjaardagscadeau regelen", schatting: 30, urgent: true, belangrijk: true, deadline: dagPlus(3) });
  T({ overzicht: "prive", titel: "Oude kabels uitzoeken", schatting: 45, urgent: false, belangrijk: false });
  T({ overzicht: "prive", titel: "Belastingaangifte voorbereiden", schatting: 90, werkelijk: 150, status: "klaar", belangrijk: true });
  const jaar = new Date().getFullYear();
  d.koers.push({ id: "k1", titel: "Sterker presenteren voor klanten", toelichting: "Twee klantdemo's zelfstandig voorbereiden en geven.", trefwoorden: "presentatie demo klant slides",
                 van: jaar + "-01-01", tot: jaar + "-12-31", doel: { soort: "lijst", id: "werk" }, status: "loopt", evaluatie: "", taken: [], nee: [] },
               { id: "k2", titel: "Website op orde", toelichting: "Tweetalige site met actueel portfolio.", trefwoorden: "website portfolio teksten",
                 van: jaar + "-01-01", tot: jaar + "-12-31", doel: { soort: "lijst", id: "werk" }, status: "loopt", evaluatie: "", taken: [], nee: [] });
  return normaliseer(d);
}

// ---------- koers: afspraken voor een periode (POP/PAP), met de taken die eraan bijdragen ----------
export const afspraak = id => data.koers.find(a => a.id === id);
export const koersVan = t => data.koers.find(a => a.taken.includes(t.id));
/** Valt deze lijst onder het doel (lijst of map) van de afspraak? */
export function binnenDoel(a, lijstId) {
  if (!a.doel?.id) return true;
  return a.doel.soort === "map" ? lijstenOnder(a.doel.id).includes(lijstId) : a.doel.id === lijstId;
}
const STOP = new Set(("de het een en van voor met op in te aan bij naar om over uit tot door als dat die dit is zijn wordt worden ik je we wij mijn jouw onze ons ook nog niet wel " +
  "maar of dan meer meest veel nieuw nieuwe goed beter maken doen gaan komen hebben kunnen moet moeten willen per jaar the and for with").split(" "));
const stam = w => w.length > 5 ? w.replace(/(heden|heid|ingen|ing|en|es|s|e)$/, "") : w.replace(/(en|s)$/, "");
export function woorden(s) {
  return [...new Set(String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^\p{L}\p{N}]+/u)
    .filter(w => w.length >= 3 && !STOP.has(w)).map(stam).filter(w => w.length >= 3))];
}
const lijkt = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
/** Hoe goed past een taak bij een afspraak? 0 = niet. Trefwoorden tellen dubbel, binnen de lijst/map van de afspraak telt mee. */
export function koersScore(t, a) {
  const p = t.project ? project(t.project) : null;
  const tw = woorden([t.titel, t.notitie, p?.titel].join(" "));
  const tref = woorden(a.trefwoorden), aw = woorden(a.titel + " " + (a.toelichting || ""));
  let s = 0;
  for (const w of tw) { if (tref.some(x => lijkt(w, x))) s += 2; else if (aw.some(x => lijkt(w, x))) s += 1; }
  if (!s) return 0;
  if (a.doel?.id) s += binnenDoel(a, t.overzicht) ? 0.5 : -0.5;
  return s;
}
/** Afspraken die bij deze taak lijken te horen (lopende periode, nog niet gekoppeld of afgewezen), beste eerst */
export function koersSuggesties(t, min = 1.5) {
  if (!t || t.type !== "taak" || koersVan(t)) return [];
  const dag = (t.klaarOp || new Date().toISOString()).slice(0, 10);
  return data.koers.filter(a => !a.nee.includes(t.id) && (!a.van || a.van <= dag) && (!a.tot || a.tot >= dag))
    .map(a => [a, koersScore(t, a)]).filter(([, s]) => s >= min).sort((x, y) => y[1] - x[1]).map(([a]) => a);
}
export function koppelKoers(t, aId) {
  for (const a of data.koers) a.taken = a.taken.filter(x => x !== t.id);
  const a = afspraak(aId); if (a) { a.taken.push(t.id); a.nee = a.nee.filter(x => x !== t.id); }
}
