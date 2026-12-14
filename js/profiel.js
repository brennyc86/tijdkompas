// Tijdkompas — profiel en hoofdopslag (v212, koppelen fase 2 en 3).
//
// Een profiel = je hoofdaccount (bijv. privé, account 1) + je gelinkte accounts (bijv. werk, account 2), zie cloud.js.
// Fase 2: account 2 schrijft in de opslag van account 1 en leest daar de kluis.
//   - Toegang: op het apparaat van account 2 één keer toestemming voor de map van account 1 (koppeling.js vraagToegang):
//     eerst stil (eigen blijvende sleutel via het doorgeefluik, Microsoft ssoSilent, of bij een klik Google met login_hint en
//     prompt 'none'); lukt dat niet, dan één knop. Het token staat alleen op dit apparaat (tk_toegang), niet bij je koppelingen.
//   - Wachtrij (tk_wachtrij): alles wat dit apparaat in de opslag van een ander account zet, zichtbaar met klaar / gelukt /
//     mislukt + waarom. Schrijven wordt altijd teruggelezen; er wordt nooit iets weggegooid of overschreven van dat account zelf
//     (een gelinkt account schrijft eigen bestandsnamen: tijdkompas-kopie-<account>.json).
//   - Kluis van account 1 lezen (gekozen oplossing, zie AGENTS.md): met dezelfde toestemming opent account 2 de kluis van account 1
//     (accountsleutel in de app-opslag van account 1). Geen nieuwe sleutels, geen geheimen via de cloud, geen wijziging aan het
//     doorgeefluik of de regels; intrekken = de toestemming bij Google/Microsoft intrekken. Het bewijs dát het lukte (kenmerk van de
//     kluis + hash van de verwijzingen, geen waarden) komt in je eigen document: kluisLeest[uid]. Daarop controleert geheimen.js
//     vóór het wissen uit de cloud (familieControle).
// Fase 3: de hoofdopslag van het profiel kiezen (één scherm in Instellingen). Wisselen = eerst alles naar de nieuwe plek kopiëren en
//   teruglezen, dan pas de wijzer (gebruikers/<hoofd>.hoofdopslag) omzetten. De oude plek blijft ongewijzigd staan, met een bestand
//   Tijdkompas-verhuisd.txt. v225: écht alles (zie js/verhuis.js): kopie, kluis, schil-lijsten, map-bron, herstelpunten en andere
//   bestanden, de submap Bestanden, en de volledigheidscontrole op de nieuwe plek; pas daarna de wijzer. Daarna schrijft Tijdkompas
//   alleen nog in de hoofdopslag (schrijfMappen/hoofdMap in schil.js), ook van Google Drive naar OneDrive en terug.
// Niet in een beheerde omgeving (testbv: beleid.eigenOpslag false): geen privé-Drive, dus geen toegang, wachtrij of hoofdopslag.
import { opslag } from "./data.js";
import { verbindingen, heeft, losVerbinding, vraagToegang, toegangWeg, VerlopenFout, isNetwerkFout } from "./koppeling.js";
import { kopieer, schrijfInMap, leesUitMap, schilVerbindingen, schilHaak, schrijfMappen, alleMappen } from "./schil.js";
import { kluis, kluisHaak, leesKluisVan, kluisKenmerk, kluisStart, opKluis } from "./kluis.js";
import { verhuisNaar, briefje, VERHUISD } from "./verhuis.js";
import { geheimHaak, zetFamilieBevestigd, vergeetFamilieGeheim, leesBewijs } from "./geheimen.js";
import { sfx, modus } from "./toestemming.js";
import { beleid } from "./omgeving.js";
import { docVan, profiel, zetEigenVelden, emailVan, cloudGeladen, allesEchtGeladen } from "./cloud.js";

/** Wat dit module van de cloud nodig heeft (de tests vervangen dit) */
export const profielHaak = {
  profiel, docVan, zetEigenVelden, emailVan,
  klaar: () => { try { return cloudGeladen() && allesEchtGeladen(); } catch { return false; } },
  nu: () => Date.now(),
};
export { VERHUISD };
const luisteraars = new Set();
export const opProfiel = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });

