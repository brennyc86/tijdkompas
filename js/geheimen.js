// Tijdkompas — geheimen uit de Tijdkompas-cloud naar je kluis (v211, schil fase 2 'geheimen').
// In je gebruikersdocument (Firestore) staan nu nog geheimen: de koppellinks van je AI-agenten (aiToegang[].id), hun seintje
// (sein, en de versleutelde seinBlob/seinH), je abonneerlinks (feeds[].id), de adressen van geabonneerde agenda's
// (agendaLinks[].url) en de versleutelde vernieuwsleutel van een blijvende Google-koppeling (koppelingen[].blijvend).
//
// Stap 1 (kopiëren, overal waar de kluis mag): elk geheim komt met een vaste verwijzing (ref) in je kluis (js/kluis.js) en wordt
//   teruggelezen uit de map. Alleen wat zo is teruggelezen telt als 'bevestigd'. Er verandert niets in de cloud.
// Stap 2 (wissen, alleen na jouw uitdrukkelijke akkoord en alleen achter de live-gate: live-omgeving, doorgeefluik ≥ 198, de
//   regels staan het schrijven toe, geen gelinkte accounts): het gebruikersdocument krijgt `geheimen: "kluis"` en schema 2, en bij
//   het wegschrijven gaan BEVESTIGDE geheimen eruit (een koppellink/abonneerlink wordt de hash ervan, de rest valt weg). Een geheim
//   dat (nog) niet in de kluis bevestigd is, blijft gewoon in de cloud staan: nooit iets kwijt. Een oudere app (schema 1) ziet
//   schema 2 en schrijft dan niets meer (v208), dus die kan niets kapotmaken.
// Lezen: staat `geheimen: "kluis"` in het document, dan vult de app de geheimen in het geheugen aan uit de kluis (herstel).
//   Zonder kluis op een apparaat blijven die plekken leeg (AI-link/agendalink werkt daar dan niet) en schrijft de app ze ook niet terug.
// Terugzetten kan altijd: `geheimen` uit, dan schrijft de app de geheimen weer in de cloud (zoals vóór v211).
import { kluis, geheimenErin, geheimenInMap, opKluis, kluisHaak } from "./kluis.js";

export const MARKER = "kluis";
export const SCHEMA_GEHEIM = 2;
/** Toestand: actief = het document staat op 'geheimen in de kluis'; bevestigd = ref → { waarde, h } zoals teruggelezen uit de map */
export const geheimStaat = { actief: false, wens: null, ontbreekt: new Set(), bevestigd: new Map(), perH: new Map(), perWaarde: new Map(), fout: "", t: 0, bezig: false };
// wens: wat deze app net heeft gekozen (wissen/terugzetten) zolang het document in de cloud het nog niet laat zien
/** cloud.js / app.js vullen dit in (geen import van cloud.js hier: dan ontstaat een kring) */
export const geheimHaak = {
  isTest: () => true, workerKan198: async () => false, familieAantal: () => 1, klaar: () => false,
  schrijf: () => {}, serverDoc: async () => null, opnieuwBouwen: () => {}, d: () => null,
  // v212: de andere accounts van je profiel: [{ uid, email, doc }] (doc = hun gebruikersdocument, zoals jij het mag lezen)
  familieLeden: () => [], kluisKenmerk: async () => "", ik: () => "",
};
const luisteraars = new Set();
export const opGeheimen = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });

// ---------- rekenwerk (zonder netwerk) ----------
/** base64url(SHA-256("tijdkompas-geheim|" + waarde)): 43 tekens, past in het formaat van een link-id, verraadt de link niet */
export async function geheimHash(waarde) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("tijdkompas-geheim|" + waarde)));
  let t = ""; for (const b of h) t += String.fromCharCode(b);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const blobVan = (t) => t.seinBlob ? JSON.stringify({ seinBlob: t.seinBlob, seinH: t.seinH || "" }) : "";
/** Alle geheimen in (het geheugen van) je gegevens → [{ ref, soort, naam, waarde, voor }]. Een abonneerlink heeft geen eigen
 *  vaste id: zijn ref is de hash van de link (zo blijft hij vindbaar, ook als je hem hernoemt). */
export async function geheimenVan(d) {
  const uit = [];
  for (const t of Array.isArray(d?.aiToegang) ? d.aiToegang : []) {
    if (!t?.aid) continue;
    if (t.id) uit.push({ ref: `ai:${t.aid}:link`, soort: "ailink", naam: `Koppellink ${t.naam || "AI"}`, waarde: String(t.id), voor: t.aid });
    if (t.sein) uit.push({ ref: `ai:${t.aid}:sein`, soort: "sein", naam: `Seintje ${t.naam || "AI"}`, waarde: String(t.sein), voor: t.aid });
    if (t.seinBlob) uit.push({ ref: `ai:${t.aid}:blob`, soort: "seinblob", naam: `Seintje versleuteld ${t.naam || "AI"}`, waarde: blobVan(t), voor: t.aid });
  }
  for (const f of Array.isArray(d?.feeds) ? d.feeds : []) if (f?.id) uit.push({ ref: `feed:${await geheimHash(String(f.id))}`, soort: "feed", naam: `Abonneerlink ${f.naam || ""}`.trim(), waarde: String(f.id) });
  for (const l of Array.isArray(d?.agendaLinks) ? d.agendaLinks : []) if (l?.id && l.url) uit.push({ ref: `agenda:${l.id}`, soort: "agenda", naam: `Agendalink ${l.naam || ""}`.trim(), waarde: String(l.url) });
  for (const v of Array.isArray(d?.koppelingen) ? d.koppelingen : []) if (v?.id && v.blijvend) uit.push({ ref: `koppeling:${v.id}`, soort: "koppeling", naam: `Blijvende koppeling ${v.email || v.soort || ""}`.trim(), waarde: String(v.blijvend) });
  return uit;
}
/** Een koppellink of abonneerlink die al als hash in het document staat (en in de kluis): telt niet als leesbaar geheim */
const alsHash = (g, st) => (g.soort === "ailink" || g.soort === "feed") && st.perH.has(g.waarde);
/** Alle geheime waarden in een document (zonder hashen; voor vergelijken) */
export function waardenVan(d) {
  const uit = [];
  for (const t of Array.isArray(d?.aiToegang) ? d.aiToegang : []) { if (t?.id) uit.push(String(t.id)); if (t?.sein) uit.push(String(t.sein)); if (t?.seinBlob) uit.push(blobVan(t)); }
  for (const f of Array.isArray(d?.feeds) ? d.feeds : []) if (f?.id) uit.push(String(f.id));
  for (const l of Array.isArray(d?.agendaLinks) ? d.agendaLinks : []) if (l?.url) uit.push(String(l.url));
  for (const v of Array.isArray(d?.koppelingen) ? d.koppelingen : []) if (v?.blijvend) uit.push(String(v.blijvend));
  return uit;
}
/** Welke geheimen staan er (nog) leesbaar in een document (zoals het in de cloud staat)? */
export async function geheimenInDoc(doc, st = geheimStaat) {
  return (await geheimenVan(doc)).filter(g => !alsHash(g, st));
}
/** Welke geheimen in het geheugen staan nog niet (met deze waarde) bevestigd in de kluis? */
export async function nietBevestigd(d, st = geheimStaat) {
  return (await geheimenVan(d)).filter(g => st.bevestigd.get(g.ref)?.waarde !== g.waarde && !alsHash(g, st));
}

/**
 * Wegschrijven (naarDocs): het gebruikersdocument zoals het in de cloud komt. Alleen als actief, en alleen bevestigde geheimen
 * gaan eruit (koppellink/abonneerlink → hash, de rest weg). Zuiver: geeft een nieuw object, raakt het geheugen niet.
 */