/** Mag dit hier? Niet in de Demo, niet zonder inlog, niet in een beheerde omgeving (geen privé-Drive) */
export const profielMag = () => beleid.eigenOpslag !== false && modus !== "demo";
const ik = () => profielHaak.profiel().ik;
export const isHoofdHier = () => { const p = profielHaak.profiel(); return !!p.ik && p.hoofd === p.ik; };
const meta = (m) => m?.id ? { id: m.id, soort: m.soort === "ms" ? "ms" : "google", email: String(m.email || "") } : null;

// ---------- waar staat wat ----------
/** Alle Drive's/OneDrive's die in je profiel gekoppeld zijn (van elk account): [{ id, soort, email, naam, uid }] */
export function opslagOpties() {
  const p = profielHaak.profiel(), uit = [], gezien = new Set();
  const voeg = (m, uid) => { if (!m?.id || !m.email || !["google", "ms"].includes(m.soort) || gezien.has(m.id)) return; gezien.add(m.id); uit.push({ id: m.id, soort: m.soort, email: m.email, naam: m.naam || m.email, uid }); };
  for (const v of verbindingen()) voeg(v, p.ik);
  for (const u of p.leden) for (const m of Array.isArray(profielHaak.docVan(u)?.koppelingen) ? profielHaak.docVan(u).koppelingen : []) voeg(m, u);
  return uit;
}
/** De hoofdopslag van het profiel: gekozen (hoofdopslag in het document van het hoofd), anders waar de kluis/map van het hoofd staat */
export function hoofdopslag() {
  const p = profielHaak.profiel(), h = profielHaak.docVan(p.hoofd);
  if (h?.hoofdopslag?.id) return { ...meta(h.hoofdopslag), gekozen: true, sinds: h.hoofdopslag.sinds || "", vorige: meta(h.hoofdopslag.vorige) };
  if (h?.kluisPlek?.id) return { ...meta(h.kluisPlek), gekozen: false };
  return null;
}
/** Een verbinding waarmee dit apparaat bij die opslag kan: je eigen koppeling met map, of de toegang voor een ander account */
export function verbindingVoor(m) {
  if (!m?.id) return null;
  const eigen = verbindingen().find(v => v.id === m.id);
  if (eigen && heeft(eigen, "map")) return eigen;
  if (!profielMag()) return null;
  return losVerbinding(m);
}
/** "eigen" (eigen koppeling met map) | "ok" (toegang op dit apparaat) | "nodig" (nog geen toestemming) */
export function toegangStand(m) {
  const v = verbindingVoor(m);
  return !v ? "nodig" : v.los ? "ok" : "eigen";
}
/** Waar dit apparaat zelf toegang voor nodig heeft: de hoofdopslag en de kluizen van de andere accounts */
export function toegangNodig() {
  if (!profielMag()) return [];
  const p = profielHaak.profiel(), uit = new Map();
  const h = hoofdopslag();
  if (h && toegangStand(h) === "nodig" && (p.leden.length > 1 || h.gekozen)) uit.set(h.id, { ...h, waarom: "hoofdopslag" });
  for (const u of p.leden) if (u !== p.ik) { const k = meta(profielHaak.docVan(u)?.kluisPlek); if (k && toegangStand(k) === "nodig" && !uit.has(k.id)) uit.set(k.id, { ...k, waarom: "kluis", uid: u }); }
  return [...uit.values()];
}