export function zonderGeheimen(doc, st = geheimStaat, server = null) {
  if (!st.actief) return doc;
  // server (alleen voor de 'basis' in cloud.js): hoe het document nu in de cloud staat. Wat daar nog leesbaar staat, telt in de basis
  // als leesbaar, zodat de volgende keer opslaan het er alsnog uithaalt (bijv. net bevestigd in de kluis).
  const helder = server ? new Set(waardenVan(server)) : null;
  const b = (ref, waarde) => { if (helder?.has(waarde)) return null; const x = st.bevestigd.get(ref); return x && x.waarde === waarde ? x : null; };
  const uit = { ...doc, geheimen: MARKER, schema: Math.max(+doc.schema || 0, SCHEMA_GEHEIM) };
  if (server) { if (server.geheimen === MARKER) uit.geheimen = MARKER; else delete uit.geheimen; uit.schema = +server.schema || doc.schema; }
  if (Array.isArray(doc.aiToegang)) uit.aiToegang = doc.aiToegang.map(t => {
    const n = { ...t }, h = t.id && !helder?.has(String(t.id)) && st.perWaarde.get(String(t.id));
    if (h) { n.id = h; n.geheim = true; } else if (st.ontbreekt.has(t.id)) n.geheim = true;   // geheim = in de cloud staat alleen de hash
    if (t.sein && b(`ai:${t.aid}:sein`, String(t.sein))) delete n.sein;
    if (t.seinBlob && b(`ai:${t.aid}:blob`, blobVan(t))) { delete n.seinBlob; delete n.seinH; }
    return n;
  });
  if (Array.isArray(doc.feeds)) uit.feeds = doc.feeds.map(f => { const h = f.id && !helder?.has(String(f.id)) && st.perWaarde.get(String(f.id)); return h ? { ...f, id: h, geheim: true } : st.ontbreekt.has(f.id) ? { ...f, geheim: true } : f; });
  if (Array.isArray(doc.agendaLinks)) uit.agendaLinks = doc.agendaLinks.map(l => { if (!(l.url && b(`agenda:${l.id}`, String(l.url)))) return l; const { url, ...r } = l; return r; });
  if (Array.isArray(doc.koppelingen)) uit.koppelingen = doc.koppelingen.map(v => { if (!(v.blijvend && b(`koppeling:${v.id}`, String(v.blijvend)))) return v; const { blijvend, ...r } = v; return r; });
  return uit;
}
/**
 * Lezen (bouw): het document uit de cloud met de geheimen uit de kluis weer ingevuld. Zonder marker: ongewijzigd.
 * Zet ook geheimStaat.actief volgens het document.
 */
export function metGeheimen(doc, st = geheimStaat) {
  if (!doc) return doc;
  const inDoc = doc.geheimen === MARKER;
  if (st.wens !== null && st.wens === inDoc) st.wens = null;   // de cloud is bij
  st.actief = st.wens !== null ? st.wens : inDoc;
  st.ontbreekt = new Set();
  if (!inDoc) return doc;   // niets gewist in dit document: niets in te vullen
  const per = (ref) => st.bevestigd.get(ref);
  const uit = { ...doc };
  if (Array.isArray(doc.aiToegang)) uit.aiToegang = doc.aiToegang.map(t => {
    const n = { ...t }, l = st.perH.get(t.id);
    delete n.geheim;
    if (l) n.id = l.waarde; else if (t.geheim) st.ontbreekt.add(t.id);   // niet in de kluis op dit apparaat: alleen de hash bekend
    const s = per(`ai:${t.aid}:sein`); if (!t.sein && s) n.sein = s.waarde;
    const bl = per(`ai:${t.aid}:blob`); if (!t.seinBlob && bl) { try { const x = JSON.parse(bl.waarde); if (x.seinBlob) { n.seinBlob = x.seinBlob; if (x.seinH) n.seinH = x.seinH; } } catch {} }
    return n;
  });
  if (Array.isArray(doc.feeds)) uit.feeds = doc.feeds.map(f => { const { geheim, ...r } = f, l = st.perH.get(f.id); if (l) return { ...r, id: l.waarde }; if (geheim) st.ontbreekt.add(f.id); return r; });
  if (Array.isArray(doc.agendaLinks)) uit.agendaLinks = doc.agendaLinks.map(l => { const x = per(`agenda:${l.id}`); return !l.url && x ? { ...l, url: x.waarde } : l; });
  if (Array.isArray(doc.koppelingen)) uit.koppelingen = doc.koppelingen.map(v => { const x = per(`koppeling:${v.id}`); return !v.blijvend && x ? { ...v, blijvend: x.waarde } : v; });
  return uit;
}
/** Is dit (koppel- of abonneer)link-id alleen de hash, omdat het geheim op dit apparaat niet uit de kluis kwam? Dan er niets mee doen. */
export const geheimOntbreekt = (id) => geheimStaat.ontbreekt.has(id);
/** Staat er in het geheugen een plek waarvan het geheim ontbreekt (document gewist, maar geen kluis op dit apparaat)? */
export function ontbrekend(d, st = geheimStaat) {
  if (!st.actief) return [];
  const uit = [];
  for (const t of d?.aiToegang || []) if (st.ontbreekt.has(t.id)) uit.push(`Koppellink ${t.naam || "AI"}`);
  for (const f of d?.feeds || []) if (st.ontbreekt.has(f.id)) uit.push(`Abonneerlink ${f.naam || ""}`.trim());
  for (const l of d?.agendaLinks || []) if (!l.url) uit.push(`Agendalink ${l.naam || ""}`.trim());
  return uit;
}

// ---------- bevestigd: wat er echt in de map staat ----------
export async function zetBevestigd(kaart) {   // (export voor de tests)
  const nieuw = new Map();
  for (const [ref, waarde] of kaart) nieuw.set(ref, { waarde, h: await geheimHash(waarde) });
  const anders = nieuw.size !== geheimStaat.bevestigd.size || [...nieuw].some(([r, x]) => geheimStaat.bevestigd.get(r)?.waarde !== x.waarde);
  geheimStaat.bevestigd = nieuw; geheimStaat.t = Date.now();
  // alleen koppellinks en abonneerlinks worden in de cloud een hash: daarvoor de opzoeklijsten
  geheimStaat.perH = new Map([...nieuw].filter(([r]) => /^(ai:[^:]+:link|feed:)/.test(r)).map(([r, x]) => [x.h, { ref: r, waarde: x.waarde }]));
  geheimStaat.perWaarde = new Map([...geheimStaat.perH].map(([h, x]) => [x.waarde, h]));
  if (anders) geheimHaak.opnieuwBouwen();   // document opnieuw opbouwen: nu kunnen er geheimen ingevuld worden
  meld();
}
/** Uit de kluis lezen wat er al staat (bij het openen van de kluis) */
export async function leesBevestigd() {
  if (kluis.status !== "open") return;
  try { await zetBevestigd(await geheimenInMap()); geheimStaat.fout = ""; } catch (e) { geheimStaat.fout = String(e?.message || e); meld(); }
}
let kopieLoopt = null;
/**
 * Stap 1: alle geheimen uit het geheugen naar de kluis kopiëren en teruglezen. Niet-destructief (alleen je eigen map).
 * Niet in een beheerde omgeving (kluis uit), niet zonder kluis/eigen opslag, niet als nog niet alles geladen is.
 */
export function kopieerNaarKluis() {
  if (kopieLoopt) return kopieLoopt;
  const d = geheimHaak.d();
  if (!kluisHaak.mag() || !d || !geheimHaak.klaar() || kluis.status !== "open") return Promise.resolve(false);
  kopieLoopt = (async () => {
    geheimStaat.bezig = true; meld();
    try {
      const nodig = await nietBevestigd(d);
      if (!nodig.length) return true;
      await zetBevestigd(await geheimenErin(nodig)); geheimStaat.fout = ""; return true;
    }
    catch (e) { geheimStaat.fout = String(e?.message || e); return false; }
    finally { geheimStaat.bezig = false; kopieLoopt = null; meld(); }
  })();
  return kopieLoopt;
}

// ---------- stap 2: de oude kopie in de Tijdkompas-cloud wissen (na akkoord) ----------
/** Mag het wissen? → { mag, waarom } (waarom = uitleg voor de gebruiker als het (nog) niet kan) */
export async function wissenMag() {
  if (geheimHaak.isTest()) return { mag: false, waarom: "Op de testomgeving nooit: die deelt de database met de gewone Tijdkompas. Dit kan alleen op tijdkompas.nl." };
  if (!kluisHaak.mag()) return { mag: false, waarom: "In deze beheerde omgeving regelt de beheerder geheimen." };
  if (kluis.status !== "open") return { mag: false, waarom: "Open eerst je kluis (Instellingen → Agenda's & accounts → Sleutelkluis)." };
  if (!geheimHaak.klaar()) return { mag: false, waarom: "Nog niet al je gegevens zijn geladen." };
  // v212: gelinkte accounts gebruiken jouw agenten ook. Wissen kan pas als elk van hen jouw kluis aantoonbaar kan lezen
  // (controle: zij zetten in hun eigen document welke kluis en welke geheimen ze lazen; geen aanname).
  if (geheimHaak.familieAantal() > 1) {
    const c = await familieControle();
    if (!c.ok) return { mag: false, waarom: c.waarom };
  }
  if (!(await geheimHaak.workerKan198())) return { mag: false, waarom: "Het doorgeefluik (Cloudflare Worker tijdkompas-agenda) is nog niet bijgewerkt (versie 198 of nieuwer nodig)." };
  const open = await nietBevestigd(geheimHaak.d());
  if (open.length) return { mag: false, waarom: `${open.length} ${open.length === 1 ? "geheim staat" : "geheimen staan"} nog niet bevestigd in je kluis. Kies eerst 'Naar je kluis kopiëren'.` };
  return { mag: true, waarom: "" };
}
/**
 * Wissen: eerst nog een keer kopiëren en teruglezen, dan actief → wegschrijven zonder geheimen → het document op de server
 * controleren. Weigeren de regels het, of staat er daarna nog iets leesbaars, dan terug naar zoals het was. → { ok, tekst }
 */