// ---------- toestemming ----------
export const toegangStaat = { geprobeerd: new Set(), fout: {} };
/** Stil proberen (zonder venster); klik = we zitten in een klik (Google mag dan een onzichtbaar venster met prompt 'none') */
export async function probeerStil(klik = false) {
  let iets = false;
  // binnen een klik alleen voor wat dit account echt nodig heeft (de hoofdopslag en de kluis van het hoofd), niet bij elke klik een venster
  for (const m of toegangNodig().filter(m => !klik || belangrijk(m))) {
    const sleutel = m.id + (klik ? ":klik" : "");
    if (toegangStaat.geprobeerd.has(sleutel)) continue;
    toegangStaat.geprobeerd.add(sleutel);
    const v = await vraagToegang(m, { stil: klik ? "klik" : true }).catch(() => null);
    if (v) { iets = true; delete toegangStaat.fout[m.id]; }
    if (klik) break;   // één per klik
  }
  if (iets) { meld(); naToegang(); }
  return iets;
}
const belangrijk = (m) => m.waarom === "hoofdopslag" || m.uid === profielHaak.profiel().hoofd;
/** De knop: één venster met login_hint (moet binnen de klik starten) */
export async function geefToegang(m, { blijvend = false } = {}) {
  if (!profielMag()) throw new Error("in deze beheerde omgeving regelt de beheerder de opslag");
  try { const v = await vraagToegang(meta(m), { blijvend }); delete toegangStaat.fout[m.id]; meld(); naToegang(); return v; }
  catch (e) { toegangStaat.fout[m.id] = String(e?.message || e); meld(); throw e; }
}
export function trekToegangIn(id) { toegangWeg(id); meld(); }
function naToegang() { verwerkRij().catch(() => {}); leesFamilieKluizen().catch(() => {}); kluisOpnieuwAlsNodig(); }

// ---------- de wachtrij: schrijven in de opslag van een ander account ----------
const RIJ = "tk_wachtrij" + sfx;
export const wachtrij = { items: [], bezig: false };
try { const x = JSON.parse(localStorage.getItem(RIJ) || "[]"); if (Array.isArray(x)) wachtrij.items = x.map(i => i.status === "bezig" ? { ...i, status: "klaar" } : i); } catch {}
const bewaarRij = () => { try { localStorage.setItem(RIJ, JSON.stringify(wachtrij.items.map(i => i.tekst && i.tekst.length > 200000 ? { ...i, tekst: undefined, kwijt: true } : i))); } catch {} };
const nieuwId = () => "w" + Math.random().toString(36).slice(2, 10);
const slug = (e) => String(e || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
/** Achtervoegsel voor bestandsnamen: het hoofd schrijft de gewone namen, een gelinkt account zijn eigen */
export const achterVoor = () => isHoofdHier() ? "" : "-" + (slug(profielHaak.emailVan(ik())) || slug(ik()));
const OPNIEUW = [1, 5, 15, 60];   // minuten tussen pogingen na een fout
/** Is voor de hoofdopslag de wachtrij nodig (of schrijft schil.js er al rechtstreeks in, als je eigen map)? */
export function rijNodig() {
  const h = hoofdopslag(); if (!h || !profielMag()) return false;
  if (!isHoofdHier()) return true;
  if (!h.gekozen && profielHaak.profiel().leden.length <= 1) return false;   // alleen jij, niets gekozen: zoals vóór v212 (schil.js)
  return !schilVerbindingen().some(v => v.id === h.id);
}
/** Iets in de wachtrij zetten. soort "kopie" (je profiel als kopie, altijd de nieuwste stand) of "bestand" ({ naam, tekst }). */
export function zetInRij({ soort = "kopie", naam = "", tekst = "", wat = "" } = {}) {
  const doel = hoofdopslag(); if (!doel || !profielMag()) return null;
  const d = meta(doel), achter = achterVoor();
  const bestandsnaam = soort === "kopie" ? `tijdkompas-kopie${achter}.json` : String(naam);
  if (soort === "bestand" && (!/^[\w .()-]{1,120}$/.test(bestandsnaam) || /^(tijdkompas-kluis|tijdkompas-kluissleutel|tijdkompas-lijsten)/.test(bestandsnaam))) throw new Error("ongeldige bestandsnaam");
  const er = wachtrij.items.find(i => i.soort === soort && i.naam === bestandsnaam && i.doel?.id === d.id && (i.status === "klaar" || i.status === "mislukt"));
  const nu = new Date(profielHaak.nu()).toISOString();
  const tekstWat = wat || (soort === "kopie" ? "Kopie van je lijsten en taken" : `Bestand ${bestandsnaam}`);
  if (er) { Object.assign(er, { status: "klaar", t: nu, wat: tekstWat, pogingen: 0, volgende: 0, reden: "", ...(soort === "bestand" ? { tekst } : {}) }); }
  else wachtrij.items.unshift({ id: nieuwId(), soort, naam: bestandsnaam, doel: d, wat: tekstWat, status: "klaar", t: nu, pogingen: 0, reden: "", ...(soort === "bestand" ? { tekst } : {}) });
  // de laatste 20 gelukte blijven zichtbaar; wat nog moet of mislukte nooit weg
  let g = 0; wachtrij.items = wachtrij.items.filter(i => i.status !== "gelukt" || ++g <= 20);
  bewaarRij(); meld();
  return er || wachtrij.items[0];
}
export function uitleg(e, d) {
  const wie = d?.email || "dat account";
  if (e instanceof VerlopenFout) return `toegang tot ${wie} is verlopen of ingetrokken: geef opnieuw toestemming`;
  if (isNetwerkFout(e)) return "even geen verbinding; Tijdkompas probeert het straks opnieuw";
  if (e?.status === 403) return `${d?.soort === "ms" ? "Microsoft" : "Google"} weigert het schrijven in de map van ${wie} (geen rechten)`;
  if (e?.status === 507 || /quota|storage/i.test(e?.message || "")) return `de opslag van ${wie} is vol`;
  return String(e?.message || e).slice(0, 200);
}
let rijLoopt = null;
/** De wachtrij afwerken (nu = ook mislukte meteen opnieuw). Nooit met een halve stand (pas als alles geladen is). */
export function verwerkRij({ nu = false } = {}) {
  if (rijLoopt) return rijLoopt;
  if (!profielMag() || !profielHaak.klaar() || !wachtrij.items.some(i => i.status === "klaar" || i.status === "mislukt")) return Promise.resolve();
  rijLoopt = (async () => {
    await null;   // eerst de toewijzing aan rijLoopt laten gebeuren (anders blijft hij hangen als er niets te wachten valt)
    wachtrij.bezig = true; meld();
    try {
      for (const i of wachtrij.items) {
        if (!(i.status === "klaar" || (i.status === "mislukt" && (nu || profielHaak.nu() >= (i.volgende || 0))))) continue;
        const v = verbindingVoor(i.doel);
        if (!v) { Object.assign(i, { status: "klaar", reden: `wacht op je toestemming voor ${i.doel.email}` }); continue; }
        if (i.soort === "bestand" && i.kwijt) { Object.assign(i, { status: "mislukt", reden: "het bestand was te groot om te bewaren tot na herladen; zet het opnieuw klaar", volgende: Infinity }); continue; }
        i.status = "bezig"; meld();
        try {
          if (i.soort === "kopie") await kopieer(v, opslag.d, { achter: i.naam.replace(/^tijdkompas-kopie|\.json$/g, "") });
          else {
            await schrijfInMap(v, i.naam, i.tekst || "", /\.json$/.test(i.naam) ? "application/json" : "text/plain; charset=UTF-8");
            if ((await leesUitMap(v, i.naam)) !== (i.tekst || "")) throw new Error("teruglezen gaf iets anders dan Tijdkompas schreef");
          }
          Object.assign(i, { status: "gelukt", reden: "", gelukt: new Date(profielHaak.nu()).toISOString(), pogingen: 0 }); delete i.tekst;
        } catch (e) {
          i.pogingen = (i.pogingen || 0) + 1;
          Object.assign(i, { status: "mislukt", reden: uitleg(e, i.doel), volgende: profielHaak.nu() + OPNIEUW[Math.min(i.pogingen - 1, OPNIEUW.length - 1)] * 60e3 });
        }
        bewaarRij(); meld();
      }
    } finally { wachtrij.bezig = false; rijLoopt = null; bewaarRij(); meld(); }
  })();
  return rijLoopt;
}
export function rijOpruimen() { wachtrij.items = wachtrij.items.filter(i => i.status !== "gelukt"); bewaarRij(); meld(); }

// ---------- kluis van de andere accounts lezen (fase 2) ----------
export const famKluis = new Map();   // uid → { status, fout, n, t, plek }
const wachtwoorden = new Map();       // uid → kluiswachtwoord (alleen in het geheugen van dit tabblad)
let famLoopt = null;
export function leesFamilieKluizen() {
  if (famLoopt) return famLoopt;
  if (!profielMag() || !profielHaak.klaar()) return Promise.resolve();
  famLoopt = (async () => {
    await null;
    try {
      const p = profielHaak.profiel();
      for (const u of [...famKluis.keys()]) if (!p.leden.includes(u)) { famKluis.delete(u); vergeetFamilieGeheim(u); }
      for (const u of p.leden) {
        if (u === p.ik) continue;
        const plek = meta(profielHaak.docVan(u)?.kluisPlek);
        if (!plek) { famKluis.set(u, { status: "geenPlek" }); continue; }
        const v = verbindingVoor(plek);
        if (!v) { famKluis.set(u, { status: "toegang", plek }); vergeetFamilieGeheim(u); await bewijsWeg(u); continue; }
        let r;
        try { r = await leesKluisVan(v, wachtwoorden.get(u) || ""); }
        catch (e) { r = { status: isNetwerkFout(e) ? "netwerk" : e instanceof VerlopenFout ? "toegang" : "fout", fout: uitleg(e, plek), geheimen: new Map() }; }
        famKluis.set(u, { status: r.status, fout: r.fout || "", n: r.geheimen.size, t: profielHaak.nu(), plek });
        if (r.status === "open") {
          await zetFamilieBevestigd(u, r.geheimen, r.kenmerk);
          const b = await leesBewijs(u, plek.id), oud = profielHaak.docVan(p.ik)?.kluisLeest?.[u];
          if (b && (!oud || oud.kenmerk !== b.kenmerk || oud.h !== b.h || oud.plek !== b.plek)) await profielHaak.zetEigenVelden({ kluisLeest: { [u]: b } }).catch(() => {});
        } else if (r.status !== "netwerk") { vergeetFamilieGeheim(u); await bewijsWeg(u); }
      }
    } finally { famLoopt = null; meld(); }
  })();
  return famLoopt;
}
/** Kan dit account de kluis van u niet (meer) lezen, dan ook geen bewijs meer in je document (anders zou wissen ten onrechte mogen) */
async function bewijsWeg(u) { if (profielHaak.docVan(ik())?.kluisLeest?.[u]) await profielHaak.zetEigenVelden({ kluisLeest: { [u]: null } }).catch(() => {}); }
export async function famKluisWachtwoord(u, ww) { wachtwoorden.set(u, String(ww || "")); await leesFamilieKluizen(); const s = famKluis.get(u); if (s?.status !== "open") throw new Error(s?.fout || "de kluis ging niet open"); }

// ---------- je eigen kluis: waar staat hij (kluisPlek in je document) ----------
const standaardKluis = kluisHaak.verbinding;
/** De plek van je eigen kluis volgens je document. vast = na verhuizen (fase 3): dan nooit meer terugvallen op een andere map */
export const eigenKluisPlek = () => { const k = profielHaak.docVan(ik())?.kluisPlek; return k?.id ? { ...meta(k), vast: !!k.vast } : null; };
function kluisVerbinding() {
  const s = standaardKluis(), plek = profielMag() ? eigenKluisPlek() : null;
  if (!plek) return s;
  const v = verbindingVoor(plek);
  if (v) return v;
  return plek.vast ? null : s;   // nog nooit verhuisd: zoals vóór v212 (de map op dit apparaat)
}
function kluisOpnieuwAlsNodig() {
  const v = kluisHaak.verbinding();
  if ((v?.id || "") !== (kluis.v?.id || "") && kluis.status !== "beheerder") kluisStart();
}
/** Zet in je document waar je kluis staat (alleen als dat nog niet bekend is; verhuizen gaat via kiesHoofdopslag) */
async function publiceerPlek() {
  if (!profielMag() || !profielHaak.klaar() || !kluis.v || !["open", "geen", "dicht"].includes(kluis.status)) return;
  if (eigenKluisPlek()) return;
  await profielHaak.zetEigenVelden({ kluisPlek: meta(kluis.v) }).catch(() => {});
}

// ---------- fase 3: de hoofdopslag kiezen ----------
/** v225: voortgang van een verhuizing (voor het scherm); fout blijft op dit apparaat bewaard (tk_verhuis) tot het wel lukt */
const VERHUIS = "tk_verhuis" + sfx;
export const verhuisStand = { bezig: false, stap: "", i: 0, n: 0, naam: "", naar: null, fout: "", t: "" };
try { const x = JSON.parse(localStorage.getItem(VERHUIS) || "null"); if (x?.fout) Object.assign(verhuisStand, { naar: x.naar || null, fout: String(x.fout), t: String(x.t || "") }); } catch {}
const bewaarVerhuis = () => { try { verhuisStand.fout ? localStorage.setItem(VERHUIS, JSON.stringify({ naar: verhuisStand.naar, fout: verhuisStand.fout, t: verhuisStand.t })) : localStorage.removeItem(VERHUIS); } catch {} };
/**
 * Maak m (een van opslagOpties) de hoofdopslag van je profiel. Alleen met het hoofdaccount. Volgorde, zodat er niets kwijtraakt:
 *  1. alles naar de nieuwe plek kopiëren en controleren (js/verhuis.js: kopie, kluis, schil-lijsten, map-bron, herstelpunten en
 *     andere bestanden, de bestanden bij je taken, en de volledigheidscontrole op de nieuwe plek). Mislukt iets: fout, niets omgezet;
 *     de volgende poging gaat verder waar het bleef;
 *  2. de wijzer omzetten (hoofdopslag + plek van de kluis, in één keer in je gebruikersdocument);
 *  3. dit apparaat gebruikt de nieuwe plek (kluis, bestanden, map-bron);
 *  4. een briefje Tijdkompas-verhuisd.txt op de oude plek(ken), die verder ongewijzigd blijven.
 * → [regels voor de gebruiker]
 */
export async function kiesHoofdopslag(m, { voortgang = () => {} } = {}) {
  if (!profielMag()) throw new Error("in deze beheerde omgeving regelt de beheerder de opslag");
  if (!isHoofdHier()) throw new Error(`de hoofdopslag kies je met je hoofdaccount (${profielHaak.emailVan(profielHaak.profiel().hoofd) || "het hoofd"})`);
  if (!profielHaak.klaar()) throw new Error("nog niet al je gegevens zijn geladen; probeer het zo opnieuw");
  if (verhuisStand.bezig) throw new Error("er loopt al een verhuizing");
  const naar = meta(m), v = verbindingVoor(naar);
  if (!v) throw new Error(`geef eerst toestemming voor ${naar.email}`);
  if (["dicht", "sleutelWeg", "toestemming", "onbekend"].includes(kluis.status)) throw new Error("open eerst je kluis (Sleutelkluis hieronder), dan verhuist hij mee");
  const oud = hoofdopslag();
  // waar je gegevens nu staan: de oude hoofdopslag en de mappen waar dit apparaat tot nu toe in schreef
  const ov = oud && oud.id !== naar.id ? verbindingVoor(oud) : null;
  const bronnen = [...(ov ? [ov] : []), ...alleMappen(), ...schrijfMappen()].filter((x, i, l) => x.id !== naar.id && l.findIndex(y => y.id === x.id) === i);
  Object.assign(verhuisStand, { bezig: true, stap: "kopie", i: 0, n: 0, naam: "", naar, fout: "", t: new Date(profielHaak.nu()).toISOString() }); meld();
  let r;
  try {
    r = await verhuisNaar(v, { bronnen, uid: ik(), voortgang: (x) => { Object.assign(verhuisStand, { stap: x.stap || verhuisStand.stap, i: x.i || 0, n: x.n || 0, naam: x.naam || "" }); voortgang(x); meld(); } });
    // 2. de wijzer (één keer schrijven: hoofdopslag en kluisplek tegelijk)
    const sinds = new Date(profielHaak.nu()).toISOString();
    await profielHaak.zetEigenVelden({ hoofdopslag: { ...naar, sinds, vorige: oud && oud.id !== naar.id ? meta(oud) : null },
      ...(kluis.status === "open" ? { kluisPlek: { ...naar, vast: true } } : {}) });
  } catch (e) {
    Object.assign(verhuisStand, { bezig: false, fout: String(e?.message || e) }); bewaarVerhuis(); meld();
    throw e;
  }
  const verslag = [...r.verslag];
  // 3. dit apparaat
  try { verslag.push(...await r.wissel()); } catch (e) { verslag.push(`Let op: ${e?.message || e} (de wijzer staat al op de nieuwe plek; herlaad de pagina)`); }
  verslag.push(`De hoofdopslag is omgezet naar ${naar.email} (${naar.soort === "ms" ? "OneDrive" : "Google Drive"})`);
  // 4. briefje op de oude plek(ken) (verder niets)
  for (const b of bronnen.filter(b => schilVerbindingen().some(x => x.id === b.id) || b.id === ov?.id)) {
    await schrijfInMap(b, VERHUISD, briefje(naar, new Date(profielHaak.nu())), "text/plain; charset=UTF-8")
      .then(() => verslag.push(`Op de oude plek (${b.email}) staat ${VERHUISD}; daar is niets gewist`)).catch(() => verslag.push(`Oude plek (${b.email}) niet bereikbaar voor een briefje; daar is niets gewist`));
  }
  Object.assign(verhuisStand, { bezig: false, fout: "", stap: "klaar" }); bewaarVerhuis();
  meld();
  return verslag;
}
/** Een vorige verhuizing die niet afkwam: melding wegklikken (er was niets omgezet) */
export function verhuisVergeet() { Object.assign(verhuisStand, { fout: "", naar: null }); bewaarVerhuis(); meld(); }

// ---------- automatisch ----------
let gestart = false, kopieTimer = null;
export function startProfiel() {
  if (gestart) return; gestart = true;
  kluisHaak.verbinding = kluisVerbinding;
  const kopieStraks = (ms = 10 * 60e3) => { clearTimeout(kopieTimer); kopieTimer = setTimeout(() => { if (rijNodig() && profielHaak.klaar()) { zetInRij({ soort: "kopie" }); verwerkRij(); } }, ms); };
  opslag.luister(({ stil } = {}) => { if (!stil) kopieStraks(); });
  opKluis(() => { publiceerPlek(); });
  let vorige = "";
  // als de cloud (je document en die van je gelinkte accounts) binnenkomt of verandert
  setInterval(() => {
    if (!profielHaak.klaar() || !profielMag()) return;
    const p = profielHaak.profiel(), h = hoofdopslag();
    const afdruk = JSON.stringify([p.leden, h?.id, p.leden.map(u => [profielHaak.docVan(u)?.kluisPlek?.id, profielHaak.docVan(u)?.geheimen])]);
    if (afdruk === vorige) return;
    const eerste = !vorige; vorige = afdruk;
    kluisOpnieuwAlsNodig(); publiceerPlek();
    probeerStil(false).finally(() => { leesFamilieKluizen(); verwerkRij(); });
    if (eerste && rijNodig()) kopieStraks(15e3);
    meld();
  }, 3000);
  setInterval(() => { if (typeof document === "undefined" || document.visibilityState === "visible") { verwerkRij(); leesFamilieKluizen(); } }, 10 * 60e3);
  // stil binnen een klik (Google: onzichtbaar venster met prompt 'none'); één poging per account per sessie
  if (typeof document !== "undefined") document.addEventListener("pointerup", () => { if (toegangNodig().some(m => m.soort === "google" && belangrijk(m) && !toegangStaat.geprobeerd.has(m.id + ":klik"))) probeerStil(true); }, true);
}
geheimHaak.kluisKenmerk = kluisKenmerk;
// v225: schil.js schrijft alleen nog in de gekozen hoofdopslag (en bestanden en schil-lijsten komen daar); alleen voor het hoofd(account)
schilHaak.hoofd = () => {
  if (!profielMag() || !isHoofdHier()) return null;
  const h = hoofdopslag();
  return h?.gekozen ? { id: h.id, v: verbindingVoor(h) } : null;
};
schilHaak.email = () => String(profielHaak.emailVan(profielHaak.profiel().ik) || "");