export async function wisCloudKopie() {
  await kopieerNaarKluis(); await leesBevestigd();
  const m = await wissenMag(); if (!m.mag) return { ok: false, tekst: m.waarom };
  geheimStaat.actief = true; geheimStaat.wens = true; meld();
  try {
    await geheimHaak.schrijf();
    const doc = await geheimHaak.serverDoc();
    if (!doc || doc.geheimen !== MARKER) throw new Error("het document in de Tijdkompas-cloud is niet bijgewerkt");
    const over = await geheimenInDoc(doc);
    if (over.length) return { ok: true, tekst: `Gewist, op ${over.length} na die nog niet in je kluis bevestigd waren (die blijven staan tot ze er zijn).` };
    return { ok: true, tekst: "De oude kopie in de Tijdkompas-cloud is gewist. Je geheimen staan nu alleen nog in je kluis." };
  } catch (e) {
    geheimStaat.actief = false; geheimStaat.wens = false; meld();
    try { await geheimHaak.schrijf(); } catch {}
    return { ok: false, tekst: "Wissen lukte niet (" + (e?.message || e) + "). Er is niets veranderd." };
  }
}
/** Terugzetten: de geheimen weer in de Tijdkompas-cloud (zoals vóór v211). Kan alleen op een apparaat dat ze allemaal heeft. */
export async function zetTerugInCloud() {
  const mist = ontbrekend(geheimHaak.d());
  if (mist.length) return { ok: false, tekst: "Op dit apparaat ontbreken nog geheimen (" + mist.slice(0, 3).join(", ") + "); open de kluis en probeer het opnieuw." };
  geheimStaat.actief = false; geheimStaat.wens = false; meld();
  try { await geheimHaak.schrijf(); return { ok: true, tekst: "Je geheimen staan weer (ook) in de Tijdkompas-cloud." }; }
  catch (e) { geheimStaat.actief = true; geheimStaat.wens = true; return { ok: false, tekst: "Terugzetten lukte niet: " + (e?.message || e) }; }
}

// De kluis opent (of verandert): bevestigde geheimen inlezen, en wat er nog niet in staat kopiëren
let gestart = false;
export function startGeheimen() {
  if (gestart) return; gestart = true;
  let vorige = "";
  opKluis(() => { if (kluis.status === "open" && vorige !== "open") leesBevestigd().then(() => kopieerNaarKluis()); vorige = kluis.status; });
  if (kluis.status === "open") leesBevestigd().then(() => kopieerNaarKluis());
}

// ---------- v212 koppelen fase 2: geheimen van je gelinkte accounts (hun kluis, gelezen met jouw toestemming voor hun opslag) ----------
// Elk account houdt zijn eigen kluis in zijn eigen opslag. Een gelinkt account (bijv. werk) leest de kluis van het hoofd (privé)
// met de toestemming voor die opslag (js/koppeling.js vraagToegang, js/profiel.js). Alleen in het geheugen van dat tabblad;
// er gaat niets naar de cloud behalve het bewijs dát het lukte (kluisLeest: kenmerk van de kluis + hash van de verwijzingen).
const famStaat = new Map();   // uid → staat zoals geheimStaat (bevestigd/perH/perWaarde/ontbreekt), met kenmerk en t
export const familieGeheim = famStaat;
const nieuweStaat = () => ({ actief: false, wens: null, ontbreekt: new Set(), bevestigd: new Map(), perH: new Map(), perWaarde: new Map(), kenmerk: "", t: 0 });
/** Wat er uit de kluis van gelinkt account uid gelezen is (kaart: Map(ref → waarde)) */
export async function zetFamilieBevestigd(uid, kaart, kenmerk = "") {
  const st = famStaat.get(uid) || nieuweStaat(), nieuw = new Map();
  for (const [ref, waarde] of kaart) nieuw.set(ref, { waarde, h: await geheimHash(waarde) });
  const anders = nieuw.size !== st.bevestigd.size || [...nieuw].some(([r, x]) => st.bevestigd.get(r)?.waarde !== x.waarde);
  st.bevestigd = nieuw; st.kenmerk = kenmerk; st.t = Date.now();
  st.perH = new Map([...nieuw].filter(([r]) => /^(ai:[^:]+:link|feed:)/.test(r)).map(([r, x]) => [x.h, { ref: r, waarde: x.waarde }]));
  st.perWaarde = new Map([...st.perH].map(([h, x]) => [x.waarde, h]));
  famStaat.set(uid, st);
  if (anders) { geheimHaak.opnieuwBouwen(); meld(); }
  return st;
}
export const vergeetFamilieGeheim = (uid) => { if (famStaat.delete(uid)) { geheimHaak.opnieuwBouwen(); meld(); } };
/** Het document van een gelinkt account met de geheimen uit zijn kluis weer ingevuld (alleen in het geheugen).
 *  ontbreekt = koppellinks die alleen als hash bekend zijn (dan niets mee doen: nooit ai/<hash> schrijven). */
export function metFamilieGeheimen(uid, doc) {
  if (!doc || doc.geheimen !== MARKER) return { doc, ontbreekt: new Set() };
  const tmp = { ...(famStaat.get(uid) || nieuweStaat()), wens: null };
  const uit = metGeheimen(doc, tmp);   // vult tmp.ontbreekt
  return { doc: uit, ontbreekt: tmp.ontbreekt };
}
/** Korte hash van een verzameling verwijzingen (refs), gesorteerd. Bevat geen geheim (refs zijn namen, geen waarden). */
export async function refsHash(refs) {
  const t = [...new Set(refs)].sort().join("\n");
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("tijdkompas-refs|" + t)));
  let b = ""; for (const x of h.subarray(0, 12)) b += String.fromCharCode(x);
  return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/** Het bewijs dat dit apparaat de kluis van uid las, voor in je eigen document: kluisLeest[uid] */
export async function leesBewijs(uid, plekId) {
  const st = famStaat.get(uid); if (!st) return null;
  return { plek: String(plekId || ""), kenmerk: st.kenmerk, h: await refsHash([...st.bevestigd.keys()]), n: st.bevestigd.size, t: new Date(st.t || Date.now()).toISOString() };
}
/**
 * Controle vóór wissen: kan elk gelinkt account jouw kluis lezen? Per account moet in zijn eigen document (kluisLeest[jij]) staan
 * dat het precies deze kluis (zelfde plek en kenmerk) las, met precies jouw bevestigde geheimen (zelfde verwijzingen).
 * → { ok, waarom, per: [{ uid, email, ok, reden }] }
 */
export async function familieControle(st = geheimStaat) {
  const leden = geheimHaak.familieLeden(), ik = geheimHaak.ik?.() || "";
  if (!leden.length) return { ok: true, waarom: "", per: [] };
  const km = await geheimHaak.kluisKenmerk(), h = await refsHash([...st.bevestigd.keys()]);
  const per = leden.map(l => {
    const a = l.doc?.kluisLeest?.[ik];
    const reden = !l.doc ? "zijn gegevens zijn (nog) niet geladen"
      : !a ? "heeft je kluis nog niet gelezen"
      : a.kenmerk !== km ? "las een andere (oudere) kluis of sleutel"
      : a.h !== h ? `las ${a.n ?? "?"} van je ${st.bevestigd.size} geheimen (er kwam iets bij)`
      : "";
    return { uid: l.uid, email: l.email || "gelinkt account", ok: !reden, reden };
  });
  const nee = per.filter(p => !p.ok);
  return { ok: !nee.length, per,
    waarom: nee.length ? `Je gelinkte ${nee.length === 1 ? "account kan" : "accounts kunnen"} je kluis nog niet aantoonbaar lezen: ${nee.map(p => `${p.email} (${p.reden})`).join("; ")}. Open Tijdkompas met dat account en geef bij Instellingen → Agenda's & accounts → Hoofdopslag één keer toestemming voor je opslag; daarna kan wissen.` : "" };
}
