// Tijdkompas — gebruikersinterface
import "./kader.js";   // eerst: niet starten in een frame van een andere site (clickjacking)
import { isTest, beleid, BEHEERDER_UITLEG } from "./omgeving.js";   // v192: test/testbv: balk bovenin, titel en manifest met de naam van de omgeving
import { modus, mag, functieMag } from "./toestemming.js";   // v182: modus (cloud/lokaal/demo) en wat er bewaard mag worden; bewaakt de opslag vanaf het begin
import { startWelkom, modusBalk, openWelkom, cookieVenster, toonWelkom, vraagCookies, nieuwAccountVraag, koppelInlogVraag } from "./welkom.js";
import { opslag, bewaar, bewaarStil, KWADRANTEN, kwadrant, IMPACTVAKKEN, impactVak, isAi, aiStatus, AISTATUS, aiProject, aiAgent, agentNaam, HANDMATIG, HANDNAAM, isHandmatig, HAND_TEKEN, isVoorJouDeel, voorJouTitel, afwijkendVan, overzicht, project, taak, takenVan, projectVoortgang, isLang, deelprojecten, ouderVan, projectIcoon, zelfInTePlannen, allesVan,
         nieuweTaak, nieuwProject, werkBij, verwijder, koppel, rondAf, heropen, voorAfVan, linkInfo, kalibratie, uid, locatie, effectieveLocatie, sessie,
         map, submappen, lijstenIn, lijstenOnder, mappenOnder, mapPad, boom, lijstVolgorde, idsVan,
         HP_DB, afspraak, koersVan, binnenDoel, koersScore, koersSuggesties, koppelKoers, mijnId, isIk, personen, naamVanPersoon, isMijn, isTeam, wie, wachtNogOp, wachtenOp, maaktKring, anderen as andereLeden, agentHaak, actueel } from "./data.js";
import { aiLogo, aiSoort } from "./ailogo.js";
import { familieHaak, planAutomatisch, werkGeplandBij, doelDatum, harde, prioriteit, googleLink, outlookLink, maakIcs, leesIcs, dagStr, dagIndeling, eventSoort, SOORTEN,
  AFWIJKING, aftrekken, maakRuimte, magWijkenVoor, wijkbaar, plekGebonden, plaatsMetWijken, telt, isHerinnering, buitenBeschikbaarheid, regelVoor, rolKeuze, afspraakSleutel, standaardTijden, afwijkingOp, afwijkingDatums, zetAfwijking, dagTijden, tijdenZonder, tijdenMet, effLijst, rolBotsingen, planStatus, grootsteGat, voorstellen as planVoorstellen, botsingen, raster, metVoorrang, plaatsVanaf, vrijkomend, vrijeTijd, trekAllesNaarVoren, nogNodig, plaatsBlok, haalBlokWeg, plekVan, doorGelinktIngepland, reisRond, plaatsVan, herkenLocatie } from "./plan.js";
import { ids, verbindingen as alleVerbindingen, heeft, isVerlopen, voorbereiden, koppelGoogle, koppelMs, vernieuw, ontkoppel, zonderDoel, koppelHaak, neemGedeeldeOver, blijvendHaak, maakBlijvend, blijvendMogelijk, vernieuwStil, vergeetSleutels, klaarVoorKoppelen, toestemmingOpnieuw } from "./koppeling.js";
import { schijf, opSchijf, startSchijf, schijfVerbindingen, verplaats, synchroniseerAlles, naamVan, lijstWeg } from "./schijf.js";
import { schil, opSchil, schilHaak, startSchil, kopieerAlles, eigenOpslagMag, schilVerbindingen, schrijfInMap, maakKopie, dienstNaam, mapTerugUitPrullenbak, schrijfMappen, hoofdMap, mapKlaar, mapBevestigd, mapPlek } from "./schil.js";   // v193: kopie in je eigen Drive/OneDrive (schil fase 1)
import { beheerd, kanaal as updateKanaal, kanaalUitleg, updateHaak, updateStaat, controleerUpdate, bijwerken as updateBijwerken, swStand, kortV, leesVersies, wijzigingenTussen, wijzigingenHtml } from "./update.js";   // v210: updatekanaal per omgeving
import { schilLijst, opSchilLijst, startSchilLijst, stemAllesAf, maakSchilLijst, stopSchilLijst, schilLijsten, kanSchilLijst, bronVan } from "./schillijst.js";   // v194: schil-lijst (fase 2)
import { verversAgendas, zetNaarAgendas, verversLinks, linkBron, doelAgendaVan, standaardAgenda, agendaNaam, AGENDA_STANDAARD, eigenAgenda, viaEigenaar, vingerafdruk, kanVerplaatsen, verplaatsAgendaAfspraak, schrijfAgendas, maakAfspraak, verwijderAgendaAfspraak, kanVerwijderen, wijzigAgendaAfspraak, zetReisNaarAgendas, reisNaarAgendaAan, haalReisUitAgendas, reisStand, reisSleutel, reisDoel } from "./sync.js";
import { syncTaken, slotVrij, SLOTDUUR, HERSTELV, takenVerbindingen, koppelTakenlijst, takenlijstVan, takenVerbindingVan, takenBesluit, dubbelDaar, dubbelDaarUitvoeren, lijstVerhuizen, verhuisdeLijsten, oudeTakenWeghalen, oudeTakenLaten } from "./takensync.js";
import { kiesEmoji, voorstellen } from "./emoji.js";
import { boodschappenWeergave, initBoodschappen, focusInvoer, winkelVelden, winkelOpen, boodschappenVandaag } from "./boodschappen.js";
import { veiligeUrl, veiligeFoto, veiligGebruik, GRENS, veiligeBestanden, veiligVerbruik } from "./veilig.js";
import { planVoorAgent, KLASSEN, leerK, verbruikTussen, grensVan, grensOp, budgetVan, periodeNu, eenheidVan, gebruikSleutel, EENHEDEN } from "./aiplan.js";   // v232: AI-taken plannen
import { voortgangVan, stilBij, geleerdeMinuten } from "./voortgang.js";   // v238: voortgangsbalk bij taken in uitvoering
import { rechtsBlok, tekenRechts, springNaar, verversRechts } from "./rechts.js";   // v243: rechter kolom op grote schermen (springknoppen, gebruik van je agents)
import { initAdresZoeker } from "./adres.js";
import { heeftInhoud, accountLeeg, telLokaal, voegSamen } from "./overzetten.js";
import { leesSchema, volgendeCheck, volgendeMomenten, achterStand, veiligAanhaak, kortMoment, MARGE } from "./aanhaak.js";
import { testlinkVan, insluitbaar } from "./testlink.js";
import { stabieleVersie, volgendeVersies, geldigeVersie, heeftVersies } from "./promoten.js";   // v253: goedkeuren en promoten (software met versies)
import { spraakVak, voorleesKnop, spraakStart, spraakMelding, voorleesInstelling, vulStemKeuzes, voorleesBron } from "./spraak.js";
import { volledig, opVolledig, startVolledig, controleerAlles as volledigControleren, samenvatting as volledigSamenvatting } from "./volledig.js";   // v221: staat alles in je map?
import { bestandenKunnen, bestandenToevoegen as bestandenNaarTaak, kvOpenLink, bestandInJeMap, alleenUitMap, staatBijTijdkompas, bestandAccept, grootteTekst, bestandIcoon, bestandOveralWeg, bestandBytes, bestandOpenWijze, bestandenBijwerken, bestandStand, opBestanden, telBestanden, opruimenMag, kopieenOpruimen, mapVoorBestanden, kopieBijTijdkompasNodig, bestandenAuto } from "./bestanden.js";
import { VERVOER, vervoer, bron as routeBron, routeStand, mapsSleutel, routesAan, opRoute, wisRoutes, isFysiek, routeUitleg, reistijdenLijst, reistijdWeg, reistijdZelf, isKamer, reistijd as routeReistijd } from "./route.js";
import { familieSchrijfAgendas, verzoekenVoorMij, verzoekGedaan, idToken } from "./cloud.js";
import { busUrl, busFout } from "./cloud.js";   // v196: versleutelde brievenbus voor de AI-link
import { workerKanVergeet, bronVullen, bronMagAan } from "./cloud.js";   // v216: na 'Nu kopiëren' opnieuw vragen wat de Worker kan; v218 bron
import { bronStand, bronKeuze, zetBronKeuze, opBron, bronBijwerken, bronOvernemen, verborgen as bronVerborgen, BRON, leegMag, leegmaken, leegGemaakt, terugInFirestore } from "./mapbron.js";   // v218: schil fase 4 (testversie)
import { geheimStaat, opGeheimen, startGeheimen, kopieerNaarKluis, wissenMag, wisCloudKopie, zetTerugInCloud, nietBevestigd, ontbrekend } from "./geheimen.js";   // v211: geheimen uit de cloud naar de kluis
import { profielMag, isHoofdHier, opslagOpties, hoofdopslag, verbindingVoor, toegangStand, toegangNodig, toegangStaat, geefToegang, trekToegangIn, wachtrij, verwerkRij, rijOpruimen, famKluis, famKluisWachtwoord, kiesHoofdopslag, startProfiel, opProfiel, verhuisStand, verhuisVergeet } from "./profiel.js";   // v212: koppelen fase 2/3 (hoofdopslag, toegang, wachtrij)
import { familieControle } from "./geheimen.js";
import { kluis, kluisStart, kluisMaak, kluisOpen, kluisDicht, kluisVernieuw, kluisWachtwoordZet, kluisZonderWachtwoord, kluisOpnieuw, itemErbij, itemWeg, itemWaarde, neemOver, opKluis, SOORTEN as KLUISSOORTEN } from "./kluis.js";   // v201: sleutelkluis
import { nuOpgeslagen, aiLinkNu, aiAchterVoor, appStaat, laadFouten, allesEchtGeladen, alleAgenten, aiSein, seinVastleggen, aiLijstMag, aiGedeeldAan, lijstAlleenFamilie, aiLater, aiSnel, seinWachtVoor, aiBijwerken, aiStand, aiUrl, aiMeldingen, aiMeldingWeg, aiWeg, aiMag, familieBezetRuw, familieRegels, familieLijstInst, familieBotsKeuzes, familieVoorMij, emailVan, feedsLater, feedsBijwerken, feedStand, feedUrl, feedWeg, nieuweFeedSleutel, feedBlokken, cloud, cloudStart, cloudIngesteld, opCloud, login, koppelAccount, uitloggen, foutTekst, planSchrijven, accepteer, weiger, ingelogd, isHoofd, voegInlogToe, verwijderInlog, losVanHoofd, losVanHoofdMogelijk, cloudGeladen, familieAgenda, gelinkteInfo, stuurInlogLink, inlogHaak, wachtendBewijs,
         koppel as koppelStaat, vraagKoppelcode, gebruikKoppelcode, beantwoordKoppel, stopKoppelcode, stuurBevestiging, controleerBevestiging } from "./cloud.js";
familieHaak.agenda = familieAgenda;
familieHaak.instVan = (o) => (ingelogd() && gelinkteInfo(o)?.inst) || null;
// (kort onthouden: dit wordt per afspraak per dag gevraagd)
let regelsCache = { t: 0, v: null };
familieHaak.regels = () => {
  if (!ingelogd()) return { regels: [], verborgen: {} };
  if (Date.now() - regelsCache.t > 300 || !regelsCache.v) regelsCache = { t: Date.now(), v: familieRegels() };
  return regelsCache.v;
};
familieHaak.ruw = () => ingelogd() ? familieBezetRuw() : [];
familieHaak.instAlle = (id) => ingelogd() && id ? familieLijstInst(id) : [];
familieHaak.voorMij = () => ingelogd() ? familieVoorMij() : { blokken: [], klaar: false };
agentHaak.alle = () => alleAgenten();                   // ook agenten van je gekoppelde accounts kiezen bij een taak
familieHaak.eigenaar = (o) => { const gl = o && gelinkteInfo(o); return gl ? { email: gl.email, agenda: gl.inst?.doelAgenda || "" } : null; };

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const d = () => opslag.d;
const verbindingen = () => alleVerbindingen().filter(v => heeft(v, "agenda"));   // agenda-koppelingen
const netwerkStand = { sinds: 0, gemeld: false, timer: null, wat: new Map() };   // geen internet: wat straks opnieuw moet ("agenda" | "taken" | "naarAgenda" → e-mails/namen)
let blijvendKan = false;   // is het doorgeefluik ingesteld voor blijvende Google-koppelingen?
const main = $("#main"), dlg = $("#dlg"), dlg2 = $("#dlg2"), dlg3 = $("#dlg3");

// ---------- blijven staan waar je was ----------
// Na een wijziging (afvinken, toevoegen, een instelling) wordt een scherm of venster opnieuw getekend. Zonder dit sprong
// een venster dan terug naar boven en klapten open onderdelen dicht. Per venster (en voor het hoofdscherm) onthouden we
// hoe ver elk scrollend deel gescrold is en welke uitklapdelen open staan, en zetten dat na het opnieuw tekenen terug.
// Een venster dat dichtgaat, begint de volgende keer gewoon bovenaan.
const SCROLLERS = ".dlijf, .kwadrant, .aichat, .einhoud, form.bsdetail, .ovmenu";
const sleutelVan = (el, root) => { const p = []; for (let x = el; x && x !== root; x = x.parentElement) p.push(x.tagName + (x.id ? "#" + x.id : "") + (x.classList[0] ? "." + x.classList[0] : "")); return p.reverse().join(">"); };
const standen = new Map();   // root → { scroll: Map(sleutel → top), open: Map(sleutel → bool) }
const standVan = (root) => { let m = standen.get(root); if (!m) standen.set(root, m = { scroll: new Map(), open: new Map() }); return m; };
const rootVan = (el) => el.closest?.("dialog") || (main.contains(el) ? main : null);
document.addEventListener("scroll", (e) => {
  const el = e.target; if (!(el instanceof Element)) return;
  const root = rootVan(el); if (root) standVan(root).scroll.set(el === root ? "" : sleutelVan(el, root), el.scrollTop);
}, true);
document.addEventListener("toggle", (e) => {
  const el = e.target; if (el?.tagName !== "DETAILS") return;
  const root = rootVan(el); if (root) standVan(root).open.set(sleutelVan(el, root) + "|" + (el.querySelector("summary")?.textContent || "").slice(0, 40), el.open);
}, true);
function zetTerug(root) {
  const m = standen.get(root); if (!m) return;
  if (m.open.size) for (const el of root.querySelectorAll("details")) {
    const k = sleutelVan(el, root) + "|" + (el.querySelector("summary")?.textContent || "").slice(0, 40);
    if (m.open.has(k) && el.open !== m.open.get(k)) el.open = m.open.get(k);
  }
  if (!m.scroll.size) return;
  // alleen wat net nieuw (dus bovenaan) is: wie zelf bewust ergens heen scrolt (bijv. onderaan een gesprek), laten we zo
  if (m.scroll.get("") && root.scrollTop === 0) root.scrollTop = m.scroll.get("");
  for (const el of root.querySelectorAll(SCROLLERS)) { const y = m.scroll.get(sleutelVan(el, root)); if (y && el.scrollTop === 0) el.scrollTop = y; }
}
function bewaakScroll(root) {
  if (typeof MutationObserver === "function") new MutationObserver(() => zetTerug(root)).observe(root, { childList: true });
  if (root.tagName === "DIALOG") root.addEventListener("close", () => standen.delete(root));
}
[main, dlg, dlg2, dlg3].forEach(r => r && bewaakScroll(r));

// ---------- voorkeuren per kijker (geen gedeelde staat) ----------
// v182: staan voorkeuren uit (cookies en opslag), dan alleen in het geheugen van dit tabblad (toestemming.js houdt het tegen)
const voorkeurGeheugen = new Map();
const voorkeur = {
  lees(k, std) { if (voorkeurGeheugen.has(k)) return voorkeurGeheugen.get(k) ?? std; try { const v = localStorage.getItem("tk_" + k); return v == null ? std : JSON.parse(v); } catch { return std; } },
  zet(k, v) { voorkeurGeheugen.set(k, v); try { localStorage.setItem("tk_" + k, JSON.stringify(v)); } catch {} },
};
let actief = voorkeur.lees("actief", null);

// ---------- kleuren ----------
// Elk account heeft zijn eigen kleuren (in zijn eigen instellingen), zodat je meteen ziet met welk account je kijkt.
const THEMAS = {
  donker:         { naam: "Bos",               bg: "#0f2419", accent: "#d8c48e", accent2: "#7cc495" },
  licht:          { naam: "Perkament",         bg: "#f4efe2", accent: "#2f5e45", accent2: "#b8861f" },
  aubergine:      { naam: "Aubergine & cyaan", bg: "#24122b", accent: "#3fd0d8", accent2: "#c77dd8" },
  aubergineLicht: { naam: "Aubergine licht",   bg: "#f6f1f7", accent: "#5b2a6e", accent2: "#0e9aa7" },
  zee:            { naam: "Nachtzee",          bg: "#0b1826", accent: "#e8b04a", accent2: "#5fb3d9" },
  herfst:         { naam: "Herfst",            bg: "#24170f", accent: "#e39b4a", accent2: "#c9604a" },
  grafiet:        { naam: "Grafiet",           bg: "#17191d", accent: "#7aa2f7", accent2: "#9ece6a" },
  lente:          { naam: "Lente (licht)",     bg: "#f3f7f0", accent: "#3f7d4f", accent2: "#d9668a" },
  zeeLicht:       { naam: "Zeelicht", soort: "gewoon", bg: "#eef4f8", accent: "#1f5f8b", accent2: "#d08a1c" },
  zand:           { naam: "Zand", soort: "gewoon", bg: "#f5eddc", accent: "#8a5a2b", accent2: "#2f7f7a" },
  lavendel:       { naam: "Lavendel", soort: "gewoon", bg: "#f3f1fa", accent: "#5b4bb7", accent2: "#c2588a" },
  wijn:           { naam: "Wijnrood", soort: "gewoon", bg: "#241016", accent: "#e8a5b5", accent2: "#d9b36c" },
  hcGeel:         { naam: "Zwart & geel", soort: "contrast", bg: "#000000", accent: "#ffd600", accent2: "#ffffff" },
  hcCyaan:        { naam: "Zwart & cyaan", soort: "contrast", bg: "#000000", accent: "#00e5ff", accent2: "#ffd600" },
  hcBlauw:        { naam: "Wit & blauw", soort: "contrast", bg: "#ffffff", accent: "#0030b8", accent2: "#000000" },
  hcRood:         { naam: "Wit & donkerrood", soort: "contrast", bg: "#ffffff", accent: "#9b0000", accent2: "#002f8f" },
  zwLicht:        { naam: "Zwart-wit licht", soort: "zw", bg: "#ffffff", accent: "#000000", accent2: "#595959" },
  zwDonker:       { naam: "Zwart-wit donker", soort: "zw", bg: "#0d0d0d", accent: "#ffffff", accent2: "#bfbfbf" },
  kbNacht:        { naam: "Nachtblauw & geel", soort: "kleurenblind", bg: "#0b1a2e", accent: "#f0e442", accent2: "#56b4e9" },
  kbKoffie:       { naam: "Koffie & hemelsblauw", soort: "kleurenblind", bg: "#221a12", accent: "#56b4e9", accent2: "#e69f00" },
  kbZon:          { naam: "Zonnig & blauw", soort: "kleurenblind", bg: "#fbf5e3", accent: "#0060a0", accent2: "#b45a00" },
  kbIjs:          { naam: "IJsblauw & oranje", soort: "kleurenblind", bg: "#edf4fa", accent: "#b04d00", accent2: "#0060a0" },
};
const THEMASOORT = { gewoon: ["", "Kleuren", ""], contrast: ["◐", "Hoog contrast", "extra sterk contrast en duidelijke randen, voor als je slechter ziet of in fel licht werkt"], zw: ["◑", "Zwart-wit", "zonder kleur: de kwadranten verschillen in grijstint en hebben hun naam erbij"], kleurenblind: ["👁", "Voor kleurenblinden", "kleuren die ook bij kleurenblindheid uit elkaar te houden zijn; de vier verschillen onderling in licht/donker en blauw/geel, dus je kunt per account een ander kiezen"] };
/** Lijsten van een gelinkt account (privé ↔ werk) blijven zichtbaar maar vallen minder op; die van jou vallen op. */
/** Eerst wat van het account is waarmee je bent ingelogd, daarna wat van je gekoppelde account(s) komt */
const vanGekoppeld = (x) => inFocus(x?.overzicht) || ookInVan(x).some(inFocus) ? 0 : 1;
/** Alfabetisch op titel (nl): hoofdletters/accenten tellen niet, "Taak 2" vóór "Taak 10", emoji en leestekens vooraan genegeerd */
const ALFA = new Intl.Collator("nl", { sensitivity: "base", numeric: true });
const alfaSleutel = (x) => { const t = String(x?.titel || "").trim(); return t.replace(/^[^\p{L}\p{N}]+/u, "") || t; };
const alfa = (a, b) => ALFA.compare(alfaSleutel(a), alfaSleutel(b)) || ALFA.compare(String(a?.titel || ""), String(b?.titel || ""));
/** Projecten op volgorde voor een lijst: eerst je eigen account, dan alfabetisch; deelprojecten direct onder hun (langlopende) project, ook alfabetisch */
function projectVolgorde(a, b) {
  const oa = ouderVan(a) || a, ob = ouderVan(b) || b;
  return vanGekoppeld(a) - vanGekoppeld(b) || alfa(oa, ob) || String(oa.id).localeCompare(String(ob.id)) || !!ouderVan(a) - !!ouderVan(b) || alfa(a, b);
}
/** Ingepland blok uit een lijst van je gekoppelde account? Niet als het item ook in een lijst van jou staat (ookIn): dan telt het als eigen */
/** v168: binnen een project in Taken telt de eigen lijst van de taak (en haar eigen 'Ook tonen in'), niet die van het project:
 *  een project uit je gekoppelde account dat je via 'Ook tonen in' ziet, toont zo welke taken bij je actieve inlog horen */
const lijstGekoppeld = (t) => inFocus(t?.overzicht) || (t?.ookIn || []).some(inFocus) ? 0 : 1;
/** v168: AI-items op volgorde van inlog: eerst die van je actieve inlog, dan onder een kopje die van je gekoppelde account (licht).
 *  html(x) geeft de rij; gek(x) zegt of hij van het gekoppelde account is; info(x) een item voor de e-mail in het kopje */
function aiSplits(lijst, html, gek = (x) => !!vanGekoppeld(x), info = (x) => x) {
  const eigen = lijst.filter(x => !gek(x)), ander = lijst.filter(gek);
  const licht = (h) => h.replace('class="', 'class="elders ');
  return eigen.map(html).join("") + (ander.length ? gekoppeldKop(ander.map(info).filter(Boolean).concat({}), "x", "aisub") + ander.map(x => licht(html(x))).join("") : "");
}
const blokGekoppeld = (b) => { const it = b?.item ? taak(b.item) || project(b.item) : null; return it ? !!vanGekoppeld(it) : !inFocus(b?.overzicht); };
function inFocus(ovId) {
  const o = overzicht(ovId), fam = sessie.familie || [];
  return !(o?.eigenaar && fam.length > 1 && o.eigenaar !== sessie.ik && fam.includes(o.eigenaar));
}
function markeerFocus(root) {
  for (const el of root.querySelectorAll("[data-id][data-type], [data-sub]")) {
    const x = el.dataset.sub ? taak(el.dataset.sub) : el.dataset.type === "project" ? project(el.dataset.id) : taak(el.dataset.id);
    // ook in een lijst van jou getoond (ookIn, ook via het project): even sterk als eigen items. v182: ook binnen een project in
    // Taken (v168 sorteert daar op de eigen lijst van de taak, maar maakte ze ook licht — dat was niet de bedoeling)
    if (x) el.classList.toggle("elders", !!vanGekoppeld(x));
  }
  for (const el of root.querySelectorAll("[data-blok]")) {
    const b = d().planning.find(b => b.id === el.dataset.blok);
    if (b) el.classList.toggle("elders", blokGekoppeld(b));
  }
}
let weekVerschuiving = 0;
let vdVerschuif = 0, vdScroll = null;   // v176: Vandaag in je agenda: welke dag (t.o.v. vandaag) en zelf gescrold (null = op het focusvenster)
let laatsteWaarschuwingen = [];

function actieveOverzichten() {
  const ids = d().overzichten.map(o => o.id);
  if (!actief || !actief.length) return ids;
  const a = actief.filter(i => ids.includes(i));
  return a.length ? a : ids;
}
/** Lijsten waarin een item ook getoond wordt (opgeslagen blijft het in zijn eigen lijst); taken erven dat van hun project */
// v182: ook van het langlopende project erboven (deelprojecten en hun taken volgen het 'Ook tonen in' van dat project)
const ookInVan = (it) => { const p = it?.project ? project(it.project) : null, o = ouderVan(p || (it?.type === "project" ? it : null));
  return [...(it?.ookIn || []), ...(p?.ookIn || []), ...(o?.ookIn || [])]; };
/** v182: een ingepland blok hoort in de getoonde lijsten: zijn eigen lijst, of zijn item staat er via 'Ook tonen in' */
const blokZichtbaar = (b, act) => act.includes(b.overzicht) || (() => { const it = b?.item ? taak(b.item) || project(b.item) : null; return !!it && ookInVan(it).some(i => act.includes(i)); })();
const zichtbaar = (it) => { const a = actieveOverzichten(); return a.includes(it.overzicht) || ookInVan(it).some(i => a.includes(i)); };
/** Waar komt iets nieuws zonder project standaard terecht: in de lijst die je nu actief hebt (bij meerdere: de eerste van
 *  je eigen account, niet van een gekoppeld account) */
function standaardLijst() {
  const a = actieveOverzichten().filter(id => !overzicht(id)?.slot);
  return a.find(id => inFocus(id)) || a[0] || actieveOverzichten()[0];
}

// ---------- wie: mijn taken / het team / een collega / afhankelijkheden ----------
const zichtbareLijsten = () => actieveOverzichten().map(overzicht).filter(Boolean);
/** Anderen in de zichtbare lijsten (leden en mensen zonder Tijdkompas) */
function anderen() {
  const m = new Map();
  for (const o of zichtbareLijsten()) for (const p of personen(o)) if (!p.ik && !m.has(p.id)) m.set(p.id, p.naam);
  return [...m];
}
const heeftTeam = () => anderen().length > 0 || d().taken.some(t => zichtbaar(t) && (t.wachtOp || []).length);
function doorWie(t, f = voorkeur.lees("wie", "alle")) {
  if (t.type === "project" || f === "alle") return true;
  if (f === "mijn") return isMijn(t);
  if (f === "team") return isTeam(t);
  if (f === "wachtmij") return isMijn(t) && wachtenOp(t).some(x => !isMijn(x) || wie(x).some(y => !isIk(y)));
  if (f === "geblokt") return wachtNogOp(t).length > 0;
  if (f.startsWith("p:")) return wie(t).includes(f.slice(2));
  if (f.startsWith("w:")) return wachtenOp(t).some(x => wie(x).includes(f.slice(2)));
  return true;
}
function wieKeuze() {
  if (!heeftTeam()) return "";
  const f = voorkeur.lees("wie", "alle"), a = anderen();
  const opt = (v, n) => `<option value="${esc(v)}" ${f === v ? "selected" : ""}>${esc(n)}</option>`;
  return `<select name="wie" aria-label="Wiens taken" title="Wiens taken">${opt("alle", "👥 Iedereen")}${opt("mijn", "🙋 Mijn taken")}${opt("team", "👥 Nog niet verdeeld")}
    ${a.length ? `<optgroup label="Taken van">${a.map(([id, n]) => opt("p:" + id, n)).join("")}</optgroup>` : ""}
    <optgroup label="Afhankelijkheden">${opt("wachtmij", "⏳ Waar anderen op mij wachten")}${a.map(([id, n]) => opt("w:" + id, "⏳ Waar " + n + " op wacht")).join("")}${opt("geblokt", "⛓ Wacht op een andere taak")}</optgroup></select>`;
}

// ---------- opmaak ----------
const DAG = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const DAGLANG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const MAAND = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const MAANDLANG = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

export function fmtDuur(min) {
  min = Math.round(min || 0);
  if (!min) return "";
  if (min < 60) return min + "m";
  const u = Math.floor(min / 60), m = min % 60;
  return m ? `${u}u${String(m).padStart(2, "0")}` : `${u}u`;
}
export function leesDuur(s) {
  s = String(s || "").trim().toLowerCase().replace(",", ".");
  if (!s) return 0;
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(parseFloat(s));            // kaal getal = minuten
  let tot = 0, m;
  if ((m = s.match(/(\d+(?:\.\d+)?)\s*(u|h|uur)/))) tot += parseFloat(m[1]) * 60;
  if ((m = s.match(/(?:u|h|uur)\s*(\d+)\s*$/))) tot += parseInt(m[1]);     // 1u30
  if ((m = s.match(/(\d+)\s*(m|min)/))) tot += parseInt(m[1]);
  if ((m = s.match(/(\d+(?:\.\d+)?)\s*(d|dag)/))) tot += parseFloat(m[1]) * 480;
  return Math.round(tot);
}
const vandaagStr = () => dagStr(new Date());
function dagenTot(datum) { return Math.round((new Date(datum + "T00:00") - new Date(vandaagStr() + "T00:00")) / 864e5); }
function fmtDatum(datum) {
  if (!datum) return "";
  const n = dagenTot(datum), x = new Date(datum + "T12:00");
  if (n === 0) return "vandaag";
  if (n === 1) return "morgen";
  if (n === -1) return "gisteren";
  return dagVol(x);
}
// Deze (kalender)week: de dag voluit met een korte datum ("donderdag 3-12"); andere weken: twee letters met de datum voluit ("do 3 december")
function dagVol(x, hoofdletter = false) {
  const n = dagenTot(dagStr(x)), wd = new Date().getDay(), sindsMaandag = (wd + 6) % 7, totZondag = (7 - wd) % 7;
  const t = n >= -sindsMaandag && n <= totZondag ? DAGLANG[x.getDay()] + " " + x.getDate() + "-" + (x.getMonth() + 1)
    : DAG[x.getDay()] + " " + x.getDate() + " " + MAANDLANG[x.getMonth()] + (x.getFullYear() !== new Date().getFullYear() ? " " + x.getFullYear() : "");
  return hoofdletter ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}
const fmtTijd = (iso) => { const x = new Date(iso); return String(x.getHours()).padStart(2, "0") + ":" + String(x.getMinutes()).padStart(2, "0"); };
const ovKleur = (id) => esc(overzicht(id)?.kleur || "#888");
const qKleur = (q) => `var(--q-${q})`;
// Icoon van een project (eigen emoji, anders de ruit)
const pIcoon = (p) => projectIcoon(p) ? esc(projectIcoon(p)) : isLang(p) ? "♾️" : "◆";

function datumTags(it) {
  const uit = [];
  const dl = it.deadline, st = it.streef;
  if (dl) {
    const n = dagenTot(dl), cls = it.status === "klaar" ? "" : n < 0 ? "laat" : n <= 2 ? "bijna" : "";
    uit.push(`<span class="tag ${cls}" title="Deadline">⏰ ${fmtDatum(dl)}</span>`);
  }
  if (st && st !== dl) {
    const n = dagenTot(st), na = dl && st > dl, cls = it.status === "klaar" ? "" : na ? "laat" : n < 0 ? "bijna" : "";
    uit.push(`<span class="tag ${cls}" title="${na ? "Eigen streefdatum ligt ná de deadline: je verwacht later klaar te zijn" : "Eigen streefdatum"}">🎯 ${fmtDatum(st)}${na ? " (na deadline)" : ""}</span>`);
  }
  return uit.join("");
}
// Beide matrixen als label bij elke taak/project; klikken opent de matrix met alleen dit item, om het te verplaatsen
function qTag(it) {
  const q = kwadrant(it), iv = impactVak(it), V = iv ? IMPACTVAKKEN[iv] : null, soort = it.type === "project" ? "project" : "taak";
  const door = aiGemaakt(it);   // v185: door een AI-agent aangemaakt
  return (door ? `<span class="tag aimaak" data-ai-gegenereerd="ja" data-ai-naam="${esc(door)}" title="Aangemaakt door AI-agent ${esc(door)}">${aiBadge()} door ${esc(door)}</span>` : "") + `<button type="button" class="tag q mtag" data-mfocus="${esc(it.id)}" data-mtype="${soort}" data-msoort="eisenhower" style="--qk:${qKleur(q)}" title="${KWADRANTEN[q].sub} — klik om te verplaatsen">${KWADRANTEN[q].naam}</button>`
    + `<button type="button" class="tag q mtag${V ? "" : " nog"}" data-mfocus="${esc(it.id)}" data-mtype="${soort}" data-msoort="impact" style="--qk:${V ? V.kleur : "var(--meta)"}" title="${V ? V.sub : "Impact en inspanning nog niet ingedeeld"} — klik om te verplaatsen">${V ? `${V.icoon} ${V.naam}` : "＋ impact"}</button>${aiTag(it)}`;
}
// Het venster dat openstaat (taak/project-editor) laten bijwerken als er in de matrix iets verschuift
let editorVerver = null;
/** Matrix met alleen dit item: klik (of sleep) het naar een ander vak */
function matrixVenster(it, soort = "eisenhower") {
  let m = $("#mdlg");
  if (!m) { m = document.createElement("dialog"); m.id = "mdlg"; m.className = "mdlg"; document.body.appendChild(m); bewaakScroll(m); }
  // in een open venster moet dit venster erbovenop (de top-laag volgt de volgorde van openen)
  if (m.open) m.close();
  const vakken = () => soort === "impact"
    ? [["quickwin", "groot"], ["opvul", "vermijd"]].flat().map(k => ({ k, naam: `${IMPACTVAKKEN[k].icoon} ${IMPACTVAKKEN[k].naam}`, sub: IMPACTVAKKEN[k].sub, kleur: IMPACTVAKKEN[k].kleur }))
    : ["doen", "plannen", "delegeren", "schrappen"].map(k => ({ k, naam: KWADRANTEN[k].naam, sub: KWADRANTEN[k].sub, kleur: qKleur(k) }));
  const nu = () => soort === "impact" ? impactVak(it) || "nog" : kwadrant(it);
  const kaart = () => `<div class="mkaart" data-mkaart style="--ok:${ovKleur(it.overzicht)}" title="Sleep of klik op een ander vak">${it.type === "project" ? pIcoon(it) + " " : ""}${esc(it.titel)}</div>`;
  const redToast = () => { const t = $("#toast"); if (t && m.contains(t)) document.body.appendChild(t); };   // niet mee weggooien
  const teken = () => {
    redToast();
    const assen = soort === "impact" ? ["Veel impact", "Weinig impact", "Weinig inspanning", "Veel inspanning"] : ["Belangrijk", "Niet belangrijk", "Urgent", "Niet urgent"];
    m.innerHTML = `<div class="mkop"><b>Waar staat „${esc(it.titel)}”?</b><button type="button" class="sluit" data-mdicht aria-label="Sluiten">×</button></div>
      <div class="segment mseg"><button type="button" data-msw="eisenhower" aria-pressed="${soort === "eisenhower"}">Urgent · belangrijk</button><button type="button" data-msw="impact" aria-pressed="${soort === "impact"}">Impact · inspanning</button></div>
      <div class="mgrid">
        <div class="mas mas-y1">${assen[0]}</div><div class="mas mas-y2">${assen[1]}</div><div class="mas mas-x1">${assen[2]}</div><div class="mas mas-x2">${assen[3]}</div>
        ${vakken().map(v => `<button type="button" class="mvak${v.k === nu() ? " hier" : ""}" data-mvak="${v.k}" style="--qk:${v.kleur}"><span class="mnaam">${v.naam}</span><small>${v.sub}</small>${v.k === nu() ? kaart() : ""}</button>`).join("")}
      </div>
      ${soort === "impact" ? `<button type="button" class="mvak mnog${nu() === "nog" ? " hier" : ""}" data-mvak="nog"><span class="mnaam">Nog niet ingedeeld</span>${nu() === "nog" ? kaart() : ""}</button>` : ""}
      <p class="hint">Klik op een ander vak, of sleep de ${it.type === "project" ? "kaart" : "taak"} erheen.</p>`;
  };
  const zet = (k) => {
    if (!k || k === nu()) return;
    if (soort === "impact") {
      werkBij(it, k === "nog" ? { impact: null, inspanning: null } : { impact: IMPACTVAKKEN[k].impact, inspanning: IMPACTVAKKEN[k].inspanning });
      teken(); editorVerver?.();
      toast(`„${it.titel}” → ${k === "nog" ? "nog niet ingedeeld" : IMPACTVAKKEN[k].icoon + " " + IMPACTVAKKEN[k].naam}`);
    } else {
      const wasDoen = kwadrant(it) === "doen";
      werkBij(it, { urgent: KWADRANTEN[k].urgent, belangrijk: KWADRANTEN[k].belangrijk });
      teken(); editorVerver?.();
      toast(`„${it.titel}” → ${KWADRANTEN[k].naam}`);
      naDoen(it, wasDoen);
    }
  };
  m.onclick = (e) => {
    if (e.target === m || e.target.closest("[data-mdicht]")) { m.close(); return; }
    const sw = e.target.closest("[data-msw]"); if (sw) { soort = sw.dataset.msw; teken(); return; }
    const v = e.target.closest("[data-mvak]"); if (v && !m.dataset.gesleept) zet(v.dataset.mvak);
  };
  // slepen (muis en touch): de kaart volgt de vinger, loslaten op een vak verplaatst hem
  let sl = null;
  m.onpointerdown = (e) => { const k = e.target.closest("[data-mkaart]"); if (!k) return; sl = { k, x: e.clientX, y: e.clientY, weg: false }; k.setPointerCapture?.(e.pointerId); delete m.dataset.gesleept; };
  m.onpointermove = (e) => {
    if (!sl) return; const dx = e.clientX - sl.x, dy = e.clientY - sl.y;
    if (!sl.weg && Math.hypot(dx, dy) < 6) return;
    sl.weg = true; sl.k.classList.add("sleept"); sl.k.style.transform = `translate(${dx}px,${dy}px)`;
    $$(".mvak", m).forEach(v => v.classList.toggle("doel", v === document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains("mvak"))));
  };
  m.onpointerup = (e) => {
    if (!sl) return; const s = sl; sl = null;
    if (!s.weg) return;
    m.dataset.gesleept = "1"; setTimeout(() => delete m.dataset.gesleept, 50);
    const doel = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains("mvak"));
    s.k.style.transform = ""; s.k.classList.remove("sleept");
    if (doel) zet(doel.dataset.mvak); else teken();
  };
  m.onpointercancel = () => { if (sl) { sl.k.style.transform = ""; sl = null; teken(); } };
  m.onclose = () => { redToast(); m.onclick = m.onpointerdown = m.onpointermove = m.onpointerup = m.onpointercancel = null; };
  teken();
  m.showModal();
}
// Klik op een matrix-label, waar dan ook (lijst, project, editor): eerst afhandelen, zodat de taak zelf niet opengaat
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-bestandopen][data-bestandtaak]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const x = taak(b.dataset.bestandtaak) || project(b.dataset.bestandtaak);
  if (x) bestandOpenen(x, b.dataset.bestandopen, { download: !!b.dataset.bestanddl }); else toast("Deze taak staat niet (meer) in Tijdkompas");
}, true);
document.addEventListener("click", (e) => {
  const t = e.target.closest?.("[data-mfocus]"); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const it = t.dataset.mtype === "project" ? project(t.dataset.mfocus) : taak(t.dataset.mfocus);
  if (it) matrixVenster(it, t.dataset.msoort);
}, true);
// Wacht tot alle vensters dicht zijn (bijv. na afronden of inplannen vanuit een taak) en doe dan verder
function alsAllesDicht(verder, n = 0) {
  const open = document.querySelector("dialog[open]");
  if (!open) { verder(); return; }
  if (n < 10) open.addEventListener("close", () => setTimeout(() => alsAllesDicht(verder, n + 1), 0), { once: true });
}
function aiTag(it) {
  if (!isAi(it) || it.status === "klaar") return "";
  const lg = aiLogo(agentNaam(aiAgent(it)), 14);
  return aiTagKaal(it).replace(/<span class="tag aitag([^"]*)"([^>]*)>(?:🤖 )?/, (m, k, r) => `<span class="tag aitag${k}"${r}>${lg} `);
}
function aiTagKaal(it) {
  const st = aiStatus(it), n = (it.ai?.deeltaken || []).length, k = (it.ai?.deeltaken || []).filter(x => x.klaar).length;
  const naam = esc(agentNaam(aiAgent(it)));
  if (aiVraagOpen(it)) return `<span class="tag aitag actie" title="${naam} wacht op je antwoord — open de taak om te antwoorden">❓ Vraag van ${naam}</span>`;
  if (st === "beoordelen") return `<span class="tag aitag actie" title="${naam} is klaar — open de taak om goed te keuren of terug te sturen">👀 ${naam} is klaar · beoordelen</span>${aiBerichtNieuw(it) ? `<span class="tag aitag actie">💬 nieuw bericht</span>` : ""}`;
  if (aiBerichtNieuw(it)) return `<span class="tag aitag actie" title="Open de taak om het bericht van ${naam} te lezen">💬 Nieuw bericht van ${naam}</span>`;
  const deel = n ? ` · ${k}/${n}` : "", waar = it.ai?.aan ? "Gegeven aan agent " + naam : "Hoort bij AI-project „" + esc(aiProject(it)?.titel || "") + "”";
  if (st === "bezig") {                                            // een agent heeft hem opgepakt: jij hoeft niets te doen
    const laatst = Math.max(0, ...(it.ai?.log || []).map(l => Date.parse(l.t) || 0)), dagen = laatst ? Math.floor((Date.now() - laatst) / 864e5) : 0;
    if (dagen >= 2) return `<span class="tag aitag ai-stil" title="${waar}. ${naam} heeft hem opgepakt, maar meldt al ${dagen} dagen niets — misschien even navragen in het gesprek">⏸ ${naam} · stil sinds ${dagen} dagen${deel}</span>`;
    return `<span class="tag aitag ai-bezig" title="${waar}. ${naam} werkt eraan — je hoeft niets te doen${laatst ? "; laatste melding " + esc(fmtDatum(dagStr(new Date(laatst))) + " " + fmtTijd(new Date(laatst).toISOString())) : ""}"><i class="aiwerkt" aria-hidden="true"></i>${naam} werkt eraan${deel}</span>`;
  }
  if (it.ai?.opmerking) return `<span class="tag aitag ai-${st}" title="${waar}: teruggestuurd met jouw opmerking — wacht tot ${naam} hem weer oppakt">↩ Teruggestuurd naar ${naam}${deel}</span>`;
  return `<span class="tag aitag ai-${st}" title="${waar}: ${AISTATUS[st]} — ${naam} heeft hem nog niet opgepakt">🤖 ${naam} · nog niet opgepakt${deel}</span>`;
}
// ---------- v238: voortgangsbalk bij taken waar een AI aan werkt (js/voortgang.js) ----------
// Loopt hier lokaal op uit de tijd; kost geen AI-aanroepen en schrijft niets weg. Een project met taken heeft al zijn eigen telling.
const aiGeleerd = new Map();   // geleerde minuten per taak, even onthouden (elke render en elke tik rekent anders alles opnieuw)
function aiLeerMin(x) {
  const o = aiGeleerd.get(x.id); if (o && Date.now() - o.t < 60000) return o.min;
  const a = aiAgent(x), min = geleerdeMinuten(x, [...d().projecten, ...d().taken].filter(y => y.aiVerbruik && aiAgent(y) === a));
  aiGeleerd.set(x.id, { t: Date.now(), min }); return min;
}
function aiBalk(x, groot = false) {
  if (!x || x.status === "klaar" || !isAi(x) || isHandmatig(x) || (x.type === "project" && takenVan(x.id).length)) return "";
  const st = aiStatus(x); if (st !== "bezig" && !(groot && st === "beoordelen")) return "";
  const v = voortgangVan(x, { status: st, wacht: d().aiWacht?.[aiAgent(x)], geleerd: () => aiLeerMin(x) }); if (!v) return "";
  const naam = agentNaam(aiAgent(x)), duur = (m) => m < 1 ? "nog geen minuut" : m >= 2880 ? Math.round(m / 1440) + " dagen" : fmtDuur(Math.round(m));
  const op = (ms) => (dagStr(new Date(ms)) === vandaagStr() ? "" : fmtDatum(dagStr(new Date(ms))) + " ") + fmtTijd(new Date(ms).toISOString());
  const p = v.pct == null ? null : Math.floor(v.pct + 1e-6), bezig = `${v.beginMinstens ? "minstens " : ""}${duur(v.bezigMin)} bezig`;
  const stil = v.stil && `⏸ staat stil: ${{ vraag: "wacht op jouw antwoord", toestemming: "wacht op jouw toestemming", limiet: "limiet bereikt" + (v.stil.tot ? `, verder om ${op(v.stil.tot)}` : ""), anders: `${naam} kan niet verder` }[v.stil.soort]}`;
  const rest = v.klaar || v.over == null ? "" : v.vast ? `duurt langer dan geschat, wacht op bericht van ${naam}` : `nog ± ${duur(v.over)}`;
  const kop = v.klaar ? `100%, klaar gemeld door ${naam}` : p == null ? `${bezig}, nog geen schatting` : v.over == null ? `${p}% volgens ${naam}` : `± ${p}%, geschat`;
  const regel = [kop, stil || rest].filter(Boolean).join(" · ");
  const bron = { ai: `schatting van ${naam}`, taak: "geschatte tijd van de taak", geleerd: "eerdere taken" }[v.bron];
  const b = v.bevestigd, gemeld = b && [b.pct != null ? `${b.pct}%` : "", b.rest != null ? `nog ${duur(b.rest)}` : ""].filter(Boolean).join(", ");
  const meer = v.klaar ? [] : [p == null ? "" : bezig, bron ? `op basis van: ${bron}` : "",
    b ? `laatst bevestigd door ${naam}: ${op(b.t)} (${gemeld})` : `nog niet door ${naam} bevestigd`, v.controle && !v.vast && v.controle > Date.now() ? `volgende controle vanaf ± ${op(v.controle)}` : ""].filter(Boolean);
  return `<div class="aibalk${groot ? " groot" : ""}${v.stil ? " stil" : ""}${v.vast ? " vast" : ""}" data-aibalk="${esc(x.id)}" data-aibalktype="${x.type}"${meer.length ? ` title="${esc(meer.join(" · "))}"` : ""}>
    ${p == null ? "" : `<div class="balk" role="progressbar" aria-label="Voortgang van ${esc(naam)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-valuetext="${esc(regel)}"><i style="width:${p}%"></i></div>`}
    <div class="aibalktekst">${esc(regel)}${!groot && b ? ` <span class="aibalkok">· bevestigd ${esc(op(b.t))}</span>` : ""}</div>${groot && meer.length ? `<div class="aibalkmeer">${esc(meer.join(" · "))}</div>` : ""}</div>`;
}
/** De balken in beeld laten oplopen zonder iets anders opnieuw te tekenen (ook in een open taakvenster) */
function aiBalkenBij() {
  if (document.visibilityState === "hidden") return;
  for (const el of document.querySelectorAll("[data-aibalk]")) {
    const h = aiBalk(aiItem(el.dataset.aibalk, el.dataset.aibalktype), el.classList.contains("groot"));
    if (h && el.dataset.h !== h) { const t = document.createElement("template"); t.innerHTML = h; const n = t.content.firstElementChild; n.dataset.h = h; el.replaceWith(n); }
  }
}
setInterval(() => { aiBalkenBij(); if (document.visibilityState !== "hidden") verversRechts("agenten", huidige()); }, 15000);   // v245: ook de balkjes/'voltooid' in de rechter kolom
document.addEventListener("visibilitychange", aiBalkenBij);
/** 'wacht' van een agent is voorbij: de wachttijd bewaren bij de taken waar hij aan bezig was (telt niet mee in de balk) */
function aiWachtEinde(aid, tot = new Date().toISOString()) {
  const w = d().aiWacht?.[aid]; if (!w) return;
  for (const x of [...d().projecten, ...d().taken]) if (x.status !== "klaar" && isAi(x) && aiAgent(x) === aid && aiStatus(x) === "bezig") stilBij(x, w, tot);
}
function linkjes(it) {
  return (it.links || []).length ? `<span class="linkjes">${it.links.map(l => { const i = linkInfo(l.url);
    return `<a href="${esc(veiligeUrl(l.url) || "#")}" target="_blank" rel="noopener noreferrer" title="${esc(l.label || i.label)}">${esc(i.icoon)}</a>`; }).join("")}</span>` : "";
}
function duurTekst(it) {
  if (it.status === "klaar" && it.werkelijk) return `<span class="duur" title="Geschat ${fmtDuur(it.schatting) || "–"} · werkelijk ${fmtDuur(it.werkelijk)}">${fmtDuur(it.schatting) || "–"} → ${fmtDuur(it.werkelijk)}</span>`;
  return it.schatting ? `<span class="duur" title="Geschatte tijd">${fmtDuur(it.schatting)}</span>` : "";
}

const kortTitel = (s) => s.length > 32 ? s.slice(0, 30) + "…" : s;
function wieTekst(t) {
  if (isAi(t)) return "🤖 " + agentNaam(aiAgent(t));
  const o = overzicht(t.overzicht), w = wie(t);
  if (!w.length) return "de hele groep";
  return w.map(x => naamVanPersoon(x, o)).join(", ");
}
function wieTag(t) {
  if (t.type !== "taak") return "";
  const o = overzicht(t.overzicht), w = wie(t);
  if (personen(o).length < 2 && w.every(isIk)) return "";
  if (!w.length) return `<span class="tag team" title="Nog niet verdeeld: de hele groep">👥 team</span>`;
  return `<span class="tag wie" title="Wie doet het">👤 ${esc(wieTekst(t))}</span>`;
}
function afhTags(t) {
  if (t.type !== "taak") return "";
  const uit = [];
  if (t.status === "klaar") {
    if (t.klaarDoor && !isIk(t.klaarDoor)) uit.push(`<span title="Afgevinkt door">✓ ${esc(naamVanPersoon(t.klaarDoor, overzicht(t.overzicht)))}</span>`);
    return uit.join("");
  }
  const wacht = wachtNogOp(t);
  if (wacht.length) uit.push(`<span class="tag wacht" title="Kan pas verder als dit klaar is:
${esc(wacht.map(x => "• " + x.titel + " (" + wieTekst(x) + ")").join("\n"))}">⛓ wacht op ${wacht.length === 1 ? "„" + esc(kortTitel(wacht[0].titel)) + "”" + (wie(wacht[0]).every(isIk) ? "" : " · " + esc(wieTekst(wacht[0]))) : wacht.length + " taken"}</span>`);
  const op = wachtenOp(t);
  if (op.length) {
    const namen = [...new Set(op.flatMap(x => wie(x).filter(y => !isIk(y)).map(y => naamVanPersoon(y, overzicht(x.overzicht)))))];
    uit.push(`<span class="tag hierop" title="Wacht hierop:
${esc(op.map(x => "• " + x.titel + " (" + wieTekst(x) + ")").join("\n"))}">⏳ ${namen.length ? esc(namen.join(", ")) + " wacht" + (namen.length > 1 ? "en" : "") : op.length === 1 ? "1 taak wacht" : op.length + " taken wachten"} hierop</span>`);
  }
  return uit.join("");
}

// Ingepland of niet: altijd op dezelfde plek (eerste label), in kleur, en klikbaar om zelf in te plannen
const wanneer = (iso) => `${fmtDatum(dagStr(new Date(iso)))} ${fmtTijd(iso)}`;
function planTag(t) {
  if (t.status === "klaar" || (t.type === "project" && d().taken.some(x => x.project === t.id && x.status !== "klaar"))) return "";
  const s = planStatus(t);
  if (isAi(t) && s.soort === "niet") return "";              // een AI-taak wordt niet in jouw agenda ingepland: geen "nog niet ingepland"-oproep
  const door = isMijn(t) && !doorGelinktIngepland(t) ? "" : " door " + wieTekst(t);
  if (s.soort === "ja") return `<button type="button" class="plantag ja" data-plan="${t.id}" data-ptype="${t.type}" title="Ingepland${esc(door)}${s.blokken.length > 1 ? ` in ${s.blokken.length} blokken` : ""} — klik om te verplaatsen of bij te plannen">📅 ${wanneer(s.van)}${s.blokken.length > 1 ? ` <small>+${s.blokken.length - 1}</small>` : ""}</button>`;
  if (s.soort === "deels") return `<button type="button" class="plantag deels" data-plan="${t.id}" data-ptype="${t.type}" title="Deels ingepland: ${fmtDuur(s.min)} van ${fmtDuur(s.nodig)} — klik om de rest in te plannen">◐ ${wanneer(s.van)} · nog ${fmtDuur(s.rest)}</button>`;
  return `<button type="button" class="plantag niet" data-plan="${t.id}" data-ptype="${t.type}" title="${isMijn(t) ? "Nog niet ingepland — klik voor voorstellen op basis van je beschikbaarheid" : "Toegewezen aan " + esc(wieTekst(t)) + " en nog niet ingepland"}">○ Nog niet ingepland</button>`;
}
const planKlasse = (t) => t.status === "klaar" ? "" : " pl-" + planStatus(t).soort;

function itemRij(t, { toonProject = true, toonOv = true } = {}) {
  const p = t.project ? project(t.project) : null;
  const ov = overzicht(t.overzicht);
  return `<div class="item ${t.status === "klaar" ? "klaar" : ""} ${t.status !== "klaar" && wachtNogOp(t).length ? "geblokt" : ""}${planKlasse(t)}${actieKlasse(t)}" data-id="${t.id}" data-type="taak" style="--ok:${ovKleur(t.overzicht)}">
    <button class="vink" type="button" aria-label="${t.status === "klaar" ? "Heropenen" : "Afronden"}">${t.status === "klaar" ? "✓" : ""}</button>
    <div class="ibody"><div class="ititel">${esc(t.titel)}</div>
      <div class="imeta">${planTag(t)}${qTag(t)}${toonProject && p ? `<span class="tag proj">${pIcoon(p)} ${esc(p.titel)}</span>` : ""}${datumTags(t)}
      ${toonOv && actieveOverzichten().length > 1 && ov ? `<span>${esc(ov.icoon)} ${esc(ov.naam)}</span>` : ""}
      ${t.locatie && locatie(t.locatie) ? `<span title="Locatie">📍 ${esc(locatie(t.locatie).naam)}</span>` : ""}
      ${wieTag(t)}${afhTags(t)}
</div>${aiBalk(t)}</div>
    ${linkjes(t)}${duurTekst(t)}</div>`;
}

function toast(tekst, actie) {
  const acties = Array.isArray(actie) ? actie.filter(Boolean) : actie ? [actie] : [];
  if (/^⚠️/.test(String(tekst)) && !toast.vast && !acties.length) { waarschuw(tekst); return; }   // elke waarschuwing ook bij 🔔
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }   // was mee weggeveegd met een venster dat opnieuw getekend werd
  t.textContent = tekst; t.classList.add("aan");
  // staat er een venster open, dan de melding daarin tonen (anders valt hij erachter, wazig en onklikbaar)
  const open = [...document.querySelectorAll("dialog[open]")].pop() || document.body;
  if (t.parentNode !== open) open.appendChild(t);
  for (const a of acties) {
    const b = document.createElement("button"); b.type = "button"; b.className = "knop klein"; b.textContent = a.label;
    b.onclick = () => { t.classList.remove("aan"); a.f(); }; t.append(" ", b);
  }
  const vast = /^⚠️/.test(String(tekst)) || toast.vast;
  if (vast) {                                       // een waarschuwing blijft staan tot je hem wegklikt, en is terug te zien bij 🔔
    toast.vast = false; t.classList.add("vast");
    if (!acties.length) { const b = document.createElement("button"); b.type = "button"; b.className = "knop klein"; b.textContent = "Details"; b.onclick = () => { t.classList.remove("aan"); meldingenVenster(); }; t.append(" ", b); }
    const x = document.createElement("button"); x.type = "button"; x.className = "knop klein"; x.textContent = "✕"; x.title = "Wegklikken (blijft terug te zien bij 🔔)"; x.setAttribute("aria-label", "Melding sluiten");
    x.onclick = () => t.classList.remove("aan"); t.append(" ", x);
    clearTimeout(toast.h); return;
  }
  t.classList.remove("vast");
  const duur = acties.length ? 9000 : 4500;
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("aan"), duur);
  t.onmouseenter = () => clearTimeout(toast.h);    // aanwijzen = blijven staan; daarna nog even
  t.onmouseleave = () => { if (!t.classList.contains("vast")) { clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("aan"), 2500); } };
}
// ---------- meldingen: waarschuwingen blijven bewaard (🔔 bovenin), met acties ----------
// sleutel: zonder getallen, zodat "4 taken lijken weg" en "5 taken lijken weg" dezelfde melding zijn (voor 'niet meer tonen')
const meldSleutel = (t) => String(t).replace(/^⚠️\s*/, "").replace(/\d+/g, "#").replace(/\s+/g, " ").trim().slice(0, 160);
/** Waarschuwing: bewaren bij 🔔 en tonen tot je hem wegklikt — tenzij je eerder 'akkoord, niet meer tonen' koos. waar: tabblad in Instellingen */
function waarschuw(tekst, { waar = "", details = null } = {}) {
  const k = meldSleutel(tekst), schoon = String(tekst).replace(/^⚠️\s*/, "");
  if ((d().meldingNegeer || []).includes(k)) return;
  d().meldingen = [{ id: uid(), k, t: new Date().toISOString(), tekst: schoon.slice(0, 800), waar, gelezen: false, ...(details ? { details } : {}) }, ...(d().meldingen || []).filter(m => m.k !== k)].slice(0, 40);
  bewaar({ stil: true }); renderBel();
  toast.vast = true; toast("⚠️ " + schoon);
}
function renderBel() {
  const b = $("#belKnop"); if (!b) return;
  const l = d().meldingen || [], n = l.filter(m => !m.gelezen).length;
  b.hidden = !l.length; b.classList.toggle("nieuw", n > 0);
  b.querySelector(".belteller").textContent = n ? String(n) : "";
  b.title = n ? `${n} nieuwe ${n === 1 ? "melding" : "meldingen"}` : "Meldingen";
}
/** Bij "taken lijken weg": per taak kiezen (in plaats van alles of niets) */
function meldDetails(m) {
  const dt = m.details; if (!dt) return "";
  const daarNaam = dt.soort === "google" ? "Google Taken" : "To Do";
  const hier = (dt.wegdaar || []).filter(x => taak(x.id) || project(x.id)), daar = dt.weghier || [], nieuw = dt.nieuw || [];
  if (!hier.length && !daar.length && !nieuw.length) return `<div class="hint">Alles is afgehandeld.</div>`;
  const rij = (x, kant, knoppen) => `<div class="meldtaak"><span>${esc(kant === "hier" ? (taak(x.id) || project(x.id)).titel : x.titel)}</span><span class="aiknoppen">${knoppen.map(([k, l, t]) =>
    `<button type="button" class="knop klein" data-meldbesluit="${m.id}|${kant}|${esc(x.id)}|${k}" title="${esc(t)}">${l}</button>`).join("")}</span></div>`;
  return `<div class="melddetails">
    ${hier.length ? `<div class="hint"><b>Staan in Tijdkompas, maar zijn weg uit ${esc(daarNaam)} (${hier.length})</b> — <button type="button" class="knop klein" data-meldbesluitalles="${m.id}|hier|bewaar">Alles bewaren</button></div>
      ${hier.map(x => rij(x, "hier", [["bewaar", "Bewaren", `Houden in Tijdkompas; komt opnieuw in ${daarNaam}`], ["voltooid", "✓ Voltooid", "Afvinken in Tijdkompas"], ["verwijder", "🗑 Verwijderen", "Ook uit Tijdkompas weghalen"]])).join("")}` : ""}
    ${daar.length ? `<div class="hint"><b>Staan in ${esc(daarNaam)}, maar zijn weg uit Tijdkompas (${daar.length})</b> — <button type="button" class="knop klein" data-meldbesluitalles="${m.id}|daar|terug">Alles terughalen</button></div>
      ${daar.map(x => rij(x, "daar", [["terug", "Terughalen", "Weer in Tijdkompas zetten"], ["voltooid", "✓ Voltooid", `Afvinken in ${daarNaam}`], ["verwijder", "🗑 Daar verwijderen", `Ook uit ${daarNaam} weghalen`]])).join("")}` : ""}
    ${nieuw.length ? `<div class="hint"><b>Staan in ${esc(daarNaam)}, maar (nog) niet in Tijdkompas (${nieuw.length})</b>${(() => { const n = nieuwDubbel(m).length; return n ? ` — <button type="button" class="knop klein prim" data-melddupdaar="${m.id}" title="Verwijdert uit ${esc(daarNaam)} de taken die al in Tijdkompas staan of er meer dan eens in staan">🗑 Duplicaten uit ${esc(daarNaam)} verwijderen (${n})</button>` : ""; })()} <button type="button" class="knop klein" data-meldbesluitalles="${m.id}|nieuw|sla">Alles overslaan</button> <button type="button" class="knop klein" data-meldbesluitalles="${m.id}|nieuw|haal">Alles binnenhalen</button></div>
      ${nieuw.map(x => rij(x, "nieuw", [["haal", "Binnenhalen", "Bij de volgende afstemming in Tijdkompas zetten"], ["sla", "Overslaan", "Niet binnenhalen (komt niet meer terug)"], ["verwijder", `🗑 Uit ${daarNaam} verwijderen`, `Weghalen uit ${daarNaam}`]])).join("")}` : ""}
  </div>`;
}
/** Van de "nieuw daar"-taken: welke zijn eigenlijk dubbel (staan al open in Tijdkompas in die lijst, of komen meer dan eens voor)? */
function nieuwDubbel(m) {
  const dt = m.details || {}, lijst = d().takenlijsten?.[dt.k]?.lijst, norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  const hier = new Set([...d().taken, ...d().projecten].filter(x => x.overzicht === lijst && x.status !== "klaar").map(x => norm(x.titel)));
  const gezien = new Set();
  return (dt.nieuw || []).filter(x => { const k = norm(x.titel); if (hier.has(k) || gezien.has(k)) return true; gezien.add(k); return false; });
}
async function meldBesluit(m, kant, id, keuze) {
  await takenBesluit(m.details.k, kant, id, keuze);
  const dt = m.details, sleutel = kant === "hier" ? "wegdaar" : kant === "nieuw" ? "nieuw" : "weghier";
  dt[sleutel] = (dt[sleutel] || []).filter(x => x.id !== id);
  if (!(dt.wegdaar || []).some(x => taak(x.id) || project(x.id)) && !(dt.weghier || []).length && !(dt.nieuw || []).length) d().meldingen = (d().meldingen || []).filter(x => x !== m);
  bewaar({ stil: true }); renderBel();
}
function meldingenVenster() {
  const l = d().meldingen || [], negeer = d().meldingNegeer || [];
  const tijd = (t) => new Date(t).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const WAAR = { koppelingen: "Agenda's & accounts" };
  dlg3.innerHTML = `<form method="dialog" class="meldingen"><h2>🔔 Meldingen</h2>
    ${l.length ? `<div class="meldlijst">${l.map(m => `<div class="meldrij${m.gelezen ? "" : " nieuw"}" data-meld="${m.id}">
      <div class="hint">${esc(tijd(m.t))}${m.gelezen ? "" : " · nieuw"}</div><div class="meldtekst">⚠️ ${esc(m.tekst)}</div>${meldDetails(m)}
      <div class="aiknoppen"><button type="button" class="knop klein prim" data-meldtaak="${m.id}" title="Maak er een taak van, dan plan je in wanneer je het oplost">📋 Taak van maken</button>
        ${m.waar ? `<button type="button" class="knop klein" data-meldwaar="${esc(m.waar)}">➜ Naar ${esc(WAAR[m.waar] || "instellingen")}</button>` : ""}
        <button type="button" class="knop klein" data-meldok="${m.id}" title="Deze melding komt niet meer terug (ook niet als hij opnieuw gebeurt)">✓ Akkoord, niet meer tonen</button>
        <button type="button" class="knop klein" data-meldweg="${m.id}" title="Weghalen; komt terug als het opnieuw gebeurt">Weghalen</button></div></div>`).join("")}</div>`
      : `<p class="hint">Geen meldingen.</p>`}
    ${negeer.length ? `<p class="hint">${negeer.length} ${negeer.length === 1 ? "melding staat" : "meldingen staan"} op 'niet meer tonen'. <button type="button" class="knop klein" data-meldnegeerweg>Weer tonen</button></p>` : ""}
    <div class="aiknoppen" style="justify-content:flex-end">${l.length ? `<button type="button" class="knop klein" data-meldallesweg>Alles weghalen</button>` : ""}<button class="knop prim" value="ok">Sluiten</button></div></form>`;
  if (l.some(m => !m.gelezen)) { d().meldingen = l.map(m => ({ ...m, gelezen: true })); bewaar({ stil: true }); renderBel(); }
  dlg3.onclick = (e) => {
    const zoek = (a) => (d().meldingen || []).find(m => m.id === e.target.closest(`[${a}]`)?.getAttribute(a));
    const weg = (m) => { d().meldingen = (d().meldingen || []).filter(x => x !== m); bewaar({ stil: true }); renderBel(); };
    const md = e.target.closest("[data-melddupdaar]");
    if (md) {
      const m = (d().meldingen || []).find(x => x.id === md.dataset.melddupdaar); if (!m?.details) return;
      const lijst = nieuwDubbel(m), naam = m.details.soort === "google" ? "Google Taken" : "To Do";
      if (!lijst.length || !confirm(`${lijst.length} dubbele ${lijst.length === 1 ? "taak" : "taken"} verwijderen uit ${naam}?\n\n${[...new Set(lijst.map(x => x.titel))].slice(0, 10).map(t => "• " + t).join("\n")}\n\nTaken die écht nieuw zijn, blijven staan. In Tijdkompas verandert niets.`)) return;
      dlg3.querySelectorAll("button").forEach(x => { x.disabled = true; });
      (async () => {
        let n = 0;
        try { for (const x of lijst) { await meldBesluit(m, "nieuw", x.id, "verwijder"); n++; } toast(`🗑 ${n} dubbele taken verwijderd uit ${naam}`); }
        catch (err) { toast("⚠️ Lukte niet helemaal (" + n + " gedaan): " + (err.message || err)); }
        render(); meldingenVenster();
      })();
      return;
    }
    const mb = e.target.closest("[data-meldbesluit],[data-meldbesluitalles]");
    if (mb) {
      const alles = !!mb.dataset.meldbesluitalles, [mid, kant, a, b] = (mb.dataset.meldbesluit || mb.dataset.meldbesluitalles).split("|");
      const m = (d().meldingen || []).find(x => x.id === mid); if (!m?.details) return;
      const lijst = alles ? (kant === "hier" ? m.details.wegdaar : kant === "nieuw" ? m.details.nieuw : m.details.weghier).map(x => [x.id, a]) : [[a, b]];
      dlg3.querySelectorAll("button").forEach(x => { x.disabled = true; });
      (async () => {
        let n = 0;
        try { for (const [id, keuze] of lijst) { await meldBesluit(m, kant, id, keuze); n++; } toast(n === 1 ? "Gedaan" : `${n} taken afgehandeld`); }
        catch (err) { toast("⚠️ Lukte niet: " + (err.message || err)); }
        render(); meldingenVenster(); doeTakenSync(true);
      })();
      return;
    }
    if (e.target.closest("[data-meldtaak]")) {
      const m = zoek("data-meldtaak"); if (!m) return;
      const t = nieuweTaak({ titel: "Oplossen: " + m.tekst.replace(/[„”]/g, "").slice(0, 90), notitie: "Melding van " + tijd(m.t) + ":\n" + m.tekst, overzicht: standaardLijst(), urgent: false, belangrijk: true });
      weg(m); dlg3.close(); toast("Taak gemaakt — plan hem in wanneer het uitkomt"); render(); openEditor(t); return;
    }
    if (e.target.closest("[data-meldwaar]")) { dlg3.close(); location.hash = "#instellingen"; setTimeout(() => document.querySelector(`[data-tab="${e.target.closest("[data-meldwaar]").dataset.meldwaar}"]`)?.click(), 50); return; }
    if (e.target.closest("[data-meldok]")) { const m = zoek("data-meldok"); if (!m) return; d().meldingNegeer = [...new Set([...(d().meldingNegeer || []), m.k])].slice(-100); weg(m); toast("Deze melding komt niet meer terug"); meldingenVenster(); return; }
    if (e.target.closest("[data-meldweg]")) { const m = zoek("data-meldweg"); if (m) weg(m); meldingenVenster(); return; }
    if (e.target.closest("[data-meldallesweg]")) { d().meldingen = []; bewaar({ stil: true }); renderBel(); meldingenVenster(); return; }
    if (e.target.closest("[data-meldnegeerweg]")) { d().meldingNegeer = []; bewaar({ stil: true }); toast("Alle meldingen worden weer getoond"); meldingenVenster(); return; }
  };
  if (!dlg3.open) dlg3.showModal();
}

// gaat het venster met de melding erin dicht, dan de melding terug naar de pagina
document.querySelectorAll("dialog").forEach(dl => dl.addEventListener("close", () => { const t = $("#toast"); if (t && t.parentNode === dl) document.body.appendChild(t); }));

// ---------- kop: overzicht-chips ----------
const CHIPTIP = "Klik: alleen deze · Ctrl+klik (telefoon: lang indrukken): erbij of eraf";
// aan ("true"), deels ("mixed") of uit ("false") voor een groep lijsten
function staat(ids) {
  const a = actieveOverzichten(), n = ids.filter(i => a.includes(i)).length;
  return !ids.length || !n ? "false" : n === ids.length ? "true" : "mixed";
}
function renderChips() {
  const ids = actieveOverzichten(), alle = ids.length === d().overzichten.length;
  const lijstChip = (o) => `<button class="ovchip${inFocus(o.id) ? "" : " elders"}" type="button" data-ov="${o.id}" style="--k:${esc(o.kleur)}" aria-pressed="${ids.includes(o.id)}"
      title="${esc(o.naam)} — ${CHIPTIP}"><span class="stip"></span>${esc(o.icoon)} ${esc(o.naam)}</button>`;
  const mapChip = (m) => { const l = lijstenOnder(m.id);
    return `<span class="ovmap${l.some(inFocus) ? "" : " elders"}" style="--k:${esc(m.kleur)}"><button class="ovchip map" type="button" data-ov="m:${m.id}" aria-pressed="${staat(l)}"
      title="Map ${esc(m.naam)} (${l.length} ${l.length === 1 ? "lijst" : "lijsten"}) — ${CHIPTIP}"><span class="stip"></span>${esc(m.icoon)} ${esc(m.naam)}</button><button class="ovchip pijl" type="button" data-menu="${m.id}"
      aria-label="Lijsten in ${esc(m.naam)} los kiezen" title="Lijsten in deze map los kiezen">▾</button></span>`; };
  const ks = keuzeSleutel(), kx = ks && (ks.startsWith("m:") ? map(ks.slice(2)) : overzicht(ks));
  $("#ovChips").innerHTML =
    `<button class="ovchip alles" type="button" data-ov="*" aria-pressed="${alle}" title="Alle lijsten tonen — daarna kun je er met Ctrl+klik losse uit halen">Alles</button>` +
    (kx ? `<button class="ovchip inst" type="button" data-inst="${ks}" title="Instellingen van ${esc(kx.naam)}: soort, tijden, verdeling, delen, koers">⚙️ ${esc(kx.naam)}</button>` : "") +
    submappen("").map(mapChip).join("") + lijstenIn("").map(lijstChip).join("") +
    `<button class="ovchip nieuw" type="button" data-ov="+" title="Nieuwe lijst of map" aria-label="Nieuwe lijst of map">＋</button>`;
  if ($("#ovMenu")) toonMenu($("#ovMenu").dataset.map);
}
// Kijk je naar precies één lijst of één map? Dan is dat de sleutel voor ⚙️
let laatsteKeuze = null;
const zelfdeSet = (x, y) => x.length === y.length && x.every(i => y.includes(i));
function keuzeSleutel() {
  const a = actieveOverzichten();
  if (a.length === d().overzichten.length && d().overzichten.length > 1) return null;
  if (laatsteKeuze && (laatsteKeuze.startsWith("m:") ? map(laatsteKeuze.slice(2)) : overzicht(laatsteKeuze)) && zelfdeSet(idsVan(laatsteKeuze), a)) return laatsteKeuze;
  if (a.length === 1) return a[0];
  const m = d().mappen.find(m => { const l = lijstenOnder(m.id); return l.length === a.length && l.every(i => a.includes(i)); });
  return m ? "m:" + m.id : null;
}
// Klik = alleen deze lijst (of alles in de map); nog eens klikken = weer alles. Ctrl/⌘-klik of lang indrukken = erbij of eraf.
function kiesLijst(sleutel, wissel) {
  const alleIds = d().overzichten.map(o => o.id), huidig = actieveOverzichten();
  if (sleutel === "*") actief = null;
  else {
    const groep = idsVan(sleutel);
    if (!groep.length) { toast("Deze map is nog leeg — maak er een lijst in met ＋"); return; }
    if (wissel) {
      const s = groep.every(x => huidig.includes(x)) ? huidig.filter(x => !groep.includes(x)) : [...new Set([...huidig, ...groep])];
      if (!s.length) { toast("Er blijft minstens één lijst zichtbaar"); return; }
      actief = s.length === alleIds.length ? null : s;
    } else {
      laatsteKeuze = sleutel;
      const zelfde = huidig.length === groep.length && groep.every(x => huidig.includes(x));
      actief = zelfde || groep.length === alleIds.length ? null : groep;
      const n = voorkeur.lees("chipTip", 0);
      if (actief && n < 2) { voorkeur.zet("chipTip", n + 1); setTimeout(() => toast("Tip: Ctrl+klik (telefoon: lang indrukken) zet een lijst erbij of eraf"), 300); }
    }
  }
  voorkeur.zet("actief", actief);
  render();
}
// Uitklapmenu van een map: alle mappen en lijsten eronder, met vinkje (erbij/eraf) en naam (alleen die)
function toonMenu(mapId) {
  const knop = $(`[data-menu="${mapId}"]`), m = map(mapId);
  if (!knop || !m) { sluitMenu(); return; }
  let el = $("#ovMenu");
  if (!el) { el = document.createElement("div"); el.id = "ovMenu"; el.className = "ovmenu"; document.body.appendChild(el); el.onclick = menuKlik; }
  el.dataset.map = mapId;
  const rijen = boom(mapId).map(r => {
    const ids = r.soort === "map" ? lijstenOnder(r.x.id) : [r.x.id], st = staat(ids), sl = r.soort === "map" ? "m:" + r.x.id : r.x.id;
    return `<div class="mrij" style="padding-left:${6 + r.diepte * 18}px;--k:${esc(r.x.kleur)}">
      <button type="button" class="vinkje" data-wissel="${sl}" aria-pressed="${st}" title="Erbij of eraf">${st === "true" ? "✓" : st === "mixed" ? "–" : ""}</button>
      <button type="button" class="mnaam" data-solo="${sl}" title="Alleen ${r.soort === "map" ? "deze map" : "deze lijst"}">${esc(r.x.icoon)} ${esc(r.x.naam)}${r.soort === "map" ? ` <small class="hint">${ids.length}</small>` : ""}</button>
      <button type="button" class="x" data-inst="${sl}" title="Instellingen">⚙️</button></div>`;
  }).join("");
  const st = staat(lijstenOnder(mapId));
  el.innerHTML = `<div class="mrij mkop"><button type="button" class="vinkje" data-wissel="m:${mapId}" aria-pressed="${st}">${st === "true" ? "✓" : st === "mixed" ? "–" : ""}</button>
      <button type="button" class="mnaam" data-solo="m:${mapId}"><b>${esc(m.icoon)} ${esc(m.naam)}</b></button><button type="button" class="x" data-inst="m:${mapId}" title="Instellingen van de map">⚙️</button></div>
    ${rijen || `<div class="hint" style="padding:6px 10px">Nog leeg</div>`}
    <div class="mvoet"><button type="button" class="knop klein" data-nieuw="${mapId}">＋ Lijst of map hierin</button><span class="hint">vinkje = erbij/eraf · naam = alleen die</span></div>`;
  const r = knop.getBoundingClientRect(), br = window.innerWidth || 1000;
  el.style.top = r.bottom + 6 + "px"; el.style.left = Math.max(8, Math.min(r.left - 40, br - 310)) + "px";
}
function sluitMenu() { $("#ovMenu")?.remove(); }
function menuKlik(e) {
  const w = e.target.closest("[data-wissel]"), so = e.target.closest("[data-solo]"), n = e.target.closest("[data-nieuw]"), ins = e.target.closest("[data-inst]");
  if (ins) { sluitMenu(); openInst(ins.dataset.inst); }
  else if (w) kiesLijst(w.dataset.wissel, true);                 // render() tekent het menu opnieuw
  else if (so) { sluitMenu(); kiesLijst(so.dataset.solo, false); }
  else if (n) { sluitMenu(); nieuweLijst({ map: n.dataset.nieuw }); }
}
document.addEventListener("pointerdown", (e) => { if (!e.target.closest?.("#ovMenu,[data-menu]")) sluitMenu(); });
let langDruk = null, langGedaan = false;
$("#ovChips").addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".ovchip[data-ov]"); if (!b || e.pointerType === "mouse" || b.dataset.ov === "+") return;
  langGedaan = false; clearTimeout(langDruk);
  langDruk = setTimeout(() => { langGedaan = true; navigator.vibrate?.(15); kiesLijst(b.dataset.ov, true); }, 500);
});
["pointerup", "pointercancel"].forEach(t => $("#ovChips").addEventListener(t, () => clearTimeout(langDruk)));
$("#ovChips").addEventListener("contextmenu", (e) => { if (e.target.closest(".ovchip")) e.preventDefault(); });
$("#ovChips").addEventListener("click", (e) => {
  const ik = e.target.closest("[data-inst]");
  if (ik) { openInst(ik.dataset.inst); return; }
  const mk = e.target.closest("[data-menu]");
  if (mk) { $("#ovMenu")?.dataset.map === mk.dataset.menu ? sluitMenu() : toonMenu(mk.dataset.menu); return; }
  const b = e.target.closest(".ovchip"); if (!b) return;
  if (langGedaan) { langGedaan = false; return; }
  if (b.dataset.ov === "+") { nieuweLijst(); return; }
  kiesLijst(b.dataset.ov, e.ctrlKey || e.metaKey || e.shiftKey);
});

// ---------- weergaves ----------
// Boodschappen: eigen module; de invoer (wat je aan het typen bent) blijft staan als de pagina opnieuw getekend wordt
const boodschappen = () => `<div class="bspagina">${boodschappenWeergave()}</div>`;
const weergaves = { vandaag, matrix, projecten, taken, afgerond, agenda, boodschappen, inzicht, koers, ai: aiPagina, instellingen };
function huidige() { const h = location.hash.slice(1); return weergaves[h] ? h : "vandaag"; }

// Koppelingen (agenda's, takenlijsten, schijf) horen bij het hele Tijdkompas: via de cloud gedeeld met al je inlogs
koppelHaak.wijzig = (metas) => { if (cloudGeladen()) { d().koppelingen = metas; bewaar(); } };
function deelKoppelingen() {
  if (!cloudGeladen()) return;
  const naar = neemGedeeldeOver(d().koppelingen, sessie.ik);
  if (naar) setTimeout(() => { d().koppelingen = naar; bewaar(); }, 0);
}
/** v171: telefoon — de onderbalk schuift opzij. Randen tonen of er links/rechts meer is; de actieve knop in beeld schuiven. */
function navRanden() {
  const n = document.getElementById("nav"); if (!n) return;
  const max = n.scrollWidth - n.clientWidth, meer = max > 2 && getComputedStyle(n).overflowX !== "visible";
  n.classList.toggle("meerlinks", meer && n.scrollLeft > 4);
  n.classList.toggle("meerrechts", meer && n.scrollLeft < max - 4);
}
function navNaarActief() {
  const n = document.getElementById("nav"), a = n?.querySelector("a.actief");
  if (n && a && n.scrollWidth - n.clientWidth > 2) {
    const r = a.getBoundingClientRect(), nr = n.getBoundingClientRect();
    if (r.left < nr.left + 30 || r.right > nr.right - 30) n.scrollTo({ left: n.scrollLeft + (r.left - nr.left) - (nr.width - r.width) / 2, behavior: "auto" });
  }
  navRanden();
}
try { document.getElementById("nav")?.addEventListener("scroll", navRanden, { passive: true }); window.addEventListener("resize", navRanden); } catch {}
/** v250: telefoon — een tik op de onderbalk terwijl de pagina nog nagleidt na het scrollen. De browser gebruikt die tik dan
 *  alleen om het glijden te stoppen en stuurt geen klik, dus je moest nog een keer tikken. De onderbalk staat vast, dus hier
 *  is een korte tik op een knop (niet verschoven, niet opzij geveegd: dat geeft pointercancel) bedoeld als 'ga hierheen' —
 *  behalve als de onderbalk zelf nog opzij gleed: dan zet de tik hem alleen stil.
 *  Komt de gewone klik daarna alsnog, dan doet die niets extra's. */
(() => {
  const n = document.getElementById("nav"); if (!n) return;
  let neer = null, vangKlik = null, geveegd = false, schoof = -1e9;
  // na zelf opzij vegen (de browser neemt het over: pointercancel) telt elk schuifje van de balk als 'glijdt nog'
  n.addEventListener("scroll", (e) => { if (geveegd) schoof = e.timeStamp; }, { passive: true });
  n.addEventListener("pointerdown", (e) => {
    const a = e.target.closest?.("a[href^='#']");
    // gleed de onderbalk zelf nog (net opzij geveegd)? Dan is de tik om hem stil te zetten, zoals de browser dat ook doet
    neer = e.pointerType === "touch" && e.isPrimary && a && e.timeStamp - schoof > 120 ? { a, x: e.clientX, y: e.clientY, t: e.timeStamp, sl: n.scrollLeft } : null;
    geveegd = false;
  }, { passive: true });
  n.addEventListener("pointercancel", () => { neer = null; geveegd = true; }, { passive: true });
  n.addEventListener("pointerup", (e) => {
    const w = neer; neer = null;
    if (!w || e.pointerType !== "touch" || e.target.closest?.("a[href^='#']") !== w.a) return;
    if (Math.hypot(e.clientX - w.x, e.clientY - w.y) > 12 || Math.abs(n.scrollLeft - w.sl) > 4 || e.timeStamp - w.t > 700) return;
    const doel = w.a.getAttribute("href");
    vangKlik = { a: w.a, tot: performance.now() + 800 };
    if (location.hash !== doel) location.hash = doel;
  }, { passive: true });
  n.addEventListener("click", (e) => {
    const v = vangKlik; vangKlik = null;
    if (v && v.a === e.target.closest?.("a") && performance.now() < v.tot) e.preventDefault();   // al gedaan bij het loslaten
  });
})();
let navGetoond = null;   // v250: voor welke pagina de onderbalk al naar de actieve knop schoof
/** v252: de pagina opnieuw opbouwen zonder het veld te vervangen waarin je typt. Eerst werd main.innerHTML in één keer vervangen
 *  en de cursor daarna in het nieuwe veld 'teruggezet'. Op een telefoon gaat dan het toetsenbord dicht of raakt de woordsuggestie
 *  zijn woord kwijt, en stond hetzelfde veld twee keer op de pagina, dan kwam de cursor in het verkeerde. Nu blijven het veld met
 *  de cursor en zijn voorouders staan; alles eromheen wordt vervangen door de nieuwe opbouw (zelfde uitkomst als innerHTML).
 *  Lukt het niet (veld bestaat niet meer, andere opbouw), dan gewoon innerHTML. Geeft het behouden veld terug (of null). */
const BEHOUD_SLEUTELS = ["id", "name", "data-aiantwoord", "data-aichattekst", "data-voorjoutekst", "data-concept"];
function veldSleutel(el) {
  const delen = BEHOUD_SLEUTELS.filter(a => el.hasAttribute(a)).map(a => `[${a}="${CSS.escape(el.getAttribute(a))}"]`);
  return delen.length ? el.tagName.toLowerCase() + delen.join("") : "";
}
function zetInhoud(root, html) {
  const f = document.activeElement;
  const typt = f && f !== root && root.contains(f) && f.matches?.("textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),select,[contenteditable=true]");
  if (!typt) { root.innerHTML = html; return null; }
  try {
    const tpl = document.createElement("template"); tpl.innerHTML = html;
    const nieuw = tpl.content;
    // tegenhanger in de nieuwe opbouw: zelfde sleutel en hetzelfde volgnummer (staat hetzelfde veld er twee keer, dan het goede)
    const sl = veldSleutel(f);
    let n = null;
    if (sl) { const i = [...root.querySelectorAll(sl)].indexOf(f); n = nieuw.querySelectorAll(sl)[i] || null; }
    if (!n) {   // geen sleutel: zelfde plek in de opbouw
      const pad = []; for (let e = f; e !== root; e = e.parentElement) pad.unshift([...e.parentElement.children].indexOf(e));
      n = pad.reduce((e, i) => e?.children?.[i] || null, nieuw);
      if (n && n.tagName !== f.tagName) n = null;
    }
    if (!n) { root.innerHTML = html; return null; }
    const oud = [], nw = [];
    for (let e = f; e !== root; e = e.parentElement) oud.push(e);
    for (let e = n; e && e !== nieuw; e = e.parentNode) nw.push(e);
    // andere opbouw, of een voorouder met eigen luisteraars (sleepkaartjes): dan gewoon zoals vroeger
    if (oud.length !== nw.length || oud.some((e, i) => e.tagName !== nw[i].tagName || e.classList?.contains("kaartje"))) { root.innerHTML = html; return null; }
    let oo = root, no = nieuw;
    for (let i = oud.length - 1; i >= 0; i--) {
      const o = oud[i], w = nw[i];
      for (const k of [...oo.childNodes]) if (k !== o) oo.removeChild(k);
      const voor = [], na = []; let gezien = false;
      for (const k of [...no.childNodes]) { if (k === w) { gezien = true; continue; } (gezien ? na : voor).push(k); }
      o.before(...voor); o.after(...na);
      if (i > 0) {   // voorouders: attributen gelijk aan de nieuwe opbouw (het veld zelf houdt alles, ook hoogte en waarde)
        for (const a of [...o.attributes]) if (!w.hasAttribute(a.name)) o.removeAttribute(a.name);
        for (const a of [...w.attributes]) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
      }
      oo = o; no = w;
    }
    return f;
  } catch (e) { console.error(e); root.innerHTML = html; return null; }
}
let opslagGetekend = "";   // v228: stand van de melding over je eigen opslag bij de laatste weergave (opslagSleutel)
function render() {
  deelKoppelingen();
  renderChips();
  const v = huidige();
  $$("#nav a").forEach(a => a.classList.toggle("actief", a.dataset.v === v || (v === "afgerond" && a.dataset.v === "taken")));
  document.getElementById("nav")?.classList.toggle("takenopen", v === "taken" || v === "afgerond");
  document.getElementById("kopInst")?.classList.toggle("actief", v === "instellingen");
  // v250: alleen bij een andere pagina de actieve knop in beeld schuiven. Bij elke andere weergave (synchronisatie, een
  // AI-melding…) sprong de onderbalk anders terug terwijl je hem net opzij had geschoven, en tikte je op de verkeerde knop.
  try { if (v !== navGetoond) { navGetoond = v; navNaarActief(); } else navRanden(); } catch {}
  try { const n = aiTelling().totaal, t = document.querySelector("#nav a[data-v='ai'] .navteller"); if (t) t.textContent = n ? String(n) : ""; } catch {}
  try { if (Object.values(d().aiWacht || {}).some(x => x?.soort === "limiet")) aiLimietOnthoud(); } catch {}   // ook als de melding via een ander apparaat binnenkwam
  const scroll = window.scrollY;
  const inv = $("#bsInvoer"), bsTekst = inv?.value, bsFocus = inv && document.activeElement === inv, bsPos = inv?.selectionStart;
  // half getypte antwoorden aan een AI-agent (op Vandaag) niet kwijtraken bij het verversen
  const antw = $$("[data-aiantwoord]", main).map(t => ({ id: t.dataset.aiantwoord, i: $$(`[data-aiantwoord="${CSS.escape(t.dataset.aiantwoord)}"]`, main).indexOf(t), w: t.value, f: document.activeElement === t, p: t.selectionStart })).filter(x => x.w || x.f);
  // Een fout in één onderdeel mag de pagina niet laten 'hangen' (knop wel gekleurd, maar je bleef op de vorige pagina):
  // dan de pagina tóch tonen met een melding wat er misging, zodat het te herstellen is.
  let banner = "", inhoud = "";
  try { opslagGetekend = opslagSleutel(); banner = modusBalk() + sessieBanner(); } catch (e) { console.error(e); banner = ""; }
  try { inhoud = weergaves[v](); }
  catch (e) {
    console.error(e);
    const tekst = `${e?.message || e}`.slice(0, 300), plek = String(e?.stack || "").split("\n").slice(1, 3).map(r => r.trim()).join(" · ").slice(0, 300);
    inhoud = `<div class="paneel waarsch" style="margin:16px 0"><b>⚠️ Deze pagina kon niet goed worden opgebouwd.</b><br>${esc(tekst)}<br><small class="hint">${esc(plek)}</small><br><small class="hint">Ga terug naar een andere pagina of herlaad. Deze melding staat ook bij 🔔, zodat je hem kunt doorgeven.</small></div>`;
    if (!render.gemeld?.[v + tekst]) { render.gemeld = { ...(render.gemeld || {}), [v + tekst]: 1 }; setTimeout(() => { toast.vast = true; waarschuw(`Pagina „${v}” kon niet worden opgebouwd: ${tekst} (${plek})`); }, 0); }
  }
  // v185: onder elke pagina: gemaakt met AI, met de AI-verklaring (AI-verordening art. 50)
  const behouden = zetInhoud(main, banner + inhoud + `<footer class="aiv-voet"><span class="aiv-badge" aria-hidden="true">AI (KI)</span> Gemaakt met AI · <a href="ai-verklaring.html" target="_blank" rel="noopener">AI-verklaring</a> · <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></footer>`);
  main.dataset.scherm = v;   // v248: welk scherm er nu echt staat (naarAiTaak wacht hierop)
  zetTerug(main);
  vulStemKeuzes(main);
  try { tekenRechts(v, main); } catch (e) { console.error(e); }   // v243: rechter kolom (alleen op een groot scherm)
  // half getypte antwoorden terug in het veld met hetzelfde volgnummer (hetzelfde veld kan twee keer op de pagina staan);
  // het veld waarin je typt is (meestal) gewoon blijven staan: dan niets aan doen
  for (const a of antw) { const t = $$(`[data-aiantwoord="${CSS.escape(a.id)}"]`, main)[a.i]; if (!t || t === behouden) continue; t.value = a.w; if (a.f) { t.focus(); try { t.setSelectionRange(a.p, a.p); } catch {} } }
  conceptVul(main);   // v184: bewaarde concept-antwoorden terug, ✓ Gelezen uit zolang er tekst staat
  if (v === "boodschappen" && inv) { const n = $("#bsInvoer"); if (n && n !== behouden) { n.value = bsTekst; if (bsFocus) { n.focus(); try { n.setSelectionRange(bsPos, bsPos); } catch {} } } }
  markeerFocus(main);
  if (v === "matrix") activeerSlepen();
  if (v === "vandaag") zetDagScroll();
  if ((v === "agenda" || v === "vandaag") && (verbindingen().length || (d().agendaLinks || []).length) && !doeOphalen.bezig && Date.now() - new Date(d().agendaSync || 0) > 15 * 60e3) {
    doeOphalen.bezig = true; doeOphalen(true).finally(() => { doeOphalen.bezig = false; });
  }
  if (takenVerbindingen().length && !doeTakenSync.bezig && Object.values(d().takenlijsten || {}).some(x => x.lijst)
      && Date.now() - new Date(d().takenSync || 0) > 2 * 60e3) setTimeout(() => doeTakenSync(true), 50);
  window.scrollTo(0, scroll);
  renderAccount(); renderBel();
  lokaalNaStart();   // v186: lokale gegevens (van vóór het inloggen) aanbieden om over te zetten
  zetThema();
  if (dlg3.open && instOpen) tekenInst();
}
tekenRechts.opnieuw = () => tekenRechts(huidige(), main);   // v243: breder/smaller dan de grens
window.addEventListener("hashchange", () => { standen.delete(main); if (huidige() === "vandaag") { vdVerschuif = 0; vdScroll = null; } render(); window.scrollTo(0, 0); });
opslag.luister(({ stil } = {}) => { if (!stil) planSchrijven(); feedsLater(); aiLater(); famAgendaLater(); render(); });
// Een gelinkt account (jij in een andere rol) plande iets uit één van mijn lijsten: dat zet ik in mijn eigen agenda,
// en ik werk het bij of haal het weg als dat account het verschuift of verwijdert.
let famTimer = null;
function famAgendaLater() {
  clearTimeout(famTimer);
  famTimer = setTimeout(() => {
    if (!ingelogd() || !verbindingen().length) return;
    const { blokken, klaar } = familieVoorMij(); if (!klaar) return;
    const ids = new Set(), ext = d().extern || {};
    for (const b of blokken) { const x = ext[b.id]; if (doelAgendaVan(b) && (!x || x.start !== b.start || x.eind !== b.eind || x.th !== vingerafdruk(b.titel))) ids.add(b.id); }
    for (const [id, x] of Object.entries(ext)) if (x.fam && new Date(x.eind) > new Date() && !blokken.some(b => b.id === id)) ids.add(id);
    if (ids.size) doeNaarAgenda(ids, { stil: true }).catch(() => {});
  }, 4000);
}
// Enter in het e-mailveld: inloglink sturen (niet het venster sluiten)
// Afgerond: een rij (of projectkop) met Enter openen, net als met een klik
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".afrij[data-id], .afdag .groepkop[data-id]")) { e.preventDefault(); e.target.click(); } });
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "inlogMail") { e.preventDefault(); e.target.closest("div").parentElement.querySelector("[data-actie=mailLink]")?.click(); } }, true);
opCloud(() => {
  // v229: Microsoft-inlog (zelfde e-mailadres) gekoppeld na de inlog met Google, of dat lukte niet
  if (cloud.inlogBericht) { const t = cloud.inlogBericht; cloud.inlogBericht = ""; setTimeout(() => toast(t), 300); }
  if (cloud.koppelResultaat) { const r = cloud.koppelResultaat; cloud.koppelResultaat = null;
    setTimeout(() => toast(r.geweigerd ? `${r.email} heeft het linken geweigerd` : `${r.email} is nu gelinkt`), 300); }
  // niet hertekenen terwijl je een koppelcode intypt
  if (document.activeElement?.closest?.("[data-koppelform]")) { renderAccount(); return; }
  render();
  if (dlg.open && dlg.querySelector("[data-familie]")) $("#accountKnop").click();   // accountvenster bijwerken
});
// schijfstatus: niet hertekenen terwijl iemand in een veld typt
opSchijf(() => { if (document.activeElement?.matches?.("input,select,textarea")) renderAccount(); else render(); });
// v193 schil: alleen kopiëren als alles geladen is (ingelogd: cloud volledig, geen laadfouten); scherm bijwerken bij Instellingen
schilHaak.klaar = () => !ingelogd() || (allesEchtGeladen() && !laadFouten().length);
opSchil(() => { if (location.hash.startsWith("#instellingen") && !document.activeElement?.matches?.("input,select,textarea")) render(); });
// v215: zelf hersteld (dubbele map of dubbele bestanden in je map Tijdkompas): één korte melding
opSchil(() => { if (schil.melding) { const t = schil.melding; schil.melding = ""; toast(t); } });
// v228: de vaste melding over je eigen opslag volgt de stand (eerste kopie gelukt, toestemming of verbinding weg) op elke pagina
opSchil(() => { if (opslagSleutel() !== opslagGetekend && !document.activeElement?.matches?.("input,select,textarea")) render(); });
opSchilLijst(() => { if (location.hash.startsWith("#instellingen") && !document.activeElement?.matches?.("input,select,textarea")) render(); });

function demoBanner() {
  return d().demo && modus !== "demo" ? `<div class="banner"><span>🧭 Je kijkt naar <b>voorbeelddata</b>. Speel ermee — en begin schoon zodra je zover bent.</span>
    <button class="knop klein" data-actie="leeg">Begin met lege planner</button></div>` : "";
}
function snelInvoer(ph = "Nieuwe taak… bv. Offerte sturen ~45m !u ^vr #presentatie") {
  return `<form class="snel" data-actie="snel"><input type="text" name="t" placeholder="${esc(ph)}" autocomplete="off" aria-label="Snel een taak toevoegen">
    <button class="knop prim">Toevoegen</button></form>`;
}

// ===== Vandaag =====
// Afspraken: die van dit account vallen op (in hun eigen Google-/Outlook-kleur); die van je gelinkte account(s)
// staan er ook, gedimd in één rustige kleur — zo heb je het complete overzicht.
function afspraakStijl(ev) {
  if (ev.vanFamilie) return { k: { naam: ev.vanFamilie }, kleur: "var(--zacht)", ander: true };
  const k = d().agendas[ev.bron];
  return { k, kleur: ev.kleur || (k?.lijst ? ovKleur(k.lijst) : (k?.kleur || "var(--zacht)")), ander: false };
}
// Agenda en planning van je andere inlogs: licht en onopvallend, per inlog aan/uit (en hun blokken volgen ook de lijsten die aan staan)
const famUit = () => voorkeur.lees("famUit", []);
const famAgenda = () => {
  if (!ingelogd()) return { bezet: [], planning: [] };
  const f = familieAgenda(), uit = new Set(famUit()), act = new Set(actieveOverzichten());
  return { bezet: f.bezet.filter(e => !uit.has(e.vanUid)), planning: f.planning.filter(b => !uit.has(b.vanUid) && (!b.overzicht || act.has(b.overzicht))) };
};
// Afspraken uit een agenda die bij een lijst hoort: weg als die lijst uit staat
const afspraakZichtbaar = (ev) => { const l = d().agendas?.[ev.bron]?.lijst; return !l || !overzicht(l) || actieveOverzichten().includes(l); };
function vandaag() {
  const nu = new Date(), vd = vandaagStr();
  const open = d().taken.filter(t => t.status !== "klaar" && zichtbaar(t));
  // Alleen wat vandaag speelt: wat vandaag gepland staat, Doen dat nog niet is ingepland, en de rest alleen als er vandaag
  // nog een echt vrij gat voor is. Wat op een andere dag gepland staat, hoort hier niet.
  const eindVandaag = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + 1);
  const rel = maakRelevant(new Date(nu.getFullYear(), nu.getMonth(), nu.getDate()), eindVandaag);
  const openItems = [...open, ...d().projecten.filter(p => p.status !== "klaar" && zichtbaar(p) && zelfInTePlannen(p))];
  const eersteVandaag = (t) => d().planning.filter(b => b.item === t.id && b.soort !== "reis" && dagStr(new Date(b.start)) === vd).map(b => b.start).sort()[0] || "";
  const vandaagGepland = openItems.filter(t => rel(t) === "gepland").sort((a, b) => eersteVandaag(a).localeCompare(eersteVandaag(b)));
  const doenOpen = openItems.filter(t => rel(t) === "doen").sort((a, b) => prioriteit(b) - prioriteit(a));
  const metGat = openItems.filter(t => rel(t) === "gat").sort((a, b) => prioriteit(b) - prioriteit(a));
  const opMij = open.filter(t => doorWie(t, "wachtmij")).filter(t => rel(t));
  const rij = (i) => { const h = i.type === "taak" ? itemRij(i) : projectRijPlan(i); return vanGekoppeld(i) ? h.replace('class="item', 'class="item vangelinkt') : h; };
  const blokken = [
    ...d().planning.filter(b => dagStr(new Date(b.start)) === vd).filter(b => blokZichtbaar(b, actieveOverzichten())),
    ...d().bezet.filter(b => dagStr(new Date(b.start)) === vd && afspraakZichtbaar(b) && telt(b)).map(b => ({ ...b, bezet: true })),
    ...(() => { const f = famAgenda(); return [...f.bezet.filter(b => !b.eigen && b.soortF !== "negeer"), ...f.planning.filter(b => b.soort !== "reis")]
      .filter(b => dagStr(new Date(b.start)) === vd).map(b => ({ ...b, bezet: true, fam: true })); })(),
  ].sort((a, b) => a.start.localeCompare(b.start));
  const geplandMin = blokken.filter(b => !b.bezet && !b.fam).reduce((s, b) => s + (new Date(b.eind) - new Date(b.start)) / 60000, 0);
  const projectRelevant = (p) => rel(p) || d().taken.some(t => t.project === p.id && t.status !== "klaar" && rel(t));
  const binnenWeek = [...open, ...d().projecten.filter(p => p.status !== "klaar" && zichtbaar(p) && !isLang(p))]
    .filter(i => { const x = harde(i.type === "taak" ? i : { ...i, project: null }) || i.streef; return x && dagenTot(x) <= 7; })
    .filter(i => i.type === "taak" ? rel(i) : projectRelevant(i))
    .sort((a, b) => (doelDatum(a) || "").localeCompare(doelDatum(b) || ""));
  const kal = kalibratie();
  const uur = nu.getHours(), groet = uur < 6 ? "Goedenacht" : uur < 12 ? "Goedemorgen" : uur < 18 ? "Goedemiddag" : "Goedenavond";

  return `${demoBanner()}
  <div class="titelbalk"><h1>${groet}</h1><span class="sub">${DAG[nu.getDay()]} ${nu.getDate()} ${MAAND[nu.getMonth()]}</span></div>
  ${boodschappenVandaag()}
  ${d().overzichten.length ? "" : `<div class="paneel welkom"><b>Welkom bij Tijdkompas!</b> Begin met je eerste lijst, bijvoorbeeld <i>Werk</i>, <i>Thuis</i> of je hobby.
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="knop prim" data-actie="eersteLijst">＋ Lijst maken</button>
    ${ids().google || ids().microsoft ? `<a class="knop" href="#instellingen" data-tab="koppelingen">✅ Takenlijst van Google of Microsoft gebruiken</a>` : ""}</div></div>`}
  ${weekplanBlok()}
  ${herplanBlok()}
  ${botsingBlok()}
  ${botsingenVandaag()}
  ${aiVandaagRegel()}
  ${buitenBlok()}
  ${snelInvoer()}
  <div class="raster2">
    <section>
      <h3 class="metknop" data-aantal="${vandaagGepland.length}" data-eenheid="taak|taken">Vandaag gepland <button type="button" class="knop klein prim" data-actie="planDag" data-w="${vd}" title="Vandaag vullen met je belangrijkste werk dat nog past">⚡ Vandaag inplannen</button></h3>
      <div class="lijst">${vandaagGepland.map(rij).join("") || `<div class="leeg">Voor vandaag staat er niets (meer) gepland.</div>`}</div>
      ${doenOpen.length ? `<h3 style="color:var(--q-doen)" data-sprong="⚡ Doen, nog niet ingepland">⚡ Doen — nog niet ingepland</h3><div class="lijst">${doenOpen.map(rij).join("")}</div>` : ""}
      ${metGat.length ? `<h3 data-aantal="${metGat.length}" data-eenheid="taak|taken" data-sprong="Als je tijd over hebt">Als je vandaag tijd over hebt</h3>
        <p class="hint" style="margin:-4px 0 8px">Er is vandaag nog een echt vrij gat voor: minstens een uur, of lang genoeg voor de geschatte tijd.</p>
        <div class="lijst">${metGat.slice(0, 8).map(rij).join("")}${metGat.length > 8 ? `<div class="hint">+ ${metGat.length - 8} meer bij Taken</div>` : ""}</div>` : ""}
      ${vandaagAgenda()}
    </section>
    <aside>
      <div class="stats">
        <div class="stat"><b>${open.length}</b><span>open taken</span></div>
        <div class="stat"><b>${fmtDuur(geplandMin) || "0"}</b><span>vandaag ingepland</span></div>
        <div class="stat"><b>${open.filter(t => kwadrant(t) === "doen").length}</b><span>urgent &amp; belangrijk</span></div>
        <div class="stat" title="Werkelijke tijd gedeeld door geschatte tijd (afgeronde taken)"><b>${kal.n >= 3 ? "×" + kal.factor.toFixed(2) : "–"}</b><span>schatfactor${kal.n < 3 ? " (na 3 taken)" : ""}</span></div>
      </div>
      ${opMij.length ? `<h3 data-sprong="⏳ Anderen wachten">⏳ Anderen wachten op jou</h3><div class="lijst">${opMij.map(t => itemRij(t)).join("")}</div>` : ""}
      ${koersVandaag()}
      ${binnenWeek.length ? `<h3 data-sprong="Deadlines (7 dagen)" data-aantal="${binnenWeek.length}" data-eenheid="deadline|deadlines">Deadlines komende 7 dagen</h3>
      <div class="lijst">${binnenWeek.map(i => i.type === "taak" ? itemRij(i) : projectRij(i)).join("")}</div>` : ""}
    </aside>
  </div>`;
}

/**
 * v175/v176: op welk stuk van de dag 'Vandaag in je agenda' focust (de hele dag is te zien door te scrollen).
 * Werkinlog (beschikbaarWeergave: werk): je werkdag, van vertrek naar je werk tot thuiskomst (werktijden + reistijd), en wat
 * van je andere inlog daar overheen valt (bijv. 's ochtends eerst naar de tandarts, dan door naar kantoor) helemaal.
 * Zonder werktijden en zonder eigen afspraken: een vrije dag (alleen de datum). Privé-inlog: je vrije tijd; heb je vóór of na
 * je werk minder dan een uur, dan telt dat stukje niet en zie je alleen het grote deel (meestal vanaf je thuiskomst: einde werk
 * + reistijd); heb je ervoor én erna minstens een uur, dan de hele dag (je werk als neutraal blok). Een vrije dag: de hele
 * wakkere dag (je beschikbaarheid, anders 7:00–22:30). Eigen afspraken en blokken (vandaag: die nog moeten komen) vallen er
 * altijd in. Op hele en halve uren, minstens 3 uur.
 */
function vandaagVenster(dag, W, act) {
  const I = dagIndeling(dag), X = dagItems(dag, act, { reisFam: true });
  const uur = (t) => (new Date(t) - dag) / 36e5, fmt = (u) => `${Math.floor(u)}:${String(Math.round(u % 1 * 60)).padStart(2, "0")}`;
  const wakker = I.beschikbaar.length ? [Math.min(...I.beschikbaar.map(x => uur(x[0]))), Math.max(...I.beschikbaar.map(x => uur(x[1])))] : [7, 22.5];
  // je werkdag: de vaste tijden van je werklijst(en) (werkinlog) of van alle lijsten met vaste tijden (privé), plus de reistijd ervoor en erna
  const werkL = W.werk && W.lijsten.length ? W.lijsten : [...new Set(I.vast.map(v => v.lijst))];
  const vak = I.vast.filter(v => werkL.includes(v.lijst));
  let werk = null, opWerk = null;   // opWerk: van aankomst tot vertrek (zonder reistijd)
  if (vak.length) {
    opWerk = [Math.min(...vak.map(v => uur(v.a))), Math.max(...vak.map(v => uur(v.b)))];
    let a = Math.min(...vak.map(v => uur(v.a))), b = Math.max(...vak.map(v => uur(v.b)));
    for (const r of I.reis) if (werkL.includes(r.lijst) && uur(r.b) >= a - 4 && uur(r.a) <= b + 4) { a = Math.min(a, uur(r.a)); b = Math.max(b, uur(r.b)); }
    werk = [a, b];
    // een eigen afspraak die (met reistijd) aan je werkdag vastzit, hoort erbij: 's ochtends eerst naar de tandarts en dan
    // door naar kantoor maakt van het kwartier ervoor geen vrije ochtend
    for (const ev of [...X.eigenAfspr].sort((p, q) => new Date(p.start) - new Date(q.start))) {
      const [x, y] = metReis(ev, I).map(uur);
      if (x <= werk[1] && y >= werk[0]) werk = [Math.min(werk[0], x), Math.max(werk[1], y)];
    }
  }
  const nu = new Date(), isVandaag = dagStr(dag) === dagStr(nu);
  const eigen = [...X.eigenAfspr, ...X.eigenPlan].filter(x => !isVandaag || new Date(x.eind) > nu);
  let [a, b] = wakker, uitleg, leeg = false;
  if (W.werk) {
    if (opWerk) { [a, b] = opWerk; uitleg = `Je werkdag: ${fmt(a)}–${fmt(b)} (aankomst tot vertrek)`; }
    else { uitleg = I.weg ? `Vrije dag${I.weg.reden ? " (" + I.weg.reden + ")" : ""}` : "Vrije dag: geen werktijden"; leeg = !X.eigenAfspr.length && !X.eigenPlan.length; }
  } else if (I.weg) uitleg = `Je bent weg${I.weg.reden ? " (" + I.weg.reden + ")" : ""}: je hele dag`;
  else if (werk) {
    const voor = werk[0] - wakker[0] >= 1, na = wakker[1] - werk[1] >= 1;
    if (voor && na) uitleg = "Je hele dag; je werk staat erin";
    else if (na) { a = werk[1]; uitleg = `Je vrije tijd vanaf ${fmt(werk[1])}: thuis na je werk`; }
    else if (voor) { b = werk[0]; uitleg = `Je vrije tijd tot ${fmt(werk[0])}: dan vertrek je naar je werk`; }
    else uitleg = "Je werk vult vandaag de dag";
  } else uitleg = "Vrije dag: je hele dag";
  const [a0, b0] = [a, b];
  // een afspraak van je andere inlog die over je werkdag/vrije tijd heen valt, helemaal (de reistijd zie je door te scrollen)
  for (const ev of X.anderAfspr) if (uur(ev.start) < b && uur(ev.eind) > a) { a = Math.min(a, uur(ev.start)); b = Math.max(b, uur(ev.eind)); }
  // eigen afspraken en blokken niet laten wegvallen
  for (const x of eigen) { a = Math.min(a, uur(x.start)); b = Math.max(b, uur(x.eind)); }
  if (a < a0 - .01 || b > b0 + .01) uitleg += " · ruimer door je afspraken";
  a = Math.max(0, Math.floor(a * 2) / 2); b = Math.min(24, Math.ceil(b * 2) / 2);
  if (b - a < 3) { b = Math.min(24, a + 3); a = Math.max(0, b - 3); }
  return { vanU: a, totU: b, uitleg, leeg };
}
/** v175: 'Vandaag in je agenda' als tijdlijn, gefocust op je werkdag (werkinlog: aankomst tot vertrek) of je vrije tijd (privé:
 *  vanaf thuiskomst), met de nu-lijn en een gele rand om wat nu loopt; wat van je andere inlog is, staat er neutraal in.
 *  v177: een blok met bovenin ◀ Vandaag ▶ (en ⏪/⏩ naar de vorige/volgende dag met iets, als deze of de buurdag leeg is),
 *  daaronder de datum en het venster; de hele dag (0–24 uur) scrollt binnen de kolom, die met marge op het scherm past: de
 *  uurhoogte volgt uit de schermhoogte en het focusvenster. */
function vdMaat(uren) {
  const hoog = globalThis.innerHeight || 800, smal = (globalThis.innerWidth || 1200) <= 860;
  const kolom = Math.max(180, Math.round((hoog - (smal ? 125 : 30)) * 0.85 - 105));   // min kop-/onderbalk, marge en de twee koppen
  const uurH = Math.max(16, Math.min(90, Math.floor(kolom / Math.max(uren, 1))));
  return { uurH, kolom: Math.min(kolom, Math.round(uurH * uren)) };
}
/** De eerstvolgende (richting 1) of vorige (-1) dag waarop er voor je inlog wel iets is, binnen een maand */
function vdZoek(vanaf, richting, W, act) {
  for (let i = 1; i <= 31; i++) {
    const x = new Date(vanaf.getFullYear(), vanaf.getMonth(), vanaf.getDate() + richting * i);
    if (!vandaagVenster(x, W, act).leeg) return { dag: x, stap: richting * i };
  }
  return null;
}
function vandaagAgenda() {
  const nu = new Date(), dag = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + vdVerschuif);
  const act = actieveOverzichten(), W = beschikbaarWeergave(act), V = vandaagVenster(dag, W, act);
  const X = dagItems(dag, act);
  const buur = (r) => vandaagVenster(new Date(dag.getFullYear(), dag.getMonth(), dag.getDate() + r), W, act).leeg;
  const spoel = (r) => { if (!V.leeg && !buur(r)) return "";
    const z = vdZoek(dag, r, W, act); if (!z) return "";
    // v191: zelfde vorm als ◀ ▶, met twee pijlen en alleen kort dag + datum ("MA 14-12")
    const p2 = (n) => String(n).padStart(2, "0"), naam = `${DAG[z.dag.getDay()].toUpperCase()} ${p2(z.dag.getDate())}-${p2(z.dag.getMonth() + 1)}`, lang = `${DAGLANG[z.dag.getDay()]} ${z.dag.getDate()} ${MAAND[z.dag.getMonth()]}`;
    const pijl = `<span class="vdpijl2" aria-hidden="true">${r > 0 ? "▶▶" : "◀◀"}</span>`;
    return `<button type="button" class="knop vdspoel" data-actie="vdDag" data-w="${z.stap}" aria-label="${r > 0 ? "Door" : "Terug"} naar ${esc(lang)}" title="${r > 0 ? "Door" : "Terug"} naar ${esc(lang)}: de ${r > 0 ? "eerstvolgende" : "vorige"} dag met iets in je agenda">${r > 0 ? `${esc(naam)} ${pijl}` : `${pijl} ${esc(naam)}`}</button>`; };
  const wanneer = { "-1": "gisteren", 1: "morgen" }[vdVerschuif];
  const datum = `${DAGLANG[dag.getDay()].replace(/^./, c => c.toUpperCase())} ${dag.getDate()} ${MAAND[dag.getMonth()]}${dag.getFullYear() !== nu.getFullYear() ? " " + dag.getFullYear() : ""}`;
  const M = vdMaat(V.totU - V.vanU);
  return `<h3 class="metknop" data-aantal="${X.afspr.length}" data-eenheid="afspraak|afspraken">${vdVerschuif ? "In je agenda" : "Vandaag in je agenda"} <a class="knop klein" href="#agenda" title="De hele week in de agenda">📅 Agenda</a></h3>
    <div class="vdblok">
      <div class="vdnav"><span class="vdnavl">${spoel(-1)}<button type="button" class="knop" data-actie="vdDag" data-w="-1" aria-label="Een dag eerder" title="Een dag eerder">◀</button></span>
        <button type="button" class="knop vdnu${vdVerschuif ? "" : " prim"}" data-actie="vdDag" data-w="0" title="Terug naar vandaag">Vandaag</button>
        <span class="vdnavr"><button type="button" class="knop" data-actie="vdDag" data-w="1" aria-label="Een dag later" title="Een dag later">▶</button>${spoel(1)}</span></div>
      <div class="vdkop2"><span class="vddatum" data-vddag="${dagStr(dag)}"><b>${esc(datum)}</b>${wanneer ? ` (${wanneer})` : ""}</span>
        ${V.leeg ? "" : `<span class="dagtijduitleg">${esc(V.uitleg)}</span>`}</div>
      ${V.leeg ? `<div class="vdvrij">🌴 ${esc(V.uitleg)}</div>` : `<div class="dagscroll" data-fvan="${V.vanU}" data-ftot="${V.totU}" data-uurh="${M.uurH}" data-vandaag="${dagStr(nu)}" style="height:${M.kolom}px">
        <div class="dagtijd${M.uurH < 40 ? " compact" : ""}" style="--uurH:${M.uurH}px">${urenKolom(0, 24, M.uurH)}${dagKolom(dag, { W, act, vanU: 0, totU: 24, uurH: M.uurH, focus: { ander: W.werk ? "Privé" : "Werk" } })}</div></div>`}
    </div>
    ${!V.leeg && !X.eigenAfspr.length && !X.eigenPlan.length ? `<div class="hint" style="margin-top:6px">Nog niets ingepland. <a href="#agenda">Open de agenda</a> en laat Tijdkompas je dag vullen.</div>` : ""}`;
}
/** Na het tekenen: de tijdlijn op het focusvenster zetten, of laten waar je zelf naartoe scrolde (tot je van dag wisselt of op Vandaag tikt) */
function zetDagScroll() {
  const s = document.querySelector(".dagscroll"); if (!s) return;
  s.scrollTop = (vdScroll ?? +s.dataset.fvan) * +s.dataset.uurh;
  s.dataset.gezet = s.scrollTop;   // dit scrollen deed de app zelf: niet onthouden als "zelf gescrold"
}
document.addEventListener("scroll", (e) => { const s = e.target;   // onthouden in uren (de uurhoogte kan veranderen)
  if (s?.classList?.contains?.("dagscroll") && Math.abs(s.scrollTop - +(s.dataset.gezet ?? -99)) > 2) vdScroll = s.scrollTop / +s.dataset.uurh; }, true);
// ander scherm (draaien, venster groter/kleiner): de dag opnieuw passend maken; niet bij het in- en uitschuiven van de adresbalk
let vdScherm = [globalThis.innerWidth, globalThis.innerHeight], vdSchermT = null;
globalThis.addEventListener?.("resize", () => { clearTimeout(vdSchermT); vdSchermT = setTimeout(() => {
  const [w, h] = [globalThis.innerWidth, globalThis.innerHeight];
  if (Math.abs(w - vdScherm[0]) < 2 && Math.abs(h - vdScherm[1]) < 120) return;
  vdScherm = [w, h];
  if (huidige() === "vandaag" && document.querySelector(".dagscroll") && !document.querySelector("dialog[open]") && !document.activeElement?.matches?.("input,textarea,select")) render();
}, 300); });
/** De nu-lijn loopt mee en de gele rand gaat naar wat nu loopt, zonder de hele pagina opnieuw te tekenen */
function nuBijwerken() {
  const nu = new Date();
  for (const k of document.querySelectorAll(".wdag[data-van]")) {
    const lijn = k.querySelector(".nulijn"); if (!lijn) continue;
    if (k.dataset.dag !== dagStr(nu)) { lijn.hidden = true; continue; }
    const dag = new Date(k.dataset.dag + "T00:00"), v = +k.dataset.van, t = +k.dataset.tot, u = (nu - dag) / 36e5;
    lijn.style.top = (u - v) * +k.dataset.uurh + "px"; lijn.hidden = !(u >= v && u < t); lijn.dataset.tijd = fmtTijd(nu);
  }
  for (const el of document.querySelectorAll("[data-nua]")) el.classList.toggle("nu", +el.dataset.nua <= +nu && +nu < +el.dataset.nub);
  // na middernacht: Vandaag opnieuw (niet terwijl je iets invult)
  const s = document.querySelector(".dagscroll[data-vandaag]");
  if (s && s.dataset.vandaag !== dagStr(nu) && !document.querySelector("dialog[open]") && !document.activeElement?.matches?.("input,textarea,select")) render();
}
setInterval(nuBijwerken, 30e3);

// ===== AI-taken =====
/** Op Vandaag: waar je agenten nu aan werken en wat klaarstaat om opgepakt te worden. Wat nog op een andere taak wacht,
 *  komt pas als die af is; vragen en "ter beoordeling" staan al bovenaan (aiBeoordelenBlok). */
/** Wat er bij je AI-agenten op jou wacht (vragen, nieuwe berichten, ter beoordeling, vastgelopen/wachtend) */
function aiTelling(gekoppeld = null) {   // v168: null = alles; false = alleen je actieve inlog; true = alleen je gekoppelde account
  const mee = (g) => gekoppeld === null || g === gekoppeld;
  const alle = [...d().projecten, ...d().taken].filter(isAi).filter(x => mee(!!vanGekoppeld(x)));
  const vragen = alle.filter(x => (x.status !== "klaar" || x.ai?.aan) && aiVraagOpen(x)).length;
  const berichten = alle.filter(aiBerichtLos).length;
  const klaar = alle.filter(x => x.status !== "klaar" && aiStatus(x) === "beoordelen" && !aiGedempt(x)).length;   // v188: gedempt telt niet mee
  const wacht = Object.entries(d().aiWacht || {}).filter(([aid, x]) => mee(aiWachtGekoppeld(aid, aiWachtItem(x?.taak)))).length
    + aiStiltes().filter(s => mee(aiWachtGekoppeld(s.aid, aiWachtItem(s.id)))).length;
  const voorJou = voorJouItems().filter(i => mee(!!vanGekoppeld(i.x))).length;   // v239: taakjes voor jou om werk van een agent af te ronden
  return { vragen, berichten, klaar, wacht, voorJou, totaal: vragen + berichten + klaar + wacht + voorJou };
}
/** Op Vandaag nog maar één regel: wat er op jou wacht, met een knop naar het AI-scherm */
function aiVandaagRegel() {
  const delen = (n) => [n.klaar && `👀 ${n.klaar} ter beoordeling`, n.vragen && `❓ ${n.vragen} ${n.vragen === 1 ? "vraag" : "vragen"}`,
                 n.wacht && `⏸ ${n.wacht} ${n.wacht === 1 ? "agent wacht of reageert niet" : "agenten wachten of reageren niet"}`, n.berichten && `💬 ${n.berichten} ${n.berichten === 1 ? "nieuw bericht" : "nieuwe berichten"}`, n.voorJou && `🖐 ${n.voorJou} voor jou te doen`].filter(Boolean).join(" · ");
  // v168: eerst wat bij je actieve inlog hoort, daarna (licht) wat van je gekoppelde account komt
  const eigen = aiTelling(false), ander = aiTelling(true); if (!eigen.totaal && !ander.totaal) return "";
  return `<a class="paneel aiaandacht" href="#ai"><b>🤖 Je AI-agenten:</b> ${eigen.totaal ? `<span class="aieigen">${delen(eigen)}</span>` : ""}${ander.totaal ? `<span class="elders aigekoppeld" title="Van je gekoppelde account">🔗 Gekoppeld: ${delen(ander)}</span>` : ""} <span class="knop klein prim" style="margin-left:auto">Naar AI →</span></a>`;
}
/** Het AI-scherm: alles van je agenten bij elkaar, plus een overzicht per agent */
function aiPagina() {
  const agenten = alleAgenten(), alle = [...d().projecten, ...d().taken].filter(isAi), dag = vandaagStr();
  const NAAM = { gemini: "Gemini", openai: "OpenAI", grok: "Grok", openrouter: "OpenRouter" };
  const auto = (t) => { const a = aiAutoInfo(t); return a ? `⚡ ${NAAM[a.ai] || a.ai} automatisch${a.sleutel ? "" : " (geen sleutel!)"}` : t.sein ? "🔔 met seintje" : "handmatig"; };
  const rijen = agenten.map(t => {
    const van = alle.filter(x => aiAgent(x) === t.aid), open = van.filter(x => x.status !== "klaar");
    const logs = van.flatMap(x => (x.ai?.log || []).filter(l => l.door && l.door !== "jij")), laatst = logs.map(l => l.t).sort().at(-1);
    const vandaag = logs.filter(l => String(l.t || "").slice(0, 10) === dag).length;
    const w = d().aiWacht?.[t.aid], st = aiStand.get(t.id) || {};
    const stil = aiStiltes().find(x => x.aid === t.aid), ah = aiAanhaakTekst(t, stil);
    const staat = w ? `⏸ ${esc(w.soort === "limiet" ? "limiet bereikt" : w.soort === "toestemming" ? "wacht op toestemming" : "wacht")}` : ah.staat ? ah.staat : stil ? "⚠️ reageert niet" : st.fout ? "⚠️ link werkt niet" : "✓ actief";
    return `<tr><td class="ainaam">${aiLogo(t.naam, 18)} <b>${esc(t.naam)}</b>${t.vanUid ? ` <small class="hint">🔗 ${esc((t.email || "").split("@")[0])}</small>` : ""}</td><td>${(t.toegang || []).map(esc).join(", ") || "–"}</td><td>${auto(t)}${ah.werkt}</td>
      <td>${open.length}${open.length ? ` <small class="hint">(${open.filter(x => aiStatus(x) === "bezig").length} bezig, ${open.filter(x => aiStatus(x) === "beoordelen").length} ter beoordeling)</small>` : ""}</td>
      <td>${laatst ? esc(new Date(laatst).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) : "–"}</td>
      <td>${vandaag}${aiAutoInfo(t) ? " / 30" : ""}</td><td>${staat}</td></tr>`;
  }).join("");
  return `<div class="titelbalk"><h1>🤖 AI</h1><span class="sub">je AI-agenten en wat ze voor je doen</span></div>
  ${aiProjChips()}
  ${aiVoorJouBlok()}
  ${aiBeoordelenBlok(true)}
  <h3 data-aantal="${agenten.length}" data-eenheid="agent|agents">Je agenten</h3>
  ${agenten.length ? `<div class="aitabelwrap"><table class="aitabel"><thead><tr><th>Agent</th><th>Toegang</th><th>Werkt</th><th>Open taken</th><th>Laatst actief</th><th>Meldingen vandaag</th><th>Status</th></tr></thead><tbody>${rijen}</tbody></table></div>
    <p class="hint">Agenten beheren: <a href="#instellingen" data-tab="koppelingen">Instellingen → Agenda's &amp; accounts → AI-agenten</a>.</p>
    ${aiGebruikBlok(agenten)}
    ${aiPlanBlok(agenten)}`
    : `<p class="hint">Nog geen agenten. Maak er een in <a href="#instellingen" data-tab="koppelingen">Instellingen → Agenda's &amp; accounts → AI-agenten</a>.</p>`}
  ${aiWerkBlok() || `<p class="hint">Je agenten hebben nu niets onder handen.</p>`}`;
}
/** Laatst bekende limiet per agent (uit de 'wacht: limiet'-meldingen), alleen op dít apparaat bewaard (localStorage).
 *  Bewust niet in de gesynchroniseerde gegevens: dan zouden oudere apparaten het veld weer wegschrijven. */
const AILIMIET = "tk-ailimiet";
function aiLimietOnthoud() {
  let m = {}; try { m = JSON.parse(localStorage.getItem(AILIMIET) || "{}") || {}; } catch {}
  let nieuw = false;
  for (const [aid, x] of Object.entries(d().aiWacht || {})) {
    if (x?.soort !== "limiet" || !x.t || m[aid]?.t === x.t) continue;
    m[aid] = { t: String(x.t).slice(0, 40), tot: String(x.tot || "").slice(0, 40), tekst: String(x.tekst || "").slice(0, 300), waar: String(x.waar || "").slice(0, 100) }; nieuw = true;
  }
  if (nieuw) try { localStorage.setItem(AILIMIET, JSON.stringify(m)); } catch {}
  return m;
}
/** Waar je het echte gebruik/tegoed van een dienst ziet (opvragen via hun API kost geen tokens, maar kan niet vanuit de browser met jouw sleutel) */
const AI_TEGOED = {
  claude: ["in Claude Code: <code>/usage</code> · claude.ai → Instellingen → Gebruik", "https://claude.ai/settings/usage"],
  gemini: ["Google AI Studio → Usage", "https://aistudio.google.com/usage"],
  openai: ["OpenAI → Usage", "https://platform.openai.com/usage"],
  grok: ["xAI Console → Usage", "https://console.x.ai"],
  openrouter: ["OpenRouter → Credits", "https://openrouter.ai/settings/credits"],
};
/** Bekende beperkingen per dienst (klein grijs regeltje onder de stand) */
const AI_BEPERKING = {
  claude: "Alleen bijgewerkt terwijl Claude Code draait (via de statusregel); niet voor claude.ai in de browser.",
  gemini: "Google geeft geen resterend quotum door: alleen het aantal antwoorden en de laatste limiet die Gemini meldde.",
  openai: "Limieten en tokens van de laatste automatische aanroep; je tegoed in euro's geeft OpenAI niet door.",
  grok: "Limieten en tokens van de laatste automatische aanroep; je tegoed in euro's geeft xAI niet door.",
  openrouter: "Tegoed opgehaald hooguit eens per uur, alleen als de agent toch al automatisch antwoordt.",
};
/** Gebruik en limieten per agent: wat de agent of het doorgeefluik meldde (Claude-abonnement, OpenAI/Grok-limieten,
 *  OpenRouter-tegoed), wat Tijdkompas zelf telt, en waar je de echte stand ziet */
function aiGebruikBlok(agenten) {
  if (!agenten.length) return "";
  const limiet = aiLimietOnthoud(), dag = vandaagStr(), nu = Date.now();
  const alle = [...d().projecten, ...d().taken].filter(isAi);
  const NL = { timeZone: "Europe/Amsterdam" };
  const zelfdeDag = (x) => x.toLocaleDateString("nl-NL", NL) === new Date().toLocaleDateString("nl-NL", NL);
  const klok = (x) => x.toLocaleTimeString("nl-NL", { ...NL, hour: "2-digit", minute: "2-digit" });
  const tijd = (iso) => { const x = new Date(iso); if (isNaN(x)) return "";
    return (zelfdeDag(x) ? "vandaag " : x.toLocaleDateString("nl-NL", { ...NL, weekday: "short", day: "numeric", month: "short" }) + " ") + klok(x); };
  // reset: vandaag alleen de tijd, anders "ma 09:00"
  const reset = (iso) => { const x = new Date(iso); if (isNaN(x) || x < nu) return "";
    return zelfdeDag(x) ? klok(x) : x.toLocaleDateString("nl-NL", { ...NL, weekday: "short" }) + " " + klok(x); };
  const getal = (n) => Number(n).toLocaleString("nl-NL", { maximumFractionDigits: 0 });
  const kort = (n) => Number(n) >= 1e4 ? new Intl.NumberFormat("nl-NL", { notation: "compact", maximumFractionDigits: 1 }).format(n) : getal(n);
  const dollar = (n) => "$" + Number(n).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const meter = (pct, titel) => { const p = Math.max(0, Math.min(100, Math.round(+pct || 0)));
    return `<span class="aimeter${p >= 90 ? " vol" : p >= 70 ? " bijna" : ""}" title="${esc(titel)}"><i style="width:${p}%"></i></span>`; };
  const rijen = agenten.map(t => {
    const auto = aiAutoInfo(t), g = d().aiGebruik?.[t.aid] || null;
    const soort = g?.dienst && g.dienst !== "anders" ? g.dienst : auto ? auto.ai : aiSoort(t.naam);
    const n = alle.filter(x => aiAgent(x) === t.aid).flatMap(x => (x.ai?.log || []).filter(l => l.door && l.door !== "jij" && String(l.t || "").slice(0, 10) === dag)).length;
    const regels = [];
    // Claude-abonnement: 5-uursvenster en week (uit de statusregel van Claude Code)
    for (const [k, label] of [["five_hour", "5 uur"], ["seven_day", "week"]]) {
      const v = g?.[k]; if (!v) continue;
      const r = v.reset ? reset(v.reset) : "";
      regels.push(`<div class="aistand">${label}: ${meter(v.pct, `${label}: ${Math.round(v.pct)} % gebruikt`)} <b>${Math.round(v.pct)} %</b>${r ? ` <span class="hint">(reset ${esc(r)})</span>` : ""}</div>`);
    }
    // OpenAI / Grok: wat er van de limiet over is (x-ratelimit-koppen bij de laatste aanroep)
    for (const [k, label] of [["aanvragen", "aanvragen"], ["tokens", "tokens"]]) {
      const v = g?.[k]; if (!v || v.over == null) continue;
      const r = v.reset && Date.parse(v.reset) - nu > 6e4 ? reset(v.reset) : "";   // per-minuut-limieten: reset zegt dan niets
      regels.push(`<div class="aistand">${label} over: ${v.limiet ? meter(100 - v.over / v.limiet * 100, `${getal(v.over)} van ${getal(v.limiet)} over`) : ""}<b>${kort(v.over)}</b>${v.limiet ? ` van ${kort(v.limiet)}` : ""}${r ? ` <span class="hint">(weer vol om ${esc(r)})</span>` : ""}</div>`);
    }
    // OpenRouter-tegoed (in dollars)
    if (g?.tegoed) {
      const x = g.tegoed;
      regels.push(`<div class="aistand">tegoed: ${x.limiet ? meter((x.gebruikt || 0) / x.limiet * 100, `${dollar(x.gebruikt || 0)} van ${dollar(x.limiet)} gebruikt`) : ""}<b>${dollar(x.gebruikt || 0)}</b> gebruikt${x.limiet ? ` van ${dollar(x.limiet)}` : " (geen limiet op deze sleutel)"}${x.vandaag != null ? ` · vandaag ${dollar(x.vandaag)}` : ""}${x.gratis ? ` <span class="hint">(gratis account)</span>` : ""}</div>`);
    }
    // vandaag gebruikt (Tijdkompas telt de tokens van elke automatische aanroep op)
    if (g?.dag?.datum === dag && (g.dag.in || g.dag.uit))
      regels.push(`<div class="aistand">vandaag: <b>${kort((g.dag.in || 0) + (g.dag.uit || 0))} tokens</b> <span class="hint">(${kort(g.dag.in || 0)} in, ${kort(g.dag.uit || 0)} uit${g.dag.aanvragen ? `, ${getal(g.dag.aanvragen)} ${g.dag.aanvragen === 1 ? "aanvraag" : "aanvragen"}` : ""})</span></div>`);
    regels.push(auto ? `<div class="aistand">antwoorden: ${meter(n / 30 * 100, `${n} van 30 automatische antwoorden vandaag`)} <b>${n}</b> van 30 vandaag</div>`
      : `<div class="aistand">${n} ${n === 1 ? "melding" : "meldingen"} vandaag</div>`);
    const bij = g?.t ? `<div class="hint">bijgewerkt ${esc(tijd(g.t))}${g.tegoedT && g.tegoedT !== g.t ? ` · tegoed ${esc(tijd(g.tegoedT))}` : ""}</div>`
      : soort === "claude" ? `<div class="hint">Nog geen stand ontvangen van Claude Code.</div>` : "";
    const w = d().aiWacht?.[t.aid], actief = w?.soort === "limiet" && !(w.tot && Date.parse(w.tot) < nu);
    const l = limiet[t.aid];
    const lim = actief ? `⏳ limiet bereikt${w.tot ? ` — weer verder ${esc(tijd(w.tot))}` : ""}`
      : l ? `laatste limiet: ${esc(tijd(l.t))}${l.tot ? ` (tot ${esc(tijd(l.tot))})` : ""}${l.tekst ? ` <small class="hint">${esc(l.tekst)}</small>` : ""}`
      : `<span class="hint">geen limiet gemeld</span>`;
    const teg = AI_TEGOED[soort], beperk = AI_BEPERKING[soort];
    const ah = aiAanhaakTekst(t, aiStiltes().find(x => x.aid === t.aid));   // v181: volgende check bij een agent met vaste momenten
    return `<div class="aigebruikrij"><div class="ainaam">${aiLogo(t.naam, 16)} <b>${esc(t.naam)}</b>${ah.werkt}</div>
      <div>${regels.join("")}${bij}</div><div>${lim}${ah.staat ? `<div>${ah.staat}</div>` : ""}</div>
      <div class="hint">${teg ? `Echte stand: <a href="${teg[1]}" target="_blank" rel="noopener">${teg[0]}</a>` : "Echte stand: in de omgeving waar de agent draait"}${beperk ? `<div class="aibeperking">${esc(beperk)}</div>` : ""}</div></div>`;
  }).join("");
  return `<h3 id="aiGebruik">Gebruik en limieten</h3><div class="paneel aigebruik">${rijen}
    <p class="hint" style="margin:8px 0 0">Wat hier staat kost geen tokens: Claude Code meldt de stand van je abonnement via de statusregel, het doorgeefluik onthoudt de limieten en tokens die het bij automatische antwoorden toch al terugkrijgt, en Tijdkompas telt zelf de meldingen per dag. De laatste limiet onthoudt dit apparaat.</p></div>`;
}
// ---------- v243: rechter kolom (js/rechts.js): gebruik van je agents, altijd in beeld op een groot scherm ----------
/** Per agent de meters die er zijn, kort: periodes (budget: 5 uur/week of je eigen periodes), anders tokens/tegoed van
 *  de laatste automatische aanroep. Leest alleen (niet via aiPlanCfg: die maakt iets aan in de gegevens). */
function aiMetersKort(t, nu = Date.now()) {
  const g = d().aiGebruik?.[t.aid] || null, uit = [];
  const pct = (x) => Math.max(0, Math.min(100, Math.round(+x || 0)));
  const kort = (n) => Number(n) >= 1e4 ? new Intl.NumberFormat("nl-NL", { notation: "compact", maximumFractionDigits: 1 }).format(n) : Number(n).toLocaleString("nl-NL", { maximumFractionDigits: 0 });
  let b = null; try { b = budgetVan(d().instellingen?.aiPlan?.[t.aid] || null, g, nu); } catch {}
  for (const p of b?.periodes || []) uit.push({ naam: p.naam, pct: pct(p.pct), tekst: `${pct(p.pct)}%`, hint: p.bron === "aanname" ? "reset onbekend" : `reset ${aiKlok(p.reset)}`, onzeker: p.pctBron === "aanname" });
  if (!uit.length) for (const [k, label] of [["tokens", "tokens"], ["aanvragen", "aanvragen"]]) {
    const v = g?.[k]; if (!v || v.over == null || !v.limiet) continue;
    uit.push({ naam: label, pct: pct(100 - v.over / v.limiet * 100), tekst: `${kort(v.over)} over`, hint: `van ${kort(v.limiet)}` });
  }
  if (!uit.length && g?.tegoed?.limiet) { const x = g.tegoed; uit.push({ naam: "tegoed", pct: pct((x.gebruikt || 0) / x.limiet * 100), tekst: `$${(+x.gebruikt || 0).toFixed(2)}`, hint: `van $${(+x.limiet).toFixed(2)}` }); }
  return uit;
}
// v245/v246 (Brendan, 24 dec 2026): onder elke agent kort de taken die nú spelen, één regel per taak: naam (afgekapt met …) en
// direct erachter een klein balkje, 'start 22:45' of 'voltooid'. Alleen (Brendan, v246):
//  a) taken waar echt aan gewerkt wordt: status bezig, niet stil (geen open vraag aan jou, geen limiet/wacht), én óf de agent liet
//     de laatste ACTIEF_MS iets van zich horen bij die taak (logregel, bericht, verbruik), óf hij zit nog binnen de verwachte tijd
//     van zijn eigen voortgang/schatting (+ RUIM_MS). Een oude 'bezig' zonder teken van leven valt dus weg.
//  b) taken die volgens de AI-planning (planVoorAgent, zelfde als 'Planning' op het AI-scherm) binnen START_MS beginnen
//     ('start nu' binnen 5 min, net als daar);
//  c) voltooid: tot VOLTOOID_MS na de logregel 'Status: Ter beoordeling' van de agent (anders klaarOp); nooit vanaf het laden.
const VOLTOOID_MS = 5 * 60000, START_MS = 30 * 60000, ACTIEF_MS = 30 * 60000, RUIM_MS = 10 * 60000, RTAKEN_MAX = 10;
/** Wanneer de agent deze taak op 100% zette (ms), of null als dat niet betrouwbaar te zeggen is */
function aiVoltooidOp(x) {
  const st = aiStatus(x);
  if (x.status !== "klaar" && st !== "beoordelen") return null;
  const l = [...(x.ai?.log || [])].filter(l => l.door && l.door !== "jij" && /(^| — )Status: Ter beoordeling/.test(l.tekst || "")).map(l => Date.parse(l.t)).filter(Number.isFinite);
  if (l.length) return Math.max(...l);
  const k = x.status === "klaar" ? Date.parse(x.klaarOp || "") : NaN;
  return Number.isFinite(k) ? k : null;
}
/** Laatste teken van leven van de agent bij deze taak (ms): logregel van de agent, bericht van de agent of gemeld verbruik */
function aiLaatstActief(x) {
  const t = [...(x.ai?.log || []).filter(l => l.door && l.door !== "jij").map(l => l.t), ...(x.ai?.chat || []).filter(c => c.van === "ai").map(c => c.t),
    ...(x.aiVerbruik?.log || []).map(l => l.t)].map(v => Date.parse(v || "")).filter(Number.isFinite);
  return t.length ? Math.max(...t) : null;
}
/** Wordt er nu echt aan gewerkt? (zie a hierboven) */
function aiWerktNu(x, v, nu) {
  if (!v || v.stil) return false;
  const laatst = aiLaatstActief(x);
  if (laatst != null && nu - laatst <= ACTIEF_MS && laatst <= nu + 60000) return true;
  return !v.vast && v.verwacht != null && nu <= v.verwacht + RUIM_MS;
}
const rKlok = (ms) => new Date(ms).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
/** De regels van één agent */
function rechtsAgentTaken(aid, alle, nu = Date.now()) {
  const kan = (x) => aiAgent(x) === aid && !isHandmatig(x) && !(x.type === "project" && takenVan(x.id).length);
  const werk = [], klaar = [];
  for (const x of alle) {
    if (!kan(x)) continue;
    if (x.status !== "klaar" && aiStatus(x) === "bezig") {
      let v = null; try { v = voortgangVan(x, { status: "bezig", nu, wacht: d().aiWacht?.[aid], geleerd: () => aiLeerMin(x) }); } catch {}
      if (aiWerktNu(x, v, nu)) werk.push({ x, v, sort: v?.begin ?? 0 });
    } else {
      const op = aiVoltooidOp(x);
      if (op != null && op <= nu + 60000 && nu - op < VOLTOOID_MS) klaar.push({ x, op, sort: op });
    }
  }
  // b) volgens de planning binnen een half uur
  const straks = [];
  try {
    const pv = planVoorAgent(d(), aid, nu, { aiAgent, aiStatus });
    for (const x of pv.open) {
      const p = pv.plan.get(x.id), echt = alle.find(y => y.id === x.id);
      if (!echt || !kan(echt) || p?.start == null || p.start > nu + START_MS) continue;
      straks.push({ x: echt, start: p.start, sort: p.start });
    }
  } catch (e) { console.error("planning in de rechter kolom", e); }
  werk.sort((a, b) => a.sort - b.sort); straks.sort((a, b) => a.sort - b.sort); klaar.sort((a, b) => b.sort - a.sort);
  const regels = [...werk, ...straks, ...klaar];
  if (!regels.length) return "";
  const rij = ({ x, v, op, start }) => {
    const titel = esc(x.titel || "(zonder naam)");
    // v247: de naam is een knop: naar de taak op het AI-scherm (midden in beeld), daar kun je hem goedkeuren
    const rnaam = `<button type="button" class="rtnaam" data-rnaartaak="${esc(x.id)}" data-rtype="${esc(x.type)}" aria-label="${titel}: naar de taak op het AI-scherm">${titel}</button>`;
    if (op != null) return `<li class="rtaak voltooid" data-rtaak="${esc(x.id)}" title="${titel} · voltooid om ${esc(rKlok(op))}">${rnaam}<b class="rtvoltooid">voltooid</b></li>`;
    if (start != null) { const wanneer = start <= nu + 5 * 60000 ? "start nu" : `start ${rKlok(start)}`;
      return `<li class="rtaak straks" data-rtaak="${esc(x.id)}" title="${titel} · volgens de planning: ${esc(wanneer)}">${rnaam}<span class="rtstart">${esc(wanneer)}</span></li>`; }
    const p = v?.pct == null ? null : Math.floor(v.pct + 1e-6);
    const uitleg = p == null ? "bezig, nog geen schatting" : `${v.over == null ? "" : "± "}${p}%${v.vast ? " · duurt langer dan geschat" : ""}`;
    return `<li class="rtaak" data-rtaak="${esc(x.id)}" title="${titel} · ${esc(uitleg)}">${rnaam}`
      + `<span class="rtbalk${p == null ? " onbekend" : ""}${v?.vast ? " stil" : ""}" role="progressbar" aria-label="Voortgang van ${titel}" aria-valuemin="0" aria-valuemax="100"${p == null ? "" : ` aria-valuenow="${p}"`} aria-valuetext="${esc(uitleg)}"><i style="width:${p == null ? 100 : p}%"></i></span></li>`;
  };
  const meer = regels.length - RTAKEN_MAX;
  return `<ul class="rtakenlijst" aria-label="Taken van deze agent die nu spelen">${regels.slice(0, RTAKEN_MAX).map(rij).join("")}</ul>${meer > 0 ? `<div class="hint rtaken">+ ${meer} meer</div>` : ""}`;
}
function rechtsAgenten() {
  const agenten = alleAgenten(); if (!agenten.length) return "";
  const nu = Date.now(), dag = vandaagStr(), alle = [...d().projecten, ...d().taken].filter(isAi), stil = aiStiltes();
  const rijen = agenten.map(t => {
    const van = alle.filter(x => aiAgent(x) === t.aid), open = van.filter(x => x.status !== "klaar");
    const bezig = open.filter(x => aiStatus(x) === "bezig").length, beoord = open.filter(x => aiStatus(x) === "beoordelen").length;
    const w = d().aiWacht?.[t.aid], verlopen = w?.soort === "limiet" && w.tot && Date.parse(w.tot) < nu;
    const staat = w && !verlopen ? (w.soort === "limiet" ? `<span class="rstaat rwacht" title="${esc(w.tekst || "")}">⏳ limiet${w.tot ? ` tot ${esc(aiKlok(Date.parse(w.tot)))}` : ""}</span>`
        : `<span class="rstaat rwacht">⏸ ${esc(w.soort === "toestemming" ? "wacht op toestemming" : "wacht")}</span>`)
      : stil.some(x => x.aid === t.aid) ? `<span class="rstaat rwacht">⚠️ reageert niet</span>` : "";
    const meters = aiMetersKort(t, nu).map(m => `<div class="rmeter" title="${esc(m.naam)}: ${esc(m.tekst)} · ${esc(m.hint)}"><span class="rmnaam">${esc(m.naam)}</span><span class="aimeter${m.pct >= 90 ? " vol" : m.pct >= 70 ? " bijna" : ""}${m.onzeker ? " onzeker" : ""}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${m.pct}" aria-label="${esc(t.naam)} ${esc(m.naam)}"><i style="width:${m.pct}%"></i></span><b class="rmwaarde">${esc(m.tekst)}</b><small class="hint rmhint">${esc(m.hint)}</small></div>`).join("");
    const n = van.flatMap(x => (x.ai?.log || []).filter(l => l.door && l.door !== "jij" && String(l.t || "").slice(0, 10) === dag)).length;
    const rest = open.length - bezig - beoord;
    const taken = [bezig ? `${bezig} bezig` : "", beoord ? `${beoord} te beoordelen` : "", rest > 0 ? `${rest} open` : ""].filter(Boolean).join(" · ");
    return `<div class="ragent" data-ragent="${esc(t.aid)}"><div class="ragentkop">${aiLogo(t.naam, 15)} <b>${esc(t.naam)}</b>${t.vanUid ? ` <small class="hint" title="${esc(t.email || "")}">🔗</small>` : ""}${staat}</div>
      ${meters || `<div class="hint rgeen">geen verbruik bekend · ${n} ${n === 1 ? "melding" : "meldingen"} vandaag</div>`}
      ${taken ? `<div class="hint rtaken">${esc(taken)}</div>` : ""}${rechtsAgentTaken(t.aid, alle, nu)}</div>`;
  }).join("");
  return { titel: "🤖 Gebruik van je agents", klasse: "ragenten", html: `${rijen}<a class="rmeer" href="#ai" data-rnaar="aiGebruik">Alle details →</a>` };
}
rechtsBlok({ id: "agenten", volgorde: 20, maak: rechtsAgenten });
/** v247 (Brendan: "als ik op een taak klik in dat lijstje, ernaartoe scrollen, met het hoofdscherm in het midden"): naar de kaart
 *  van de taak op het AI-scherm. Staat hij er niet (project uitgezet, gedempt), dan tijdelijk tonen; is hij er dan nog niet
 *  (bijv. al goedgekeurd), dan het taakvenster openen. */
function aiTaakKaart(id) {
  const m = document.getElementById("main"), q = CSS.escape(id);
  const kan = (el) => el && el.getClientRects().length;
  const opties = [`.aiklaar[data-id="${q}"]`, `.item[data-id="${q}"]`, `[data-aiprij="${q}"]`, `.airij[data-id="${q}"]`];
  for (const sel of opties) for (const el of m.querySelectorAll(sel)) {
    for (let dt = el.closest("details:not([open])"); dt; dt = dt.parentElement?.closest("details:not([open])")) dt.open = true;
    if (kan(el)) return el;
  }
  const a = m.querySelector(`[data-aiopen="${q}"]`)?.closest(".airij"); return kan(a) ? a : null;
}
// v248 (Brendan: "bij een grote afstand moet ik 2 keer klikken; de omlijning zie je dan niet"): tijdens het vloeiend scrollen
// veranderde de pagina nog (schermwissel, groep die openklapt, een render na synchronisatie zet de scrollstand terug). Daarom:
// eerst wachten tot het AI-scherm er staat en de opbouw rustig is, dan scrollen en elke frame nakijken waar de kaart nu staat
// (kaart opnieuw zoeken als hij vervangen is); verschuift het doel of stopt het scrollen te vroeg, opnieuw (na twee keer direct).
// Pas als hij echt in het midden staat (of de pagina niet verder kan): omlijnen en focus. Zelf scrollen/klikken breekt het af.
const naarStaat = { n: 0 };
const tweeFrames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
function kaartDoel(el) {   // scrollY waarbij de kaart in het midden staat (binnen wat de pagina toelaat)
  const r = el.getBoundingClientRect(), max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const y = r.height > innerHeight - 120 ? scrollY + r.top - 70 : scrollY + r.top + r.height / 2 - innerHeight / 2;
  return Math.round(Math.max(0, Math.min(max, y)));
}
function kaartFlits(el) {
  el.classList.remove("rflits"); void el.offsetWidth; el.classList.add("rflits");
  clearTimeout(el._rflits); el._rflits = setTimeout(() => el.classList.remove("rflits"), 2600);
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  try { el.focus({ preventScroll: true }); } catch {}
}
async function naarAiTaak(id, type) {
  const x = aiItem(id, type); if (!x) return;
  const mijn = ++naarStaat.n, weg = () => naarStaat.n !== mijn;
  if (huidige() !== "ai") location.hash = "#ai";
  for (let i = 0; i < 60 && !(huidige() === "ai" && main.dataset.scherm === "ai"); i++) { await new Promise(r => setTimeout(r, 50)); if (weg()) return; }
  await tweeFrames(); if (weg()) return;
  let el = aiTaakKaart(id);
  if (!el && !aiTijdelijkZien.has(id)) { aiTijdelijkZien.add(id); render(); await tweeFrames(); if (weg()) return; el = aiTaakKaart(id); }
  if (!el) { openEditor(x); return; }
  const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // zelf scrollen of klikken: dan stoppen we
  // (ook het vloeiend scrollen zelf stilzetten: niet elke browser breekt dat af bij een muiswiel)
  const stop = () => { if (naarStaat.n === mijn) { naarStaat.n++; scrollTo({ top: scrollY, behavior: "instant" }); } };
  const zelf = ["wheel", "touchstart", "keydown", "mousedown"];
  zelf.forEach(t => addEventListener(t, stop, { passive: true, once: true }));
  const opruimen = () => zelf.forEach(t => removeEventListener(t, stop));
  let doel = kaartDoel(el), pogingen = 0, stil = 0, vorige = scrollY;
  const tot = performance.now() + 4000;
  scrollTo({ top: doel, behavior: rustig ? "auto" : "smooth" });
  while (true) {
    await new Promise(r => requestAnimationFrame(r));
    if (weg()) { opruimen(); return; }
    if (!el.isConnected) { el = aiTaakKaart(id); if (!el) { opruimen(); return; } }   // opnieuw getekend: dezelfde kaart weer zoeken
    const nieuw = kaartDoel(el);
    if (Math.abs(scrollY - nieuw) <= 2) break;                                    // staat goed
    stil = Math.abs(scrollY - vorige) < 0.5 ? stil + 1 : 0; vorige = scrollY;
    const verschoven = Math.abs(nieuw - doel) > 4;
    if (performance.now() > tot) { scrollTo({ top: nieuw, behavior: "auto" }); break; }
    if (verschoven || stil >= 6) {                                                // doel verschoven of scrollen gestopt: opnieuw
      doel = nieuw; pogingen++; stil = 0;
      scrollTo({ top: doel, behavior: rustig || pogingen > 2 ? "auto" : "smooth" });
    }
  }
  opruimen();
  await new Promise(r => requestAnimationFrame(r));
  if (weg()) return;
  if (!el.isConnected) el = aiTaakKaart(id);
  if (el) { if (Math.abs(scrollY - kaartDoel(el)) > 2) scrollTo({ top: kaartDoel(el), behavior: "auto" }); kaartFlits(el); }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("#rechts [data-rnaartaak]"); if (!b) return;
  e.preventDefault();
  naarAiTaak(b.dataset.rnaartaak, b.dataset.rtype);
});
// 'Alle details →': naar het AI-scherm, bij Gebruik en limieten
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("#rechts [data-rnaar]"); if (!a) return;
  e.preventDefault();
  const doel = a.dataset.rnaar, ga = () => springNaar(document.getElementById(doel));
  if (huidige() === "ai") ga(); else { location.hash = "#ai"; setTimeout(ga, 80); }
});
// ---------- v188: AI-scherm per project, projecten aan/uit, en taken ter beoordeling dempen ----------
/** Het (hoofd)project van een AI-item (een project zelf, of het project van een taak, tot bovenaan); null = losse taak */
const aiHoofd = (x) => { let p = x?.type === "project" ? x : x?.project ? project(x.project) : null; for (let i = 0; p?.ouder && project(p.ouder) && i < 10; i++) p = project(p.ouder); return p || null; };
const aiProjSleutel = (x) => aiHoofd(x)?.id || "-";
/** Welke projecten je op het AI-scherm hebt uitgezet (instellingen.aiProjUit, gaat mee naar je andere apparaten; "-" = losse taken) */
const aiProjUit = () => new Set(Array.isArray(d().instellingen?.aiProjUit) ? d().instellingen.aiProjUit : []);
const aiProjAan = (x) => !aiProjUit().has(aiProjSleutel(x?.alles || x)) || aiTijdelijkZien.has((x?.alles || x)?.id);
/** v247: wat je via de rechter kolom opzocht, staat tijdelijk (tot herladen) op het AI-scherm, ook als het project uit staat of het
 *  gedempt is. Alleen hier in het geheugen: je instellingen veranderen er niet door. */
const aiTijdelijkZien = new Set();
/** Lijst gegroepeerd per (hoofd)project met een kopje (eerst projecten van je actieve inlog, alfabetisch; losse taken als laatste);
 *  binnen een groep eerst je actieve inlog, dan je gekoppelde account (aiSplits). Uitgezette projecten vallen weg. */
function aiGroepen(lijst, html, gek, info) {
  const groepen = new Map();
  for (const x of lijst.filter(aiProjAan)) { const k = aiProjSleutel(x.alles || x); if (!groepen.has(k)) groepen.set(k, { p: aiHoofd(x.alles || x), l: [] }); groepen.get(k).l.push(x); }
  const volg = [...groepen.values()].sort((a, b) => !a.p - !b.p || !!vanGekoppeld(a.p) - !!vanGekoppeld(b.p) || (a.p && b.p ? alfa(a.p, b.p) : 0));
  if (volg.length === 1 && !volg[0].p) return aiSplits(volg[0].l, html, gek, info);
  return volg.map(g => `<div class="aiprojkop${g.p && vanGekoppeld(g.p) ? " elders" : ""}"${g.p ? ` data-aiprojkop="${esc(g.p.id)}"` : ` data-aiprojkop="-"`}>${g.p ? `${pIcoon(g.p)} ${esc(g.p.titel)}` : "Losse taken"} <small class="hint">${g.l.filter(x => !x.alles).length}</small>${g.p && g.p.status !== "klaar" ? ` <button type="button" class="knop klein gtoevoeg aiplus" data-aitaakin="${esc(g.p.id)}" title="Nieuwe AI-taak in „${esc(g.p.titel)}”" aria-label="Nieuwe AI-taak in ${esc(g.p.titel)}">＋</button>` : ""}</div>`
    + aiSplits(g.l, html, gek, info)).join("");
}
/** Knopjes bovenaan het AI-scherm: per project aan/uit (alleen als er meer dan één groep is) */
function aiProjChips() {
  // v189: alleen projecten (en losse taken) waar op het AI-scherm echt iets voor klaarstaat
  const groepen = new Map(); for (const x of new Set(aiSchermItems())) { const k = aiProjSleutel(x); if (!groepen.has(k)) groepen.set(k, { p: aiHoofd(x), n: 0 }); groepen.get(k).n++; }
  if (groepen.size < 2) return "";
  const uit = aiProjUit(), ietsUit = [...groepen.keys()].some(k => uit.has(k));
  const volg = [...groepen.entries()].sort(([, a], [, b]) => !a.p - !b.p || !!vanGekoppeld(a.p) - !!vanGekoppeld(b.p) || (a.p && b.p ? alfa(a.p, b.p) : 0));
  return `<div class="afchips aiprojchips" role="group" aria-label="Projecten tonen of verbergen">${volg.map(([k, g]) => `<button type="button" class="chip${uit.has(k) ? "" : " aan"}" data-actie="aiProj" data-w="${esc(k)}" aria-pressed="${!uit.has(k)}" title="${uit.has(k) ? "Weer tonen" : "Verbergen"} op het AI-scherm">${g.p ? `${vanGekoppeld(g.p) ? "🔗 " : ""}${pIcoon(g.p)} ${esc(g.p.titel)}` : "Losse taken"}</button>`).join("")}<button type="button" class="chip aiprojalles" data-actie="aiProjAlles" data-w="${ietsUit ? "aan" : "uit"}" data-alle="${esc([...groepen.keys()].join(" "))}">${ietsUit ? "Alles aan" : "Alles uit"}</button></div>`;
}
/** Gedempte taken ter beoordeling (instellingen.aiGedempt: { id: tijdstip }, gaat mee naar je andere apparaten). Gedempt tot je hem
 *  weer aanzet, of tot de agent daarna een nieuw bericht of een vraag stuurt: dan wil hij iets van je, en komt de taak vanzelf terug. */
const aiGedempt = (x) => {
  const t = String(d().instellingen?.aiGedempt?.[x?.id] || ""); if (!t || !aiTerBeoordeling(x)) return false;
  const l = [...(x.ai?.chat || [])].reverse().find(m => m.van === "ai"); return !(l && String(l.t || "") > t);
};
function aiDemp(x, aan) {
  const g = { ...(d().instellingen?.aiGedempt || {}) }; if (aan) g[x.id] = new Date().toISOString(); else delete g[x.id];
  const ok = Object.entries(g).filter(([id]) => taak(id) || project(id)).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 200);
  d().instellingen = { ...(d().instellingen || {}), aiGedempt: Object.fromEntries(ok) }; bewaar();
}
/** Wat onder 'Je AI-agenten' staat (mee bezig / klaar om opgepakt te worden), vóór het projectfilter */
function aiWerkItems() {
  // uit álle lijsten (ook die je bovenaan hebt uitgezet of van je gekoppelde account): wat niet in beeld is, licht
  // een AI-project met taken die allemaal af (goedgekeurd) zijn, hoeft hier niet meer: daar valt niets op te pakken
  const projectAf = (p) => { const t = [...takenVan(p.id), ...deelprojecten(p.id).flatMap(dp => [dp, ...takenVan(dp.id)])]; return t.length > 0 && t.every(x => x.status === "klaar"); };
  return [...d().projecten, ...d().taken].filter(x => x.status !== "klaar" && isAi(x) && !aiActie(x)
    && !(x.type === "taak" && wachtNogOp(x).length) && !(x.type === "project" && projectAf(x))).sort((a, b) => !zichtbaar(a) - !zichtbaar(b));
}
/** v189: alles wat op het AI-scherm in een lijst kan staan (ter beoordeling, vragen, nieuwe berichten, je agenten), vóór het projectfilter */
function aiSchermItems() {
  const tonen = voorkeur.lees("aiGedemptTonen", false);
  const klaar = [...d().projecten, ...d().taken].filter(x => x.status !== "klaar" && isAi(x) && aiStatus(x) === "beoordelen" && (tonen || !aiGedempt(x) || aiTijdelijkZien.has(x.id)));
  const vragen = [...d().projecten, ...d().taken].filter(x => (x.status !== "klaar" || x.ai?.aan) && isAi(x) && aiVraagOpen(x));
  const berichten = [...d().projecten, ...d().taken].filter(x => isAi(x) && aiBerichtLos(x));
  return [...klaar, ...vragen, ...berichten, ...aiWerkItems()];
}
function aiWerkBlok() {
  const alle = aiWerkItems();
  const bezig = alle.filter(x => aiStatus(x) === "bezig"), klaar = alle.filter(x => aiStatus(x) !== "bezig");
  if (!alle.length) return "";
  const rij = (x) => { const h = x.type === "taak" ? itemRij(x) : projectRij(x); return aiLaatstRegel(x, zichtbaar(x) ? h : h.replace('class="item', 'class="item buitenfilter')); };
  return `<h3>🤖 Je AI-agenten</h3>
    ${bezig.filter(aiProjAan).length ? `<div class="hint" style="margin:-2px 0 6px">Mee bezig</div><div class="lijst">${aiGroepen(bezig, rij)}</div>` : ""}
    ${klaar.filter(aiProjAan).length ? `<div class="hint" style="margin:${bezig.length ? 10 : -2}px 0 6px">Klaar om opgepakt te worden</div><div class="lijst">${aiGroepen(klaar, rij)}</div>` : ""}`;
}
/** v170: onder een rij in 'Je AI-agenten' de laatste melding van de agent (bericht of logboek), met 🔊 */
function aiLaatstRegel(x, h) {
  const m = [...(x.ai?.chat || [])].reverse().find(c => c.van === "ai"), l = [...(x.ai?.log || [])].reverse().find(c => c.door && c.door !== "jij");
  const laatst = [m && { t: m.t, wie: m.naam || agentNaam(aiAgent(x)), tekst: m.tekst }, l && { t: l.t, wie: l.door, tekst: l.tekst }].filter(Boolean).sort((a, b) => String(b.t || "").localeCompare(String(a.t || "")))[0];
  if (!laatst || !String(laatst.tekst || "").trim()) return h;
  const kort = String(laatst.tekst).replace(/\s+/g, " ").trim();
  return `<div class="aiwerkrij">${h}<div class="ailaatst"${aiTekstAttr(laatst.wie)}>${leesBij("lw:" + x.id, `<small class="hint">${aiBadge()} <b>${esc(laatst.wie)}</b>${laatst.t ? " · " + esc(fmtTijd(laatst.t)) : ""}: ${esc(kort.length > 220 ? kort.slice(0, 217) + "…" : kort)}</small>`, `${x.titel}. Bericht van AI-agent ${laatst.wie}: ${laatst.tekst}`)}</div></div>`;
}
// ---------- v239: 'Voor jou te doen' — wat de eigenaar zelf moet doen om werk van een agent af te ronden ----------
/** Alle open taakjes voor jou: de 🖐-deeltaken van AI-taken die nog niet af zijn, en de taken die aan jou (handmatig) gegeven zijn.
 *  → [{ soort: "deel"|"taak", x (de taak/het project), y (deeltaak), titel, oms, agent, bij }] */
const VOORJOU_DAGEN = 60;
function voorJouItems() {
  const uit = [], alle = [...d().projecten, ...d().taken];
  for (const x of alle) {
    if (!isAi(x)) continue;
    // v240: een goedgekeurde taak houdt zijn open 🖐-taakjes hier tot jij ze afvinkt (je keurt het werk van de agent vaak goed
    // terwijl jij nog iets moet doen, bijv. reverse DNS); oud werk (langer dan VOORJOU_DAGEN goedgekeurd) laten we weg
    if (x.status === "klaar" && (isHandmatig(x) || !(Date.parse(x.klaarOp || 0) > Date.now() - VOORJOU_DAGEN * 864e5))) continue;
    if (isHandmatig(x)) {
      if (x.type === "project" && d().taken.some(y => y.project === x.id && y.status !== "klaar")) continue;   // de taken zelf staan er al
      const p = x.type === "taak" && x.project ? project(x.project) : null;
      uit.push({ soort: "taak", x, titel: x.titel, oms: String(x.omschrijving || ""), agent: aiGemaakt(x), bij: p, sleutel: x.id });
      continue;
    }
    for (const y of x.ai?.deeltaken || []) if (!y.klaar && isVoorJouDeel(y))
      uit.push({ soort: "deel", x, y, titel: y.titel, oms: String(x.deeltaakInfo?.[y.titel] || ""), agent: agentNaam(aiAgent(x)), bij: x, sleutel: x.id + ":" + y.id });
  }
  return uit.filter(i => aiProjAan(i.x));
}
// ---------- v241: reageren op een 🖐-taakje (vraag en antwoord met de agent, bij het taakje zelf) ----------
// Het gesprek staat in de chat van de AI-taak op de link van de agent (de 'drager'), elk bericht met over = de sleutel van het
// taakje: de titel van de 🖐-deeltaak, of "#<id>" van een handmatige taak. Zo ziet de agent het in 'gesprek' (met over) en krijgt hij
// 'aandacht' (antwoord) en een seintje, net als bij elk ander bericht. Hij antwoordt met een eerste regel 'Over: 🖐 <titel>'.
// Vervangt de agent een taakje (eerste regel 'Vervangt: …' in de omschrijving), dan onthoudt de drager dat in deelVervangen
// (oud → nieuw) en staat het gesprek van het oude taakje ook bij het nieuwe.
const vjNorm = (s) => voorJouTitel(String(s || "").replace(/^#/, "")).replace(/\s+/g, " ").trim().toLowerCase();
const vjSleutel = (i) => i.soort === "deel" ? i.y.titel : "#" + i.x.id;
/** De AI-taak waar het gesprek over een handmatige taak in staat: waar hij vandaan kwam (v241), anders (oudere taken) het project
 *  als dat aan de agent gegeven is die hem maakte */
function handDrager(h) {
  const id = h?.aiHerkomst?.taak, x = id && (taak(id) || project(id));
  if (x && isAi(x) && !isHandmatig(x)) return x;
  const p = h?.project ? project(h.project) : null, naam = aiGemaakt(h);
  return p && isAi(p) && !isHandmatig(p) && aiAgent(p) && (!naam || agentNaam(aiAgent(p)) === naam) ? p : null;
}
const voorJouDrager = (i) => i.soort === "deel" ? i.x : handDrager(i.x);
/** Alle sleutels die bij dit taakje horen: het taakje zelf en de taakjes die het (via vervangen) opvolgde */
function vjSleutels(dr, k) {
  const m = dr?.deelVervangen || {}, uit = new Set([k]);
  for (let n = 0; n < 20; n++) { const voor = uit.size; for (const [o, nw] of Object.entries(m)) if (uit.has(nw)) uit.add(o); if (uit.size === voor) break; }
  return uit;
}
function voorJouGesprek(i) {
  const dr = voorJouDrager(i); if (!dr) return { dr: null, l: [] };
  const k = vjSleutel(i), ks = vjSleutels(dr, k);
  return { dr, k, l: (dr.ai?.chat || []).filter(m => m.over && ks.has(m.over)) };
}
/** Leesbare titel bij een sleutel ("#id" → titel van die handmatige taak) */
const vjTitelVan = (k) => String(k || "").startsWith("#") ? voorJouTitel(taak(k.slice(1))?.titel || "taak voor jou") : voorJouTitel(k);
/** Zoek bij deze AI-taak het 🖐-taakje waar de agent naar verwijst (titel met of zonder 🖐, sleutel of id van een handmatige taak) → sleutel of "" */
function vjZoek(x, ref) {
  const n = vjNorm(ref), r = String(ref || "").trim().replace(/^#/, "").toLowerCase(); if (!n || !x) return "";
  const dl = (x.ai?.deeltaken || []).filter(isVoorJouDeel).sort((a, b) => !!a.klaar - !!b.klaar);
  const y = dl.find(y => vjNorm(y.titel) === n); if (y) return y.titel;
  const oud = Object.entries(x.deelVervangen || {}).flat().find(k => !k.startsWith("#") && vjNorm(k) === n); if (oud) return oud;
  const h = d().taken.filter(z => isHandmatig(z) && handDrager(z)?.id === x.id).sort((a, b) => (a.status === "klaar") - (b.status === "klaar"))
    .find(z => vjNorm(z.titel) === n || z.handSleutel === r || z.id.toLowerCase() === r);
  return h ? "#" + h.id : "";
}
/** Een eigen regel 'Woord: …' als eerste regel van een tekst → { ref, rest } of null */
function eersteRegel(tekst, woord) {
  const m = String(tekst || "").match(new RegExp("^\\s*" + woord + "\\s*:[ \\t]*([^\\n]+)(?:\\n|$)", "i"));
  return m ? { ref: m[1].trim(), rest: String(tekst).slice(m[0].length).trim() } : null;
}
const vjOpen = new Set();   // taakjes waarvan je het reageervak hebt opengeklikt
const vjConcept = (sleutel) => "vj_" + String(sleutel).replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 120);
/** Bericht van jou over een 🖐-taakje: in het gesprek van de drager, met over → de agent krijgt aandacht en een seintje */
function voorJouStuur(sleutel, tekst) {
  const i = voorJouItems().find(z => z.sleutel === sleutel), dr = i && voorJouDrager(i);
  if (!dr || !String(tekst || "").trim()) return null;
  conceptWeg(vjConcept(sleutel));
  return aiStuur(dr, tekst, { over: vjSleutel(i) }) ? { i, dr } : null;
}
function voorJouGesprekHtml(i) {
  const { dr, k, l } = voorJouGesprek(i); if (!dr) return "";
  const naam = agentNaam(aiAgent(dr)), open = vjOpen.has(i.sleutel) || !!conceptVan(vjConcept(i.sleutel));
  const tijd = (t) => t ? new Date(t).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const regels = l.map((m, n) => `<div class="aibericht ${m.van === "ai" ? "vanai" : "vanmij"}${m.vraag ? " vraag" : ""}"${m.van === "ai" ? aiTekstAttr(m.naam || naam) : ""}>
      <div class="aiwie">${m.van === "ai" ? aiBadge() + " 🤖 " + esc(m.naam || naam) + (m.vraag ? " · ❓ vraag" : "") + " " + voorleesKnop(`vjg:${i.sleutel}:${n}`, "", `Bericht van AI-agent ${m.naam || naam}: ${m.tekst}`) : "Jij"} <small>${esc(tijd(m.t))}</small>${m.over !== k ? ` <small class="hint">(bij het vorige taakje „${esc(vjTitelVan(m.over))}”)</small>` : ""}</div>
      <div class="aitekst"${m.van === "ai" ? aiTekstAttr(m.naam || naam) : ""}>${tekstMetLinks(m.tekst)}</div></div>`).join("");
  const wacht = l.length && l.at(-1).van !== "ai";
  return `${l.length ? `<div class="aichat voorjougesprek">${regels}</div>${wacht ? `<small class="hint">⏳ Verstuurd; ${esc(naam)} antwoordt hier.</small>` : ""}` : ""}
    ${open ? `<div class="aiinvoer voorjouinvoer">${spraakVak(`<textarea data-voorjoutekst="${esc(i.sleutel)}" data-concept="${esc(vjConcept(i.sleutel))}" rows="2" placeholder="Vraag of opmerking aan ${esc(naam)} over dit taakje (bijv. ‘waar vind ik die knop?’ of ‘ik wil het liever anders doen: …’)"></textarea>`)}
      <button type="button" class="knop klein prim" data-voorjoustuur="${esc(i.sleutel)}">Versturen</button></div>` : ""}`;
}
const voorJouLees = (i) => `Voor jou te doen: ${voorJouTitel(i.titel)}.` + (i.bij ? ` Hoort bij „${i.bij.titel}”.` : "") + (i.agent ? ` Van AI-agent ${i.agent}.` : "") + (i.oms.trim() ? ` Stappen: ${i.oms.trim()}` : "");
function aiVoorJouBlok() {
  const lijst = voorJouItems(); if (!lijst.length) return "";
  const rij = (i) => {
    const ai = !!i.agent, attr = ai ? aiTekstAttr(i.agent) : "";
    return `<div class="airij voorjourij" data-voorjou="${esc(i.sleutel)}"><div class="ibody">
      <div class="voorjoukop">${voorleesKnop("vj:" + i.sleutel, "", voorJouLees(i))} <b class="voorjoutitel"${attr}>🖐 ${esc(voorJouTitel(i.titel))}</b></div>
      <small class="hint">${i.bij ? `bij <a href="#" class="ititel" data-aiopen="${esc(i.bij.id)}" data-aitype="${esc(i.bij.type)}">${i.bij.type === "project" ? pIcoon(i.bij) + " " : ""}${esc(i.bij.titel)}</a>` : `<a href="#" class="ititel" data-aiopen="${esc(i.x.id)}" data-aitype="${esc(i.x.type)}">losse taak</a>`}${ai ? " · " + aiLabel(i.agent) : ""}</small>
      ${i.oms.trim() ? `<div class="aitekst voorjoustappen"${attr}>${tekstMetLinks(i.oms.trim())}</div>` : `<div class="hint">Geen stappen meegegeven${i.soort === "deel" ? "; open de taak of vraag het de agent" : ""}.</div>`}
      ${voorJouGesprekHtml(i)}
      <div class="voorjouknoppen"><button type="button" class="knop klein prim" data-voorjouklaar="${esc(i.x.id)}" data-aitype="${esc(i.x.type)}"${i.y ? ` data-voorjoudeel="${esc(i.y.id)}"` : ""}>✓ Gedaan</button>${voorJouDrager(i) && !vjOpen.has(i.sleutel) && !conceptVan(vjConcept(i.sleutel)) ? `<button type="button" class="knop klein" data-voorjoureageer="${esc(i.sleutel)}" title="Loop je vast, wil je aanwijzingen of wil je het anders aanpakken? Stuur ${esc(agentNaam(aiAgent(voorJouDrager(i))))} een bericht; het antwoord komt hier">💬 Reageer / vraag</button>` : ""}</div></div></div>`;
  };
  const alles = lijst.map(voorJouLees).join(" … ");
  return `<div class="paneel aibeoordeel voorjou"><h3 style="margin-top:0" data-aantal="${lijst.length}" data-eenheid="taakje|taakjes">🖐 Voor jou te doen</h3>
    <div class="voorjoubalk"><span class="hint">${lijst.length === 1 ? "Eén taakje" : lijst.length + " taakjes"} om werk van je agenten helemaal af te ronden</span>${voorleesKnop("vj:alle", "Alles voorlezen", alles).replace('class="spraaklees"', 'class="knop klein"')}</div>
    ${voorJouGroepen(lijst).map((g, _, gr) => `${gr.length > 1 ? `<div class="aiprojkop">${g.p ? `${pIcoon(g.p)} ${esc(g.p.titel)}` : "Losse taken"} <small class="hint">${g.l.length}</small></div>` : ""}${aiSplits(g.l, rij, (i) => !!vanGekoppeld(i.x), (i) => i.x)}`).join("")}</div>`;
}
/** Per (hoofd)project, projecten alfabetisch, losse taken als laatste */
function voorJouGroepen(lijst) {
  const m = new Map();
  for (const i of lijst) { const p = aiHoofd(i.x), k = p?.id || "-"; if (!m.has(k)) m.set(k, { p, l: [] }); m.get(k).l.push(i); }
  return [...m.values()].sort((a, b) => !a.p - !b.p || (a.p && b.p ? alfa(a.p, b.p) : 0));
}
/** v239: een taakje uit 'Voor jou te doen' afvinken (deeltaak of handmatige taak), met ongedaan maken */
function voorJouKlaar(b) {
  const x = aiItem(b.dataset.voorjouklaar, b.dataset.aitype); if (!x) return;
  if (b.dataset.voorjoudeel) {
    const y = (x.ai?.deeltaken || []).find(z => z.id === b.dataset.voorjoudeel); if (!y) return;
    const zet = (v) => { const n = aiItem(x.id, x.type); if (!n?.ai) return;   // opnieuw opzoeken: na een synchronisatie kan het een ander object zijn
      n.ai = { ...n.ai, deeltaken: (n.ai.deeltaken || []).map(z => z.titel === y.titel ? { ...z, klaar: v } : z) }; bewaar(); render(); };
    zet(true);
    toast(`✓ „${voorJouTitel(y.titel)}” afgevinkt — ${agentNaam(aiAgent(x))} ziet het op zijn link`, { label: "↩ Ongedaan maken", f: () => zet(false) });
    return;
  }
  rondAf(x, null); render();
  toast(`✓ „${voorJouTitel(x.titel)}” afgerond`, { label: "↩ Ongedaan maken", f: () => { const n = aiItem(x.id, x.type); if (n) { heropen(n); render(); } } });
}
/** Wat op jou wacht, in deze volgorde: ter beoordeling, vragen, (met wacht=true: agenten die niet verder kunnen of niet reageren), nieuwe berichten */
function aiBeoordelenBlok(wacht = false) {
  const vragen = [...d().projecten, ...d().taken].filter(x => (x.status !== "klaar" || x.ai?.aan) && isAi(x) && aiVraagOpen(x));   // uit alle lijsten: een agent die wacht, wil je zien
  const berichten = [...d().projecten, ...d().taken].filter(x => isAi(x) && aiBerichtLos(x)).sort((a, b) => String(b.ai.chat.at(-1).t).localeCompare(String(a.ai.chat.at(-1).t)));
  return aiKlaarBlok() + aiVragenBlok(vragen) + (wacht ? aiWachtBlok() : "") + aiBerichtenBlok(berichten);
}
// ---------- v185: eerlijk over AI (AI-verordening art. 50) ----------
// Alles wat een AI schreef, krijgt het tekstlabel "AI" met de naam van de agent, en machineleesbaar data-ai-gegenereerd="ja".
// Voorlezen (spraak.js) zegt erbij: "Bericht van AI-agent <naam>".
const aiBadge = () => `<span class="aiv-badge" title="Geschreven door een AI (kunstmatige intelligentie), niet door een mens">AI (KI)</span>`;
const aiLabel = (naam, px = 13) => `<span class="aiv-label" data-ai-gegenereerd="ja" data-ai-model="${esc(naam)}">${aiBadge()} ${aiLogo(naam, px)} ${esc(naam)}</span>`;
const aiTekstAttr = (naam) => ` data-ai-gegenereerd="ja" data-ai-naam="${esc(naam)}"`;
/** Door een AI-agent aangemaakt (taak/deelproject uit aiNieuw): naam van de agent, anders "" */
const aiGemaakt = (x) => { const l = (x?.ai?.log || []).find(l => l.door && l.door !== "jij" && /^Aangemaakt door /.test(l.tekst || "")); return l ? String(l.door) : ""; };
function aiBerichtenBlok(lijst) {
  lijst = lijst.filter(aiProjAan); if (!lijst.length) return "";
  return `<div class="paneel aibeoordeel aiberichten"><h3 style="margin-top:0" data-aantal="${lijst.length}" data-eenheid="bericht|berichten" data-sprong="💬 Nieuwe berichten">💬 Nieuwe berichten van je agenten</h3>
    ${aiGroepen(lijst, x => { const v = x.ai.chat.at(-1);
      return `<div class="airij"><div class="ibody"><a href="#" class="ititel" data-aiopen="${x.id}" data-aitype="${x.type}">${x.type === "project" ? pIcoon(x) + " " : ""}${esc(x.titel)}</a> <small class="hint">${aiLabel(v.naam || agentNaam(aiAgent(x)))} · ${esc(v.t ? fmtTijd(v.t) : "")}${x.status === "klaar" ? " · al goedgekeurd" : ""}</small>
        ${aiSindsHtml(x, "b:" + x.id)}
        ${aiInvoer(x, `<textarea data-aiantwoord="${x.id}" data-concept="${x.id}" rows="1" placeholder="Reageren (hoeft niet)…"></textarea>`, `<button type="button" class="knop klein" data-aiantwoordstuur="${x.id}" data-aitype="${x.type}">${aiStuurKnop(x, "Reageren", true)}</button>
        <button type="button" class="knop klein" data-aigelezen="${x.id}" data-aitype="${x.type}">✓ Gelezen</button>`)}</div></div>`; })}</div>`;
}
function aiVragenBlok(lijst) {
  lijst = lijst.filter(aiProjAan); if (!lijst.length) return "";
  return `<div class="paneel aibeoordeel aivragen"><h3 style="margin-top:0" data-aantal="${lijst.length}" data-eenheid="vraag|vragen" data-sprong="❓ Vragen">❓ Vragen van je agenten ${voorleesKnop("alle", "Lees alle vragen voor")}</h3>
    ${aiGroepen(lijst, x => { const v = x.ai.chat.at(-1);
      return `<div class="airij"><div class="ibody"><a href="#" class="ititel" data-aiopen="${x.id}" data-aitype="${x.type}">${x.type === "project" ? pIcoon(x) + " " : ""}${esc(x.titel)}</a> <small class="hint">${aiLabel(v.naam || agentNaam(aiAgent(x)))}</small>
        ${aiSindsHtml(x, "v:" + x.id)}
        ${aiInvoer(x, `<textarea data-aiantwoord="${x.id}" data-concept="${x.id}" rows="2" placeholder="Je antwoord…"></textarea>`, `<button type="button" class="knop klein prim" data-aiantwoordstuur="${x.id}" data-aitype="${x.type}">${aiStuurKnop(x, "Antwoorden", true)}</button>`)}</div></div>`; })}</div>`;
}
function aiKlaarBlok() {
  const alle = [...d().projecten, ...d().taken].filter(x => x.status !== "klaar" && isAi(x) && aiStatus(x) === "beoordelen" && aiProjAan(x));
  const gedempt = alle.filter(aiGedempt), tonen = voorkeur.lees("aiGedemptTonen", false);
  const lijst = tonen ? alle : alle.filter(x => !aiGedempt(x) || aiTijdelijkZien.has(x.id));
  const vink = gedempt.length ? `<label class="aigedemptvink hint"><input type="checkbox" data-actie="aiGedemptTonen"${tonen ? " checked" : ""}> 🔇 ${gedempt.length} gedempt${gedempt.length === 1 ? "e taak" : "e taken"} tonen</label>` : "";
  if (!lijst.length) return vink ? `<div class="paneel aibeoordeel aigedemptalleen"><b>🤖 Ter beoordeling</b> ${vink}</div>` : "";
  // per (hoofd)project met meer dan één ding te doen: in één keer
  const hoofd = (x) => { let p = x.type === "project" ? x : x.project ? project(x.project) : null; for (let i = 0; p?.ouder && project(p.ouder) && i < 10; i++) p = project(p.ouder); return p; };
  const projecten = [...new Set(lijst.map(hoofd).filter(Boolean))].filter(p => projectLive(p).length + projectGoed(p).length > 1);
  return `<div class="paneel aibeoordeel"><h3 style="margin-top:0" data-aantal="${lijst.length}" data-eenheid="taak|taken">🤖 Ter beoordeling <small class="hint">${lijst.length === 1 ? "een agent is klaar met één taak" : `je agenten zijn klaar met ${lijst.length} taken`}</small></h3>${vink}
    ${aiGroepen([...projecten.map(p => ({ alles: p })), ...lijst], x => x.alles
      ? `<div class="airij projallesrij"><div class="ibody"><a href="#" class="ititel" data-aiopen="${x.alles.id}" data-aitype="project">${pIcoon(x.alles)} ${esc(x.alles.titel)}</a> <small class="hint">in één keer</small></div>${projectAlleKnoppen(x.alles)}</div>`
      : aiKlaarKaart(x), x => !!vanGekoppeld(x.alles || x), x => x.alles || x)}</div>`;
}
/** Staat deze AI-taak ter beoordeling (de agent meldde hem klaar, nog niet goedgekeurd)? */
const aiTerBeoordeling = (x) => !!x && x.status !== "klaar" && isAi(x) && aiStatus(x) === "beoordelen";
/** Een nieuw bericht dat niet al in een kaart 'Ter beoordeling' staat (v166: die twee zijn samengevoegd tot één kaart) */
// v241: een antwoord bij een 🖐-taakje dat nog open staat, staat al bij 'Voor jou te doen' (niet nog eens als los bericht)
const aiBerichtLos = (x) => aiBerichtNieuw(x) && !aiTerBeoordeling(x) && !vjAntwoordOpen(x);
function vjAntwoordOpen(x) {
  const o = (x?.ai?.chat || []).at(-1)?.over; if (!o) return false;
  return voorJouItems().some(i => { const g = voorJouGesprek(i); return g.dr?.id === x.id && vjSleutels(g.dr, g.k).has(o); });
}
/** v170: 🔊 direct naast de tekst van een agent (zodat je hem ziet waar je leest). inhoud = al veilige HTML. */
const leesBij = (sleutel, inhoud, leestekst = "") => { const k = voorleesKnop(sleutel, "", leestekst); return k ? `<div class="aileesrij">${k}<div class="aileesinhoud">${inhoud}</div></div>` : inhoud; };
/** Tekst veilig als HTML, met klikbare https-links (enters blijven staan via white-space:pre-wrap van .aitekst) */
function tekstMetLinks(t) {
  return String(t ?? "").split(/(https:\/\/[^\s<>"'`]+)/g).map((deel, i) => {
    if (i % 2 === 0) return esc(deel);
    const schoon = deel.replace(/[.,;:!?)\]]+$/, ""), u = veiligeUrl(schoon);
    return (u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(schoon)}</a>` : esc(schoon)) + esc(deel.slice(schoon.length));
  }).join("");
}
/** v187: tijdstip van jouw laatste bericht in het gesprek ("" als je nog niets schreef) */
const aiIkT = (x) => String([...(x?.ai?.chat || [])].reverse().find(m => m.van === "ik")?.t || "");
/** v187: datum en tijd ("vandaag 14:05", "ma 7 december 09:12") */
const fmtWanneer = (iso) => iso && !isNaN(Date.parse(iso)) ? fmtDatum(dagStr(new Date(iso))) + " " + fmtTijd(iso) : "";
/** v187: is dit bestand van de agent nieuwer dan jouw laatste bericht in die taak? */
const bestandNieuw = (x, b) => b?.van === "ai" && !!b.tijd && String(b.tijd) > aiIkT(x);
// logboekdelen die geen inhoud zijn (staan al elders, of zijn alleen een status); 'Live gezet' hoort daar ook bij
const LOGRUIS = /^(Status: .*|Bericht \(zie gesprek\)|Vraag gesteld \(zie gesprek\)|Deeltaken bijgewerkt \(.*|Bestand: .*|(✅\s*|🚀\s*)?live gezet\b.*)$/i;
/** v187: alles wat de agent je stuurde sinds jouw laatste bericht: berichten en vragen uit het gesprek, zijn toelichting uit het
 *  logboek (zonder status/'Live gezet') en zijn bestanden. Oudste eerst; hooguit max stuks (eerder = hoeveel er niet bij staan). */
function aiSindsIk(x, max = 8) {
  const ikT = aiIkT(x), chat = (x?.ai?.chat || []).filter(m => m.van === "ai" && String(m.t || "") > ikT);
  const log = (x?.ai?.log || []).filter(l => l.door && l.door !== "jij" && String(l.t || "") > ikT)
    .map(l => ({ t: l.t, naam: String(l.door).replace(/ \(.*\)$/, ""), tekst: String(l.tekst || "").split(" — ").map(d => d.trim()).filter(d => d && !LOGRUIS.test(d)).join(" — ") }))
    .filter(l => l.tekst && !chat.some(m => String(m.tekst || "").includes(l.tekst)));
  const best = (x?.bestanden || []).filter(b => bestandNieuw(x, b)).map(b => ({ t: b.tijd, naam: b.door, bestand: b }));
  const alles = [...chat.map(m => ({ t: m.t, naam: m.naam, tekst: String(m.tekst || ""), vraag: !!m.vraag })), ...log, ...best]
    .sort((a, b) => String(a.t || "").localeCompare(String(b.t || "")));
  return { lijst: alles.slice(-max), eerder: Math.max(0, alles.length - max) };
}
/** Wat de agent bij het klaarmelden schreef (oude naam; v187: alles sinds jouw laatste bericht, zonder bestanden) */
const aiKlaarTekst = (x) => aiSindsIk(x).lijst.filter(v => !v.bestand);
/** v187: de berichten sinds jouw laatste bericht als HTML, licht gescheiden; elk bericht met het label AI (KI). */
function aiSindsHtml(x, sleutel) {
  const { lijst, eerder } = aiSindsIk(x), std = agentNaam(aiAgent(x));
  if (!lijst.length) return "";
  const meer = lijst.length > 1;
  const html = (eerder ? `<div class="hint aisindseerder">… en ${eerder} eerder${eerder === 1 ? " bericht" : "e berichten"} sinds jouw laatste bericht (zie het gesprek)</div>` : "")
    + lijst.map(v => {
      const naam = v.naam || std, kop = `<small class="hint aisindskop">${aiBadge()} ${esc(naam)} · ${esc(fmtWanneer(v.t))}${v.vraag ? " · ❓ vraag" : ""}</small>`;
      if (v.bestand) return `<div class="aisinds aisindsbestand"${aiTekstAttr(naam)}>${meer ? kop : ""}<div>${bestandIcoon(v.bestand.type)} ${bestandKnop(x, v.bestand)} <span class="bestandnieuw" title="Nieuwer dan jouw laatste bericht">● nieuw</span> <small class="hint">${esc(grootteTekst(v.bestand.grootte))}${meer ? "" : " · " + esc(fmtWanneer(v.t))}</small></div></div>`;
      return `<div class="aisinds"${aiTekstAttr(naam)}>${meer ? kop : ""}<div class="aitekst"${aiTekstAttr(naam)}>${tekstMetLinks(v.tekst)}</div></div>`;
    }).join("");
  return sleutel ? leesBij(sleutel, html) : html;   // voorlezen leest de .aitekst-delen ("Bericht van AI-agent <naam>: …")
}
/** Knoppen bij iets dat ter beoordeling staat (v166). Met testomgeving (testlink of open deeltaak 'Live zetten'):
 *  🔍 Bekijken en testen (nieuw tabblad, alleen met testlink) · 🚀 Goedkeuren en live zetten · ↩ Terug. Anders: ✓ Goedkeuren · ↩ Terug. */
/** v172: de knop naar de testomgeving — overal precies dezelfde (ter beoordeling, vragen, berichten; AI-scherm, Vandaag, taakvenster),
 *  altijd als eerste knop. Alleen als de agent een testlink meldde. */
function aiBekijkKnop(x) {
  const url = testlinkVan(x);
  if (!url) return "";
  // v173: kan de site niet in een frame (weigert insluiten of heeft een inlog nodig), dan opent de knop de testomgeving zelf in een
  // nieuw tabblad — daar ben je ingelogd en zie je echt wat er gebeurd is. De knoppen blijven dan hier in Tijdkompas.
  if (!insluitbaar(url)) return `<a class="knop klein aibekijk" data-extern href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Opent de testomgeving in een nieuw tabblad (daar ben je ingelogd). ${aiTerBeoordeling(x) ? "Goedkeuren of terugsturen" : "Reageren"} doe je daarna hier in Tijdkompas.">🔍 <span class="klang">Bekijken en testen</span><span class="kkort">Bekijken</span></a>`;
  return `<a class="knop klein aibekijk" href="bekijk.html?taak=${encodeURIComponent(x.id)}" target="_blank" rel="noopener" title="Opent in een nieuw tabblad: de testomgeving met bovenin de knoppen ${aiTerBeoordeling(x) ? "goedkeuren en terugsturen" : "om te reageren"}">🔍 <span class="klang">Bekijken en testen</span><span class="kkort">Bekijken</span></a>`;
}
/** Reageervak (vraag/bericht) met de knoppen; met testlink staat 🔍 vooraan in de knoppenrij en krijgt het tekstvak de hele breedte */
function aiInvoer(x, vak, knoppen) {
  const bk = aiBekijkKnop(x);
  return bk ? `<div class="aiinvoer metbekijk">${spraakVak(vak)}<div class="aiknoppen">${bk}${knoppen}</div></div>` : `<div class="aiinvoer">${spraakVak(vak)}${knoppen}</div>`;
}
/** extra (v190): knoppen die er los van horen (🔇 Dempen) — uiterst rechts, na een scheiding, nooit naast of onder Goedkeuren */
function aiKlaarKnoppen(x, goedTekst = "✓ Goedkeuren", extra = "") {
  const naam = esc(agentNaam(aiAgent(x))), test = testlinkVan(x), lk = aiLiveKnop(x);
  const wachtLive = lk.includes("⏳");   // akkoord al gegeven (oude knop 🚀 of 'Alles live zetten'): de agent is ermee bezig
  const bekijk = aiBekijkKnop(x);
  const goed = (test || aiLiveOpen(x)) && !wachtLive
    ? `<button type="button" class="knop klein prim" data-aigoedlive="${x.id}" data-aitype="${x.type}" title="Goedkeuren en ${naam} akkoord geven om het live te zetten; daarmee is de taak voor jou af (${naam} meldt zich alleen nog als het niet lukt)">🚀 <span class="klang">Goedkeuren en live zetten</span><span class="kkort">Goedkeuren + live</span></button>`
    : `${wachtLive ? lk : ""}<button type="button" class="knop klein prim" data-aigoed="${x.id}" data-aitype="${x.type}">${goedTekst}</button>`;
  const promoot = !wachtLive && heeftVersies(x, projectTitelsVan(x))
    ? `<button type="button" class="knop klein" data-aipromoot="${x.id}" data-aitype="${x.type}" title="Goedkeuren en ${naam} opdracht geven deze versie te promoten tot nieuwe stabiele versie; je kiest zo het versienummer">⬆ <span class="klang">Goedkeuren en promoten</span><span class="kkort">Promoten</span></button>` : "";
  return `<div class="aiknoppen">${bekijk}${goed}${promoot}<button type="button" class="knop klein" data-aiterug="${x.id}" data-aitype="${x.type}">↩ <span class="klang">Terug naar ${naam}</span><span class="kkort">Terug</span></button>${extra ? `<span class="aiknopscheid" aria-hidden="true"></span>${extra}` : ""}</div>`;
}
/** Eén kaart per taak ter beoordeling: titel, agent, wat hij schreef (volledig, met enters en links) en de knoppen */
function aiKlaarKaart(x) {
  const naam = agentNaam(aiAgent(x)), delen = aiSindsIk(x).lijst, test = testlinkVan(x);
  const stil = aiGedempt(x);
  return `<div class="airij aiklaar${stil ? " aigedempt" : ""}" data-id="${x.id}" data-type="${x.type}"><div class="ibody">${stil ? `<small class="hint">🔇 gedempt</small> ` : ""}<a href="#" class="ititel" data-aiopen="${x.id}" data-aitype="${x.type}">${x.type === "project" ? pIcoon(x) + " " : ""}${esc(x.titel)}</a> <small class="hint">${aiLabel(naam)}${delen.at(-1)?.t ? " · " + esc(fmtTijd(delen.at(-1).t)) : ""}${test ? " · 🔍 staat in een testomgeving" : ""}</small> ${delen.length ? "" : voorleesKnop("k:" + x.id, "", `${x.titel}: AI-agent ${naam} is klaar, ter beoordeling.`)}
    ${aiSindsHtml(x, "k:" + x.id)}
    ${aiKlaarKnoppen(x, undefined, `<button type="button" class="knop klein aidemp" data-actie="aiDemp" data-w="${x.id}" title="${stil ? "Weer gewoon tonen en meetellen" : "Verbergen tot je tijd hebt om te testen; komt vanzelf terug als de agent een nieuw bericht of een vraag stuurt"}">${stil ? "🔔 Weer tonen" : "🔇 Dempen"}</button>`)}</div></div>`;
}
const aiItem = (id, type) => type === "project" ? project(id) : taak(id);
function aiLog(x, tekst, door = "jij") {
  x.ai = { ...(x.ai || {}), log: [...(x.ai?.log || []), { id: "l" + Date.now().toString(36), t: new Date().toISOString(), door, tekst: String(tekst).slice(0, 4000) }].slice(-30) };
}
/** Goedkeuren = echt afvinken. Bij een project gaan de open taken erin mee (die vielen onder de AI). */
function aiGoedkeuren(x) {
  if (!x) return;
  const open = x.type === "project" ? d().taken.filter(t => t.project === x.id && t.status !== "klaar") : [];
  if (open.length && !confirm(`„${x.titel}” goedkeuren en afvinken? Ook de ${open.length} open ${open.length === 1 ? "taak" : "taken"} in dit project ${open.length === 1 ? "wordt" : "worden"} afgevinkt.`)) return;
  aiGoedkeurenZelf(x, open);
  toast(`✓ „${x.titel}” goedgekeurd en afgevinkt`); render();
}
function aiGoedkeurenZelf(x, open = []) {
  aiZetGelezen(x);   // v166: het bericht bij deze taak komt niet terug onder 'Nieuwe berichten'
  const voor = { ai: aiStatus(x), ...(x.ai?.opmerking ? { opmerking: x.ai.opmerking } : {}) };   // om bij heropenen terug te zetten (bijv. weer ter beoordeling)
  aiLog(x, "Goedgekeurd en afgevinkt");
  x.ai = { ...x.ai, status: "open", opmerking: "" };
  for (const t of open) rondAf(t, null);
  rondAf(x, null, new Date(), voor);
}
/** "🚀 Goedkeuren en live zetten" (v166): de agent krijgt in het gesprek het akkoord om live te zetten (dat geeft hem een
 *  seintje, ook bij een goedgekeurde taak) en de taak is meteen goedgekeurd: één klik. Daarna is hij voor jou af (v174): de agent
 *  hoeft niets meer te melden, alleen een vraag als het niet lukt. bevestigd = al gevraagd (bekijk-tabblad): dan hier geen pop-up. */
function aiGoedLive(x, bevestigd = false) {
  if (!x || x.status === "klaar" || !isAi(x)) return false;
  const open = x.type === "project" ? d().taken.filter(t => t.project === x.id && t.status !== "klaar") : [];
  if (open.length && !bevestigd && !confirm(`„${x.titel}” goedkeuren en live laten zetten? Ook de ${open.length} open ${open.length === 1 ? "taak" : "taken"} in dit project ${open.length === 1 ? "wordt" : "worden"} afgevinkt.`)) return false;
  aiStuur(x, "🚀 Zet het live — goedgekeurd; je hoeft niets meer te melden. Lukt het niet, stel dan een vraag.");
  aiGoedkeurenZelf(x, open);
  return true;
}
/** v253: titels van het project van x en alle bovenliggende projecten (voor de regel 'BKOS' bij promoten) */
function projectTitelsVan(x) {
  const uit = []; let p = x?.type === "project" ? x : x?.project ? project(x.project) : null;
  for (let i = 0; p && i < 10; i++) { uit.push(String(p.titel || "")); p = p.ouder ? project(p.ouder) : null; }
  return uit;
}
/** v253 "⬆ Goedkeuren en promoten": kies de versie (volgende patch/minor/major van de stabiele versie, of zelf typen); daarna is de
 *  taak goedgekeurd zoals met ✓ Goedkeuren en krijgt de agent in het gesprek de opdracht "Goedgekeurd en promoten naar <versie>". */
function aiPromootVenster(x) {
  if (!x || x.status === "klaar" || !isAi(x)) return;
  const stabiel = stabieleVersie(x), keuzes = volgendeVersies(stabiel), soort = ["patch", "minor", "major"];
  dlg2.innerHTML = `<form method="dialog" id="promootForm"><div class="dkop"><h2>⬆ Goedkeuren en promoten</h2><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf"><p style="margin-top:0"><b>${esc(x.titel)}</b></p>
      <p class="hint" style="margin:0">${stabiel ? `Huidige stabiele versie: <b>${esc(stabiel)}</b>. Naar welke versie promoten?` : "Geen stabiele versie gevonden in de berichten van de agent. Typ het versienummer."}</p>
      <div class="promootkeuzes">${keuzes.map((v, i) => `<label class="schakel"><input type="radio" name="promootv" value="${esc(v)}"${i === 0 ? " checked" : ""}> <b>${esc(v)}</b> <small class="hint">${soort[i]}</small></label>`).join("")}
        <label class="schakel"${keuzes.length ? "" : ' hidden'}><input type="radio" name="promootv" value="ander"${keuzes.length ? "" : " checked"}> Ander versienummer…</label>
        <label class="veld"${keuzes.length ? " hidden" : ""} id="promootAnderVeld">Versienummer<input type="text" id="promootAnder" inputmode="decimal" autocomplete="off" placeholder="bv. 0.2.6" maxlength="40"></label></div>
      <p class="hint" id="promootFout" style="margin:0;color:var(--rood,#c00)" hidden>Dat is geen geldig versienummer (bv. 0.2.6).</p></div>
    <div class="dvoet"><div class="rechts"><button type="button" class="knop" data-sluit>Annuleren</button><button type="button" class="knop prim" data-promootok>⬆ Goedkeuren en promoten</button></div></div></form>`;
  const anderVeld = $("#promootAnderVeld", dlg2), ander = $("#promootAnder", dlg2);
  dlg2.onchange = (e) => { if (e.target.name === "promootv") { anderVeld.hidden = e.target.value !== "ander"; if (!anderVeld.hidden) ander.focus(); } };
  dlg2.onclick = (e) => {
    if (!e.target.closest("[data-promootok]")) return;
    const k = $("input[name=promootv]:checked", dlg2)?.value || "ander";
    const v = (k === "ander" ? ander.value : k).trim().replace(/^v(?=\d)/i, "");
    if (!geldigeVersie(v)) { $("#promootFout", dlg2).hidden = false; ander.focus(); return; }
    const open = x.type === "project" ? d().taken.filter(t => t.project === x.id && t.status !== "klaar") : [];
    if (open.length && !confirm(`„${x.titel}” goedkeuren en promoten naar ${v}? Ook de ${open.length} open ${open.length === 1 ? "taak" : "taken"} in dit project ${open.length === 1 ? "wordt" : "worden"} afgevinkt.`)) return;
    dlg2.onclick = null; dlg2.onchange = null; dlg2.close();
    aiStuur(x, `⬆ Goedgekeurd en promoten naar ${v}${stabiel ? ` (stabiel was ${stabiel})` : ""}. Promoot deze versie tot nieuwe stabiele versie ${v} en zet hem live; je hoeft niets meer te melden. Lukt het niet, stel dan een vraag.`);
    aiGoedkeurenZelf(x, open);
    toast(`⬆ „${x.titel}” goedgekeurd; ${agentNaam(aiAgent(x))} promoot naar ${v}`); render();
  };
  dlg2.returnValue = ""; dlg2.showModal();
  if (!keuzes.length) ander.focus();
}
function aiGoedLiveKlik(x) {
  if (aiGoedLive(x)) { toast(`🚀 „${x.titel}” goedgekeurd; ${agentNaam(aiAgent(x))} zet het live`); render(); }
}
// ---------- Bekijk-tabblad (bekijk.html, v166) ----------
// Het bekijk-tabblad toont de testomgeving met bovenin de knoppen, maar heeft zelf geen cloudverbinding (twee verbindingen die
// allebei schrijven kunnen botsen). Het vraagt via een BroadcastChannel (alleen deze site, niet over het netwerk) welk open
// Tijdkompas-tabblad de taak heeft, en laat precies dát tabblad de knop uitvoeren: dezelfde code, opslag en synchronisatie als
// een klik in de app zelf. Geen open Tijdkompas: dan zegt het tabblad dat en kun je het hier openen.
const bekijkTab = Math.random().toString(36).slice(2, 12);
function bekijkInfo(x) {
  const open = x.type === "project" ? d().taken.filter(t => t.project === x.id && t.status !== "klaar").length : 0;
  return { titel: String(x.titel || "").slice(0, 300), agent: agentNaam(aiAgent(x)), testlink: testlinkVan(x), klaar: x.status === "klaar",
           beoordelen: aiTerBeoordeling(x), live: !!testlinkVan(x) || aiLiveOpen(x), open,
           // v172: bij een vraag of nieuw bericht toont het bekijk-tabblad 'Reageren' (met de tekst van de agent erbij)
           vraag: aiVraagOpen(x), bericht: !aiVraagOpen(x) && aiBerichtNieuw(x), laatste: String([...(x.ai?.chat || [])].reverse().find(c => c.van === "ai")?.tekst || "").slice(0, 2000),
           // v187: alles sinds jouw laatste bericht (berichten, toelichting, bestanden met datum en tijd)
           sinds: aiSindsIk(x).lijst.map(v => ({ wanneer: fmtWanneer(v.t), vraag: !!v.vraag, tekst: v.bestand ? "" : v.tekst.slice(0, 2000), bestand: v.bestand ? String(v.bestand.naam) : "", bestandId: v.bestand ? String(v.bestand.id) : "", bekijkbaar: !!v.bestand && bestandBekijkbaar(v.bestand) })),
           concept: conceptVan(x.id).slice(0, 4000) };   // v184: half getypt antwoord, zodat je in het bekijk-tabblad verder kunt
}
try {
  const kanaal = new BroadcastChannel("tijdkompas-bekijk");
  kanaal.onmessage = (e) => {
    const m = e.data; if (!m || typeof m !== "object" || typeof m.id !== "string" || typeof m.vraag !== "string") return;
    const x = taak(m.id) || project(m.id), mag = x && isAi(x);
    if (m.soort === "wie") { kanaal.postMessage({ soort: "hier", vraag: m.vraag, tab: bekijkTab, zichtbaar: document.visibilityState === "visible", info: mag ? bekijkInfo(x) : null }); return; }
    if (m.soort === "concept") {   // v184: het bekijk-tabblad typt een antwoord; elk Tijdkompas-tabblad bewaart het (zelfde gegevens)
      if (!mag || typeof m.tekst !== "string") return;
      conceptWacht.delete(x.id); clearTimeout(conceptTimers.get(x.id)); conceptTimers.delete(x.id);
      if (conceptZet(x.id, m.tekst)) { bewaarStil(); planSchrijven(); conceptVul(main); if (dlg.open) conceptVul(dlg); }
      kanaal.postMessage({ soort: "conceptok", vraag: m.vraag }); return;
    }
    if (m.soort !== "doe" || m.aan !== bekijkTab) return;
    if (m.actie === "bestand") {   // v190: downloadlink voor een bestand bij deze taak (alleen jouw eigen tabbladen op deze site)
      const b = mag && (x.bestanden || []).find(y => y.id === m.tekst);
      if (!b) { kanaal.postMessage({ soort: "gedaan", vraag: m.vraag, ok: false, tekst: "Dit bestand staat niet (meer) bij de taak." }); return; }
      const wijze = bestandOpenWijze(b, x);   // v216: in je eigen map → de link naar je Drive/OneDrive
      if (wijze.via === "web") { kanaal.postMessage({ soort: "gedaan", vraag: m.vraag, ok: true, tekst: wijze.url }); return; }
      if (wijze.via === "jemap") {   // v224 (alleen uit je map): eerst naar je map als het er nog niet staat; dat kan even duren
        kanaal.postMessage({ soort: "bezig", vraag: m.vraag });
        bestandInJeMap(x, b).then(p => kanaal.postMessage(p.web ? { soort: "gedaan", vraag: m.vraag, ok: true, tekst: p.web }
            : { soort: "gedaan", vraag: m.vraag, ok: false, tekst: `„${b.naam}” staat in je map; open het in Tijdkompas zelf om het te downloaden.` }),
          e => kanaal.postMessage({ soort: "gedaan", vraag: m.vraag, ok: false, tekst: String(e?.message || e).slice(0, 400) }));
        return;
      }
      if (wijze.via !== "kv") { kanaal.postMessage({ soort: "gedaan", vraag: m.vraag, ok: false, tekst: wijze.reden || "Open dit bestand in Tijdkompas zelf." }); return; }
      // v223: eerst de kopie bij Tijdkompas; lukt dat niet (v224: ook als die kopie al weg is) en staat het in je Drive/OneDrive, dan die link
      kvOpenLink(x, b, { dl: !bestandBekijkbaar(b) }).then(url => kanaal.postMessage({ soort: "gedaan", vraag: m.vraag, ok: true, tekst: url }),
        e => kanaal.postMessage(wijze.terug?.via === "web" ? { soort: "gedaan", vraag: m.vraag, ok: true, tekst: wijze.terug.url }
          : { soort: "gedaan", vraag: m.vraag, ok: false, tekst: String(e?.message || e).slice(0, 300) }));
      return;
    }
    let ok = false, tekst = "";
    if (!mag) tekst = "Deze taak staat niet (meer) in Tijdkompas.";
    else if (x.status === "klaar") tekst = "Deze taak is al goedgekeurd.";
    else if (m.actie === "goedlive" || m.actie === "goed") {
      ok = m.actie === "goedlive" ? aiGoedLive(x, true) : (aiGoedkeurenZelf(x, x.type === "project" ? d().taken.filter(t => t.project === x.id && t.status !== "klaar") : []), true);
      if (ok) { tekst = m.actie === "goedlive" ? `Goedgekeurd; ${agentNaam(aiAgent(x))} zet het live.` : "Goedgekeurd."; toast(`${m.actie === "goedlive" ? "🚀" : "✓"} „${x.titel}” goedgekeurd (vanuit het bekijk-tabblad)`); }
    } else if (m.actie === "terug" || m.actie === "reageer") {
      const hoe = aiBericht(x, m.tekst); ok = !!hoe;
      tekst = hoe === "terug" ? `Teruggestuurd naar ${agentNaam(aiAgent(x))}.` : hoe ? `Bericht verstuurd naar ${agentNaam(aiAgent(x))}.` : "Schrijf eerst wat er anders moet.";
      if (ok) toast(`↩ „${x.titel}” ${hoe === "terug" ? "teruggestuurd" : "bericht gestuurd"} naar ${agentNaam(aiAgent(x))} (vanuit het bekijk-tabblad)`);
    }
    kanaal.postMessage({ soort: "gedaan", vraag: m.vraag, ok, tekst });
    if (ok) render();
  };
} catch {}   // oude browser zonder BroadcastChannel: het bekijk-tabblad zegt dan dat het Tijdkompas niet vindt
// ---------- In één keer, per project (v165): alles live zetten / alle taken ter beoordeling goedkeuren ----------
/** Alles onder een project: zijn taken, deelprojecten en hun taken (open) */
function projectInhoud(p) {
  const uit = [], gezien = new Set([p.id]);
  const ga = (q) => { for (const t of takenVan(q.id)) uit.push(t); for (const dp of deelprojecten(q.id)) if (!gezien.has(dp.id)) { gezien.add(dp.id); uit.push(dp); ga(dp); } };
  ga(p); return uit.filter(x => x.status !== "klaar");
}
/** Waar nu een knop "🚀 Live zetten" zou staan (ook het project zelf) */
const projectLive = (p) => [p, ...projectInhoud(p)].filter(x => x.status !== "klaar" && isAi(x) && aiLiveKnop(x).includes("data-ailive"));
/** Taken (geen deelprojecten: die vinken hun open taken mee af) die ter beoordeling staan */
const projectGoed = (p) => projectInhoud(p).filter(x => x.type === "taak" && isAi(x) && aiStatus(x) === "beoordelen");
function projectAlleKnoppen(p) {
  if (!p || p.type !== "project") return "";
  const live = projectLive(p), goed = projectGoed(p);
  if (!live.length && !goed.length) return "";
  return `<div class="aiknoppen projalles">${live.length ? `<button type="button" class="knop klein prim" data-projlive="${esc(p.id)}" title="Voor elke taak met een open deeltaak 'Live zetten': akkoord geven, zoals de knop 🚀 per taak">🚀 Alles live zetten (${live.length})</button> ` : ""}${goed.length ? `<button type="button" class="knop klein${live.length ? "" : " prim"}" data-projgoed="${esc(p.id)}" title="Alle taken in dit project die ter beoordeling staan goedkeuren en afvinken">✓ Alles goedkeuren (${goed.length})</button>` : ""}</div>`;
}
const titelsLijst = (l) => l.slice(0, 12).map(x => "• " + x.titel).join("\n") + (l.length > 12 ? `\n… en nog ${l.length - 12}` : "");
/** Uitvoeren na één bevestiging → true als er iets gebeurde */
function projectAlles(soort, p) {
  if (!p) return false;
  if (soort === "live") {
    const l = projectLive(p); if (!l.length) return false;
    if (!confirm(`${l.length === 1 ? "Deze taak" : `Deze ${l.length} taken`} uit „${p.titel}” live zetten? De agent krijgt een seintje, zet het live en meldt waar het staat. Daarna keur je goed.\n\n${titelsLijst(l)}`)) return false;
    for (const x of l) aiStuur(x, "🚀 Zet het live — akkoord.");   // één ronde bijwerken van de AI-link → één seintje per agent
    toast(`🚀 ${l.length} ${l.length === 1 ? "taak gaat" : "taken gaan"} live`); render(); return true;
  }
  const l = projectGoed(p); if (!l.length) return false;
  if (!confirm(`${l.length === 1 ? "Deze taak" : `Deze ${l.length} taken`} uit „${p.titel}” goedkeuren en afvinken?\n\n${titelsLijst(l)}`)) return false;
  for (const x of l) aiGoedkeurenZelf(x);
  toast(`✓ ${l.length} ${l.length === 1 ? "taak" : "taken"} goedgekeurd en afgevinkt`); render(); return true;
}
/** Heropenen met een melding waar hij terechtkwam (een AI-taak gaat terug naar waar hij stond: bijv. weer ter beoordeling) */
function heropenMeld(x) {
  const st = heropen(x);
  toast(st ? `↺ „${x.titel}” heropend — weer: ${AISTATUS[st].toLowerCase()}` : `↺ „${x.titel}” heropend`);
}
/** Tekst op de knop Heropenen: bij een AI-taak waar hij weer heen gaat */
const heropenKnop = (c) => { const v = isAi(c) ? voorAfVan(c) : null; return v ? `↺ Heropenen <small>(weer: ${esc(AISTATUS[v.ai].toLowerCase())})</small>` : "↺ Heropenen"; };
/** "↩ Terug naar <agent>": het taakvenster openen bij het berichtvak van het gesprek. Wat je daar verstuurt, stuurt de
 *  taak terug (zie aiBericht). Geen pop-up: daarin kon je geen enters typen. */
function aiTerug(x) {
  if (!x) return;
  if (!(dlg.open && $$(".aigesprek [data-aichatstuur]", dlg).some(b => b.dataset.aichatstuur === x.id))) openEditor(x);
  // v252: meteen (nog binnen je tik) de cursor in het berichtvak: dan opent het toetsenbord van een telefoon direct, in plaats van
  // dat je nog een keer in het vak moest tikken terwijl het venster nog aan het scrollen was
  if (!naarBerichtvak(dlg)) setTimeout(() => naarBerichtvak(dlg), 0);
}
/** Naar het berichtvak van het AI-gesprek in een venster scrollen en de cursor erin zetten */
function naarBerichtvak(root) {
  const vak = $(".aigesprek [data-aichattekst]", root); if (!vak) return false;
  try { vak.focus({ preventScroll: true }); } catch { vak.focus(); }
  // v252: op een aanraakscherm niet vloeiend: dat liep door het opkomende toetsenbord heen en liet het venster heen en weer springen
  const aanraak = matchMedia("(pointer: coarse)").matches;
  vak.scrollIntoView({ behavior: aanraak ? "auto" : "smooth", block: "center" });
  return true;
}
/** Stuurt een bericht van jou deze taak terug? Ja als de agent hem ter beoordeling zette (klaar meldde) en hij nog niet is goedgekeurd */
/** Wie dit schrijft of toewijst (T2): je eigen inlog. Zonder inlog niets (dan telt het als oud bericht in je eigen lijst). */
const ikUid = () => sessie.ik ? { uid: sessie.ik } : {};
const ikDoor = () => sessie.ik ? { door: sessie.ik } : {};
const aiTerugBijBericht = (x) => !!x && x.status !== "klaar" && isAi(x) && aiStatus(x) === "beoordelen";
/** Tekst op de verstuurknop: maakt duidelijk dat versturen de taak terugstuurt */
const aiStuurKnop = (x, gewoon, kort = false) => aiTerugBijBericht(x) ? (kort ? "↩ Terugsturen" : "↩ Terugsturen met dit bericht") : gewoon;
/** Bericht van jou aan de agent (taakvenster of AI-scherm). Staat de taak ter beoordeling, dan is het terugsturen: het bericht komt
 *  in het gesprek én als opmerking bij de taak, de status gaat terug naar "open" en de agent krijgt 'teruggestuurd' (met seintje).
 *  Geeft "terug", "bericht" of "" (niets verstuurd) terug. */
function aiBericht(x, tekst) {
  tekst = String(tekst || "").trim().slice(0, 4000);
  if (!x || !tekst) return "";
  if (!aiTerugBijBericht(x)) return aiStuur(x, tekst) ? "bericht" : "";
  conceptWeg(x.id);
  const t = new Date().toISOString();
  x.ai = { ...x.ai, chat: [...(x.ai?.chat || []), { id: "c" + Date.now().toString(36), t, van: "ik", ...ikUid(), tekst }].slice(-100) };
  aiLog(x, "Teruggestuurd: " + tekst);
  x.ai = { ...x.ai, status: "open", opmerking: tekst.slice(0, 2000) };
  bewaar(); aiSnel(); return "terug";
}
// ---------- v184: concept-antwoorden aan een agent ----------
// Wat je in een antwoordvak typt, wordt (na een korte pauze) bewaard in je gebruikersdocument (eigen veld aiConcept, alleen jouw
// account; bij Lokaal/Demo alleen in deze browser) en komt terug bij heropenen, na herladen en op je andere apparaten.
// Zolang er tekst staat, kan ✓ Gelezen (of goedkeuren in het taakvenster) niet: dan ben je aan het antwoorden en zou je het kwijtraken.
const conceptWacht = new Map(), conceptTimers = new Map();
const conceptVan = (id) => conceptWacht.has(id) ? conceptWacht.get(id) : String(d().aiConcept?.[id]?.tekst || "");
function conceptZet(id, tekst) {
  const D = d(), nu = String(tekst || "").slice(0, 4000), vol = nu.trim() ? nu : "";
  if (String(D.aiConcept?.[id]?.tekst || "") === vol) return false;
  const c = { ...(D.aiConcept || {}) };
  if (vol) c[id] = { tekst: vol, t: new Date().toISOString() }; else delete c[id];
  D.aiConcept = Object.fromEntries(Object.entries(c).sort((a, b) => String(b[1]?.t || "").localeCompare(String(a[1]?.t || ""))).slice(0, 30));
  return true;
}
/** Na het versturen: concept weg (de aanroeper bewaart) */
function conceptWeg(id) { clearTimeout(conceptTimers.get(id)); conceptTimers.delete(id); conceptWacht.delete(id); conceptZet(id, ""); }
function conceptNu() {     // alles wat nog op de pauze wacht meteen bewaren (scherm gaat dicht, tabblad naar achtergrond)
  if (!conceptWacht.size) return;
  let veranderd = false;
  for (const [id, t] of conceptWacht) { clearTimeout(conceptTimers.get(id)); veranderd = conceptZet(id, t) || veranderd; }
  conceptWacht.clear(); conceptTimers.clear();
  if (veranderd) { bewaarStil(); planSchrijven(); }
}
function conceptLater(vak) {
  const id = vak.dataset.concept; if (!id) return;
  conceptWacht.set(id, vak.value); clearTimeout(conceptTimers.get(id));
  conceptTimers.set(id, setTimeout(() => {
    conceptTimers.delete(id); if (!conceptWacht.has(id)) return;
    const t = conceptWacht.get(id); conceptWacht.delete(id);
    if (conceptZet(id, t)) { bewaarStil(); planSchrijven(); }
    conceptStaat(document);
  }, 700));
}
/** Lege antwoordvakken vullen met hun concept (één vak per taak), daarna knoppen en labels bijwerken */
function conceptVul(root) {
  const gevuld = new Set();
  for (const t of $$("textarea[data-concept]", root)) {
    const id = t.dataset.concept;
    if (t.value.trim()) { gevuld.add(id); continue; }
    if (gevuld.has(id) || document.activeElement === t) continue;
    const c = conceptVan(id); if (c) { t.value = c; gevuld.add(id); }
  }
  conceptStaat(root);
}
function conceptStaat(root) {
  const vol = new Set($$("textarea[data-concept]", root).filter(t => t.value.trim()).map(t => t.dataset.concept));
  for (const b of $$("[data-aigelezen],[data-aigoed],[data-aigoedlive],[data-aipromoot]", root)) {
    const id = b.dataset.aigelezen || b.dataset.aigoed || b.dataset.aigoedlive || b.dataset.aipromoot, blok = vol.has(id);
    if (blok === b.classList.contains("conceptblok")) continue;
    b.classList.toggle("conceptblok", blok); b.disabled = blok;
    if (blok) { b.dataset.titelWas = b.title || ""; b.title = "Je bent een antwoord aan het schrijven — verstuur het, of maak het vak leeg"; }
    else { b.title = b.dataset.titelWas || ""; delete b.dataset.titelWas; }
  }
  for (const t of $$("textarea[data-concept]", root)) {
    const vak = t.closest(".aiinvoer"); if (!vak) continue;      // label onder het vak (de rij zelf is flex)
    let l = vak.nextElementSibling?.classList.contains("conceptlabel") ? vak.nextElementSibling : null;
    const tekst = !t.value.trim() ? "" : conceptWacht.has(t.dataset.concept) ? "concept…" : "✓ concept bewaard";
    if (!tekst) { l?.remove(); continue; }
    if (!l) { l = document.createElement("small"); l.className = "hint conceptlabel"; l.setAttribute("aria-live", "polite"); vak.after(l); }
    if (l.textContent !== tekst) l.textContent = tekst;
  }
}
document.addEventListener("input", (e) => { const t = e.target?.closest?.("textarea[data-concept]"); if (t) { conceptLater(t); conceptStaat(t.closest("dialog") || main); } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") conceptNu(); });
window.addEventListener("pagehide", conceptNu);
/** Meldingen van je AI('s) verwerken: status, deeltaken en toelichting bij de taak zetten, daarna de melding opruimen */
let aiBezig = false;
/** Een agent meldt dat hij niet verder kan (of weer wel) — staat bovenaan Vandaag, op al je apparaten */
function aiWachtZet(t, m) {
  const D = d(); D.aiWacht ||= {};
  aiWachtEinde(t.aid, m.tijd?.toDate?.()?.toISOString?.());   // v238: ook als er een andere 'wacht' voor in de plaats komt
  if (!m.wacht) { delete D.aiWacht[t.aid]; return; }
  let w = {}; try { w = JSON.parse(m.wacht) || {}; } catch {}
  D.aiWacht[t.aid] = { soort: w.soort || "anders", tekst: String(w.tekst || "").slice(0, 600), waar: String(w.waar || "").slice(0, 100), tot: w.tot || "",
    t: m.tijd?.toDate?.()?.toISOString?.() || new Date().toISOString(), naam: t.naam, door: String(m.door || "").slice(0, 60), taak: m.taak };
  if (D.aiWacht[t.aid].soort === "limiet") aiLimietOnthoud();
}
/** Melding met 'gebruik' (hoe vol tegoed/limiet is): bij de agent bewaren (aiGebruik[aid], in je gebruikersdocument, zodat
 *  elk apparaat het ziet — oudere apparaten laten dat veld met rust). Tokens en aanvragen per aanroep telt Tijdkompas per dag op.
 *  Geeft true als er iets veranderde. */
function aiGebruikZet(t, m) {
  let g = null; try { g = veiligGebruik(JSON.parse(m.gebruik)); } catch {}
  if (!g) return false;
  const D = d(); D.aiGebruik ||= {};
  const oud = D.aiGebruik[t.aid] || {}, tijd = m.tijd?.toDate?.()?.toISOString?.() || new Date().toISOString();
  if (oud.t && oud.t > tijd && !g.run) return false;          // oudere stand dan wat er al staat
  const datum = dagStr(new Date(tijd));
  let dag = oud.dag?.datum === datum ? { ...oud.dag } : oud.dag?.datum > datum ? null : { datum, in: 0, uit: 0, aanvragen: 0 };
  if (dag && g.run) for (const k of ["in", "uit", "aanvragen"]) dag[k] = (dag[k] || 0) + (g.run[k] || 0);
  const { run, ...rest } = g;
  const nieuw = { ...oud, ...rest, dag: dag || oud.dag };
  if (!(oud.t && oud.t > tijd)) nieuw.t = tijd;
  if (g.tegoed) nieuw.tegoedT = tijd;
  const schoon = veiligGebruik(nieuw);
  if (!schoon) return false;
  D.aiGebruik[t.aid] = schoon;
  // v232: een periode van 5 uur / 1 week in de planning volgt deze stand (en leert de kalibratie bij); v234: ook als hij als dagen/week is ingesteld
  (D.instellingen?.aiPlan?.[t.aid]?.periodes || []).forEach((p, i) => {
    const v = gebruikSleutel(p) ? g[gebruikSleutel(p)] : null;
    if (v && tijd > (p.t || "")) aiStandZet(t.aid, i, v.pct, v.reset || "", tijd);
  });
  return true;
}
// ---------- v232: AI-taken plannen (js/aiplan.js) ----------
/** Melding met 'verbruik' (tokens, minuten van één taak): optellen bij de taak; elke melding één keer (ook met meerdere apparaten) */
function aiVerbruikZet(t, m) {
  let v = null; try { v = JSON.parse(m.verbruik); } catch {}
  const tokens = Number(v?.tokens), minuten = Number(v?.minuten);
  if (!Number.isFinite(tokens) || tokens < 0) return false;
  const x = taak(m.taak) || project(m.taak);
  if (!x || !isAi(x) || !aiMag(t, x.id)) return false;
  const oud = x.aiVerbruik || {}, ids = oud.ids || [];
  if (m.id && ids.includes(m.id)) return false;
  const tijd = m.tijd?.toDate?.()?.toISOString?.() || new Date().toISOString();
  x.aiVerbruik = veiligVerbruik({ tokens: (oud.tokens || 0) + tokens, minuten: (oud.minuten || 0) + (Number.isFinite(minuten) && minuten > 0 ? minuten : 0),
    t: tijd, ids: [...ids, m.id].filter(Boolean), log: [...(oud.log || []), { t: tijd, tokens }] });
  return true;
}
/** Nieuwe stand van periode i van een agent (door jou of de agent): kalibratie (punten per 1%) bijleren uit het gemelde verbruik */
function aiStandZet(aid, i, pct, reset, t) {
  const c = d().instellingen?.aiPlan?.[aid], p0 = c?.periodes?.[i]; if (!p0) return false;
  // v234: de lopende periode (begin en reset) zoals de planning hem ziet (eigen regel, gebruik, bewaard of aanname)
  const sl = gebruikSleutel(p0), pn = periodeNu(p0, Date.parse(t), sl ? d().aiGebruik?.[aid]?.[sl] : null, d().aiGebruik?.[aid]?.t);
  const p = { ...p0, uren: pn.uren, reset: new Date(pn.reset).toISOString() };
  const items = [...d().projecten, ...d().taken].filter(x => aiAgent(x) === aid);
  const l = leerK(p, +pct, t, verbruikTussen(items, Date.parse(p0.t || "") || 0, Date.parse(t)));
  c.periodes[i] = { ...p0, pct: +pct, ...(reset ? { reset } : {}), t, ...(l.k ? { k: l.k } : {}), n: l.n || p0.n || 0 };
  return true;
}
const aiPlanCfg = (aid) => { const I = d().instellingen; I.aiPlan ||= {}; return (I.aiPlan[aid] ||= { periodes: [] }); };
const KLASSE_ICOON = ["▶️", "⚡", "⏰", "📅", "🕓", "✨", "🧂"];
const KLASSE_UITLEG = ["Je koos: nu uitvoeren", "Doen (urgent én belangrijk): zo snel mogelijk",
  "Deadline in deze of de volgende periode (Delegeren): gaat vóór Plannen", "Plannen: belangrijk, niet urgent; wacht als het krap is, zodat er ruimte blijft voor Doen",
  "Met deadline, maar later (Delegeren)", "Extraatje (Schrappen): alleen met tokens die anders verloren gaan, tegen het eind van de periode",
  "Zout in het gerecht (Schrappen én Niet doen): als allerlaatste, alleen met tokens die anders verloren gaan"];
const aiKlok = (ms) => { if (ms == null) return "geen plek"; const x = new Date(ms), nu = new Date();
  if (ms <= Date.now() + 5 * 6e4) return "nu";
  const zelfde = x.toDateString() === nu.toDateString();
  return (zelfde ? "vandaag " : x.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" }) + " ") + x.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }); };
/** v234: waar de reset vandaan komt (in beeld bij elke periode) */
const aiBronTekst = (p) => p.bron === "gebruik" ? `automatisch (uit gebruik${p.gebruikT ? ", " + esc(aiKlok(p.gebruikT)) : ""})`
  : p.bron === "eigen" ? "eigen resetmoment" : p.bron === "opgeslagen" ? "bewaard resetmoment" : `⚠️ ${esc(p.aanname.join("; "))}`;
/** Planning op het AI-scherm: per agent zijn budget (periodes) en de open taken met schatting, start en maximum % */
function aiPlanBlok(agenten) {
  const blokken = agenten.map(t => {
    const pv = planVoorAgent(d(), t.aid, Date.now(), { aiAgent, aiStatus });
    if (!pv.open.length && !pv.budget) return "";
    const b = pv.budget;
    const stand = b ? b.periodes.map((p, i) => `<label class="aipstand">${esc(p.naam)}: <input type="number" min="0" max="100" step="1" inputmode="numeric" data-aippct="${i}" value="${Math.round(p.pct)}" aria-label="${esc(p.naam)}: verbruikt in procent">%
        <span class="hint">reset ${esc(aiKlok(p.reset))} · ${aiBronTekst(p)}</span></label>`).join("")
        + `<button type="button" class="knop klein" data-aipstand="${esc(t.aid)}">Stand bewaren</button>`
      : `<span class="aipwaarsch">⚠️ Stel eerst de periodes in (⚙️ Periodes): zonder periodes is er alleen een volgorde, geen grens en geen max %.</span>`;
    // v233: de verbruiksgrens van nu en je uitstel (alles vanaf Plannen niet vóór een moment)
    const N = b?.grens.nacht, opm = b ? Math.max(b.hoofd.begin, b.hoofd.reset - b.grens.opmaak * 36e5) : 0;
    const grensNu = b ? `<span class="hint aipgrens" title="Plannen en lager beginnen pas als het verbruik daaronder blijft; de grens loopt op tot ${b.grens.eind}% vlak voor de reset">grens nu ${Math.floor(grensOp(b.grens, b.hoofd.begin, b.hoofd.reset, Date.now()))}% · ${N.aan ? `'s nachts ${esc(N.van)}–${esc(N.tot)}, max ${N.pct}%/nacht` : `+${b.grens.tempo}%/dag`} · opmaken vanaf ${esc(aiKlok(opm))} · ${b.grens.eind}% vóór de reset</span>` : "";
    const ut = Date.parse(d().instellingen?.aiPlan?.[t.aid]?.uitstelTot || "");
    const uitstel = Number.isFinite(ut) && ut > Date.now()
      ? `<span class="aipuitstel">⏸ Plannen en lager pas vanaf ${esc(aiKlok(ut))} <button type="button" class="knop klein" data-aipuitstel="${esc(t.aid)}">Wijzigen</button></span>`
      : `<button type="button" class="knop klein" data-aipuitstel="${esc(t.aid)}" title="Alle taken vanaf Plannen (niet Doen) pas na een moment, bijv. woensdag">⏸ Plannen e.v. uitstellen</button>`;
    const rijen = [...pv.open].sort((a, c) => (pv.plan.get(a.id)?.start ?? 9e15) - (pv.plan.get(c.id)?.start ?? 9e15)).map(x => {
      const p = pv.plan.get(x.id); if (!p) return "";
      return `<div class="aiprij${p.handmatig ? " hand" : ""}" data-aiprij="${esc(x.id)}">
        <span class="aipklasse" title="${esc(KLASSE_UITLEG[p.klasse] || "")}">${KLASSE_ICOON[p.klasse] || ""} ${esc(KLASSEN[p.klasse] || "")}</span>
        <b class="aiptitel">${esc(x.titel)}</b>
        <span class="aipschat" title="Geschat (${esc(x.bron)}); 1 punt ≈ 1000 tokens">≈ ${p.punten} p · ${fmtDuur(p.minuten)}</span>
        <button type="button" class="knop klein aipstart" data-aipkeuze="${esc(x.id)}" title="Wanneer beginnen (klik om te wijzigen)">${p.stand === "volgendePeriode" ? "⏭ " : p.stand === "datum" ? "📅 " : ""}${esc(aiKlok(p.start))}</button>
        <button type="button" class="knop klein aipmax" data-aipkeuze="${esc(x.id)}" title="${p.maxProcent == null ? "Nog geen grens: stel eerst de periodes in" : "Alleen beginnen als het verbruik dan niet hoger is (klik om te wijzigen)"}">max ${p.maxProcent == null ? "?" : p.maxProcent}%</button>
        <span class="aipknoppen"><button type="button" class="knop klein prim" data-aipnu="${esc(x.id)}">Nu uitvoeren</button><button type="button" class="knop klein" data-aipvolgende="${esc(x.id)}" ${b ? "" : "disabled title=\"Stel eerst de periodes in\""}>Niet deze periode</button><button type="button" class="knop klein" data-aipkeuze="${esc(x.id)}">Op/na datum</button></span>
        <small class="hint aipreden">${esc(p.reden)}</small></div>`;
    }).join("");
    return `<div class="aipagent" data-aipagent="${esc(t.aid)}"><div class="aipkop">${aiLogo(t.naam, 16)} <b>${esc(t.naam)}</b> <span class="aipstanden">${stand}</span>
      ${grensNu} ${uitstel} <button type="button" class="knop klein" data-aipbudget="${esc(t.aid)}">⚙️ Periodes</button></div>${rijen || `<p class="hint">Geen open taken die nog moeten beginnen.</p>`}</div>`;
  }).join("");
  if (!blokken) return "";
  return `<h3>Planning</h3><div class="paneel aiplan">${blokken}
    <details class="aipinfo"><summary>ⓘ Hoe plant dit?</summary><p class="hint">Doen begint meteen. Plannen, Delegeren en lager gaan 's nachts (standaard 23:00–07:00, hooguit ±10% van de week per nacht), zodat er overdag ruimte is voor Doen; vanaf de opmaakfase (standaard ±40 uur vóór de reset) mag het meer en ook overdag, om de laatste tokens op te maken.
      De planning wordt <b>elke keer opnieuw berekend met je huidige verbruik</b>. Zit je hoger dan verwacht (bijv. al 70%), dan schuift alles meteen naar het eerste moment waarop de grens dat toelaat, meestal de opmaakfase. Een taak valt nooit weg: past hij deze periode niet meer, dan gaat hij naar de volgende, met de reden erbij. Een agent begint een taak alleen als het verbruik op dat moment niet boven 'max %' ligt.</p></details>
    <p class="hint" style="margin:8px 0 0">Geschat zonder AI (lengte, signaalwoorden, jouw inschatting van impact en inspanning, eerdere taken); leert bij van wat de agent meldt.
    Volgorde: ${KLASSEN.map((k, i) => `${KLASSE_ICOON[i]} ${esc(k)}`).join(" · ")}. Wat niet past, schuift door naar de volgende periode.</p></div>`;
}
/** Klik in het planningsblok → true als afgehandeld */
function aiPlanKlik(e) {
  const k = e.target.closest("[data-aipnu],[data-aipvolgende],[data-aipkeuze],[data-aipbudget],[data-aipstand],[data-aipuitstel]"); if (!k) return false;
  if (k.dataset.aipbudget) { aiBudgetDialoog(k.dataset.aipbudget); return true; }
  if (k.dataset.aipuitstel) { aiUitstelDialoog(k.dataset.aipuitstel); return true; }
  if (k.dataset.aipstand) {
    const aid = k.dataset.aipstand, c = aiPlanCfg(aid), t = new Date().toISOString();
    if (!c.periodes.length) c.periodes = (budgetVan(c, d().aiGebruik?.[aid], Date.now())?.periodes || []).map(p => ({ naam: p.naam, aantal: p.aantal, eenheid: p.eenheid, uren: p.aantal * EENHEDEN[p.eenheid] }));
    for (const inp of $$("[data-aippct]", k.closest(".aipagent"))) {
      const i = +inp.dataset.aippct, v = Number(inp.value), p = c.periodes[i];
      if (p && inp.value !== "" && v >= 0 && v <= 100 && v !== +p.pct) aiStandZet(aid, i, v, "", t);
    }
    bewaar(); aiLater(); toast("Stand bewaard"); render(); return true;
  }
  const x = taak(k.dataset.aipnu || k.dataset.aipvolgende || k.dataset.aipkeuze) || project(k.dataset.aipnu || k.dataset.aipvolgende || k.dataset.aipkeuze); if (!x) return true;
  const max = x.aiPlan?.max != null ? { max: x.aiPlan.max } : {};
  if (k.dataset.aipnu) {
    x.aiPlan = { stand: "nu", ...max, t: new Date().toISOString() };
    bewaar(); aiSnel(); toast(`▶️ ${agentNaam(aiAgent(x))} krijgt een seintje: „${x.titel}” nu uitvoeren`); render(); return true;
  }
  if (k.dataset.aipvolgende) {
    const b = planVoorAgent(d(), aiAgent(x), Date.now(), { aiAgent, aiStatus }).budget;
    if (!b) { toast("Stel eerst de periodes van deze agent in (⚙️ Periodes)"); return true; }
    x.aiPlan = { stand: "volgendePeriode", start: new Date(b.hoofd.reset).toISOString(), ...max, t: new Date().toISOString() };
    bewaar(); aiLater(); toast(`⏭ „${x.titel}” begint pas in de nieuwe periode (${aiKlok(b.hoofd.reset)})`); render(); return true;
  }
  aiKeuzeDialoog(x); return true;
}
function aiPlanDlg() {
  let m = $("#aipdlg");
  if (!m) { m = document.createElement("dialog"); m.id = "aipdlg"; m.className = "aipdlg"; document.body.appendChild(m); }
  if (m.open) m.close();
  return m;
}
/** Startmoment en maximum % van één taak aanpassen */
function aiKeuzeDialoog(x) {
  const m = aiPlanDlg(), pv = planVoorAgent(d(), aiAgent(x), Date.now(), { aiAgent, aiStatus }), p = pv.plan.get(x.id) || {};
  m.innerHTML = `<form method="dialog" class="aipform"><div class="mkop"><b>Planning van „${esc(x.titel)}”</b><button type="button" class="sluit" data-aipdicht aria-label="Sluiten">×</button></div>
    <p class="hint">${p.punten ? `Geschat ≈ ${p.punten} punten · ${fmtDuur(p.minuten)}. ` : ""}${esc(p.reden || "")}</p>
    <label class="veld">Start op of na<input type="datetime-local" name="start" value="${p.start != null ? lokaalDT(p.start) : ""}"></label>
    <label class="veld">Start bij maximaal … % verbruik (leeg = automatisch)<input type="number" name="max" min="0" max="100" step="1" inputmode="numeric" value="${x.aiPlan?.max ?? ""}" placeholder="${p.maxProcent ?? ""}"></label>
    <div class="knoppen"><button type="button" class="knop prim" data-aipbewaar>Bewaren</button><button type="button" class="knop" data-aipauto>Automatisch plannen</button></div></form>`;
  m.onclick = (e) => {
    if (e.target.closest("[data-aipdicht]")) { m.close(); return; }
    const auto = e.target.closest("[data-aipauto]"), bew = e.target.closest("[data-aipbewaar]"); if (!auto && !bew) return;
    if (auto) delete x.aiPlan;
    else {
      const f = m.querySelector("form"), s = f.start.value ? new Date(f.start.value).getTime() : NaN, mx = f.max.value === "" ? null : Math.max(0, Math.min(100, Math.round(+f.max.value)));
      const nieuwStart = Number.isFinite(s) && Math.abs(s - (p.start ?? 0)) > 6e4;
      const basis = nieuwStart ? { stand: "datum", start: new Date(s).toISOString() } : x.aiPlan?.stand ? { stand: x.aiPlan.stand, ...(x.aiPlan.start ? { start: x.aiPlan.start } : {}) } : {};
      x.aiPlan = { ...basis, ...(mx != null ? { max: mx } : {}), t: new Date().toISOString() };
      if (!x.aiPlan.stand && x.aiPlan.max == null) delete x.aiPlan;
    }
    m.close(); bewaar(); aiLater(); render();
  };
  m.showModal();
}
/** v233: de verbruiksgrens en de vanaf-momenten (leeg = standaard, relatief aan de hoofdperiode; de standaard staat als voorbeeldtekst) */
function grensVelden(c) {
  const L = Math.max(0, ...(c.periodes || []).map(p => { const e = eenheidVan(p); return e.aantal * EENHEDEN[e.eenheid]; })) * 36e5 || 168 * 36e5, std = grensVan({}, L), g = c.grens || {};
  const veld = (n, label, waarde, ph, max = 100) => `<label class="veld">${label}<input type="number" name="${n}" min="0" max="${max}" step="any" value="${waarde ?? ""}" placeholder="${ph ?? ""}"></label>`;
  return `<fieldset class="aipper"><legend>Verbruiksgrens (Plannen en lager)</legend>
    ${veld("gstart", "Begin (%)", g.start, std.start)}${veld("gtempo", "Erbij per dag (%)", g.tempo, std.tempo)}${veld("geind", "Vlak voor de reset (%)", g.eind, std.eind)}${veld("gopmaak", "Opmaken in de laatste … uur", g.opmaak, std.opmaak, 9999)}
    <small class="hint" style="grid-column:1/-1">Doen gaat altijd door (tot 100%). Leeg = standaard (grijze getallen, relatief aan de langste periode).</small></fieldset>
    <fieldset class="aipper"><legend>Pas vanaf … uur vóór het eind</legend>
    ${[3, 2, 4, 5, 6].map(kl => veld("gvanaf" + kl, esc(KLASSEN[kl]), g.vanaf?.[kl], std.vanaf[kl] ?? "geen", 9999)).join("")}
    <small class="hint" style="grid-column:1/-1">Bij een week die za 13:00 opnieuw begint, is 40 uur do-avond 21:00.</small></fieldset>
    <fieldset class="aipper"><legend>Nachtvenster (Plannen en lager)</legend>
    <label class="schakel" style="grid-column:1/-1"><input type="checkbox" name="naan" ${c.nacht?.aan === false ? "" : "checked"}> Alleen 's nachts (vóór de opmaakfase)</label>
    <label class="veld">Van<input type="time" name="nvan" value="${esc(c.nacht?.van || "")}" placeholder="${std.nacht.van}"></label>
    <label class="veld">Tot<input type="time" name="ntot" value="${esc(c.nacht?.tot || "")}" placeholder="${std.nacht.tot}"></label>
    ${veld("npct", "Hooguit % per nacht", c.nacht?.pct, std.nacht.pct)}
    <small class="hint" style="grid-column:1/-1">Tijden in jouw tijdzone (${esc(std.nacht.tz)}). Leeg = 23:00–07:00.</small></fieldset>`;
}
/** v233: alles vanaf Plannen (niet Doen) pas na een moment, bijv. woensdag */
function aiUitstelDialoog(aid) {
  const m = aiPlanDlg(), c = aiPlanCfg(aid), ut = Date.parse(c.uitstelTot || "");
  m.innerHTML = `<form method="dialog" class="aipform"><div class="mkop"><b>Plannen en lager uitstellen (${esc(agentNaam(aid))})</b><button type="button" class="sluit" data-aipdicht aria-label="Sluiten">×</button></div>
    <p class="hint">Alle taken vanaf Plannen beginnen pas na dit moment, zodat er tot dan tokens zijn voor Doen. Doen-taken gaan gewoon door (die kun je per taak uitstellen).</p>
    <label class="veld">Niet vóór<input type="datetime-local" name="tot" value="${Number.isFinite(ut) ? lokaalDT(ut) : ""}"></label>
    <div class="knoppen"><button type="button" class="knop prim" data-aipbewaar>Bewaren</button>${Number.isFinite(ut) ? `<button type="button" class="knop" data-aipweg>Opheffen</button>` : ""}</div></form>`;
  m.onclick = (e) => {
    if (e.target.closest("[data-aipdicht]")) { m.close(); return; }
    if (e.target.closest("[data-aipweg]")) delete c.uitstelTot;
    else if (e.target.closest("[data-aipbewaar]")) { const v = m.querySelector("form").tot.value; if (v) c.uitstelTot = new Date(v).toISOString(); else delete c.uitstelTot; }
    else return;
    m.close(); bewaar(); aiLater(); render();
  };
  m.showModal();
}
/** v234: periodes van een agent, eenvoudig: eerst de lengte (aantal × uur/dag/week/maand/jaar), dan alleen het resetveld dat daarbij
 *  past. Komt er 'gebruik' binnen (Claude Code), dan staat de reset op automatisch; een eigen resetmoment herstelt of overschrijft dat.
 *  Kalibratie en de verbruiksgrens staan ingeklapt onder 'Meer instellingen' (de standaard is goed genoeg). */
const DAGEN = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const EENH_MEER = { uur: "uur", dag: "dagen", week: "weken", maand: "maanden", jaar: "jaar" };
function aiBudgetDialoog(aid) {
  const m = aiPlanDlg(), c = aiPlanCfg(aid), g = d().aiGebruik?.[aid] || null;
  const auto = c.periodes.length ? [] : (budgetVan(c, g, Date.now())?.periodes || []).map(p => ({ naam: p.naam, aantal: p.aantal, eenheid: p.eenheid }));
  let rijen = (c.periodes.length ? c.periodes : auto).map(p => ({ ...p, ...eenheidVan(p), zelf: !!p.eigen }));
  if (!rijen.length) rijen = [{ aantal: 1, eenheid: "week", zelf: true }];
  const resetVelden = (r, i) => {
    const e = r.eigen || {}, meer = r.aantal > 1, tijd = `<label class="veld">Tijd<input type="time" name="tijd${i}" value="${esc(e.tijd || "")}"></label>`;
    const datum = (label) => `<label class="veld">${label}<input type="date" name="datum${i}" value="${esc(e.datum || "")}"></label>`;
    const dag = `<label class="veld">Dag<select name="dag${i}">${[1, 2, 3, 4, 5, 6, 0].map(n => `<option value="${n}" ${+e.dag === n ? "selected" : ""}>${DAGEN[n]}</option>`).join("")}</select></label>`;
    const velden = r.eenheid === "uur" ? `<label class="veld">Een resettijdstip (daarvandaan doorgerekend)<input type="time" name="tijd${i}" value="${esc(e.tijd || "")}"></label>`
      : r.eenheid === "dag" ? (meer ? datum("Datum van een reset") : "") + tijd
      : r.eenheid === "week" ? dag + tijd + (meer ? datum("Een dag in de week van een reset") : "")
      : r.eenheid === "maand" && !meer ? `<label class="veld">Dag van de maand<input type="number" name="dvm${i}" min="1" max="31" value="${esc(e.dagVanMaand ?? "")}"></label>` + tijd
      : datum("Datum van een reset") + tijd;
    return `${velden}<label class="schakel aiputc"><input type="checkbox" name="utc${i}" ${e.utc ? "checked" : ""}> tijd in UTC</label>`;
  };
  const rijHtml = (r, i) => {
    const sl = gebruikSleutel(r), gv = sl && g?.[sl];
    return `<fieldset class="aipper" data-aiprij2="${i}"><legend>Periode ${i + 1} <button type="button" class="knop klein" data-aipweg2="${i}" aria-label="Periode ${i + 1} weghalen">✕</button></legend>
      <label class="veld">Lengte<span class="aiplengte"><input type="number" name="aantal${i}" min="1" step="1" value="${r.aantal}" data-her aria-label="Aantal">
        <select name="eenheid${i}" data-her aria-label="Eenheid">${Object.keys(EENHEDEN).map(k => `<option value="${k}" ${r.eenheid === k ? "selected" : ""}>${r.aantal > 1 ? EENH_MEER[k] : k}</option>`).join("")}</select></span></label>
      <label class="veld">Naam (mag leeg)<input name="naam${i}" value="${esc(r.naam || "")}" placeholder="${esc(r.aantal > 1 ? `${r.aantal} ${EENH_MEER[r.eenheid]}` : r.eenheid)}"></label>
      <div class="aipreset">${gv ? `<label class="schakel"><input type="radio" name="bron${i}" value="auto" data-her ${r.zelf ? "" : "checked"}> Automatisch uit gebruik (reset ${esc(aiKlok(Date.parse(gv.reset)))})</label>
        <label class="schakel"><input type="radio" name="bron${i}" value="zelf" data-her ${r.zelf ? "checked" : ""}> Zelf instellen (herstel of overschrijven)</label>` : ""}
        ${!gv || r.zelf ? `<div class="aipvelden">${resetVelden(r, i)}</div>` : ""}</div></fieldset>`;
  };
  const verzamel = () => {
    const f = m.querySelector("form"); if (!f) return;
    rijen = rijen.map((r, i) => {
      const v = (n) => f[n + i]?.value ?? "", eenheid = EENHEDEN[v("eenheid")] ? v("eenheid") : r.eenheid, aantal = Math.max(1, Math.round(+v("aantal") || 1));
      const zelf = f["bron" + i] ? f.querySelector(`[name="bron${i}"]:checked`)?.value === "zelf" : true;
      const eigen = { ...(v("tijd") ? { tijd: v("tijd") } : {}), ...(f["dag" + i] ? { dag: +v("dag") } : {}), ...(v("datum") ? { datum: v("datum") } : {}),
        ...(v("dvm") ? { dagVanMaand: +v("dvm") } : {}), ...(f["utc" + i]?.checked ? { utc: true } : {}) };
      return { ...r, naam: v("naam").trim().slice(0, 40), aantal, eenheid, zelf, eigen: f["tijd" + i] || f["datum" + i] ? eigen : r.eigen };
    });
  };
  const teken = () => {
    m.innerHTML = `<form method="dialog" class="aipform"><div class="mkop"><b>Periodes van ${esc(agentNaam(aid))}</b><button type="button" class="sluit" data-aipdicht aria-label="Sluiten">×</button></div>
      <p class="hint">${g ? "Deze agent meldt zijn verbruik: de reset en het % gaan dan vanzelf." : "Geef de lengte van elke limiet en wanneer die opnieuw begint."} De langste periode is de hoofdperiode.</p>
      ${rijen.map(rijHtml).join("")}
      ${rijen.length < 3 ? `<button type="button" class="knop klein" data-aipnieuw>＋ Periode</button>` : ""}
      <details class="aipmeer"><summary>Meer instellingen</summary>
        <fieldset class="aipper"><legend>Punten per 1% (leeg = leert vanzelf)</legend>${rijen.map((r, i) => `<label class="veld">${esc(r.naam || `${r.aantal} ${r.aantal > 1 ? EENH_MEER[r.eenheid] : r.eenheid}`)}<input type="number" name="k${i}" min="0" step="any" value="${r.k ?? ""}"></label>`).join("")}</fieldset>
        ${grensVelden(c)}</details>
      <div class="knoppen"><button type="button" class="knop prim" data-aipbewaar>Bewaren</button></div></form>`;
  };
  // opnieuw tekenen pas na de huidige gebeurtenis (een 'change' kan midden in een blur vallen)
  let her = false;
  m.onchange = (e) => { if (!e.target.matches("[data-her]") || her) return; her = true;
    setTimeout(() => { her = false; const open = m.querySelector("details")?.open; verzamel(); teken(); if (open) m.querySelector("details").open = true; }, 0); };
  m.onclick = (e) => {
    if (e.target.closest("[data-aipdicht]")) { m.close(); return; }
    if (e.target.closest("[data-aipnieuw]")) { verzamel(); rijen.push({ aantal: 1, eenheid: "week", zelf: true }); teken(); return; }
    const weg = e.target.closest("[data-aipweg2]"); if (weg) { verzamel(); rijen.splice(+weg.dataset.aipweg2, 1); teken(); return; }
    if (!e.target.closest("[data-aipbewaar]")) return;
    verzamel();
    const f = m.querySelector("form"), oud = c.periodes;
    c.periodes = rijen.map((r, i) => {
      const o = oud.find(p => { const e = eenheidVan(p); return e.eenheid === r.eenheid && e.aantal === r.aantal; }) || {};
      const k = +f["k" + i]?.value > 0 ? +f["k" + i].value : f["k" + i]?.value === "" ? null : o.k ?? null;
      const eigen = r.zelf && r.eigen && (r.eigen.tijd || r.eigen.datum || r.eigen.dagVanMaand) ? r.eigen : null;
      return { naam: r.naam || "", aantal: r.aantal, eenheid: r.eenheid, uren: r.aantal * EENHEDEN[r.eenheid], ...(eigen ? { eigen } : {}),
        ...(o.reset ? { reset: o.reset } : {}), pct: o.pct ?? null, t: o.t || "", k, n: o.n || 0 };
    });
    delete c.reserve;
    // v233: leeg = standaard (relatief aan de lengte van de hoofdperiode)
    const getal = (n) => f[n].value === "" ? null : Math.max(0, +f[n].value);
    const gr = { start: getal("gstart"), tempo: getal("gtempo"), eind: getal("geind"), opmaak: getal("gopmaak"),
      vanaf: Object.fromEntries([2, 3, 4, 5, 6].map(kl => [kl, getal("gvanaf" + kl)]).filter(([, v]) => v != null)) };
    for (const x of ["start", "tempo", "eind", "opmaak"]) if (gr[x] == null) delete gr[x];
    if (!Object.keys(gr.vanaf).length) delete gr.vanaf;
    if (Object.keys(gr).length) c.grens = gr; else delete c.grens;
    // v236: nachtvenster (de tijdzone van dit apparaat gaat mee, zodat elk apparaat en de AI-link hetzelfde rekenen)
    c.nacht = { ...(f.naan.checked ? {} : { aan: false }), ...(f.nvan.value ? { van: f.nvan.value } : {}), ...(f.ntot.value ? { tot: f.ntot.value } : {}),
      ...(f.npct.value !== "" ? { pct: Math.max(0, Math.min(100, +f.npct.value)) } : {}), tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" };
    m.close(); bewaar(); aiLater(); render();
  };
  teken();
  m.showModal();
}
/** v181: melding met 'aanhaak' (de agent geeft door hoe hij aanhaakt: meeluisteren, of de momenten waarop hij kijkt).
 *  Bewaard in aiAanhaak[aid] (je gebruikersdocument; oudere apparaten laten dat veld met rust). Een schema met een fout wordt
 *  wél bewaard (met 'fout'), zodat de agent op zijn link ziet wat er niet klopte; rekenen gebeurt dan niet. Een oudere melding
 *  dan wat er al staat (bijv. jouw eigen latere instelling) wint niet. Geeft true als er iets veranderde. */
function aiAanhaakZet(t, m) {
  let a = null; try { a = veiligAanhaak(JSON.parse(m.aanhaak)); } catch {}
  if (!a) return false;
  const D = d(); D.aiAanhaak ||= {};
  const tijd = m.tijd?.toDate?.()?.toISOString?.() || new Date().toISOString(), oud = D.aiAanhaak[t.aid];
  if (oud?.t && oud.t > tijd) return false;
  D.aiAanhaak[t.aid] = { ...a, door: "ai", t: tijd };
  return true;
}
/** Hoe haakt deze agent aan? Eigen instelling, anders (agent van je gekoppelde account) die van dat account → { wijze, schema, marge, regels, door, t, fout } */
function aanhaakVan(t) {
  const a = d().aiAanhaak?.[t.aid] || t.aanhaakFam || null;
  if (!a || a.wijze !== "momenten") return a ? { ...a, regels: [] } : null;
  const { regels, fout } = leesSchema(a.schema);
  return { ...a, regels: fout ? [] : regels, fout: a.fout || fout };
}
/** Momenten-agent met een geldig schema → volgende check (ms) of null */
const aiVolgende = (t, nu = Date.now()) => { const a = aanhaakVan(t); return a?.wijze === "momenten" && a.regels.length ? volgendeCheck(a.regels, nu) : null; };
/** Taken (of na toestemming deelprojecten) die een agent zelf aanmaakt in zijn project. Geeft een regel voor het logboek terug. */
export const aiVerwerkHaak = { isTest: () => isTest };   // voor tests
/** Vaste id voor de i-de nieuwe taak uit melding m (zelfde melding → zelfde id op elk apparaat); geldig als Firestore-/veilige id */
const aiNieuwId = (m, i) => ("an" + String(m?.id || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 100) + "_" + i);
function aiNieuw(t, m) {
  let alle = []; try { alle = JSON.parse(m.nieuw) || []; } catch { return ""; }
  if (!Array.isArray(alle)) alle = [alle];
  // v197: voor: "handmatig" = een taak voor de eigenaar zelf (wat hij moet doen, bijv. een Worker uitrollen)
  const hand = alle.filter(x => x?.voor === HANDMATIG), l = alle.filter(x => x?.voor !== HANDMATIG);
  const handTekst = hand.length ? aiHandmatig(t, m, hand) : "";
  if (!l.length) return handTekst;
  const rest = aiNieuwInProject(t, m, l);
  return [handTekst, rest].filter(Boolean).join(" · ");
}
/** v239: titel van een deeltaak uit een melding; met voor_eigenaar: true (of voor: "eigenaar"/"handmatig") komt er 🖐 voor,
 *  zodat hij bij 'Voor jou te doen' staat (ook op apparaten en links die het veld niet kennen) */
const deelVoorJou = (y) => y?.voor_eigenaar === true || y?.voor_eigenaar === "true" || ["eigenaar", HANDMATIG].includes(String(y?.voor || "").toLowerCase());
const deelTitel = (y) => { const t = String(y?.titel || "").trim(); return (deelVoorJou(y) && !isVoorJouDeel(t) ? HAND_TEKEN + " " + t : t).slice(0, 200); };
const deelLijst = (json) => { try { const l = JSON.parse(json); return Array.isArray(l) ? l.filter(y => y && typeof y === "object") : []; } catch { return []; } };
/** v241: wat een 🖐-taakje vervangt: het veld vervangt, of een eerste regel 'Vervangt: …' in de omschrijving (die regel gaat eraf) */
function vervangtVan(y) {
  if (typeof y?.vervangt === "string" && y.vervangt.trim()) return { ref: y.vervangt.trim(), oms: y.omschrijving };
  const r = eersteRegel(y?.omschrijving, "Vervangt");
  return r ? { ref: r.ref, oms: r.rest } : null;
}
/** v241: 🖐-deeltaken in een melding die een eerder taakje vervangen → { goed (zonder het oude), tekst voor het logboek }.
 *  Het gesprek over het oude taakje gaat mee: x.deelVervangen[oud] = nieuw. */
function vervangDeel(x, goed) {
  const oud = (x.ai?.deeltaken || []).filter(isVoorJouDeel), weg = new Set(), regels = [];
  goed = goed.map(y => {
    if (!isVoorJouDeel(y)) return y;
    const v = vervangtVan(y); if (!v) return y;
    const n = vjNorm(v.ref), o = oud.find(z => vjNorm(z.titel) === n && z.titel !== y.titel) || Object.keys(x.deelVervangen || {}).map(k => ({ titel: k })).find(z => !z.titel.startsWith("#") && vjNorm(z.titel) === n && z.titel !== y.titel);
    const z = { ...y, ...(typeof v.oms === "string" ? { omschrijving: v.oms } : {}) }; delete z.vervangt;
    if (!o) return z;
    weg.add(o.titel);
    x.deelVervangen = Object.fromEntries(Object.entries({ ...(x.deelVervangen || {}), [o.titel]: y.titel }).slice(-50));
    regels.push(`🖐 „${voorJouTitel(o.titel)}” vervangen door „${voorJouTitel(y.titel)}” (het gesprek gaat mee)`);
    return z;
  });
  return { goed: goed.filter(y => !weg.has(y.titel)), tekst: regels.join(" — ") };
}
/** v197: sleutel van een handmatige taak (bijv. "worker-tijdkompas-agenda"): zelfde sleutel = dezelfde open taak bijwerken */
const handSleutel = (x) => typeof x === "string" && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(x) ? x.toLowerCase() : "";
/**
 * v197: een agent maakt een taak voor de eigenaar (handmatig) in het project waar hij in werkt — ook als dat project niet aan
 * 'handmatig' gegeven is: het moet aan de agent zelf gegeven zijn, of hij moet er een taak in hebben. Met een sleutel wordt een open
 * handmatige taak met dezelfde sleutel bijgewerkt (titel + omschrijving vervangen, logregel 'bijgewerkt'), zodat je bijv. één taak
 * "Worker tijdkompas-agenda bijwerken" hebt die altijd de nieuwste stand beschrijft.
 */
function aiHandmatig(t, m, lijst) {
  const x0 = taak(m.taak) || project(m.taak);
  if (!x0 || !aiMag(t, m.taak)) return "Taak voor de eigenaar aanmaken lukte niet: die taak staat niet (meer) op jouw link";
  const p = x0.type === "project" ? x0 : x0.project ? project(x0.project) : null;
  const gemaakt = [], bij = [], nu = new Date().toISOString();
  for (const [i, y] of lijst.slice(0, 20).entries()) {
    const titel = String(y?.titel || "").trim().slice(0, 200); if (!titel) continue;
    const vv = vervangtVan(y), oms = String((vv ? vv.oms : y.omschrijving) || "").slice(0, 4000), sl = handSleutel(y.sleutel);
    // v199: vaste ids uit de melding (zie aiNieuwId): dezelfde melding op meerdere apparaten → één taak, één logregel
    const vast = m?.id ? "ah" + aiNieuwId(m, i).slice(2) : uid();
    const log = { id: "l" + vast, t: nu, door: t.naam };
    if (taak(vast)) continue;
    const bestaand = sl && d().taken.find(z => z.status !== "klaar" && z.handSleutel === sl && isHandmatig(z));
    if (bestaand && (bestaand.ai?.log || []).some(l => l.id === log.id)) continue;
    // v241: 'Vervangt: <titel of sleutel>' = een open handmatige taak bij deze agent sluiten en door deze vervangen (het gesprek gaat mee)
    const oudH = vv && !bestaand ? d().taken.find(z => z.status !== "klaar" && isHandmatig(z) && z.id !== vast && (z.project || "") === (p?.id || "") && (z.handSleutel === String(vv.ref).trim().toLowerCase() || vjNorm(z.titel) === vjNorm(vv.ref))) : null;
    if (bestaand) {
      bestaand.titel = titel; bestaand.omschrijving = oms;
      bestaand.ai = { ...bestaand.ai, log: [...(bestaand.ai?.log || []), { ...log, tekst: `Bijgewerkt door ${t.naam}: de omschrijving is de nieuwste stand` }].slice(-30) };
      bij.push("„" + titel + "”"); continue;
    }
    nieuweTaak({ id: vast, titel, omschrijving: oms, ...(p ? { project: p.id } : {}), overzicht: (p || x0).overzicht, urgent: false, belangrijk: true,
      schatting: Math.max(0, Math.min(10000, +y.geschat_minuten || 0)), ...(sl ? { handSleutel: sl } : {}),
      aiHerkomst: { taak: (oudH && handDrager(oudH)?.id) || x0.id },   // v241: waar het gesprek over deze taak staat
      ai: { aan: true, agent: HANDMATIG, ...ikDoor(), status: "open", deeltaken: [], log: [{ ...log, tekst: `Aangemaakt door ${t.naam}: dit moet jij doen` }], chat: [] } });
    gemaakt.push("„" + titel + "”");
    if (oudH) {
      const dr = handDrager(oudH) || x0;
      if (dr) dr.deelVervangen = Object.fromEntries(Object.entries({ ...(dr.deelVervangen || {}), ["#" + oudH.id]: "#" + vast }).slice(-50));
      oudH.ai = { ...oudH.ai, log: [...(oudH.ai?.log || []), { id: "lv" + vast, t: nu, door: t.naam, tekst: `Gesloten door ${t.naam}: vervangen door „${titel}” (het gesprek staat daar)` }].slice(-30) };
      rondAf(oudH, null);
      gemaakt.push(`(vervangt „${oudH.titel}”)`);
    }
  }
  if (gemaakt.length || bij.length) toast(`🖐 ${t.naam}: ${gemaakt.length ? `${gemaakt.length === 1 ? "een taak" : gemaakt.length + " taken"} voor jou` : ""}${gemaakt.length && bij.length ? ", " : ""}${bij.length ? `${bij.length === 1 ? "een taak" : bij.length + " taken"} voor jou bijgewerkt` : ""}`);
  return [gemaakt.length ? "Voor de eigenaar aangemaakt: " + gemaakt.join(", ") : "", bij.length ? "Voor de eigenaar bijgewerkt: " + bij.join(", ") : ""].filter(Boolean).join(" · ");
}
function aiNieuwInProject(t, m, l) {
  const p = project(m.taak) || project(taak(m.taak)?.project);
  // lukt het niet, zeg dan waarom (komt in het logboek, zodat de agent het ziet in plaats van dat het stil verdwijnt)
  if (!p) return "Taken aanmaken lukte niet: deze taak hoort niet bij een project — knip hem op in deeltaken";
  if (!aiMag(t, p.id)) return `Taken aanmaken lukte niet: het project „${p.titel}” is niet aan ${t.naam} gegeven (alleen deze taak) — knip hem op in deeltaken, of vraag de eigenaar het project te geven`;
  if (p.status === "klaar") return `Taken aanmaken lukte niet: het project „${p.titel}” is al afgerond`;
  const gemaakt = [];
  for (const [i, x] of l.slice(0, 20).entries()) {
    const titel = String(x?.titel || "").trim().slice(0, 200); if (!titel) continue;
    // Spoedfix (v199): vaste id uit de melding. Verwerken meerdere apparaten/vensters dezelfde melding (die pas na het verwerken
    // gewist wordt), dan maken ze allemaal dezelfde taak in plaats van elk een eigen kopie; bestaat hij al, dan niet nog eens.
    const vast = m?.id ? aiNieuwId(m, i) : uid();
    if (taak(vast) || project(vast)) continue;
    const log = [{ id: "n" + uid(), t: new Date().toISOString(), door: t.naam, tekst: "Aangemaakt door " + t.naam }];
    if (x.soort === "deelproject" && isLang(p)) {
      nieuwProject({ id: vast, titel, omschrijving: String(x.omschrijving || "").slice(0, 4000), looptijd: "kort", ouder: p.id, overzicht: p.overzicht, urgent: false, belangrijk: true,
        ai: { aan: true, agent: t.aid, ...ikDoor(), status: "open", deeltaken: [], log, chat: [] } });
      gemaakt.push("deelproject „" + titel + "”");
    } else {
      nieuweTaak({ id: vast, titel, omschrijving: String(x.omschrijving || "").slice(0, 4000), project: p.id, overzicht: p.overzicht, urgent: !!p.urgent, belangrijk: p.belangrijk ?? true,
        schatting: Math.max(0, Math.min(10000, +x.geschat_minuten || 0)), ...(p.ai?.aan ? { ai: { aan: false, status: "open", deeltaken: [], log, chat: [] } } : { ai: { aan: true, agent: t.aid, ...ikDoor(), status: "open", deeltaken: [], log, chat: [] } }) });
      gemaakt.push("„" + titel + "”");
    }
  }
  if (gemaakt.length) toast(`🤖 ${t.naam} maakte ${gemaakt.length === 1 ? "een taak" : gemaakt.length + " taken"} aan in „${p.titel}”`);
  return gemaakt.length ? "Aangemaakt: " + gemaakt.join(", ") : "";
}
/** Agenten die al langer dan hun normale reactietijd niet reageren op iets dat op hen wacht (nieuwe taak, jouw antwoord,
 *  teruggestuurd) — dan is er misschien iets vastgelopen. [{ aid, naam, sinds, titel, minuten }] */
function aiStiltes() {
  if (!aiVerwerk.eenKeer) return [];
  const uit = [], nu = Date.now(), gezien = d().aiStilGezien || {};
  for (const t of alleAgenten()) {
    const oudste = aiWachtOp(t); if (!oudste) continue;
    const min = Math.round((nu - oudste.sinds) / 60000);
    // v181: kijkt de agent op vaste momenten, dan pas 'achter' als het eerste moment na 'sinds' plus de marge voorbij is
    const ah = aanhaakVan(t);
    if (ah?.wijze === "momenten" && ah.regels.length) {
      const st = achterStand(ah.regels, oudste.sinds, nu, ah.marge ?? MARGE);
      if (st.achter && gezien[t.aid] !== oudste.sinds) uit.push({ aid: t.aid, naam: t.naam, ...oudste, minuten: min, momenten: true, verwacht: st.verwacht });
      continue;
    }
    if (min >= (t.reactie || 5) && gezien[t.aid] !== oudste.sinds) uit.push({ aid: t.aid, naam: t.naam, ...oudste, minuten: min });
  }
  return uit;
}
/** Wacht er iets op een reactie van deze agent (nieuwe taak, jouw antwoord, teruggestuurd) waar hij nog niets op meldde?
 *  → het oudste { sinds, titel, id } of null */
function aiWachtOp(t) {
  const items = [...d().projecten, ...d().taken].filter(x => x.status !== "klaar" && aiAgent(x) === t.aid && !(x.type === "taak" && wachtNogOp(x).length));
  let laatst = 0, oudste = null;
  for (const x of items) {
    const ai = x.ai || {}, log = ai.log || [], chat = ai.chat || [];
    for (const l of log) if (l.door && l.door !== "jij") laatst = Math.max(laatst, Date.parse(l.t) || 0);
    for (const m of chat) if (m.van === "ai") laatst = Math.max(laatst, Date.parse(m.t) || 0);
    const lc = chat.at(-1), ll = log.at(-1);
    let sinds = 0;
    if (lc?.van === "ik") sinds = Date.parse(lc.t) || 0;                                                     // jouw antwoord
    else if (aiStatus(x) === "open" && ai.opmerking && ll?.door === "jij") sinds = Date.parse(ll.t) || 0;    // teruggestuurd
    else if (aiStatus(x) === "open" && ai.aan && !log.some(l => l.door && l.door !== "jij") && !chat.some(m => m.van === "ai")) sinds = Date.parse(ai.sinds || x.gemaakt || 0) || 0;   // nieuw
    if (sinds && (!oudste || sinds < oudste.sinds)) oudste = { sinds, titel: x.titel, id: x.id };
  }
  return !oudste || laatst > oudste.sinds ? null : oudste;
}
/** v181: tekst over het aanhaken van een agent voor het AI-scherm → { werkt, staat } (html) */
function aiAanhaakTekst(t, stil) {
  const a = aanhaakVan(t);
  if (!a) return { werkt: "", staat: "" };
  if (a.wijze === "luisteraar") return { werkt: `<div class="hint">👂 luistert mee${a.door === "ai" ? " (zegt de agent)" : ""}</div>`, staat: "" };
  if (a.fout || !a.regels.length) return { werkt: `<div class="waarsch aiklein">⏰ vaste momenten, maar het schema klopt niet: ${esc(a.fout || "geen momenten")}</div>`, staat: "" };
  const volgende = volgendeCheck(a.regels), wacht = aiWachtOp(t);
  const werkt = `<div class="hint" title="${esc(a.schema)}">⏰ vaste momenten · volgende check <b>${esc(kortMoment(volgende))}</b></div>`;
  if (stil?.momenten) return { werkt, staat: `⚠️ achter <small class="hint">(check ${esc(kortMoment(stil.verwacht))} gemist)</small>` };
  if (wacht) { const st = achterStand(a.regels, wacht.sinds, Date.now(), a.marge ?? MARGE);
    return { werkt, staat: st.achter ? `⚠️ achter <small class="hint">(check ${esc(kortMoment(st.verwacht))} gemist)</small>` : `⏳ ligt klaar <small class="hint">voor de check van ${esc(kortMoment(st.verwacht))}</small>` }; }
  return { werkt, staat: "" };
}
/** v168: bij welke inlog hoort een wachtende agent? Bij een taak: de lijst van die taak; anders: is de agent van je gekoppelde account */
const aiWachtItem = (id) => id && id !== "algemeen" ? taak(id) || project(id) || null : null;
const aiWachtGekoppeld = (aid, it) => it ? !!vanGekoppeld(it) : !!alleAgenten().find(a => a.aid === aid)?.vanUid;
/** Bovenaan Vandaag: agenten die niet verder kunnen (toestemming nodig in hun eigen omgeving, limiet bereikt) */
function aiWachtBlok() {
  const w = Object.entries(d().aiWacht || {}).filter(([, x]) => !(x.soort === "limiet" && x.tot && Date.parse(x.tot) < Date.now()));
  const stil = aiStiltes().filter(s => !w.some(([aid]) => aid === s.aid));                // al een wacht-melding: die zegt meer
  const duur = (m) => m < 90 ? m + " min" : m < 48 * 60 ? Math.round(m / 60) + " uur" : Math.round(m / 1440) + " dagen";
  const stilRij = (s) => `<div class="aiwachtrij"><div>${s.momenten ? `<div>⚠️ <b>${esc(s.naam)}</b> loopt achter: had om ${esc(kortMoment(s.verwacht))} moeten kijken naar „${esc(s.titel)}” (wacht al ${duur(s.minuten)})</div>
      <div class="hint">${esc(s.naam)} kijkt op vaste momenten, maar heeft na dat moment niets gemeld. Misschien liep de geplande check niet; volgende check volgens het schema: ${esc(kortMoment(aiVolgende(alleAgenten().find(a => a.aid === s.aid) || {})) || "onbekend")}.</div>`
      : `<div>⚠️ <b>${esc(s.naam)}</b> reageert niet: „${esc(s.titel)}” wacht al ${duur(s.minuten)} op een reactie</div>
      <div class="hint">Misschien is de agent vastgelopen of draait hij niet (bijv. Claude Code-venster gesloten). Even kijken waar hij draait?</div>`}</div>
      <button type="button" class="knop klein" data-aistilgezien="${esc(s.aid)}|${s.sinds}" title="Deze melding weghalen tot er weer iets nieuws op de agent wacht">Gezien</button></div>`;
  // v168: eerst wat bij je actieve inlog hoort (taak in een lijst van jou, anders een agent van jou), dan van je gekoppelde account
  const regels = [...w.map(([aid, x]) => ({ aid, x })), ...stil.map(s => ({ aid: s.aid, s }))];
  const item = (r) => aiWachtItem(r.x?.taak || r.s?.id);
  if (!regels.length) return "";
  const tijd = (iso) => { const x = new Date(iso), nu = new Date(), dag = x.toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam" }) === nu.toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam" });
    return (dag ? "" : x.toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", weekday: "short", day: "numeric", month: "short" }) + " ") + x.toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }); };
  const wachtRij = ({ aid, x }) => {
    const naam = esc(agentNaam(aid) !== "AI" ? agentNaam(aid) : x.naam || "AI"), waar = x.waar ? esc(x.waar) : naam;
    const lg = aiBadge() + " " + aiLogo(agentNaam(aid) !== "AI" ? agentNaam(aid) : x.naam, 15);
    const kop = x.soort === "toestemming" ? `🔐 ${lg} ${naam} wacht op jouw toestemming in <b>${waar}</b>` : x.soort === "limiet" ? `⏳ ${lg} ${naam} kan even niet verder: limiet bereikt${x.tot ? ` — weer verder om <b>${esc(tijd(x.tot))}</b>` : ""}` : `⏸ ${lg} ${naam} kan niet verder`;
    return `<div class="aiwachtrij"><div><div>${kop}</div>${x.tekst ? leesBij("w:" + aid, `<div class="hint"${aiTekstAttr(agentNaam(aid) !== "AI" ? agentNaam(aid) : x.naam || "AI")}>${esc(x.tekst)}</div>`, `Bericht van AI-agent ${agentNaam(aid) !== "AI" ? agentNaam(aid) : x.naam || "AI"}: ${x.tekst}`) : ""}<div class="hint">sinds ${esc(tijd(x.t))}${x.taak && x.taak !== "algemeen" && (taak(x.taak) || project(x.taak)) ? ` · bij „${esc((taak(x.taak) || project(x.taak)).titel)}”` : ""}</div></div>
      <button type="button" class="knop klein" data-aiwachtweg="${esc(aid)}" title="Melding weghalen (bijv. als je het geregeld hebt)">Gezien</button></div>`; };
  return `<div class="paneel aiwacht">${aiSplits(regels, r => r.s ? stilRij(r.s) : wachtRij(r), r => aiWachtGekoppeld(r.aid, item(r)), item)}</div>`;
}
// bron: alleen voor tests (tests/ai-terug.mjs) — meldingen lezen/wissen zonder Firestore
export async function aiVerwerk(bron = null) {
  const lees = bron?.lees || aiMeldingen, wis = bron?.wis || aiMeldingWeg;
  // v200: de testomgeving deelt de database met live. Meldingen van agenten verwerkt alleen live (één versie bepaalt wat er met
  // de gedeelde gegevens gebeurt); op test alleen als je het op dit apparaat bewust aanzet: localStorage tk_testai = "1".
  if (!bron && aiVerwerkHaak.isTest() && localStorage.getItem("tk_testai") !== "1") return;
  if (!bron && ingelogd() && !cloudGeladen()) return;   // pas als alles geladen is (anders lijkt een taak 'weg')
  if (aiBezig || (!bron && (!ingelogd() || !cloudGeladen())) || !alleAgenten().length) return;
  aiBezig = true;
  let iets = false;
  // v249: wat weg mag, pas weghalen als het toegepaste echt in Firestore staat (zie nuOpgeslagen); geraakt = taken die veranderden
  const teWissen = [], geraakt = new Set();
  try {
    for (const t of alleAgenten()) {
      // v249: eerst wat al is toegepast als schrijfactie klaarzetten, vóór het volgende await: komt er intussen een snapshot binnen,
      // dan schrijft bouw() dit eerst weg in plaats van het met de stand uit Firestore te overschrijven (zo raakten meldingen kwijt)
      if (iets) planSchrijven();                 // ook agenten van je gekoppelde accounts: hun meldingen over taken die jij gaf
      if (t.geheimWeg) continue;                     // v212: koppellink van je gelinkte account staat in zijn kluis en is hier niet te lezen
      let lijst = [];
      try { lijst = await lees(t.id); } catch { continue; }
      // v242: loopt dit tabblad achter op de AI-link (nieuwere berichten bij een taak, van een ander tabblad/apparaat)? Dan de
      // meldingen voor die taak nog niet toepassen (anders schrijft dit tabblad zijn oude logboek/gesprek terug); ze blijven liggen
      let achter = new Set();
      if (lijst.some(m => typeof m.taak === "string" && m.taak !== "algemeen")) {
        const link = bron ? (bron.link ? await bron.link(t.id) : null) : await aiLinkNu(t.id).catch(() => null);
        if (link) achter = aiAchterVoor(t.id, link, (id) => taak(id) || project(id));
      }
      for (const m of lijst.slice(0, 200)) {
        { const x0 = achter.size ? taak(m.taak) || project(m.taak) : null;   // v242: eerst bij zijn (zie hierboven); niets van deze melding nu
          if (x0 && achter.has(x0.id) && !(x0.ai?.log || []).some(l => l.id === m.id)) continue; }
        // gebruik: alleen informatie over tegoed/limiet. Een melding met alléén gebruik zegt niets over of de agent
        // weer bezig is: die wist geen 'wacht' (toestemming/limiet) en komt niet bij een taak of in een gesprek
        // v181: ook 'aanhaak' (hoe de agent aanhaakt: meeluisteren of vaste momenten) is alleen informatie
        const alleenGebruik = (typeof m.gebruik === "string" || typeof m.aanhaak === "string" || typeof m.verbruik === "string") && !["status", "tekst", "deeltaken", "bericht", "nieuw", "wacht"].some(k => m[k] != null && m[k] !== "");
        if (typeof m.gebruik === "string" && aiGebruikZet(t, m)) iets = true;
        if (typeof m.aanhaak === "string" && aiAanhaakZet(t, m)) iets = true;
        if (typeof m.verbruik === "string" && aiVerbruikZet(t, m)) iets = true;   // v232: wat de taak kostte (planning leert ervan)
        // wacht: de agent kan niet verder (toestemming, limiet) of weer wel; elke andere melding betekent: hij is weer bezig
        if (typeof m.wacht === "string") { aiWachtZet(t, m); iets = true; }
        else if (!alleenGebruik && d().aiWacht?.[t.aid]) { aiWachtEinde(t.aid, m.tijd?.toDate?.()?.toISOString?.()); delete d().aiWacht[t.aid]; iets = true; }
        const nieuwTekst = typeof m.nieuw === "string" ? aiNieuw(t, m) : "";
        if (nieuwTekst) iets = true;
        const x = taak(m.taak) || project(m.taak);
        // na goedkeuren: alleen een bericht, logboektekst of bestand van de agent komt nog bij de taak; de status blijft (afgerond).
        // v174: dat gebeurt stil (geen seintje, geen 'nieuw bericht'): na akkoord is de taak voor jou af. Alleen een vraag meldt zich.
        // v241: ook 🖐-taakjes voor jou mag de agent na goedkeuren nog bijwerken of vervangen (zijn andere deeltaken niet)
        const naDeel = !!(x && x.status === "klaar" && typeof m.deeltaken === "string" && deelLijst(m.deeltaken).some(y => deelVoorJou(y) || isVoorJouDeel(y)));
        const naAf = x && x.status === "klaar" && ((typeof m.bericht === "string" && m.bericht.trim()) || (typeof m.tekst === "string" && m.tekst.trim()) || typeof m.bestand === "string" || naDeel);
        // verwerkt = deze melding is hier toegepast (of was dat al); anders laten liggen voor een venster/account dat de taak wél kan zien
        let verwerkt = alleenGebruik || typeof m.wacht === "string" || m.taak === "algemeen" || !!(x && (x.ai?.log || []).some(l => l.id === m.id)) || (x && x.status === "klaar" && !naAf);
        if (!alleenGebruik && x && isAi(x) && aiMag(t, x.id) && (x.status !== "klaar" || naAf) && !(x.ai?.log || []).some(l => l.id === m.id)) {
          verwerkt = true;
          const ai = { aan: !!x.ai?.aan, agent: x.ai?.agent || "", ...(x.ai?.door ? { door: x.ai.door } : {}), status: aiStatus(x), deeltaken: x.ai?.deeltaken || [], log: x.ai?.log || [], opmerking: x.ai?.opmerking || "" };
          if (naAf) { m.status = null; if (!naDeel) delete m.deeltaken; }
          if (m.status && AISTATUS[m.status]) ai.status = m.status;
          else if (ai.status === "open" && (typeof m.deeltaken === "string" || (m.tekst && !m.vraag) || (m.bericht && !m.vraag))) ai.status = "bezig";   // meldt voortgang → opgepakt (ook als de AI vergat 'bezig' te zetten)
          if (naAf) ai.status = aiStatus(x);   // afgeronde taak: AI-status blijft zoals hij was
          let vervTekst = "";
          if (typeof m.deeltaken === "string") { try { const dl = JSON.parse(m.deeltaken);
            if (Array.isArray(dl)) { let goed = dl.filter(y => y && typeof y.titel === "string" && y.titel.trim()).slice(0, 50).map(y => ({ ...y, titel: deelTitel(y) }));
              // v241: na goedkeuren alleen de 🖐-taakjes uit de melding; de andere deeltaken blijven zoals ze waren
              const oudInfo = x.deeltaakInfo && typeof x.deeltaakInfo === "object" ? x.deeltaakInfo : {};
              if (naAf) goed = [...(x.ai?.deeltaken || []).filter(y => !isVoorJouDeel(y)).map(y => ({ titel: y.titel, klaar: !!y.klaar, ...(oudInfo[y.titel] ? { omschrijving: oudInfo[y.titel] } : {}) })), ...goed.filter(y => isVoorJouDeel(y))].slice(0, 50);
              // v241: een 🖐-taakje vervangen ('Vervangt: <oude titel>' als eerste regel van de omschrijving, of het veld vervangt):
              // het oude verdwijnt, het gesprek erover staat voortaan bij het nieuwe (deelVervangen: oud → nieuw)
              const verv = vervangDeel(x, goed); if (verv.tekst) vervTekst = verv.tekst;
              goed = verv.goed;
              // v239: wat jij al afvinkte bij 'Voor jou te doen', blijft afgevinkt (de agent stuurt steeds de hele lijst)
              const jijKlaar = new Set((x.ai?.deeltaken || []).filter(y => y.klaar && isVoorJouDeel(y)).map(y => y.titel));
              ai.deeltaken = goed.map((y, i) => ({ id: "d" + i, titel: y.titel, klaar: !!y.klaar || (isVoorJouDeel(y) && jijKlaar.has(y.titel)) }));
              // v197: omschrijving per deeltaak (los van ai, op titel: oudere versies laten dit veld staan)
              const info = Object.fromEntries(goed.filter(y => typeof y.omschrijving === "string" && y.omschrijving.trim()).map(y => [y.titel, y.omschrijving.trim().slice(0, 2000)]));
              if (Object.keys(info).length) x.deeltaakInfo = info; else delete x.deeltaakInfo; } } catch {} }
          if (typeof m.bericht === "string" && m.bericht.trim()) {
            // v241: antwoord op een 🖐-taakje: eerste regel 'Over: 🖐 <titel>' (of het veld over) → bij dat taakje in 'Voor jou te doen'
            let btekst = m.bericht.trim(), over = "";
            const ov = typeof m.over === "string" && m.over.trim() ? { ref: m.over, rest: btekst } : eersteRegel(btekst, "Over");
            if (ov) { over = vjZoek(x, ov.ref); if (over && ov.rest) btekst = ov.rest; }
            ai.chat = [...(x.ai?.chat || []), { id: m.id, t: m.tijd?.toDate?.()?.toISOString?.() || new Date().toISOString(), van: "ai", naam: t.naam, tekst: btekst.slice(0, 4000), vraag: !!m.vraag, ...(over ? { over } : {}) }].slice(-100);
            if (over) toast(`💬 ${t.naam} antwoordde bij 🖐 „${vjTitelVan(over)}”`);
            else if (m.vraag || !naAf) toast(m.vraag ? `❓ ${t.naam} heeft een vraag over „${x.titel}”` : `💬 ${t.naam} over „${x.titel}”`);
          } else if (x.ai?.chat) ai.chat = x.ai.chat;
          const door = String(t.naam + (m.door && m.door !== t.naam ? ` (${m.door})` : "")).slice(0, 60);
          const delen = [nieuwTekst, m.status ? "Status: " + AISTATUS[m.status] : "", m.bericht ? (m.vraag ? "Vraag gesteld (zie gesprek)" : "Bericht (zie gesprek)") : "", typeof m.deeltaken === "string" ? `Deeltaken bijgewerkt (${ai.deeltaken.filter(y => y.klaar).length}/${ai.deeltaken.length} klaar)` : "", vervTekst, m.tekst ? String(m.tekst) : ""].filter(Boolean);
          ai.log = [...ai.log, { id: m.id, t: m.tijd?.toDate?.()?.toISOString?.() || new Date().toISOString(), door, tekst: delen.join(" — ").slice(0, 4000) }].slice(-30);
          x.ai = ai; iets = true; geraakt.add(x.id);
          // bestand dat de agent uploadde (via het doorgeefluik): bij de taak zetten, met zijn naam
          if (typeof m.bestand === "string") {
            let bm = null; try { bm = veiligeBestanden([{ ...JSON.parse(m.bestand), van: "ai", door: t.naam, tijd: m.tijd?.toDate?.()?.toISOString?.() || new Date().toISOString() }])[0]; } catch {}
            if (bm && !(x.bestanden || []).some(y => y.id === bm.id) && (x.bestanden || []).length < GRENS.bestanden) {
              x.bestanden = [...(x.bestanden || []), bm];
              ai.log = [...ai.log.slice(0, -1), { ...ai.log.at(-1), tekst: [ai.log.at(-1)?.tekst, `Bestand: ${bm.naam}`].filter(Boolean).join(" — ").slice(0, 4000) }];
              if (!naAf) toast(`📎 ${t.naam} zette „${bm.naam}” bij „${x.titel}”`);
            }
          }
          // links die de agent noemt (resultaat, voorbeeld, pull request…) komen bij de taak te staan, zodat je ze daar terugvindt
          const urls = [...new Set(String((m.tekst || "") + " " + (m.bericht || "")).match(/https:\/\/[^\s<>"'()]+/g) || [])].map(u => u.replace(/[.,;:!?]+$/, "")).filter(veiligeUrl).slice(0, 10);
          if (urls.length) { x.links ||= []; for (const u of urls) if (x.links.length < GRENS.links && !x.links.some(l => l.url === u)) x.links.push({ url: u, label: `${t.naam}: ${linkInfo(u).label || "link"}` }); }
          if (m.status === "beoordelen") toast(`🤖 „${x.titel}” staat ter beoordeling`);
        }
        const leeftijd = Date.now() - (m.tijd?.toDate?.()?.getTime?.() || Date.now());
        if (!verwerkt && leeftijd < 3 * 864e5) continue;   // niet weggooien: hoort bij iets dat dit venster (nog) niet ziet
        teWissen.push([t.id, m.id]);
      }
    }
    if (iets) { bewaar(); render(); }
    // v249: pas weghalen als het in Firestore staat; lukt dat (nog) niet, dan blijven ze liggen en ziet de volgende ronde aan het
    // logboek (melding-id) dat ze al zijn toegepast. Nooit eeuwig wachten op het weghalen zelf (offline: aiBezig zou vast blijven)
    if (teWissen.length && await (bron?.opgeslagen || nuOpgeslagen)([...geraakt]))
      for (const [s, id] of teWissen) { try { await Promise.race([wis(s, id), new Promise(r => setTimeout(r, 10e3))]); } catch {} }
    if (!aiVerwerk.eenKeer) { aiVerwerk.eenKeer = true; if (!iets && huidige() === "vandaag") render(); }
  } finally { aiBezig = false; }
}
setInterval(() => aiVerwerk().catch(() => {}), 30000);
// Een agent die te lang niet reageert, moet ook zonder klikken op Vandaag verschijnen (alleen hertekenen als dat verandert)
let stilAfdruk = "";
setInterval(() => {
  const nu = aiStiltes().map(x => x.aid + ":" + x.sinds).join();
  if (nu !== stilAfdruk) { stilAfdruk = nu; if (huidige() === "vandaag" && !document.querySelector("dialog[open]") && !document.activeElement?.matches?.("input,textarea,select")) render(); }
}, 60000);
setTimeout(() => aiVerwerk().catch(() => {}), 6000);
// 🎤 inspreken en 🔊 voorlezen (v167): één luisteraar voor alle knoppen; meldingen als toast
spraakMelding((t) => toast(t)); spraakStart();
// v172: je voorkeur voor voorlezen (stem, snelheid) staat in je instellingen, dus in je account: mee naar je andere apparaten
voorleesBron({ lees: () => d().instellingen?.voorlezen, zet: (v) => { d().instellingen = { ...(d().instellingen || {}), voorlezen: v }; bewaar(); } });

function omschrijvingVeld(c, agent = "") {
  const proj = c.type === "project";
  return `<label class="veld">📝 ${agent ? `Opdracht voor ${esc(agent)}` : "Omschrijving"} <small class="hint">— ${agent ? "hier begint het gesprek: wat moet er gebeuren, waarom, wanneer is het goed, waar staat wat. Rustig uitschrijven mag." : "wat moet er gebeuren, waarom, wat is het resultaat, waar staat wat. Zo uitgebreid als je wilt; ook wat een AI-agent als opdracht leest."}</small>
    ${spraakVak(`<textarea name="omschrijving" maxlength="${GRENS.omschrijving}" class="omschrijving" placeholder="${proj ? "Doel en achtergrond van het project, wat er af moet zijn, randvoorwaarden, bronnen…" : "Opdracht: wat moet er precies gebeuren, wanneer is het goed, waar vind je wat…"}">${esc(c.omschrijving || "")}</textarea>`)}</label>`;
}
function aiEditorBlok(c, item, nieuw) {
  const proj = aiProject(c), aan = !!c.ai?.aan, o = overzicht(c.overzicht), agenten = agentHaak.alle();
  // v197: in een AI-project kun je één taak toch aan een andere agent of aan jezelf (handmatig) geven
  const anders = c.type === "taak" && proj ? `<div class="veld" style="font-size:13px;color:var(--meta)">Alleen deze taak voor een ander?</div>
    <div class="chips">${[["", `🤖 ${agentNaam(proj.ai.agent)} (project)`], [HANDMATIG, "🖐 " + HANDNAAM + " (handmatig)"], ...agenten.filter(a => a.aid !== proj.ai.agent).map(a => [a.aid, "🤖 " + a.naam])].map(([aid, n]) =>
      `<button type="button" data-aiagent="${esc(aid)}" style="${aid === (aan ? c.ai.agent : "") ? "border-color:var(--accent);color:var(--accent)" : ""}">${esc(n)}</button>`).join("")}</div>` : "";
  if (proj && aan && c.ai.agent && c.ai.agent !== proj.ai.agent) return `<div class="paneel aiblok${c.ai.agent === HANDMATIG ? " handmatigblok" : ""}"><b>${c.ai.agent === HANDMATIG ? "🖐 Voor jou (handmatig)" : `🤖 Voor ${esc(agentNaam(c.ai.agent))}`}</b>
    <span class="hint">— wijkt af van het project „${esc(proj.titel)}” (${esc(agentNaam(proj.ai.agent))}). ${c.ai.agent === HANDMATIG ? "Dit doe je zelf; vink af als het klaar is." : `Alleen ${esc(agentNaam(c.ai.agent))} ziet deze taak; ${esc(agentNaam(proj.ai.agent))} ziet hem als ‘bij een ander’.`}</span>
    ${anders}${c.ai.agent !== HANDMATIG && !nieuw ? omschrijvingVeld(c, agentNaam(c.ai.agent)) + aiGesprek(c) + aiVoortgang(c) : ""}</div>`;
  if (proj) return `<div class="paneel aiblok"><b>🤖 Hoort bij AI-project „${esc(proj.titel)}” (${esc(agentNaam(proj.ai.agent))})</b> <span class="hint">— de agent werkt hieraan; status: ${AISTATUS[aiStatus(c)]}.</span>
    ${nieuw ? "" : omschrijvingVeld(c, agentNaam(proj.ai.agent)) + aiGesprek(c)}${aiVoortgang(c)}${anders}</div>`;
  const huidig = aan ? c.ai.agent : "";
  return `<div class="paneel aiblok">
    <div class="veld" style="font-size:13px;color:var(--meta)">🤖 Aan een AI-agent geven</div>
    ${`<div class="chips">${[["", "Niet", ""], [HANDMATIG, "🖐 " + HANDNAAM + " (handmatig)", ""], ...agenten.map(a => [a.aid, "🤖 " + a.naam, a.email || (a.vanUid ? "gekoppeld account" : "")])].map(([aid, n, via]) =>
        `<button type="button" data-aiagent="${esc(aid)}" style="${aid === huidig ? "border-color:var(--accent);color:var(--accent)" : ""}" ${via ? `title="Agent van je gekoppelde account ${esc(via)}"` : ""}>${esc(n)}${via ? ` <small class="hint">🔗 ${esc(via.split("@")[0])}</small>` : ""}</button>`).join("")}</div>`
      + (agenten.length ? "" : `<span class="hint">Voor een AI: maak eerst een agent aan in <a href="#instellingen" data-tab="koppelingen">Instellingen → Agenda's &amp; accounts → AI-agenten</a> (bijv. Claude, ChatGPT).</span>`)}
    ${aan && huidig === HANDMATIG ? `<span class="hint">🖐 Dit doe je zelf (handmatig); vink af als het klaar is. Opvallend gekleurd in je lijsten.</span>`
      : aan ? `<span class="hint">${c.type === "project" ? `${esc(agentNaam(huidig))} werkt aan dit project en al zijn taken en mag zelf deeltaken maken. Jij vinkt alleen af wat je gaf.` : `${esc(agentNaam(huidig))} werkt hieraan en mag zelf deeltaken maken. Jij vinkt af na beoordeling.`} Wordt niet in jouw agenda ingepland.${o?.opslag ? " ⚠️ Deze lijst staat in je eigen Drive/OneDrive: die gaat nooit naar buiten, dus de agent ziet hem niet." : ""}</span>` : ""}
    ${aan && !nieuw ? omschrijvingVeld(c, agentNaam(huidig)) + aiGesprek(c) + aiVoortgang(c) : ""}
  </div>`;
}
/** Staat er een vraag van de agent open (laatste bericht is een vraag van hem)? */
const aiVraagOpen = (x) => { const l = (x?.ai?.chat || []).at(-1); return !!(l && l.van === "ai" && l.vraag); };
/** Een nieuw (ongelezen) bericht van de agent: het laatste in het gesprek is van hem, geen vraag, en je hebt de taak sindsdien niet geopend.
 *  v174: niet bij een goedgekeurde taak — die is voor jou af; een bericht daarna staat stil in het gesprek (een vraag telt wel). */
const aiBerichtNieuw = (x) => { const l = (x?.ai?.chat || []).at(-1); return !!(l && x.status !== "klaar" && l.van === "ai" && !l.vraag && String(l.t || "") > String(d().aiGelezen?.[x.id] || "")); };
/** Bericht gelezen (taak geopend, beantwoord of 'gelezen' getikt) — op al je apparaten */
function aiZetGelezen(x) {
  const l = (x?.ai?.chat || []).at(-1); if (!l || !aiBerichtNieuw(x)) return;
  const g = Object.entries({ ...(d().aiGelezen || {}), [x.id]: l.t }).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 200);
  d().aiGelezen = Object.fromEntries(g); bewaar();
}
/** Moet jij iets doen voor deze AI-taak/project? "vraag" (de agent wacht op je antwoord), "beoordelen" (de agent is klaar),
 *  "bericht" (nieuw bericht van de agent) of "" */
const aiActie = (x) => !x || x.status === "klaar" || !isAi(x) ? "" : aiVraagOpen(x) ? "vraag" : aiStatus(x) === "beoordelen" ? "beoordelen" : aiBerichtNieuw(x) ? "bericht" : "";
/** Taken in een project (en zijn deelprojecten) waar een agent op jou wacht */
const aiActiesIn = (p) => [p, ...deelprojecten(p.id)].flatMap(x => [...(x === p ? [] : [x]), ...takenVan(x.id)]).filter(aiActie);
const actieKlasse = (x) => (aiActie(x) ? " actie" : "") + (x && x.status !== "klaar" && isHandmatig(x) ? " handmatig" : "");
/**
 * Live zetten: staat iets klaar in een schaduw-/testomgeving, dan geeft de agent zijn taak een deeltaak "Live zetten…" (nog niet
 * klaar). Dan staat hier een knop 🚀 Live zetten: die stuurt de agent een bericht (= seintje); hij zet het live, vinkt die deeltaak
 * af en meldt waar het staat. Pas daarna keur je goed.
 */
const aiLiveOpen = (x) => (x?.ai?.deeltaken || []).some(d => /^live zetten/i.test(String(d.titel || "").trim()) && !d.klaar);
function aiLiveKnop(x) {
  if (!aiLiveOpen(x)) return "";
  const chat = x.ai?.chat || [], laatsteIk = [...chat].reverse().find(m => m.van === "ik" && /^🚀/.test(m.tekst || ""));
  const naIk = laatsteIk && !(x.ai?.log || []).some(l => l.door && l.door !== "jij" && Date.parse(l.t) > Date.parse(laatsteIk.t));
  if (naIk) return `<span class="hint">⏳ ${esc(agentNaam(aiAgent(x)))} zet het nu live…</span> `;
  return `<button type="button" class="knop klein prim" data-ailive="${x.id}" data-aitype="${x.type}" title="Akkoord om live te zetten: de agent zet het live en meldt waar het staat; daarna keur je goed">🚀 Live zetten</button> `;
}
/** Bovenaan in de taak: de open vraag (met antwoordvak) of de beoordeling, zodat je niet hoeft te zoeken */
function aiActieBlok(c) {
  const nieuwBer = isAi(c) && aiBerichtNieuw(c), a = aiActie(c);
  if (nieuwBer) setTimeout(() => aiZetGelezen(c), 0);   // je hebt hem nu voor je
  const ber = nieuwBer ? (() => { const v = c.ai.chat.at(-1);
    return `<div class="paneel aiactie aiberichtnieuw"><b>💬 Nieuw bericht van ${aiLabel(v.naam || agentNaam(aiAgent(c)))}</b> <small class="hint">${esc(v.t ? fmtDatum(dagStr(new Date(v.t))) + " " + fmtTijd(v.t) : "")}</small> ${voorleesKnop("tb:" + c.id)}
      ${aiSindsHtml(c)}
      ${aiInvoer(c, `<textarea data-aichattekst data-concept="${c.id}" rows="2" placeholder="Reageren (hoeft niet)…"></textarea>`, `<button type="button" class="knop klein" data-aichatstuur="${c.id}" data-aitype="${c.type}">${aiStuurKnop(c, "Reageren", true)}</button>`)}
      <a href="#" class="hint" data-naargesprek>Hele gesprek bekijken ↓</a></div>`; })() : "";
  if (!a || a === "bericht") return ber;
  return (a === "beoordelen" ? "" : ber) + aiActieBlok2(c, a);   // v166: ter beoordeling = één paneel met het bericht erin
}
function aiActieBlok2(c, a) {
  const naam = esc(agentNaam(aiAgent(c)));
  if (a === "vraag") { const v = c.ai.chat.at(-1);
    return `<div class="paneel aiactie"><b>❓ ${aiLabel(v.naam || agentNaam(aiAgent(c)))} heeft een vraag</b> <small class="hint">${esc(v.t ? fmtDatum(dagStr(new Date(v.t))) + " " + fmtTijd(v.t) : "")}</small> ${voorleesKnop("tv:" + c.id)}
      ${aiSindsHtml(c)}
      ${aiInvoer(c, `<textarea data-aichattekst data-concept="${c.id}" rows="3" placeholder="Je antwoord aan ${naam}…"></textarea>`, `<button type="button" class="knop klein prim" data-aichatstuur="${c.id}" data-aitype="${c.type}">${aiStuurKnop(c, "Antwoorden", true)}</button>`)}
      <a href="#" class="hint" data-naargesprek>Hele gesprek bekijken ↓</a></div>`; }
  return `<div class="paneel aiactie"><b>👀 ${aiLabel(agentNaam(aiAgent(c)))} is klaar — ter beoordeling</b> ${voorleesKnop("tk:" + c.id, "", aiSindsIk(c).lijst.length ? "" : `AI-agent ${agentNaam(aiAgent(c))} is klaar, ter beoordeling.`)}
    ${aiSindsHtml(c)}
    ${aiKlaarKnoppen(c, "✓ Goedkeuren en afvinken")}</div>`;
}
function aiGesprek(c) {
  const chat = c.ai?.chat || [], naam = agentNaam(aiAgent(c)), terug = aiTerugBijBericht(c);
  const tijd = (t) => t ? new Date(t).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  return `<div class="aigesprek${terug ? " terug" : ""}"><div class="veld" style="font-size:13px;color:var(--meta)">💬 Gesprek met ${esc(naam)} <small class="hint">— vragen en antwoorden over de opdracht hierboven; er is geen haast</small></div>
    <div class="aichat" data-aichatlijst>${chat.map((m, i) => `<div class="aibericht ${m.van === "ai" ? "vanai" : "vanmij"}${m.vraag ? " vraag" : ""}"${m.van === "ai" ? aiTekstAttr(m.naam || naam) : ""}>
        <div class="aiwie">${m.van === "ai" ? aiBadge() + " 🤖 " + esc(m.naam || naam) + (m.vraag ? " · ❓ vraag" : "") + " " + voorleesKnop(`g:${c.id}:${i}`) : m.uid && !isIk(m.uid) ? "👤 " + esc(overzicht(c.overzicht)?.ledenInfo?.[m.uid]?.naam || "Medelid") + " <small class=\"hint\">(geen opdracht voor de agent)</small>" : "Jij"} <small>${esc(tijd(m.t))}</small>${m.over ? ` <small class="hint">· 🖐 over „${esc(vjTitelVan(m.over))}”</small>` : ""}</div><div class="aitekst"${m.van === "ai" ? aiTekstAttr(m.naam || naam) : ""}>${esc(m.tekst)}</div></div>`).join("")
      || `<div class="hint">Nog geen berichten. Heeft ${esc(naam)} een vraag, dan verschijnt die hier; jij kunt ook zelf iets toelichten.</div>`}</div>
    ${terug ? `<div class="hint aiterughint">👀 ${esc(naam)} meldde dit klaar. Klopt er iets niet of moet er meer gebeuren? Schrijf het hier: versturen stuurt de taak terug naar ${esc(naam)}, met jouw bericht erbij. Is het goed, gebruik dan ✓ Goedkeuren bovenaan.</div>` : ""}
    <div class="aiinvoer">${spraakVak(`<textarea data-aichattekst data-concept="${c.id}" rows="${terug ? 4 : 2}" placeholder="${terug ? "Wat moet " + esc(naam) + " nog doen of anders doen?" : aiVraagOpen(c) ? "Je antwoord aan " + esc(naam) + "…" : "Bericht of extra toelichting voor " + esc(naam) + "…"}"></textarea>`)}
      <button type="button" class="knop klein prim" data-aichatstuur="${c.id}" data-aitype="${c.type}">${aiStuurKnop(c, "Versturen")}</button></div></div>`;
}
/** Bij opslaan uit het venster: alleen agent/aan uit het venster; gesprek, logboek en voortgang zoals ze nu zijn
 *  (de agent kan intussen iets gemeld hebben) */
function aiSamen(item, ai) {
  const nu = actueel(item)?.ai;                     // de echte taak: de agent kan intussen iets gemeld hebben
  if (!nu) return ai;
  const ander = ai.agent !== nu.agent;
  return { ...nu, aan: ai.aan, agent: ai.agent, ...(ai.door ? { door: ai.door } : {}), ...(ander ? { status: "open", deeltaken: [], sinds: ai.sinds || new Date().toISOString() } : {}) };
}
/** Bericht van jou in het gesprek bij een AI-taak */
function aiStuur(x, tekst, extra = null) {
  tekst = String(tekst || "").trim().slice(0, 4000);
  if (!x || !tekst) return false;
  if (!extra) conceptWeg(x.id);
  x.ai = { status: "open", deeltaken: [], log: [], opmerking: "", ...(x.ai || {}), chat: [...(x.ai?.chat || []), { id: "c" + Date.now().toString(36), t: new Date().toISOString(), van: "ik", ...ikUid(), tekst, ...(extra || {}) }].slice(-100) };
  bewaar(); aiSnel(); return true;   // v231: de AI-link (en het seintje) meteen, niet pas na 3 s: na een 🚀 klik je de app vaak meteen weg
}
function aiVoortgang(c) {
  if (c.status === "klaar") return `<div class="aistatus">Status: <b>✓ ${c.ai?.log?.some(l => l.door === "jij" && /^Goedgekeurd/.test(l.tekst || "")) ? "goedgekeurd en afgerond" : "afgerond"}</b>${c.klaarOp ? ` <small class="hint">${esc(fmtDatum(dagStr(new Date(c.klaarOp))) + " " + fmtTijd(c.klaarOp))}</small>` : ""}</div>${aiVoortgangRest(c)}`;
  return `<div class="aistatus">Status: <b>${aiStatus(c) === "bezig" ? esc(agentNaam(aiAgent(c))) + " is bezig" : AISTATUS[aiStatus(c)]}</b>${c.ai?.opmerking ? ` · jouw opmerking: <i>${esc(c.ai.opmerking)}</i>` : ""} ${aiStatusVoorlees(c)}</div>${aiBalk(c, true)}${aiVoortgangRest(c)}`;
}
/** 🔊 bij de status: status + de laatste melding van de agent (logboek), zodat je die ook kunt laten voorlezen */
function aiStatusVoorlees(c) {
  const l = [...(c.ai?.log || [])].reverse().find(x => x.door && x.door !== "jij"), st = aiStatus(c);
  const status = st === "bezig" ? agentNaam(aiAgent(c)) + " is bezig" : String(AISTATUS[st] || "").replace(/<[^>]*>/g, "");
  return voorleesKnop("s:" + c.id, "", `Status: ${status}.` + (l ? ` Laatste melding van AI-agent ${l.door}: ${String(l.tekst || "")}` : ""));
}
/** Deeltaken en logboek van de agent (ook bij een afgeronde taak: alles blijft na te lezen) */
function aiVoortgangRest(c) {
  const dl = c.ai?.deeltaken || [], log = (c.ai?.log || []).slice().reverse();   // het hele logboek (max. 30), nieuwste eerst
  return `${dl.length ? `<div class="hint" style="margin-top:6px">${aiBadge()} Deeltaken van ${esc(agentNaam(aiAgent(c)))} <small>(door de AI bijgehouden; hoef jij niet af te vinken${dl.some(isVoorJouDeel) ? "; 🖐 = voor jou: vink dat af op het AI-scherm bij ‘Voor jou te doen’" : ""})</small></div><ul class="aideel"${aiTekstAttr(agentNaam(aiAgent(c)))}>${dl.map(y => { const o = c.deeltaakInfo?.[y.titel]; return `<li class="${y.klaar ? "klaar" : ""}${isVoorJouDeel(y) ? " voorjoudeel" : ""}">${o ? `<details class="deelinfo"><summary>${y.klaar ? "✓" : "○"} ${esc(y.titel)}</summary><div class="deelomschr">${esc(o)}</div></details>` : `${y.klaar ? "✓" : "○"} ${esc(y.titel)}`}</li>`; }).join("")}</ul>` : ""}
    ${log.length ? `<details class="ailog"><summary>Logboek (${(c.ai?.log || []).length})</summary>${log.map((l, i) => `<div class="ailogregel"${l.door && l.door !== "jij" ? aiTekstAttr(l.door) : ""}><small class="hint">${esc(l.t ? new Date(l.t).toLocaleString("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "")} · ${l.door && l.door !== "jij" ? aiBadge() + " " : ""}${esc(l.door || "")}</small>${l.door && l.door !== "jij" ? " " + voorleesKnop(`l:${c.id}:${i}`) : ""}<div class="aitekst"${l.door && l.door !== "jij" ? aiTekstAttr(l.door) : ""}>${esc(l.tekst)}</div></div>`).join("")}</details>` : ""}`;
}

function koersVandaag() {
  const vd = vandaagStr(), lopend = d().koers.filter(a => binnenPeriode(a, vd) && koersZichtbaar(a) && koersVoorMij(a));
  if (!lopend.length) return `<h3>🎯 Koers</h3><div class="leeg">Leg je jaarplan / POP-afspraken vast en zie wat eraan bijdraagt: <a href="#koers">🎯 Koers</a></div>`;
  return `<h3 data-aantal="${lopend.length}" data-eenheid="doel|doelen">🎯 Koers <a href="#koers" class="hint" style="font-weight:400">alles →</a></h3><div class="lijst">${lopend.map(a => {
    const tk = koersTaken(a), k = tk.filter(t => t.status === "klaar").length, v = koersVoorstellen(a).length;
    return `<a class="item koersitem" href="#koers" style="--ok:${doelKleur(a)}" title="${esc(koersZichtTekst(a).lang)}"><span>${a.gedeeld ? "👥" : "🔒"}</span><div class="ibody"><div class="ititel">${esc(a.titel)}</div>
      <div class="imeta"><span>${esc(doelTekst(a))}</span><span>${k}/${tk.length} taken klaar</span>${v ? `<span class="tag hierop">💡 ${v} ${v === 1 ? "voorstel" : "voorstellen"}</span>` : ""}</div></div></a>`; }).join("")}</div>`;
}

function projectRij(p) {
  const v = projectVoortgang(p), wacht = p.status === "klaar" ? [] : aiActiesIn(p);
  return `<div class="item${actieKlasse(p) || (wacht.length ? " actie" : "")}" data-id="${p.id}" data-type="project" style="--ok:${ovKleur(p.overzicht)}">
    <span class="picoon" style="color:var(--ok);font-size:18px">${pIcoon(p)}</span>
    <div class="ibody"><div class="ititel">${esc(p.titel)}</div><div class="imeta">${qTag(p)}${aiWachtTag(wacht)}${datumTags(p)}<span>${v.klaar}/${v.totaal} taken</span></div>${aiBalk(p)}</div>
    ${linkjes(p)}${p.schatting ? `<span class="duur">${fmtDuur(p.schatting)}</span>` : ""}</div>`;
}

// ===== Matrix =====
function matrix() {
  const toon = voorkeur.lees("matrixToon", "beide"), soort = voorkeur.lees("matrixSoort", "eisenhower");
  const items = [
    ...(toon !== "taken" ? d().projecten.filter(p => !isLang(p)) : []),
    ...(toon !== "projecten" ? d().taken : []),
  ].filter(i => i.status !== "klaar" && zichtbaar(i) && doorWie(i));
  // kaartje; in de ene matrix een klein label met waar hij in de andere staat
  const kaart = (i, waar) => {
    const p = i.type === "taak" && i.project ? project(i.project) : null;
    const dl = doelDatum(i);
    const ps = i.type === "project" && d().taken.some(x => x.project === i.id && x.status !== "klaar") ? null : planStatus(i);
    const iv = impactVak(i), q = kwadrant(i);
    const ander = waar === "eisenhower" ? (iv ? `<small class="anderv" style="--qk:${IMPACTVAKKEN[iv].kleur}" title="Impact/inspanning: ${IMPACTVAKKEN[iv].naam}">${IMPACTVAKKEN[iv].icoon}</small>` : "")
      : `<small class="anderv" style="--qk:${qKleur(q)}" title="Eisenhower: ${KWADRANTEN[q].naam}">●</small>`;
    return `<div class="kaartje ${i.type === "project" ? "proj" : ""}${ps ? " pl-" + ps.soort : ""}" data-id="${i.id}" data-type="${i.type}" style="--ok:${ovKleur(i.overzicht)}">
      ${ps ? `<small class="plicoon" title="${ps.soort === "ja" ? "Ingepland: " + wanneer(ps.van) : ps.soort === "deels" ? "Deels ingepland, nog " + fmtDuur(ps.rest) : "Nog niet ingepland"}">${ps.soort === "ja" ? "📅" : ps.soort === "deels" ? "◐" : "○"}</small>` : ""}
      ${i.type === "project" ? `<span class="picoon" style="color:var(--ok)">${pIcoon(i)}</span>` : ""}<span class="ktit">${esc(i.titel)}${p ? ` <small>· ${p.icoon ? esc(p.icoon) + " " : ""}${esc(p.titel)}</small>` : ""}</span>
      ${dl ? `<small>${fmtDatum(dl)}</small>` : ""}${i.schatting ? `<small>${fmtDuur(i.schatting)}</small>` : ""}${i.type === "taak" && wachtNogOp(i).length ? `<small title="Wacht op een andere taak">⛓</small>` : ""}${i.type === "taak" && !isMijn(i) ? `<small>👤 ${esc(wieTekst(i))}</small>` : ""}${ander}</div>`;
  };
  const vakHtml = (attr, kleur, naam, sub, lijst, waar, leeg = "Sleep iets hierheen") => {
    const min = lijst.reduce((s, i) => s + (i.schatting || 0), 0);
    return `<section class="kwadrant" ${attr} style="--qk:${kleur}">
      <header><h2 data-aantal="${lijst.length}" data-eenheid="${lijst.every(i => i.type === "taak") ? "taak|taken" : lijst.every(i => i.type === "project") ? "project|projecten" : "item|items"}">${naam}</h2><small>${sub}</small><span class="tel">${lijst.length}${min ? " · " + fmtDuur(min) : ""}</span></header>
      ${lijst.sort((a, b) => prioriteit(b) - prioriteit(a)).map(i => kaart(i, waar)).join("") || `<span class="hint">${leeg}</span>`}</section>`;
  };
  const vak = (q) => vakHtml(`data-q="${q}"`, qKleur(q), KWADRANTEN[q].naam, KWADRANTEN[q].sub, items.filter(i => kwadrant(i) === q), "eisenhower");
  const ivak = (k) => vakHtml(`data-iq="${k}"`, IMPACTVAKKEN[k].kleur, IMPACTVAKKEN[k].icoon + " " + IMPACTVAKKEN[k].naam, IMPACTVAKKEN[k].sub, items.filter(i => impactVak(i) === k), "impact");
  const nog = items.filter(i => !impactVak(i));
  const eisenhower = `<div class="matrix">
    <div></div><div class="as">Urgent</div><div class="as">Niet urgent</div>
    <div class="as v">Belangrijk</div>${vak("doen")}${vak("plannen")}
    <div class="as v">Niet belangrijk</div>${vak("delegeren")}${vak("schrappen")}
  </div>`;
  const impact = `<div class="matrix">
    <div></div><div class="as">Weinig inspanning</div><div class="as">Veel inspanning</div>
    <div class="as v">Veel impact</div>${ivak("quickwin")}${ivak("groot")}
    <div class="as v">Weinig impact</div>${ivak("opvul")}${ivak("vermijd")}
  </div>
  ${nog.length ? `<div class="nogindelen">${vakHtml(`data-iq="nog"`, "var(--meta)", "Nog niet ingedeeld", "sleep naar een vak hierboven", nog, "impact")}</div>` : ""}`;
  const titel = soort === "impact" ? "Impact / inspanning" : soort === "beide" ? "Twee matrixen" : "Eisenhower-matrix";
  const sub = soort === "impact" ? "Sleep kaartjes om impact en inspanning te wijzigen" : soort === "beide" ? "Links urgent/belangrijk, rechts impact/inspanning" : "Sleep kaartjes om urgentie en belang te wijzigen";
  const knop = (k, t) => `<button type="button" data-w="${k}" style="${k === soort ? "border-color:var(--accent);color:var(--accent)" : ""}">${t}</button>`;
  return `<div class="titelbalk"><h1>${titel}</h1><span class="sub">${sub}</span>
    <div class="rechts chips" data-actie="matrixSoort">${knop("eisenhower", "Urgent/belangrijk")}${knop("impact", "Impact/inspanning")}${knop("beide", "Naast elkaar")}</div>
    <div class="rechts" data-actie="wieKeuze" style="margin-left:0">${wieKeuze()}</div>
    <div class="rechts chips" data-actie="matrixToon" style="margin-left:0">${["beide", "projecten", "taken"].map(x => `<button type="button" data-w="${x}" style="${x === toon ? "border-color:var(--accent);color:var(--accent)" : ""}">${x[0].toUpperCase() + x.slice(1)}</button>`).join("")}</div></div>
  ${soort === "beide" ? `<div class="tweematrix"><div><h3 class="matrixkop">Urgent / belangrijk</h3>${eisenhower}</div><div><h3 class="matrixkop">Impact / inspanning</h3>${impact}</div></div>`
    : soort === "impact" ? impact : eisenhower}
  <p class="hint matrixtips">${soort !== "impact" ? "Doen = vandaag/morgen zelf oppakken · Plannen = bewust tijd voor reserveren (hier zit de echte winst) · Delegeren = kan iemand anders dit? · Schrappen = wordt niet automatisch ingepland." : ""}
    ${soort !== "eisenhower" ? `${soort === "beide" ? "<br>" : ""}⚡ Quick wins = eerst doen, veel resultaat voor weinig moeite · 🏔️ Grote klussen = de moeite waard, opknippen en inplannen · 🧩 Opvullers = voor tussendoor · 🪨 Niet doen = veel moeite voor weinig resultaat: schrappen of anders aanpakken. Bij het inplannen gaan quick wins binnen hetzelfde urgent/belangrijk-vak net iets voor.` : ""}</p>`;
}

function activeerSlepen() {
  let sleep = null;
  $$(".kaartje", main).forEach(k => {
    // Muis: meteen slepen. Aanraken: eerst even vasthouden (dan kun je in een vak gewoon scrollen)
    k.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const touch = e.pointerType === "touch";
      const st = { x: e.clientX, y: e.clientY, k, actief: false, ghost: null, klaar: !touch };
      if (touch) st.timer = setTimeout(() => { if (sleep === st) { st.klaar = true; k.classList.add("klaarsleep"); navigator.vibrate?.(15); } }, 300);
      sleep = st;
      if (!touch) k.setPointerCapture(e.pointerId);
    });
    k.addEventListener("touchmove", (e) => { if (sleep?.k === k && sleep.klaar) e.preventDefault(); }, { passive: false });
    k.addEventListener("contextmenu", (e) => { if (sleep?.k === k) e.preventDefault(); });
    k.addEventListener("pointermove", (e) => {
      if (!sleep || sleep.k !== k) return;
      if (!sleep.klaar) {                                   // nog niet lang genoeg vastgehouden: dit is scrollen
        if (Math.hypot(e.clientX - sleep.x, e.clientY - sleep.y) > 8) { clearTimeout(sleep.timer); sleep = null; }
        return;
      }
      if (!sleep.actief && sleep.timer && !k.hasPointerCapture?.(e.pointerId)) try { k.setPointerCapture(e.pointerId); } catch {}
      if (!sleep.actief && Math.hypot(e.clientX - sleep.x, e.clientY - sleep.y) > 6) {
        sleep.actief = true;
        const r = k.getBoundingClientRect();
        sleep.ghost = k.cloneNode(true); sleep.ghost.classList.add("sleep");
        sleep.ghost.style.width = r.width + "px"; sleep.dx = e.clientX - r.left; sleep.dy = e.clientY - r.top;
        document.body.appendChild(sleep.ghost); k.style.opacity = .3;
      }
      if (sleep.actief) {
        sleep.ghost.style.left = e.clientX - sleep.dx + "px"; sleep.ghost.style.top = e.clientY - sleep.dy + "px";
        const doel = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList?.contains("kwadrant"));
        $$(".kwadrant", main).forEach(q => q.classList.toggle("doel", q === doel));
      }
    });
    const stop = (e) => {
      if (!sleep || sleep.k !== k) return;
      const st = sleep; sleep = null;
      clearTimeout(st.timer); k.classList.remove("klaarsleep");
      if (!st.actief) return;                       // gewone klik: main-klikhandler opent de editor
      st.ghost.remove(); k.style.opacity = "";
      const stopper = (ev) => ev.stopPropagation();
      window.addEventListener("click", stopper, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", stopper, { capture: true }), 0);
      const doel = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList?.contains("kwadrant"));
      $$(".kwadrant", main).forEach(q => q.classList.remove("doel"));
      if (doel) {
        const it = k.dataset.type === "project" ? project(k.dataset.id) : taak(k.dataset.id);
        if (it && doel.dataset.iq) {
          const iq = doel.dataset.iq, v = IMPACTVAKKEN[iq];
          if (iq === "nog") { if (impactVak(it)) { werkBij(it, { impact: null, inspanning: null }); toast(`„${it.titel}” → nog niet ingedeeld`); } }
          else if (impactVak(it) !== iq) { werkBij(it, { impact: v.impact, inspanning: v.inspanning }); toast(`„${it.titel}” → ${v.icoon} ${v.naam}`); }
          return;
        }
        const q = KWADRANTEN[doel.dataset.q];
        if (it && q && (it.urgent !== q.urgent || it.belangrijk !== q.belangrijk)) {
          const wasDoen = kwadrant(it) === "doen";
          werkBij(it, { urgent: q.urgent, belangrijk: q.belangrijk });
          toast(`„${it.titel}” → ${q.naam}`);
          naDoen(it, wasDoen);
        }
      }
    };
    k.addEventListener("pointerup", stop);
    k.addEventListener("pointercancel", (e) => { if (sleep?.k !== k) return; clearTimeout(sleep.timer); if (sleep.ghost) sleep.ghost.remove(); k.style.opacity = ""; k.classList.remove("klaarsleep"); $$(".kwadrant", main).forEach(q => q.classList.remove("doel")); sleep = null; });
  });
}

// ===== Projecten =====
function projecten() {
  const toonKlaar = voorkeur.lees("toonKlaarProj", false);
  const lijst = d().projecten.filter(p => zichtbaar(p) && (toonKlaar || p.status !== "klaar") && !ouderVan(p))
    // geen groepen: één overzicht, gesorteerd — eerst je eigen account, dan gekoppelde; daarbinnen alfabetisch (afgeronde onderaan)
    .sort((a, b) => (a.status === "klaar") - (b.status === "klaar") || vanGekoppeld(a) - vanGekoppeld(b) || alfa(a, b));
  const lang = lijst.filter(isLang);
  return `<div class="titelbalk"><h1>Projecten</h1><span class="sub">${lijst.length} ${lijst.length === 1 ? "project" : "projecten"}</span>
    <div class="rechts"><label class="schakel"><input type="checkbox" data-actie="toonKlaarProj" ${toonKlaar ? "checked" : ""}> afgerond tonen</label>
    <button class="knop prim" data-actie="nieuwProject">＋ Project</button></div></div>
  ${lijst.length ? `<div class="kaarten">${lijst.map(p => isLang(p) ? langKaart(p) : kortKaart(p)).join("")}</div>` : ""}
  ${lijst.length ? (lang.length ? "" : `<p class="hint">Tip: heeft een project geen duidelijk eind (of is het nog niet in zicht)? Maak het <b>♾️ langlopend</b> en knip het op in tussendoelen: kortlopende deelprojecten met een concreet resultaat.</p>`)
    : `<div class="leeg">Nog geen projecten. Begin met „＋ Project” en deel het op in taken.</div>`}`;
}
function kortKaart(p) {
  const v = projectVoortgang(p), ov = overzicht(p.overzicht);
  const open = takenVan(p.id).filter(t => t.status !== "klaar").sort((a, b) => !!aiActie(b) - !!aiActie(a) || prioriteit(b) - prioriteit(a));
  const schat = p.schatting || v.schatTaken, wacht = p.status === "klaar" ? [] : aiActiesIn(p);
  return `<article class="pkaart${actieKlasse(p) || (wacht.length ? " actie" : "")}" data-id="${p.id}" data-type="project" style="--ok:${ovKleur(p.overzicht)}">
      <div class="imeta">${qTag(p)}${aiWachtTag(wacht)}${datumTags(p)}<span>${ov ? esc(ov.icoon) + " " + esc(ov.naam) : ""}</span>${andereLeden(ov).length ? `<span title="Gedeelde lijst">👥 ${andereLeden(ov).length + 1}</span>` : ""}</div>
      <h2 data-aantal="${open.length}" data-eenheid="open taak|open taken">${projectIcoon(p) ? `<span class="picoon">${esc(projectIcoon(p))}</span> ` : ""}${esc(p.titel)}</h2>
      ${p.doel ? `<div class="pdoel">🏁 ${esc(p.doel)}</div>` : ""}
      <div class="balk"><i style="width:${v.pct}%"></i></div>
      <div class="cijfers"><span>${v.klaar}/${v.totaal} taken klaar</span><span title="Bestede tijd / geschatte tijd">${fmtDuur(v.werkelijk) || "0"} / ${fmtDuur(schat) || "?"}</span></div>
      ${p.schatting && v.schatTaken && Math.abs(p.schatting - v.schatTaken) > 30 ? `<div class="vergelijk">Projectschatting ${fmtDuur(p.schatting)} · som van taken ${fmtDuur(v.schatTaken)}</div>` : ""}
      ${open.length ? `<div class="lijst subtaken">${open.slice(0, 3).map(t => `<div class="imeta">${{ vraag: "❓", beoordelen: "👀", bericht: "💬" }[aiActie(t)] || "○"} ${esc(t.titel)} ${t.schatting ? "· " + fmtDuur(t.schatting) : ""}</div>`).join("")}${open.length > 3 ? `<div class="imeta">+ ${open.length - 3} meer</div>` : ""}</div>` : ""}
      ${linkjes(p)}
    </article>`;
}
function langKaart(p) {
  const v = projectVoortgang(p), ov = overzicht(p.overzicht);
  const deel = deelprojecten(p.id), open = deel.filter(x => x.status !== "klaar").sort(alfa);
  // 'nu' = het tussendoel dat als eerste aan de beurt is (vroegste deadline, dan prioriteit); de lijst zelf staat alfabetisch
  const nu = [...open].sort((a, b) => (doelDatum(a) || "9999").localeCompare(doelDatum(b) || "9999") || prioriteit(b) - prioriteit(a))[0];
  const gehaald = deel.filter(x => x.status === "klaar").sort((a, b) => (b.klaarOp || "").localeCompare(a.klaarOp || ""));
  const los = takenVan(p.id).filter(t => t.status !== "klaar");
  const wacht = aiActiesIn(p);
  return `<article class="pkaart lang${actieKlasse(p) || (wacht.length ? " actie" : "")}" data-id="${p.id}" data-type="project" style="--ok:${ovKleur(p.overzicht)}">
      <div class="imeta"><span class="tag">♾️ doorlopend</span>${aiActie(p) ? aiTag(p) : ""}${aiWachtTag(wacht)}<span>${ov ? esc(ov.icoon) + " " + esc(ov.naam) : ""}</span>${andereLeden(ov).length ? `<span title="Gedeelde lijst">👥 ${andereLeden(ov).length + 1}</span>` : ""}</div>
      <h2 data-aantal="${open.length + los.length}" data-eenheid="open|open">${projectIcoon(p) ? `<span class="picoon">${esc(projectIcoon(p))}</span> ` : ""}${esc(p.titel)}</h2>
      <div class="pdoel">${p.doel ? `🧭 ${esc(p.doel)}` : `<span class="hint">🧭 Stip op de horizon nog niet geformuleerd</span>`}</div>
      ${open.length ? `<div class="tussendoelen">${open.map(x => { const w = projectVoortgang(x), dl = doelDatum(x), isNu = x === nu;
        return `<div class="tussendoel${isNu ? " nu" : ""}" data-id="${x.id}" data-type="project">
          <div class="tdkop"><span>🏁</span><b>${esc(x.titel)}</b>${isNu ? `<span class="tag">nu</span>` : ""}${dl ? `<small>${fmtDatum(dl)}</small>` : ""}</div>
          ${x.doel ? `<div class="hint">${esc(x.doel)}</div>` : ""}
          ${w.totaal ? `<div class="balk"><i style="width:${w.pct}%"></i></div><small class="hint">${w.klaar}/${w.totaal} taken</small>` : `<small class="hint">nog geen taken</small>`}</div>`; }).join("")}</div>`
        : `<div class="hint">Nog geen tussendoel. Wat is een mooi, haalbaar eerste resultaat?</div>`}
      <div class="cijfers"><span>${gehaald.length ? `✓ ${gehaald.length} ${gehaald.length === 1 ? "tussendoel" : "tussendoelen"} gehaald${gehaald[0] ? ` (laatst: ${esc(gehaald[0].titel)})` : ""}` : "Nog geen tussendoel gehaald"}</span>
        <span title="Bestede tijd, alles bij elkaar">${fmtDuur(v.werkelijk) || "0"} besteed</span></div>
      ${los.length ? `<div class="hint">${los.length} ${los.length === 1 ? "losse taak" : "losse taken"} (doorlopend werk)</div>` : ""}
      <div><button type="button" class="knop klein" data-actie="tussendoel" data-w="${p.id}">＋ Tussendoel</button></div>
      ${linkjes(p)}
    </article>`;
}

/** Scheidingskop boven wat van je gekoppelde account(s) komt */
function gekoppeldKop(items, inhoud, klasse = "") {
  if (!items.length || !inhoud) return "";
  const mails = [...new Set(items.map(x => gelinkteInfo(overzicht(x.overzicht))?.email).filter(Boolean))];
  return `<h3 class="gekoppeldkop${klasse ? " " + klasse : ""}">🔗 Van je gekoppelde account${mails.length > 1 ? "s" : ""}${mails.length ? " " + mails.map(esc).join(", ") : ""}</h3>`;
}
// ===== Afgerond: wat heb je in een week, maand, kwartaal of jaar afgerond? =====
const PERIODES = { week: "Week", maand: "Maand", kwartaal: "Kwartaal", jaar: "Jaar" };
function periodeGrenzen(soort, stap) {
  const nu = new Date(); let van, tot;
  if (soort === "week") { van = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - ((nu.getDay() + 6) % 7) + 7 * stap); tot = new Date(van.getFullYear(), van.getMonth(), van.getDate() + 7); }
  else if (soort === "maand") { van = new Date(nu.getFullYear(), nu.getMonth() + stap, 1); tot = new Date(van.getFullYear(), van.getMonth() + 1, 1); }
  else if (soort === "kwartaal") { van = new Date(nu.getFullYear(), Math.floor(nu.getMonth() / 3) * 3 + 3 * stap, 1); tot = new Date(van.getFullYear(), van.getMonth() + 3, 1); }
  else { van = new Date(nu.getFullYear() + stap, 0, 1); tot = new Date(van.getFullYear() + 1, 0, 1); }
  const laatste = new Date(tot - 864e5);
  const naam = soort === "week" ? `Week ${weekNr(van)} · ${van.getDate()} ${MAAND[van.getMonth()]} – ${laatste.getDate()} ${MAAND[laatste.getMonth()]} ${laatste.getFullYear()}`
    : soort === "maand" ? `${MAANDLANG[van.getMonth()]} ${van.getFullYear()}` : soort === "kwartaal" ? `Q${van.getMonth() / 3 + 1} ${van.getFullYear()}` : `${van.getFullYear()}`;
  return { van, tot, naam };
}
const takenTabs = (v) => `<div class="takentabs" role="tablist"><a href="#taken" role="tab" aria-selected="${v === "taken"}" class="${v === "taken" ? "aan" : ""}">✓ Taken</a><a href="#afgerond" role="tab" aria-selected="${v === "afgerond"}" class="${v === "afgerond" ? "aan" : ""}">🏁 Afgerond</a></div>`;
/** Wat er in de gekozen periode is afgerond: per dag (nieuwste eerst), binnen een dag per project (en losse taken).
 *  Gedeeld door de weergave en het kopiëren als tekst, zodat die dezelfde volgorde hebben. */
function afgerondOpbouw() {
  const f = voorkeur.lees("afgerondFilter", { soort: "week", stap: 0, keus: {} });
  const { van, tot, naam } = periodeGrenzen(f.soort, f.stap);
  const inPeriode = (x) => x.status === "klaar" && x.klaarOp && new Date(x.klaarOp) >= van && new Date(x.klaarOp) < tot;
  const taken = d().taken.filter(inPeriode), projAf = d().projecten.filter(inPeriode);
  // groepen: projecten (ook van gekoppelde accounts) + losse taken per account; standaard aan = van je eigen account
  const sleutel = (x) => x.project || (vanGekoppeld(x) ? "los:gekoppeld" : "los:eigen");
  const groepen = [...new Set([...taken.map(sleutel), ...projAf.map(p => p.id)])].map(k => {
    const p = k.startsWith("los:") ? null : d().projecten.find(x => x.id === k);
    const gekoppeld = p ? !!vanGekoppeld(p) : k === "los:gekoppeld";
    return { k, p, gekoppeld, naam: p ? p.titel : gekoppeld ? "Losse taken (gekoppeld account)" : "Losse taken", aan: f.keus[k] ?? !gekoppeld, taken: taken.filter(t => sleutel(t) === k) };
  }).sort((a, b) => a.gekoppeld - b.gekoppeld || b.taken.length - a.taken.length || a.naam.localeCompare(b.naam));
  const aan = groepen.filter(g => g.aan), n = aan.reduce((som, g) => som + g.taken.length, 0);
  const minuten = aan.reduce((som, g) => som + g.taken.reduce((m, t) => m + (+t.werkelijk || 0), 0), 0);
  const projKlaar = projAf.filter(p => f.keus[p.id] ?? !vanGekoppeld(p));
  const dagVan = (x) => dagStr(new Date(x.klaarOp)), nieuwst = (a, b) => String(b.klaarOp).localeCompare(String(a.klaarOp));
  const dagKeys = [...new Set([...aan.flatMap(g => g.taken.map(dagVan)), ...projKlaar.map(dagVan)])].sort().reverse();
  const ditJaar = new Date().getFullYear();
  const dagen = dagKeys.map(key => {
    const x = new Date(key + "T12:00:00");
    const kop = `${DAGLANG[x.getDay()][0].toUpperCase() + DAGLANG[x.getDay()].slice(1)} ${x.getDate()} ${MAANDLANG[x.getMonth()]}${x.getFullYear() !== ditJaar ? " " + x.getFullYear() : ""}`;
    const dg = aan.map(g => ({ g, taken: g.taken.filter(t => dagVan(t) === key).sort(nieuwst), klaar: !!(g.p && projKlaar.includes(g.p) && dagVan(g.p) === key) }))
      .filter(x => x.taken.length || x.klaar)
      // eerst je eigen account; daarbinnen het project waar je die dag het laatst iets in afrondde bovenaan
      .sort((a, b) => a.g.gekoppeld - b.g.gekoppeld || String((b.taken[0] || b.g.p)?.klaarOp).localeCompare(String((a.taken[0] || a.g.p)?.klaarOp)));
    return { key, kop, groepen: dg, aantal: dg.reduce((s, x) => s + x.taken.length, 0) };
  });
  return { f, naam, groepen, dagen, n, minuten, projKlaar };
}
function afgerond() {
  const { f, naam, groepen, dagen, n, minuten, projKlaar } = afgerondOpbouw();
  const chip = (g) => `<button type="button" class="chip${g.aan ? " aan" : ""}" data-actie="afgerondKeus" data-w="${esc(g.k)}" aria-pressed="${g.aan}">${g.gekoppeld ? "🔗 " : ""}${esc(g.naam)} <small>${g.taken.length}</small></button>`;
  const rij = (t) => `<div class="afrij" data-id="${t.id}" data-type="taak" role="button" tabindex="0" title="Openen: omschrijving, gesprek en logboek; daar kun je hem ook heropenen"><span class="afdatum">${esc(fmtTijd(t.klaarOp))}</span><span class="aftitel">${esc(t.titel)}</span>${isAi(t) ? `<span class="afai" title="AI-taak: gesprek en logboek staan in de taak">${aiLogo(agentNaam(aiAgent(t)), 12)}${(t.ai?.chat || []).length ? " 💬 " + t.ai.chat.length : ""}</span>` : ""}${t.werkelijk ? `<span class="hint">${fmtDuur(+t.werkelijk)}</span>` : ""}</div>`;
  const groep = ({ g, taken, klaar }) => `<div class="groep"><div class="groepkop"${g.p ? ` data-id="${g.p.id}" data-type="project" role="button" tabindex="0" title="Project openen"` : ""}><span class="picoon" style="color:${g.p ? ovKleur(g.p.overzicht) : "var(--meta)"}">${g.p ? "◆" : "○"}</span><h2>${esc(g.naam)}</h2>${klaar ? `<span class="tag">🏁 project afgerond</span>` : ""}${taken.length ? `<span class="tel">${taken.length}</span>` : ""}</div>
      ${taken.length ? `<div class="lijst">${taken.map(rij).join("")}</div>` : ""}</div>`;
  const inhoud = dagen.map(dg => `<section class="afdag" data-afdag="${dg.key}"><h2 class="afdagkop">${esc(dg.kop)}${dg.aantal ? ` <span class="tel">${dg.aantal}</span>` : ""}</h2>${dg.groepen.map(groep).join("")}</section>`).join("");
  return `${takenTabs("afgerond")}<div class="titelbalk"><h1>🏁 Afgerond</h1><span class="sub">${esc(naam)}</span></div>
  <div class="afbalk"><div class="tabs" data-actie="afgerondSoort">${Object.entries(PERIODES).map(([k, t]) => `<button type="button" data-w="${k}" aria-pressed="${f.soort === k}">${t}</button>`).join("")}</div>
    <div class="weeknav"><button type="button" class="knop klein" data-actie="afgerondStap" data-w="-1" aria-label="Vorige periode">‹</button>
      <button type="button" class="knop klein" data-actie="afgerondStap" data-w="0"${f.stap === 0 ? " disabled" : ""}>Nu</button>
      <button type="button" class="knop klein" data-actie="afgerondStap" data-w="1" aria-label="Volgende periode"${f.stap >= 0 ? " disabled" : ""}>›</button>
      <button type="button" class="knop klein" data-actie="afgerondKopie" title="Als tekst kopiëren, bijv. voor een verslag">📋 Kopiëren</button></div></div>
  <div class="statrij"><div class="stat"><b>${n}</b><span>taken afgerond</span></div><div class="stat"><b>${projKlaar.length}</b><span>projecten afgerond</span></div><div class="stat"><b>${minuten ? fmtDuur(minuten) : "–"}</b><span>gewerkte tijd (geregistreerd)</span></div></div>
  ${groepen.length ? `<div class="afchips" aria-label="Projecten tonen of verbergen">${groepen.map(chip).join("")}</div>` : ""}
  ${inhoud || `<div class="leeg">${groepen.length ? "Alles in deze periode staat uit; zet hierboven een project aan." : "In deze periode heb je niets afgerond."}</div>`}`;
}
function afgerondTekst() {
  const { naam, dagen } = afgerondOpbouw();
  const dag = (dg) => `${dg.kop}\n${dg.groepen.map(({ g, taken, klaar }) => `  ${g.naam}${klaar ? " (project afgerond)" : ""}${taken.map(t => `\n  - ${t.titel} (${fmtTijd(t.klaarOp)})`).join("")}`).join("\n")}`;
  return `Afgerond — ${naam}\n\n${dagen.map(dag).join("\n\n")}`;
}
// ===== Taken =====
function taken() {
  return takenTabs("taken") + takenInhoud();
}
function takenInhoud() {
  const f = voorkeur.lees("takenFilter", { status: "open", groep: "project", zoek: "" });
  let lijst = d().taken.filter(zichtbaar).filter(t => doorWie(t))
    .filter(t => f.status === "alles" || (f.status === "open" ? t.status !== "klaar" : t.status === "klaar"))
    .filter(t => !f.zoek || (t.titel + " " + t.notitie).toLowerCase().includes(f.zoek.toLowerCase()))
    .sort((a, b) => vanGekoppeld(a) - vanGekoppeld(b) || (f.status === "klaar" ? String(b.klaarOp || "").localeCompare(String(a.klaarOp || "")) : prioriteit(b) - prioriteit(a) || alfa(a, b)));   // eerst je eigen account, dan gekoppelde; afgerond: nieuwste eerst
  let inhoud = "";
  if (f.groep === "project") {
    // v168: binnen een project eerst de taken uit lijsten van je actieve inlog, dan die van je gekoppelde account (elk alfabetisch);
    // afgerond: blijft nieuwste eerst, wel eerst je eigen lijsten
    lijst.sort((a, b) => lijstGekoppeld(a) - lijstGekoppeld(b) || (f.status !== "klaar" ? alfa(a, b) : 0));
    const losse = lijst.filter(t => !t.project);
    // ook open (deel)projecten zonder taken, zodat je er met ＋ Taak meteen de eerste in zet (niet bij zoeken of alleen afgerond)
    const leegOok = !f.zoek && f.status !== "klaar";
    const proj = d().projecten.filter(p => lijst.some(t => t.project === p.id) || (leegOok && p.status !== "klaar" && zichtbaar(p))).sort(projectVolgorde);   // eigen account eerst, dan alfabetisch; deelprojecten onder hun project
    const groep = (p) => `<div class="groep${ouderVan(p) ? " deelgroep" : ""}"><div class="groepkop" data-id="${p.id}" data-type="project"><span class="picoon" style="color:${ovKleur(p.overzicht)}">${pIcoon(p)}</span><h2 data-proj="${esc(p.id)}"${ouderVan(p) ? ` data-subvan="${esc(hoofdVan(p).id)}"` : ""}>${ouderVan(p) ? `<small class="hint">${esc(ouderVan(p).titel)} › </small>` : ""}${esc(p.titel)}${isLang(p) ? ` <small class="hint">♾️</small>` : ""}</h2><span class="tel">${lijst.filter(t => t.project === p.id).length}</span>${p.status === "klaar" ? "" : `<button type="button" class="knop klein gtoevoeg" data-taakin="${p.id}" title="Nieuwe taak in „${esc(p.titel)}”">＋ Taak</button>${isLang(p) ? `<button type="button" class="knop klein gtoevoeg" data-deelin="${p.id}" title="Nieuw deelproject (tussendoel) in „${esc(p.titel)}”">＋ Deelproject</button>` : ""}`}</div>
      <div class="lijst" data-eigenlijst>${lijst.filter(t => t.project === p.id).map(t => itemRij(t, { toonProject: false })).join("") || (deelprojecten(p.id).length ? "" : `<div class="hint">Nog geen ${f.status === "open" ? "open " : ""}taken</div>`)}</div></div>`;
    // v244: deelprojecten staan in de rechter kolom onder hun hoofdproject (alleen bij het kopje waar je bent)
    const hoofdVan = (p) => { let h = p; for (let i = 0; ouderVan(h) && i < 10; i++) h = ouderVan(h); return h; };
    const losGroep = (l) => l.length ? `<div class="groep"><div class="groepkop"><span>○</span><h2>Losse taken</h2><span class="tel">${l.length}</span></div><div class="lijst">${l.map(t => itemRij(t)).join("")}</div></div>` : "";
    const deel = (g) => proj.filter(p => vanGekoppeld(p) === g).map(groep).join("") + losGroep(losse.filter(t => vanGekoppeld(t) === g));
    inhoud = deel(0) + gekoppeldKop([...proj, ...losse].filter(x => vanGekoppeld(x)), deel(1)) + deel(1);
  } else if (f.groep === "kwadrant") {
    if (f.status !== "klaar") lijst.sort((a, b) => vanGekoppeld(a) - vanGekoppeld(b) || alfa(a, b));   // binnen een kwadrant alfabetisch
    inhoud = Object.keys(KWADRANTEN).map(q => { const l = lijst.filter(t => kwadrant(t) === q); return l.length ? `<div class="groep"><div class="groepkop"><h2 style="color:${qKleur(q)}">${KWADRANTEN[q].naam}</h2><span class="tel">${KWADRANTEN[q].sub} · ${l.length}</span></div><div class="lijst">${l.map(t => itemRij(t)).join("")}</div></div>` : ""; }).join("");
  } else if (f.groep === "planning") {
    const st = new Map(lijst.map(t => [t.id, t.status === "klaar" ? "klaar" : planStatus(t).soort]));
    const van = (t) => planStatus(t).van || "";
    const groepen = [["niet", "○ Nog niet ingepland", "Klik op „Nog niet ingepland” voor voorstellen, of laat ⚡ Automatisch inplannen alles verdelen."],
                     ["deels", "◐ Deels ingepland", "Een deel staat in je agenda; de rest nog niet."],
                     ["ja", "📅 Ingepland", "Op volgorde van wanneer."], ["klaar", "✓ Afgerond", ""]];
    inhoud = groepen.map(([k, kop, uitleg]) => { const l = lijst.filter(t => st.get(t.id) === k); if (k === "ja") l.sort((a, b) => vanGekoppeld(a) - vanGekoppeld(b) || van(a).localeCompare(van(b)) || alfa(a, b));
      else if (k !== "klaar") l.sort((a, b) => vanGekoppeld(a) - vanGekoppeld(b) || alfa(a, b));
      return l.length ? `<div class="groep plgroep-${k}"><div class="groepkop"><h2>${kop}</h2><span class="tel">${l.length}</span></div>${uitleg ? `<p class="hint" style="margin:-4px 0 8px">${uitleg}</p>` : ""}<div class="lijst">${l.map(t => itemRij(t)).join("")}</div></div>` : ""; }).join("");
  } else if (f.groep === "datum") {
    if (f.status !== "klaar") lijst.sort((a, b) => vanGekoppeld(a) - vanGekoppeld(b) || (doelDatum(a) || "9999").localeCompare(doelDatum(b) || "9999") || alfa(a, b));   // afgerond: blijft nieuwste eerst
    inhoud = `<div class="lijst">${lijst.map(t => itemRij(t)).join("")}</div>`;
  } else inhoud = `<div class="lijst">${lijst.map(t => itemRij(t)).join("")}</div>`;

  return `<div class="titelbalk"><h1>Taken</h1><span class="sub">${lijst.length} getoond · ${fmtDuur(lijst.filter(t => t.status !== "klaar").reduce((s, t) => s + (t.schatting || 0), 0)) || "0"} geschat werk</span>
    <div class="rechts"><button type="button" class="knop prim" data-actie="nieuwProject" title="Nieuw project in de lijst die je nu bekijkt">＋ Project</button></div></div>
  ${snelInvoer()}
  <div class="rij" style="margin-bottom:14px" data-actie="takenFilter">
    <input type="text" name="zoek" placeholder="Zoeken…" value="${esc(f.zoek)}">
    <select name="status">${[["open", "Openstaand"], ["klaar", "Afgerond"], ["alles", "Alles"]].map(([v, n]) => `<option value="${v}" ${f.status === v ? "selected" : ""}>${n}</option>`).join("")}</select>
    <select name="groep">${[["project", "Per project"], ["planning", "Ingepland of niet"], ["kwadrant", "Per kwadrant"], ["datum", "Op datum"], ["geen", "Op prioriteit"]].map(([v, n]) => `<option value="${v}" ${f.groep === v ? "selected" : ""}>${n}</option>`).join("")}</select>
    ${wieKeuze()}
  </div>
  ${inhoud || `<div class="leeg">Geen taken gevonden.</div>`}
  <p class="hint" style="margin-top:16px">Snelinvoer: <b>~1u30</b> duur · <b>!u</b> urgent · <b>!b</b> belangrijk · <b>!nb</b> niet belangrijk · <b>^vr</b> / <b>^15-11</b> / <b>^morgen</b> deadline · <b>#woord</b> project · <b>+werk</b> lijst · <b>@naam</b> wie (<b>@team</b> = hele groep)</p>`;
}

/** v237: een project dat je vanuit Taken maakt, moet daar meteen te zien zijn. Zonder taken staat het alleen in 'Per project' (zonder
 *  zoekwoord, niet bij Afgerond); staat de weergave anders, dan gaat hij daarheen terug. */
function toonProjectenInTaken() {
  const f = voorkeur.lees("takenFilter", { status: "open", groep: "project", zoek: "" });
  if (f.groep === "project" && !f.zoek && f.status !== "klaar") return;
  voorkeur.zet("takenFilter", { ...f, groep: "project", zoek: "", status: f.status === "klaar" ? "open" : f.status });
  render();
}

// ===== Agenda =====
const UUR_VAN = 6, UUR_TOT = 24, UUR_H = 44;
/**
 * Wat is in de agenda 'beschikbaar' (licht)? Werkweergave: de vaste tijden van je werklijst(en); privé-weergave: je vrije tijd
 * mínus die vaste tijden. Automatisch: met gekoppelde accounts telt het ingelogde account (heeft dat een lijst met vaste tijden,
 * dan werkweergave), anders werkweergave als alle getoonde lijsten vaste tijden hebben. Per account (en apparaat) om te zetten
 * met de knop in de legenda — die keuze gaat voor.
 */
const beschikbaarSleutel = () => "beschikbaar_" + (sessie.ik || "lokaal");
function beschikbaarWeergave(act) {
  const eigenAct = act.filter(id => inFocus(id) && overzicht(id) && !overzicht(id).slot);
  const vastL = (id) => effLijst(overzicht(id)).modus === "vast";
  const eigenVast = (sessie.familie || []).length > 1 ? d().overzichten.filter(o => inFocus(o.id) && !o.slot && vastL(o.id)).map(o => o.id) : [];
  const auto = eigenVast.length > 0 || (eigenAct.length > 0 && eigenAct.every(vastL));
  const keuze = voorkeur.lees(beschikbaarSleutel(), "");
  const werk = keuze ? keuze === "werk" : auto;
  return { werk, auto, keuze, lijsten: eigenVast.length ? eigenVast : eigenAct.filter(vastL) };
}
/** De urenkolom naast een dag (hele uren tussen vanU en totU; vanU/totU mogen een half uur zijn) */
function urenKolom(vanU = UUR_VAN, totU = UUR_TOT, uurH = UUR_H) {
  const uit = [];
  for (let h = Math.floor(vanU) + 1; h < Math.ceil(totU); h++) uit.push(`<div style="top:${(h - vanU) * uurH}px">${h}:00</div>`);
  return `<div class="uren" style="height:${(totU - vanU) * uurH}px">${uit.join("")}</div>`;
}
/**
 * Wat er op een dag in je agenda staat, gesplitst naar inlog (v175). Van je andere inlog: afspraken uit hun agenda (famAgenda),
 * afspraken uit een agenda die bij een lijst van je gekoppelde account hoort, hun planning, en ingeplande blokken uit hun lijsten.
 * Een afspraak die ook in je eigen agenda staat (zelfde begin en eind), telt als eigen.
 */
function dagItems(dag, act, { reisFam = false } = {}) {
  const eindDag = new Date(dag.getTime() + 864e5);
  const inDag = (b) => new Date(b.start) < eindDag && new Date(b.eind) > dag;
  const fam = famAgenda();
  const vanAnder = (ev) => !!(ev.vanFamilie || ev.vanUid) || (() => { const l = d().agendas?.[ev.bron]?.lijst; return !!(l && overzicht(l) && !inFocus(l)); })();
  const afspr = [...d().bezet.filter(ev => eventSoort(ev) === "bezet" && afspraakZichtbaar(ev)), ...fam.bezet.filter(ev => ev.soortF === "bezet")].filter(inDag).filter(ev => !ev.eigen);
  const eigenAfspr = afspr.filter(ev => !vanAnder(ev));
  const zelfde = new Set(eigenAfspr.map(ev => +new Date(ev.start) + "|" + +new Date(ev.eind)));
  const anderAfspr = afspr.filter(ev => vanAnder(ev) && !zelfde.has(+new Date(ev.start) + "|" + +new Date(ev.eind)));
  const plan = d().planning.filter(b => blokZichtbaar(b, act)).filter(inDag);
  return { fam, inDag, afspr, eigenAfspr, anderAfspr, plan, eigenPlan: plan.filter(b => !blokGekoppeld(b)), anderPlan: plan.filter(b => blokGekoppeld(b)),
           famPlan: fam.planning.filter(b => reisFam || b.soort !== "reis").filter(inDag) };
}
/** Een afspraak met de reistijd ervoor en erna: de reisbanden uit dagIndeling die er direct aan vastzitten (heen vanaf huis of
 *  je vorige plek, terug naar huis, of door naar je werk) (v176) */
function metReis(ev, I, opgenomen = null) {
  let a = new Date(ev.start), b = new Date(ev.eind), reis = false;
  const naam = ev.titel || "Afspraak", s = +a, e = +b;
  for (const r of I.reis) {
    const heen = r.richting !== "terug" && r.afspraak === naam && +r.b === s;
    // terug naar huis, of door naar de volgende plek (past het niet, dan begint die band al vóór het einde)
    const na = r.richting === "terug" ? r.afspraak === naam && +r.a === e : r.vanAfspraak === naam && +r.a <= e && +r.b >= e;
    if (!heen && !na) continue;
    if (r.a < a) a = r.a;
    if (r.b > b) b = r.b;
    opgenomen?.add(r); reis = true;
  }
  return [a, b, reis];
}
/**
 * Wat van je andere inlog is, als neutrale blokken (v175/v176): elke afspraak met de reistijd ervoor en erna, hun planning en
 * blokken uit hun lijsten; met je privé-inlog ook je werktijden met de reistijd erheen en terug ("Werk"). Samengevoegd waar
 * ze aansluiten of overlappen.
 */
function andereBlokken(I, X, werkModus) {
  const los = [], opgenomen = new Set(), neutraalVast = new Set();
  for (const ev of X.anderAfspr) { const [a, b, reis] = metReis(ev, I, opgenomen); los.push({ a, b, afspraak: true, reis }); }
  for (const b of [...X.anderPlan, ...X.famPlan]) los.push({ a: new Date(b.start), b: new Date(b.eind), reis: b.soort === "reis" });
  if (!werkModus) {
    for (const v of I.vast) { neutraalVast.add(v); los.push({ a: v.a, b: v.b, werk: true }); }
    for (const r of I.reis) if (r.lijst && !opgenomen.has(r) && I.vast.some(v => v.lijst === r.lijst)) { opgenomen.add(r); los.push({ a: r.a, b: r.b, reis: true, werk: true }); }
  }
  los.sort((p, q) => p.a - q.a);
  const samen = [];
  for (const n of los) { const s = samen.at(-1);
    if (s && n.a <= s.b) { if (n.b > s.b) s.b = n.b; s.afspraak ||= n.afspraak; s.reis ||= n.reis; s.werk ||= n.werk; } else samen.push({ ...n }); }
  return { samen, opgenomen, neutraalVast, geheim: new Set(X.anderAfspr.map(ev => ev.titel || "Afspraak")) };
}
/** Overlappende blokken allemaal zichtbaar (v176): wat begint terwijl er nog iets loopt, komt rechts daarvan (en erboven) te staan */
function banen(items) {
  const uit = new Map(); let actief = [];
  for (const x of [...items].sort((p, q) => p.a - q.a || (q.b - q.a) - (p.b - p.a))) {
    actief = actief.filter(y => y.b > +x.a);
    const i = actief.length ? Math.max(...actief.map(y => y.i)) + 1 : 0;
    actief.push({ b: +x.b, i }); uit.set(x.k, i);
  }
  return uit;
}

// ---------- v176: werk en privé botsen (een eigen afspraak overlapt met een afspraak van je andere inlog, met reistijd) ----------
/** Je keuze per afspraakpaar: { sleutel: { k: "kennis" | "probleem", t } }, in je instellingen (gaat mee naar je andere apparaten);
 *  die van je andere inlog telt ook, de nieuwste keuze wint. De sleutel is aan beide kanten gelijk en bevat geen titels. */
function botsKeuzes() {
  const uit = { ...familieBotsKeuzes() };
  for (const [s, v] of Object.entries(d().instellingen?.botsKeuzes || {})) if (!uit[s] || String(v.t) >= String(uit[s].t)) uit[s] = v;
  return uit;
}
const botsSleutel = (x, y) => [vingerafdruk(x.id + "|" + x.start), vingerafdruk(y.id + "|" + y.start)].sort().join("-");
function dagBotsingen(dag, act) {
  const X = dagItems(dag, act);
  if (!X.anderAfspr.length || !X.eigenAfspr.length) return [];
  const I = dagIndeling(dag), k = botsKeuzes(), uit = [];
  const ander = X.anderAfspr.map(ev => { const [a, b] = metReis(ev, I); return { ev, a, b }; });
  for (const ev of X.eigenAfspr) {
    const [a, b] = metReis(ev, I);
    for (const y of ander) if (y.a < b && y.b > a) { const s = botsSleutel(ev, y.ev); uit.push({ eigen: ev, a, b, ander: y, sleutel: s, keuze: k[s]?.k || "" }); }
  }
  return uit;
}
/** Eén botsing als regel met de keuze Kennisgeving / Probleem; van de andere inlog alleen soort en tijd */
function botsRegel(c, andereNaam) {
  const tijd = (a, b) => `${fmtTijd(a)}–${fmtTijd(b)}`;
  return `<div class="linkrij botsrij${c.keuze === "probleem" ? " probleem" : ""}"><span>${c.keuze === "probleem" ? "⚠️" : "⚖️"}</span>
    <span><b>${esc(dagKort(c.a))} ${tijd(c.a, c.b)}</b> ${esc(c.eigen.titel || "Afspraak")}${+c.a !== +new Date(c.eigen.start) || +c.b !== +new Date(c.eigen.eind) ? " (met reistijd)" : ""}
      <br><small class="hint">botst met een ${andereNaam} ${tijd(c.ander.a, c.ander.b)}${+c.ander.a !== +new Date(c.ander.ev.start) || +c.ander.b !== +new Date(c.ander.ev.eind) ? " (met reistijd)" : ""}${c.keuze === "probleem" ? " — <b>gemarkeerd als probleem</b>" : ""}</small></span>
    <span class="botsknop"><button type="button" class="knop klein" data-botskeuze="${c.sleutel}|kennis" aria-pressed="${c.keuze === "kennis"}" title="Weet ik, mag zo blijven: geen melding meer">Kennisgeving (negeren)</button>
    <button type="button" class="knop klein" data-botskeuze="${c.sleutel}|probleem" aria-pressed="${c.keuze === "probleem"}" title="Dit moet ik oplossen: blijft hier staan">Probleem</button></span></div>`;
}
const andereNaamVan = (W) => W.werk ? "privéafspraak" : "werkafspraak";
/** Op Vandaag: botsingen van vandaag en de komende 6 dagen die nog geen kennisgeving zijn */
function botsingenVandaag() {
  if ((sessie.familie || []).length < 2) return "";
  const act = actieveOverzichten(), W = beschikbaarWeergave(act), nu = new Date(), uit = [];
  for (let i = 0; i < 7; i++) uit.push(...dagBotsingen(new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i), act).filter(c => c.keuze !== "kennis" && c.b > nu));
  if (!uit.length) return "";
  return `<div class="paneel botsingen botsapp"><b>⚖️ Werk en privé botsen (${uit.length})</b>
    <p class="hint" style="margin:4px 0 8px">Een afspraak van je ${W.werk ? "privé" : "werk"}-inlog valt (met reistijd) over een afspraak van jou. Is het alleen ter kennisgeving, dan verdwijnt de melding; een probleem blijft staan.</p>
    <div class="lijst">${uit.slice(0, 8).map(c => botsRegel(c, andereNaamVan(W))).join("")}${uit.length > 8 ? `<div class="hint">+ ${uit.length - 8} meer</div>` : ""}</div></div>`;
}
/** Bij een afspraak (afspraakvenster): botst hij met een afspraak van je andere inlog? */
function botsingBijAfspraak(ev) {
  if ((sessie.familie || []).length < 2) return "";
  const a = new Date(ev.start), act = actieveOverzichten(), W = beschikbaarWeergave(act);
  const c = dagBotsingen(new Date(a.getFullYear(), a.getMonth(), a.getDate()), act).filter(c => c.eigen.id === ev.id || c.ander.ev.id === ev.id);
  return c.length ? `<div class="paneel botsingen">${c.map(x => botsRegel(x, andereNaamVan(W))).join("")}</div>` : "";
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-botskeuze]"); if (!b) return;
  const [s, k] = b.dataset.botskeuze.split("|");
  if (!/^[a-z0-9-]{1,40}$/.test(s) || !["kennis", "probleem"].includes(k)) return;
  const oud = Object.entries(d().instellingen?.botsKeuzes || {}).filter(([x]) => x !== s).slice(-299);
  d().instellingen = { ...(d().instellingen || {}), botsKeuzes: Object.fromEntries([...oud, [s, { k, t: new Date().toISOString() }]]) };
  for (const x of document.querySelectorAll(`[data-botskeuze^="${s}|"]`)) x.setAttribute("aria-pressed", String(x.dataset.botskeuze === s + "|" + k));
  bewaar();
  toast(k === "kennis" ? "Ter kennisgeving: je krijgt hier geen melding meer van" : "Gemarkeerd als probleem: hij blijft op Vandaag staan tot je hem oplost");
});

/**
 * Eén dag als kolom met tijdlijn: de agenda-week en (v175) 'Vandaag in je agenda'. vanU/totU: welk stuk van de dag (in uren,
 * ook een half uur), uurH: pixels per uur. Met focus = { ander: "Werk" | "Privé" } (alleen Vandaag): wat bij je andere inlog
 * hoort, wordt één neutraal blok ("Werkafspraak", of "Werk" voor je werktijden) inclusief de reistijd ervoor en erna, zonder
 * titel, plaats of klik; alleen wat in het venster valt; wat nu loopt krijgt een gele rand (class "nu"). Overlappende blokken
 * schuiven naar rechts (v176, ook in de week).
 */
function dagKolom(dag, { W, act, vanU = UUR_VAN, totU = UUR_TOT, uurH = UUR_H, focus = null } = {}) {
  const nu = new Date();
  const ds = dagStr(dag), hoogte = (totU - vanU) * uurH;
  const I = dagIndeling(dag);
  const y = (t) => ((new Date(t) - dag) / 36e5 - vanU) * uurH;
  const dagVan = new Date(dag.getTime() + vanU * 36e5), dagTot = new Date(dag.getTime() + totU * 36e5);
  // in het venster? (de week laat alles zien zoals altijd; Vandaag alleen wat in het venster valt)
  const zien = (a, b) => !focus || (new Date(a) < dagTot && new Date(b) > dagVan);
  const nuK = (a, b) => focus && new Date(a) <= nu && nu < new Date(b) ? " nu" : "";
  const nuD = (a, b) => focus ? ` data-nua="${+new Date(a)}" data-nub="${+new Date(b)}"` : "";
  const band = (a, b, cls, stijl, titel, inhoud = "", extra = "") => {
    if (!zien(a, b)) return "";
    const t = Math.max(0, y(a)), h = Math.min(hoogte, y(b)) - t;
    return h > 0 ? `<div class="${cls}" style="top:${t}px;height:${h}px;${stijl}" title="${esc(titel)}" ${extra}>${inhoud}</div>` : "";
  };
  const X = dagItems(dag, act, { reisFam: !!focus });
  // Zoals de werktijden in Outlook: wat beschikbaar is blijft licht, de rest wordt donkerder. Kijk je met je werk-account
  // (alleen lijsten met vaste tijden), dan zijn de werktijden de beschikbare tijd; anders je vrije tijd mínus de vaste
  // tijden van (andere) lijsten, zoals je werk. Reistijd blijft gewoon zichtbaar.
  const werkModus = W.werk, werkLijsten = W.lijsten.length ? W.lijsten : [...new Set(I.vast.map(v => v.lijst))];
  const vastVak = I.vast.map(v => [v.a, v.b]);
  const beschikbaarVak = werkModus ? I.vast.filter(v => werkLijsten.includes(v.lijst)).map(v => [v.a, v.b]) : aftrekken(I.beschikbaar, vastVak);
  const beschikb = I.weg ? "" : aftrekken([[dagVan, dagTot]], beschikbaarVak).map(([a, b]) => band(a, b, "nietbeschikb", "", werkModus ? "Buiten je werktijden" : "Niet beschikbaar (vaste tijden van een lijst, of buiten je vrije tijd)")).join("");

  // ---- Vandaag (focus): wat van je andere inlog is, als neutrale blokken met de reistijd erbij ----
  const A = focus ? andereBlokken(I, X, werkModus) : { samen: [], opgenomen: new Set(), neutraalVast: new Set(), geheim: new Set() };
  const afsprLijst = (focus ? X.eigenAfspr : X.afspr).filter(ev => zien(ev.start, ev.eind));
  const famLijst = focus ? [] : X.famPlan;
  const blokLijst = (focus ? X.eigenPlan : X.plan).filter(b => zien(b.start, b.eind));
  const neutraalLijst = A.samen.filter(n => zien(n.a, n.b));
  // banen: overlappende blokken naast elkaar
  const B = banen([...afsprLijst.map(ev => ({ k: "e" + ev.id + (ev.vanUid || ""), a: new Date(ev.start), b: new Date(ev.eind) })),
    ...famLijst.map((b, i) => ({ k: "f" + i, a: new Date(b.start), b: new Date(b.eind) })),
    ...blokLijst.map(b => ({ k: "p" + b.id, a: new Date(b.start), b: new Date(b.eind) })),
    ...neutraalLijst.map((n, i) => ({ k: "n" + i, a: n.a, b: n.b }))]);
  const baan = (k) => { const i = B.get(k) || 0; return i ? `left:calc(${Math.min(i, 3) * 22}% + 3px);z-index:${4 + i};` : ""; };
  // botsingen (alleen Vandaag): eigen afspraken die nog niet ter kennisgeving zijn, krijgen ⚠️
  const botst = new Set(focus ? dagBotsingen(dag, act).filter(c => c.keuze !== "kennis").map(c => c.eigen.id) : []);

  const neutraalHtml = neutraalLijst.map((n, i) => {
    const lab = n.afspraak && !n.werk ? `${focus.ander}afspraak` : focus.ander, ic = focus.ander === "Werk" ? "💼" : "🏠";
    const t = Math.max(0, y(n.a)), h = Math.max(18, Math.min(hoogte, y(n.b)) - t);
    return `<div class="wblok neutraal${nuK(n.a, n.b)}"${nuD(n.a, n.b)} style="${baan("n" + i)}top:${t}px;height:${h - 2}px" title="${esc(lab)} ${fmtTijd(n.a)}–${fmtTijd(n.b)}${n.reis ? " (inclusief reistijd)" : ""} · van je andere inlog">
      <b>${ic} ${esc(lab)}</b><span class="btijd">${fmtTijd(n.a)}–${fmtTijd(n.b)}${n.reis ? " · incl. reistijd" : ""}</span></div>`;
  }).join("");

  const vast = I.vast.filter(v => !A.neutraalVast.has(v)).map(v => {
    const o = overzicht(v.lijst), l = locatie(v.locatie), eigen = werkModus && werkLijsten.includes(v.lijst);
    const titel = `${o.naam}${l ? " · " + l.naam : ""}${v.bron === "rooster" ? " (rooster uit agenda)" : ""}`;
    // het label bovenin het tijdvak; bij je eigen werktijden aantikbaar om die dag thuis ↔ op kantoor te wisselen
    const lab = eigen && v.bron !== "rooster" ? `<button type="button" class="vlabel vplek" data-thuis="${esc(v.lijst)}|${ds}" title="${esc(titel)} — klik: ${v.locatie === "thuis" ? "deze dag op kantoor" : "deze dag thuis werken"}">${esc(o.icoon)} ${l ? esc(l.icoon) : "📍"}</button>`
      : `<span class="vlabel" title="${esc(titel)}">${esc(o.icoon)}${l ? " " + esc(l.icoon) : ""}</span>`;
    return band(v.a, v.b, "vastvak", "", titel, lab);
  }).join("");
  const elders = I.elders.map(v => { const o = overzicht(v.lijst), l = locatie(v.locatie);
    return band(v.a, v.b, "eldersband", "", `${v.reden || "Cursus / elders"}${l ? " · " + l.naam : ""} (${o?.naam || ""}) — hier wordt niets ingepland`, `<span class="vlabel">🎓 ${esc(v.reden || "")}</span>`); }).join("")
    + (I.weg ? `<div class="wegband" title="Hele dag weg${esc(I.weg.reden ? " — " + I.weg.reden : "")}: hier wordt niets ingepland"><span>✈️ ${esc(I.weg.reden || "Weg")}</span></div>` : "");
  // reistijd van/naar een afspraak van je andere inlog (die niet in het neutrale blok zit): zonder naam of plaats
  const reisT = (r) => focus && (A.geheim.has(r.afspraak) || A.geheim.has(r.vanAfspraak)) ? `${VERVOER[vervoer()].icoon} Reistijd: ${Math.round(r.min || minutenTussen({ start: r.a, eind: r.b }))} min${r.marge ? ` + ${r.marge} min marge` : ""}` : reisTitel(r);
  const reis = [...I.reis.filter(r => !A.opgenomen.has(r)), ...I.terPlekke.map(x => ({ ...x, terPlekke: true }))].map(r =>
    band(r.a, r.b, (r.terPlekke ? "reisband terplekke" : `reisband${r.status && r.status !== "ok" ? " " + r.status : ""}${r.route ? " route" : ""}`) + (r.terPlekke ? "" : nuK(r.a, r.b)), "",
      r.terPlekke ? `Pauze ter plekke (${focus ? "" : r.naam || locatie(r.locatie)?.naam || ""})` : reisT(r),
      r.terPlekke ? "" : `<span>${r.status === "rood" ? "⛔" : r.status === "geel" ? "⚠️" : VERVOER[vervoer()].icoon}</span>${y(r.b) - y(r.a) >= 30 && r.min ? `<small>${Math.round(r.min)}′${r.marge ? `+${r.marge}` : ""}</small>` : ""}`,
      r.terPlekke ? "" : nuD(r.a, r.b))).join("");
  const famBlokken = famLijst.map((b, i) => {
    const t = Math.max(0, y(b.start)), h = Math.max(14, Math.min(hoogte, y(b.eind)) - t);
    return `<div class="wblok ander famblok" style="${baan("f" + i)}--ok:var(--zacht);top:${t}px;height:${h - 2}px" title="${esc(b.titel)} ${fmtTijd(b.start)}–${fmtTijd(b.eind)} · planning van ${esc(b.vanFamilie)}">
      <b>${esc(b.titel)}</b>${h > 30 ? `<span class="btijd">${fmtTijd(b.start)}–${fmtTijd(b.eind)}</span>` : ""}</div>`;
  }).join("");
  const afspraken = afsprLijst.map(ev => {
    const { k, kleur, ander } = afspraakStijl(ev), b = botst.has(ev.id);
    const t = Math.max(0, y(ev.start)), h = Math.max(16, Math.min(hoogte, y(ev.eind)) - t);
    return `<div class="wblok bezet${ander ? " ander" : ""}${b ? " botst" : ""}${nuK(ev.start, ev.eind)}"${nuD(ev.start, ev.eind)} data-ev="${esc(ev.id)}" data-evfam="${ev.vanFamilie || ev.vanUid ? 1 : ""}" style="${baan("e" + ev.id + (ev.vanUid || ""))}--ak:${esc(kleur)};top:${t}px;height:${h - 2}px" title="${esc(ev.titel)} ${fmtTijd(ev.start)}–${fmtTijd(ev.eind)}${k ? " · " + esc(k.naam) : ""}${ev.plaats ? " · " + esc(ev.plaats) : ""}${b ? " · ⚠️ botst met je andere inlog" : ""}">
      <b>${b ? "⚠️ " : ""}${isMedisch(ev) ? "🩺 " : ""}${esc(ev.titel)}</b>${h > 30 || focus ? `<span class="btijd">${fmtTijd(ev.start)}–${fmtTijd(ev.eind)}</span>` : ""}</div>`;
  }).join("");
  const spook = focus || !voorkeur.lees("toonVerborgen", false) ? "" : [...d().bezet.filter(afspraakZichtbaar), ...X.fam.bezet].filter(X.inDag).filter(ev => !ev.eigen).map(ev => [ev, verborgenReden(ev)]).filter(([, r]) => r).map(([ev, r]) => {
    const t = Math.max(0, y(ev.start)), h = Math.max(16, Math.min(hoogte, y(ev.eind)) - t);
    return `<div class="wblok bezet verborgen" data-ev="${esc(ev.id)}" data-evfam="${ev.vanFamilie ? 1 : ""}" style="top:${t}px;height:${h - 2}px" title="${esc(ev.titel)} — verborgen: ${esc(r)} (klik om weer zichtbaar te maken)">
      <b>🙈 ${esc(ev.titel)}</b>${h > 30 ? `<span class="btijd">${esc(r)}</span>` : ""}</div>`;
  }).join("");
  const herinn = d().bezet.filter(ev => !ev.eigen && X.inDag(ev) && afspraakZichtbaar(ev) && isHerinnering(ev)).filter(ev => zien(ev.start, ev.eind) && (!focus || !(() => { const l = d().agendas?.[ev.bron]?.lijst; return l && overzicht(l) && !inFocus(l); })())).map(ev => {
    const t = Math.max(0, y(ev.start));
    return `<div class="wblok herinnering" data-ev="${esc(ev.id)}" style="top:${t}px" title="🔔 ${esc(ev.titel)} ${fmtTijd(ev.start)} · herinnering (telt niet als bezet)">🔔 ${esc(ev.titel)}</div>`;
  }).join("");
  const blokken = blokLijst.map(b => {
    const t = Math.max(0, y(b.start)), h = Math.max(14, Math.min(hoogte, y(b.eind)) - t);
    const inAgenda = d().extern?.[b.id];
    // uit een lijst van je andere account: net als de rest van dat account licht en onopvallend (maar wel aan te klikken)
    const gel = blokGekoppeld(b);
    return `<div class="wblok ${b.soort === "reis" ? "reis" : b.soort === "uitloop" ? "uitloop" : ""} ${b.vast ? "vast" : ""}${b.voorlopig ? " voorlopig" : ""}${gel ? " ander famblok mijnfam" : ""}${nuK(b.start, b.eind)}"${nuD(b.start, b.eind)} data-blok="${b.id}" style="${baan("p" + b.id)}--ok:${gel ? "var(--zacht)" : ovKleur(b.overzicht)};top:${t}px;height:${h - 2}px" title="${esc(b.titel)} ${fmtTijd(b.start)}–${fmtTijd(b.eind)}${b.voorlopig ? " · voorlopig (weekplanning) — ⚡ boven de dag maakt hem definitief" : ""}${gel ? " · lijst van je andere account" : ""}${inAgenda ? " · staat in je agenda" : ""}">
      <b>${b.soort === "reis" ? "🚗 " : ""}${esc(b.titel)}</b>${h > 30 || focus ? `<span class="btijd">${fmtTijd(b.start)}–${fmtTijd(b.eind)}${inAgenda ? " ✓" : ""}</span>` : ""}</div>`;
  }).join("");
  // de nu-lijn loopt mee (nuBijwerken); buiten het getoonde stuk van de dag verborgen
  const isVandaag = ds === dagStr(nu);
  const nulijn = isVandaag ? `<div class="nulijn" data-tijd="${fmtTijd(nu)}"${nu >= dagVan && nu < dagTot ? "" : " hidden"} style="top:${y(nu)}px"></div>` : "";
  const rasterVan = ((1 - (vanU % 1)) % 1) * uurH;   // de uurlijnen op hele uren, ook als het venster op een half uur begint
  return `<div class="wdag ${isVandaag ? "vandaag" : ""}${focus ? " focus" : ""}" data-dag="${ds}" data-van="${vanU}" data-tot="${totU}" data-uurh="${uurH}" style="height:${hoogte}px;--uurH:${uurH}px;background-position:0 ${rasterVan}px" title="Klik op een lege plek voor een nieuwe afspraak">${beschikb}${vast}${elders}${reis}${spook}${herinn}${afspraken}${famBlokken}${neutraalHtml}${blokken}${nulijn}</div>`;
}
function agenda() {
  const nu = new Date();
  // altijd een hele week (ma–zo), ook op een telefoon
  const ma = (nu.getDay() + 6) % 7, start = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - ma + weekVerschuiving * 7);
  const n = 7;
  const dagen = Array.from({ length: n }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const act = actieveOverzichten();
  const W = beschikbaarWeergave(act);
  const kolommen = dagen.map(dag => dagKolom(dag, { W, act })).join("");

  const toekomst = d().planning.filter(b => new Date(b.eind) > nu && act.includes(b.overzicht));
  const metDoel = d().overzichten.some(o => o.doelAgenda) || d().planning.some(b => new Date(b.eind) > nu && doelAgendaVan(b)) || Object.keys(d().extern || {}).length > 0;
  const titel = `${dagen[0].getDate()} ${MAAND[dagen[0].getMonth()]} – ${dagen[n - 1].getDate()} ${MAAND[dagen[n - 1].getMonth()]}`;
  const gekoppeld = verbindingen().length > 0;
  return `<div class="titelbalk"><h1>Agenda</h1>
    <span class="chips"><button type="button" data-actie="week" data-w="-1">◀</button><button type="button" data-actie="week" data-w="0">Nu</button><button type="button" data-actie="week" data-w="1">▶</button></span>
    <span class="chips"><button type="button" data-beschikbaarwissel title="Wat is in de agenda beschikbaar (licht)? Tik om te wisselen; wordt per account onthouden${W.keuze ? "" : " — nu automatisch gekozen"}">${W.werk ? "🏢 Werktijden = beschikbaar" : "🏠 Vrije tijd = beschikbaar"} ⇄</button></span>
    <span class="sub">${titel}</span>
    <div class="rechts">
      <button class="knop prim" data-actie="planDag" data-w="${dagStr(nu)}" title="Vandaag vullen met je belangrijkste werk (andere dagen blijven zoals ze zijn). Een andere dag? Klik op ⚡ boven die dag.">⚡ <span><span class="breed">Vandaag i</span><span class="smal">I</span>nplannen</span></button>
      <button class="knop" data-actie="planWeek" data-w="${dagStr(dagen[0])}" title="De hele week (vanaf nu) voorlopig inplannen; per dag herzie je hem daarna met ⚡ (dan wordt die dag definitief)">🗓️ Week voorlopig</button>
      <button class="knop" data-actie="wisReserveringen" ${toekomst.some(b => new Date(b.start) >= nu) ? "" : "disabled"} title="Alle ingeplande blokken vanaf nu weghalen, ook uit Google/Outlook — daarna plan je dag voor dag opnieuw">🧹 Reserveringen wissen</button>
      <button class="knop" data-actie="agendaAfspraak" title="Een afspraak in je agenda zetten (ook in Google/Outlook)">＋ Afspraak</button>
      <button class="knop" data-actie="werkweek" data-w="${dagStr(dagen[0])}" title="Vakantie, cursus, geruilde dag of dagdeel vrij voor deze week">🗓️ Week aanpassen</button>
      ${(() => { const n = weggedrukt().length, regels = (d().afspraakRegels || []).some(r => r.soort === "werkdag") || familieRegels().regels.some(r => r.soort === "werkdag"), aan = voorkeur.lees("toonVerborgen", false);
        return `${n || regels || aan ? `<button class="knop" data-actie="toonVerborgen" aria-pressed="${aan}" title="Afspraken die niet meetellen (weggedrukt, of alleen op werkdagen) doorzichtig laten zien — klik er dan op om ze weer zichtbaar te maken">${aan ? "🙈 Verborgen verbergen" : "👁 Verborgen tonen"}</button>` : ""}
          ${n ? `<button class="knop" data-actie="verborgenLijst" title="Lijst van weggedrukte afspraken">🙈 ${n} weggedrukt</button>` : ""}`; })()}
      ${gekoppeld ? `<button class="knop" data-actie="ophalen" title="${d().agendaSync ? "Laatst opgehaald " + new Date(d().agendaSync).toLocaleString("nl-NL", { weekday: "short", hour: "2-digit", minute: "2-digit" }) : ""}">🔄 Agenda's ophalen</button>` : ""}
      ${gekoppeld && metDoel ? `<button class="knop" data-actie="naarAgenda" ${toekomst.length || Object.keys(d().extern || {}).length ? "" : "disabled"}>📤 In mijn agenda zetten</button>` : ""}
      ${gekoppeld ? "" : `<a class="knop" href="#instellingen" data-tab="koppelingen">🔗 Google/Outlook koppelen</a>`}
      <details class="meer"><summary class="knop">⋯</summary><div class="menu">
        <button class="knop" data-actie="plan" title="Alles over de komende ${d().instellingen.horizon} dagen in één keer inplannen (zoals vroeger)">⚡ Alles inplannen (${d().instellingen.horizon} dagen)</button>
        <button class="knop" data-actie="naarVoren" ${toekomst.length ? "" : "disabled"} title="Al het ingeplande werk in je vaste werktijden schuift (in dezelfde volgorde) naar de eerste lege werktijd, bijv. na een afgezegde afspraak">⏪ Werk naar voren halen</button>
        ${gekoppeld && reisNaarAgendaAan() ? `<button class="knop" data-actie="reisNuAgenda" title="De reistijden van de komende 2 weken als voorlopige afspraak in je agenda zetten">🚗 Reistijd in agenda zetten</button>` : ""}
        <button class="knop" data-actie="importIcs">📥 .ics importeren</button>
        <button class="knop" data-actie="exportIcs" ${toekomst.length ? "" : "disabled"}>📤 .ics downloaden</button>
      </div></details>
    </div></div>
  ${gekoppeld && reisNaarAgendaAan() && reisStand.fout ? `<div class="waarsch">🚗 <b>Reistijd naar je agenda lukte niet:</b> ${esc(reisStand.fout)} <button type="button" class="knop klein" data-actie="reisNuAgenda">Opnieuw proberen</button></div>` : ""}
  ${herplanBlok()}
  ${botsingBlok()}
  ${buitenBlok()}
  ${ingelogd() && cloud.familieFout?.size ? `<div class="waarsch"><b>De planning van ${esc([...cloud.familieFout.keys()].map(u => emailVan(u) || "een gelinkt account").join(", "))} is niet te zien.</b>
    ${esc([...cloud.familieFout.values()][0] || "")} Na het bijwerken: log opnieuw in of ververs de pagina.</div>` : ""}
  ${laatsteWaarschuwingen.length ? `<div class="waarsch"><b>Let op:</b><ul>${laatsteWaarschuwingen.map(w => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}
  <div class="week" style="--dagen:${n}" id="weekRaster">
    <div class="wkop"></div>${dagen.map(dag => { const I = dagIndeling(dag), lab = dagLabel(I);
      return `<div class="wkop ${dagStr(dag) === dagStr(nu) ? "vandaag" : ""}">${dagStr(dag) >= dagStr(nu) ? `<button type="button" class="dagplan" data-actie="planDag" data-w="${dagStr(dag)}" title="${DAG[dag.getDay()]} ${dag.getDate()} ${MAAND[dag.getMonth()]} inplannen: deze dag vullen met je belangrijkste werk">⚡</button>` : ""}${DAG[dag.getDay()]}<b>${dag.getDate()}</b>${lab ? `<button type="button" class="afwlabel" data-actie="werkweek" data-w="${dagStr(dag)}" title="${esc(lab.titel)}">${esc(lab.kort)}</button>` : ""}</div>`; }).join("")}
    ${urenKolom()}
    ${kolommen}
  </div>
  ${(() => { const rel = maakRelevant(dagen[0], new Date(dagen[n - 1].getTime() + 864e5));
    const open = [...d().taken, ...d().projecten.filter(zelfInTePlannen)]
      .filter(t => t.status !== "klaar" && act.includes(t.overzicht) && isMijn(t) && !doorGelinktIngepland(t))
      .map(t => [t, planStatus(t)]).filter(([t, st]) => st.soort !== "ja" && rel(t)).sort(([a], [b]) => prioriteit(b) - prioriteit(a));
    return open.length ? `<details class="nietgepland" open><summary><h3>○ Nog in te plannen ${n === 7 ? "deze week" : "deze dagen"} <span class="tel">${open.length}</span></h3></summary>
      <p class="hint">Doen-taken die nog niet zijn ingepland, taken die hier al deels gepland staan, en andere taken als er ${n === 7 ? "deze week" : "deze dagen"} een echt vrij gat voor is (minstens een uur, of lang genoeg voor de geschatte tijd). Klik op „Nog niet ingepland” voor voorstellen.</p>
      <div class="lijst">${open.slice(0, 30).map(([t]) => t.type === "taak" ? itemRij(t) : projectRijPlan(t)).join("")}${open.length > 30 ? `<div class="hint">+ ${open.length - 30} meer — zie Taken → „Ingepland of niet”</div>` : ""}</div></details>` : ""; })()}
  <div class="legenda"><button type="button" class="knop klein" data-beschikbaarwissel title="Wat telt in de agenda als beschikbaar (licht)? Wordt per account onthouden${W.keuze ? "" : " — nu automatisch gekozen"}">${W.werk ? "🏢 Beschikbaar = werktijden" : "🏠 Beschikbaar = vrije tijd"} ⇄</button><span><i class="lg nietbeschikb"></i> niet beschikbaar</span><span><i class="lg vastvak"></i> vaste tijden (🏢/🏠 aantikken: die dag thuis of op kantoor)</span><span><i class="lg reisband"></i> reistijd (+ marge)</span><span><i class="lg lgrood"></i> reis past niet</span><span><i class="lg lggeel"></i> krap: opschieten</span><span><i class="lg beschikb"></i> beschikbaar (vrije tijd)</span><span><i class="lg eldersband"></i> cursus / elders</span>
    <span><i class="lg bezet"></i> afspraak uit je agenda</span>${(sessie.familie || []).length > 1 ? `<span><i class="lg famblok"></i> licht: je andere inlogs ${sessie.familie.filter(u => u !== sessie.ik).map(u =>
      `<button type="button" class="faminlog" data-actie="famToggle" data-w="${esc(u)}" aria-pressed="${!famUit().includes(u)}" title="Agenda en planning van deze inlog tonen of verbergen (de werktijden blijven altijd zichtbaar)">${famUit().includes(u) ? "🙈" : "👁"} ${esc(emailVan(u) || "gelinkt account")}</button>`).join(" ")}</span>` : ""}<span>📌 vastgezet · ✓ staat in je agenda</span>
    ${d().bezet.some(b => !verbindingVanBron(b.bron)) ? `<span>${d().bezet.filter(b => !verbindingVanBron(b.bron)).length} afspraken uit .ics · <a href="#" data-actie="wisBezet">wissen</a></span>` : ""}</div>
  <div class="paneel" style="margin-top:16px;font-size:13px;color:var(--meta)">
    <b style="color:var(--tekst)">Zo werkt inplannen</b> — Taken gaan op volgorde van kwadrant en deadline/streefdatum.
    Lijsten met <b>vaste tijden</b> (zoals werk) krijgen alleen hun eigen tijdvakken; de reistijd naar die locatie gaat af van je vrije tijd.
    Lijsten in de <b>vrije tijd</b> vullen wat er overblijft binnen je beschikbaarheid. Staat zo'n lijst of taak op een locatie met reistijd, dan plant Tijdkompas reis heen en terug en zet taken op dezelfde plek achter elkaar.
    Blokken beginnen op een ${({ 15: "heel kwartier", 60: "heel uur" })[d().instellingen.raster] || "heel of half uur"} (eindigt een afspraak eerder, dan is de rest pauze${d().instellingen.buffer ? `, plus ${d().instellingen.buffer} min extra` : ""}), duren hooguit ${d().instellingen.blokMax} min, en een dag wordt voor maximaal ${d().instellingen.vulgraad}% gevuld. Afspraken op „vrij” tellen niet mee.
    ${d().instellingen.kalibratie && kalibratie().n >= 3 ? `Schattingen worden gecorrigeerd met je schatfactor (×${kalibratie().factor.toFixed(2)}).` : ""}
  </div>`;
}
const verbindingVanBron = (bron) => verbindingen().some(v => String(bron).startsWith(v.id + "|"));

// ===== Inzicht =====
// ===== ⚙️ Instellingen van één lijst of map, overal te openen =====
let instOpen = null;
function openInst(sleutel) { instOpen = sleutel; tekenInst(); if (instOpen && !dlg3.open) dlg3.showModal(); }
function tekenInst() {
  const isMap = instOpen.startsWith("m:"), x = isMap ? map(instOpen.slice(2)) : overzicht(instOpen);
  if (!x) { instOpen = null; if (dlg3.open) dlg3.close(); return; }
  const koersHier = d().koers.filter(a => a.doel?.soort === (isMap ? "map" : "lijst") && a.doel.id === x.id);
  const viaMap = d().koers.filter(a => a.doel?.soort === "map" && a.doel.id !== x.id && (isMap ? mappenOnder(a.doel.id).includes(x.id) : lijstenOnder(a.doel.id).includes(x.id)));
  const pad = mapPad(isMap ? x.ouder : x.map).map(m => m.icoon + " " + m.naam).join(" › ");
  const inhoud = isMap ? boom(x.id).filter(r => r.diepte === 0) : [];
  dlg3.innerHTML = `<div class="dkop"><span class="soort">⚙️ ${isMap ? "Map" : "Lijst"} instellen${pad ? ` <small class="hint">· in ${esc(pad)}</small>` : ""}</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      ${instRij({ soort: isMap ? "map" : "lijst", x, diepte: 0 })}
      ${isMap ? `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">In deze map</div>
        <div class="chips">${inhoud.map(r => `<button type="button" data-inst="${r.soort === "map" ? "m:" : ""}${r.x.id}">${esc(r.x.icoon)} ${esc(r.x.naam)} ⚙️</button>`).join("") || `<span class="hint">Nog leeg</span>`}</div></div>` : ""}
      <div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">🎯 Koersafspraken (jaarplan · POP/PAP)</div>
        <div class="lijst">${[...koersHier, ...viaMap].map(a => `<div class="linkrij"><span>🎯</span><span>${esc(a.titel)}</span><span class="hint">${periodeTekst(a)}${viaMap.includes(a) ? " · via map " + esc(doelTekst(a)) : ""}</span>
          <button type="button" class="knop klein" data-afspraak="${a.id}">Open</button></div>`).join("") || `<div class="hint">Nog geen afspraken voor deze ${isMap ? "map" : "lijst"}.</div>`}</div>
        <div style="margin-top:6px"><button type="button" class="knop klein" data-koershier>＋ Koersafspraak voor deze ${isMap ? "map" : "lijst"}</button> <a href="#koers" class="hint" data-naarkoers>alles in 🎯 Koers</a></div></div>
    </div>`;
}
dlg3.addEventListener("click", (e) => {
  if (e.target.closest("[data-koershier]")) { const isMap = instOpen.startsWith("m:"); openAfspraak(null, { soort: isMap ? "map" : "lijst", id: isMap ? instOpen.slice(2) : instOpen }); return; }
  if (e.target.closest("[data-naarkoers]")) { dlg3.close(); return; }
  if (e.target.closest("[data-sluit]")) return;
  hoofdKlik(e);
});
dlg3.addEventListener("change", hoofdWijzig);
dlg3.addEventListener("close", () => { instOpen = null; });

// ===== Koers: afspraken voor een periode (POP/PAP) =====
const KSTATUS = { loopt: ["⏳", "Loopt"], gehaald: ["✅", "Gehaald"], deels: ["◐", "Deels"], niet: ["✕", "Niet gehaald"] };
const fmtDag = (iso) => { if (!iso) return ""; const x = new Date(iso.length === 10 ? iso + "T12:00" : iso); return x.getDate() + " " + MAAND[x.getMonth()] + " " + x.getFullYear(); };
const periodeTekst = (a) => a.van || a.tot ? `${fmtDag(a.van) || "…"} – ${fmtDag(a.tot) || "…"}` : "geen periode";
function doelTekst(a) {
  if (a.doel?.soort === "map" && map(a.doel.id)) { const m = map(a.doel.id); return `${m.icoon} ${m.naam}`; }
  if (a.doel?.soort === "lijst" && overzicht(a.doel.id)) { const o = overzicht(a.doel.id); return `${o.icoon} ${o.naam}`; }
  return "Algemeen";
}
const doelKleur = (a) => esc((a.doel?.soort === "map" ? map(a.doel.id)?.kleur : overzicht(a.doel?.id)?.kleur) || "var(--accent)");
const binnenPeriode = (a, dag) => (!a.van || a.van <= dag) && (!a.tot || a.tot >= dag);
function koersTip(c, item) {
  if (c.koersId) return "";
  const s = koersSuggesties({ ...c, id: item?.id || "_nieuw", type: "taak" })[0];
  return s ? `💡 Lijkt te horen bij koersafspraak <b>„${esc(s.titel)}”</b> <button type="button" class="knop klein" data-koerstip="${s.id}">Koppel</button>${item ? ` <button type="button" class="x" data-koersnee="${s.id}" title="Nee, hoort er niet bij">✕</button>` : ""}` : "";
}
function koersBlok(c, item) {
  if (!d().koers.length) return "";
  const vd = vandaagStr(), kies = d().koers.filter(a => (binnenPeriode(a, vd) && (!a.gedeeld || binnenDoel(a, c.overzicht))) || a.id === c.koersId);
  return `<div><label class="veld">🎯 Hoort bij koersafspraak<select name="koers"><option value="">— geen —</option>${kies.map(a => `<option value="${a.id}" ${a.id === c.koersId ? "selected" : ""}>${a.gedeeld ? "👥" : "🔒"} ${esc(a.titel)}</option>`).join("")}</select></label>
    <div class="hint" id="koersTip" style="margin-top:4px">${koersTip(c, item)}</div></div>`;
}
const koersTaken = (a) => a.taken.map(taak).filter(Boolean);
// Gedeelde koers: de lijst of map waar de afspraak bij hoort, wie erin zitten, en voor wie de afspraak is
const koersHouder = (a) => a?.doel?.soort === "map" ? map(a.doel.id) : a?.doel?.soort === "lijst" ? overzicht(a.doel.id) : null;
const kanDelen = (a) => { const h = koersHouder(a); return ingelogd() && !!h && !h.opslag && !h.slot; };
// Wie kan deze afspraak zien? Altijd zichtbaar, zodat je nooit per ongeluk iets persoonlijks deelt.
function koersZichtTekst(a) {
  if (!a.gedeeld) return { cls: "prive", kort: "🔒 Privé", lang: "🔒 Privé — alleen jij ziet deze afspraak" };
  const h = koersHouder(a), wie = (h?.leden || []).filter(u => !isIk(u)).map(u => h.ledenInfo?.[u]?.naam || h.ledenInfo?.[u]?.email || "lid");
  const waar = h ? `${h.icoon} ${h.naam}` : "de lijst";
  return { cls: "gedeeld", kort: "👥 Gedeeld", lang: `👥 Gedeeld — zichtbaar voor iedereen in ${waar}${wie.length ? `: jij, ${wie.join(", ")}` : " (nu alleen jij en je gelinkte accounts)"}` };
}
function koersVoorMij(a) { return !a.gedeeld || a.groep || !(a.wie || []).length || a.wie.some(isIk); }
function koersWieTekst(a) {
  if (!a.gedeeld) return "";
  const h = koersHouder(a), namen = (a.wie || []).map(x => naamVanPersoon(x, h));
  return [a.groep || !namen.length ? "hele groep" : "", ...namen].filter(Boolean).join(" + ");
}
function koersDeelBlok(c) {
  if (!kanDelen(c)) return `<div class="hint">🔒 Alleen voor jou.${ingelogd() ? " Kies bij „Hoort bij” een lijst of map in de Tijdkompas-cloud om de afspraak met iedereen daarin te delen." : ""}</div>`;
  const h = koersHouder(c), soort = c.doel.soort === "map" ? "map" : "lijst", pers = personen(h), w = c.wie || [];
  const aan = (p) => p.ik ? w.some(isIk) : w.includes(p.id);
  return `<div class="segment" role="group" aria-label="Voor wie zichtbaar">
      <button type="button" data-kdeel="0" aria-pressed="${!c.gedeeld}">🔒 Alleen voor mij</button>
      <button type="button" data-kdeel="1" aria-pressed="${!!c.gedeeld}">👥 Voor iedereen in deze ${soort}</button></div>
    ${c.gedeeld ? `<div><div class="veld" style="font-size:13px;color:var(--meta);margin:6px 0">Voor wie is deze afspraak?</div>
      <div class="chips kwie">
        <button type="button" data-kwie="*" aria-pressed="${!!c.groep || !w.length}" title="De hele groep (iedereen in deze ${soort})">👥 Hele groep</button>
        ${pers.map(p => `<button type="button" data-kwie="${esc(p.ik ? mijnId() : p.id)}" aria-pressed="${aan(p)}">${p.ik ? "🙋 Ik" : esc(p.naam)}</button>`).join("")}</div>
      <div class="hint" style="margin-top:4px">De hele groep, één of meer personen, of de groep mét een paar trekkers.</div>
      <div class="kzicht gedeeld" style="margin-top:6px">${esc(koersZichtTekst({ ...c, gedeeld: true }).lang)} — zij kunnen titel, toelichting en terugblik lezen en bijwerken.</div></div>`
    : `<div class="kzicht prive" style="margin-top:6px">🔒 Privé — alleen jij ziet deze afspraak, ook al hoort hij bij een gedeelde ${soort}.</div>`}`;
}
function koersVoorstellen(a) {
  return d().taken.filter(t => !koersVan(t) && !a.nee.includes(t.id) && (!a.gedeeld || binnenDoel(a, t.overzicht)) && binnenPeriode(a, (t.klaarOp || t.gemaakt || new Date().toISOString()).slice(0, 10)) && koersScore(t, a) >= 1.5)
    .sort((x, y) => koersScore(y, a) - koersScore(x, a));
}
function koersZichtbaar(a) {
  if (!a.doel?.id) return true;
  return (a.doel.soort === "map" ? lijstenOnder(a.doel.id) : [a.doel.id]).some(i => actieveOverzichten().includes(i));
}
function koersPerioden() { return [...new Set(d().koers.map(a => (a.van || "") + "|" + (a.tot || "")))].sort().reverse(); }
function koersSelectie() {
  const per = voorkeur.lees("koersPeriode", "nu"), vd = vandaagStr();
  const alleenMij = voorkeur.lees("koersWie", "alle") === "mij";
  return d().koers.filter(a => koersZichtbaar(a) && (!alleenMij || koersVoorMij(a)) && (per === "alle" || (per === "nu" ? binnenPeriode(a, vd) : (a.van || "") + "|" + (a.tot || "") === per)));
}
function koers() {
  const per = voorkeur.lees("koersPeriode", "nu"), lijst = koersSelectie();
  const kaart = (a) => {
    const tk = koersTaken(a), klaar = tk.filter(t => t.status === "klaar"), min = tk.reduce((s, t) => s + (t.werkelijk || 0), 0);
    const voorstel = koersVoorstellen(a).slice(0, 6), [ic, st] = KSTATUS[a.status] || KSTATUS.loopt;
    const zicht = koersZichtTekst(a);
    return `<article class="pkaart kkaart k${zicht.cls}" style="--ok:${doelKleur(a)}">
      <div class="kzicht ${zicht.cls}">${esc(zicht.lang)}</div>
      <div class="imeta"><span class="tag">${esc(doelTekst(a))}</span><span>${periodeTekst(a)}</span><span class="tag kstatus ${esc(a.status)}">${ic} ${st}</span>
        ${a.gedeeld ? `<span class="tag" title="Voor wie deze afspraak is">🎯 voor: ${esc(koersWieTekst(a))}</span>` : ""}</div>
      <h2>${esc(a.titel)}</h2>
      ${a.toelichting ? `<p class="hint" style="margin:0">${esc(a.toelichting)}</p>` : ""}
      <div class="balk"><i style="width:${tk.length ? Math.round(klaar.length / tk.length * 100) : 0}%"></i></div>
      <div class="cijfers"><span>${klaar.length}/${tk.length} taken klaar</span><span title="Opgegeven gewerkte tijd">${fmtDuur(min) || "0"} besteed</span></div>
      <div class="lijst subtaken">${tk.sort((x, y) => (x.status === "klaar") - (y.status === "klaar") || (y.klaarOp || "").localeCompare(x.klaarOp || "")).map(t => `<div class="item ${t.status === "klaar" ? "klaar" : ""}" data-id="${t.id}" data-type="taak" style="--ok:${ovKleur(t.overzicht)}">
        <span>${t.status === "klaar" ? "✓" : "○"}</span><div class="ibody"><div class="ititel">${esc(t.titel)}</div><div class="imeta">${t.status === "klaar" && t.klaarOp ? `<span>${fmtDag(t.klaarOp)}</span>` : datumTags(t)}${t.werkelijk ? `<span>${fmtDuur(t.werkelijk)}</span>` : ""}</div></div>
        <button type="button" class="x" data-ontkoppel="${a.id}|${t.id}" title="Loskoppelen van deze afspraak">✕</button></div>`).join("") || `<div class="hint">Nog geen taken gekoppeld.</div>`}</div>
      ${voorstel.length ? `<div class="voorstel"><div class="hint">💡 Lijkt erbij te horen</div>${voorstel.map(t => `<div class="linkrij"><span>${t.status === "klaar" ? "✓" : "○"}</span><span>${esc(t.titel)}</span>
          <button type="button" class="knop klein" data-koppel="${a.id}|${t.id}">Koppel</button><button type="button" class="x" data-nee="${a.id}|${t.id}" title="Hoort er niet bij">✕</button></div>`).join("")}</div>` : ""}
      ${a.evaluatie ? `<div class="vergelijk"><b>Terugblik:</b> ${esc(a.evaluatie)}</div>` : ""}
      <div><button type="button" class="knop klein" data-afspraak="${a.id}">Bewerken</button></div>
    </article>`;
  };
  return `<div class="titelbalk"><h1>🎯 Koers</h1><span class="sub">Jaarplan · POP/PAP: wat je deze periode wilt bereiken, en wat eraan bijdroeg — voor het beoordelingsgesprek</span>
    <div class="rechts">${d().koers.some(a => a.gedeeld) ? `<select name="koersWie" aria-label="Welke afspraken"><option value="alle">Alle afspraken</option><option value="mij" ${voorkeur.lees("koersWie", "alle") === "mij" ? "selected" : ""}>Voor mij</option></select>` : ""}
    <select name="koersPeriode" aria-label="Periode"><option value="nu" ${per === "nu" ? "selected" : ""}>Lopend</option><option value="alle" ${per === "alle" ? "selected" : ""}>Alle perioden</option>
      ${koersPerioden().map(p => { const [van, tot] = p.split("|"); return `<option value="${esc(p)}" ${per === p ? "selected" : ""}>${periodeTekst({ van, tot })}</option>`; }).join("")}</select>
    <button class="knop" data-actie="koersRapport" ${lijst.length ? "" : "disabled"}>📄 Overzicht voor gesprek</button>
    <button class="knop prim" data-actie="nieuweAfspraak">＋ Afspraak</button></div></div>
  <div class="kaarten">${lijst.map(kaart).join("") || `<div class="leeg">Nog geen koersafspraken${per === "nu" ? " voor nu" : ""}. Leg aan het begin van een periode (bv. een jaar) vast wat je wilt bereiken — per lijst, per map of algemeen. Taken die erop lijken stelt Tijdkompas daarna vanzelf voor.</div>`}</div>`;
}
function openAfspraak(a, voorDoel) {
  const nieuw = !a, jaar = new Date().getFullYear();
  const c = structuredClone(a || { titel: "", toelichting: "", trefwoorden: "", van: jaar + "-01-01", tot: jaar + "-12-31", status: "loopt", evaluatie: "", taken: [], nee: [],
    doel: voorDoel || (() => { const ids = actieveOverzichten(); return ids.length === 1 ? { soort: "lijst", id: ids[0] } : { soort: "", id: "" }; })() });
  const doelOpties = `<option value="">Algemeen (alle lijsten)</option>` + boom().map(r => {
    const v = (r.soort === "map" ? "map:" : "lijst:") + r.x.id;
    return `<option value="${v}" ${c.doel?.soort + ":" + c.doel?.id === v ? "selected" : ""}>${" ".repeat(r.diepte)}${esc(r.x.icoon)} ${esc(r.x.naam)}${r.soort === "map" ? " (hele map)" : ""}</option>`; }).join("");
  dlg.innerHTML = `<form method="dialog" id="afspraakForm"><div class="dkop"><span class="soort">🎯 Koersafspraak <span class="kzicht ${c.gedeeld ? "gedeeld" : "prive"}" id="kzichtKop">${c.gedeeld ? "👥 Gedeeld" : "🔒 Privé"}</span></span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <input class="grootTitel" type="text" name="titel" maxlength="${GRENS.koersTitel}" value="${esc(c.titel)}" placeholder="Wat wil je bereiken? bv. Zelfstandig klantdemo's geven" required autofocus>
      <label class="veld">Toelichting — waaraan merk je dat het gelukt is?<textarea name="toelichting" placeholder="Concreet en meetbaar, zoals afgesproken">${esc(c.toelichting)}</textarea></label>
      <label class="veld">Trefwoorden <small class="hint">(helpen bij het voorstellen van taken)</small><input type="text" name="trefwoorden" value="${esc(c.trefwoorden)}" placeholder="bv. presentatie demo klant"></label>
      <div class="rij"><label class="veld">Van<input type="date" name="van" value="${c.van || ""}"></label><label class="veld">Tot<input type="date" name="tot" value="${c.tot || ""}"></label>
        <label class="veld">Hoort bij<select name="doel">${doelOpties}</select></label></div>
      <div id="koersDeel">${koersDeelBlok(c)}</div>
      <div class="segment" role="group" aria-label="Status">${Object.entries(KSTATUS).map(([k, [i, n]]) => `<button type="button" data-status="${k}" aria-pressed="${c.status === k}">${i} ${n}</button>`).join("")}</div>
      <label class="veld">Terugblik <small class="hint">(voor het gesprek)</small><textarea name="evaluatie" placeholder="Wat ging goed, wat leerde je, wat neem je mee?">${esc(c.evaluatie)}</textarea></label>
    </div>
    <div class="dvoet">${nieuw ? "" : `<button type="button" class="knop gevaar" data-actie="afspraakWeg">Verwijderen</button>`}<div class="rechts"><button class="knop prim" value="ok">${nieuw ? "Toevoegen" : "Opslaan"}</button></div></div></form>`;
  const tekenDeel = () => {
    const el = $("#koersDeel", dlg); if (el) el.innerHTML = koersDeelBlok(c);
    const kop = $("#kzichtKop", dlg); if (kop) { kop.className = "kzicht " + (c.gedeeld ? "gedeeld" : "prive"); kop.textContent = c.gedeeld ? "👥 Gedeeld" : "🔒 Privé"; }
  };
  dlg.onchange = (e) => {
    if (e.target.name !== "doel") return;
    const [soort, id] = (e.target.value || ":").split(":");
    c.doel = { soort: id ? soort : "", id: id || "" };
    if (!kanDelen(c)) c.gedeeld = false;
    c.wie = (c.wie || []).filter(x => isIk(x) || personen(koersHouder(c)).some(p => p.id === x));
    tekenDeel();
  };
  dlg.onclick = (e) => {
    const kd = e.target.closest("[data-kdeel]");
    if (kd) { c.gedeeld = kd.dataset.kdeel === "1"; if (c.gedeeld && !c.wie?.length && c.groep == null) c.groep = true; tekenDeel(); return; }
    const kw = e.target.closest("[data-kwie]");
    if (kw) {
      const x = kw.dataset.kwie;
      if (x === "*") c.groep = !(c.groep || !(c.wie || []).length);
      else { const w = new Set(c.wie || []); const mij = isIk(x); if (mij ? [...w].some(isIk) : w.has(x)) { for (const y of [...w]) if (mij ? isIk(y) : y === x) w.delete(y); } else w.add(x); c.wie = [...w]; }
      if (!c.groep && !(c.wie || []).length) c.groep = true;   // niemand gekozen = de hele groep
      tekenDeel(); return;
    }
    const st = e.target.closest("[data-status]");
    if (st) { c.status = st.dataset.status; $$("[data-status]", dlg).forEach(b => b.setAttribute("aria-pressed", b === st)); }
    if (e.target.closest("[data-actie=afspraakWeg]") && confirm(`Koersafspraak „${a.titel}” verwijderen? De taken blijven bestaan.`)) { d().koers = d().koers.filter(x => x !== a); bewaar(); dlg.close(); }
  };
  dlg.oninput = dlg.onkeydown = null;
  dlg.onsubmit = (e) => { const t = $("#afspraakForm [name=titel]"); if (t && e.submitter?.value === "ok" && !t.value.trim()) e.preventDefault(); };
  dlg.onclose = () => {
    dlg.onclose = dlg.onclick = null;
    if (dlg.returnValue !== "ok") return;
    const v = (n) => $(`[name=${n}]`, dlg).value, [soort, id] = (v("doel") || ":").split(":");
    const velden = { titel: v("titel").trim(), toelichting: v("toelichting").trim(), trefwoorden: v("trefwoorden").trim(), van: v("van"), tot: v("tot"),
                     doel: { soort: id ? soort : "", id: id || "" }, status: c.status, evaluatie: v("evaluatie").trim() };
    if (!velden.titel) return;
    // Voor iedereen in de lijst/map (alleen in de cloud), of persoonlijk
    velden.gedeeld = !!c.gedeeld && kanDelen(velden);
    if (velden.gedeeld && (nieuw || !a.gedeeld) && !confirm(`${koersZichtTekst({ ...velden, gedeeld: true }).lang}.\n\nDeze afspraak (met toelichting en terugblik) delen?`)) velden.gedeeld = false;
    if (velden.gedeeld) { velden.wie = c.wie || []; velden.groep = !!c.groep || !velden.wie.length; if (nieuw || !a.door) velden.door = sessie.ik; }
    else { velden.wie = []; velden.groep = false; }
    if (nieuw) { d().koers.push({ id: uid(), taken: [], nee: [], gemaakt: new Date().toISOString(), ...velden }); toast("Afspraak toegevoegd — passende taken worden voorgesteld"); }
    else Object.assign(a, velden);
    bewaar();
  };
  dlg.returnValue = "";
  dlg.showModal();
}
// Overzicht om mee te nemen naar het gesprek: afdrukken (of als PDF bewaren) of kopiëren
function koersRapport() {
  const lijst = koersSelectie(), per = voorkeur.lees("koersPeriode", "nu");
  const perT = per === "nu" ? "lopende periode" : per === "alle" ? "alle perioden" : periodeTekst({ van: per.split("|")[0], tot: per.split("|")[1] });
  const wieT = cloud.gebruiker?.naam || "";
  const deel = (a) => {
    const tk = koersTaken(a), klaar = tk.filter(t => t.status === "klaar").sort((x, y) => (x.klaarOp || "").localeCompare(y.klaarOp || "")), open = tk.filter(t => t.status !== "klaar");
    const min = klaar.reduce((s, t) => s + (t.werkelijk || 0), 0), [ic, st] = KSTATUS[a.status] || KSTATUS.loopt;
    return { a, klaar, open, min, ic, st };
  };
  const delen = lijst.map(deel);
  const html = `<div class="rapport"><h1>Koers — ${esc(perT)}</h1><p class="hint">${esc(wieT)}${wieT ? " · " : ""}gemaakt op ${fmtDag(new Date().toISOString())}</p>
    ${delen.map(({ a, klaar, open, min, ic, st }) => `<section><h2>${esc(a.titel)} <small>${a.gedeeld ? `(gedeeld, voor: ${esc(koersWieTekst(a))})` : "(persoonlijk)"}</small></h2>
      <p><b>${ic} ${st}</b> · ${esc(doelTekst(a))} · ${periodeTekst(a)}</p>
      ${a.toelichting ? `<p>${esc(a.toelichting)}</p>` : ""}
      <h3>Bijgedragen (${klaar.length} ${klaar.length === 1 ? "taak" : "taken"}${min ? ", " + fmtDuur(min) : ""})</h3>
      ${klaar.length ? `<ul>${klaar.map(t => `<li>${fmtDag(t.klaarOp)} — ${esc(t.titel)}${t.werkelijk ? ` (${fmtDuur(t.werkelijk)})` : ""}</li>`).join("")}</ul>` : "<p>—</p>"}
      ${open.length ? `<h3>Nog open</h3><ul>${open.map(t => `<li>${esc(t.titel)}${doelDatum(t) ? ` (doel ${fmtDag(doelDatum(t))})` : ""}</li>`).join("")}</ul>` : ""}
      ${a.evaluatie ? `<h3>Terugblik</h3><p>${esc(a.evaluatie)}</p>` : ""}</section>`).join("")}</div>`;
  const tekst = [`Koers — ${perT}${wieT ? " — " + wieT : ""}`, ""].concat(...delen.map(({ a, klaar, open, min, st }) => [
    `■ ${a.titel}  [${st} · ${doelTekst(a)} · ${periodeTekst(a)} · ${a.gedeeld ? "gedeeld, voor: " + koersWieTekst(a) : "persoonlijk"}]`, ...(a.toelichting ? [a.toelichting] : []),
    `Bijgedragen (${klaar.length}${min ? ", " + fmtDuur(min) : ""}):`, ...klaar.map(t => `  • ${fmtDag(t.klaarOp)} — ${t.titel}${t.werkelijk ? " (" + fmtDuur(t.werkelijk) + ")" : ""}`),
    ...(open.length ? ["Nog open:", ...open.map(t => "  • " + t.titel)] : []), ...(a.evaluatie ? ["Terugblik: " + a.evaluatie] : []), ""])).join("\n");
  dlg.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort">📄 Overzicht voor het gesprek</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">${html}</div>
    <div class="dvoet"><button type="button" class="knop" data-r="kopie">📋 Kopiëren als tekst</button><div class="rechts"><button type="button" class="knop prim" data-r="print">🖨 Afdrukken / PDF</button></div></div></form>`;
  dlg.onclick = async (e) => {
    const r = e.target.closest("[data-r]")?.dataset.r;
    if (r === "kopie") { try { await navigator.clipboard.writeText(tekst); toast("Gekopieerd — plak het in je mail of POP-formulier"); } catch { toast("Kopiëren lukte niet in deze browser"); } }
    if (r === "print") {
      const doel = $("#afdruk"); doel.innerHTML = html; dlg.close();
      document.body.classList.add("afdrukken"); setTimeout(() => { window.print(); document.body.classList.remove("afdrukken"); }, 50);
    }
  };
  dlg.onclose = dlg.onchange = dlg.oninput = null;
  dlg.showModal();
}

function inzicht() {
  const af = d().taken.filter(t => t.status === "klaar" && zichtbaar(t));
  const metBeide = af.filter(t => t.schatting && t.werkelijk);
  const perOv = d().overzichten.filter(o => actieveOverzichten().includes(o.id)).map(o => {
    const l = metBeide.filter(t => t.overzicht === o.id);
    return { o, s: l.reduce((a, t) => a + t.schatting, 0), w: l.reduce((a, t) => a + t.werkelijk, 0), n: l.length };
  });
  const max = Math.max(1, ...perOv.flatMap(x => [x.s, x.w]));
  const kal = kalibratie();
  const missers = [...metBeide].sort((a, b) => Math.abs(b.werkelijk - b.schatting) - Math.abs(a.werkelijk - a.schatting)).slice(0, 8);
  // Tijdsbesteding per kwadrant (afgerond + ingepland)
  const perQ = Object.keys(KWADRANTEN).map(q => ({ q, min: af.filter(t => kwadrant(t) === q).reduce((s, t) => s + (t.werkelijk || t.schatting || 0), 0) }));
  const totQ = Math.max(1, perQ.reduce((s, x) => s + x.min, 0));
  const plannenPct = Math.round(perQ.find(x => x.q === "plannen").min / totQ * 100);

  return `<div class="titelbalk"><h1>Inzicht</h1><span class="sub">Leer van je eigen schattingen</span></div>
  <div class="stats">
    <div class="stat"><b>${af.length}</b><span>taken afgerond</span></div>
    <div class="stat"><b>${kal.n >= 3 ? "×" + kal.factor.toFixed(2) : "–"}</b><span>schatfactor (werkelijk ÷ geschat)</span></div>
    <div class="stat"><b>${fmtDuur(metBeide.reduce((s, t) => s + t.werkelijk, 0)) || "0"}</b><span>gemeten tijd</span></div>
    <div class="stat"><b>${plannenPct}%</b><span>tijd in kwadrant „Plannen”</span></div>
  </div>
  <p class="hint">${kal.n < 3 ? "Rond minstens 3 taken af met een schatting én werkelijke tijd om je schatfactor te zien." :
    kal.factor > 1.1 ? `Je schat gemiddeld ${Math.round((kal.factor - 1) * 100)}% te laag. Tijdkompas rekent dat mee bij het inplannen.` :
    kal.factor < 0.9 ? `Je schat gemiddeld ${Math.round((1 - kal.factor) * 100)}% te ruim.` : "Je schattingen kloppen opvallend goed."}</p>
  <div class="raster2" style="margin-top:10px">
    <section class="paneel"><h3 style="margin-top:0">Geschat vs. werkelijk per overzicht</h3>
      ${perOv.map(x => `<div class="hbar" style="--ok:${esc(x.o.kleur)}"><span>${esc(x.o.icoon)} ${esc(x.o.naam)}</span>
        <span class="spoor"><i class="s" style="width:${x.s / max * 100}%"></i><i class="w" style="width:${x.w / max * 100}%"></i></span>
        <span class="duur">${x.n ? "×" + (x.w / x.s).toFixed(2) : "–"}</span></div>`).join("")}
      <div class="legenda"><span><i style="display:inline-block;width:12px;height:6px;background:var(--zacht);border-radius:3px"></i> geschat</span><span><i style="display:inline-block;width:12px;height:6px;background:var(--accent);border-radius:3px"></i> werkelijk (kleur overzicht)</span></div>
      <h3>Waar ging je tijd heen?</h3>
      ${perQ.map(x => `<div class="hbar" style="--ok:${qKleur(x.q)}"><span style="color:${qKleur(x.q)}">${KWADRANTEN[x.q].naam}</span>
        <span class="spoor"><i class="w" style="top:5px;width:${x.min / totQ * 100}%"></i></span><span class="duur">${Math.round(x.min / totQ * 100)}%</span></div>`).join("")}
    </section>
    <section class="paneel"><h3 style="margin-top:0">Grootste verschillen</h3>
      ${missers.length ? `<table class="tabel"><tr><th>Taak</th><th class="n">Geschat</th><th class="n">Werkelijk</th></tr>
        ${missers.map(t => `<tr data-id="${t.id}" data-type="taak" style="cursor:pointer"><td>${esc(t.titel)}</td><td class="n">${fmtDuur(t.schatting)}</td><td class="n" style="color:${t.werkelijk > t.schatting ? "var(--rood)" : "var(--groen)"}">${fmtDuur(t.werkelijk)}</td></tr>`).join("")}</table>`
        : `<div class="leeg">Nog geen afgeronde taken met tijden.</div>`}
    </section>
  </div>`;
}

// ===== Instellingen =====
const DAGVOLGORDE = [1, 2, 3, 4, 5, 6, 0];
const locOpties = (gekozen, leegTekst) => `<option value="">${esc(leegTekst)}</option>` +
  d().locaties.map(l => `<option value="${l.id}" ${l.id === gekozen ? "selected" : ""}>${esc(l.icoon)} ${esc(l.naam)}${l.reistijd ? ` (${l.reistijd} min reizen)` : ""}</option>`).join("");
// Keuze voor één blok: standaard (met wat dat nu is), een agenda, of geen
function blokAgendaOpties(gekozen, standaard, via = null) {
  const schrijfbaar = Object.entries(d().agendas).filter(([k, a]) => a.schrijf && verbindingVanBron(k));
  return `<option value="" ${!gekozen ? "selected" : ""}>Standaard${standaard ? " → " + esc(agendaNaam(standaard)) : via ? " → de agenda van " + esc(via.email || "je andere account") : " (nu: in geen agenda)"}</option>` +
    schrijfbaar.map(([k]) => `<option value="${esc(k)}" ${k === gekozen ? "selected" : ""}>${esc(agendaNaam(k))}</option>`).join("") +
    `<option value="geen" ${gekozen === "geen" ? "selected" : ""}>Niet in een agenda zetten</option>`;
}
function doelAgendaOpties(gekozen, { lijst = false } = {}) {
  const schrijfbaar = Object.entries(d().agendas).filter(([k, a]) => a.schrijf && verbindingVanBron(k));
  const eigen = eigenAgenda();
  return (lijst ? `<option value="" ${!gekozen ? "selected" : ""}>Standaard${eigen ? " (" + esc(agendaNaam(eigen)) + ")" : " (de agenda van het account waarmee je inlogt)"}</option>
    <option value="geen" ${gekozen === "geen" ? "selected" : ""}>Niet in een agenda zetten</option>` : `<option value="">Niet in een agenda zetten</option>`) + schrijfbaar.map(([k, a]) =>
    `<option value="${esc(k)}" ${k === gekozen ? "selected" : ""}>${a.accountSoort === "ms" ? "Outlook" : "Google"} · ${esc(a.account)} · ${esc(a.naam)}</option>`).join("") +
    (gekozen && gekozen !== "geen" && !schrijfbaar.some(([k]) => k === gekozen) ? `<option value="${esc(gekozen)}" selected>(account niet gekoppeld op dit apparaat)</option>` : "");
}

function instellingen() {
  const tab = voorkeur.lees("instTab", "lijsten");
  const tabs = [["lijsten", "📋 Mappen & lijsten"], ["locaties", "📍 Locaties & tijden"], ["koppelingen", "🔗 Agenda's & accounts"], ["overig", "⚙️ Overig"]];
  const inhoud = { lijsten: instLijsten, locaties: instLocaties, koppelingen: instKoppelingen, overig: instOverig }[tab] || instLijsten;
  return `<div class="titelbalk"><h1>Instellingen</h1></div>
  <div class="tabs" data-actie="instTab">${tabs.map(([k, n]) => `<button type="button" data-w="${k}" aria-pressed="${k === tab}">${n}</button>`).join("")}</div>
  ${inhoud()}`;
}

function mensenBlok(o) {
  return `<div class="leden"><span class="hint">Zonder Tijdkompas:</span>
    ${(o.mensen || []).map(n => `<span class="lid"><span class="avatar">${esc(n[0].toUpperCase())}</span>${esc(n)} <button type="button" class="x" data-actie="mensWeg" data-w="${esc(n)}" title="Weghalen">✕</button></span>`).join("")}
    <button type="button" class="knop klein" data-actie="mensBij" title="Collega die Tijdkompas niet gebruikt: je kunt taken aan hem/haar toewijzen en erop wachten">＋ persoon</button></div>`;
}
function ledenBlok(o, isMap = false) {
  if (o.opslag) return `<div class="hint">📁 Persoonlijke lijst in je ${esc(naamVan(o.opslag))}. Delen kan alleen met lijsten in de Tijdkompas-cloud.</div>` + mensenBlok(o);
  // jij (met al je inlogs) één keer, daarna de anderen
  const alle = Object.entries(o.ledenInfo || {}).filter(([u]) => (o.leden || []).includes(u));
  const zelf = alle.find(([u]) => u === sessie.ik) || alle.find(([u]) => isIk(u));
  const leden = [...(zelf ? [zelf] : []), ...alle.filter(([u]) => !isIk(u))];
  return `<div class="leden">
    ${andereLeden(o).length || (o.uitgenodigd || []).length ? leden.map(([u, l]) => `<span class="lid" title="${esc(l.email)}">${l.foto ? `<img class="avatar" src="${esc(veiligeFoto(l.foto))}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc((l.naam || "?")[0].toUpperCase())}</span>`}${esc(isIk(u) ? "jij" : l.naam)}${u === o.eigenaar || (isIk(u) && isIk(o.eigenaar)) ? " <small class='hint'>eigenaar</small>" : ""}${!isIk(u) && u !== o.eigenaar && isIk(o.eigenaar) ? ` <button type="button" class="x" data-actie="lidWeg" data-w="${esc(u)}" title="Eruit halen">✕</button>` : ""}</span>`).join("") : ""}
    ${(o.uitgenodigd || []).map(m => `<span class="lid uitgenodigd" title="Uitgenodigd, nog niet geaccepteerd"><span class="avatar">✉</span>${esc(m)}${vanAnder(o) ? "" : ` <button type="button" class="x" data-actie="uitnodigingWeg" data-w="${esc(m)}" title="Uitnodiging intrekken">✕</button>`}</span>`).join("")}
    ${vanAnder(o) ? `<span class="hint">Alleen ${esc(eigenaarNaam(o))} kan anderen uitnodigen.</span>` : `<button type="button" class="knop klein" data-actie="ovDelen">👥 ${isMap ? "Map delen…" : "Delen…"}</button>`}</div>` + (isMap ? "" : mensenBlok(o));
}
// Waar hoort deze deel-knop bij: een lijst of een map (met mapId)
function deelDoel(el) {
  const mr = el.closest("[data-map]");
  if (mr && !el.closest("[data-ov]")) return { x: map(mr.dataset.map), isMap: true };
  return { x: overzicht(el.closest("[data-ov]").dataset.ov), isMap: false };
}
// Een map delen = de map, alle mappen eronder en alle lijsten erin
const deelBereik = ({ x, isMap }) => isMap ? [x, ...mappenOnder(x.id).map(map), ...lijstenOnder(x.id).map(overzicht)] : [x];
// Keuzelijst van mappen ("" = hoofdmap), met inspringing; 'zonder' = mappen die niet mogen (de map zelf en alles eronder)
function mapKeuze(gekozen, zonder = new Set(), attr = "") {
  return `<select ${attr}><option value="">🏠 Hoofdmap</option>${boom().filter(r => r.soort === "map" && !zonder.has(r.x.id))
    .map(r => `<option value="${r.x.id}" ${r.x.id === gekozen ? "selected" : ""}>${"\u2003".repeat(r.diepte + 1)}${esc(r.x.icoon)} ${esc(r.x.naam)}</option>`).join("")}</select>`;
}
// Dichtstbijzijnde gedeelde map (deze of erboven): wie zitten daarin?
function deelVan(mapId) {
  for (const m of [...mapPad(mapId)].reverse()) if (andereLeden(m).length || (m.uitgenodigd || []).length) return m;
  return null;
}
function erfDelen(x, m) {
  x.leden = [...new Set([...(x.leden?.length ? x.leden : [sessie.ik]), ...(m.leden || [])])];
  x.ledenInfo = { ...(m.ledenInfo || {}), ...(x.ledenInfo || {}) };
  // hooguit GRENS.uitgenodigd openstaande uitnodigingen (Firebase-regels); de eigen uitnodigingen van de lijst gaan voor
  x.uitgenodigd = [...new Set([...(x.uitgenodigd || []), ...(m.uitgenodigd || [])])].slice(0, Math.max(GRENS.uitgenodigd, (x.uitgenodigd || []).length));
}
const VERDELING = {
  samen: ["🙌 Samen", "Alles wordt bij iedereen ingepland, behalve wat uitdrukkelijk van een ander is. Handig voor privé of in het begin."],
  verdelen: ["🧩 Verdelen", "Een taak wordt pas ingepland bij wie hij is toegewezen; „hele groep” blijft liggen tot iemand hem oppakt. Voor een team dat werk verdeelt."],
};

// Waar staat deze lijst? Tijdkompas-cloud (of alleen deze browser) of je eigen Drive/OneDrive
function opslagKeuze(o) {
  if (!ids().google && !ids().microsoft) return "";
  const gedeeld = andereLeden(o).length || (o.uitgenodigd || []).length;
  const basis = ingelogd() ? "☁️ Tijdkompas-cloud (deelbaar)" : "💻 Alleen deze browser";
  return `<label class="veld">Opslag<select data-veld="opslag" ${gedeeld ? "disabled title='Gedeelde lijsten staan altijd in de Tijdkompas-cloud'" : ""}>
    <option value="">${basis}</option>
    ${schijfVerbindingen().map(v => `<option value="${esc(v.id)}" ${o.opslag === v.id ? "selected" : ""}>📁 ${v.soort === "ms" ? "OneDrive" : "Google Drive"} · ${esc(v.email)}</option>`).join("")}
    ${o.opslag && !schijfVerbindingen().some(v => v.id === o.opslag) ? `<option value="${esc(o.opslag)}" selected>📁 ${esc(naamVan(o.opslag))} (niet gekoppeld)</option>` : ""}
    ${ids().google ? `<option value="+google">＋ Google Drive koppelen…</option>` : ""}
    ${ids().microsoft ? `<option value="+ms">＋ OneDrive koppelen…</option>` : ""}
  </select></label>`;
}

// Lijst of map van iemand anders (niet van jou of je gelinkte accounts): naam, kleur, icoon, verdeling en delen
// zijn van de eigenaar; jij kiest alleen je eigen manier van inplannen en waar hij bij jou staat.
const vanAnder = (x) => ingelogd() && !!x?.eigenaar && !isIk(x.eigenaar);
const eigenaarNaam = (x) => x?.ledenInfo?.[x.eigenaar]?.naam || x?.ledenInfo?.[x.eigenaar]?.email || "de eigenaar";
function koptekstAnder(x, kleurAttr = "") {
  return `<span style="text-align:center;font-size:20px">${esc(x.icoon)}</span><span class="kleurstip" style="background:${esc(x.kleur)}" ${kleurAttr}></span>
    <b>${esc(x.naam)}</b><span class="tag" title="Naam, kleur en delen regelt de eigenaar">👤 van ${esc(eigenaarNaam(x))}</span>`;
}
// Instellingen van één lijst of map (in Instellingen én in het ⚙️-venster)
function instRij(r) {
  const ik = sessie.ik;
    const inspring = `style="margin-left:${Math.min(r.diepte, 6) * 22}px"`;
    if (r.soort === "map") {
      const m = r.x, n = lijstenOnder(m.id).length, glm = ingelogd() ? gelinkteInfo(m) : null;
      if (glm) return `<div class="ovrij maprij gelinkt" data-map="${m.id}" ${inspring}>
    <span style="text-align:center;font-size:20px">${esc(m.icoon)}</span><span class="kleurstip" style="background:${esc(m.kleur)}"></span>
    <b>${esc(m.naam)}</b><span class="tag" title="Deze map hoort bij je gelinkte account">🔗 ${esc(glm.email)}</span>
    <div class="lijstopties">
      <span class="hint" style="align-self:center">📁 Map · ${n} ${n === 1 ? "lijst" : "lijsten"}</span>
      <label class="veld">In map (jouw eigen indeling)${mapKeuze(m.ouder, new Set([m.id, ...mappenOnder(m.id)]), `data-mveld="ouder"`)}</label>
    </div>
    <div class="tijden"><div class="hint">🔒 Deze map hoort bij <b>${esc(glm.email)}</b>. Naam, kleur en delen pas je aan als je met dat account inlogt.</div></div></div>`;
      return `<div class="ovrij maprij" data-map="${m.id}" ${inspring}>
    ${vanAnder(m) ? koptekstAnder(m) : `<button type="button" class="emojiknop" data-emoji="map" aria-label="Icoon kiezen" title="Icoon kiezen">${esc(m.icoon)}</button>
    <input type="color" value="${esc(m.kleur)}" data-mveld="kleur" aria-label="Kleur">
    <input type="text" value="${esc(m.naam)}" data-mveld="naam" aria-label="Naam van de map" style="font-weight:600">`}
    <button class="knop klein gevaar" data-actie="mapWeg">${m.eigenaar && ik && !isIk(m.eigenaar) ? "Verlaten" : "Verwijderen"}</button>
    <div class="lijstopties">
      <span class="hint" style="align-self:center">📁 Map · ${n} ${n === 1 ? "lijst" : "lijsten"}</span>
      <label class="veld">In map${mapKeuze(m.ouder, new Set([m.id, ...mappenOnder(m.id)]), `data-mveld="ouder"`)}</label>
      <div style="align-self:end"><button type="button" class="knop klein" data-actie="nieuwIn">＋ Lijst of map hierin</button></div>
    </div>
    <div class="tijden">${ledenBlok(m, true)}</div></div>`;
    }
    const o = r.x, l = locatie(o.locatie), gl = ingelogd() ? gelinkteInfo(o) : null;
    if (gl) return alleenLezenRij(o, gl, inspring);
    if (o.slot) return `<div class="ovrij" data-ov="${o.id}" ${inspring}>
    <span style="text-align:center;font-size:20px">${esc(o.icoon)}</span><span></span>
    <b>${esc(o.naam)}</b>
    <span></span>
    <div class="hint" style="grid-column:1/-1">🔒 Deze lijst staat in je ${esc(naamVan(o.opslag))}, en die is op dit apparaat (nog) niet gekoppeld.
      ${o.opslag.startsWith("ms:") ? `<button type="button" class="knop klein" data-actie="koppelMs" data-w="schijf">${msLogo} OneDrive koppelen</button>`
        : `<button type="button" class="knop klein" data-actie="koppelGoogle" data-w="schijf">${googleLogo} Google Drive koppelen</button>`}</div>
  </div>`;
    const ander = vanAnder(o);
    return `<div class="ovrij" data-ov="${o.id}" ${inspring}>
    ${ander ? koptekstAnder(o) : `<button type="button" class="emojiknop" data-emoji="lijst" aria-label="Icoon kiezen" title="Icoon kiezen">${esc(o.icoon)}</button>
    <input type="color" value="${esc(o.kleur)}" data-veld="kleur" aria-label="Kleur">
    <input type="text" value="${esc(o.naam)}" data-veld="naam" aria-label="Naam" style="font-weight:600">`}
    <button class="knop klein gevaar" data-actie="ovWeg">${o.eigenaar && ik && !isIk(o.eigenaar) ? "Verlaten" : "🗑 Lijst sluiten…"}</button>
    <div class="lijstopties">
      <div class="segment" role="group" aria-label="Soort lijst">
        <button type="button" data-actie="modus" data-w="vast" aria-pressed="${o.modus === "vast"}">🕘 Vaste tijden</button>
        <button type="button" data-actie="modus" data-w="vrij" aria-pressed="${o.modus === "vrij"}">🌿 Vrije tijd</button>
      </div>
      <label class="veld">In map${mapKeuze(o.map, new Set(), `data-veld="map"`)}</label>
      <label class="veld">Standaardlocatie<select data-veld="locatie">${locOpties(o.locatie, "Geen vaste plek")}</select></label>
      <label class="veld" title="${esc(d().instellingen.agendaDoel === "vast" ? "Staat nu niet aan: alles gaat naar één vaste agenda (Instellingen → Agenda's & accounts)" : d().instellingen.agendaDoel === "taak" ? "Voor taken die niet in een gekoppelde takenlijst staan; taken uit Google Taken of To Do gaan naar de agenda van dat account" : "Hier komen de ingeplande blokken van deze lijst")}">Agenda van deze lijst<select data-veld="doelAgenda">${doelAgendaOpties(o.doelAgenda, { lijst: true })}</select></label>
      ${takenVerbindingen().length ? `<label class="veld">Taken synchroniseren met<select data-tlijstvan="${o.id}">${takenlijstOpties(takenlijstVan(o.id))}</select></label>` : ""}
      ${!ander ? verhuisLijstBlok(o) : ""}
      ${opslagKeuze(o)}
      ${aiGedeeldKeuze(o)}
      ${ander ? `<span class="hint" style="align-self:center">Verdeling: ${VERDELING[o.verdeling || "samen"][0]} (ingesteld door ${esc(eigenaarNaam(o))})</span>`
        : `<div class="segment" role="group" aria-label="Verdeling">${Object.entries(VERDELING).map(([k, [n, uitleg]]) =>
        `<button type="button" data-actie="verdeling" data-w="${k}" aria-pressed="${(o.verdeling || "samen") === k}" title="${esc(uitleg)}">${n}</button>`).join("")}</div>`}
    </div>
    <div class="tijden">
      <div class="hint">${esc(VERDELING[o.verdeling || "samen"][1])}</div>
      ${o.modus === "vast" ? `${standaardTijdBlok(o)}<div class="hint"><b>Weekrooster</b> — per dag hoe lang en waar; wijkt één dag af van je standaard (andere tijd of thuis), pas hem hier aan. Reistijd naar de plek gaat automatisch af van je vrije tijd.</div>
        ${weekRooster(o.tijden || [], "ov:" + o.id, { metLocatie: true, leeg: "vrij" })}
        <div class="rij" style="align-items:center"><button type="button" class="knop klein" data-actie="werkweek">🗓️ Afwijkende week (vakantie, cursus, ruildag, dagdeel vrij)</button>
        ${(() => { const n = Object.keys(o.afwijkingen || {}).filter(k => k >= vandaagStr()).length; return n ? `<span class="hint">${n} ${n === 1 ? "dag" : "dagen"} met een afwijking gepland</span>` : ""; })()}</div>`
      : `<div class="hint">Wordt ingepland in je vrije tijd (zie <a href="#" data-actie="instTab" data-w="locaties">beschikbaarheid</a>), na aftrek van vaste tijden, reistijd en afspraken.
         ${l?.reistijd ? `Elke sessie op ${esc(l.naam)} krijgt ${l.reistijd} min reistijd heen en terug; taken op dezelfde plek worden achter elkaar gezet.` : ""}</div>`}
      ${ledenBlok(o)}
    </div>
  </div>`;
  }

/** Gedeelde lijst met mensen buiten je eigen Tijdkompas: mogen je AI-agenten hier taken uit krijgen? (T2, standaard uit) */
function aiGedeeldKeuze(o) {
  if (!ingelogd() || o.opslag || lijstAlleenFamilie(o) || !alleAgenten().length) return "";
  return `<div style="grid-column:1/-1;flex-basis:100%"><label class="schakel"><input type="checkbox" data-aigedeeld="${esc(o.id)}" ${aiGedeeldAan(o.id) ? "checked" : ""}> 🤖 AI-agenten mogen taken uit deze lijst krijgen</label>
    <div class="hint">Andere leden kunnen taken in deze lijst wijzigen. Staat dit uit, dan krijgen je agenten hier niets uit; staat het aan, dan alleen wat jij (of je gelinkte account) aan een agent gaf.</div></div>`;
}
// Lijst van een gelinkt account: alles zien, alleen je eigen indeling (map) kiezen. Taken kun je gewoon bewerken.
const KORT = ["zo", "ma", "di", "wo", "do", "vr", "za"];
function alleenLezenRij(o, gl, inspring) {
  const i = gl.inst, modus = i.modus || "vrij", tl = gl.takenlijst;
  const tijden = (i.tijden || []).map(t => `${[...(t.dagen || [])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(x => KORT[x]).join(" ")} ${t.van}–${t.tot}${t.locatie && gl.locNaam(t.locatie) ? " · " + esc(gl.locNaam(t.locatie)) : ""}`);
  const anderen = Object.entries(o.ledenInfo || {}).filter(([u]) => (o.leden || []).includes(u) && !isIk(u)).map(([, x]) => x.naam || x.email);
  const rij = (k, v) => `<div class="ar"><span class="hint">${k}</span><span>${v}</span></div>`;
  return `<div class="ovrij gelinkt" data-ov="${o.id}" ${inspring}>
    <span style="text-align:center;font-size:20px">${esc(o.icoon)}</span><span class="kleurstip" style="background:${esc(o.kleur)}"></span>
    <b>${esc(o.naam)}</b><span class="tag" title="Deze lijst hoort bij je gelinkte account">🔗 ${esc(gl.email)}</span>
    <div class="lijstopties"><label class="veld">In map (jouw eigen indeling)${mapKeuze(o.map, new Set(), `data-veld="map"`)}</label>${aiGedeeldKeuze(o)}</div>
    <div class="tijden">
      <div class="hint">🔒 Deze lijst hoort bij <b>${esc(gl.email)}</b>. Taken toevoegen, wijzigen en afvinken kan gewoon; de instellingen pas je aan als je met dat account inlogt.</div>
      <div class="alleenlezen">
        ${rij("Soort", modus === "vast" ? "🕘 Vaste tijden" : "🌿 Vrije tijd")}
        ${modus === "vast" ? rij("Tijden", tijden.join("<br>") || "nog geen") : ""}
        ${rij("Verdeling", VERDELING[o.verdeling || "samen"][0])}
        ${rij("Standaardlocatie", esc(gl.locatie) || "geen vaste plek")}
        ${rij("Blokken naar agenda", esc(gl.agenda) || "niet")}
        ${rij("Takenlijst", tl ? `${tl.accountSoort === "ms" ? "Microsoft To Do" : "Google Taken"} · „${esc(tl.naam)}”${tl.account ? ` (${esc(tl.account)})` : ""}` : "niet gekoppeld")}
        ${rij("Opslag", o.opslag ? "eigen schijf" : "☁️ Tijdkompas-cloud")}
        ${anderen.length ? rij("Gedeeld met", esc(anderen.join(", "))) : ""}
        ${(o.mensen || []).length ? rij("Zonder Tijdkompas", esc(o.mensen.join(", "))) : ""}
      </div>
    </div>
  </div>`;
}

function instLijsten() {
  const rij = instRij;
  return `<p class="hint">Zet je lijsten in <b>mappen</b>, zo diep als je wilt (bv. 📁 Werk → 💼 Team en 🌱 Werkgroep). Een lijst verplaats je met „In map”; hernoemen doe je gewoon in het naamveld.
    Je kunt een hele map delen (alles erin gaat mee, ook lijsten die je er later in zet) of één lijst.
    Bovenin: klik = alleen die lijst of map, <b>Ctrl+klik</b> (telefoon: lang indrukken) = erbij of eraf, <b>▾</b> naast een map = de lijsten erin los kiezen.</p>
  ${boom().map(rij).join("")}
  <div class="rij"><button class="knop" data-actie="ovBij">＋ Lijst of map</button></div>
  ${geslotenBlok()}`;
}

function routeInstellingen() {
  const inst = d().instellingen, br = routeBron(), thuisAdres = locatie("thuis")?.adres;
  return `<h3>Reistijd naar afspraken</h3>
  <p class="hint">Heeft een afspraak in je agenda een locatie, dan rekent Tijdkompas de reistijd erheen uit, en zet die met marge (10%, minstens 15 minuten) in je agenda.
    Twee afspraken (of je werk en een afspraak) vlak na elkaar: dan de reis van de een naar de ander — <b style="color:var(--rood,#d9534f)">rood</b> = past niet, <b style="color:#d9a400">geel</b> = past alleen zonder marge.
    Na je laatste afspraak reken je naar huis.</p>
  ${thuisAdres ? "" : `<div class="hint" style="color:var(--q-doen,#d9534f)">📍 Vul hierboven bij <b>Thuis</b> je adres in: zonder startpunt kan alleen de reis tússen afspraken berekend worden. Doe dat ook bij Kantoor.</div>`}
  <div class="paneel"><div class="rij">
    <label class="schakel"><input type="checkbox" data-route="routes" ${inst.routes !== false ? "checked" : ""}> Reistijd berekenen</label>
    <label class="schakel" title="Als voorlopige (gestreepte) afspraak, in de agenda van de afspraak zelf of anders je hoofdagenda"><input type="checkbox" data-route="reisNaarAgenda" ${inst.reisNaarAgenda !== false ? "checked" : ""}> Reistijd als „voorlopig” in je agenda zetten</label>
    <label class="veld">Hoe reis je?<select data-route="vervoer">${Object.entries(VERVOER).map(([k, v]) => `<option value="${k}" ${vervoer() === k ? "selected" : ""}>${v.icoon} ${v.naam}</option>`).join("")}</select></label>
    <label class="veld" style="flex:2;min-width:240px">Google Maps-sleutel (Routes API)<input type="text" data-route="mapsSleutel" value="${esc(inst.mapsSleutel || "")}" placeholder="${mapsSleutel() ? "ingebouwde sleutel" : "AIza… (optioneel)"}" autocomplete="off" spellcheck="false"></label>
  </div>
  <div class="hint" style="margin-top:6px">${!routesAan() ? "Staat uit." : br === "google" ? "✓ Rekent met Google Maps, met verkeer in de spits." : br === "osm" ? "Rekent nu met OpenStreetMap (gratis, zonder file-informatie). Met een Google Maps-sleutel rekent hij met het echte verkeer." : "Openbaar vervoer kan alleen met een Google Maps-sleutel."}
    ${routeStand.bezig ? ` · ⏳ nog ${routeStand.bezig} route${routeStand.bezig === 1 ? "" : "s"} berekenen…` : ""}${routeStand.fout ? ` · ⚠️ ${esc(routeStand.fout)}` : ""}
    · Adressen gaan naar ${br === "google" ? "Google" : "OpenStreetMap"}; de uitkomsten blijven op dit apparaat. <button type="button" class="knop klein" data-actie="routesWis">Opnieuw berekenen</button>
    ${(() => { const l = reistijdenLijst(); return l.length ? `<details class="rtlijst" style="margin-top:8px"><summary>📒 Bewaarde reistijden (${l.length}) — eens berekend, niet opnieuw; zelf aan te passen</summary>
      <div class="lijst">${l.map(x => `<div class="linkrij"><span>${VERVOER[x.vervoer]?.icoon || "🚗"}</span><span class="rtadres">${esc(x.van)} <b>→</b> ${esc(x.naar)}<br><small class="hint">${x.km ? String(x.km).replace(".", ",") + " km · " : ""}${x.bron === "zelf" ? "zelf ingevuld" : x.bron === "google" ? "Google Maps" : "OpenStreetMap"}${x.t ? " · " + esc(x.t) : ""} · geldt ook de andere kant op</small></span>
        <label class="rtmin"><input type="number" min="1" max="600" value="${x.min}" data-rtmin="${esc(x.k)}" aria-label="Minuten"> min</label><button type="button" class="x" data-rtweg="${esc(x.k)}" title="Vergeten (wordt opnieuw berekend)">✕</button></div>`).join("")}</div></details>` : ""; })()}
    ${reisNaarAgendaAan() ? `<div style="margin-top:6px">🚗 ${Object.keys(d().reisExtern || {}).length} reistijden staan als „voorlopig” in je agenda${reisStand.t ? ` · laatst bijgewerkt ${new Date(reisStand.t).toLocaleString("nl-NL", { weekday: "short", hour: "2-digit", minute: "2-digit" })}` : " · nog niet bijgewerkt op dit apparaat"}${reisStand.wacht ? ` · ${reisStand.wacht} wachten op de route` : ""}${reisStand.zonderDoel ? ` · ${reisStand.zonderDoel} zonder agenda` : ""}${reisStand.fout ? ` · <b style="color:var(--q-doen)">⚠️ ${esc(reisStand.fout)}</b>` : ""}
      <button type="button" class="knop klein prim" data-actie="reisNuAgenda">Nu in agenda zetten</button>${Object.keys(d().reisExtern || {}).length ? ` <button type="button" class="knop klein" data-actie="reisUitAgenda">Reistijd uit agenda halen</button>` : ""}</div>` : ""}</div></div>`;
}
function instLocaties() {
  const inst = d().instellingen;
  return `<h3 style="margin-top:0">Locaties</h3>
  <p class="hint">Reistijd = enkele reis vanaf huis, in minuten. Het adres (optioneel) gebruikt Tijdkompas om afspraken met die plaats te herkennen en er reistijd omheen te plannen.
    Een winkel of winkelcentrum (om even langs te gaan, of op je terugweg van je werk) gebruikt de boodschappenlijst voor advies: waar en wanneer je het beste kunt gaan.</p>
  <div class="lijst">${d().locaties.map(l => `<div class="locrij" data-loc="${l.id}">
    <button type="button" class="emojiknop" data-emoji="locatie" aria-label="Icoon kiezen" title="Icoon kiezen">${esc(l.icoon)}</button>
    <input type="text" value="${esc(l.naam)}" data-locveld="naam" aria-label="Naam">
    <label class="veld klein">${l.id === "thuis" ? "Startpunt" : "Reistijd (min)"}${l.id === "thuis" ? `<input type="text" value="—" disabled>` : `<input type="number" min="0" step="5" value="${l.reistijd || 0}" data-locveld="reistijd">`}</label>
    <input type="text" class="adresveld" value="${esc(l.adres || "")}" data-locveld="adres" data-adreszoek placeholder="${l.id === "thuis" ? "🔍 Je adres: typ je postcode of straat" : "🔍 Adres: typ postcode, straat of plaats"}" aria-label="Adres" autocomplete="off">
    ${l.id === "thuis" ? "<span></span>" : `<button type="button" class="x" data-actie="locWeg" title="Verwijderen">✕</button>`}
    ${l.id === "thuis" ? "" : winkelVelden(l)}
  </div>`).join("")}</div>
  <button class="knop" data-actie="locBij" style="margin-top:8px">＋ Locatie</button>
  ${routeInstellingen()}

  <h3>Beschikbaarheid</h3>
  <p class="hint">Wanneer ben je op z'n vroegst en laatst beschikbaar? Lijsten in de vrije tijd worden alleen hierbinnen ingepland — na aftrek van werk, reistijd en afspraken.</p>
  <div class="paneel">${weekRooster(d().beschikbaar, "besch", { leeg: "niet beschikbaar" })}
    <div style="margin-top:8px"><button type="button" class="knop klein" data-actie="werkweek">🗓️ Dagen weg (vakantie)</button></div></div>

  <h3>Inplannen</h3>
  <div class="paneel"><div class="rij" data-actie="inst">
    <label class="veld">Langste blok (min)<input type="number" min="15" step="15" name="blokMax" value="${inst.blokMax}"></label>
    <label class="veld">Kortste blok (min)<input type="number" min="5" step="5" name="blokMin" value="${inst.blokMin}"></label>
    <label class="veld" title="Blokken beginnen op het volgende hele/halve uur na een afspraak; wat er tot dan overblijft is je pauze">Plannen per<select name="raster">${[[15, "kwartier"], [30, "half uur"], [60, "heel uur"]].map(([v, n]) => `<option value="${v}" ${+(inst.raster || 30) === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="veld" title="Bovenop het afronden naar het hele/halve uur. Meestal 0.">Extra pauze na een afspraak (min)<input type="number" min="0" step="5" name="buffer" value="${inst.buffer || 0}"></label>
    <label class="veld">Dagen vooruit<input type="number" min="1" max="60" name="horizon" value="${inst.horizon}"></label>
    <label class="veld">Max. dagvulling (%)<input type="number" min="10" max="100" step="5" name="vulgraad" value="${inst.vulgraad}"></label>
  </div>
  <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px" data-actie="inst">
    <label class="schakel"><input type="checkbox" name="kalibratie" ${inst.kalibratie ? "checked" : ""}> Schattingen corrigeren met mijn schatfactor</label>
    <label class="schakel"><input type="checkbox" name="schrappenInplannen" ${inst.schrappenInplannen ? "checked" : ""}> Ook kwadrant „Schrappen” inplannen</label>
  </div>
  <div style="margin-top:12px">
    <label class="veld">Eerder klaar dan gepland?<select name="klaarModus">
      <option value="vragen" ${!["voren", "vorenUitloop"].includes(inst.klaarModus) ? "selected" : ""}>Vragen wat ik met de tijd wil</option>
      <option value="voren" ${inst.klaarModus === "voren" ? "selected" : ""}>Meteen alles naar voren halen</option>
      <option value="vorenUitloop" ${inst.klaarModus === "vorenUitloop" ? "selected" : ""}>Meteen alles naar voren halen, met de vrijgekomen tijd als uitloop</option></select></label>
    <label class="veld">Komt er iets in <b>Doen</b>?<select name="doenModus">
      <option value="vragen" ${inst.doenModus === "vragen" || !inst.doenModus ? "selected" : ""}>Vragen wat ik wil (met voorstel)</option>
      <option value="weg" ${inst.doenModus === "weg" ? "selected" : ""}>Meteen vooraan inplannen; wat in de weg zit gaat eruit (en komt op de lijst om opnieuw in te plannen)</option>
      <option value="schuif" ${inst.doenModus === "schuif" ? "selected" : ""}>Meteen vooraan inplannen tot hij genoeg tijd heeft; de rest schuift door</option>
    </select></label>
  </div></div>`;
}

function instKoppelingen() {
  const id = ids(), lijst = verbindingen();
  const agendasVan = (prefix) => Object.entries(d().agendas).filter(([k]) => k.startsWith(prefix));
  const vasteLijsten = d().overzichten.filter(o => o.modus === "vast");
  const agendaRij = ([k, a]) => `<div class="agendarij" data-agenda="${esc(k)}">
    <span class="stip" style="background:${esc(a.kleur || "#888")}"></span>
    <span class="anaam">${esc(a.naam)}${a.primair ? ` <small class="hint">hoofdagenda</small>` : ""}</span>
    <select data-aveld="soort" aria-label="Wat staat erin">${Object.entries(SOORTEN).map(([s, x]) => `<option value="${s}" ${a.soort === s ? "selected" : ""} title="${esc(x.uitleg)}">${x.naam}</option>`).join("")}</select>
    ${a.soort === "negeer" ? "<span></span>" : `<select data-aveld="lijst" aria-label="Lijst">${a.soort === "rooster"
      ? `<option value="">— kies lijst —</option>` + vasteLijsten.map(o => `<option value="${o.id}" ${a.lijst === o.id ? "selected" : ""}>${esc(o.icoon)} ${esc(o.naam)}</option>`).join("")
      : `<option value="">hoort bij: —</option>` + d().overzichten.map(o => `<option value="${o.id}" ${a.lijst === o.id ? "selected" : ""}>hoort bij: ${esc(o.icoon)} ${esc(o.naam)}</option>`).join("")}</select>`}
    <span class="hint">${d().bezet.filter(e => e.bron === k).length || ""}</span>
  </div>`;
  const schijven = schijfVerbindingen();
  const schijfRij = (v) => { const n = d().overzichten.filter(o => o.opslag === v.id).length, f = schijf.fouten[v.id], verl = schijf.verlopen.has(v.id) || isVerlopen(v);
    return `<div class="accrij" data-verb="${esc(v.id)}">
    ${v.foto ? `<img class="avatar" src="${esc(v.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc((v.naam || v.email)[0].toUpperCase())}</span>`}
    <div class="ibody"><div class="ititel">${esc(v.email)} <span class="tag">${v.soort === "ms" ? "OneDrive" : "Google Drive"}</span></div>
      <div class="imeta">${n} ${n === 1 ? "lijst" : "lijsten"} · ${verl ? `<span style="color:var(--oranje)">verbinding verlopen</span>` : f ? `<span style="color:var(--rood)">${esc(f)}</span>`
        : schijf.laatst[v.id] ? "bijgewerkt " + new Date(schijf.laatst[v.id]).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }) : schijf.bezig ? "bezig…" : "nog niet gesynchroniseerd"}</div></div>
    ${verl ? `<button class="knop klein" data-actie="vernieuw">Opnieuw verbinden</button>` : ""}
    <button class="knop klein gevaar" data-actie="schijfWeg">Ontkoppelen</button>
  </div>`; };
  const icsBronnen = [...new Set(d().bezet.filter(e => !verbindingVanBron(e.bron)).map(e => e.bron))];
  icsBronnen.forEach(b => { d().agendas[b] ||= { naam: b, kleur: "#8a978e", soort: "bezet", lijst: "", ics: true }; });
  const kanAgenda = id.google || id.microsoft;

  return `<h3 style="margin-top:0">Je account</h3>
  ${accountBlok()}

  <h3>Agenda's en takenlijsten koppelen</h3>
  <p class="hint">Koppel je Google- en Microsoft-accounts: Tijdkompas plant om je afspraken heen, zet ingeplande blokken in je agenda en werkt met je takenlijsten. Je kunt meerdere accounts koppelen (bijv. zakelijk Outlook én privé Google).
    ${ingelogd() ? "Wat je koppelt geldt voor je hele Tijdkompas: met elk van je accounts en op elk apparaat zie je dezelfde agenda's. Bijwerken kan op een apparaat waar de koppeling verbonden is; elders vraagt de app één keer om te verbinden." : ""}</p>
  ${kanAgenda ? `<div class="lijst">${alleVerbindingen().filter(v => heeft(v, "agenda") || heeft(v, "taken")).map(v => {
    const ms = v.soort === "ms", act = ms ? "koppelMs" : "koppelGoogle";
    const doel = (x, naam) => heeft(v, x) ? `<span class="tag">✓ ${naam}</span>`
      : `<button type="button" class="knop klein" data-actie="${act}" data-w="${x}" data-email="${esc(v.email)}" title="Ook ${naam.toLowerCase()} van dit account koppelen">＋ ${naam}</button>`;
    return `<div class="accrij" data-verb="${esc(v.id)}">
    ${v.foto ? `<img class="avatar" src="${esc(v.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc((v.naam || v.email)[0].toUpperCase())}</span>`}
    <div class="ibody"><div class="ititel">${esc(v.email)} <span class="hint">${ms ? "Microsoft" : "Google"}</span></div>
      <div class="imeta" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${doel("agenda", "Agenda")}${doel("taken", "Taken")}${isVerlopen(v) ? `<span style="color:var(--oranje)">${v.token ? "sessie verlopen" : "op dit apparaat nog niet verbonden"}</span>` : ""}</div></div>
    ${isVerlopen(v) && !v.blijvend ? `<button class="knop klein" data-actie="vernieuw">${v.token ? "Opnieuw verbinden" : "Verbinden"}</button>` : ""}
    ${!ms && ingelogd() ? (v.blijvend ? `<span class="tag" title="Tijdkompas vernieuwt de toegang zelf, ook na dagen; je hoeft niet meer opnieuw te verbinden">🔒 blijvend verbonden</span>`
      : blijvendKan ? `<button class="knop klein prim" data-actie="blijvend" title="Eén keer toestemming geven; daarna blijft de verbinding actief">🔒 Blijvend verbinden</button>` : "") : ""}
    <button class="knop klein gevaar" data-actie="ontkoppel">Ontkoppelen</button>
  </div>`; }).join("")}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
    ${id.google ? `<button class="knop" data-actie="koppelGoogle" data-w="agenda+taken">${googleLogo} Google-account koppelen</button>` : ""}
    ${id.microsoft ? `<button class="knop" data-actie="koppelMs" data-w="agenda+taken">${msLogo} Microsoft-account koppelen</button>` : ""}
  </div>
  <p class="hint">Koppelen vraagt toegang tot agenda én takenlijsten. Wil je er maar één, vink de andere dan uit in het venster van Google of Microsoft.</p>` : `<div class="leeg">Rechtstreeks koppelen met Google Agenda en Outlook komt eraan. Tot die tijd: importeer je agenda als .ics-bestand via Agenda → ⋯.</div>`}

  ${kanAgenda && Object.values(d().agendas).some(a => a.schrijf) ? agendaDoelBlok() : ""}

  ${kanAgenda ? takenBlok(id) : ""}

  ${linkBlok()}

  ${feedBlok()}
  ${aiToegangBlok()}

  ${kanAgenda ? (eigenOpslagMag() ? schilBlok() : `<h3>Je eigen opslag</h3><div class="paneel beheerderhint">🏢 ${esc(BEHEERDER_UITLEG)} Werkgegevens gaan niet naar een privé-Drive of -OneDrive.</div>`) : ""}
  ${kanAgenda && ingelogd() ? profielBlok() : ""}
  ${kanAgenda ? kluisBlok() : ""}

  ${kanAgenda ? `<h3>Opslag in je eigen Drive of OneDrive</h3>
  <p class="hint">Je kunt per lijst kiezen om hem in je eigen Google Drive of OneDrive te bewaren (Instellingen → Lijsten → Opslag), bijvoorbeeld je werklijst in je zakelijke OneDrive.
    Tijdkompas krijgt dan alleen toegang tot een eigen verborgen map, niet tot je andere bestanden. Zulke lijsten zijn persoonlijk: delen kan alleen vanuit de Tijdkompas-cloud.
    ${ingelogd() ? "De cloud weet dan alleen dát de lijst bestaat; de taken zelf staan er niet in." : ""}</p>
  ${schijven.length ? `<div class="lijst">${schijven.map(schijfRij).join("")}</div>` : ""}
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
    ${id.google ? `<button class="knop" data-actie="koppelGoogle" data-w="schijf">${googleLogo} Google Drive koppelen</button>` : ""}
    ${id.microsoft ? `<button class="knop" data-actie="koppelMs" data-w="schijf">${msLogo} OneDrive koppelen</button>` : ""}
  </div>` : ""}

  ${regelsBlok()}
  ${Object.keys(d().agendas).length ? `<h3>Agenda's — wat staat erin?</h3>
  <p class="hint"><b>Bezet</b>: Tijdkompas plant eromheen (kies optioneel bij welke lijst ze horen, voor de kleur). <b>Rooster van lijst</b>: de afspraken zíjn de vaste tijden van die lijst (handig bij wisselende diensten). <b>Niet meetellen</b>: alleen ter info.
  Afspraken met een plaats die overeenkomt met een van je locaties krijgen automatisch reistijd.</p>
  ${lijst.map(v => { const r = agendasVan(v.id + "|"); return r.length ? `<div class="paneel agendagroep"><div class="hint" style="margin-bottom:6px">${v.soort === "ms" ? "Outlook" : "Google"} · ${esc(v.email)}</div>${r.map(agendaRij).join("")}</div>` : ""; }).join("")}
  ${icsBronnen.length ? `<div class="paneel agendagroep"><div class="hint" style="margin-bottom:6px">Agenda's via link en .ics-bestanden</div>${icsBronnen.map(b => agendaRij([b, d().agendas[b]])).join("")}</div>` : ""}
  ${lijst.length ? `<div style="margin-top:8px"><button class="knop" data-actie="ophalen">🔄 Agenda's ophalen</button>
    <span class="hint">${d().agendaSync ? "Laatst: " + new Date(d().agendaSync).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}</span></div>` : ""}` : ""}`;
}

// ---------- v193 schil fase 1: je eigen opslag (map Tijdkompas + taken + agenda bij Google/Microsoft) ----------
function schilBlok() {
  const acc = alleVerbindingen().filter(v => heeft(v, "agenda") || heeft(v, "taken") || heeft(v, "map"));
  const tijd = (t) => new Date(t).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const rij = (v) => {
    const ms = v.soort === "ms", act = ms ? "koppelMs" : "koppelGoogle", st = schil.stand[v.id] || {}, f = schil.fout[v.id];
    const nLijst = Object.keys(d().takenlijsten || {}).filter(k => k.startsWith(v.id + "|") && d().takenlijsten[k]).length;
    const stuk = (doel, naam, uitleg) => heeft(v, doel) ? `<span class="tag" title="${esc(uitleg)}">✓ ${naam}</span>`
      : `<button type="button" class="knop klein" data-actie="${act}" data-w="${doel}" data-email="${esc(v.email)}" title="${esc(uitleg)}">＋ ${naam}</button>`;
    const kaart = heeft(v, "map") ? `<div class="imeta schilstand">${schil.bezig ? "kopie wordt gemaakt…" : f ? `<span style="color:var(--oranje)">⚠️ ${esc(f)}</span>`
        : st.t ? `${st.gecontroleerd ? "✓ gecontroleerd" : "⚠️ niet gecontroleerd"} · ${tijd(st.t)} · ${st.tellers?.lijsten ?? 0} lijsten, ${st.tellers?.projecten ?? 0} projecten, ${st.tellers?.taken ?? 0} taken` : st.klaar ? "✓ map staat klaar (met LEESMIJ.txt) · nog geen kopie van je gegevens" : "map wordt aangemaakt…"}</div>
        <div class="imeta schilplek">📍 ${esc(mapPlek(v))}</div>` : "";
    return `<div class="accrij schilrij" data-verb="${esc(v.id)}">
    ${v.foto ? `<img class="avatar" src="${esc(v.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc((v.naam || v.email)[0].toUpperCase())}</span>`}
    <div class="ibody"><div class="ititel">${esc(v.email)} <span class="hint">${ms ? "Microsoft" : "Google"}</span></div>
      <div class="imeta" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        ${stuk("map", ms ? "Map (Apps › Tijdkompas)" : "Map Tijdkompas", ms ? "OneDrive → Apps → Tijdkompas: kopie van je lijsten, taken en instellingen" : "Zichtbare map Tijdkompas in je Google Drive: kopie van je lijsten, taken en instellingen")}
        ${stuk("taken", ms ? "To Do" : "Google Taken", "Je takenlijsten, projecten staan er als taak")}${heeft(v, "taken") ? `<span class="hint">${nLijst} ${nLijst === 1 ? "lijst" : "lijsten"} gekoppeld</span>` : ""}
        ${stuk("agenda", ms ? "Outlook-agenda" : "Google Agenda", "Afspraken lezen en ingeplande blokken in je agenda zetten")}
      </div>${kaart}${heeft(v, "map") && hoofdGekozen() && !schrijfMappen().some(x => x.id === v.id) ? `<div class="hint schilverhuisd">📦 Niet meer bijgewerkt: je hoofdopslag is ${esc(hoofdopslag()?.email || "")} (${hoofdopslag()?.soort === "ms" ? "OneDrive" : "Google Drive"}). Hier is niets gewist.</div>` : ""}${heeft(v, "map") && schrijfMappen().some(x => x.id === v.id) ? volledigRegel(v) : ""}${schil.toestemming[v.id] ? toestemmingPaneel(v, schil.toestemming[v.id]) : ""}${schil.prullenbak[v.id]?.ms ? `<div class="paneel waarschuwing schilprullenbak">⚠️ Je map <b>Apps › Tijdkompas</b> in OneDrive was leeg. Staat hij in de prullenbak van OneDrive?
        Zet hem daar terug (OneDrive → Prullenbak → selecteer de map Tijdkompas of de bestanden → Terugzetten): je bestanden bij taken staan erin.
        Tijdkompas zet je gegevens intussen opnieuw in de map; de volledigheidscontrole hieronder laat zien wat er nog ontbreekt.</div>`
      : schil.prullenbak[v.id] ? `<div class="paneel waarschuwing schilprullenbak">⚠️ Je map Tijdkompas staat in de prullenbak van Google Drive. Tijdkompas werkt intussen met een nieuwe map,
        maar in de oude staan je bestanden en je kluis. <button class="knop klein" data-actie="schilMapTerug" data-verb="${esc(v.id)}">♻️ Oude map terugzetten</button>
        <span class="hint">Daarna voegt Tijdkompas de twee mappen vanzelf samen; er gaat niets verloren.</span></div>` : ""}${heeft(v, "map") && hoofdMap()?.id === v.id ? schilLijstDeel(v) : ""}</div>
    ${heeft(v, "map") ? `<div class="schilknop">${!ms && st.map && st.map !== "approot" ? `<a class="knop klein" href="https://drive.google.com/drive/folders/${encodeURIComponent(st.map)}" target="_blank" rel="noopener">📁 Map openen</a>`
        : ms && /^https:\/\/[^"'<>\s]+$/.test(String(st.web || "")) ? `<a class="knop klein" href="${esc(st.web)}" target="_blank" rel="noopener">📁 Map openen</a>` : ""}
      <button class="knop klein" data-actie="schilNu" ${schil.bezig ? "disabled" : ""}>Nu kopiëren</button>
      <button class="knop klein gevaar" data-actie="schilUit" title="Stopt met kopiëren op dit apparaat; de map en de bestanden blijven staan">Uit</button></div>` : ""}
  </div>`; };
  // v228: nog geen map → meteen een knop om hem te koppelen (de vaste melding bovenin wijst hierheen)
  const kid = ids(), aanb = cloud.gebruiker?.aanbieders || [], hint = (s) => aanb.find(x => (x.soort === "microsoft" ? "ms" : x.soort) === s)?.email || "";
  const nieuweMap = acc.some(v => heeft(v, "map")) ? "" : `<div class="paneel opslagnieuw"><b>Nog geen map:</b> kies waar Tijdkompas je gegevens bewaart.
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      ${kid.google ? `<button type="button" class="knop" data-actie="opslagKoppel" data-soort="google" data-email="${esc(hint("google"))}">${googleLogo} Google Drive koppelen</button>` : ""}
      ${kid.microsoft ? `<button type="button" class="knop" data-actie="opslagKoppel" data-soort="ms" data-email="${esc(hint("ms"))}">${msLogo} OneDrive koppelen</button>` : ""}</div></div>`;
  return `<h3 id="eigenOpslag">Je eigen opslag <span class="tag">nieuw · test</span></h3>
  <p class="hint">Je gegevens ook in je eigen Google Drive of OneDrive, zichtbaar en van jou: een map <b>Tijdkompas</b> (Google Drive: Mijn Drive › Tijdkompas; OneDrive: Mijn bestanden › Apps › Tijdkompas). Tijdkompas maakt hem meteen bij het aanzetten, met een LEESMIJ; daarna komen er een leesbaar overzicht
    en een kopie van je eigen lijsten, projecten, taken, koers en instellingen, en van de lijsten die anderen met je delen (tijdkompas-gedeeld.json). Tijdkompas ziet alleen die map, niet je andere bestanden.
    Taken staan in Google Taken / To Do (projecten als taak), afspraken in je agenda.
    <b>Alleen kopiëren en parallel:</b> de Tijdkompas-cloud blijft gewoon bijgewerkt en er wordt niets gewist; na elke kopie leest Tijdkompas het bestand terug ter controle.
    Geheime links en sleutels gaan nooit mee.</p>
  ${acc.length ? `<div class="lijst">${acc.map(rij).join("")}</div>` : ""}
  ${nieuweMap}
  ${bestandenMapBlok()}
  ${isTest && ingelogd() ? bronBlok() : ""}`;
}
// ---------- v218: schil fase 4 (testversie): je eigen map als enige bron ----------
let bronCheck = null;   // { tekst } waarom aanzetten (nog) niet kan, of null
let bronLeeg;           // v219: undefined = nog niet gekeken; null = Firestore niet leeggemaakt; anders het merkteken
function bronBlok() {
  const k = bronKeuze(sessie.ik), aan = k?.bron === "map", st = bronStand;
  const sm = d().instellingen?.serverMag || {};
  const tijd = (t) => t ? new Date(t).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }) : "";
  const schakel = (sl, naam, wat) => `<label class="schakel" style="display:block;margin:6px 0"><input type="checkbox" data-actie="serverMag" data-w="${sl}" ${sm[sl] ? "checked" : ""}> <b>${naam}</b> <span class="hint">${wat}</span></label>`;
  return `<h4>🧪 Testversie: alleen je eigen map (Firestore niet meer gebruiken)</h4>
  <p class="hint">Dan zijn je eigen lijsten, taken, projecten, koers en instellingen <b>alleen</b> nog in je map (bestand ${BRON}); Firestore wordt daarvoor niet meer gelezen of
    beschreven. Lijsten die je met iemand anders deelt blijven via Firestore lopen (de ander kan niet in jouw map). Alleen op test, per apparaat, en alleen voor een account zonder gelinkte accounts.
    Let op: test deelt de database met tijdkompas.nl. In deze stand schrijft test niets van je eigen gegevens naar Firestore, dus tijdkompas.nl blijft zoals het was,
    en wat je hier verandert zie je niet op tijdkompas.nl (en andersom). Uitzetten = terug naar Firestore; je wijzigingen van de testmodus blijven in ${BRON} en in het herstelpunt.</p>
  <div class="paneel">${aan
    ? `<div class="imeta">${st.geladen ? `✓ bron = je map · ${st.docs} documenten${st.gecontroleerd ? " · gecontroleerd" : ""}${st.laatst ? ` · bijgewerkt ${tijd(st.laatst)}` : ""}` : "⚠️ map niet geladen"}${st.fout ? ` <span style="color:var(--oranje)">⚠️ ${esc(st.fout)}</span>` : ""}${bronVerborgen.size ? ` · ${bronVerborgen.size} eigen ${bronVerborgen.size === 1 ? "lijst staat" : "lijsten staan"} alleen in Firestore (na het aanzetten op tijdkompas.nl gemaakt) en ${bronVerborgen.size === 1 ? "is" : "zijn"} hier verborgen` : ""}</div>
       <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="knop klein" data-actie="bronNu" ${st.bezig ? "disabled" : ""}>Nu bijwerken</button>
       ${bronVerborgen.size ? `<button class="knop klein" data-actie="bronOvernemen">Die ${bronVerborgen.size === 1 ? "lijst" : "lijsten"} in je map zetten</button>` : ""}
       <button class="knop klein gevaar" data-actie="bronUit">Terug naar Firestore</button></div>
       <h5 style="margin:12px 0 4px">Wat de server mag (per functie, standaard uit)</h5>
       ${schakel("ai", "AI-agenten (AI-link)", "De Worker ontsleutelt de taken voor een agent alleen op het moment dat die agent zijn link leest; bewaard wordt alleen versleuteld. Op test daarnaast alleen met tk_testai op dit apparaat.")}
       ${schakel("feed", "Abonneerlink op je planning", "Je ingeplande blokken (en, als je dat koos, titels) staan dan in Firestore, zodat agenda-apps ze via de Worker kunnen ophalen.")}
       <div class="hint">Automatisch werkende AI en blijvend verbinden zet je per agent en per koppeling zelf aan; seintjes aan agenten gaan alleen mee met de AI-link.</div>
       ${bronLeegBlok()}`
    : `<button class="knop klein" data-actie="bronAan" ${bronMagAan() ? "" : "disabled"}>Firestore niet meer gebruiken (test)</button>
       ${bronMagAan() ? "" : `<div class="hint">Kan nu niet: ${!allesEchtGeladen() ? "nog niet al je gegevens zijn geladen" : "dit account is gelinkt aan een ander account (nog niet in deze testversie)"}.</div>`}
       ${bronCheck ? `<div class="hint" style="color:var(--oranje)">${esc(bronCheck)}</div>` : ""}`}</div>`;
}
function bronLeegBlok() {
  if (bronLeeg === undefined && bronStand.geladen) { bronLeeg = null; leegGemaakt().then(x => { bronLeeg = x; render(); }).catch(() => {}); }
  if (bronLeeg) return `<h5 style="margin:12px 0 4px">Firestore leeggemaakt</h5><div class="hint">Sinds ${esc(new Date(bronLeeg.bronSinds || Date.now()).toLocaleString("nl-NL"))} staan je eigen gegevens niet meer in Firestore, alleen in je map (en een archief daarvan, ook in je map). Apparaten die nog uit Firestore lezen, slaan niets meer op. Terug kan met 'Terug naar Firestore': dan zet Tijdkompas eerst alles uit je map terug.</div>`;
  const m = leegMag();
  return `<h5 style="margin:12px 0 4px">Firestore leegmaken (komt na de test)</h5>
    <div class="hint">Haalt je eigen lijsten, taken en instellingen uit Firestore weg, nadat alles als archief in je map staat en is teruggelezen. Een merkteken zorgt dat geen enkel ander apparaat of oudere versie nog iets in Firestore schrijft. Terug kan altijd.</div>
    <button class="knop klein gevaar" data-actie="bronLeeg" ${m.mag ? "" : "disabled"} style="margin-top:6px">Firestore leegmaken…</button>${m.mag ? "" : `<div class="hint">${esc(m.waarom)}</div>`}`;
}
async function bronActie(a, el) {
  if (a === "bronAan") {
    const v = mapVoorBestanden();
    if (!v) { bronCheck = "Zet eerst 'Je eigen opslag' (map) aan bij je account hierboven."; render(); return; }
    // geheimen (koppellinks, abonneerlinks…) gaan niet leesbaar in je map maar in je kluis: eerst daar bevestigd
    const open = await nietBevestigd(d());
    if (open.length) { bronCheck = `${open.length} ${open.length === 1 ? "geheim staat" : "geheimen staan"} nog niet bevestigd in je kluis${kluis.status !== "open" ? " (open eerst je sleutelkluis hieronder)" : ""}. Kies eerst bij Sleutelkluis 'Naar je kluis kopiëren'.`; render(); return; }
    if (!confirm(`Firestore niet meer gebruiken voor je eigen gegevens (testversie, alleen op dit apparaat)?\n\n• Tijdkompas zet al je eigen lijsten, taken, projecten, koers en instellingen in ${BRON} in je map, leest het terug en controleert het.\n• Daarna leest en schrijft dit apparaat je eigen gegevens alleen nog daar. In Firestore verandert niets; tijdkompas.nl blijft zoals het was.\n• Wijzigingen hier zie je niet op tijdkompas.nl, en andersom.\n• Vooraf maakt Tijdkompas een herstelpunt. Terug kan altijd met 'Terug naar Firestore'.\n\nDe pagina wordt daarna opnieuw geladen.`)) return;
    el.disabled = true; bronCheck = null;
    try {
      await maakHerstelpunt("vóór 'Firestore niet meer gebruiken' (test)");
      const r = await bronVullen(v);
      zetBronKeuze(sessie.ik, { bron: "map", v: v.id, sinds: new Date().toISOString() });
      toast(`✓ ${r.lijsten} lijsten en ${r.docs} documenten staan gecontroleerd in je map; Tijdkompas laadt opnieuw…`);
      setTimeout(() => location.reload(), 1200);
    } catch (e) { bronCheck = `Niet gelukt, er is niets veranderd: ${e.message || e}`; render(); }
  } else if (a === "bronLeeg") {
    if (!confirm(`Firestore leegmaken voor je eigen gegevens?\n\n1. Tijdkompas zet alles wat er van jou in Firestore staat als archief in je map, en controleert het.\n2. Een merkteken in Firestore zorgt dat geen ander apparaat of oudere versie daar nog iets schrijft (die tonen een melding).\n3. Dan gaan je eigen lijsten met alles erin uit Firestore. Gedeelde lijsten blijven.\n\nVooraf maakt Tijdkompas een herstelpunt. Terug kan met 'Terug naar Firestore'.`)) return;
    el.disabled = true;
    try { await maakHerstelpunt("vóór 'Firestore leegmaken'"); const r = await leegmaken(true); bronLeeg = undefined; toast(`✓ ${r.weg} documenten uit Firestore; archief: ${r.archief}`); }
    catch (e) { toast("Niet gelukt: " + (e.message || e)); }
    render();
  } else if (a === "bronUit") {
    const leeg = await leegGemaakt().catch(() => null);
    if (leeg) {
      if (!confirm(`Firestore is leeggemaakt. Terug naar Firestore?\n\nTijdkompas zet dan eerst al je eigen gegevens uit je map terug in Firestore (en controleert ze), en haalt het merkteken weg. Daarna leest dit apparaat weer uit Firestore.`)) return;
      el.disabled = true;
      try { await maakHerstelpunt("vóór terugzetten in Firestore"); await terugInFirestore(); }
      catch (e) { toast("Terugzetten lukte niet, er is niets omgeschakeld: " + (e.message || e)); render(); return; }
      zetBronKeuze(sessie.ik, null); setTimeout(() => location.reload(), 300); return;
    }
    if (!confirm(`Terug naar Firestore (op dit apparaat)?\n\nTijdkompas leest je gegevens dan weer uit Firestore, zoals op tijdkompas.nl. Wat je in de testmodus veranderde, gaat niet mee terug: dat blijft in ${BRON} in je map en in het herstelpunt dat nu gemaakt wordt.\n\nDe pagina wordt daarna opnieuw geladen.`)) return;
    await maakHerstelpunt("vóór 'Terug naar Firestore' (test)");
    zetBronKeuze(sessie.ik, null); setTimeout(() => location.reload(), 300);
  } else if (a === "bronNu") { el.disabled = true; await bronBijwerken(); toast(bronStand.fout ? `⚠️ ${bronStand.fout}` : `✓ ${BRON} bijgewerkt en gecontroleerd`); render(); }
  else if (a === "bronOvernemen") {
    if (!confirm(`Je eigen lijsten die alleen in Firestore staan (op tijdkompas.nl gemaakt) in je map zetten?\n\nIn Firestore verandert niets; op dit apparaat telt daarna de kopie in je map.`)) return;
    el.disabled = true;
    try { const n = await bronOvernemen(); toast(`✓ ${n} ${n === 1 ? "lijst" : "lijsten"} in je map gezet`); } catch (e) { toast("Niet gelukt: " + (e.message || e)); }
    render();
  }
  else if (a === "serverMag") {
    const i = (d().instellingen ||= {}); i.serverMag = { ...(i.serverMag || {}), [el.dataset.w]: !!el.checked }; bewaar();
    toast(el.checked ? "Aangezet" : "Uitgezet");
  }
}
opBron(() => { if (location.hash.startsWith("#instellingen")) render(); });
// ---------- v216: bestanden bij taken in je eigen map ----------
/** v221: volledigheidscontrole per map ("Alles staat in je map ✓ — …" of precies wat er nog ontbreekt) */
function volledigRegel(v) {
  const st = volledig.stand[v.id];
  const tekst = st?.bezig ? "volledigheid wordt gecontroleerd…" : st?.t ? volledigSamenvatting(st, v) : "volledigheid: wordt vanzelf gecontroleerd zodra alles geladen is";
  const tijd = st?.t && !st.bezig ? ` · gecontroleerd ${new Date(st.t).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}` : "";
  return `<div class="imeta volledig" style="${st?.t && !st.goed ? "color:var(--oranje)" : ""}">${esc(tekst)}${tijd}
    <button type="button" class="knop klein" data-actie="volledigNu" ${st?.bezig ? "disabled" : ""} style="margin-left:6px">Nu controleren</button></div>`;
}
/** v220: korte samenvatting van de laatste ronde (toast na Nu kopiëren / Toestemming geven) */
function bestandenSamenvatting() {
  const st = bestandStand;
  if (st.toestemming) return `⚠️ ${st.fout}`;
  if (st.mislukt.length) return `⚠️ ${st.gekopieerd ? `${st.gekopieerd} ${st.gekopieerd === 1 ? "bestand" : "bestanden"} naar je map; ` : ""}niet gelukt: ${st.mislukt.map(m => `„${m.naam}” (${m.reden})`).join("; ")}`.slice(0, 600);
  if (st.fout) return `⚠️ ${st.fout}`;
  if (st.wachtWorker) return "Oude bestanden kunnen pas naar je map als de Worker tijdkompas-agenda is bijgewerkt";
  return st.gekopieerd ? `📎 ${st.gekopieerd} ${st.gekopieerd === 1 ? "bestand" : "bestanden"} naar je map gekopieerd en gecontroleerd ✓` : "📎 Bestanden staan in je map ✓";
}
/** v220: Google gaf de sleutel zonder toestemming voor de map (of de app-opslag): uitleg + één knop */
function toestemmingPaneel(v, doel) {
  return `<div class="paneel waarschuwing schiltoestemming">⚠️ Google gaf Tijdkompas geen toegang (meer) tot ${doel === "schijf" ? "de verborgen app-opslag" : "je map Tijdkompas"} van ${esc(v.email)}.
    Dat gebeurt als je blijvende Google-koppeling gemaakt is vóórdat je de map aanzette. Eén keer opnieuw toestemming geven is genoeg; daarna kopieert Tijdkompas alles vanzelf.
    <button class="knop klein" data-actie="schilToestemming" data-verb="${esc(v.id)}" data-w="${esc(doel)}">Toestemming geven</button></div>`;
}
function bestandenMapBlok() {
  const v = mapVoorBestanden(); if (!v) return "";
  const st = telBestanden(), p = opruimenMag();
  const regel = st.bezig ? "bezig met kopiëren naar je map…"
    : `${st.inMap} in je map${st.alleenTijdkompas ? ` · ${st.alleenTijdkompas} nog alleen bij Tijdkompas${st.wachtWorker ? " (wacht op de nieuwe Worker tijdkompas-agenda)" : " (worden vanzelf gekopieerd)"}` : ""}${st.beide ? ` · ${st.beide} ook nog bij Tijdkompas` : ""}${st.gedeeld ? ` · ${st.gedeeld} uit gedeelde lijsten gekopieerd` : ""}`;
  return `<h4>📎 Bestanden bij je taken</h4>
  <p class="hint">Nieuwe bestanden en foto's bij taken in je eigen lijsten komen in je map (submap <b>Bestanden</b> in ${esc(dienstNaam(v))}), niet meer bij Tijdkompas.
    Alleen bij een lijst die je met iemand anders deelt, of een taak voor een AI-agent, staat er ook een kopie bij Tijdkompas, zodat die ander of de agent erbij kan.
    Oude bestanden kopieert Tijdkompas vanzelf naar je map (teruggelezen en vergeleken). ${alleenUitMap()
      ? "Tijdkompas opent je bestanden alleen uit je map. Staat een bestand er nog niet in, dan zet Tijdkompas het er eerst in; een kopie bij Tijdkompas wordt alleen nog gebruikt om je map aan te vullen, nooit om te openen."
      : "Zolang er een kopie bij Tijdkompas staat, opent Tijdkompas die; je map is dan de reserve."}${p.verborgen ? " Die kopie blijft voorlopig staan." : " De kopie bij Tijdkompas blijft staan tot jij hem laat weghalen."}</p>
  <div class="paneel"><div class="imeta">${esc(regel)}${st.fout && !st.mislukt.length ? ` <span style="color:var(--oranje)">⚠️ ${esc(st.fout)}</span>` : ""}</div>
    ${st.toestemming && !schil.toestemming[v.id] ? toestemmingPaneel(v, st.toestemming.doel) : ""}
    ${st.mislukt.length ? `<div class="imeta bestandmislukt" style="color:var(--oranje)">⚠️ Niet gelukt (Tijdkompas probeert het vanzelf opnieuw):<ul>${st.mislukt.map(m => `<li>„${esc(m.naam)}”: ${esc(m.reden)}</li>`).join("")}</ul></div>` : ""}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <button class="knop klein" data-actie="bestandenNaarMap" ${st.bezig ? "disabled" : ""}>Nu kopiëren</button>
      ${st.opruimbaar && !p.verborgen ? `<button class="knop klein gevaar" data-actie="bestandenOpruimen" ${p.mag ? "" : "disabled"} title="${esc(p.waarom || "")}">Kopieën bij Tijdkompas weghalen (${st.opruimbaar})</button>` : ""}
    </div>${st.opruimbaar && !p.mag && !p.verborgen ? `<div class="hint">${esc(p.waarom)}</div>` : ""}</div>`;
}

async function kluisActie(a, el) {
  const naam = (aid) => agentNaam(aid), id = el.closest("[data-kluis]")?.dataset.kluis, w = (q) => document.querySelector(q)?.value || "";
  const onthoud = () => !!document.querySelector("#kluisOnthoud")?.checked;
  try {
    if (a === "kluisMaak") { el.disabled = true; await kluisMaak(); toast("🔐 Kluis aangezet"); }
    else if (a === "kluisWwZet") {
      if (w("#kluisWw") !== w("#kluisWw2")) throw new Error("de twee wachtwoorden zijn niet gelijk");
      if (!confirm("Extra beveiliging aanzetten?\n\nDaarna opent de kluis alleen nog met dit wachtwoord, ook op je andere apparaten. Wachtwoord kwijt = kluis kwijt; niemand kan dat herstellen.")) return;
      el.disabled = true; await kluisWachtwoordZet(w("#kluisWw"), onthoud()); toast("🔐 Kluiswachtwoord ingesteld");
    }
    else if (a === "kluisWwWeg") { if (confirm("Kluiswachtwoord weghalen?\n\nDan opent de kluis weer vanzelf op elk apparaat waar je met dit account bent ingelogd.")) { await kluisZonderWachtwoord(); toast("Kluis werkt weer zonder wachtwoord"); } }
    else if (a === "kluisToestemming") {
      const v = kluis.v; if (!v) return;
      if (!koppelCookies(opslagFunctie(v.soort), v.soort, () => toestemmingGeven(v, "schijf"))) return;   // v228
      await toestemmingOpnieuw(v, "schijf");   // v220: blijvende koppeling → nieuwe vernieuwsleutel mét de app-opslag
      await kluisStart(); toast(kluis.status === "open" || kluis.status === "geen" ? "Toestemming gegeven ✓" : "Kluis: " + (kluis.fout || kluis.status));
    }
    else if (a === "kluisOpnieuw") { if (confirm("Nieuwe lege kluis beginnen?\n\nHet oude kluisbestand blijft bewaard in je map (met 'oud' in de naam), voor als de sleutel later terugkomt.")) { await kluisOpnieuw(); toast("Nieuwe kluis gemaakt"); } }
    else if (a === "kluisOpen") { el.disabled = true; await kluisOpen(w("#kluisWw"), onthoud()); toast("🔓 Kluis open"); }
    else if (a === "kluisDicht") await kluisDicht(false);
    else if (a === "kluisVergeet") { if (confirm("Kluis dichtdoen en de onthouden sleutel van dit apparaat wissen?")) await kluisDicht(true); }
    else if (a === "kluisVernieuw") await kluisVernieuw();
    else if (a === "kluisErbij") { await itemErbij({ naam: w("#kluisNaam"), soort: w("#kluisSoort"), waarde: w("#kluisWaarde"), voor: w("#kluisVoor") }, naam); toast("In de kluis"); }
    else if (a === "kluisWeg") { if (confirm("Dit item uit de kluis verwijderen?")) await itemWeg(id); }
    else if (a === "kluisVervang") { const v = prompt("Nieuwe waarde (wordt versleuteld opgeslagen)"); if (v) await itemWaarde(id, v); }
    else if (a === "kluisKopieer") { const i = kluis.items.find(x => x.id === id); await navigator.clipboard?.writeText(i?.waarde || ""); toast("Gekopieerd"); }
    else if (a === "geheimKopieer") { const ok = await kopieerNaarKluis(); geheimTel = null; toast(ok ? "Geheimen staan (bevestigd) in je kluis" : "Kopiëren lukte niet" + (geheimStaat.fout ? ": " + geheimStaat.fout : " (is de kluis open en alles geladen?)")); render(); }
    else if (a === "geheimWis") {
      if (!confirm("Oude kopie in de Tijdkompas-cloud wissen?\n\nJe koppellinks, seintjes, abonneerlinks, agendalinks en blijvende koppelingen staan dan alleen nog in je kluis (in je eigen map). Tijdkompas leest ze daar op elk apparaat uit.\n\nLet op:\n• Op een apparaat zonder kluis (geen 'Je eigen opslag') werken AI-links en agendalinks dan niet.\n• Een oudere versie van Tijdkompas slaat daarna niets meer op voor dit account; ververs dan die pagina.\n• Vooraf wordt alles in je kluis gecontroleerd; wat er niet bevestigd in staat, blijft in de cloud.\n• Terugzetten kan altijd met 'Terugzetten in de Tijdkompas-cloud'.")) return;
      el.disabled = true; const r = await wisCloudKopie(); geheimTel = null; geheimMag = null; toast(r.tekst); render();
    }
    else if (a === "geheimTerug") { if (!confirm("Je geheimen weer (ook) in de Tijdkompas-cloud zetten, zoals vóór versie 211?")) return; const r = await zetTerugInCloud(); geheimTel = null; geheimMag = null; toast(r.tekst); render(); }
    else if (a === "kluisOverneem") { const n = await neemOver(kluisAgenten()); toast(n ? `${n} ${n === 1 ? "item" : "items"} in de kluis gezet of bijgewerkt` : "Alles stond er al"); }
  } catch (e) { toast("Kluis: " + (e.message || e)); }
}
// ---------- v201 sleutelkluis (v202: standaard zonder wachtwoord, sleutel in de app-opslag van je eigen account) ----------
function kluisBlok() {
  const ag = alleAgenten().filter(a => !a.vanUid), naam = (aid) => ag.find(a => a.aid === aid)?.naam || agentNaam(aid);
  const tijd = (t) => new Date(t).toLocaleString("nl-NL", { dateStyle: "short", timeStyle: "short" });
  const v = kluis.v, g = v?.soort !== "ms";
  const kop = `<h3>🔐 Sleutelkluis <span class="tag">nieuw · test</span></h3>
  <p class="hint">De koppellinks van je AI-agenten en API-sleutels (bijv. voor de automatische AI van Grok of OpenAI), <b>versleuteld in je eigen
    map Tijdkompas</b> (in je browser versleuteld; niets gaat naar de Tijdkompas-cloud). Inloggen met je account is genoeg: de sleutel staat
    ${g ? "in de verborgen app-opslag van je Google-account (alleen Tijdkompas kan erbij)" : "in OneDrive › Apps › Tijdkompas (Microsoft heeft geen verborgen map; de beveiliging is je Microsoft-account)"}
    en wordt per apparaat onthouden. Er gaat niets uit de kluis naar een AI.</p>`;
  if (kluis.status === "beheerder") return `<h3>🔐 Sleutelkluis</h3><div class="paneel beheerderhint">🏢 ${esc(BEHEERDER_UITLEG)} Geheimen van het werk komen nooit in een privé-Drive of -OneDrive.</div>`;
  if (kluis.status === "geenMap") return kop + `<div class="leeg">Zet eerst hierboven bij een account de <b>Map Tijdkompas</b> aan: daar komt de kluis in.</div>`;
  if (kluis.status === "onbekend") return kop + `<div class="hint">Kluis wordt gezocht…</div>`;
  const ww = (knop, actie, tweede, onth = true) => `<div class="kluisform"><input type="password" id="kluisWw" autocomplete="${tweede ? "new-password" : "current-password"}" placeholder="Kluiswachtwoord (min. 12 tekens)">
    ${tweede ? `<input type="password" id="kluisWw2" autocomplete="new-password" placeholder="Nog een keer">` : ""}
    ${onth ? `<label class="hint"><input type="checkbox" id="kluisOnthoud"> Onthoud op dit apparaat</label>` : ""}
    <button class="knop" data-actie="${actie}">${knop}</button></div>`;
  const fout = kluis.fout && kluis.status !== "open" ? `<div class="hint" style="color:var(--oranje)">⚠️ ${esc(kluis.fout)}</div>` : "";
  const nieuwForm = `<div class="kluisform kluisnieuw"><input type="text" id="kluisNaam" placeholder="Naam (bijv. Grok API-sleutel)" maxlength="80">
      <select id="kluisSoort">${Object.entries(KLUISSOORTEN).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select>
      <input type="password" id="kluisWaarde" autocomplete="off" placeholder="Waarde (sleutel, token of link)">
      <select id="kluisVoor"><option value="">Algemeen</option>${ag.map(a => `<option value="${esc(a.aid)}">Hoort bij ${esc(a.naam)}</option>`).join("")}</select>
      <button class="knop" data-actie="kluisErbij">＋ In de kluis</button></div>`;
  if (kluis.status === "toestemming") return kop + `<p class="hint">Tijdkompas mag nog niet in de verborgen app-opslag van ${esc(v?.email || "je account")}. Eén keer toestemming geven is genoeg.</p>
    <button class="knop" data-actie="kluisToestemming">Toestemming geven</button>`;
  if (kluis.status === "sleutelWeg") return kop + fout + `<p class="hint">De sleutel van je kluis staat niet in de app-opslag van ${esc(v?.email || "dit account")}.
    Heb je de map onlangs bij een <b>ander account</b> aangezet? Zet hem dan terug bij het oude account. Anders kun je een nieuwe lege kluis beginnen;
    het oude bestand blijft dan bewaard.</p><button class="knop" data-actie="kluisOpnieuw">Nieuwe lege kluis beginnen</button>`;
  if (kluis.status === "geen") return kop + `<p class="hint">Nog niets in de kluis. Zet er iets in; de kluis gaat dan vanzelf aan, zonder wachtwoord.</p>` + nieuwForm;
  if (kluis.status === "dicht") return kop + fout + `<p class="hint">Je kluis heeft extra beveiliging: geef het kluiswachtwoord.</p>` + ww("Openen", "kluisOpen", false);
  const item = (i) => `<div class="kluisitem" data-kluis="${esc(i.id)}"><div class="ititel">${i.soort === "ailink" ? "🔗" : "🔑"} ${esc(i.naam)}
      <span class="tag">${esc(KLUISSOORTEN[i.soort] || "Anders")}</span>${i.voor ? ` <span class="tag">🤖 ${esc(naam(i.voor))}</span>` : ""}</div>
    <div class="kluisform"><button type="button" class="knop klein" data-actie="kluisKopieer">Kopieer</button>
      <button type="button" class="knop klein" data-actie="kluisVervang">Vervang waarde</button>
      <button type="button" class="knop klein gevaar" data-actie="kluisWeg">Verwijder</button></div>
    <details class="hint"><summary>Logboek</summary>${(i.log || []).slice().reverse().map(l => `<div>${tijd(l.t)} — ${esc(l.tekst)}</div>`).join("")}</details></div>`;
  const metWw = kluis.modus === "wachtwoord";
  return kop + `<div class="kluisform"><span class="tag">🔓 open${metWw ? " · met wachtwoord" : ""}</span>
      <button class="knop klein" data-actie="kluisVernieuw">Opnieuw laden</button>
      ${ag.length ? `<button class="knop klein" data-actie="kluisOverneem" title="Kopie van de koppellink van elke agent en de API-sleutel van de automatische AI in de kluis zetten (reserve)">Koppellinks en API-sleutels overnemen</button>` : ""}
      ${metWw ? `<button class="knop klein" data-actie="kluisDicht">Dichtdoen</button>` : ""}
      <button class="knop klein gevaar" data-actie="kluisVergeet" title="Dichtdoen en de onthouden sleutel van dit apparaat wissen">Vergeet op dit apparaat</button></div>
    <div class="lijst kluislijst">${kluis.items.some(i => i.soort !== "geheim") ? kluis.items.filter(i => i.soort !== "geheim").sort((a, b) => a.naam.localeCompare(b.naam)).map(item).join("") : `<div class="leeg">Nog niets in de kluis.</div>`}</div>
    ${nieuwForm}
    ${geheimenBlok()}
    <details class="kluisextra"><summary>Extra beveiliging${metWw ? " (aan)" : ""}</summary>
      <p class="hint">${metWw ? "Je kluis opent alleen met je kluiswachtwoord. Wachtwoord wijzigen kan hieronder; weghalen zet de kluis terug op 'inloggen is genoeg'."
        : `Standaard is inloggen met ${g ? "je Google-account" : "je Microsoft-account"} genoeg. Wie dat account overneemt, kan dus ook de kluis openen.
           Met een kluiswachtwoord niet meer, maar dan moet je het op elk nieuw apparaat intypen, en wachtwoord kwijt = kluis kwijt.`}</p>
      ${ww(metWw ? "Wachtwoord wijzigen" : "Kluiswachtwoord instellen", "kluisWwZet", true)}
      ${metWw ? `<button class="knop klein" data-actie="kluisWwWeg">Wachtwoord weghalen</button>` : ""}</details>`;
}
// ---------- v212 koppelen fase 2/3: hoofdopslag van je profiel, toegang tot de opslag van je andere account, wachtrij ----------
let profielControle = null;
const VERHUISSTAP = { kopie: "kopie van je gegevens", kluis: "sleutelkluis", lijsten: "schil-lijsten", bron: "je map als bron (test)", overige: "herstelpunten en andere bestanden",
  bestanden: "bestanden bij je taken", controle: "volledigheidscontrole op de nieuwe plek", klaar: "klaar" };
const hoofdGekozen = () => { try { return isHoofdHier() && !!hoofdopslag()?.gekozen; } catch { return false; } };
function profielBlok() {
  if (!profielMag()) return `<h3>🗄️ Hoofdopslag van je profiel</h3><div class="paneel beheerderhint">🏢 ${esc(BEHEERDER_UITLEG)} Werkgegevens gaan niet naar een privé-Drive of -OneDrive.</div>`;
  const h = hoofdopslag(), hoofdHier = isHoofdHier(), opties = opslagOpties(), wie = (uid) => uid === sessie.ik ? "dit account" : emailVan(uid) || "gelinkt account";
  const dienst = (m) => m.soort === "ms" ? "OneDrive" : "Google Drive";
  const tijd = (t) => t ? new Date(t).toLocaleString("nl-NL", { dateStyle: "short", timeStyle: "short" }) : "";
  const knopToegang = (m) => `<button type="button" class="knop klein prim" data-actie="profielToegang" data-w="${esc(m.id)}">Toestemming geven voor ${esc(m.email)}</button>`;
  const stand = (m) => { const t = toegangStand(m); return t === "eigen" ? `<span class="tag">✓ gekoppeld op dit apparaat</span>` : t === "ok" ? `<span class="tag">✓ toegang op dit apparaat</span>` : `<span class="tag" style="color:var(--oranje)">nog geen toegang hier</span>`; };
  const rij = (m) => { const is = h?.id === m.id;
    return `<div class="accrij"><div class="ibody"><div class="ititel">${is ? "⭐ " : ""}${esc(m.email)} <span class="tag">${dienst(m)}</span>${is ? ` <span class="tag">hoofdopslag</span>` : ""}</div>
      <div class="imeta">van ${esc(wie(m.uid))} · ${stand(m)}</div></div>
      ${is || !hoofdHier ? "" : toegangStand(m) === "nodig" ? knopToegang(m) : `<button type="button" class="knop klein" data-actie="profielKies" data-w="${esc(m.id)}">Maak hoofdopslag</button>`}</div>`; };
  const nodig = toegangNodig();
  const famRij = ([uid, f]) => `<div class="hint">${f.status === "open" ? "✅" : "⚠️"} Kluis van ${esc(emailVan(uid) || "gelinkt account")}: ${f.status === "open" ? `leesbaar (${f.n} ${f.n === 1 ? "geheim" : "geheimen"} van Tijdkompas)` : f.status === "geen" ? "nog geen kluis" : f.status === "geenPlek" ? "nog geen kluis bekend" : f.status === "toegang" ? "geef hieronder toestemming" : f.status === "dicht" ? "heeft een kluiswachtwoord" : esc(f.fout || f.status)}</div>
    ${f.status === "dicht" ? `<div class="kluisform" data-fam="${esc(uid)}"><input type="password" id="famWw" autocomplete="off" placeholder="Kluiswachtwoord van ${esc(emailVan(uid))}"><button class="knop klein" data-actie="profielFamWw" data-w="${esc(uid)}">Openen</button></div>` : ""}`;
  const st = { klaar: "⏳ staat klaar", bezig: "🔄 bezig", gelukt: "✅ gelukt", mislukt: "⚠️ mislukt" };
  const items = wachtrij.items.slice(0, 15);
  if (profielControle === null && geheimStaat.bevestigd.size && cloud.familie.length > 1) { profielControle = { per: [] }; familieControle().then(c => { profielControle = c; render(); }); }
  return `<h3>🗄️ Hoofdopslag van je profiel <span class="tag">nieuw · test</span></h3>
  <p class="hint">Je profiel is je hoofdaccount plus je gelinkte accounts (bijv. privé en werk). De <b>hoofdopslag</b> is de map Tijdkompas in één Drive of OneDrive
    waar Tijdkompas de kopie van je hele profiel en de sleutelkluis van je hoofdaccount bewaart. Je gelinkte accounts schrijven daar hun eigen kopie bij
    (eigen bestandsnaam) en lezen er de kluis, zodat ze je AI-agenten kunnen blijven gebruiken. <b>Wisselen</b> kan alleen met je hoofdaccount:
    Tijdkompas zet eerst <b>alles</b> op de nieuwe plek (kopie, kluis, schil-lijsten, bestanden bij je taken, herstelpunten…) en controleert het; pas dan wisselt het.
    Daarna schrijft Tijdkompas alleen nog in de hoofdopslag, ook van Google Drive naar OneDrive en terug. Op de oude plek wordt niets gewist (er komt alleen een briefje bij).</p>
  <div class="paneel">${h ? `Hoofdopslag nu: <b>${esc(h.email)}</b> (${dienst(h)})${h.gekozen ? ` · gekozen ${esc(tijd(h.sinds))}` : " · standaard: waar de kluis van je hoofdaccount staat"}` : "Nog geen hoofdopslag: zet bij je hoofdaccount eerst 'Je eigen opslag' aan."}</div>
  ${verhuisStand.bezig ? `<div class="paneel verhuisstand">🔄 <b>Verhuizen naar ${esc(verhuisStand.naar?.email || "")}</b>: ${esc(VERHUISSTAP[verhuisStand.stap] || verhuisStand.stap)}${verhuisStand.n ? ` (${verhuisStand.i}/${verhuisStand.n}${verhuisStand.naam ? `: ${esc(verhuisStand.naam)}` : ""})` : ""}…
      <div class="hint">Laat dit tabblad open. Op de oude plek verandert niets; pas als alles op de nieuwe plek gecontroleerd is, wisselt Tijdkompas.</div></div>`
    : verhuisStand.fout ? `<div class="paneel waarschuwing verhuisstand">⚠️ <b>Verhuizen naar ${esc(verhuisStand.naar?.email || "de nieuwe plek")} is niet afgemaakt</b> (${esc(tijd(verhuisStand.t))}): ${esc(verhuisStand.fout)}
      <div class="hint">Er is niets omgezet: je hoofdopslag is nog ${esc(h?.email || "de oude plek")}. Wat al op de nieuwe plek staat blijft daar; probeer het opnieuw met 'Maak hoofdopslag', dan gaat Tijdkompas verder waar het bleef.</div>
      <button type="button" class="knop klein" data-actie="profielVerhuisWeg">Melding weghalen</button></div>` : ""}
  ${opties.length ? `<div class="lijst">${opties.map(rij).join("")}</div>` : ""}
  ${!hoofdHier ? `<p class="hint">De hoofdopslag kies je met je hoofdaccount (${esc(emailVan(cloud.hoofdUid) || "")}).</p>` : ""}
  ${nodig.length ? `<div class="paneel"><b>Eén keer toestemming nodig</b> op dit apparaat, voor ${nodig.map(m => esc(m.email)).join(" en ")}:
      Tijdkompas krijgt dan alleen de map Tijdkompas en de verborgen app-opslag van dat account (niet je andere bestanden). Kies in het venster dat account.
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${nodig.map(knopToegang).join("")}</div>
      ${nodig.map(m => toegangStaat.fout[m.id] ? `<div class="hint" style="color:var(--oranje)">⚠️ ${esc(toegangStaat.fout[m.id])}</div>` : "").join("")}</div>` : ""}
  ${[...famKluis].map(famRij).join("")}
  ${profielControle?.per?.length ? `<div class="hint">Kunnen je gelinkte accounts jouw kluis lezen? ${profielControle.per.map(p => `${p.ok ? "✅" : "⚠️"} ${esc(p.email)}${p.ok ? "" : ` (${esc(p.reden)})`}`).join(" · ")}</div>` : ""}
  ${items.length ? `<details class="kluisextra" open><summary>Wachtrij: schrijven naar ${esc(h?.email || "de hoofdopslag")} (${wachtrij.items.filter(i => i.status !== "gelukt").length} open)</summary>
    <div class="lijst">${items.map(i => `<div class="accrij"><div class="ibody"><div class="ititel">${st[i.status] || esc(i.status)} · ${esc(i.wat)}</div>
      <div class="imeta">${esc(i.naam)} → ${esc(i.doel?.email || "")} · ${esc(tijd(i.gelukt || i.t))}${i.reden ? ` · <span style="color:var(--oranje)">${esc(i.reden)}</span>` : ""}</div></div></div>`).join("")}</div>
    <div class="kluisform"><button class="knop klein" data-actie="profielRijNu" ${wachtrij.bezig ? "disabled" : ""}>${wachtrij.bezig ? "Bezig…" : "Nu opnieuw proberen"}</button>
      <button class="knop klein" data-actie="profielRijLeeg">Gelukte weghalen</button></div></details>` : ""}
  ${opties.some(m => toegangStand(m) === "ok") ? `<details class="kluisextra"><summary>Toegang op dit apparaat intrekken</summary>${opties.filter(m => toegangStand(m) === "ok").map(m => `<button class="knop klein gevaar" data-actie="profielIntrekken" data-w="${esc(m.id)}">${esc(m.email)}</button>`).join(" ")}
    <p class="hint">Haalt alleen de toegang op dit apparaat weg. Helemaal intrekken: in je Google-account (myaccount.google.com/permissions) of bij Microsoft.</p></details>` : ""}`;
}
async function profielActie(a, el) {
  const id = el.dataset.w, m = [...opslagOpties(), ...toegangNodig()].find(x => x.id === id);
  try {
    if (a === "profielToegang" && m) {
      // v228: koppelen staat uit in je cookie-instellingen → het venster; na activeren opnieuw
      if (!koppelCookies(m.soort === "ms" ? "koppel-microsoft" : "koppel-google", m.soort, () => profielActie(a, el))) return;
      await geefToegang(m, { blijvend: blijvendKan && m.soort === "google" }); toast(`Toegang tot ${m.email} ✓`); }
    else if (a === "profielKies" && m) {
      if (!confirm(`${m.email} (${m.soort === "ms" ? "OneDrive" : "Google Drive"}) de hoofdopslag van je profiel maken?\n\nTijdkompas zet eerst alles op die plek: de kopie van je gegevens, je sleutelkluis, je schil-lijsten, de bestanden bij je taken, je herstelpunten en de andere bestanden uit je map. Elk stuk wordt teruggelezen en gecontroleerd. Pas dan wisselt het.\n\nOp de oude plek wordt niets gewist; daar komt alleen een briefje Tijdkompas-verhuisd.txt. Mislukt er onderweg iets, dan verandert er niets en kun je het later opnieuw proberen.`)) return;
      el.disabled = true; const r = await kiesHoofdopslag(m); toast("Hoofdopslag gewisseld ✓"); alert(r.map(x => "• " + x).join("\n"));
    }
    else if (a === "profielVerhuisWeg") verhuisVergeet();
    else if (a === "profielRijNu") await verwerkRij({ nu: true });
    else if (a === "profielRijLeeg") rijOpruimen();
    else if (a === "profielIntrekken" && m) { if (confirm(`Toegang tot ${m.email} op dit apparaat weghalen?`)) trekToegangIn(m.id); }
    else if (a === "profielFamWw") { await famKluisWachtwoord(id, document.querySelector("#famWw")?.value || ""); toast("Kluis open ✓"); }
  } catch (e) { if (!cookieFout(e, m?.soort, () => profielActie(a, el))) toast("⚠️ Hoofdopslag: " + (e.message || e)); }
  profielControle = null;
}
opProfiel(() => { profielControle = null; if (location.hash.startsWith("#instellingen") && !document.activeElement?.matches?.("input,select,textarea")) render(); });

// v211: geheimen van Tijdkompas zelf (uit je gebruikersdocument) naar de kluis, en de oude kopie in de cloud wissen (na akkoord)
let geheimTel = null, geheimMag = null;
function geheimenBlok() {
  if (!ingelogd()) return "";
  if (geheimTel === null) { geheimTel = -1; nietBevestigd(d()).then(l => { geheimTel = l.length; render(); }); wissenMag().then(m => { geheimMag = m; render(); }); }
  const n = geheimStaat.bevestigd.size, open = geheimTel > 0 ? geheimTel : 0, mist = ontbrekend(d());
  const tekst = geheimStaat.actief
    ? `<p>✅ <b>De oude kopie in de Tijdkompas-cloud is gewist.</b> Je koppellinks, seintjes, abonneerlinks, agendalinks en blijvende koppelingen staan alleen nog in je kluis (${n}).</p>`
    : `<p>${n} ${n === 1 ? "geheim staat" : "geheimen staan"} als kopie in je kluis${open ? `, ${open} nog niet` : ""}. Ze staan daarnaast ook nog in de Tijdkompas-cloud (zoals altijd).</p>`;
  return `<details class="kluisextra geheimen" ${geheimStaat.open ? "open" : ""}><summary>🗝️ Geheimen van Tijdkompas zelf${geheimStaat.actief ? " (alleen in je kluis)" : ""}</summary>
    <p class="hint">Tijdkompas bewaart een paar geheimen voor je: de koppellinks van je AI-agenten en hun seintje, je abonneerlinks, de adressen van geabonneerde agenda's en de vernieuwsleutel van een blijvende Google-koppeling. Tot nu toe staan die (beveiligd) in de Tijdkompas-cloud. Ze gaan vanzelf ook als kopie in je kluis; daarna kun je de kopie in de cloud laten wissen.</p>
    ${tekst}
    ${geheimStaat.fout ? `<div class="hint" style="color:var(--oranje)">⚠️ ${esc(geheimStaat.fout)}</div>` : ""}
    ${mist.length ? `<div class="hint" style="color:var(--oranje)">⚠️ Op dit apparaat ontbreken: ${esc(mist.join(", "))}. Open de kluis om ze te gebruiken.</div>` : ""}
    <div class="kluisform"><button class="knop klein" data-actie="geheimKopieer" ${geheimStaat.bezig ? "disabled" : ""}>${geheimStaat.bezig ? "Bezig…" : "Naar je kluis kopiëren"}</button>
    ${geheimStaat.actief ? `<button class="knop klein" data-actie="geheimTerug">Terugzetten in de Tijdkompas-cloud</button>`
      : `<button class="knop klein gevaar" data-actie="geheimWis" ${geheimMag?.mag ? "" : "disabled"}>Oude kopie in de Tijdkompas-cloud wissen</button>`}</div>
    ${!geheimStaat.actief && geheimMag && !geheimMag.mag ? `<p class="hint">Wissen kan nog niet: ${esc(geheimMag.waarom)}</p>` : ""}
  </details>`;
}
opGeheimen(() => { geheimTel = null; if (location.hash.startsWith("#instellingen") && !document.activeElement?.matches?.("input,select,textarea")) render(); });
document.addEventListener("toggle", (e) => { if (e.target?.matches?.("details.geheimen")) geheimStaat.open = e.target.open; }, true);
/** Agenten met hun koppellinks en (uit het seintje) de API-sleutel van de automatische AI, voor 'overnemen' in de kluis */
function kluisAgenten() {
  return alleAgenten().filter(a => !a.vanUid).map(t => {
    let apisleutel = ""; try { const u = new URL(t.sein || ""); if (u.pathname.endsWith("/auto")) apisleutel = u.searchParams.get("sleutel") || ""; } catch {}
    return { aid: t.aid, naam: t.naam, link: aiUrl(t.id), bus: busUrl(t.id), apisleutel };
  });
}

// v194 schil-lijst: per account met map: welke lijsten "in je eigen opslag wonen" en er één bij maken
// v225: de schil-lijsten staan in je hoofdmap, los van de dienst van de takenlijst (Google Taken of To Do, van welk account ook)
function schilLijstDeel(v) {
  const st = schilLijst.stand[v.id] || {}, f = schilLijst.fout[v.id], mijn = schilLijsten();
  const tijd = (t) => new Date(t).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  const kan = d().overzichten.filter(o => !mijn.some(x => x.lijstId === o.id) && bronVan(o.id) && !kanSchilLijst(o.id));
  const rij = (x) => { const o = overzicht(x.lijstId), tl = d().takenlijsten?.[bronVan(x.lijstId)];
    return `<div class="schillijst" data-lijst="${esc(x.lijstId)}">🛡 <b>${esc(o ? `${o.icoon || ""} ${o.naam}` : x.naam)}</b>
      <span class="hint">${tl ? `↔ ${tl.accountSoort === "ms" ? "To Do" : "Google Taken"}${tl.naam ? ` „${esc(tl.naam)}”` : ""}` : "niet gekoppeld aan een takenlijst"}${!o ? " · niet actief op dit apparaat" : ""}</span>
      <button class="knop klein" data-actie="schilLijstStop" title="Geen schil-lijst meer: haalt de lijst uit het bestand in je map; in Tijdkompas en de cloud verandert niets">Stoppen</button></div>`; };
  return `<div class="schillijsten"><div class="hint"><b>Schil-lijst</b>: een lijst die in je eigen opslag woont — taken in Google Taken of To Do,
    de rest (matrix, duur, streefdatum, wie, AI…) in deze map, los van de dienst: verhuist de lijst van Google Taken naar To Do (of andersom), dan gaat er niets verloren.
    Je map is de bron: botst er iets, dan wint je map en bewaart Tijdkompas de andere versie
    in je map onder „conflicten”. De Tijdkompas-cloud wordt parallel bijgewerkt als reserve; er wordt nooit iets gewist.</div>
    ${mijn.map(rij).join("")}
    ${mijn.length ? `<div class="imeta">${schilLijst.bezig ? "afstemmen…" : f ? `<span style="color:var(--oranje)">⚠️ ${esc(f)}</span>`
      : st.t ? `${st.gecontroleerd === false ? "⚠️ niet gecontroleerd" : "✓ gecontroleerd"} · ${tijd(st.t)} · ${st.tellers?.items ?? 0} taken/projecten in je map · ${st.verschil ? `<span style="color:var(--oranje)">${st.verschil} verschillen met Tijdkompas</span>` : "geen verschil met Tijdkompas"}${st.overgenomen ? ` · ${st.overgenomen} overgenomen uit je map` : ""}${st.conflicten ? ` · <span title="Bij een botsing won je map; de versie van hier staat in tijdkompas-lijsten.json onder conflicten">${st.conflicten} ${st.conflicten === 1 ? "botsing" : "botsingen"} bewaard</span>` : ""}` : "nog niet afgestemd op dit apparaat"}</div>` : ""}
    ${kan.length ? `<div class="schilnieuw"><select aria-label="Lijst die schil-lijst wordt">${kan.map(o => `<option value="${esc(o.id)}">${esc(o.icoon || "")} ${esc(o.naam)}</option>`).join("")}</select>
      <button class="knop klein" data-actie="schilLijstMaak" ${schilLijst.bezig ? "disabled" : ""}>🛡 Maak schil-lijst</button></div>`
      : mijn.length ? "" : `<div class="hint">Koppel eerst een lijst aan een takenlijst van Google Taken of To Do (Instellingen → Lijsten → Takenlijst), dan kun je hem hier schil-lijst maken.</div>`}
  </div>`;
}

// ---------- waar ingeplande blokken standaard komen ----------
function agendaDoelBlok() {
  const inst = d().instellingen, w = inst.agendaDoel || "taak";
  return `<h3>Ingeplande blokken in je agenda</h3>
  <div class="paneel" style="display:flex;flex-direction:column;gap:8px">
    ${Object.entries(AGENDA_STANDAARD).map(([k, n]) => `<label class="schakel"><input type="radio" name="agendaDoel" value="${k}" ${w === k ? "checked" : ""}> ${n}</label>
      ${k === "taak" ? `<span class="hint" style="margin:-4px 0 0 26px">Een taak uit Google Taken komt in de Google Agenda van dat account, een taak uit Microsoft To Do in de Outlook-agenda van dat account. Andere taken: de agenda die bij de lijst staat.</span>` : ""}
      ${k === "vast" ? `<select name="vasteAgenda" style="margin-left:26px;max-width:calc(100% - 26px)" ${w === "vast" ? "" : "disabled"}>${doelAgendaOpties(inst.vasteAgenda || "")}</select>` : ""}`).join("")}
    <span class="hint">Bij het zelf inplannen van een taak (📅) en bij een blok in de agenda kun je per keer een andere agenda kiezen.</span>
  </div>`;
}

// ---------- abonneer-link (.ics) voor je werkagenda ----------
function feedBlok() {
  const feeds = d().feeds || [];
  const keuze = d().overzichten.filter(o => !o.opslag && !o.slot);
  const wanneer = (iso) => iso ? new Date(iso).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const rij = (f) => {
    const st = feedStand.get(f.id) || {}, n = feedBlokken(f).length;
    return `<div class="paneel feedrij" data-feed="${esc(f.id)}">
      <label class="veld">Naam van de agenda<input type="text" data-feedveld="naam" value="${esc(f.naam)}" maxlength="100"></label>
      <div class="feedurl"><input type="text" readonly value="${esc(feedUrl(f.id))}" aria-label="Abonneer-link" data-feedurl>
        <button type="button" class="knop klein prim" data-actie="feedKopie">📋 Kopiëren</button></div>
      <div><div class="hint" style="margin-bottom:4px">Welke lijsten erin staan</div><div class="chips feedlijsten">${keuze.map(o =>
        `<label class="schakel"><input type="checkbox" data-feedlijst="${o.id}" ${(f.lijsten || []).includes(o.id) ? "checked" : ""}> ${esc(o.icoon)} ${esc(o.naam)}</label>`).join("")}</div></div>
      <label class="schakel"><input type="checkbox" data-feedopt="titels" ${f.titels !== false ? "checked" : ""}> Namen van de taken meesturen (anders staat er alleen „Werkblok”)</label>
      <label class="schakel"><input type="checkbox" data-feedopt="reis" ${f.reis ? "checked" : ""}> Reistijd meesturen</label>
      <div class="hint">${n} ${n === 1 ? "blok" : "blokken"} (vanaf twee weken terug)${st.fout ? "" : st.bijgewerkt ? ` · ✓ link bijgewerkt ${esc(wanneer(st.bijgewerkt))}` : " · nog niet gevuld"}</div>
      ${st.fout ? `<div class="waarsch" style="margin:0"><b>Deze link werkt nog niet.</b> ${esc(st.fout)}</div>` : ""}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop klein" data-actie="feedNieuw" title="Maak een nieuwe link; de oude werkt daarna niet meer">🔄 Nieuwe link</button>
        <button type="button" class="knop klein" data-actie="feedTest" title="Kijk of Outlook deze link kan lezen">🔍 Link testen</button>
        <button type="button" class="knop klein gevaar" data-actie="feedIntrekken">Link intrekken</button></div>
      ${st.test ? `<div class="${st.test.ok ? "hint" : "waarsch"}" style="margin:0">${st.test.html}</div>` : ""}
    </div>`;
  };
  return `<h3>📡 Abonneer-link voor je werkagenda</h3>
  <p class="hint">Een link (.ics, alleen lezen) met je ingeplande blokken, zodat ze in je werkagenda staan. Zo zet je hem erin:</p>
  <ol class="hint" style="margin:0 0 8px 18px;padding:0">
    <li>Klik hieronder op <b>＋ Link maken</b> (of gebruik je bestaande link), kies de lijsten en klik op <b>📋 Kopiëren</b>.</li>
    <li>Klik op <b>🔍 Link testen</b>: staat er ✓, dan kan Outlook hem lezen.</li>
    <li>Outlook op het web (outlook.office.com): <b>Agenda</b> → <b>Agenda toevoegen</b> → <b>Abonneren vanaf het web</b> → plak de link → naam → <b>Importeren</b>.
      Outlook voor Windows: <b>Agenda toevoegen</b> → <b>Van internet</b>. Outlook haalt hem daarna zelf een paar keer per dag op; Copilot is niet nodig.</li>
  </ol>
  <p class="hint">
    Alle blokken staan op <b>vrij</b>, zodat ze collega's niet blokkeren en Tijdkompas ze bij het ophalen niet als bezet ziet. De link wordt bijgewerkt zodra je iets wijzigt (op een apparaat waar je bent ingelogd).
    Wie de link heeft, kan hem lezen: deel hem alleen met je eigen agenda of Copilot. Uitgelekt? Maak een nieuwe link.
    Werkt de test niet? Dan zegt hij welke van de twee eenmalige stappen nog nodig is (SETUP.md D4).</p>
  ${!ingelogd() ? `<div class="hint">Log in om een link te maken: de link haalt je planning uit de Tijdkompas-cloud.</div>`
    : `${feeds.map(rij).join("")}<div style="margin-top:8px"><button type="button" class="knop" data-actie="feedBij">＋ Link maken</button></div>`}`;
}
/** Kijkt van buitenaf (zoals Outlook) of de abonneer-link werkt, en zegt welke eenmalige stap nog ontbreekt */
async function testFeed(f) {
  const REGELS = "https://console.firebase.google.com/project/brennycc86-apps/firestore/databases/-default-/rules";
  const regelsStap = `<b>Stap 1 – Firebase-regels:</b> open <a href="${REGELS}" target="_blank" rel="noopener">de regels in Firebase</a>, selecteer alles en vervang het door de inhoud van
    <a href="https://github.com/brennyc86/tijdkompas/blob/main/firestore.rules" target="_blank" rel="noopener">firestore.rules</a> → <b>Publish</b>.`;
  const werkerStap = `<b>Stap 2 – doorgeefluik:</b> dash.cloudflare.com → <b>Workers &amp; Pages</b> → <b>tijdkompas-agenda</b> → <b>Edit code</b> → alles vervangen door
    <a href="https://github.com/brennyc86/tijdkompas/blob/main/worker/agenda-doorgeef.js" target="_blank" rel="noopener">agenda-doorgeef.js</a> → <b>Deploy</b>.`;
  // 1. Kan iemand zonder inlog (het doorgeefluik) het document lezen? Dat bepalen de Firebase-regels.
  let regels = "?";
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents/feeds/${encodeURIComponent(f.id)}?mask.fieldPaths=hash`, { cache: "no-store" });
    regels = r.status === 403 ? "dicht" : r.ok ? "gevuld" : r.status === 404 ? "leeg" : "?";
  } catch {}
  // 2. Geeft het doorgeefluik de agenda door? (de oude code kent /feed/ niet en zegt "Geen geldige agendalink")
  let werker = "?", aantal = 0;
  try {
    const r = await fetch(feedUrl(f.id), { cache: "no-store" }), t = await r.text();
    if (/Geen geldige agendalink/i.test(t)) werker = "oud";
    else if (r.ok && t.startsWith("BEGIN:VCALENDAR")) { werker = "ok"; aantal = (t.match(/BEGIN:VEVENT/g) || []).length; }
    else if (r.status === 404 || r.headers.get("X-Tijdkompas-Feed")) werker = "nieuw";
  } catch { werker = "onbereikbaar"; }
  if (werker === "ok") return { ok: true, html: `✓ <b>De link werkt</b>: ${aantal} ${aantal === 1 ? "blok" : "blokken"}. Plak hem in Outlook (Agenda toevoegen → Abonneren vanaf het web).` };
  const nodig = [];
  if (regels === "dicht") nodig.push(regelsStap);
  if (werker === "oud") nodig.push(werkerStap);
  if (nodig.length) return { ok: false, html: `<b>De link werkt nog niet.</b> Nog te doen (eenmalig, ± 5 minuten):<br>${nodig.join("<br>")}<br>Klik daarna opnieuw op <b>🔍 Link testen</b>.` };
  if (regels === "leeg" || werker === "nieuw") {
    const fout = feedStand.get(f.id)?.fout;
    return { ok: false, html: `<b>Het doorgeefluik en de regels staan goed, maar de link is nog niet gevuld.</b> ${fout ? "Firebase zei: " + esc(fout) + ". " : ""}Wijzig iets in je planning of klik op 🔄 Nieuwe link, en test opnieuw.` };
  }
  return { ok: false, html: `<b>Kon de link niet controleren</b> (geen verbinding met ${werker === "onbereikbaar" ? "het doorgeefluik" : "Firebase"}?). Open de link eens in je browser: zie je <i>BEGIN:VCALENDAR</i>, dan werkt hij. Zie je „Geen geldige agendalink”, doe dan:<br>${werkerStap}` };
}
function aiOpdracht(t) {
  return `Je bent mijn AI-agent "${t.naam}" en krijgt toegang tot de taken die ik in Tijdkompas aan jou geef: ${aiUrl(t.id)}
Lees eerst hoe het werkt: https://tijdkompas.nl/ai.md
Haal daarna die link op (GET, JSON). Daar staan de taken die ik aan jou geef, met uitleg hoe je terugmeldt.
Werk ze één voor één af. Knip ze waar nodig op in je eigen deeltaken en meld je voortgang via POST naar dezelfde link.
Klaar met een taak? Zet hem op "beoordelen" met een korte toelichting van wat je deed en waar het resultaat staat; ik keur hem goed of stuur hem terug met een opmerking.
Vink nooit zelf iets af en houd deze link geheim.`;
}
/** Waar heeft deze AI toegang toe (GitHub, websites, …)? Zo weten AI's van elkaar wie waarbij kan. */
const AI_PLATFORMS = ["GitHub", "brendan.koster.cc", "autiuit.nl"];
function aiToegangKeuze(t) {
  const alle = [...new Set([...AI_PLATFORMS, ...alleAgenten().flatMap(a => a.toegang || [])])], heeft = new Set(t.toegang || []);
  return `<fieldset class="veld aitoegangen"><legend>Toegang van deze AI <small class="hint">(waar kan ${esc(t.naam)} bij? Andere AI's zien dit, zodat ze weten wie iets kan oppakken)</small></legend>
    <div class="chips">${alle.map(p => `<label class="chip"><input type="checkbox" data-aiveld="toegang" data-wat="${esc(p)}"${heeft.has(p) ? " checked" : ""}> ${esc(p)}</label>`).join("")}</div>
    <input type="text" data-aiveld="toegangnieuw" placeholder="Andere toegang toevoegen, bijv. Google Drive of de Cloudflare-worker (Enter)" maxlength="60"></fieldset>`;
}
/** v181: hoe kijkt deze agent in Tijdkompas — luistert hij mee (seintje, draait altijd) of kijkt hij op vaste momenten? */
function aiAanhaakKeuze(t) {
  const a = aanhaakVan(t), mom = a?.wijze === "momenten", nm = esc(t.naam), naam = "ah-" + esc(t.aid);
  const wanneer = (iso) => iso ? new Date(iso).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const voorbeeld = mom && a.regels.length ? volgendeMomenten(a.regels, Date.now(), 4).map(x => kortMoment(x)) : [];
  return `<fieldset class="veld aiaanhaak"><legend>Hoe kijkt ${nm} in Tijdkompas? <small class="hint">(zo weet Tijdkompas wanneer ${nm} weer kijkt en of hij achterloopt)</small></legend>
    <label class="radio"><input type="radio" name="${naam}" data-aiveld="wijze" value="luisteraar"${mom ? "" : " checked"}> 👂 Luistert mee <small class="hint">(seintje, of draait altijd — zoals Claude Code)</small></label>
    <label class="radio"><input type="radio" name="${naam}" data-aiveld="wijze" value="momenten"${mom ? " checked" : ""}> ⏰ Kijkt op vaste momenten <small class="hint">(bijv. een geplande taak, zoals bij Grok)</small></label>
    ${mom ? `<label class="veld">Momenten <small class="hint">(Nederlandse tijd; regels met ; ertussen. Bijv. <code>ma-vr 08:00, 17:00-23:00 elk uur; za-zo 09:00-23:00 elk uur</code> of <code>dagelijks 08:00, 20:00</code>)</small>
        <input type="text" data-aiveld="schema" value="${esc(a.schema || "")}" maxlength="300" placeholder="ma-vr 08:00, 17:00-23:00 elk uur; za-zo 09:00-23:00 elk uur" spellcheck="false"></label>
      <label class="veld">Marge <small class="hint">(minuten na een moment voordat Tijdkompas zegt dat ${nm} achterloopt)</small><input type="number" min="0" max="240" step="5" data-aiveld="marge" value="${a.marge ?? MARGE}" style="max-width:110px"></label>
      ${a.fout ? `<div class="waarsch" style="margin:0">Dit schema klopt niet: ${esc(a.fout)}</div>` : voorbeeld.length ? `<div class="hint">Volgende checks: <b>${voorbeeld.map(esc).join("</b>, <b>")}</b></div>` : ""}`
    : `<label class="veld">Reageert normaal binnen <small class="hint">(minuten; reageert de agent langer niet op een nieuwe taak of jouw antwoord, dan zie je dat bovenaan Vandaag — misschien is hij vastgelopen)</small><input type="number" min="2" max="1440" step="1" data-aiveld="reactie" value="${t.reactie || 5}" style="max-width:110px"></label>`}
    <div class="hint">${a?.door === "ai" ? `Zo doorgegeven door ${nm} zelf (${esc(wanneer(a.t))}). ` : ""}${nm} kan dit ook zelf doorgeven via de AI-link (veld <code>aanhaak</code>, zie <a href="ai.md" target="_blank" rel="noopener">ai.md</a> §7); wat het laatst binnenkomt, geldt.</div></fieldset>`;
}
function aiToegangBlok() {
  const lijst = d().aiToegang || [];
  const vanAgent = (aid) => [...d().projecten, ...d().taken].filter(x => x.ai?.aan && x.ai.agent === aid && x.status !== "klaar");
  const wanneer = (iso) => iso ? new Date(iso).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const rij = (t) => { const st = aiStand.get(t.id) || {}, n = vanAgent(t.aid), bo = n.filter(x => aiStatus(x) === "beoordelen").length;
    return `<div class="paneel feedrij" data-aitoegang="${esc(t.id)}"><div class="ainaamkop">${aiLogo(t.naam, 22)} <b>${esc(t.naam)}</b></div>
      <label class="veld">Naam van de agent <small class="hint">(bijv. Claude, ChatGPT, Copilot — zo kies je hem bij een taak)</small><input type="text" data-aiveld="naam" value="${esc(t.naam)}" maxlength="100"></label>
      ${aiToegangKeuze(t)}
      ${aiAanhaakKeuze(t)}
      <div class="feedurl"><input type="text" readonly value="${esc(aiUrl(t.id))}" aria-label="AI-link" data-aiurl>
        <button type="button" class="knop klein" data-actie="aiKopieLink">📋 Link</button>
        <button type="button" class="knop klein prim" data-actie="aiKopieOpdracht" title="Link plus uitleg, om in een chat met je AI te plakken">📋 Opdracht voor je AI</button></div>
      <div class="feedurl" title="Zelfde agent, zelfde taken — maar in de database en bij Cloudflare staat alles versleuteld; alleen jij en de agent kunnen het lezen">
        <input type="text" readonly value="${esc(busUrl(t.id))}" aria-label="Versleutelde AI-link (brievenbus)">
        <span class="hint">🔒 versleutelde link <span class="tag">test</span>${busFout.get(t.id) ? ` · <span style="color:var(--oranje)">${esc(busFout.get(t.id))}</span>` : ""}</span></div>
      ${(() => { const au = aiAutoInfo(t);
        const AINAAM = { gemini: "Gemini", openai: "OpenAI (ChatGPT)", openrouter: "OpenRouter", grok: "Grok" }, SLEUTELURL = { gemini: "https://aistudio.google.com/apikey", openai: "https://platform.openai.com/api-keys", grok: "https://console.x.ai" };
        if (au) return `<div class="paneel aiauto"><b>⚡ ${esc(t.naam)} antwoordt automatisch via ${esc(AINAAM[au.ai] || au.ai)}</b>
          <div class="hint">Bij een nieuwe taak, jouw antwoord of een teruggestuurde taak roept het doorgeefluik ${esc(AINAAM[au.ai] || au.ai)} aan (max. 30 keer per dag). Sleutel: ${au.sleutel ? `je eigen (…${esc(au.sleutel.slice(-4))})` : "<b>nog geen — plak hieronder je eigen sleutel</b>"}.${au.ai === "openai" ? " Let op: OpenAI rekent per gebruik (geen gratis tegoed)." : ""}</div>
          <label class="veld">${au.sleutel ? "Andere API-sleutel" : "Eigen API-sleutel"} <small class="hint">(uit <a href="${SLEUTELURL[au.ai] || SLEUTELURL.gemini}" target="_blank" rel="noopener">${(SLEUTELURL[au.ai] || SLEUTELURL.gemini).replace("https://", "")}</a>${au.ai === "gemini" ? "; zonder betaling gratis, maar dan mag Google je invoer gebruiken om te verbeteren" : ""})</small>
            <input type="password" data-aiveld="aisleutel" placeholder="Plak hier je sleutel (${au.ai === "openai" ? "sk-…" : au.ai === "grok" ? "xai-…" : "AIza…"})" autocomplete="off" spellcheck="false" maxlength="200"></label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop klein prim" data-actie="aiAutoNu" title="Laat ${esc(t.naam)} nu meteen kijken of er iets voor hem is, en zie wat hij terugzegt">▶ Nu proberen</button><button type="button" class="knop klein" data-actie="aiAutoUit">Automatisch uitzetten</button></div>
          ${aiStand.get(t.id)?.auto ? `<div class="${aiStand.get(t.id).auto.ok ? "hint" : "waarsch"}" style="margin:0">${aiStand.get(t.id).auto.html}</div>` : ""}
          <div class="hint">${aiBadge()} De gegevens van de taken die je aan ${esc(t.naam)} geeft, gaan dan naar ${esc(AINAAM[au.ai] || au.ai)}, onder de voorwaarden van die dienst; wat terugkomt krijgt het label AI (KI).</div>
          <div class="hint">Je sleutel staat leesbaar alleen in je eigen account; bij de AI-link staat hij versleuteld, zodat alleen het doorgeefluik hem kan gebruiken. Wie de link heeft, ziet hem dus niet. Twijfel? Maak een nieuwe sleutel en plak die hier.</div></div>`;
        return `<label class="veld">🔔 Seintje als er iets voor ${esc(t.naam)} is <small class="hint">(optioneel: een webhook-adres, bijv. van n8n, Make, Zapier, Slack, Teams, Discord of ntfy.sh — die krijgt bericht bij een nieuwe taak, jouw antwoord of een teruggestuurde taak; de geheime link gaat niet mee)</small>
          <div class="feedurl"><input type="url" data-aiveld="sein" value="${esc(t.sein || "")}" placeholder="https://…" maxlength="500"><button type="button" class="knop klein" data-actie="aiSeinTest" ${t.sein ? "" : "disabled"}>Seintje testen</button></div></label>
        <div class="paneel aiauto"><b>⚡ Of: laat ${esc(t.naam)} automatisch antwoorden via Gemini of OpenAI (ChatGPT)</b>
          <div class="hint">Het doorgeefluik roept dan zelf de AI aan bij elk seintje (max. 30 keer per dag). Plak je eigen sleutel: <b>Gemini</b> gratis via <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> (zet geen betaling aan), <b>OpenAI</b> via <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">platform.openai.com/api-keys</a> (betaald per gebruik), <b>Grok</b> via <a href="https://console.x.ai" target="_blank" rel="noopener">console.x.ai</a>. De AI kan alleen tekst maken. <a href="ai-koppelen.html#gemini-automatisch" target="_blank" rel="noopener">Meer uitleg</a></div>
          <div class="hint">${aiBadge()} Je geeft hiermee een AI toegang tot de taken van ${esc(t.naam)}: die gegevens gaan naar de dienst die je kiest; wat de AI schrijft krijgt het label AI (KI).</div>
          <div class="feedurl"><input type="password" data-aisleutelnieuw placeholder="Plak je API-sleutel (AIza…, sk-… of xai-…)" autocomplete="off" spellcheck="false" maxlength="200"><button type="button" class="knop klein prim" data-actie="aiAutoGemini" data-ai="gemini">Gemini automatisch</button><button type="button" class="knop klein prim" data-actie="aiAutoGemini" data-ai="openai">OpenAI automatisch</button><button type="button" class="knop klein prim" data-actie="aiAutoGemini" data-ai="grok">Grok automatisch</button></div></div>`; })()}
      <div class="hint">${n.length ? `${n.length} ${n.length === 1 ? "taak/project" : "taken/projecten"} gegeven${bo ? `, ${bo} ter beoordeling` : ""}` : "Nog niets aan deze agent gegeven"} · ${st.fout ? "" : st.bijgewerkt ? `✓ bijgewerkt ${esc(wanneer(st.bijgewerkt))}` : "nog niet gevuld"}</div>
      ${st.fout ? `<div class="waarsch" style="margin:0"><b>Deze AI-link werkt nog niet.</b> ${esc(st.fout)}${/permission|toestemming|rechten/i.test(st.fout) ? " — plak eerst de nieuwste Firebase-regels (zoals bij de abonneer-link)." : ""}</div>` : ""}
      ${!st.fout && st.seinFout && t.sein ? `<div class="waarsch" style="margin:0"><b>Het seintje gaat nu niet af.</b> ${esc(st.seinFout)}</div>` : ""}
      ${(() => { const w = !st.fout && seinWachtVoor(t.aid); return w ? `<div class="waarsch" style="margin:0"><b>🔔 Het seintje naar ${esc(t.naam)} kwam nog niet aan</b>${w.fout ? ` (${esc(w.fout)})` : ""}. Tijdkompas probeert het vanzelf opnieuw.</div>` : ""; })()}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop klein" data-actie="aiTest">🔍 Link testen</button>
        <button type="button" class="knop klein" data-actie="aiNieuw" title="Nieuwe sleutel; de oude werkt daarna niet meer">🔄 Nieuwe link</button>
        <button type="button" class="knop klein gevaar" data-actie="aiIntrekken">Agent verwijderen</button></div>
      ${st.test ? `<div class="${st.test.ok ? "hint" : "waarsch"}" style="margin:0">${st.test.html}</div>` : ""}
    </div>`; };
  const fam = ingelogd() ? alleAgenten().filter(a => a.vanUid) : [];
  const famTekst = fam.length ? `<p class="hint">🔗 Van je gekoppelde account${new Set(fam.map(a => a.email)).size > 1 ? "s" : ""} kun je ook kiezen bij een taak: ${fam.map(a => `<b>${esc(a.naam)}</b>${a.email ? ` (${esc(a.email)})` : ""}`).join(", ")}. Hun link en instellingen beheer je als je met dat account inlogt.</p>` : "";
  return `<h3>🤖 AI-agenten</h3>${famTekst}
  <p class="hint">📖 <a href="ai-koppelen.html" target="_blank" rel="noopener">Hoe koppel ik een AI?</a> — stap voor stap, met Claude, Gemini, ChatGPT en Copilot. Technische uitleg voor de AI zelf: <a href="ai.md" target="_blank" rel="noopener">ai.md</a></p>
  <p class="hint">Maak per AI-dienst een agent met een eigen geheime link (bijv. <i>Claude</i> voor code, <i>ChatGPT</i> voor teksten). Bij een taak of project kies je onder <b>🤖 Aan een AI-agent geven</b> welke agent hem krijgt. Elke agent ziet alleen wat aan hém is gegeven,
    mag ze opknippen in eigen deeltaken en zet ze <b>ter beoordeling</b> als hij klaar is. Jij keurt goed (= afvinken) of stuurt terug met een opmerking — op Vandaag en in de taak.
    De AI kan niets afvinken, wissen of andere taken zien. Wie de link heeft kan meelezen en melden: deel hem alleen met je eigen AI. Uitgelekt? <b>🔄 Nieuwe link</b>.
</p>
  <p class="hint" id="aiEigenDienst">🔒 <b>Jouw AI, jouw keuze.</b> Wat je aan een agent geeft (ook taken uit Google Taken of Microsoft To Do, met bijlagen) gaat alleen naar de AI-dienst die jij koppelt, en alleen voor die opdracht. Daarvoor gelden de voorwaarden van die dienst en jouw abonnement daar; sommige gratis abonnementen (zoals de gratis Gemini-API) gebruiken je invoer om hun AI te verbeteren. Tijdkompas zelf traint niets en verkoopt niets. <a href="privacy.html#ai-google" target="_blank" rel="noopener">Meer hierover</a></p>
  ${!ingelogd() ? `<div class="hint">Log in om een agent te maken: de agent leest je taken uit de Tijdkompas-cloud.</div>`
    : beleid.koppelenAlleenBeheerder ? `${lijst.map(rij).join("")}<div class="paneel beheerderhint">🏢 ${esc(BEHEERDER_UITLEG)} Zelf AI-agenten koppelen staat hier uit.</div>`
    : `${lijst.map(rij).join("")}<div style="margin-top:8px"><button type="button" class="knop" data-actie="aiBij">＋ Agent maken</button></div>`}`;
}
/** Antwoordt deze agent automatisch via het doorgeefluik? → { ai, sleutel } of null */
function aiAutoInfo(t) {
  try { const u = new URL(t.sein || ""); if (!u.pathname.endsWith(`/ai/${t.id}/auto`)) return null; return { ai: u.searchParams.get("ai") || "gemini", sleutel: u.searchParams.get("sleutel") || "" }; } catch { return null; }
}
const aiAutoUrl = (t, ai, sleutel) => aiUrl(t.id) + "/auto?ai=" + encodeURIComponent(ai) + (sleutel ? "&sleutel=" + encodeURIComponent(sleutel) : "");
const aiToegangVan = (el) => (d().aiToegang || []).find(t => t.id === el.closest("[data-aitoegang]")?.dataset.aitoegang);
async function aiTestLink(t) {
  try {
    const r = await fetch(aiUrl(t.id), { cache: "no-store" });
    const txt = await r.text();
    let j = null; try { j = JSON.parse(txt); } catch {}
    if (r.ok && j && Array.isArray(j.taken)) {
      // Kent het doorgeefluik (en kennen de Firebase-regels) ook de nieuwste velden? Een oud doorgeefluik negeert 'wacht' en 'nieuw'
      // stil; oude regels weigeren ze. Proef met 'wacht: null' (= "ik kan weer verder"; onschuldig als hij verwerkt wordt).
      let extra = "";
      try {
        const p = await fetch(aiUrl(t.id), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taak: "algemeen", wacht: null, door: "Tijdkompas (test)" }) });
        const pt = await p.text();
        if (p.status === 400 && /Geef minstens/.test(pt) && !/wacht/.test(pt)) extra = ` <span class="waarsch" style="display:block;margin-top:6px"><b>Maar het doorgeefluik is verouderd</b>: het negeert nieuwe velden (taken aanmaken, 'wacht'). Werk het bij: dash.cloudflare.com → <b>Workers &amp; Pages</b> → <b>tijdkompas-agenda</b> → <b>Edit code</b> → alles vervangen door <a href="https://raw.githubusercontent.com/brennyc86/tijdkompas/main/worker/agenda-doorgeef.js" target="_blank" rel="noopener">agenda-doorgeef.js</a> → <b>Deploy</b>.</span>`;
        else if (p.status === 502 && /403/.test(pt)) extra = ` <span class="waarsch" style="display:block;margin-top:6px"><b>Maar de Firebase-regels zijn verouderd</b>: meldingen met nieuwe velden worden geweigerd. Plak de nieuwste <a href="https://raw.githubusercontent.com/brennyc86/tijdkompas/main/firestore.rules" target="_blank" rel="noopener">firestore.rules</a> in Firebase (Firestore → Regels → Publiceren).</span>`;
      } catch {}
      return { ok: !extra, html: `✓ <b>De AI-link werkt</b>: ${j.taken.length} ${j.taken.length === 1 ? "taak/project" : "taken/projecten"} zichtbaar voor de AI${j.wachtend?.length ? `, ${j.wachtend.length} melding(en) wachten op verwerking` : ""}.${extra}` };
    }
    if (/Geen geldige agendalink|Niet toegestaan/i.test(txt)) return { ok: false, html: `<b>Het doorgeefluik kent de AI-link nog niet.</b> Werk het bij: dash.cloudflare.com → <b>Workers &amp; Pages</b> → <b>tijdkompas-agenda</b> → <b>Edit code</b> → alles vervangen door
      <a href="https://raw.githubusercontent.com/brennyc86/tijdkompas/main/worker/agenda-doorgeef.js" target="_blank" rel="noopener">agenda-doorgeef.js</a> → <b>Deploy</b>.` };
    if (r.status === 404) return { ok: false, html: `<b>De link is nog niet gevuld.</b> ${aiStand.get(t.id)?.fout ? "Firebase zei: " + esc(aiStand.get(t.id).fout) + ". Plak de nieuwste Firebase-regels (" + `<a href="https://raw.githubusercontent.com/brennyc86/tijdkompas/main/firestore.rules" target="_blank" rel="noopener">firestore.rules</a>) in Firebase → Firestore → Rules → <b>Publish</b>.` : "Wacht even en test opnieuw."}` };
    return { ok: false, html: `<b>Onverwacht antwoord</b> (${r.status}): ${esc(txt.slice(0, 200))}` };
  } catch { return { ok: false, html: `<b>Kon het doorgeefluik niet bereiken.</b> Werk het doorgeefluik bij (zie SETUP.md D1 → Bijwerken).` }; }
}
// ---------- v186: lokale gegevens overzetten naar je account ----------
// Wie eerst Lokaal werkte en daarna inlogt, krijgt (zodra het account helemaal geladen is) de vraag of die gegevens naar het
// account mogen: Overzetten / Later (volgende start weer) / Niet overzetten en lokaal wissen. Ook via Instellingen → Overig.
// Het rekenwerk (samenvoegen zonder dubbele, id's) staat in overzetten.js. Vooraf een herstelpunt van het account. De lokale
// kopie blijft als reserve staan (gemarkeerd als overgezet) en gaat pas bij de volgende start weg, als het overgezette ook echt
// in het account staat; anders wordt het opnieuw aangeboden (dubbele komen er niet in). Voorbeelddata nooit.
const LOKAAL = "tijdkompas_lokaal";
const leesLokaal = () => { try { return JSON.parse(localStorage.getItem(LOKAAL) || "null"); } catch { return null; } };
const lokaalKlaar = () => modus === "cloud" && ingelogd() && allesEchtGeladen() && !d().demo;
let lokaalGevraagd = false;
function lokaalNaStart() {
  if (lokaalGevraagd || !lokaalKlaar()) return;
  lokaalGevraagd = true;
  const l = leesLokaal(); if (!l || typeof l !== "object") return;
  if (l.overgezet) {
    if (l.overgezet.uid !== sessie.ik) return;          // naar een ander account overgezet: daar hoort de reserve bij
    const al = new Set([...d().taken, ...d().projecten].map(x => x.id)), ids = l.overgezet.ids || [];
    if (!ids.length || ids.some(id => al.has(id))) { try { localStorage.removeItem(LOKAAL); } catch {} return; }
    delete l.overgezet; try { localStorage.setItem(LOKAAL, JSON.stringify(l)); } catch {}   // niets aangekomen: opnieuw aanbieden
  }
  if (heeftInhoud(l)) setTimeout(() => lokaalVraag(l), 500);
}
function lokaalVraag(l = leesLokaal()) {
  if (!heeftInhoud(l)) { toast("Er staan geen lokale gegevens (meer) in deze browser."); return; }
  if (!lokaalKlaar()) { toast("Even wachten tot je account helemaal geladen is, en dan opnieuw."); return; }
  const n = telLokaal(l), leeg = accountLeeg(d());
  const wat = [n.lijsten && `${n.lijsten} ${n.lijsten === 1 ? "lijst" : "lijsten"}`, n.projecten && `${n.projecten} ${n.projecten === 1 ? "project" : "projecten"}`, n.taken && `${n.taken} ${n.taken === 1 ? "taak" : "taken"}`].filter(Boolean).join(", ");
  let v = document.getElementById("lokaalDlg");
  if (!v) { v = document.createElement("dialog"); v.id = "lokaalDlg"; v.className = "lokaaldlg"; document.body.append(v); }
  v.innerHTML = `<form method="dialog"><h3 style="margin-top:0">💻 Lokale gegevens overzetten naar je account?</h3>
    <p>In deze browser heb je lokaal gewerkt${wat ? `: ${esc(wat)}` : ""}. Die kun je nu naar je account (${esc(cloud.gebruiker?.email || "")}) halen, zodat je ze op al je apparaten hebt.</p>
    <p class="hint">${leeg ? "Je account is nog leeg: alles komt erin, ook je instellingen, werktijden en boodschappen."
      : "Je account heeft al gegevens: Tijdkompas voegt samen. Lijsten en mappen met dezelfde naam worden er één, en dezelfde taak of hetzelfde project in dezelfde lijst komt er niet dubbel in. Je eigen instellingen in het account blijven zoals ze zijn. Vooraf maakt Tijdkompas een herstelpunt."}
      Koppelingen (agenda's, Drive) gaan niet mee; die stel je in je account opnieuw in.</p>
    <div class="lokaalknoppen"><button value="over" class="knop prim">Overzetten</button><button value="later" class="knop">Later</button><button value="wis" class="knop gevaar">Niet overzetten en lokaal wissen</button></div></form>`;
  v.onclose = () => { const k = v.returnValue; v.returnValue = ""; if (k === "over") lokaalOverzetten(); else if (k === "wis") lokaalWissen(); };
  v.returnValue = ""; v.showModal();
}
async function lokaalOverzetten() {
  const l = leesLokaal();
  if (!heeftInhoud(l) || !lokaalKlaar()) { toast("Overzetten kan nu niet: geen lokale gegevens, of je account is nog niet helemaal geladen."); return; }
  try { await maakHerstelpunt("Vóór het overzetten van je lokale gegevens"); } catch {}
  const g = cloud.gebruiker || {};
  const r = voegSamen(d(), l, { ik: sessie.ik, info: { naam: g.naam || "", email: g.email || "", foto: g.foto || "" }, nieuwId: uid });
  opslag.vervang(r.data);
  l.overgezet = { t: new Date().toISOString(), uid: sessie.ik, ids: r.ids.slice(0, 5000) };
  try { localStorage.setItem(LOKAAL, JSON.stringify(l)); } catch {}
  const t = r.telling, delen = [t.lijsten && `${t.lijsten} ${t.lijsten === 1 ? "lijst" : "lijsten"}`, t.lijstenSamen && `${t.lijstenSamen} samengevoegd`, t.projecten && `${t.projecten} ${t.projecten === 1 ? "project" : "projecten"}`, t.taken && `${t.taken} ${t.taken === 1 ? "taak" : "taken"}`, t.koers && `${t.koers} koersafspraken`].filter(Boolean);
  toast(`✓ Overgezet naar je account${delen.length ? ": " + delen.join(", ") : ""}${t.dubbel ? ` (${t.dubbel} stond${t.dubbel === 1 ? "" : "en"} er al)` : ""}`);
  render();
}
function lokaalWissen() {
  if (!confirm("Je lokale gegevens in deze browser worden gewist en niet naar je account gezet. Dit kan niet ongedaan worden. Doorgaan?")) return;
  try { localStorage.removeItem(LOKAAL); } catch {}
  toast("Lokale gegevens gewist"); render();
}
/** v185 (AI-verordening art. 50, AVG): één keer uitleggen wat koppelen betekent, vóór de eerste AI-agent */
const AI_KOPPEL_UITLEG = `Je koppelt een AI aan Tijdkompas.

• De AI krijgt een geheime link. Daarmee leest hij de taken en projecten die jij aan hem geeft (titel, omschrijving, gesprek, deeltaken, deadline en links naar bijlagen). Wie de link heeft, kan die taken lezen; de link gaat via de Worker tijdkompas-agenda (Cloudflare) naar de AI-dienst die jij hem geeft (bijv. Anthropic, Google, OpenAI of xAI).
• Laat je de AI automatisch werken met een eigen sleutel, dan gaan die taakgegevens naar de dienst die je kiest (Gemini, OpenAI, Grok of OpenRouter).
• Alles wat de AI terugschrijft, staat in Tijdkompas met het label AI (KI) en zijn naam: je praat dan met een AI, niet met een mens.
• Je kunt de link altijd intrekken. Meer in de AI-verklaring (Instellingen → Overig).

Doorgaan?`;
/** true = doorgaan. Eén keer per account (instellingen.aiUitleg, gaat mee naar je andere apparaten); daarna niet meer gevraagd. */
export function aiKoppelUitleg(vraag = (t) => confirm(t)) {
  if (d().instellingen?.aiUitleg) return true;
  if (!vraag(AI_KOPPEL_UITLEG)) return false;
  d().instellingen = { ...(d().instellingen || {}), aiUitleg: new Date().toISOString() }; bewaar({ stil: false });
  return true;
}
async function aiToegangActie(a, el) {
  if (["aiBij", "aiNieuw", "aiAutoGemini"].includes(a) && beleid.koppelenAlleenBeheerder) { toast(BEHEERDER_UITLEG); return; }   // v201: beheerde omgeving
  if (a === "aiBij") {
    if (!aiKoppelUitleg()) return;   // v185: eenmalig, vóór de eerste AI-agent
    const naam = prompt("Naam van de agent (bijv. Claude, ChatGPT, Copilot):", (d().aiToegang || []).length ? "" : "Claude")?.trim();
    if (!naam) return;
    d().aiToegang = [...(d().aiToegang || []), { id: nieuweFeedSleutel(), aid: "a" + uid(), naam: naam.slice(0, 100), aangemaakt: new Date().toISOString() }];
    bewaar(); await aiBijwerken(); render();
    const st = aiStand.get(d().aiToegang.at(-1).id);
    toast(st?.fout ? `Agent „${naam}” gemaakt, maar de link is nog niet gevuld: ` + st.fout : `Agent „${naam}” gemaakt — kopieer de opdracht en geef hem aan ${naam}`);
    return;
  }
  const t = aiToegangVan(el); if (!t) return;
  if (a === "aiKopieLink" || a === "aiKopieOpdracht") {
    const tekst = a === "aiKopieLink" ? aiUrl(t.id) : aiOpdracht(t);
    try { await navigator.clipboard.writeText(tekst); toast(a === "aiKopieLink" ? "Link gekopieerd" : "Opdracht gekopieerd — plak hem in de chat met je AI"); }
    catch { el.closest("[data-aitoegang]").querySelector("[data-aiurl]")?.select?.(); toast("Selecteer de link en kopieer hem"); }
  } else if (a === "aiTest") {
    aiStand.set(t.id, { ...(aiStand.get(t.id) || {}), test: { ok: true, html: "Bezig met testen…" } }); render();
    await aiBijwerken().catch(() => {});
    const test = await aiTestLink(t);
    aiStand.set(t.id, { ...(aiStand.get(t.id) || {}), test }); render();
  } else if (a === "aiSeinTest") {
    el.disabled = true;
    try { await aiBijwerken(); const r = await aiSein(t.id); toast(r.overgeslagen ? "Er ging net al een seintje uit; probeer het over een halve minuut nog eens" : `🔔 Seintje gestuurd naar de webhook van ${t.naam}`); }
    catch (e) { toast("Seintje mislukt: " + (e.message || e) + (/Onbekende|404/.test(String(e.message)) ? " — werk het doorgeefluik en de Firebase-regels bij" : "")); }
    finally { el.disabled = false; }
  } else if (a === "aiAutoGemini") {
    const sl = (el.closest("[data-aitoegang]")?.querySelector("[data-aisleutelnieuw]")?.value || "").trim();
    if (sl && !/^[A-Za-z0-9_.-]{20,200}$/.test(sl)) { toast("Dat lijkt geen API-sleutel (alleen letters, cijfers, - en _)"); return; }
    const ai = ["openai", "grok"].includes(el.dataset.ai) ? el.dataset.ai : "gemini", aiNaam = { openai: "OpenAI", grok: "Grok", gemini: "Gemini" }[ai];
    if (sl && ai !== "grok" && /^xai-/.test(sl)) { toast("Dat is een Grok-sleutel; klik op 'Grok automatisch'"); return; }
    if (sl && ai === "openai" && /^AIza/.test(sl)) { toast("Dat is een Gemini-sleutel; klik op 'Gemini automatisch'"); return; }
    if (sl && ai === "gemini" && /^sk-/.test(sl)) { toast("Dat is een OpenAI-sleutel; klik op 'OpenAI automatisch'"); return; }
    // eerst (versleuteld) vastleggen; lukt dat niet, dan blijft alles zoals het was
    try { await seinVastleggen(t, aiAutoUrl(t, ai, sl)); } catch (e) { toast(e.message || String(e)); return; }
    bewaar(); await aiBijwerken().catch(() => {}); render();
    toast(sl ? `⚡ ${t.naam} antwoordt nu automatisch via ${aiNaam}, met je eigen sleutel` : `⚡ ${t.naam} staat op automatisch via ${aiNaam} — plak nog je eigen sleutel, anders kan hij niet antwoorden`);
  } else if (a === "aiAutoNu") {
    const zet = (ok, html) => { aiStand.set(t.id, { ...(aiStand.get(t.id) || {}), auto: { ok, html } }); render(); };
    zet(true, `⏳ ${esc(t.naam)} kijkt nu of er iets voor hem is… (kan tot een minuut duren)`);
    try {
      await aiBijwerken();
      const r = await fetch(`${aiUrl(t.id)}/sein`, { method: "POST", cache: "no-store" }), j = await r.json().catch(() => ({}));
      if (j.overgeslagen) zet(true, j.overgeslagen === "niets in aandacht" ? `Er staat niets voor ${esc(t.naam)} klaar: geef hem een taak (of stuur een bericht in een taak van hem).`
        : j.overgeslagen === "daglimiet" ? "De daglimiet van 30 automatische antwoorden is bereikt; morgen gaat het verder."
        : "Zijn vorige antwoord wacht nog op verwerking; dat gebeurt nu vanzelf.");
      else if (r.ok) { const n = (j.meldingen || []).filter(m => !m.fout).length; zet(true, `✓ ${esc(t.naam)} antwoordde met ${n} ${n === 1 ? "melding" : "meldingen"}; die verschijnen zo bij de taken.`); setTimeout(() => aiVerwerk(), 1500); }
      else zet(false, `<b>Lukte niet.</b> ${esc(j.uitleg || j.fout || ("fout " + r.status))}${j.detail ? `<br><small>${esc(String(j.detail).slice(0, 300))}</small>` : ""}${/Onbekende|404/.test(j.fout || "") ? " — werk het doorgeefluik bij." : ""}`);
    } catch (e) { zet(false, "<b>Lukte niet:</b> " + esc(e.message || e) + " — staat het doorgeefluik op de nieuwste versie?"); }
  } else if (a === "aiAutoUit") {
    await seinVastleggen(t, ""); bewaar(); await aiBijwerken().catch(() => {}); render(); toast(`${t.naam} antwoordt niet meer automatisch`);
  } else if (a === "aiNieuw") {
    if (!confirm("Een nieuwe AI-link maken? De oude werkt daarna niet meer; geef de nieuwe opnieuw aan je AI.")) return;
    try { await aiWeg(t.id); } catch (e) { toast("De oude link intrekken mislukte: " + foutTekst(e)); return; }
    const oud = t.id; t.id = nieuweFeedSleutel();
    if (t.sein && t.sein.includes(`/ai/${oud}/auto`)) t.sein = t.sein.replace(`/ai/${oud}/auto`, `/ai/${t.id}/auto`);   // automatische AI (met eigen sleutel) loopt mee
    delete t.seinBlob; delete t.seinH;   // de blob hoorde bij de oude link; aiBijwerken versleutelt hem opnieuw voor de nieuwe
    bewaar(); await aiBijwerken(); render(); toast("Nieuwe AI-link gemaakt; de oude werkt niet meer");
  } else if (a === "aiIntrekken") {
    if (!confirm(`Agent „${t.naam}” verwijderen? Hij kan je taken dan niet meer zien of melden. De taken die je hem gaf blijven staan en worden weer gewoon jouw taken.`)) return;
    try { await aiWeg(t.id); } catch (e) { toast("Intrekken mislukt: " + foutTekst(e)); return; }
    for (const x of [...d().projecten, ...d().taken]) if (x.ai?.agent === t.aid) x.ai = { ...x.ai, aan: false };
    d().aiToegang = d().aiToegang.filter(x => x !== t); bewaar(); render(); toast(`Agent „${t.naam}” verwijderd`);
  }
}
const feedVan = (el) => (d().feeds || []).find(f => f.id === el.closest("[data-feed]")?.dataset.feed);
async function feedActie(a, el) {
  if (a === "feedBij") {
    const werk = d().overzichten.filter(o => o.modus === "vast" && !o.opslag && !o.slot);
    const lijsten = (werk.length ? werk : d().overzichten.filter(o => !o.opslag && !o.slot).slice(0, 1)).map(o => o.id);
    d().feeds = [...(d().feeds || []), { id: nieuweFeedSleutel(), naam: "Tijdkompas – " + (werk[0]?.naam || "planning"), lijsten, titels: true, reis: false, aangemaakt: new Date().toISOString() }];
    bewaar(); await feedsBijwerken(); render();
    const st = feedStand.get(d().feeds.at(-1).id);
    toast(st?.fout ? "Link gemaakt, maar nog niet gevuld: " + st.fout : "Link gemaakt — kopieer hem en geef hem aan Copilot of Outlook");
    return;
  }
  const f = feedVan(el); if (!f) return;
  if (a === "feedTest") {
    const oud = feedStand.get(f.id) || {};
    feedStand.set(f.id, { ...oud, test: { ok: true, html: "Bezig met testen…" } }); render();
    await feedsBijwerken().catch(() => {});
    const test = await testFeed(f);
    feedStand.set(f.id, { ...(feedStand.get(f.id) || {}), test }); render();
    return;
  }
  if (a === "feedKopie") {
    const url = feedUrl(f.id);
    try { await navigator.clipboard.writeText(url); toast("Link gekopieerd"); }
    catch { const i = el.closest("[data-feed]").querySelector("[data-feedurl]"); i?.select?.(); toast("Selecteer de link en kopieer hem"); }
  } else if (a === "feedNieuw") {
    if (!confirm("Een nieuwe link maken? De oude link werkt daarna niet meer; geef de nieuwe opnieuw aan Copilot of Outlook.")) return;
    try { await feedWeg(f.id); } catch (e) { toast("De oude link intrekken mislukte: " + foutTekst(e)); return; }
    f.id = nieuweFeedSleutel(); bewaar();
    await feedsBijwerken(); render();
    const st = feedStand.get(f.id);
    toast(st?.fout ? "Nieuwe link gemaakt, maar nog niet gevuld: " + st.fout : "Nieuwe link gemaakt; de oude werkt niet meer");
  } else if (a === "feedIntrekken") {
    if (!confirm("Deze link intrekken? Agenda's die hem gebruiken krijgen dan niets meer binnen.")) return;
    try { await feedWeg(f.id); } catch (e) { toast("Intrekken mislukt: " + foutTekst(e)); return; }
    d().feeds = d().feeds.filter(x => x !== f); bewaar(); render(); toast("Link ingetrokken");
  }
}

// ---------- takenlijsten (Google Taken / Microsoft To Do) ----------
// Agenda via een link (alleen lezen): bv. een gepubliceerde Outlook-agenda, zonder Microsoft-koppeling
function linkBlok() {
  const links = d().agendaLinks || [];
  return `<h3>Agenda via een link (alleen lezen)</h3>
  <p class="hint">Voor een agenda die je niet rechtstreeks kunt koppelen, zoals je Outlook-agenda: publiceer hem in Outlook als link en plak die hier.
    Tijdkompas toont de afspraken en plant eromheen (elk kwartier bijgewerkt). Blokken in die agenda zetten kan zo niet.
    <a href="https://github.com/brennyc86/tijdkompas/blob/main/SETUP.md#d-outlook-agenda-via-een-link-alleen-lezen" target="_blank" rel="noopener">Hoe publiceer ik mijn Outlook-agenda?</a></p>
  ${links.length ? `<div class="lijst">${links.map(l => `<div class="accrij" data-link="${esc(l.id)}">
    <span class="avatar" style="background:${esc(l.kleur || "#4f8fd8")}">📅</span>
    <div class="ibody"><div class="ititel">${esc(l.naam)}</div>
      <div class="imeta">${l.fout ? `<span style="color:var(--rood)">${esc(l.fout)}</span>` : l.laatst ? `${l.aantal ?? 0} afspraken · bijgewerkt ${new Date(l.laatst).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}` : "nog niet opgehaald"}</div></div>
    <input type="color" value="${esc(l.kleur || "#4f8fd8")}" data-linkkleur aria-label="Kleur">
    <button type="button" class="knop klein gevaar" data-actie="linkWeg">Weghalen</button>
    ${(() => { const k = linkBron(l), a = d().agendas[k] ||= { naam: l.naam, kleur: l.kleur || "#4f8fd8", soort: "bezet", lijst: "", ics: true };   // zoals een gekoppelde agenda: wat staat erin, bij welke lijst hoort hij
      const vast = d().overzichten.filter(o => o.modus === "vast");
      return `<div class="linkagenda" data-agenda="${esc(k)}"><select data-aveld="soort" aria-label="Wat staat erin">${Object.entries(SOORTEN).map(([s, x]) => `<option value="${s}" ${a.soort === s ? "selected" : ""} title="${esc(x.uitleg)}">${x.naam}</option>`).join("")}</select>
        ${a.soort === "negeer" ? "" : `<select data-aveld="lijst" aria-label="Hoort bij lijst">${a.soort === "rooster"
          ? `<option value="">— kies lijst —</option>` + vast.map(o => `<option value="${o.id}" ${a.lijst === o.id ? "selected" : ""}>${esc(o.icoon)} ${esc(o.naam)}</option>`).join("")
          : `<option value="">hoort bij: —</option>` + d().overzichten.map(o => `<option value="${o.id}" ${a.lijst === o.id ? "selected" : ""}>hoort bij: ${esc(o.icoon)} ${esc(o.naam)}</option>`).join("")}</select>`}</div>`; })()}</div>`).join("")}</div>` : ""}
  <form class="rij linkform" data-actie="linkBij" style="margin-top:8px;align-items:end">
    <label class="veld">Naam<input name="naam" placeholder="bv. Outlook werk" required></label>
    <label class="veld" style="flex:2">Agendalink (.ics)<input name="url" type="url" placeholder="https://outlook.office365.com/owa/calendar/…/calendar.ics" required></label>
    <button class="knop">＋ Toevoegen</button>
  </form>`;
}

// Een Tijdkompas-lijst voor een takenlijst uit Google/Microsoft (naam is daarna vrij te wijzigen)
function maakTakenLijst(naam, soort, email = "") {
  naam ||= "Taken";
  if (d().overzichten.some(o => o.naam.toLowerCase() === naam.toLowerCase())) naam += email ? ` (${email})` : ` (${soort === "ms" ? "Microsoft" : "Google"})`;   // geen twee met dezelfde naam
  const o = { id: uid() + (sessie.ik ? uid() : ""), naam, kleur: soort === "ms" ? "#4f8fd8" : "#6fb38a", icoon: soort === "ms" ? "☑️" : "✅",
              map: "", mensen: [], verdeling: "samen", modus: "vrij", locatie: "", doelAgenda: null, tijden: [] };
  d().overzichten.push(o);
  if (actief) { actief = [...actief, o.id]; voorkeur.zet("actief", actief); }
  bewaar();
  return o.id;
}
// ---------- v225: een lijst verhuizen naar een andere takenlijst (Google Taken ↔ To Do) ----------
function verhuisLijstBlok(o) {
  const huidig = takenlijstVan(o.id), dienst = (s) => s === "ms" ? "To Do" : "Google Taken", opties = [];
  if (huidig && takenVerbindingen().length) for (const v of takenVerbindingen()) {
    for (const [k, x] of Object.entries(d().takenlijsten || {})) if (k.startsWith(v.id + "|") && k !== huidig && !x.lijst && !x.verhuisd)
      opties.push(`<option value="${esc(k)}">${dienst(x.accountSoort)} · ${esc(x.naam)} (${esc(x.account || v.email)})</option>`);
    opties.push(`<option value="+nieuw:${esc(v.id)}">＋ nieuwe takenlijst „${esc(o.naam)}” in ${dienst(v.soort)} (${esc(v.email)})</option>`);
  }
  const oud = verhuisdeLijsten(o.id);
  return `${opties.length ? `<label class="veld" title="Eerst alle open taken bij de nieuwe takenlijst zetten en teruglezen, dan pas de koppeling omzetten. Bij de oude dienst wordt niets weggehaald.">Verhuizen naar<select data-tverhuis="${esc(o.id)}"><option value="">— kies een takenlijst —</option>${opties.join("")}</select></label>` : ""}
    ${oud.map(x => `<div class="hint verhuisdoud" style="grid-column:1/-1" data-oudk="${esc(x.k)}">📦 ${x.n} ${x.n === 1 ? "taak staat" : "taken staan"} nog in ${dienst(x.soort)} „${esc(x.naam)}”${x.account ? ` (${esc(x.account)})` : ""}: Tijdkompas haalde daar niets weg.
      <button type="button" class="knop klein gevaar" data-actie="oudeTakenWeg">Daar weghalen…</button> <button type="button" class="knop klein" data-actie="oudeTakenLaten">Laten staan</button></div>`).join("")}`;
}
async function doeLijstVerhuizen(lijstId, w) {
  const o = overzicht(lijstId); if (!o || !w) return;
  const naar = w.startsWith("+nieuw:") ? { nieuw: w.slice(7), naam: o.naam } : w;
  const v = typeof naar === "string" ? takenVerbindingVan(naar) : takenVerbindingen().find(x => x.id === naar.nieuw);
  const doel = typeof naar === "string" ? d().takenlijsten?.[naar] : null, oud = d().takenlijsten?.[takenlijstVan(lijstId)];
  const dienst = (s) => s === "ms" ? "To Do" : "Google Taken";
  if (!v) { toast("Dat account is hier niet gekoppeld"); render(); return; }
  if (!confirm(`„${o.naam}” verhuizen naar ${dienst(v.soort)}${doel ? ` „${doel.naam}”` : " (een nieuwe takenlijst)"} van ${v.email}?\n\n1. Tijdkompas zet eerst alle open taken en projecten daar.\n2. Dan leest het ze terug en controleert ze.\n3. Pas dan gaat de koppeling om.\n\nAlles wat Tijdkompas extra bewaart (matrix, duur, streefdatum, wie, AI, bestanden) blijft bij de taken.${oud ? `\nIn ${dienst(oud.accountSoort)} „${oud.naam}” wordt niets weggehaald; dat kies je daarna zelf.` : ""}${doel && !doel.verhuis ? "\n\nLet op: taken die al in die takenlijst staan, komen daarna ook in deze lijst. Kies bij voorkeur een nieuwe takenlijst." : ""}`)) { render(); return; }
  if (doeTakenSync.bezig && Date.now() - (doeTakenSync.sinds || 0) < 120e3) { toast("Taken worden nu gesynchroniseerd; probeer het zo opnieuw"); render(); return; }
  if (!magAfstemmen()) { toast("Nog niet al je lijsten zijn geladen; probeer het zo opnieuw"); render(); return; }
  doeTakenSync.bezig = true; doeTakenSync.sinds = Date.now();
  d().takenSyncSlot = { id: MIJN_TAB, tot: Date.now() + SLOTDUUR }; bewaar({ stil: true });   // geen ander venster dat intussen afstemt
  toast(`„${o.naam}” verhuist naar ${dienst(v.soort)}…`);
  try {
    await maakHerstelpunt(`vóór verhuizen van „${o.naam}” naar ${dienst(v.soort)}`).catch(() => {});
    const r = await lijstVerhuizen(lijstId, naar);
    toast(`✓ „${o.naam}” hangt nu aan ${dienst(v.soort)}: ${r.n} ${r.n === 1 ? "taak" : "taken"} gezet en gecontroleerd.${r.oud ? ` In ${dienst(r.oud.soort)} „${r.oud.naam}” is niets weggehaald.` : ""}${r.agenda ? ` Ingeplande blokken gaan voortaan naar ${agendaNaam(r.agenda)}.` : ""}`);
  } catch (e) { waarschuw(`Verhuizen van „${o.naam}” lukte niet: ${e?.message || e}`, { waar: "koppelingen" }); }
  finally {
    doeTakenSync.bezig = false;
    if (d().takenSyncSlot?.id === MIJN_TAB) { d().takenSyncSlot = { id: MIJN_TAB, tot: 0 }; bewaar({ stil: true }); }
  }
  render();
}
function takenlijstOpties(gekozen) {
  return `<option value="">— niet koppelen —</option>` + Object.entries(d().takenlijsten || {}).filter(([k]) => takenVerbindingVan(k))
    .map(([k, x]) => `<option value="${esc(k)}" ${k === gekozen ? "selected" : ""}>${x.accountSoort === "ms" ? "To Do" : "Google Taken"} · ${esc(x.naam)} (${esc(x.account)})</option>`).join("");
}
function takenBlok(id) {
  const lijst = takenVerbindingen();
  const tl = Object.entries(d().takenlijsten || {}).filter(([k]) => takenVerbindingVan(k));
  const rij = ([k, x]) => `<div class="agendarij" data-tl="${esc(k)}">
    <span class="anaam">${esc(x.naam)}${x.standaard ? ` <small class="hint">standaardlijst</small>` : ""}</span>
    <select data-tlijst aria-label="Koppelen aan lijst"><option value="">— niet koppelen —</option>
      ${d().overzichten.filter(o => !o.slot && !(ingelogd() && gelinkteInfo(o))).map(o => `<option value="${o.id}" ${x.lijst === o.id ? "selected" : ""}>↔ ${esc(o.icoon)} ${esc(o.naam)}</option>`).join("")}
      <option value="+nieuw">＋ nieuwe lijst „${esc(x.naam)}”</option></select>
    <span class="hint">${x.lijst ? d().taken.filter(t => t.ext?.bron === k).length || "" : ""}</span>
  </div>`;
  return `<h3>Takenlijsten: welke hoort waarbij?</h3>
  <p class="hint">Koppel Google Taken (ook de taken uit Gmail en Google Agenda) of Microsoft To Do (de taken uit Outlook) aan een lijst in Tijdkompas.
    Taken gaan dan twee kanten op: wat je daar toevoegt komt hier binnen en wordt ingepland, en wat je hier toevoegt of afvinkt zie je daar ook.</p>
  ${lijst.length ? "" : `<p class="hint">Koppel hierboven een Google- of Microsoft-account; de takenlijsten verschijnen dan hier.</p>`}
  ${tl.length ? `<div class="paneel agendagroep" style="margin-top:10px"><div class="hint" style="margin-bottom:6px">Welke takenlijst hoort bij welke lijst?</div>${tl.map(rij).join("")}</div>
  <div style="margin-top:8px"><button class="knop" data-actie="takenOphalen">🔄 Taken synchroniseren</button>
    <button class="knop klein" data-actie="takenHerstel" title="Taken die hun koppeling kwijt zijn opnieuw koppelen en dubbele samenvoegen">🔗 Koppelingen herstellen</button>
    <span class="hint">${d().takenSync ? "Laatst: " + new Date(d().takenSync).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}</span></div>` : ""}`;
}

function instOverig() {
  const bm = `javascript:(()=>{let t=document.title.replace(/ - [^-]*(Gmail|Outlook)[^-]*$/,'').replace(/^(Mail|E-mail) - /,'');window.open('${location.origin + location.pathname}?nieuw=1&titel='+encodeURIComponent(t)+'&url='+encodeURIComponent(location.href),'tijdkompas','width=720,height=820')})()`;
  return `<h3 style="margin-top:0">Hoe je Tijdkompas gebruikt</h3>
  <div class="paneel" style="display:flex;flex-direction:column;gap:8px;font-size:14px">
    <div>${modus === "lokaal" ? "💻 <b>Lokaal</b>: alles staat alleen in deze browser en gaat niet naar de cloud." : modus === "demo" ? "👀 <b>Demo</b>: voorbeelddata; wat je verandert wordt niet onthouden." : ingelogd() ? `☁️ <b>Ingelogd</b> als ${esc(cloud.gebruiker.email)}: je planning staat in je account.` : "Niet ingelogd."}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop klein" data-actie="cookies">🍪 Cookies en opslag</button>${modus !== "cloud" ? `<button type="button" class="knop klein" data-modus="welkom">Welkomstpagina</button>` : ""}</div>
    <div class="hint">Wat Tijdkompas in je browser bewaart (en wat Google of Microsoft zetten als je inlogt of koppelt), per groep aan of uit.</div>
    ${modus === "cloud" && ingelogd() && heeftInhoud(leesLokaal()) ? `<div>💻 <b>Lokale gegevens</b> in deze browser: ${esc(Object.entries(telLokaal(leesLokaal())).filter(([, n]) => n).map(([k, n]) => n + " " + (n === 1 ? { lijsten: "lijst", taken: "taak", projecten: "project" }[k] : k)).join(", "))}. <button type="button" class="knop klein" data-actie="lokaalOverzetten">Lokale gegevens overzetten</button></div>` : ""}
    <div class="aiv-voet"><span class="aiv-badge" aria-hidden="true">AI (KI)</span> Gemaakt met AI · <a href="ai-verklaring.html" target="_blank" rel="noopener">AI-verklaring</a> · <a href="privacy.html" target="_blank" rel="noopener">Privacy</a> <small class="hint">— wat er met AI gemaakt is en welke gegevens naar welke AI-dienst gaan</small></div>
  </div>
  <h3>Mails koppelen</h3>
  <div class="paneel" style="display:flex;flex-direction:column;gap:10px;font-size:14px">
    <div>Sleep deze knop naar je bladwijzerbalk. Open een mail in Gmail of Outlook (web) en klik erop: er opent een nieuwe taak met de mail als link.</div>
    <div><a class="bookmarklet" href="${esc(bm)}" data-bookmarklet>＋ Tijdkompas</a></div>
    <div class="hint">Op je telefoon: installeer Tijdkompas (menu → „Toevoegen aan startscherm”) en gebruik <b>Delen</b> vanuit je mail-app. Of plak gewoon de link van een mail in een taak.</div>
  </div>
  <h3>🔊 Voorlezen</h3>
  ${voorleesInstelling()}
  <h3>Kleuren</h3>
  <p class="hint">${ingelogd() ? `Deze kleuren horen bij ${esc(cloud.gebruiker.email)}. Kies voor je gelinkte account(s) andere kleuren, dan zie je meteen met welk account je kijkt.` : "Kies de kleuren van Tijdkompas."}</p>
  ${Object.entries(THEMASOORT).map(([soort, [sym, kop, uitleg]]) => `${soort === "gewoon" ? "" : `<div class="themagroep">${sym} ${kop} <small>— ${uitleg}</small></div>`}
  <div class="themas" role="group" aria-label="${esc(kop)}">${Object.entries(THEMAS).filter(([, t]) => (t.soort || "gewoon") === soort).map(([k, t]) =>
    `<button type="button" class="themaknop" data-actie="themaKies" data-w="${k}" aria-pressed="${huidigThema() === k}" title="${esc(t.naam)}${sym ? " — " + esc(kop.toLowerCase()) : ""}"
      style="--a:${t.bg};--b:${t.accent};--c:${t.accent2}"><span class="staal"></span>${sym ? sym + " " : ""}${esc(t.naam)}</button>`).join("")}</div>`).join("")}
  <h3>Gegevens</h3>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="knop" data-actie="exportJson">⬇ Back-up downloaden</button>
    <button class="knop" data-actie="importJson">⬆ Back-up terugzetten</button>
    <button class="knop prim" data-actie="dubbelOpruimen" title="Haalt taken en projecten weg die de takenlijst-koppeling de afgelopen 24 uur dubbel binnenhaalde; per lijst en titel blijft de oudste staan">🧹 Dubbele taken opruimen</button>
    <button class="knop prim" data-actie="herstelProjecten" title="Haalt verdwenen projecten terug en hangt losgeraakte taken weer aan hun project; wat er sindsdien bij kwam blijft staan">🛟 Projecten herstellen uit back-up</button>
    ${ingelogd() ? "" : `<button class="knop" data-actie="demo">Voorbeelddata laden</button>`}
    <button class="knop gevaar" data-actie="leeg">Alles wissen en opnieuw beginnen</button>
  </div>
  ${herstelpuntenBlok()}
  ${updateBlok()}
  <p class="hint">${ingelogd() ? `Je planning staat online in je account (${esc(cloud.gebruiker.email)}) en is op elk apparaat hetzelfde, ook offline bruikbaar.` : "Je planning staat nu alleen in deze browser. Log in om hem op al je apparaten te hebben en lijsten te delen."}</p>`;
}

const googleLogo = `<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
const msLogo = `<svg width="16" height="16" viewBox="0 0 23 23" aria-hidden="true"><path fill="#f35325" d="M1 1h10v10H1z"/><path fill="#81bc06" d="M12 1h10v10H12z"/><path fill="#05a6f0" d="M1 12h10v10H1z"/><path fill="#ffba08" d="M12 12h10v10H12z"/></svg>`;

// ---------- account ----------
function accountBlok() {
  const g = cloud.gebruiker;
  if (!g) return `<div class="inlogknoppen">
      <button type="button" class="knop inlog" data-actie="login" data-w="google" ${cloudIngesteld() ? "" : "disabled"}>${googleLogo} Inloggen met Google</button>
      <button type="button" class="knop inlog" data-actie="login" data-w="microsoft" ${cloudIngesteld() ? "" : "disabled"}>${msLogo} Inloggen met Microsoft</button>
    </div>
    <div class="mailinlog">
      <div class="hint">Geen Google-account? Log in met elk e-mailadres (Outlook, Hotmail, werk…): je krijgt een inloglink per mail, zonder wachtwoord.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
        <input type="email" id="inlogMail" placeholder="jij@voorbeeld.nl" autocomplete="email" style="flex:1;min-width:200px" ${cloudIngesteld() ? "" : "disabled"}>
        <button type="button" class="knop" data-actie="mailLink" ${cloudIngesteld() ? "" : "disabled"}>✉️ Stuur inloglink</button>
      </div>
      <div class="hint" id="mailStatus"></div>
    </div>
    ${cloudIngesteld() ? "" : `<p class="hint">Inloggen wordt binnenkort geactiveerd. Tot die tijd werkt alles gewoon in deze browser.</p>`}`;
  const heeft = (s) => g.aanbieders.some(a => a.soort === s);
  return `<div class="accrij">${g.foto ? `<img class="avatar" src="${esc(g.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc(g.naam[0].toUpperCase())}</span>`}
      <div class="ibody"><div class="ititel">${esc(g.naam)}</div><div class="imeta">${esc(g.email)} · ${cloud.fout ? `<span style="color:var(--rood)">${esc(cloud.fout)}</span>` : cloud.bezig ? "opslaan…" : "☁️ alles opgeslagen"}</div></div>
      <button type="button" class="knop klein" data-actie="uitloggen">Uitloggen</button></div>
    ${g.geverifieerd ? "" : `<div class="paneel" data-familie style="margin-top:10px">✉️ Je e-mailadres <b>${esc(g.email)}</b> is nog niet bevestigd.
      Dat is nodig om uitnodigingen te zien en accounts te linken (zo kan niemand zich als jou voordoen).
      ${(g.aanbieders || []).some(a => a.soort === "microsoft") && !(g.aanbieders || []).some(a => a.soort === "google") ? `<div class="hint" style="margin-top:6px">Waarom bij Microsoft? Microsoft geeft bij het inloggen niet door dat je e-mailadres gecontroleerd is (bij een werk- of schoolaccount kan de beheerder elk adres invullen). Daarom vraagt Tijdkompas één keer om een bevestigingsmail. Je eigen planning werkt ook zonder.</div>` : ""}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="knop klein prim" data-actie="mailBevestig">Bevestigingsmail sturen</button>
      <button type="button" class="knop klein" data-actie="mailBevestigd">Ik heb op de link geklikt</button></div></div>`}
    ${familieBlok()}`;
}
// Alle accounts waarmee je in dit Tijdkompas komt (privé, werk, hobby…)
function familieEmails() {
  const hoofd = isHoofd() ? cloud.gebruiker?.email : cloud.hoofdInfo?.email;
  return [...new Set([hoofd, ...Object.values(cloud.aliasInfo || {}).map(x => x.email)].filter(Boolean))];
}
function familieBlok() {
  const g = cloud.gebruiker; if (!g) return "";
  const hoofd = isHoofd() ? { email: g.email, naam: g.naam, foto: g.foto } : (cloud.hoofdInfo || { email: "hoofdaccount", naam: "Hoofdaccount" });
  const rij = (x, uid, isH) => {
    return `<div class="accrij">${x.foto ? `<img class="avatar" src="${esc(veiligeFoto(x.foto))}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc((x.naam || x.email || "?")[0].toUpperCase())}</span>`}
    <div class="ibody"><div class="ititel">${esc(x.email)}${x.email === g.email ? ` <span class="tag">nu ingelogd</span>` : ""}</div>
      <div class="imeta">${isH ? "hoofdaccount" : "gelinkt account"}</div></div>
    ${!isH && isHoofd() ? `<button type="button" class="knop klein gevaar" data-actie="inlogWeg" data-w="${esc(uid)}">Loskoppelen</button>` : ""}</div>`; };
  return `<h3>Gelinkte accounts</h3>
    <p class="hint">Elk account houdt zijn eigen agenda's, takenlijsten, koppelingen en kleuren. Gelinkt zie je met elk account ook de lijsten, agenda en planning van de andere (rustig, in de achtergrond).</p>
    <div class="lijst">${rij(hoofd, cloud.hoofdUid || sessie.ik, true)}${Object.entries(cloud.aliasInfo || {}).map(([u, x]) => rij(x, u, false)).join("")}</div>
    ${isHoofd() ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <button type="button" class="knop klein" data-actie="inlogBij" data-w="google">${googleLogo} ＋ Google-account toevoegen</button>
      <button type="button" class="knop klein" data-actie="inlogBij" data-w="microsoft">${msLogo} ＋ Microsoft-account toevoegen</button>
      <button type="button" class="knop klein" data-actie="mailKoppel">✉️ ＋ E-mailadres toevoegen</button></div>
      <div class="hint" style="margin-top:4px">Deze knoppen werken als je het andere account <i>op dit apparaat</i> kunt inloggen. Anders: gebruik een koppelcode.</div>`
    : `<p class="hint">Accounts toevoegen of andere accounts loskoppelen doe je als je inlogt met het hoofdaccount (${esc(hoofd.email)}).</p>`}
    ${losVanHoofdMogelijk() ? `<div style="margin-top:8px"><button type="button" class="knop klein gevaar" data-actie="losVanHoofd">Loskoppelen van ${esc(isHoofd() ? "het hoofdaccount" : hoofd.email)}</button>
      <div class="hint" style="margin-top:4px">Dit account wordt weer een eigen, apart Tijdkompas. Je ziet de lijsten, agenda en planning van ${esc(isHoofd() ? "het hoofdaccount" : hoofd.email)} niet meer, en het ziet de jouwe niet meer. Er wordt niets weggegooid.</div></div>` : ""}
    ${koppelBlok()}`;
}
// Linken met een koppelcode: B vraagt een code aan, A (het hoofd) vult e-mail + code in, B bevestigt
function koppelBlok() {
  const g = cloud.gebruiker; if (!g) return "";
  const kb = koppelStaat.b, ka = koppelStaat.a, uur = (ms) => fmtTijd(new Date(ms).toISOString());
  const magAanvragen = isHoofd() && !Object.keys(cloud.aliasInfo || {}).length;
  let b = "";
  if (kb?.status === "verzocht") b = `<div class="paneel koppelverzoek">🔗 <b>${esc(kb.van?.email || "")}</b> wil dit account linken. Ken je dit adres niet, of heb je zelf niets ingevuld? Klik dan op Weigeren.
      Na bevestigen zien beide accounts elkaars lijsten, agenda en planning.
      <div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="knop klein prim" data-actie="koppelJa">Bevestigen</button>
      <button type="button" class="knop klein gevaar" data-actie="koppelNee">Weigeren</button></div></div>`;
  else if (kb) b = `<div class="paneel koppelcode"><div class="hint">Jouw koppelcode, geldig tot ${uur(kb.verloopt)}:</div>
      <div class="code" aria-label="Koppelcode">${esc(kb.code.slice(0, 3))} ${esc(kb.code.slice(3))}</div>
      <div class="hint">Log op je <b>hoofdaccount</b> in (mag op een ander apparaat), ga naar <b>Agenda's &amp; accounts → Gelinkte accounts</b> en vul daar
        <b>${esc(g.email)}</b> en deze code in. Daarna vraagt Tijdkompas hier om te bevestigen.</div>
      <button type="button" class="knop klein" data-actie="koppelStop">Code intrekken</button></div>`;
  else if (magAanvragen) b = `<div style="margin-top:8px"><button type="button" class="knop klein" data-actie="koppelVraag">🔢 Koppelcode aanvragen</button>
      <span class="hint">om dít account aan een ander (hoofd)account te linken</span></div>`;
  const a = !isHoofd() ? "" : ka ? `<div class="paneel">⏳ Verzoek verstuurd naar <b>${esc(ka.email || "het andere account")}</b>. Bevestig het daar; dit venster werkt zich vanzelf bij.</div>`
    : `<div class="koppelform" data-koppelform><div class="hint">Code van een ander account invoeren (ook als dat op een ander apparaat is ingelogd):</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
        <input type="email" id="koppelMail" placeholder="e-mailadres van het andere account" autocomplete="off" style="flex:2;min-width:200px">
        <input type="text" id="koppelCode" placeholder="code" maxlength="7" autocomplete="off" autocapitalize="characters" style="flex:1;min-width:90px;text-transform:uppercase;letter-spacing:2px">
        <button type="button" class="knop klein prim" data-actie="koppelGebruik">Linken</button></div></div>`;
  return `<div class="koppelblok" data-familie>${a}${b}</div>`;
}
// Banner op account B zolang er een verzoek klaarstaat
// v202: na inloggen met Google/Microsoft één keer toestemming voor agenda, taken en je eigen map (incl. de verborgen app-opslag voor
// de sleutel van de kluis); daarna gaat alles vanzelf. Ook op een nieuw apparaat (koppelingen staan per apparaat): hooguit één klik.
const WELKOMWEG = "tk_welkomweg";
function welkomOntbreekt() {
  const g = cloud.gebruiker; if (!g || !ingelogd() || beleid.koppelenAlleenBeheerder || localStorage.getItem(WELKOMWEG)) return null;
  const id = ids(), map = eigenOpslagMag() && !opslagStand();   // v228: ontbreekt je eigen opslag, dan vraagt de vaste melding daarom (niet twee keer)
  for (const a of g.aanbieders || []) {
    const soort = a.soort === "google" ? "google" : a.soort === "microsoft" ? "ms" : ""; if (!soort || !id[soort] || !a.email) continue;
    const v = alleVerbindingen().find(x => x.soort === soort && x.email?.toLowerCase() === a.email.toLowerCase());
    const nodig = ["agenda", "taken", ...(map ? ["map", ...(soort === "google" ? ["schijf"] : [])] : [])].filter(x => !v || !heeft(v, x));
    if (nodig.length) return { soort, email: a.email, nodig, nieuw: !v };
  }
  return null;
}
function welkomBanner() {
  const w = welkomOntbreekt(); if (!w) return "";
  const nm = { agenda: "agenda", taken: "taken", map: w.soort === "ms" ? "OneDrive-map" : "Drive-map", schijf: "" };
  const wat = [...new Set(w.nodig.map(x => nm[x]).filter(Boolean))].join(", ").replace(/, ([^,]*)$/, " en $1");
  return `<div class="banner">👋 <span>${w.nieuw ? `Zet Tijdkompas aan voor <b>${esc(w.email)}</b>: geef één keer toestemming voor je ${wat}. Daarna gaat alles vanzelf.`
      : `Op dit apparaat mist nog toestemming voor je ${wat || "kluis"} (${esc(w.email)}).`}</span>
    <button class="knop klein prim" data-actie="welkomKoppel" data-soort="${w.soort}" data-email="${esc(w.email)}" data-w="${w.nodig.join("+")}">Toestemming geven</button>
    <button class="knop klein" data-actie="welkomWeg" style="margin-left:0">Niet nu</button></div>`;
}
// ---------- v228: vaste melding zolang je eigen opslag niet werkt ----------
// Zolang de ingelogde gebruiker geen werkende map Tijdkompas heeft (Google Drive of OneDrive: aan, en hij werkt), om welke reden ook
// (nooit aangezet, niet op dit apparaat, cookies uit, toestemming ontbreekt, verbinding verlopen). Niet in Demo of Lokaal (daar de eigen
// balk) en niet in een beheerde omgeving (beleid.eigenOpslag false). Verdwijnt vanzelf zodra de opslag werkt.
const opslagFunctie = (soort) => soort === "ms" ? "opslag-microsoft" : soort === "google" ? "opslag-google" : "opslag";
/** Waarom werkt deze map niet? "" = hij werkt */
function mapReden(v) {
  if (!functieMag(opslagFunctie(v.soort))) return "cookies";
  if (schil.toestemming[v.id]) return "toestemming";
  if (verlopenSessies.has(v.id) || schijf.verlopen.has(v.id) || schil.fout[v.id] === "verbinding verlopen") return "verlopen";
  // v230: je eigen map telt pas als hij er echt staat (LEESMIJ.txt geschreven en teruggelezen, of een gecontroleerde kopie)
  if (!v.los && heeft(v, "map") && !mapBevestigd(v)) return schil.fout[v.id] && schil.fout[v.id] !== "even geen verbinding" ? "mislukt" : "bezig";
  return "";
}
/** null = je eigen opslag werkt (of de melding hoort hier niet); anders { reden, soort, email, v } */
function opslagStand() {
  if (modus !== "cloud" || !ingelogd() || !eigenOpslagMag() || d().demo) return null;
  const mappen = [...schrijfMappen()], hm = hoofdMap();
  if (hm && !mappen.some(v => v.id === hm.id)) mappen.push(hm);
  // een gelinkt account schrijft (via de wachtrij) in de hoofdopslag van het profiel; heeft dit apparaat daar toegang, dan werkt het ook
  let ho = null; try { ho = profielMag() ? hoofdopslag() : null; } catch {}
  let hoofdHier = true; try { hoofdHier = isHoofdHier(); } catch {}
  if (ho?.id && !hoofdHier) { const v = verbindingVoor(ho); if (v && !mappen.some(x => x.id === v.id)) mappen.push(v); }
  let eerste = null;
  for (const v of mappen) { const r = mapReden(v); if (!r) return null; eerste ||= { reden: r, soort: v.soort, email: v.email, v }; }
  if (eerste) return eerste;
  // nog geen map op dit apparaat: met welk account? De gekozen hoofdopslag van je profiel, anders waarmee je bent ingelogd
  const g = cloud.gebruiker, a = (g.aanbieders || []).find(x => x.soort === "google" || x.soort === "microsoft");
  let soort = a ? (a.soort === "google" ? "google" : "ms") : "", email = a?.email || g.email || "";
  if (ho?.id) { soort = ho.soort; email = ho.email; }
  const anders = !!ho?.id && String(ho.email).toLowerCase() !== String(a?.email || g.email || "").toLowerCase() && !(alleVerbindingen().some(v => v.id === ho.id));
  if (soort && !ids()[soort === "ms" ? "microsoft" : soort]) soort = "";
  return { reden: anders ? "toegang" : functieMag(opslagFunctie(soort)) ? "nooit" : "cookies", soort, email };
}
function opslagBanner() {
  const st = opslagStand(); if (!st) return "";
  const dienst = st.soort === "ms" ? "OneDrive" : st.soort === "google" ? "Google Drive" : "Google Drive of OneDrive";
  const waarom = { nooit: `je ${dienst} is${st.soort ? "" : " hier"} nog niet gekoppeld`, cookies: `je ${dienst} koppelen kan nu niet door je cookie-instellingen`,
    toestemming: `Tijdkompas mist toestemming voor je map in ${dienst}`, verlopen: `de verbinding met je ${dienst} is verlopen`,
    toegang: `dit apparaat kan nog niet bij je hoofdopslag (${dienst})`,
    bezig: `je map Tijdkompas in je ${dienst} wordt aangemaakt…`, mislukt: `de map Tijdkompas in je ${dienst} kon niet worden aangemaakt (${schil.fout[st.v?.id] || "onbekende fout"})` }[st.reden];
  const knop = st.reden === "verlopen" ? `<button type="button" class="knop klein prim" data-actie="vernieuw" data-verbid="${esc(st.v.id)}">Opnieuw verbinden</button>`
    : st.reden === "mislukt" ? `<button type="button" class="knop klein prim" data-actie="opslagKlaar" data-verbid="${esc(st.v.id)}">Opnieuw proberen</button>`
    : st.reden === "bezig" ? ""
    : st.reden === "toestemming" ? `<button type="button" class="knop klein prim" data-actie="schilToestemming" data-verb="${esc(st.v.id)}" data-w="${esc(schil.toestemming[st.v.id] || "map")}">Toestemming geven</button>`
    : st.reden !== "toegang" && st.soort ? `<button type="button" class="knop klein prim" data-actie="opslagKoppel" data-soort="${st.soort}" data-email="${esc(st.email)}">${st.soort === "ms" ? "OneDrive" : "Google Drive"} koppelen</button>`
    : st.reden === "cookies" ? `<button type="button" class="knop klein prim" data-actie="opslagCookies">Cookies activeren</button>` : "";
  return `<div class="banner opslagbalk" role="status" data-opslag="${st.reden}"><span>💾 <b>Nog niet alles wordt in je eigen opslag bewaard:</b> ${esc(waarom)}.
    <small>Tijdkompas bewaart je gegevens voor je privacy en controleerbaarheid in je eigen Google Drive of OneDrive.</small></span>
    ${knop}<button type="button" class="knop klein" data-actie="naarEigenOpslag">Instellen</button></div>`;
}
/** Sleutel van de stand van de melding: verandert hij (bijv. na de eerste kopie of een verlopen verbinding), dan opnieuw tekenen */
const opslagSleutel = () => { try { const st = opslagStand(); return st ? st.reden + "|" + st.soort + "|" + (st.v?.id || "") + "|" + (st.reden === "mislukt" ? schil.fout[st.v.id] : "") : ""; } catch { return ""; } };
function koppelBanner() {
  const kb = koppelStaat.b; if (kb?.status !== "verzocht") return "";
  return `<div class="banner">🔗 <span><b>${esc(kb.van?.email || "")}</b> wil dit account linken aan het Tijdkompas van dat account. Herken je dat adres niet? Weiger dan.</span>
    <button class="knop klein prim" data-actie="koppelJa">Bevestigen</button><button class="knop klein" data-actie="koppelNee" style="margin-left:0">Weigeren</button></div>`;
}
function renderAccount() {
  const k = $("#accountKnop"), g = cloud.gebruiker;
  k.querySelector(".accountTekst").textContent = g ? g.naam.split(" ")[0] + (cloud.fout ? " !" : cloud.bezig ? " ⟳" : "") : modus === "lokaal" ? "Lokaal" : modus === "demo" ? "Demo" : "Inloggen";
  k.querySelector(".avatar").innerHTML = g?.foto ? `<img src="${esc(g.foto)}" alt="" referrerpolicy="no-referrer">` : g ? esc(g.naam[0].toUpperCase()) : "⌂";
  k.title = g ? `${g.email}${cloud.fout ? " · " + cloud.fout : ""}` : "Inloggen";
}
$("#belKnop")?.addEventListener("click", () => meldingenVenster());
$("#accountKnop").addEventListener("click", () => {
  if (modus !== "cloud") { openWelkom(); return; }   // v182: Lokaal/Demo: de welkomstpagina (inloggen, Lokaal, Demo)
  const g = cloud.gebruiker;
  dlg.innerHTML = `<form method="dialog"><div class="dkop"><h2>${g ? "Je account" : "Inloggen bij Tijdkompas"}</h2><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
  <div class="dlijf">
    ${accountBlok()}
    ${g ? "" : `<div class="paneel" style="font-size:14px;line-height:1.55">
      <b>Waarom inloggen?</b>
      <ul style="margin:6px 0 0;padding-left:18px">
        <li>Je planning staat veilig online en is op al je apparaten hetzelfde.</li>
        <li>Lijsten delen met anderen en er samen aan werken.</li>
        <li>Zakelijk én privé: log in met Google of Microsoft, en koppel het andere account er later bij.</li>
      </ul>
      ${d().taken.length && !d().demo ? `<p class="hint" style="margin-bottom:0">Wat je nu op dit apparaat hebt, kun je bij de eerste keer inloggen meenemen.</p>` : ""}
    </div>`}
    <a class="knop" href="#instellingen" data-dactie="naarKoppelingen" style="justify-content:center">🔗 Agenda's &amp; accounts</a>
  </div></form>`;
  dlg.onclick = (e) => {
    const b = e.target.closest("[data-actie],[data-dactie]"); if (!b) return;
    if (b.dataset.dactie === "naarKoppelingen") { voorkeur.zet("instTab", "koppelingen"); dlg.close(); if (location.hash === "#instellingen") render(); return; }
    accountActie(b.dataset.actie, b.dataset.w, () => dlg.close());
  };
  dlg.onclose = () => { dlg.onclick = null; dlg.onclose = null; };
  if (!dlg.open) dlg.showModal();
});

// Inlog-acties (zowel vanuit de dialoog als vanuit Instellingen). De popup opent direct binnen de klik.
function accountActie(a, w, klaar) {
  if (a === "login") {
    login(w).then(() => { klaar?.(); toast("Ingelogd"); }).catch(e => toast(foutTekst(e)));
  } else if (a === "mailLink") {
    const inp = $("#inlogMail"), st = $("#mailStatus");
    stuurInlogLink(inp?.value).then(email => {
      if (st) st.innerHTML = `✉️ Er is een inloglink gestuurd naar <b>${esc(email)}</b>. Open de mail en klik op de link (kijk ook in je spam). Je mag dit venster sluiten.`;
      toast(`Inloglink gestuurd naar ${email}`);
    }).catch(e => toast(foutTekst(e)));
  } else if (a === "mailKoppel") {
    const email = prompt("Welk e-mailadres wil je als gelinkt account toevoegen?\nJe krijgt een mail op dat adres; open de link daarin in déze browser.");
    if (email) stuurInlogLink(email, { koppelen: true })
      .then(m => toast(`Link gestuurd naar ${m}. Open die mail in deze browser, dan wordt het account gekoppeld.`)).catch(e => toast(foutTekst(e)));
  } else if (a === "inlogBij") {
    voegInlogToe(w).then(r => {
      // v229: zelfde e-mailadres als je account: geen tweede account, maar een extra manier van inloggen
      if (r.methode) { toast(`Je kunt nu ook met ${r.soort === "google" ? "Google" : "Microsoft"} inloggen (${r.email}) — hetzelfde account, niets dubbel.`); render(); if (dlg.open) $("#accountKnop").click(); return; }
      const mee = [r.lijsten ? `${r.lijsten} lijsten` : "", r.extra ? "agenda's, takenlijsten en koppelingen" : ""].filter(Boolean).join(" en ");
      const ook = r.microsoft || r.google ? ` Je ${r.microsoft ? "Microsoft" : "Google"}-inlog met dat adres hoort er nu ook bij.` : "";
      toast(`${r.email} is nu gelinkt${mee ? ` — ${mee} zijn meegekomen` : ""}.${ook} Geef dat account bij Instellingen → Overig eigen kleuren.`);
      render(); if (dlg.open) $("#accountKnop").click();
    }).catch(e => toast(foutTekst(e)));
  } else if (a === "inlogWeg") {
    const x = cloud.aliasInfo?.[w];
    if (confirm(`${x?.email || "Dit account"} loskoppelen?\nInloggen met dat account geeft dan weer een eigen, apart Tijdkompas. Alle lijsten blijven gewoon hier staan.`))
      verwijderInlog(w).then(() => { toast("Losgekoppeld"); render(); if (dlg.open) $("#accountKnop").click(); }).catch(e => toast(foutTekst(e)));
  } else if (a === "losVanHoofd") {
    if (confirm("Dit account loskoppelen van het hoofdaccount?\nDaarna is dit weer een eigen, apart Tijdkompas en kunnen jullie elkaars lijsten, agenda en planning niet meer zien. Er wordt niets weggegooid; opnieuw linken kan altijd."))
      losVanHoofd().then(r => { toast(r.daar ? `Losgekoppeld van ${r.hoofd}` : `Losgekoppeld. Bij ${r.hoofd} kon dit account niet worden weggehaald (al losgekoppeld, of verouderde beveiligingsregels); daar kan het nog in de lijst staan tot het ook daar wordt losgekoppeld.`); render(); if (dlg.open) $("#accountKnop").click(); })
        .catch(e => toast(foutTekst(e)));
  } else if (a === "koppelAccount") {
    koppelAccount(w).then(() => { toast("Gekoppeld — je kunt nu met beide accounts inloggen"); location.reload(); }).catch(e => toast(foutTekst(e)));
  } else if (a === "mailBevestig") {
    stuurBevestiging().then(m => toast(`Bevestigingsmail gestuurd naar ${m} — klik op de link en kom daarna hier terug`)).catch(e => toast(foutTekst(e)));
  } else if (a === "mailBevestigd") {
    controleerBevestiging().then(ok => { toast(ok ? "E-mailadres bevestigd ✓" : "Nog niet bevestigd — klik eerst op de link in de mail (kijk ook in je spam)"); if (dlg.open) $("#accountKnop").click(); render(); })
      .catch(e => toast(foutTekst(e)));
  } else if (a === "koppelVraag") {
    vraagKoppelcode().then(() => { render(); if (dlg.open) $("#accountKnop").click(); }).catch(e => toast(foutTekst(e)));
  } else if (a === "koppelGebruik") {
    const f = document.querySelector("dialog[open] [data-koppelform]") || document.querySelector("[data-koppelform]");
    gebruikKoppelcode(f?.querySelector("#koppelMail")?.value, f?.querySelector("#koppelCode")?.value)
      .then(r => { toast(`Verzoek verstuurd — bevestig het op ${r.email}`); document.activeElement?.blur?.(); render(); if (dlg.open) $("#accountKnop").click(); })
      .catch(e => toast(foutTekst(e)));
  } else if (a === "koppelJa" || a === "koppelNee") {
    const van = koppelStaat.b?.van;
    if (a === "koppelJa" && !confirm(`Dit account linken aan ${van?.email || "het andere account"}?\nBeide accounts zien daarna elkaars lijsten, agenda en planning.`)) return true;
    beantwoordKoppel(a === "koppelJa").then(r => { toast(r ? `Gelinkt met ${r.email}` : "Geweigerd"); render(); if (dlg.open) $("#accountKnop").click(); })
      .catch(e => toast(foutTekst(e)));
  } else if (a === "koppelStop") {
    stopKoppelcode(); render(); if (dlg.open) $("#accountKnop").click();
  } else if (a === "uitloggen") {
    if (confirm("Uitloggen? Je planning blijft veilig in je account staan.\nOp dit apparaat worden je gegevens en de toegang tot je agenda's en takenlijsten gewist.")) uitloggen().catch(() => {}).finally(() => { try { klaar?.(); } catch {} toast("Uitgelogd"); setTimeout(() => location.reload(), 700); });   // schoon beginnen: niets van het account blijft in het geheugen
  } else return false;
  return true;
}

// ---------- uitnodigingen ----------
function uitnodigingBanner() {
  return cloud.uitnodigingen.map(u => `<div class="banner">👥 <span><b>${esc(u.van)}</b> nodigt je uit voor ${u.map ? "de map" : "de lijst"} <b>${esc(u.icoon || "")} ${esc(u.naam)}</b>${u.map && u.aantal ? ` (${u.aantal} ${u.aantal === 1 ? "lijst" : "lijsten"})` : ""}.</span>
    <button class="knop klein prim" data-actie="accepteer" data-w="${esc(u.id)}">Doe mee</button><button class="knop klein" data-actie="weiger" data-w="${esc(u.id)}" style="margin-left:0">Nee, dank je</button></div>`).join("");
}

// ---------- agenda-koppel-acties ----------
const verlopenSessies = new Map();
function sessieBanner() {
  const lijst = [...verlopenSessies.values()].filter(v => verbindingen().some(x => x.id === v.id));
  const schijfVerl = [...schijf.verlopen.values()].filter(v => !lijst.some(x => x.id === v.id));
  const laad = ingelogd() ? laadFouten() : [];
  const dub = cloudGeladen() || !ingelogd() ? dubbelePlan().weg.length : 0;
  return (dub >= 3 ? `<div class="banner">🧹 <span>Er staan <b>${dub} taken dubbel</b> in Tijdkompas: de koppeling met je takenlijst haalde ze opnieuw binnen.</span> <button class="knop klein prim" data-actie="dubbelOpruimen">Dubbele taken opruimen</button></div>` : "")
    + (laad.length ? `<div class="banner">⚠️ <span><b>Niet al je lijsten konden worden geladen</b> (${esc(laad[0])}). Tot dat lukt, stemt Tijdkompas niets af met je takenlijsten en agenda's, zodat er niets dubbel of kwijt raakt. Herlaad de pagina of probeer het later nog eens.</span></div>` : "")
    + (cloud.melding ? `<div class="banner">⚠️ <span>${esc(cloud.melding)}</span></div>` : "") + koppelBanner() + opslagBanner() + welkomBanner() + uitnodigingBanner() + lijst.map(v => `<div class="banner">🔑 ${v.token ? `De koppeling met <b>${esc(v.email)}</b> is verlopen.` : `<span>De koppeling met <b>${esc(v.email)}</b> is op dit apparaat (nog) niet verbonden.</span>`}<button class="knop klein" data-actie="vernieuw" data-verbid="${esc(v.id)}">${v.token ? "Opnieuw verbinden" : "Verbinden"}</button></div>`).join("")
    + schijfVerl.map(v => `<div class="banner">🔑 De verbinding met je ${esc(naamVan(v.id))} is verlopen — wijzigingen staan veilig op dit apparaat en gaan mee zodra je opnieuw verbindt.<button class="knop klein" data-actie="vernieuw" data-verbid="${esc(v.id)}">Opnieuw verbinden</button></div>`).join("");
}
// doel: "agenda" of "schijf"; lijstId: na het koppelen van een schijf deze lijst er meteen naartoe verplaatsen
// doel: "agenda", "taken", "agenda+taken" of "schijf"; email: een bestaand account uitbreiden
/** v228: welke functie (cookies) een koppeling nodig heeft: je eigen map → opslag, een lijst in je Drive → schijf, anders koppelen */
const koppelFunctie = (soort, doel) => { const s = soort === "ms" ? "microsoft" : "google", d = String(doel).split("+");
  return d.includes("map") ? "opslag-" + s : d.length === 1 && d[0] === "schijf" ? "schijf-" + s : "koppel-" + s; };
/** v228: staat er iets uit in je cookie-instellingen? Dan het venster "Dit kan nu niet …"; na 'Cookies voor … activeren' eerst de inlog
 *  van Google/Microsoft laden en dan opnieuw (het venster moet vlak na de klik open). → true = ga door */
function koppelCookies(functie, soort, opnieuw) {
  if (modus === "demo") return true;   // in de Demo zegt koppelenUit waarom het niet kan (geen cookiekwestie)
  return vraagCookies(functie, () => { klaarVoorKoppelen(soort).then(() => opnieuw()); });
}
/** v228: een fout omdat iets uit staat in je cookie-instellingen (e.cookies, zie koppeling.js) → het venster in plaats van een melding */
function cookieFout(e, soort, opnieuw) {
  if (!e?.cookies) return false;
  vraagCookies(e.cookies, () => { klaarVoorKoppelen(soort).then(() => opnieuw()); });
  return true;
}
async function doeKoppel(soort, doel = "agenda+taken", lijstId = null, email = "") {
  const opnieuw = () => doeKoppel(soort, doel, lijstId, email);
  if (!koppelCookies(koppelFunctie(soort, doel), soort, opnieuw)) return;
  try {
    const doelen = doel.split("+");
    const v = await (soort === "ms" ? koppelMs(doelen, email) : koppelGoogle(doelen, email));
    if (doelen.includes("agenda") || doelen.includes("taken")) {
      if (doelen.includes("agenda")) await doeOphalen(true);
      if (doelen.includes("taken")) await doeTakenSync(true);
      const wel = doelen.filter(x => heeft(v, x)), niet = doelen.filter(x => !heeft(v, x)), nm = (x) => x === "agenda" ? "agenda" : "takenlijsten";
      toast(`${wel.map(nm).join(" en ").replace(/^./, c => c.toUpperCase())} van ${v.email} gekoppeld${niet.length ? ` (zonder ${niet.map(nm).join(" en ")}; dat kan later met ＋)` : ""}`);
      // v202: in één keer ook de eigen map (en de app-opslag voor de kluissleutel): map, kopie, schil-lijsten en kluis gaan vanzelf
      // v230: de map meteen met LEESMIJ.txt (ook als er nog niets in hoeft), daarna pas de kopie
      if (doelen.includes("map") && heeft(v, "map")) {
        startSchil(); startSchilLijst(); render();
        if (await mapAanmaken(v)) kopieerAlles({ altijd: true }).catch(() => {});
      }
      if (doelen.includes("map") || doelen.includes("schijf")) kluisStart();
    }
    else if (doelen.includes("map")) {
      if (!heeft(v, "map")) throw new Error("Geen toestemming voor de map Tijdkompas gekregen; probeer opnieuw en vink het aan");
      toast(`Map Tijdkompas in je ${soort === "ms" ? "OneDrive" : "Google Drive"} (${v.email}) wordt aangemaakt…`);
      startSchil(); startSchilLijst(); render();
      if (!await mapAanmaken(v)) return;   // v230: eerst de map met LEESMIJ.txt; lukt dat niet, dan de fout (en de melding bovenin blijft)
      kluisStart();
      const voor = schil.stand[v.id]?.t || "";
      await kopieerAlles({ altijd: true });
      toast(kopieUitslag(v, voor));
    }
    else {
      toast(`${soort === "ms" ? "OneDrive" : "Google Drive"} van ${v.email} gekoppeld`);
      startSchijf(); await synchroniseerAlles();
      if (lijstId) await doeVerplaats(lijstId, v.id);
    }
  } catch (e) { if (!cookieFout(e, soort, opnieuw)) toast(e.message || String(e)); }
  render();
}
/** v230: de map Tijdkompas meteen aanmaken met LEESMIJ.txt en controleren. → gelukt? (bij een fout: toast met de fout van Google/Microsoft) */
async function mapAanmaken(v) {
  const dienst = v.soort === "ms" ? "OneDrive" : "Google Drive";
  try { await mapKlaar(v); toast(`Map Tijdkompas staat in je ${dienst} ✓ (${mapPlek(v)}, met LEESMIJ.txt)`); render(); return true; }
  catch (e) {
    if (!cookieFout(e, v.soort, () => doeKoppel(v.soort, "map", null, v.email)))
      toast(`De map Tijdkompas in je ${dienst} kon niet worden aangemaakt: ${schil.fout[v.id] || e.message || e}`);
    render(); return false;
  }
}
/** Wat er na de eerste kopie echt is gebeurd (geen "gelukt" als de kopie stil oversloeg) */
function kopieUitslag(v, voor) {
  const dienst = v.soort === "ms" ? "OneDrive" : "Google Drive", st = schil.stand[v.id] || {}, f = schil.fout[v.id];
  if (f) return `Map Tijdkompas staat klaar in je ${dienst}, maar de kopie lukte niet: ${f}`;
  if (!schrijfMappen().some(x => x.id === v.id)) return `Map Tijdkompas staat klaar in je ${dienst} (met LEESMIJ.txt). Je gegevens zelf gaan naar je hoofdopslag (${hoofdopslag()?.email || "een ander account"}).`;
  if (st.gecontroleerd && st.t && st.t !== voor) return `Map Tijdkompas staat in je ${dienst}, met je gegevens erin (gecontroleerd ✓)`;
  return `Map Tijdkompas staat klaar in je ${dienst} (met LEESMIJ.txt). Je gegevens komen erin zodra alles geladen is.`;
}
async function doeVerplaats(lijstId, vId) {
  const o = overzicht(lijstId); if (!o) return;
  try {
    await verplaats(lijstId, vId || null);
    toast(vId ? `„${o.naam}” staat nu in je ${naamVan(vId)}` : `„${o.naam}” staat nu ${ingelogd() ? "in de Tijdkompas-cloud" : "in deze browser"}`);
  } catch (e) { toast(e.message || String(e)); }
  render();
}
async function doeVernieuw(v) {
  if (!v) return;
  if (!koppelCookies(v.soort === "ms" ? "koppel-microsoft" : "koppel-google", v.soort, () => doeVernieuw(v))) return;   // v228
  try {
    await vernieuw(v); verlopenSessies.delete(v.id); schijf.verlopen.delete(v.id); toast("Opnieuw verbonden");
    if (heeft(v, "agenda")) await doeOphalen(true);
    if (heeft(v, "schijf")) await synchroniseerAlles();
    if (heeft(v, "taken")) await doeTakenSync(true);
  } catch (e) { if (!cookieFout(e, v.soort, () => doeVernieuw(v))) toast(e.message); }
  render();
}
/** Afstemmen (takenlijsten, agenda's) alleen als alles geladen is: met half geladen gegevens lijkt een lijst leeg en haalt de koppeling alles opnieuw binnen */
const magAfstemmen = () => !ingelogd() || allesEchtGeladen();
async function doeOphalen(stil = false) {
  if (!magAfstemmen()) return;
  const links = d().agendaLinks || [];
  if (!verbindingen().length && !links.length) return;
  const r = verbindingen().length ? await verversAgendas() : { verlopen: [], fouten: [], netwerk: [] };
  const linkNet = [];
  if (links.length) { r.fouten.push(...await verversLinks(linkNet)); d().agendaSync = new Date().toISOString(); bewaar(); }
  r.verlopen.forEach(v => verlopenSessies.set(v.id, v));
  reisStraks(3000);
  const net = [...(r.netwerk || []).map(v => v.email), ...linkNet];
  if (net.length) netwerkMis("agenda", net); else netwerkGelukt("agenda");
  if (r.fouten.length) r.fouten.forEach(f => waarschuw(f, { waar: "koppelingen" }));
  else if (!stil) toast(net.length ? `Niet alles kon opgehaald worden: geen verbinding met ${net.join(", ")} — straks opnieuw` : `Agenda's opgehaald (${d().bezet.filter(b => verbindingVanBron(b.bron)).length} afspraken)`);
}
// ---------- geen internet (net wakker uit de slaapstand, wifi wisselt, offline) ----------
// Dan zegt de browser alleen "Failed to fetch". Dat is geen fout van je koppeling: geen melding, maar straks vanzelf opnieuw
// (na een minuut, en zodra de browser weer online is). Houdt het lang aan terwijl je wel internet lijkt te hebben, dan één keer uitleg.
function netwerkMis(wat, wie = []) {
  netwerkStand.wat.set(wat, wie);
  if (!netwerkStand.sinds) netwerkStand.sinds = Date.now();
  clearTimeout(netwerkStand.timer); netwerkStand.timer = setTimeout(netwerkOpnieuw, 60e3);
  if (!netwerkStand.gemeld && navigator.onLine !== false && Date.now() - netwerkStand.sinds > 2 * 3600e3) {
    netwerkStand.gemeld = true;
    const namen = [...new Set([...netwerkStand.wat.values()].flat())].join(", ");
    waarschuw(`${namen || "Google/Microsoft"}: al ruim 2 uur geen verbinding, terwijl je wel online lijkt te zijn. Werkt je internet? Blijft het zo, verbind het account dan opnieuw (Instellingen → Agenda's & accounts).`, { waar: "koppelingen" });
  }
}
function netwerkGelukt(wat) {
  netwerkStand.wat.delete(wat);
  if (!netwerkStand.wat.size) { netwerkStand.sinds = 0; netwerkStand.gemeld = false; clearTimeout(netwerkStand.timer); netwerkStand.timer = null; }
}
function netwerkOpnieuw() {
  clearTimeout(netwerkStand.timer); netwerkStand.timer = null;
  if (!netwerkStand.wat.size) return;
  if (navigator.onLine === false) { netwerkStand.timer = setTimeout(netwerkOpnieuw, 60e3); return; }   // het 'online'-signaal komt vanzelf
  const wat = [...netwerkStand.wat.keys()];
  if (wat.includes("agenda")) doeOphalen(true).catch(() => {});
  if (wat.includes("taken")) doeTakenSync(true).catch(() => {});
  if (wat.includes("naarAgenda")) doeNaarAgenda(null, { stil: true, opnieuw: true }).catch(() => {});
}
addEventListener("online", () => {
  if (netwerkStand.wat.size) { clearTimeout(netwerkStand.timer); netwerkStand.timer = setTimeout(netwerkOpnieuw, 3000); }
  if (!blijvendKan) blijvendMogelijk().then(k => { if (k && !blijvendKan) { blijvendKan = k; if (location.hash === "#instellingen") render(); } });
});
const MIJN_TAB = uid();
async function doeTakenSync(stil = true, { herstel = false } = {}) {
  // v204: met de knop (stil = false) nooit meer stil niets doen: zeg waarom het niet kan
  const waarom = (t) => { if (!stil) toast(t); };
  if (!takenVerbindingen().length) return waarom("Er is geen takenlijst gekoppeld (Instellingen → Agenda's & accounts)");
  if (doeTakenSync.bezig && Date.now() - (doeTakenSync.sinds || 0) < 120e3) return waarom("Taken worden al gesynchroniseerd, even geduld…");
  if (!magAfstemmen()) return waarom("Nog niet al je lijsten zijn geladen; synchroniseren kan zodra dat gelukt is");
  // Eén venster tegelijk (over al je apparaten en accounts): anders haalden twee vensters dezelfde nieuwe taak allebei binnen.
  // De knop gaat altijd door; een slot van een apparaat waarvan de klok ver voorloopt telt niet (slotVrij).
  if (!slotVrij(d().takenSyncSlot, MIJN_TAB, Date.now(), !stil)) return;
  d().takenSyncSlot = { id: MIJN_TAB, tot: Date.now() + SLOTDUUR }; bewaar({ stil: true });
  doeTakenSync.bezig = true; doeTakenSync.sinds = Date.now();
  if (stil) {
    await new Promise(ok => setTimeout(ok, 4000));                    // even wachten: claimde een ander venster tegelijk?
    if (d().takenSyncSlot?.id !== MIJN_TAB || !magAfstemmen()) { doeTakenSync.bezig = false; return; }
  } else toast("Taken synchroniseren…");
  try {
    // v206: eerste keer (per lijst) of met de knop: verloren koppelingen herstellen; eerst een herstelpunt
    if (herstel || Object.values(d().takenlijsten || {}).some(x => x.lijst && x.herstelV !== HERSTELV)) await maakHerstelpunt("vóór koppelingen met je takenlijst herstellen").catch(() => {});
    const r = await syncTaken({ maakLijst: maakTakenLijst, herstel });
    if (r.gekoppeld || r.samengevoegd) toast(`🔗 ${r.gekoppeld} ${r.gekoppeld === 1 ? "taak" : "taken"} opnieuw gekoppeld, ${r.samengevoegd} dubbele samengevoegd`);
    else if (herstel) toast("Alle koppelingen met je takenlijst waren in orde");
    r.verlopen.forEach(v => verlopenSessies.set(v.id, v));
    if (r.netwerk?.length) netwerkMis("taken", r.netwerk.map(v => v.email)); else netwerkGelukt("taken");
    if (r.fouten.length) r.fouten.forEach(f => waarschuw(f, { waar: "koppelingen", details: (r.twijfel || []).find(x => x.tekst === f)?.details || null }));
    else if (!stil && r.verlopen.length) toast(`Synchroniseren lukte niet: de koppeling met ${r.verlopen.map(v => v.email).join(", ")} is verlopen. Verbind opnieuw (balk bovenaan).`);
    else if (!stil && r.netwerk?.length) toast("Synchroniseren lukte niet: geen verbinding met internet. Het wordt straks vanzelf opnieuw geprobeerd.");
    else if (!stil || r.binnen || r.weg) toast(`Taken bijgewerkt: ${r.binnen} binnengehaald, ${r.naar + r.bij} gewijzigd, ${r.weg} weg`);
  } catch (e) { waarschuw("Taken synchroniseren mislukt: " + (e?.message || e), { waar: "koppelingen" }); }
  finally {
    doeTakenSync.bezig = false; takenLaatst = takenAfdruk();
    // slot meteen vrijgeven: anders wachtte een ander venster (of dit venster na herladen) tot 2,5 minuut
    if (d().takenSyncSlot?.id === MIJN_TAB) { d().takenSyncSlot = { id: MIJN_TAB, tot: 0 }; bewaar({ stil: true }); }
  }
  render();
}
// ---------- Google Taken / Microsoft To Do automatisch bijhouden ----------
// Wijzig je hier iets in een gekoppelde lijst (ook vanaf een gelinkt account of ander apparaat), dan gaat het binnen
// een paar seconden naar Google/Microsoft. Zolang de app open staat, wordt elke 1,5 minuut opgehaald wat daar veranderde.
function takenAfdruk() {
  const l = new Set(Object.values(d().takenlijsten || {}).map(x => x.lijst).filter(Boolean));
  if (!l.size) return "";
  return JSON.stringify([...d().taken, ...d().projecten].filter(x => l.has(x.overzicht))
    .map(x => [x.id, x.titel, x.status, x.notitie, x.deadline, x.streef, x.project, x.urgent, x.belangrijk, x.overzicht, x.wie, x.schatting]));
}
let takenLaatst = "", takenTimer = null;
function takenStraks(ms = 2500) {
  clearTimeout(takenTimer);
  takenTimer = setTimeout(() => { if (doeTakenSync.bezig) takenStraks(3000); else doeTakenSync(true); }, ms);
}
// ---------- reistijd als voorlopige afspraak in je agenda (zie sync.js) ----------
let reisTimer = null;
function reisStraks(ms = 20000) {
  clearTimeout(reisTimer);
  if (!reisNaarAgendaAan() || !verbindingen().length) return;
  reisTimer = setTimeout(async () => {
    if (document.visibilityState === "hidden") { reisStraks(60000); return; }
    try { const r = await zetReisNaarAgendas(); meldReis(r, true); if (r.wacht) reisStraks(30000); } catch (e) { console.warn(e); }
  }, ms);
}
let laatsteReisFout = "";
/** Uitkomst van reistijd-wegschrijven laten zien (stil: alleen bij een nieuwe fout of als er iets veranderde) */
function meldReis(r, stil = false) {
  if (r.bezig) { if (!stil) toast("Bezig met reistijden wegschrijven…"); return; }
  if (r.reden) { if (!stil) toast(r.reden === "uit" ? "Reistijd in je agenda staat uit (Instellingen → Locaties)" : "Koppel eerst je Google- of Outlook-agenda (Instellingen → Agenda's & accounts)"); return; }
  const f = r.fouten?.[0] || "";
  if (f && (f !== laatsteReisFout || !stil)) toast("⚠️ Reistijd naar je agenda lukte niet: " + f);
  laatsteReisFout = f;
  if (!stil && !f) toast(`🚗 Reistijd in je agenda: ${r.staat || 0} van ${r.totaal || 0} staan erin${r.nieuw ? ` (${r.nieuw} nieuw)` : ""}${r.weg ? `, ${r.weg} verouderde weggehaald` : ""}${r.wacht ? ` · ${r.wacht} wachten nog op de routeberekening` : ""}${r.zonderDoel ? ` · ${r.zonderDoel} zonder agenda om in te schrijven` : ""}${!r.totaal ? " — er is (de komende 2 weken) geen reistijd te zetten: staan je thuis- en werkadres en de afspraaklocaties goed?" : ""}`);
  if (r.nieuw || r.weg) render();
}
let reisAfdruk = "";
opslag.luister(() => {     // afspraken, werktijden, locaties of instellingen veranderd: reistijd in de agenda bijwerken
  const a = JSON.stringify([d().bezet.length, d().bezet.at(-1)?.start, d().locaties.map(l => l.adres), d().instellingen.vervoer, d().overzichten.map(o => o.tijden), Object.keys(d().verborgen || {}).length, d().afspraakPlaats]);
  if (a !== reisAfdruk) { reisAfdruk = a; reisStraks(); }
});
setInterval(() => reisStraks(1000), 10 * 60e3);
reisStraks(15000);
const takenGekoppeld = () => takenVerbindingen().length && Object.values(d().takenlijsten || {}).some(x => x.lijst);
opslag.luister(() => {
  if (doeTakenSync.bezig || !takenGekoppeld()) return;
  const a = takenAfdruk();
  if (a !== takenLaatst) { takenLaatst = a; takenStraks(); }
});
takenLaatst = takenAfdruk();
setInterval(() => { if (document.visibilityState !== "hidden" && takenGekoppeld()) doeTakenSync(true); }, 90e3);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && takenGekoppeld() && Date.now() - new Date(d().takenSync || 0) > 30e3) doeTakenSync(true);
});
async function doeNaarAgenda(alleen = null, { stil = false, opnieuw = false } = {}) {
  if (!magAfstemmen()) return { nieuw: 0, bij: 0, weg: 0, verlopen: [], fouten: [] };
  const r = await zetNaarAgendas({ alleen });
  r.verlopen.forEach(v => verlopenSessies.set(v.id, v));
  if (r.netwerk?.length) netwerkMis("naarAgenda", r.netwerk.map(v => v.email)); else if (!alleen) netwerkGelukt("naarAgenda");
  if (r.fouten.length) r.fouten.forEach(f => waarschuw(f, { waar: "koppelingen" }));
  else if (opnieuw) { /* stille herhaling na een netwerkstoring */ }
  else if (!stil && r.netwerk?.length) toast(`Geen verbinding met ${r.netwerk.map(v => v.email).join(", ")}: je agenda wordt bijgewerkt zodra er weer internet is`);
  else if (stil) { if (r.nieuw || r.weg) toast(`In je agenda gezet wat je vanuit een ander account inplande (${r.nieuw} nieuw${r.weg ? `, ${r.weg} weg` : ""})`); }
  else toast(`Agenda bijgewerkt: ${r.nieuw} nieuw, ${r.bij} gewijzigd, ${r.weg} verwijderd${r.verlopen.length ? " — log opnieuw in voor de rest" : ""}`);
  render();
}

// ---------- editor ----------
let inplannenNa = false;
// Projecten om een taak in te zetten: deelprojecten (tussendoelen) ingesprongen onder hun langlopende project
function projectOpties(gekozen) {
  const mag = (p) => p.status !== "klaar" || p.id === gekozen;
  const opt = (p, diep) => `<option value="${p.id}" ${p.id === gekozen ? "selected" : ""}>${diep ? "\u2003🏁 " : pIcoon(p) + " "}${esc(p.titel)}</option>`;
  return d().projecten.filter(p => mag(p) && !ouderVan(p)).sort((a, b) => vanGekoppeld(a) - vanGekoppeld(b) || alfa(a, b))
    .map(p => opt(p, false) + (isLang(p) ? deelprojecten(p.id).filter(mag).sort(alfa).map(x => opt(x, true)).join("") : "")).join("");
}
// Kort- of langlopend, en wat het doel is; bij een langlopend project de tussendoelen (deelprojecten)
function looptijdBlok(c, item) {
  const lang = c.looptijd === "lang";
  const ouders = d().projecten.filter(p => isLang(p) && p.id !== item?.id && (p.status !== "klaar" || p.id === c.ouder)).sort((a, b) => vanGekoppeld(a) - vanGekoppeld(b) || alfa(a, b));
  const deel = item ? deelprojecten(item.id).sort((a, b) => (a.status === "klaar") - (b.status === "klaar") || alfa(a, b)) : [];
  return `<div class="looptijd">
    <div class="chips looptijdkeuze">
      <button type="button" data-looptijd="kort" aria-pressed="${!lang}" title="Met een duidelijk eind: iets wat je oplevert">🏁 Kortlopend</button>
      <button type="button" data-looptijd="lang" aria-pressed="${lang}" title="Doorlopend: geen eind in zicht, of nog niet geformuleerd">♾️ Langlopend</button></div>
    <div class="hint">${lang ? "Doorlopend, zonder (zicht op een) eind. Knip het op in kortlopende deelprojecten: tussendoelen met een duidelijk resultaat, en eventueel een deadline."
      : "Een duidelijk eind: iets wat je oplevert. Hoort het bij iets groters wat doorloopt, kies dat dan bij „Onderdeel van”."}</div>
    <label class="veld">${lang ? "🧭 Stip op de horizon <small class=\"hint\">(mag vaag, of nog leeg)</small>" : "🏁 Wat lever je op? <small class=\"hint\">(het eindresultaat)</small>"}
      <input type="text" name="doel" value="${esc(c.doel || "")}" maxlength="300" placeholder="${lang ? "bv. Een camper waarmee we maanden kunnen rondreizen" : "bv. Auto genoeg omgebouwd om deze zomer als camper naar Spanje te gaan"}"></label>
    ${!lang && ouders.length ? `<label class="veld">Onderdeel van <small class="hint">(tussendoel van een langlopend project)</small><select name="ouder"><option value="">— staat op zichzelf —</option>${ouders.map(p => `<option value="${p.id}" ${p.id === c.ouder ? "selected" : ""}>${pIcoon(p)} ${esc(p.titel)}</option>`).join("")}</select></label>` : ""}
    ${lang ? `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">🏁 Tussendoelen (deelprojecten)</div>
      <div class="lijst">${deel.map(dp => { const v = projectVoortgang(dp), dl = doelDatum(dp);
        return `<button type="button" class="linkrij deelrij${dp.status === "klaar" ? " klaar" : ""}" data-deelopen="${dp.id}"><span>${dp.status === "klaar" ? "✓" : "🏁"}</span><span><b>${esc(dp.titel)}</b>${dp.doel ? `<small class="hint"> · ${esc(dp.doel)}</small>` : ""}</span>
          <span class="hint">${v.totaal ? `${v.klaar}/${v.totaal} taken` : "nog geen taken"}${dl ? ` · ${fmtDatum(dl)}` : ""}</span></button>`; }).join("") || `<div class="hint">Nog geen tussendoelen. Wat is een mooi, haalbaar eerste resultaat?</div>`}</div>
      <button type="button" class="knop klein" data-actie="tussendoel" style="margin-top:6px">＋ Tussendoel</button></div>` : ""}
  </div>`;
}
function openEditor(item, standaard = {}, { terug = null, naNieuw = null } = {}) {
  const nieuw = !item;
  const type = item?.type || standaard.type || "taak";
  const c = structuredClone(item || {
    type, titel: "", notitie: "", urgent: false, belangrijk: true, deadline: "", streef: "", schatting: 0, werkelijk: 0,
    status: "open", links: [], gedeeldMet: [], project: null, overzicht: standaardLijst(),
    wie: [mijnId()], wachtOp: [], ...standaard,
  });
  if (type === "taak") { c.wie = [...wie(c)]; c.wachtOp ||= []; c.koersId = item ? koersVan(item)?.id || "" : standaard.koersId || ""; }
  if (c.project && !standaard.overzicht && nieuw) c.overzicht = project(c.project)?.overzicht || c.overzicht;
  const isProj = type === "project";
  if (isProj) { c.looptijd = c.looptijd === "lang" ? "lang" : "kort"; c.doel ||= ""; c.ouder ||= ""; }
  // v213: na een upload alleen hertekenen als dít venster nog openstaat (niet een ander venster overschrijven)
  const vensterId = uid();
  const naBestand = () => {
    if (!dlg.open || !dlg.querySelector(`#editForm[data-venster="${vensterId}"]`)) return;
    lees(); c.bestanden = structuredClone(actueel(item)?.bestanden || []); teken();
  };

  const teken = () => {
    const q = kwadrant(c);
    const v = isProj && !nieuw ? projectVoortgang(item) : null;
    const losse = isProj && !nieuw ? d().taken.filter(t => !t.project && t.status !== "klaar" && t.overzicht === c.overzicht) : [];
    dlg.innerHTML = `<form method="dialog" id="editForm" data-venster="${vensterId}">
    <div class="dkop"><span class="soort" style="color:${ovKleur(c.overzicht)}">${isProj ? pIcoon(c) + " Project" : "○ Taak"}</span>
      ${!nieuw && c.status === "klaar" ? `<span class="tag" style="color:var(--groen);border-color:var(--groen)">✓ afgerond</span>` : ""}
      <button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      ${isProj ? `<div class="titelrij"><button type="button" class="emojiknop" data-emoji="project" data-pemoji title="Icoon van het project (komt ook in je agenda)" aria-label="Icoon kiezen">${pIcoon(c)}</button>` : ""}
      <input class="grootTitel" type="text" name="titel" maxlength="${GRENS.titel}" value="${esc(c.titel)}" placeholder="${isProj ? "Naam van het project" : "Wat moet er gebeuren?"}" required ${!nieuw && aiActie(c) ? "" : "autofocus"}>
      ${nieuw ? "" : aiActieBlok(c)}
      ${isProj && !nieuw ? projectAlleKnoppen(item) : ""}
      ${isProj ? `${c.icoon ? `<button type="button" class="x" data-pemojiweg title="Terug naar de ruit">✕</button>` : ""}</div>
      <label class="veld">Korte naam voor in de agenda <small class="hint">(mag leeg; dan de hele naam)</small><input type="text" name="kort" value="${esc(c.kort || "")}" maxlength="40" placeholder="bv. Camper"></label>
      ${looptijdBlok(c, item)}` : ""}
      ${!nieuw && isAi(c) ? "" : omschrijvingVeld(c)}
      <div class="rij">
        <label class="veld">Lijst<select name="overzicht">${boom().filter(r => r.soort === "map" || !r.x.slot || r.x.id === c.overzicht).map(r => r.soort === "map"
          ? `<option disabled>${"\u2003".repeat(r.diepte)}${esc(r.x.icoon)} ${esc(r.x.naam)}</option>`
          : `<option value="${r.x.id}" ${r.x.id === c.overzicht ? "selected" : ""}>${"\u2003".repeat(r.diepte)}${esc(r.x.icoon)} ${esc(r.x.naam)}</option>`).join("")}</select></label>
        ${isProj ? "" : `<label class="veld">Project<select name="project"><option value="">— losse taak —</option>${projectOpties(c.project)}</select></label>`}
        ${(() => { const ander = boom().filter(r => r.soort !== "map" && !r.x.slot && r.x.id !== c.overzicht); if (!ander.length) return "";
          const aan = new Set(c.ookIn || []);
          return `<details class="veld ookin"${aan.size ? " open" : ""}><summary>Ook tonen in${aan.size ? ` <small class="hint">(${aan.size})</small>` : ""}</summary>
            <div class="hint">Het blijft in de lijst hierboven staan (daar wordt het ook ingepland en gesynchroniseerd), maar je ziet het ook bij deze lijsten.${isProj ? " Geldt ook voor de taken in dit project." : ""}</div>
            ${ander.map(r => `<label class="ookinvink"><input type="checkbox" name="ookIn" value="${esc(r.x.id)}"${aan.has(r.x.id) ? " checked" : ""}> ${esc(r.x.icoon)} ${esc(r.x.naam)}</label>`).join("")}</details>`; })()}
        <label class="veld">📍 Locatie<select name="locatie">${(() => { const volg = locatie(effectieveLocatie({ ...c, locatie: "" }));
          return `<option value="">${volg ? "Zoals " + (c.project && !isProj ? "project/" : "") + "lijst: " + esc(volg.naam) : "Geen vaste plek"}</option>` +
            d().locaties.map(l => `<option value="${l.id}" ${l.id === c.locatie ? "selected" : ""}>${esc(l.icoon)} ${esc(l.naam)}${l.reistijd ? ` (${l.reistijd} min)` : ""}</option>`).join(""); })()}</select></label>
      </div>
      ${isProj ? "" : wieBlok(c)}
      ${isProj && c.looptijd === "lang" ? "" : `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Urgent / belangrijk</div>
        <div class="minimatrix">${["doen", "plannen", "delegeren", "schrappen"].map(k => `<button type="button" data-q="${k}" style="--qk:${qKleur(k)}" aria-pressed="${k === q}"><b style="color:${qKleur(k)}">${KWADRANTEN[k].naam}</b><small>${KWADRANTEN[k].sub}</small></button>`).join("")}</div></div>`}
      ${isProj && c.looptijd === "lang" ? "" : `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Impact / inspanning ${impactVak(c) ? `<button type="button" class="knop klein" data-iq="nog" style="padding:1px 8px;font-size:12px">wissen</button>` : `<small class="hint">(nog niet ingedeeld)</small>`}</div>
        <div class="minimatrix">${["quickwin", "groot", "opvul", "vermijd"].map(k => `<button type="button" data-iq="${k}" style="--qk:${IMPACTVAKKEN[k].kleur}" aria-pressed="${k === impactVak(c)}"><b style="color:${IMPACTVAKKEN[k].kleur}">${IMPACTVAKKEN[k].icoon} ${IMPACTVAKKEN[k].naam}</b><small>${IMPACTVAKKEN[k].sub}</small></button>`).join("")}</div></div>`}
      ${isProj && c.looptijd === "lang" ? "" : `<div class="rij">
        <label class="veld" title="Wanneer het absoluut af moet zijn">⏰ Deadline (moet echt af)<input type="date" name="deadline" value="${c.deadline || ""}"></label>
        <label class="veld" title="Wanneer jij het af wilt hebben: eerder voor marge, of later als de deadline niet haalbaar is. Het inplannen mikt hierop.">🎯 Streefdatum (wanneer jij het af wilt)<input type="date" name="streef" value="${c.streef || ""}"></label>
        <label class="veld">Geschatte tijd<input type="text" name="schatting" value="${fmtDuur(c.schatting)}" placeholder="bv. 1u30"></label>
        <label class="veld">Werkelijke tijd<input type="text" name="werkelijk" value="${fmtDuur(c.werkelijk)}" placeholder="achteraf"></label>
      </div>`}
      ${!nieuw && c.status === "klaar" ? `<div class="rij"><label class="veld">✓ Afgerond op<input type="datetime-local" name="klaarOp" value="${lokaalDT(c.klaarOp || new Date())}"></label>
        ${c.klaarDoor && !isIk(c.klaarDoor) ? `<span class="hint" style="align-self:end">door ${esc(naamVanPersoon(c.klaarDoor, overzicht(c.overzicht)))}</span>` : ""}</div>` : ""}
      ${aiEditorBlok(c, item, nieuw)}
      ${isProj ? "" : afhBlok(c, item)}
      ${isProj ? "" : koersBlok(c, item)}
      ${v && v.schatTaken ? `<div class="vergelijk">Som van de taken: ${fmtDuur(v.schatTaken)} geschat · ${fmtDuur(v.werkelijk) || "0"} besteed · ${v.klaar}/${v.totaal} klaar</div>` : ""}
      <label class="veld">Notitie${spraakVak(`<textarea name="notitie" maxlength="${GRENS.notitie}" placeholder="Context, afspraken, volgende stap…">${esc(c.notitie)}</textarea>`)}</label>

      <div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Mails &amp; links</div>
        <div class="lijst" id="links">${(c.links || []).map((l, i) => { const inf = linkInfo(l.url); return `<div class="linkrij"><span>${esc(inf.icoon)}</span><a href="${esc(veiligeUrl(l.url) || "#")}" target="_blank" rel="noopener noreferrer">${esc(l.label || inf.label)}</a><span class="hint">${esc(inf.label)}</span><button type="button" class="x" data-linkweg="${i}" aria-label="Verwijderen">✕</button></div>`; }).join("")}
        <div class="linkrij"><span>🔗</span><input type="url" id="nieuweLink" placeholder="Plak link van een mail (Gmail/Outlook), document…"><input type="text" id="nieuwLabel" placeholder="omschrijving (optioneel)" style="max-width:180px"><button type="button" class="knop klein" data-actie="linkBij">Koppel</button></div></div></div>
      ${bestandenBlok(c, item, nieuw)}

      ${isProj ? (nieuw ? `<label class="veld">Opdelen in taken — één per regel, optioneel met ~duur<textarea name="opdeling" placeholder="Slides opzetten ~2u&#10;Testopstelling controleren ~1u30&#10;Generale repetitie ~1u"></textarea></label>`
        : `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">${c.looptijd === "lang" ? "Losse taken in dit project <small class=\"hint\">(doorlopend werk; wat bij een tussendoel hoort, zet je in dat deelproject)</small>" : "Taken in dit project"}</div>
          <div class="lijst subtaken">${takenVan(item.id).sort((a, b) => (a.status === "klaar") - (b.status === "klaar") || prioriteit(b) - prioriteit(a)).map(t => `<div class="item ${t.status === "klaar" ? "klaar" : ""}${actieKlasse(t)}" data-sub="${t.id}" style="--ok:${ovKleur(t.overzicht)}">
            <button class="vink" type="button" data-subvink="${t.id}">${t.status === "klaar" ? "✓" : ""}</button><div class="ibody"><div class="ititel">${esc(t.titel)}</div><div class="imeta">${qTag(t)}${datumTags(t)}</div>${aiBalk(t)}</div>${duurTekst(t)}
            ${t.status === "klaar" ? "" : `<button type="button" class="x" data-subplan="${t.id}" title="Inplannen">📅</button>`}
            <button type="button" class="x" data-loskoppel="${t.id}" title="Uit project halen (taak blijft bestaan)">⤴</button></div>`).join("")}
          <div class="linkrij"><span>＋</span><input type="text" id="subNieuw" placeholder="Nieuwe taak in dit project… (~duur mag)"><button type="button" class="knop klein" data-actie="subBij">Toevoegen</button><button type="button" class="knop klein" data-actie="subBijPlan" title="Toevoegen en meteen inplannen">📅</button></div>
          ${losse.length ? `<div class="linkrij"><span>⤵</span><select id="subKoppel"><option value="">Bestaande losse taak toevoegen…</option>${losse.map(t => `<option value="${t.id}">${esc(t.titel)}</option>`).join("")}</select><button type="button" class="knop klein" data-actie="subKoppel">Koppel</button></div>` : ""}
          </div></div>`) : ""}

      ${(() => { const o = overzicht(c.overzicht), n = andereLeden(o).length + 1;
        return `<div class="hint">👥 ${n > 1 ? `Gedeeld via de lijst „${esc(o.naam)}” met ${n - 1} ${n === 2 ? "ander" : "anderen"}.` : `Samenwerken? Deel de lijst „${esc(o?.naam || "")}” via Instellingen → Lijsten, of zet dit in een gedeelde lijst.`}</div>`; })()}
    </div>
    <div class="dvoet">
      ${nieuw ? "" : `<button type="button" class="knop gevaar" data-actie="weg">Verwijderen</button>`}
      ${!nieuw && !isProj && c.project ? `<button type="button" class="knop" data-actie="uitProject">⤴ Uit project</button>` : ""}
      <div class="rechts">
        ${c.status === "klaar" || (!nieuw && isProj && takenVan(item.id).some(t => t.status !== "klaar")) || (nieuw && isProj) || (isProj && c.looptijd === "lang") ? "" : `<button type="button" class="knop" data-actie="inplannen" title="${nieuw ? "Toevoegen en meteen een moment kiezen" : "Zelf een moment kiezen"}, met voorstellen op basis van je beschikbaarheid">📅 ${nieuw ? "Toevoegen en inplannen" : "Inplannen"}</button>`}
        ${nieuw ? "" : c.status === "klaar" ? `<button type="button" class="knop" data-actie="heropen" title="Terug naar open${isAi(c) ? ", en bij de agent terug naar waar hij stond vóór het afronden" : ""}">${heropenKnop(c)}</button>` : `<button type="button" class="knop" data-actie="klaar">✓ Afronden</button>`}
        <button class="knop prim" value="ok">${nieuw ? "Toevoegen" : "Opslaan"}</button></div>
    </div></form>`;    conceptVul(dlg);   // v184: half getypt antwoord aan de agent terug (ook na hertekenen)
  };

  // concept bijwerken uit formuliervelden (zodat hertekenen niets kwijtraakt)
  const lees = () => {
    const f = $("#editForm"); if (!f) return;
    c.titel = f.titel.value.trim(); c.overzicht = f.overzicht.value; c.notitie = f.notitie.value;
    if (f.querySelector("[name=ookIn]")) { const ook = [...f.querySelectorAll("[name=ookIn]:checked")].map(x => x.value).filter(id => id !== c.overzicht); if (ook.length) c.ookIn = ook; else delete c.ookIn; } if (f.omschrijving) c.omschrijving = f.omschrijving.value.slice(0, 20000);
    if (f.deadline) { c.deadline = f.deadline.value; c.streef = f.streef.value; } c.locatie = f.locatie.value;
    const ks = $("[name=koers]", f); if (ks) c.koersId = ks.value;
    if (f.klaarOp?.value) c.klaarOp = new Date(f.klaarOp.value).toISOString();
    if (!isProj) { const geldig = new Set(personen(overzicht(c.overzicht)).map(p => p.id)); c.wie = c.wie.filter(x => isIk(x) || geldig.has(x)); }
    if (f.schatting) { c.schatting = leesDuur(f.schatting.value); c.werkelijk = leesDuur(f.werkelijk.value); }
    if (f.project) c.project = f.project.value || null;
    const kf = $("[name=kort]", f); if (kf) c.kort = kf.value.trim().slice(0, 40);
    const df = $("[name=doel]", f); if (df) c.doel = df.value.trim().slice(0, 300);
    const of = $("[name=ouder]", f); if (of) c.ouder = of.value;
  };
  let gemaakt = null;                                          // bij een nieuwe taak: wat er net is aangemaakt
  const opslaan = () => {
    lees();
    if (!c.titel) { $("#editForm").titel.focus(); return false; }
    const opdeling = $("#editForm").opdeling?.value || "";
    const velden = { titel: c.titel, overzicht: c.overzicht, notitie: c.notitie, deadline: c.deadline, streef: c.streef, schatting: c.schatting,
                     werkelijk: c.werkelijk, urgent: c.urgent, belangrijk: c.belangrijk, impact: c.impact ?? null, inspanning: c.inspanning ?? null, omschrijving: c.omschrijving || "", ...(c.ai ? { ai: aiSamen(item, c.ai) } : {}), links: c.links, gedeeldMet: c.gedeeldMet, locatie: c.locatie || "" };
    velden.ookIn = (c.ookIn || []).filter(id => id !== c.overzicht);   // ook tonen in andere lijsten (leeg = alleen de eigen lijst)
    if (!isProj) { velden.wie = c.wie; velden.wachtOp = c.wachtOp; }
    else {
      velden.icoon = c.icoon || ""; velden.kort = c.kort || ""; velden.looptijd = c.looptijd; velden.doel = c.doel || "";
      const o = c.looptijd === "kort" && c.ouder ? project(c.ouder) : null;
      velden.ouder = isLang(o) && o.id !== item?.id ? o.id : "";
      if (c.looptijd === "lang") { velden.deadline = ""; velden.streef = ""; }
    }
    if (!nieuw && c.status === "klaar" && c.klaarOp) velden.klaarOp = c.klaarOp;
    if (nieuw) {
      if (isProj) {
        const p = nieuwProject(velden); gemaakt = p;
        opdeling.split("\n").map(s => s.trim()).filter(Boolean).forEach(r => {
          const m = r.match(/~\s*(\S+)/);
          nieuweTaak({ titel: r.replace(/~\s*\S+/, "").trim(), schatting: m ? leesDuur(m[1]) : 0, project: p.id, overzicht: p.overzicht, urgent: p.urgent, belangrijk: p.belangrijk });
        });
        naNieuw?.(p);
        toast(`Project „${p.titel}” aangemaakt`);
      } else { const t = nieuweTaak({ ...velden, project: c.project }); gemaakt = t; if (c.koersId) { koppelKoers(t, c.koersId); bewaar(); } toast("Taak toegevoegd"); if (!inplannenNa) naDoen(t, false); }
    } else {
      if (!isProj) velden.project = c.project;                          // de lijst zoals gekozen (standaard die van het project)
      if (isProj && velden.overzicht !== item.overzicht) {             // project verhuist: wat op dezelfde lijst stond gaat mee, bewuste uitzonderingen blijven
        const oud = item.overzicht, mee = (x) => { if (x.overzicht === oud) x.overzicht = velden.overzicht; };
        takenVan(item.id).forEach(mee);
        deelprojecten(item.id).forEach(dp => { const volgde = dp.overzicht === oud; mee(dp); if (volgde) takenVan(dp.id).forEach(mee); });
      }
      if (isProj && velden.looptijd === "kort" && deelprojecten(item.id).length) {
        const n = deelprojecten(item.id).length; deelprojecten(item.id).forEach(dp => dp.ouder = "");
        toast(`${n} ${n === 1 ? "deelproject staat" : "deelprojecten staan"} nu los (alleen een langlopend project heeft deelprojecten)`);
      }
      if (!isProj && (koersVan(item)?.id || "") !== (c.koersId || "")) { if (c.koersId) koppelKoers(item, c.koersId); else d().koers.forEach(a => a.taken = a.taken.filter(x => x !== item.id)); }
      const wasDoen = kwadrant(item) === "doen";
      const oudeTitels = new Map(d().planning.map(b => [b.id, b.titel]));
      werkBij(item, velden);
      naDoen(item, wasDoen);
      // nieuwe naam of icoon: blokken die al in je agenda staan meteen bijwerken
      const anders = d().planning.filter(b => d().extern?.[b.id] && oudeTitels.has(b.id) && oudeTitels.get(b.id) !== b.titel).map(b => b.id);
      if (anders.length) agendaBij(anders);
    }
    return true;
  };

  teken();
  editorVerver = () => { lees(); teken(); };
  dlg.onclick = (e) => {
    // klik op een taak in dit project (niet op het bolletje of een knop): die taak openen, en bij sluiten terug naar het project
    const sub = e.target.closest("[data-sub]");
    if (sub && isProj && !nieuw && !e.target.closest("button,a,input,select,textarea")) {
      const t = taak(sub.dataset.sub); if (!t || !opslaan()) return;
      const pid = item.id, y = $(".dlijf", dlg)?.scrollTop || 0; dlg.returnValue = "";
      naSluiten(dlg, () => openEditor(t, {}, { terug: () => { const p = project(pid); if (!p) return; openEditor(p); const l = $(".dlijf", dlg); if (l) l.scrollTop = y; } }));
      return;
    }
    if (e.target.closest("[data-naargesprek]")) { e.preventDefault(); $(".aigesprek", dlg)?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const b = e.target.closest("button,[data-q]"); if (!b) return;
    if (b.dataset.pemoji !== undefined) { lees(); kiesEmoji(b, { naam: c.titel, soort: "project", huidig: c.icoon || "" }, (v) => { c.icoon = v; teken(); }); return; }
    if (b.dataset.pemojiweg !== undefined) { lees(); c.icoon = ""; teken(); return; }
    if (b.dataset.looptijd) { lees(); c.looptijd = b.dataset.looptijd; if (c.looptijd === "lang") c.ouder = ""; teken(); return; }
    if (b.dataset.deelopen || b.dataset.actie === "tussendoel") {
      if (!opslaan()) return;
      const ouder = item || gemaakt, dp = b.dataset.deelopen ? project(b.dataset.deelopen) : null;
      dlg.returnValue = "";
      naSluiten(dlg, () => dp ? openEditor(dp) : openEditor(null, { type: "project", looptijd: "kort", ouder: ouder.id, overzicht: ouder.overzicht, urgent: false, belangrijk: true }));
      return;
    }
    if (b.dataset.koerstip) { lees(); c.koersId = b.dataset.koerstip; teken(); return; }
    if (b.dataset.koersnee) { lees(); afspraak(b.dataset.koersnee)?.nee.push(item.id); bewaar(); $("#koersTip").innerHTML = koersTip(c, item); return; }
    if (b.dataset.wie !== undefined) {
      lees(); const id = b.dataset.wie;
      if (!id) c.wie = [];
      else if (isIk(id)) c.wie = c.wie.some(isIk) ? c.wie.filter(x => !isIk(x)) : [mijnId(), ...c.wie];
      else c.wie = c.wie.includes(id) ? c.wie.filter(x => x !== id) : [...c.wie, id];
      teken(); return;
    }
    if (b.dataset.depweg) { lees(); c.wachtOp = c.wachtOp.filter(x => x !== b.dataset.depweg); teken(); return; }
    if (b.dataset.actie === "persoonBij") {
      const o = overzicht($("#editForm").overzicht.value), n = prompt(`Naam van iemand zonder Tijdkompas, toe te voegen aan „${o.naam}”:`, "")?.trim();
      if (!n) return; lees();
      if ((o.mensen || []).length >= GRENS.mensen && !(o.mensen || []).includes(n)) { toast(`Hooguit ${GRENS.mensen} mensen zonder Tijdkompas per lijst`); return; }
      if (!(o.mensen || []).includes(n)) { o.mensen = [...(o.mensen || []), n]; bewaar(); }
      c.wie = [...c.wie.filter(x => x !== "~" + n), "~" + n]; teken(); return;
    }
    const q = b.dataset.q;
    if (q) { lees(); Object.assign(c, { urgent: KWADRANTEN[q].urgent, belangrijk: KWADRANTEN[q].belangrijk }); teken(); return; }
    if (b.dataset.aiagent !== undefined) {
      lees(); const aid = b.dataset.aiagent;
      // gedeelde lijst met mensen buiten je eigen Tijdkompas: alleen als je dat voor die lijst hebt toegestaan (T2)
      const lijstId = $("#editForm")?.overzicht?.value || c.overzicht;
      if (aid && aid !== HANDMATIG && ingelogd() && !aiLijstMag({ overzicht: lijstId, ai: { door: sessie.ik } })) {
        toast(`„${overzicht(lijstId)?.naam || "Deze lijst"}” is gedeeld met mensen buiten je eigen accounts. Zet eerst bij die lijst „AI-agenten mogen taken uit deze lijst krijgen” aan (⚙️ bij de lijst, of Instellingen → Lijsten); anders krijgt de agent deze taak niet.`);
        return;
      }
      c.ai = { status: "open", deeltaken: [], log: [], opmerking: "", ...(c.ai || {}), aan: !!aid, agent: aid, ...(aid ? ikDoor() : {}), ...(aid && c.ai?.agent !== aid ? { sinds: new Date().toISOString() } : {}) };
      if (aid && item?.ai?.agent && item.ai.agent !== aid) c.ai = { ...c.ai, status: "open", deeltaken: [] };   // andere agent: begint opnieuw
      teken(); return;
    }
    if (b.dataset.aichatstuur) {
      const veld = b.closest(".aiinvoer")?.querySelector("[data-aichattekst]") || $("[data-aichattekst]", dlg), x = aiItem(b.dataset.aichatstuur, b.dataset.aitype);
      const hoe = aiBericht(x, veld?.value);
      if (!hoe) { veld?.focus(); return; }
      lees(); c.ai = { ...(c.ai || {}), chat: x.ai.chat, log: x.ai.log, status: x.ai.status, opmerking: x.ai.opmerking };
      if (hoe === "terug") {
        // teruggestuurd: de agent werkt er weer aan, dus het venster gaat meteen dicht. Wat je hierin al had aangepast,
        // wordt eerst bewaard (zoals bij Opslaan); de melding komt daarna (anders verdwijnt hij met het venster)
        const melding = `↩ „${x.titel}” teruggestuurd naar ${agentNaam(aiAgent(x))} met je bericht`;
        veld?.blur();   // v252: eerst het toetsenbord weg, dan pas het venster dicht (anders verschoof de pagina eronder)
        dlg.close(!nieuw && c.titel ? "ok" : "");
        setTimeout(() => toast(melding), 30); return;
      }
      teken();
      const l = $("[data-aichatlijst]", dlg); if (l) l.scrollTop = l.scrollHeight;
      toast(`Verstuurd naar ${agentNaam(aiAgent(x))}`); return;
    }
    if (b.dataset.aigoedlive) { const x = aiItem(b.dataset.aigoedlive, b.dataset.aitype); dlg.close(); aiGoedLiveKlik(x); return; }
    if (b.dataset.aipromoot) { const x = aiItem(b.dataset.aipromoot, b.dataset.aitype); dlg.close(); aiPromootVenster(x); return; }
    if (b.dataset.aigoed || b.dataset.aiterug) {
      const x = aiItem(b.dataset.aigoed || b.dataset.aiterug, b.dataset.aitype);
      if (b.dataset.aiterug) { naarBerichtvak(dlg); return; }   // je zit al in de taak: naar het berichtvak
      dlg.close(); aiGoedkeuren(x); return;
    }
    const iq = b.dataset.iq;
    if (iq) { lees(); Object.assign(c, iq === "nog" ? { impact: null, inspanning: null } : { impact: IMPACTVAKKEN[iq].impact, inspanning: IMPACTVAKKEN[iq].inspanning }); teken(); return; }
    if (b.dataset.projlive || b.dataset.projgoed) { lees(); if (projectAlles(b.dataset.projlive ? "live" : "goed", item)) teken(); return; }
    if (b.dataset.bestandweg) { lees(); bestandVerwijderen(item, b.dataset.bestandweg, naBestand); return; }
    const a = b.dataset.actie;
    if (a === "linkBij") {
      const url = $("#nieuweLink").value.trim(); if (!url) return;
      const veilig = veiligeUrl(/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : "https://" + url);
      if (!veilig) { toast("Alleen gewone webadressen (https://…) of mailto:-links"); return; }
      if ((c.links || []).length >= GRENS.links) { toast(`Hooguit ${GRENS.links} links per taak`); return; }
      lees(); c.links = [...(c.links || []), { url: veilig, label: $("#nieuwLabel").value.trim().slice(0, 200) }]; teken();
    } else if (b.dataset.linkweg != null) { lees(); c.links.splice(+b.dataset.linkweg, 1); teken(); }
    else if (a === "deelBij") {
      const m = $("#deelMail").value.trim(); if (!/^\S+@\S+\.\S+$/.test(m)) { toast("Vul een geldig e-mailadres in"); return; }
      lees(); c.gedeeldMet = [...new Set([...(c.gedeeldMet || []), m.toLowerCase()])]; teken();
    } else if (b.dataset.deelweg != null) { lees(); c.gedeeldMet.splice(+b.dataset.deelweg, 1); teken(); }
    else if (a === "subBij") {
      const r = $("#subNieuw").value.trim(); if (!r) return; lees();
      const m = r.match(/~\s*(\S+)/);
      nieuweTaak({ titel: r.replace(/~\s*\S+/, "").trim(), schatting: m ? leesDuur(m[1]) : 0, project: item.id, overzicht: item.overzicht, urgent: c.urgent, belangrijk: c.belangrijk });
      teken(); $("#subNieuw").focus();
    } else if (a === "subBijPlan") {
      const r = $("#subNieuw").value.trim(); if (!r) return; lees();
      const m = r.match(/~\s*(\S+)/);
      const t = nieuweTaak({ titel: r.replace(/~\s*\S+/, "").trim(), schatting: m ? leesDuur(m[1]) : 0, project: item.id, overzicht: item.overzicht, urgent: c.urgent, belangrijk: c.belangrijk });
      teken(); planTaak(taak(t.id));
    } else if (b.dataset.subplan) { lees(); planTaak(taak(b.dataset.subplan)); }
    else if (a === "subKoppel") { const id = $("#subKoppel").value; if (id) { lees(); koppel(taak(id), item.id); teken(); } }
    else if (b.dataset.loskoppel) { lees(); koppel(taak(b.dataset.loskoppel), null); toast("Taak uit project gehaald — staat nu los"); teken(); }
    else if (b.dataset.subvink) { lees(); const t = taak(b.dataset.subvink); t.status === "klaar" ? heropenMeld(t) : vraagAfronden(t, teken); teken(); }
    else if (a === "uitProject") { lees(); c.project = null; if (opslaan()) { dlg.close(); toast("Taak staat nu los"); } }
    else if (a === "weg") {
      const extra = isProj && takenVan(item.id).length ? `\nDe ${takenVan(item.id).length} taken blijven bestaan als losse taken.` : "";
      if (confirm(`„${item.titel}” verwijderen?${extra}`)) { verwijder(item); dlg.close(); toast("Verwijderd"); }
    } else if (a === "klaar") { if (opslaan()) { dlg.close(); vraagAfronden(item); } }
    else if (a === "inplannen") { inplannenNa = true; if (opslaan()) { const x = item || gemaakt; dlg.close(); if (x) planTaak(x.type === "project" ? project(x.id) : taak(x.id)); } inplannenNa = false; }
    else if (a === "heropen") { if (opslaan()) { heropenMeld(item); dlg.close(); render(); } }
  };
  dlg.oninput = (e) => { if ((e.target.name === "titel" || e.target.name === "notitie") && $("#koersTip")) { lees(); $("#koersTip").innerHTML = koersTip(c, item); } };
  dlg.onchange = (e) => {
    if (e.target.name === "koers") { lees(); $("#koersTip").innerHTML = koersTip(c, item); }
    else if (e.target.name === "overzicht") { lees(); teken(); }
    else if (e.target.name === "project" || e.target.name === "ouder") {           // standaard: dezelfde lijst als het (grote) project
      lees(); const p = project(e.target.value); if (p && overzicht(p.overzicht) && !overzicht(p.overzicht).slot) c.overzicht = p.overzicht; teken();
    }
    else if (e.target.id === "depKies" && e.target.value) { lees(); c.wachtOp = [...c.wachtOp, e.target.value]; teken(); }
    else if (e.target.dataset.bestandkies !== undefined && item) {
      const files = [...(e.target.files || [])]; e.target.value = ""; if (!files.length) return;
      lees(); bestandenToevoegen(item, files, naBestand);
    }
  };
  dlg.onkeydown = (e) => {
    if (e.key !== "Enter" || e.target.tagName === "TEXTAREA") return;
    const id = e.target.id;
    if (id === "nieuweLink" || id === "nieuwLabel") { e.preventDefault(); $('[data-actie="linkBij"]', dlg).click(); }
    else if (id === "deelMail") { e.preventDefault(); $('[data-actie="deelBij"]', dlg).click(); }
    else if (id === "subNieuw") { e.preventDefault(); $('[data-actie="subBij"]', dlg).click(); }
  };
  dlg.onclose = () => {
    if (dlg.returnValue === "ok") opslaan(); dlg.onclose = null; dlg.onclick = null; dlg.onchange = null; dlg.oninput = null; editorVerver = null;
    // geopend vanuit een project: daarna terug naar dat project (ook na afronden of inplannen, zodra die vensters dicht zijn)
    if (terug) setTimeout(() => alsAllesDicht(terug), 0);
  };
  dlg.onsubmit = (e) => { if (e.submitter?.value === "ok") { lees(); if (!c.titel) { e.preventDefault(); return; } } };
  dlg.returnValue = "";
  dlg.showModal();
}

// datetime-local wil lokale tijd zonder zone: 2026-11-16T14:05
const lokaalDT = (x) => { const t = new Date(x); return `${dagStr(t)}T${fmtTijd(t.toISOString())}`; };
// Gewerkte tijd: een kaal getal is hier uren ("1,5" = 1u30), anders zoals overal ("45m", "1u15")
const leesUren = (s) => /^\s*\d+([.,]\d+)?\s*$/.test(String(s || "")) ? Math.round(parseFloat(String(s).replace(",", ".")) * 60) : leesDuur(s);

// ---------- Bestanden bij een taak (js/bestanden.js; het bestand staat in Workers KV achter het doorgeefluik) ----------
// Alleen bij een taak die al bestaat (dan staat hij in Firebase en kan het doorgeefluik controleren dat jij hem mag zien).
// De gegevens (naam, grootte, wie) komen meteen in de taak zelf, ook als je het venster daarna annuleert.
// v213: altijd via actueel(): het venster houdt een kopie vast die na een synchronisatie niet meer in de gegevens staat.
const bestandBezig = new Map();          // taak-id → "⏳ 1 van 2: „IMG_0001.jpg” uploaden…" (in het taakvenster)
function bestandenBlok(c, item, nieuw) {
  const lijst = overzicht(c.overzicht), lijstAnders = item && c.overzicht !== item.overzicht;
  const reden = nieuw ? "Sla de taak eerst op; daarna kun je hier bestanden toevoegen (schets, sjabloon, foto…)."
    : lijstAnders ? "Sla eerst op (andere lijst gekozen); daarna kun je hier bestanden toevoegen."
    : bestandenKunnen(actueel(item), { ingelogd: ingelogd(), lijst: overzicht(item.overzicht) });
  const l = actueel(item)?.bestanden || [];
  if (!l.length && reden && nieuw) return `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">📎 Bestanden</div><div class="hint">${esc(reden)}</div></div>`;
  return `<div class="bestanden"><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">📎 Bestanden${l.length ? ` <small class="hint">(${l.length})</small>` : ""}</div>
    <div class="lijst">${l.map(b => { const plek = bestandPlekRegel(item, b); return `<div class="linkrij bestandrij${plek ? " metplek" : ""}"><span>${bestandIcoon(b.type)}</span>
      ${bestandKnop(item, b)}${item ? `<button type="button" class="x bestanddl" data-bestandopen="${esc(b.id)}" data-bestandtaak="${esc(item.id)}" data-bestanddl="1" aria-label="${esc(b.naam)} downloaden" title="Downloaden">⬇</button>` : ""}
      ${bestandNieuw(item, b) ? `<span class="bestandnieuw" title="Nieuwer dan jouw laatste bericht aan ${esc(b.door || "de agent")}">● nieuw</span>` : ""}
      <span class="hint">${esc(grootteTekst(b.grootte))}${b.van === "ai" ? ` · van ${esc(b.door || "de agent")}` : ""}${b.tijd ? ` · ${esc(fmtWanneer(b.tijd))}` : ""}</span>
      <button type="button" class="x" data-bestandweg="${esc(b.id)}" aria-label="Bestand verwijderen" title="Verwijderen">✕</button>${plek}</div>`; }).join("")}</div>
    ${item && bestandBezig.has(item.id) ? `<div class="hint bestandbezig" role="status">${esc(bestandBezig.get(item.id))}</div>` : ""}
    ${reden ? `<div class="hint">${esc(reden)}</div>` : `<div class="linkrij bestandkies">
      <label class="knop klein">📎 Bestand toevoegen<input type="file" multiple data-bestandkies accept="${esc(bestandAccept)}" hidden></label>
      <label class="knop klein">📷 Foto<input type="file" accept="image/*" capture="environment" data-bestandkies hidden></label>
      <span class="hint">hooguit 20 MB per bestand (grote foto's worden verkleind)${bestandPlekHint(item)}</span></div>`}</div>`;
}
/** v224 (alleenUitMap): korte regel bij een bestand: nog niet in je map, of waarom er (nog) een kopie bij Tijdkompas staat */
function bestandPlekRegel(item, b) {
  if (!item || !alleenUitMap()) return "";
  const reden = staatBijTijdkompas(b) ? kopieBijTijdkompasNodig(actueel(item) || item) : "";
  const t = !b.map ? "nog niet in je map: Tijdkompas zet het erin (ook als je het opent)"
    : reden === "AI-agent" ? "kopie bij Tijdkompas voor de AI-agent (die kan niet in je map); jij opent het uit je map"
    : reden === "gedeelde lijst" ? "kopie bij Tijdkompas voor de anderen in deze lijst; jij opent het uit je map"
    : staatBijTijdkompas(b) ? "oude kopie bij Tijdkompas (alleen nog reserve); je opent het uit je map" : "";
  return t ? `<span class="hint bestandplek">${esc(t)}</span>` : "";
}
/** v216: waar komt een nieuw bestand te staan? (je eigen map, en alleen als het moet ook bij Tijdkompas) */
function bestandPlekHint(item) {
  const v = mapVoorBestanden(), kv = item ? kopieBijTijdkompasNodig(actueel(item)) : "";
  const map = v ? `in je eigen map (${dienstNaam(v)})` : "";
  if (!map) return kv === "gedeelde lijst" ? "; iedereen in deze lijst (en een agent die de taak heeft) kan ze openen" : "; een agent die de taak heeft kan ze ook openen";
  if (kv === "gedeelde lijst") return `; komt ${map}, met een kopie bij Tijdkompas zodat iedereen in deze lijst het kan openen`;
  if (kv) return `; komt ${map}, met een kopie bij Tijdkompas zodat de agent het kan openen`;
  return `; komt alleen ${map}`;
}
/** v213: uploaden via js/bestanden.js (komt bij de échte taak, foto's verkleind); elke mislukte upload blijft als ⚠️ staan (ook bij 🔔) */
async function bestandenToevoegen(x, files, klaar) {
  const echt = actueel(x), reden = bestandenKunnen(echt, { ingelogd: ingelogd(), lijst: overzicht(echt.overzicht) });
  if (reden) { toast(`⚠️ ${files.length === 1 ? "Bestand" : "Bestanden"} niet toegevoegd: ${reden}`); return; }
  let r;
  try {
    r = await bestandenNaarTaak(x, files, {
      voortgang: ({ naam, i, n }) => { const t = `⏳ ${n > 1 ? `${i + 1} van ${n}: ` : ""}„${naam}” uploaden…`; bestandBezig.set(x.id, t); toast(t); klaar?.(); },
      klaar: () => klaar?.(),
    });
  } catch (e) { r = { gelukt: [], mislukt: files.map(f => ({ naam: f?.name || "bestand", reden: e?.message || String(e) })) }; }
  finally { bestandBezig.delete(x.id); klaar?.(); }
  const n = r.gelukt.length, m = r.mislukt.length;
  if (m) toast(`⚠️ ${m === 1 ? "Bestand" : `${m} bestanden`} niet toegevoegd${n ? ` (${n} wel)` : ""}: ${r.mislukt.map(f => `„${f.naam}”: ${f.reden}`).join("; ")}`);
  else if (n) toast(n === 1 ? "📎 Bestand toegevoegd" : `📎 ${n} bestanden toegevoegd`);
}
/** v190: PDF, afbeeldingen en tekst laat de browser meteen zien (Worker tijdkompas-agenda geeft ze 'inline'); de rest is een download */
function bestandBekijkbaar(b) { return /^(application\/pdf|image\/(png|jpeg|gif|webp)|text\/)/.test(String(b?.type || "")); }
/** v190: overal dezelfde knop voor een bestand (AI-overzicht, taakpaneel bovenin, onderaan in de taak) */
function bestandKnop(x, b) {
  if (!x || !b) return esc(b?.naam || "");
  return `<button type="button" class="linkknop" data-bestandopen="${esc(b.id)}" data-bestandtaak="${esc(x.id)}" title="${bestandBekijkbaar(b) ? "Openen in een nieuw tabblad (daar kun je het ook opslaan)" : "Downloaden"}">${esc(b.naam)}</button>`;
}
async function bestandOpenen(x, id, { download = false } = {}) {
  const b = (actueel(x)?.bestanden || x?.bestanden || []).find(y => y.id === id);
  if (!b) { toast("Dit bestand staat niet (meer) bij de taak"); return; }
  const wijze = bestandOpenWijze(b, actueel(x) || x);
  if (!wijze.via) { if (wijze.actie) mapFoutMelden(Object.assign(new Error(wijze.reden), { actie: wijze.actie })); else toast(wijze.reden); return; }
  // v224 (alleen uit je map, testversie): altijd uit je eigen map; staat het er nog niet, dan eerst erheen kopiëren
  if (wijze.via === "jemap") return uitJeMapOpenen(x, b, download);
  // v216: in je eigen map. Bekijken = openen in je Drive/OneDrive; downloaden = de inhoud ophalen met je koppeling
  if (wijze.via !== "kv") return uitMapOpenen(x, b, wijze, download);
  // v223: er staat een kopie bij Tijdkompas: die openen (de oude bron); lukt dat niet, dan je map (wijze.terug) als terugval
  const tonen = !download && bestandBekijkbaar(b);
  // eerst (bij de klik zelf) een venster openen, anders houdt de browser het tegen als pop-up; daarna het bestand erin
  const w = tonen ? window.open("", "_blank") : null;
  if (w) try { w.document.title = b.naam; w.document.body.style.cssText = "font:16px system-ui,sans-serif;padding:24px;color:#555"; w.document.body.textContent = `„${b.naam}” openen…`; } catch {}
  try {
    const url = await kvOpenLink(x, b, { dl: !tonen });   // v224: kopie al weg → fout, dan je map (terugval)
    if (w) { w.opener = null; w.location.replace(url); }
    else if (tonen) toast(`„${b.naam}” staat klaar`, { label: "Openen", f: () => window.open(url, "_blank", "noopener") });   // pop-up tegengehouden
    else { const a = document.createElement("a"); a.href = url; a.rel = "noopener"; a.download = b.naam; document.body.append(a); a.click(); a.remove(); }   // download: deze pagina blijft staan
  } catch (e) {
    const t = wijze.terug;
    if (!t) { w?.close(); toast(e.message || String(e)); return; }
    if (t.via === "web" && (!download || !t.v) && w) { w.opener = null; w.location.replace(t.url); return; }   // terugval: in je Drive/OneDrive
    w?.close();
    return uitMapOpenen(x, b, t, download);
  }
}
/** v224 (alleenUitMap, testversie): een bestand altijd uit je eigen map openen of downloaden. Staat het er nog niet (alleen bij
 *  Tijdkompas, uit een lijst van een ander, of weggegooid), dan zet Tijdkompas het er eerst in (bestandInJeMap); de kopie bij Tijdkompas
 *  wordt alleen gelezen om te kopiëren. Lukt het niet, dan een melding met wat er mis is en een knop voor wat je kunt doen. */
async function uitJeMapOpenen(x, b, download) {
  // eerst (bij de klik zelf) een venster openen, anders houdt de browser het tegen als pop-up; daarna het bestand erin
  const w = download ? null : window.open("", "_blank");
  if (w) try { w.document.title = b.naam; w.document.body.style.cssText = "font:16px system-ui,sans-serif;padding:24px;color:#555"; w.document.body.textContent = `„${b.naam}” openen uit je map…`; } catch {}
  try {
    if (download) { downloadBytes(await bestandBytes(actueel(x) || x, b), b); return; }
    const p = await bestandInJeMap(actueel(x) || x, b);
    if (p.gekopieerd) toast(p.bron === "prullenbak" ? `♻️ „${b.naam}” stond in de prullenbak van je map; Tijdkompas heeft het teruggezet` : `📎 „${b.naam}” staat nu in je ${dienstNaam(p.v)}`);
    if (p.web) {
      if (w) { w.opener = null; w.location.replace(p.web); }
      else toast(`„${b.naam}” staat klaar in je map`, { label: "Openen", f: () => window.open(p.web, "_blank", "noopener") });   // pop-up tegengehouden
      return;
    }
    w?.close();
    downloadBytes(await bestandBytes(actueel(x) || x, b), b);   // geen link naar de map bekend: dan de inhoud uit je map
  } catch (e) { w?.close(); mapFoutMelden(e); }
}
function downloadBytes(u, b) {
  const url = URL.createObjectURL(new Blob([u], { type: b.type || "application/octet-stream" }));
  const a = document.createElement("a"); a.href = url; a.download = b.naam; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}
/** v220: Google gaf de sleutel zonder toestemming voor de map / app-opslag: één keer opnieuw (knop in Instellingen, v224 ook in de
 *  melding bij een bestand dat niet uit je map te openen is) */
async function toestemmingGeven(v0, doel = "map") {
  const v = v0 && alleVerbindingen().find(x => x.id === v0.id); if (!v) return;
  if (!koppelCookies(opslagFunctie(v.soort), v.soort, () => toestemmingGeven(v, doel))) return;   // v228: map of app-opslag (kluis) = je eigen opslag
  try { await toestemmingOpnieuw(v, doel); } catch (e) { if (!cookieFout(e, v.soort, () => toestemmingGeven(v, doel))) toast(`⚠️ Toestemming geven lukte niet: ${e.message || e}`); return; }
  delete schil.toestemming[v.id]; delete schil.fout[v.id];
  toast("Toestemming gegeven ✓ — Tijdkompas kopieert nu alles naar je map");
  workerKanVergeet(); render();
  await kopieerAlles({ altijd: true }).catch(() => {});
  await bestandenBijwerken({ handmatig: true });
  if (doel === "schijf") await kluisStart();
  toast(schil.toestemming[v.id] ? `⚠️ ${schil.fout[v.id] || bestandStand.fout}` : bestandenSamenvatting()); render();
}
/** v224: melding als een bestand niet uit je map te openen is, met een knop voor wat je kunt doen (MapBestandFout.actie) */
function mapFoutMelden(e) {
  const tekst = `⚠️ ${String(e?.message || e).replace(/^⚠️\s*/, "")}`, acties = [];
  if (e?.actie === "toestemming" && e.verbinding) acties.push({ label: "Toestemming geven", f: () => toestemmingGeven(e.verbinding, e.doel || "map") });
  if (e?.actie === "koppelen") acties.push({ label: "Je eigen opslag", f: naarEigenOpslag });
  if (e?.actie === "prullenbak" && e.prullenbak) acties.push({ label: "Prullenbak openen", f: () => window.open(e.prullenbak, "_blank", "noopener") });
  toast(tekst, acties.length ? acties : undefined);
}
/** Naar Instellingen → Agenda's & accounts (daar staat Je eigen opslag); v228: meteen naar dat kopje */
function naarEigenOpslag() {
  voorkeur.zet("instTab", "koppelingen");
  if (dlg.open) dlg.close();
  if (location.hash === "#instellingen") render(); else location.hash = "#instellingen";
  setTimeout(() => document.getElementById("eigenOpslag")?.scrollIntoView?.({ block: "start", behavior: "smooth" }), 80);
}
/** Een bestand uit je map openen (web = in je Drive/OneDrive) of downloaden (de inhoud ophalen met je koppeling) */
async function uitMapOpenen(x, b, wijze, download) {
  if (wijze.via === "web" && (!download || !wijze.v)) { const w = window.open(wijze.url, "_blank", "noopener"); if (!w) toast(`„${b.naam}” staat klaar`, { label: "Openen", f: () => window.open(wijze.url, "_blank", "noopener") }); return; }
  try {
    const u = await bestandBytes(actueel(x) || x, b);
    const url = URL.createObjectURL(new Blob([u], { type: b.type || "application/octet-stream" }));
    const a = document.createElement("a"); a.href = url; a.download = b.naam; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60e3);
  } catch (e) { toast(`⚠️ ${e.message || e}`); }
}
async function bestandVerwijderen(x, id, klaar) {
  const b = (actueel(x).bestanden || []).find(y => y.id === id); if (!b) return;
  const plek = b.map ? `\n\nIn je eigen map gaat het naar de prullenbak (daar kun je het nog terugzetten).` : "";
  if (!confirm(`„${b.naam}” verwijderen? Het bestand is daarna ook voor anderen (en de agent) weg.${plek}`)) return;
  try { await bestandOveralWeg(actueel(x), b); }
  catch (e) { if (!/niet \(meer\) bij|niet verwijderen/.test(e.message || "")) { toast(`⚠️ „${b.naam}” niet verwijderd: ${e.message || e}`); return; } }
  for (const y of new Set([actueel(x), x])) { y.bestanden = (y.bestanden || []).filter(z => z.id !== id); if (!y.bestanden.length) delete y.bestanden; }   // v213: de échte taak
  bewaar(); klaar?.(); toast("Bestand verwijderd");
}

// Wie doet het? Meerdere mag; niemand gekozen = de hele groep. Iedereen in de lijst kan altijd meedoen of afvinken.
function wieBlok(c) {
  const o = overzicht(c.overzicht), pers = personen(o), w = c.wie || [];
  const aan = (p) => p.ik ? w.some(isIk) : w.includes(p.id);
  return `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">👤 Wie doet het?</div>
    <div class="chips wiechips">
      ${pers.length > 1 ? `<button type="button" data-wie="" aria-pressed="${!w.length}" title="Niet verdeeld: iemand uit de groep pakt het op">👥 Hele groep</button>` : ""}
      ${pers.map(p => `<button type="button" data-wie="${esc(p.id)}" aria-pressed="${aan(p)}" ${p.lid || p.ik ? "" : `title="Gebruikt geen Tijdkompas"`}>${p.ik ? "🙋 Ik" : esc(p.naam)}</button>`).join("")}
      <button type="button" class="plus" data-actie="persoonBij" title="Iemand zonder Tijdkompas toevoegen aan deze lijst">＋ persoon</button>
    </div>
    ${pers.length > 1 ? `<div class="hint" style="margin-top:4px">Meerdere mag. Ook als het van een ander is, blijft de groep verantwoordelijk: iedereen kan meedoen (🙋 Ik) of het afvinken. De planner plant alleen wat (ook) van jou is.</div>` : ""}</div>`;
}
// Afhankelijkheden: waar wacht deze taak op, en wie wacht erop?
function afhBlok(c, item) {
  const deps = (c.wachtOp || []).map(taak).filter(Boolean);
  const kan = d().taken.filter(t => t.status !== "klaar" && t.id !== item?.id && !c.wachtOp.includes(t.id) && !(item && maaktKring(item.id, t.id)));
  const groepen = [overzicht(c.overzicht), ...lijstVolgorde().filter(o => o.id !== c.overzicht)].filter(Boolean)
    .map(o => [o, kan.filter(t => t.overzicht === o.id)]).filter(([, l]) => l.length);
  const info = (t) => [wie(t).every(isIk) ? "" : "👤 " + wieTekst(t), t.status === "klaar" ? "✅ klaar" : t.gepland ? "📅 " + fmtDatum(dagStr(new Date(t.gepland.van))) : "nog niet ingepland",
                       t.deadline ? "⏰ " + fmtDatum(t.deadline) : ""].filter(Boolean).join(" · ");
  const wachters = item ? wachtenOp(item) : [];
  return `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">⛓ Wacht op</div>
    <div class="lijst">${deps.map(t => `<div class="linkrij"><span>${t.status === "klaar" ? "✅" : "⛓"}</span><span>${esc(t.titel)}</span><span class="hint">${esc(info(t))}</span>
        <button type="button" class="x" data-depweg="${t.id}" aria-label="Niet meer op wachten">✕</button></div>`).join("")}
      ${groepen.length ? `<div class="linkrij"><span>＋</span><select id="depKies"><option value="">Kan pas als een andere taak klaar is…</option>
        ${groepen.map(([o, l]) => `<optgroup label="${esc(o.icoon + " " + o.naam)}">${l.sort((a, b) => a.titel.localeCompare(b.titel)).map(t => `<option value="${t.id}">${esc(t.titel)}${wie(t).every(isIk) ? "" : " — " + esc(wieTekst(t))}</option>`).join("")}</optgroup>`).join("")}</select></div>` : ""}</div>
    ${wachters.length ? `<div class="hint" style="margin-top:6px">⏳ Hierop wacht: ${wachters.map(t => `„${esc(t.titel)}” (${esc(wieTekst(t))})`).join(", ")}</div>` : ""}</div>`;
}

// "Klaar!" — wanneer, en (als je wilt) hoeveel tijd het kostte
function vraagAfronden(item, na) {
  const s = item.schatting || 0;
  const opties = s ? [[s, "zoals geschat"], [Math.round(s * 1.5 / 5) * 5, "×1,5"], [s * 2, "×2"], [Math.round(s * 0.5 / 5) * 5, "de helft"]] : [[15, ""], [30, ""], [60, ""], [120, ""]];
  const verder = wachtenOp(item).filter(x => wachtNogOp(x).every(y => y.id === item.id));
  const ks = item.type === "taak" ? koersSuggesties(item)[0] : null;
  const vk = isMijn(item) ? vrijkomend(item) : null;            // eerder klaar dan gepland? dan komt er tijd vrij
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><h2>✓ Afronden: ${esc(item.titel)}</h2><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <div class="rij"><label class="veld">Afgerond op<input type="datetime-local" id="klaarOp" value="${lokaalDT(new Date())}"></label>
        <label class="veld">Gewerkte tijd <small class="hint">(mag leeg)</small><input type="text" id="werkInv" value="${item.werkelijk ? fmtDuur(item.werkelijk) : ""}" placeholder="bv. 1,5 (uur) of 45m"></label></div>
      <div class="chips">${opties.map(([m, n]) => `<button type="button" data-m="${m}">${fmtDuur(m)}${n ? ` <small class="hint">${n}</small>` : ""}</button>`).join("")}</div>
      <p class="hint" style="margin:0">Hoeft niet. Vul je het in, dan leert Tijdkompas hoe goed je schat en plant het een volgende keer realistischer.${s ? ` Geschat was ${fmtDuur(s)}.` : ""}</p>
      ${ks ? `<label class="schakel"><input type="checkbox" id="koersMee"> 🎯 Meetellen voor koersafspraak „${esc(ks.titel)}”</label>` : ""}
      ${verder.length ? `<p class="hint" style="margin:0">🔓 Hierna kan verder: ${verder.map(t => `„${esc(t.titel)}” (${esc(wieTekst(t))})`).join(", ")}</p>` : ""}</div>
    <div class="dvoet"><div class="rechts"><button class="knop prim" value="ok">✓ Afronden</button></div></div></form>`;
  dlg2.onclick = (e) => { const b = e.target.closest("[data-m]"); if (b) $("#werkInv").value = fmtDuur(+b.dataset.m); };
  dlg2.onclose = () => {
    if (dlg2.returnValue === "ok") {
      const op = $("#klaarOp").value ? new Date($("#klaarOp").value) : new Date();
      if (ks && $("#koersMee")?.checked) koppelKoers(item, ks.id);
      rondAf(item, leesUren($("#werkInv").value) || null, isNaN(op) ? new Date() : op);
      toast(verder.length ? `Afgerond ✓ — „${verder[0].titel}” kan nu verder` : "Mooi! Afgerond ✓");
      if (vk) { dlg2.onclose = null; dlg2.onclick = null; setTimeout(() => vrijeTijdVenster(item, vk, na), 0); return; }
    }
    dlg2.onclose = null; na?.();
  };
  dlg2.returnValue = "";
  dlg2.showModal();
}

// Na verplaatsen van een lijst of map: koersafspraken meenemen naar de map, en delen zoals de nieuwe map
function verhuisd(x, naar, van) {
  if (!naar || naar === van) return;
  const doel = map(naar), isLijst = !!overzicht(x.id) && overzicht(x.id) === x;
  if (isLijst) {
    const ks = d().koers.filter(k => k.doel?.soort === "lijst" && k.doel.id === x.id);
    if (ks.length && confirm(`${ks.length === 1 ? "De koersafspraak" : ks.length + " koersafspraken"} van „${x.naam}” ${ks.length === 1 ? "hoort" : "horen"} nu bij deze lijst.\n\nVoortaan koppelen aan de hele map „${doel.naam}”?\n(OK = hele map, Annuleren = alleen deze lijst)`))
      ks.forEach(k => k.doel = { soort: "map", id: naar });
    if (actief && lijstenOnder(naar).some(i => i !== x.id && actief.includes(i)) && !actief.includes(x.id)) { actief.push(x.id); voorkeur.zet("actief", actief); }
  }
  const deel = deelVan(naar);
  if (deel && ingelogd() && !x.opslag && !gelinkteInfo(x)) {          // delen van andermans (gelinkte) lijst: alleen vanuit dat account
    const nieuw = [...(deel.leden || []), ...(deel.uitgenodigd || [])].filter(u => !(x.leden || []).includes(u) && !(x.uitgenodigd || []).includes(u));
    if (nieuw.length && confirm(`Map „${deel.naam}” is gedeeld. „${x.naam}” ook delen met de mensen in die map?`))
      for (const y of isLijst ? [x] : [x, ...mappenOnder(x.id).map(map), ...lijstenOnder(x.id).map(overzicht)]) if (!y.opslag) erfDelen(y, deel);
  }
}

// Nieuwe lijst of map, ook vanuit ＋ bovenin en het mapmenu
const LIJSTKLEUREN = ["#d8a24e", "#6fb38a", "#6f9fd8", "#c48ed8", "#d87a6f", "#5fb8b0", "#b8b05f", "#8a978e"];
// Een lijst verwijderen: eerst kiezen wat er met de inhoud gebeurt (naar een andere lijst, naar een nieuwe lijst, of weg).
// In de cloud gaan daarna ook alle taken en gedeelde koersafspraken van die lijst echt weg (niets blijft zweven).
// Lijst sluiten: overzicht van alles wat erin staat; per soort (projecten, taken, agenda, koers) verhuizen of verwijderen,
// en per item een andere keuze. Daarna gaat de lijst weg.
function lijstVerwijderen(o) {
  const projecten = d().projecten.filter(p => p.overzicht === o.id);
  const taken = d().taken.filter(t => t.overzicht === o.id);
  const nu = new Date().toISOString();
  const blokken = d().planning.filter(b => b.overzicht === o.id && b.soort !== "reis" && b.eind > nu).sort((a, b) => a.start.localeCompare(b.start));
  const oudeBlokken = d().planning.filter(b => b.overzicht === o.id && !blokken.includes(b));
  const agendaKopp = Object.entries(d().agendas || {}).filter(([, a]) => a?.lijst === o.id);
  const koersHier = d().koers.filter(k => k.doel?.soort === "lijst" && k.doel.id === o.id);
  let tl = takenlijstVan(o.id);
  const tlx = tl && d().takenlijsten[tl], anderen = andereLeden(o).length;
  const doelen = d().overzichten.filter(x => x !== o && !x.slot && !(ingelogd() && gelinkteInfo(x)));
  const tlTekst = tlx ? `<p class="hint">De takenlijst „${esc(tlx.naam)}” in ${tlx.accountSoort === "ms" ? "Microsoft To Do" : "Google Taken"} blijft bestaan: hij gaat mee (zie Instellingen hierboven) of wordt losgekoppeld. Taken die je verwijdert terwijl de takenlijst meegaat, verdwijnen daar ook.</p>` : "";
  const deelTekst = anderen ? `<p class="hint">⚠️ Deze lijst is gedeeld: ook ${anderen === 1 ? "het andere lid ziet" : `de ${anderen} andere leden zien`} hem en wat je verwijdert daarna niet meer.</p>` : "";

  const sluitLijst = () => {
    if (tl) koppelTakenlijst(tl, "");          // eerst loskoppelen, zodat de taken in Google/Microsoft blijven staan
    lijstWeg(o.id);
    d().overzichten = d().overzichten.filter(x => x !== o);
    if (actief) { actief = actief.filter(x => x !== o.id); voorkeur.zet("actief", actief.length ? actief : null); if (!actief.length) actief = null; }
    if (instOpen && instOpen === o.id) dlg3.close();
  };
  if (!projecten.length && !taken.length && !blokken.length && !oudeBlokken.length && !koersHier.length && !agendaKopp.length) {
    if (confirm(`Lijst „${o.naam}” sluiten? Hij is leeg.${tlx ? `\nDe takenlijst „${tlx.naam}” blijft gewoon bestaan; hij wordt alleen losgekoppeld.` : ""}${anderen ? "\nDe andere leden zien hem daarna ook niet meer." : ""}`)) {
      sluitLijst(); bewaar(); toast(`Lijst „${o.naam}” gesloten`);
    }
    return;
  }
  const standaardDoel = doelen.find(x => inFocus(x.id)) || doelen[0];
  const opties = (gekozen, extra = "") => `${extra}${doelen.map(x => `<option value="naar:${esc(x.id)}" ${gekozen === "naar:" + x.id ? "selected" : ""}>→ ${esc(x.icoon)} ${esc(x.naam)}</option>`).join("")}
    <option value="nieuw" ${gekozen === "nieuw" ? "selected" : ""}>→ nieuwe lijst (naam hierboven)</option><option value="weg" ${gekozen === "weg" ? "selected" : ""}>🗑 verwijderen</option>`;
  const basis = standaardDoel ? "naar:" + standaardDoel.id : "nieuw";
  const wanneer = (b) => `${fmtDatum(dagStr(new Date(b.start)))} ${fmtTijd(b.start)}`;
  const naamBlok = (b) => b.titel || taak(b.item)?.titel || project(b.item)?.titel || "Blok";
  const inProject = (t) => t.project && projecten.some(p => p.id === t.project);
  const CATS = [
    ["projecten", "◆ Projecten", projecten, (p) => `${pIcoon(p)} ${esc(p.titel)}${p.status === "klaar" ? ` <small class="hint">(afgerond)</small>` : ""}`, () => "zoals hierboven"],
    ["taken", "✓ Taken", taken, (t) => `${t.status === "klaar" ? "✓" : "○"} ${esc(t.titel)}${t.project ? ` <small class="hint">${esc(project(t.project)?.titel || "")}</small>` : ""}`,
      (t) => inProject(t) ? "zoals het project" : "zoals hierboven"],
    ["agenda", "📅 Agenda (ingepland, vanaf nu)", blokken, (b) => `${esc(wanneer(b))} · ${esc(naamBlok(b))}`, (b) => b.item && [...taken, ...projecten].some(x => x.id === b.item) ? "zoals de taak" : "zoals hierboven"],
    ["koers", "🎯 Koersafspraken", koersHier, (k) => `${esc(k.titel)}${k.gedeeld ? ` <small class="hint">(gedeeld)</small>` : ""}`, () => "zoals hierboven"],
  ].filter(c => c[2].length || (c[0] === "agenda" && (oudeBlokken.length || agendaKopp.length)));
  // Instellingen van de lijst: werktijden, takenlijst-koppeling, locatie, agenda — kunnen mee naar de lijst waar alles heen gaat
  const inst = [o.modus === "vast" && (o.tijden || []).length ? `⏰ werktijden (${esc(tijdenTekst ? tijdenTekst(o.tijden, null) || "vaste tijden" : "vaste tijden")})` : "",
    tlx ? `🔗 takenlijst „${esc(tlx.naam)}” (${tlx.accountSoort === "ms" ? "To Do" : "Google Taken"})` : "",
    o.locatie && locatie(o.locatie) ? `📍 ${esc(locatie(o.locatie).naam)}` : "", o.doelAgenda ? "📅 agenda voor ingeplande blokken" : ""].filter(Boolean);

  dlg2.innerHTML = `<form method="dialog" id="wegForm"><div class="dkop"><h2>🗑 Lijst „${esc(o.naam)}” sluiten</h2><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <p class="hint" style="margin-top:0">Kies per soort wat ermee moet gebeuren. Klap een soort open om voor losse items iets anders te kiezen.</p>
      <label class="veld">Naam van een nieuwe lijst <small class="hint">(alleen als je ergens „nieuwe lijst” kiest)</small><input type="text" name="nieuwNaam" value="${esc(o.naam)} (bewaard)" maxlength="80"></label>
      ${CATS.map(([k, kop, lijst, label, volg]) => `<div class="sluitcat paneel">
        <div class="sluitkop"><b>${kop} <span class="tel">${lijst.length}</span></b><select data-cat="${k}" aria-label="${esc(kop)}: wat ermee gebeurt">${opties(basis)}</select></div>
        ${k === "agenda" && (oudeBlokken.length || agendaKopp.length) ? `<div class="hint">${[oudeBlokken.length ? `${oudeBlokken.length} ${oudeBlokken.length === 1 ? "blok" : "blokken"} uit het verleden` : "",
            agendaKopp.length ? `${agendaKopp.length === 1 ? "de gekoppelde agenda" : agendaKopp.length + " gekoppelde agenda's"} (${agendaKopp.map(([, a]) => esc(a.naam || "")).join(", ")}) — bij verwijderen alleen losgekoppeld, de agenda zelf blijft` : ""].filter(Boolean).join(" en ")} volgen deze keuze.</div>` : ""}
        ${lijst.length ? `<details><summary class="hint">Per item kiezen</summary><div class="sluititems">${lijst.map((x, i) => `<div class="sluititem"><span>${label(x)}</span>
          <select data-item="${k}:${i}">${opties("", `<option value="" selected>${volg(x)}</option>`)}</select></div>`).join("")}</div></details>` : ""}
      </div>`).join("")}
      ${inst.length ? `<div class="sluitcat paneel"><div class="sluitkop"><b>⚙️ Instellingen van de lijst</b><select data-cat="inst" aria-label="Instellingen van de lijst">
          ${doelen.map(x => `<option value="naar:${esc(x.id)}" ${basis === "naar:" + x.id ? "selected" : ""}>→ overnemen door ${esc(x.icoon)} ${esc(x.naam)}</option>`).join("")}
          <option value="nieuw" ${basis === "nieuw" ? "selected" : ""}>→ naar de nieuwe lijst</option><option value="weg">niet meenemen</option></select></div>
        <div class="hint">${inst.join(" · ")}. Overnemen = alleen wat de andere lijst zelf nog niet heeft; heeft hij al werktijden of een takenlijst, dan blijven die. Met de takenlijst gaan de taken die erbij horen gekoppeld mee.</div></div>` : ""}
      <p class="hint">↩ Na het sluiten kun je het ongedaan maken; gesloten lijsten blijven 30 dagen terug te zetten (Instellingen → Mappen &amp; lijsten, op dit apparaat).</p>
      ${tlTekst}${deelTekst}
    </div>
    <div class="dvoet"><button class="knop" value="annuleer">Annuleren</button><div class="rechts"><button class="knop gevaar" value="ok">Lijst sluiten</button></div></div></form>`;
  dlg2.onclose = () => {
    dlg2.onclose = null;
    if (dlg2.returnValue !== "ok") return;
    const f = $("#wegForm");
    const cat = (k) => $(`select[data-cat="${k}"]`, f)?.value || basis;
    const keuze = (k, i) => $(`select[data-item="${k}:${i}"]`, f)?.value || "";
    // wat er per item gebeurt: "naar:<id>", "nieuw" of "weg"
    const pKeus = new Map(projecten.map((p, i) => [p.id, keuze("projecten", i) || cat("projecten")]));
    const tKeus = new Map(taken.map((t, i) => [t.id, keuze("taken", i) || (inProject(t) ? pKeus.get(t.project) : cat("taken"))]));
    const itemKeus = (id) => tKeus.get(id) || pKeus.get(id);
    const bKeus = new Map(blokken.map((b, i) => [b.id, keuze("agenda", i) || itemKeus(b.item) || cat("agenda")]));
    for (const b of oudeBlokken) bKeus.set(b.id, itemKeus(b.item) || cat("agenda"));
    const kKeus = new Map(koersHier.map((k, i) => [k.id, keuze("koers", i) || cat("koers")]));
    const alles = [...pKeus.values(), ...tKeus.values(), ...bKeus.values(), ...kKeus.values(), ...(agendaKopp.length ? [cat("agenda")] : [])];
    const nWeg = [...pKeus.values(), ...tKeus.values()].filter(x => x === "weg").length + [...kKeus.values()].filter(x => x === "weg").length;
    if (nWeg && !confirm(`${nWeg} ${nWeg === 1 ? "item wordt" : "items worden"} definitief verwijderd (dit kan niet ongedaan worden). Lijst „${o.naam}” sluiten?`)) return;
    // reservekopie vóór er iets verandert: om het ongedaan te maken (en 30 dagen terug te zetten)
    const vanLijst = new Set([...projecten, ...taken].map(x => x.id));
    const kopie = { o: structuredClone(o), items: structuredClone([...projecten, ...taken]),
      planning: structuredClone(d().planning.filter(b => b.overzicht === o.id || vanLijst.has(b.item))), koers: structuredClone(koersHier),
      agendas: agendaKopp.map(([k]) => k), tl: tl ? { k: tl, x: structuredClone(d().takenlijsten[tl]) } : null, doelen: {}, nieuw: "" };
    const instKeus = inst.length ? (cat("inst") || basis) : "weg";
    let nieuweL = null;
    if (alles.includes("nieuw") || instKeus === "nieuw") {
      const naam = ($("input[name=nieuwNaam]", f)?.value || "").trim() || o.naam + " (bewaard)";
      nieuweL = { id: uid() + (sessie.ik ? uid() : ""), naam, kleur: o.kleur, icoon: o.icoon, map: isIk(o.eigenaar) || !o.eigenaar ? o.map || "" : "", mensen: [], verdeling: "samen",
                  modus: o.modus || "vrij", locatie: o.locatie || "", doelAgenda: o.doelAgenda ?? null, tijden: structuredClone(o.tijden || []) };
      const deel = ingelogd() && nieuweL.map ? deelVan(nieuweL.map) : null; if (deel) erfDelen(nieuweL, deel);
      d().overzichten.push(nieuweL);
      if (actief) { actief = [...actief, nieuweL.id]; voorkeur.zet("actief", actief); }
    }
    if (nieuweL) kopie.nieuw = nieuweL.id;
    const doelVan = (k) => k === "nieuw" ? nieuweL : k?.startsWith("naar:") ? overzicht(k.slice(5)) : null;
    // instellingen overnemen (alleen wat de andere lijst nog niet heeft) en de takenlijst-koppeling verhuizen
    const instDoel = doelVan(instKeus);
    let tlMee = false;
    if (instDoel) {
      kopie.doelen[instDoel.id] = structuredClone({ modus: instDoel.modus, tijden: instDoel.tijden, locatie: instDoel.locatie, doelAgenda: instDoel.doelAgenda });
      if (o.modus === "vast" && (o.tijden || []).length && !(instDoel.modus === "vast" && (instDoel.tijden || []).length)) { instDoel.modus = "vast"; instDoel.tijden = structuredClone(o.tijden); }
      if (o.locatie && !instDoel.locatie) instDoel.locatie = o.locatie;
      if (o.doelAgenda && !instDoel.doelAgenda) instDoel.doelAgenda = o.doelAgenda;
      if (tl && !takenlijstVan(instDoel.id)) { d().takenlijsten[tl].lijst = instDoel.id; tlMee = true; }   // bekend blijft: niets dubbel binnenhalen
    }
    const wegP = new Set(projecten.filter(p => pKeus.get(p.id) === "weg").map(p => p.id));
    const wegT = new Set(taken.filter(t => tKeus.get(t.id) === "weg").map(t => t.id));
    const houdExt = (x, n) => tlMee && n.id === instDoel.id && x.ext?.bron === tl;   // gaat mee met de takenlijst: koppeling houden
    for (const p of projecten) { const n = doelVan(pKeus.get(p.id)); if (n) { p.overzicht = n.id; if (!houdExt(p, n)) delete p.ext; } }
    for (const t of taken) { const n = doelVan(tKeus.get(t.id)); if (n) { t.overzicht = n.id; if (!houdExt(t, n)) delete t.ext; } }
    d().projecten = d().projecten.filter(p => !wegP.has(p.id));
    d().taken = d().taken.filter(t => !wegT.has(t.id));
    for (const t of d().taken) if (wegP.has(t.project)) t.project = null;                       // project weg, taak blijft: losse taak
    for (const p of d().projecten) if (wegP.has(p.ouder)) p.ouder = "";
    d().taken.forEach(t => { if (t.wachtOp?.some(x => wegT.has(x))) t.wachtOp = t.wachtOp.filter(x => !wegT.has(x)); });
    d().koers.forEach(a => { a.taken = a.taken.filter(x => !wegT.has(x)); });
    for (const b of [...blokken, ...oudeBlokken]) { const n = doelVan(bKeus.get(b.id)); if (n) b.overzicht = n.id; }
    d().planning = d().planning.filter(b => !(bKeus.get(b.id) === "weg" || wegT.has(b.item) || wegP.has(b.item)));
    const ag = doelVan(cat("agenda")); for (const [, a] of agendaKopp) a.lijst = ag ? ag.id : "";
    for (const k of koersHier) { const n = doelVan(kKeus.get(k.id)); if (n) { k.doel = { soort: "lijst", id: n.id }; if (k.gedeeld && n.opslag) k.gedeeld = false; } }
    d().koers = d().koers.filter(k => kKeus.get(k.id) !== "weg");
    if (tlMee) { const sl = tl; tl = ""; sluitLijst(); tl = sl; } else sluitLijst();
    if (!o.opslag) bewaarGesloten(kopie);
    bewaar();
    const verhuisd = [...new Set([...pKeus.values(), ...tKeus.values(), ...bKeus.values(), ...kKeus.values()].filter(x => x !== "weg").map(x => doelVan(x)?.naam).filter(Boolean))];
    toast(`Lijst „${o.naam}” gesloten${verhuisd.length ? ` — verhuisd naar ${verhuisd.map(n => "„" + n + "”").join(", ")}` : ""}${nWeg ? ` · ${nWeg} verwijderd` : ""}`,
      o.opslag ? null : { label: "↩ Ongedaan maken", f: () => zetGeslotenTerug(kopie.t) });
  };
  dlg2.returnValue = ""; dlg2.showModal();
}
// ---------- gesloten lijsten: 30 dagen terug te zetten (op dit apparaat) ----------
const GESLOTEN = "tijdkompas_gesloten";
// v228: staat 'Gesloten lijsten' uit in je cookie-instellingen, dan bewaart de browser niets (toestemming.js); dan houdt dit tabblad de
// kopie vast, zodat 'Ongedaan maken' toch werkt (na herladen is hij weg)
let geslotenGeheugen = null;
function geslotenLijsten() {
  if (geslotenGeheugen) return geslotenGeheugen.filter(x => x && Date.now() - x.t < 30 * 864e5);
  try { return (JSON.parse(localStorage.getItem(GESLOTEN) || "[]") || []).filter(x => x && Date.now() - x.t < 30 * 864e5); } catch { return []; }
}
function bewaarGesloten(kopie) {
  kopie.t = Date.now();
  const l = [kopie, ...geslotenLijsten()].slice(0, 10);
  if (!mag("herstel.gesloten")) { geslotenGeheugen = l; return; }
  try { localStorage.setItem(GESLOTEN, JSON.stringify(l)); } catch { try { localStorage.setItem(GESLOTEN, JSON.stringify(l.slice(0, 2))); } catch {} }
}
function zetGeslotenTerug(t) {
  const l = geslotenLijsten(), k = l.find(x => x.t === t); if (!k) { toast("Niet meer gevonden"); return; }
  const D = d();
  if (!overzicht(k.o.id)) D.overzichten.push(structuredClone(k.o));
  const zet = (lijst, x) => { const i = lijst.findIndex(y => y.id === x.id); if (i >= 0) lijst[i] = x; else lijst.push(x); };
  for (const x of structuredClone(k.items)) zet(x.type === "project" ? D.projecten : D.taken, x);
  const bids = new Set(k.planning.map(b => b.id)); D.planning = [...D.planning.filter(b => !bids.has(b.id)), ...structuredClone(k.planning)];
  for (const x of structuredClone(k.koers)) zet(D.koers, x);
  for (const a of k.agendas) if (D.agendas?.[a]) D.agendas[a].lijst = k.o.id;
  if (k.tl && D.takenlijsten?.[k.tl.k]) D.takenlijsten[k.tl.k] = structuredClone(k.tl.x);
  for (const [id, v] of Object.entries(k.doelen || {})) { const x = overzicht(id); if (x) Object.assign(x, v); }
  if (k.nieuw && !D.taken.some(x => x.overzicht === k.nieuw) && !D.projecten.some(x => x.overzicht === k.nieuw)) D.overzichten = D.overzichten.filter(x => x.id !== k.nieuw);
  if (actief && !actief.includes(k.o.id)) { actief = [...actief, k.o.id]; voorkeur.zet("actief", actief); }
  if (geslotenGeheugen) geslotenGeheugen = l.filter(x => x !== k);
  else try { localStorage.setItem(GESLOTEN, JSON.stringify(l.filter(x => x !== k))); } catch {}
  bewaar(); render(); toast(`Lijst „${k.o.naam}” staat weer terug, met alles wat erin zat`);
}
function geslotenBlok() {
  const l = geslotenLijsten(); if (!l.length) return "";
  return `<h3>↩ Onlangs gesloten</h3><p class="hint">Gesloten lijsten zet je hier binnen 30 dagen terug, met alles wat erin zat (ook wat je verwijderde). Dit wordt op dit apparaat bewaard.</p>
    <div class="lijst">${l.map(k => `<div class="linkrij"><span>${esc(k.o.icoon || "📋")}</span><span>${esc(k.o.naam)} <small class="hint">gesloten ${esc(fmtDatum(dagStr(new Date(k.t))))} · ${k.items.length} taken/projecten</small></span>
      <button type="button" class="knop klein" data-gesloten="${k.t}">Terugzetten</button></div>`).join("")}</div>`;
}
function nieuweLijst({ map: inMap = "", soort = "lijst" } = {}) {
  const vrijeKleur = LIJSTKLEUREN.find(k => !d().overzichten.some(o => o.kleur === k)) || LIJSTKLEUREN[d().overzichten.length % LIJSTKLEUREN.length];
  let icoon = "", zelfGekozen = false, naamTekst = "";
  const teken = () => {
    dlg2.innerHTML = `<form method="dialog" id="lijstForm"><div class="dkop"><h2>Nieuwe ${soort === "map" ? "map" : "lijst"}</h2><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <div class="segment" role="group" aria-label="Soort"><button type="button" data-soort="lijst" aria-pressed="${soort === "lijst"}">📋 Lijst</button><button type="button" data-soort="map" aria-pressed="${soort === "map"}">📁 Map</button></div>
      <div class="rij"><div class="veld" style="max-width:70px">Icoon<button type="button" class="emojiknop" data-emoji="nieuw" title="Icoon kiezen">${esc(icoon || (soort === "map" ? "📁" : "📋"))}</button><input type="hidden" name="icoon" value="${esc(icoon || (soort === "map" ? "📁" : "📋"))}"></div>
        <label class="veld" style="max-width:70px">Kleur<input type="color" name="kleur" value="${vrijeKleur}"></label>
        <label class="veld">Naam<input type="text" name="naam" value="${esc(naamTekst)}" placeholder="${soort === "map" ? "bv. Werk" : "bv. Werkgroep duurzaamheid"}" required autofocus></label></div>
      <label class="veld">In map${mapKeuze(inMap, new Set(), `name="map"`)}</label>
      ${soort === "lijst" ? `<div class="segment" role="group" aria-label="Verdeling">${Object.entries(VERDELING).map(([k, [n]]) => `<button type="button" data-verd="${k}" aria-pressed="${k === "samen"}">${n}</button>`).join("")}</div>
      <p class="hint" style="margin:0" id="verdUitleg">${VERDELING.samen[1]}</p>
      <p class="hint" style="margin:0">In een map neemt de lijst de tijden, locatie en doelagenda over van een andere lijst in die map; is de map gedeeld, dan wordt de lijst ook gedeeld. Alles is daarna aan te passen bij Instellingen → Mappen &amp; lijsten.</p>`
      : `<p class="hint" style="margin:0">Een map bevat lijsten en andere mappen. Deel je de map, dan gaat alles erin mee.</p>`}
    </div>
    <div class="dvoet"><div class="rechts"><button class="knop prim" value="ok">Maken</button></div></div></form>`;
  };
  teken();
  let verdeling = "samen";
  dlg2.onclick = (e) => {
    const so = e.target.closest("[data-soort]"), vd = e.target.closest("[data-verd]");
    const ek = e.target.closest("[data-emoji]");
    if (ek) { kiesEmoji(ek, { naam: $("[name=naam]", dlg2).value, soort, huidig: $("[name=icoon]", dlg2).value }, (v) => { icoon = v; zelfGekozen = true; ek.textContent = v; $("[name=icoon]", dlg2).value = v; }); return; }
    if (so && so.dataset.soort !== soort) { inMap = $("[name=map]", dlg2).value; naamTekst = $("[name=naam]", dlg2).value; if (!zelfGekozen) icoon = ""; soort = so.dataset.soort; teken(); }
    if (vd) { verdeling = vd.dataset.verd; $$("[data-verd]", dlg2).forEach(b => b.setAttribute("aria-pressed", b === vd)); $("#verdUitleg").textContent = VERDELING[verdeling][1]; }
  };
  dlg2.onclose = () => {
    dlg2.onclose = null;
    if (dlg2.returnValue !== "ok") return;
    const f = $("#lijstForm"), v = (n) => $(`[name=${n}]`, f).value, naam = v("naam").trim(); if (!naam) return;
    const inm = v("map"), id = uid() + (sessie.ik ? uid() : ""), deel = ingelogd() ? deelVan(inm) : null;
    if (soort === "map") {
      const m = { id, naam, icoon: v("icoon").trim() || "📁", kleur: v("kleur"), ouder: inm };
      if (deel) erfDelen(m, deel);
      d().mappen.push(m); bewaar(); toast(`Map „${naam}” gemaakt`); return;
    }
    const buur = lijstenOnder(inm).map(overzicht).find(o => o && !o.slot);
    const o = { id, naam, kleur: v("kleur"), icoon: v("icoon").trim() || "📋", map: inm, mensen: [], verdeling,
                modus: buur?.modus || "vrij", locatie: buur?.locatie || "", doelAgenda: buur?.doelAgenda ?? null, tijden: structuredClone(buur?.tijden || []) };
    if (deel) erfDelen(o, deel);
    d().overzichten.push(o);
    if (actief) { actief = [...actief, o.id]; voorkeur.zet("actief", actief); }
    bewaar(); toast(`Lijst „${naam}” gemaakt${deel ? ` en gedeeld zoals map „${deel.naam}”` : ""}`);
  };
  dlg2.onsubmit = (e) => { const f = $("#lijstForm"); if (f && e.submitter?.value === "ok" && !$("[name=naam]", f).value.trim()) e.preventDefault(); };
  // icoon volgt de naam zolang je zelf nog niets koos (Werk → 💼, Boot → ⛵ …)
  dlg2.oninput = (e) => {
    if (e.target.name !== "naam" || zelfGekozen || !$("#lijstForm")) return;
    const v = voorstellen(e.target.value, soort)[0], k = $("[data-emoji=nieuw]", dlg2);
    if (v && k) { k.textContent = v; $("[name=icoon]", dlg2).value = v; icoon = v; }
  };
  dlg2.returnValue = "";
  dlg2.showModal();
}

// ---------- wat speelt er in een periode? ----------
// "gepland" — er staat in de periode een blok voor
// "doen"    — Doen, en nog niet (helemaal) ingepland
// "gat"     — nog niet ingepland, en er is in de periode een echt vrij gat voor: minstens een uur, of (met een geschatte tijd)
//             minstens zo lang als die schatting. Zonder schatting geldt alleen het uur.
// null      — speelt niet (bijv. gepland op een andere dag, of geen ruimte)
function maakRelevant(van, tot) {
  const gatVan = new Date(Math.max(van, Date.now())), cache = new Map();
  const gat = (t) => {
    if (gatVan >= tot) return 0;
    const p = plekVan(t), k = `${t.overzicht}|${p.eigenLoc}|${p.loc}`;
    if (!cache.has(k)) cache.set(k, grootsteGat(t, gatVan, tot));
    return cache.get(k);
  };
  return (t) => {
    if (!t || t.status === "klaar") return null;
    if (d().planning.some(b => b.item === t.id && b.soort !== "reis" && new Date(b.start) < tot && new Date(b.eind) > van)) return "gepland";
    if (!isMijn(t) || doorGelinktIngepland(t)) return null;
    const st = planStatus(t);
    if (kwadrant(t) === "doen") return st.soort === "ja" ? null : "doen";
    if (st.soort !== "niet" || kwadrant(t) === "schrappen" || (t.type === "taak" && wachtNogOp(t).length)) return null;
    const drempel = t.schatting > 0 ? Math.min(60, t.schatting) : 60;
    return gat(t) >= drempel ? "gat" : null;
  };
}

// ---------- zelf inplannen: voorstellen op basis van je beschikbaarheid ----------
function projectRijPlan(p) {
  const wacht = p.status === "klaar" ? [] : aiActiesIn(p);
  return `<div class="item${planKlasse(p)}${actieKlasse(p) || (wacht.length ? " actie" : "")}" data-id="${p.id}" data-type="project" style="--ok:${ovKleur(p.overzicht)}"><span class="picoon" style="color:var(--ok)">${pIcoon(p)}</span>
    <div class="ibody"><div class="ititel">${esc(p.titel)}</div><div class="imeta">${planTag(p)}${qTag(p)}${aiWachtTag(wacht)}${datumTags(p)}</div></div>${duurTekst(p)}</div>`;
}
/** Bij een project: hoeveel taken erin op jou wachten (vraag of beoordelen) */
function aiWachtTag(l) {
  if (!l.length) return "";
  const v = l.filter(x => aiActie(x) === "vraag").length, b = l.filter(x => aiActie(x) === "beoordelen").length, m = l.filter(x => aiBerichtNieuw(x) && aiActie(x) !== "vraag").length;
  return `<span class="tag aitag actie" title="${l.map(x => "„" + esc(x.titel) + "”").join(", ")}">${[v ? `❓ ${v} ${v === 1 ? "vraag" : "vragen"}` : "", m ? `💬 ${m} ${m === 1 ? "nieuw bericht" : "nieuwe berichten"}` : "", b ? `👀 ${b} te beoordelen` : ""].filter(Boolean).join(" · ")}</span>`;
}
const dagKort = (x) => fmtDatum(dagStr(x));
function planTaak(it) {
  if (!it) return;
  let minDuur = null, aantal = 16, melding = "", aanpas = null;   // aanpas: {dag, van, tot} van een voorstel dat je bijstelt
  let agendaKeuze = "";                                            // "" = standaard, een agenda, of "geen"
  let kijk = null, schuifMee = true, vsLaatst = [];
  const heeftDeadline = !!harde(it);
  let deadlineVoor = heeftDeadline;                                // deadline gaat voor: taken zonder (of met latere) deadline schuiven op
  let keuze = null;                                                // { start, duur, probleem } — wachten op jouw keuze bij een deadlineprobleem
  const isDoen = () => kwadrant(it) === "doen";                    // Doen gaat zonder pardon over lagere kwadranten heen (die schuiven op)
  // welke (wijkende) blokken staan er nu in een voorstel — om te laten zien wat er opschuift
  const staatEr = (v) => { const f = negeer(); return f ? d().planning.filter(b => b.item && b.item !== it.id && b.soort !== "reis" && b.soort !== "uitloop" && new Date(b.start) < v.b && new Date(b.eind) > v.a && f(b)) : []; };
  const negeer = () => isDoen() ? (b) => (b.item !== it.id && wijkbaar(b, it)) || (deadlineVoor && magWijkenVoor(it, b))
    : deadlineVoor ? (b) => magWijkenVoor(it, b) : null;                               // kijk: { dag, van, tot } voor het dagbeeld; schuifMee: andere taken wijken
  const kanAgenda = () => Object.entries(d().agendas || {}).some(([k, a]) => a.schrijf && verbindingVanBron(k));
  const R = raster();
  const opRaster = (m) => Math.ceil(m / R) * R;
  // opnieuw tekenen zonder dat het venster naar boven springt
  let eersteKeer = true;
  const teken = () => {
    const y = eersteKeer ? 0 : ($(".dlijf", dlg2)?.scrollTop || 0);
    tekenInhoud(); eersteKeer = false;
    const lijf = $(".dlijf", dlg2); if (lijf) lijf.scrollTop = y;
  };
  const tekenInhoud = () => {
    const s = planStatus(it), { ov, loc, reis } = plekVan(it), l = locatie(loc);
    if (!ov) { dlg2.close(); return; }
    if (minDuur == null) minDuur = Math.max(R, Math.min(voorkeur.lees("planMin", 60), opRaster(s.rest || s.nodig || 30)));
    const gelinkt = doorGelinktIngepland(it);
    const vs = it.status === "klaar" ? [] : planVoorstellen(it, minDuur, { aantal, negeer: negeer() }); vsLaatst = vs;
    const perDag = [];
    for (const v of vs) { const g = perDag.find(x => x.dag === v.dag); if (g) g.v.push(v); else perDag.push({ dag: v.dag, v: [v] }); }
    const dl = harde(it), doel = doelDatum(it);
    const waar = ov.modus === "vast" ? `binnen de vaste tijden van ${esc(ov.icoon)} ${esc(ov.naam)}` : "in je vrije tijd (beschikbaarheid min werk, reistijd en afspraken)";
    const morgen = new Date(Date.now() + 864e5);
    if (!kijk) { const v0 = vs[0]; kijk = v0 ? { dag: v0.dag, van: fmtTijd(v0.a.toISOString()), tot: fmtTijd(new Date(v0.a.getTime() + Math.min(v0.duur, opRaster(s.rest || 60)) * 60000).toISOString()) }
                          : { dag: dagStr(morgen), van: "09:00", tot: hhmm(9 * 60 + opRaster(Math.min(s.rest || 60, 240))) }; }
    const tijdIn = (naam, w) => `<input type="time" name="${naam}" value="${esc(w)}" step="300">`;
    dlg2.innerHTML = `<form method="dialog" id="planForm"><div class="dkop"><span class="soort" style="color:${ovKleur(it.overzicht)}">📅 Inplannen</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <h2 style="margin:0">${esc(it.titel)}</h2>
      <div class="hint">Vrije gaten ${waar}${l && l.id !== "thuis" ? ` · 📍 ${esc(l.naam)}${reis ? ` (${reis} min reizen heen en terug)` : ""}` : ""}${dl ? ` · ⏰ deadline ${fmtDatum(dl)}` : doel ? ` · 🎯 ${fmtDatum(doel)}` : ""}</div>
      <div class="planstand plvast pl-${s.soort}">${s.soort === "klaar" ? "✓ Afgerond" : `<div>Ingepland: <b>${fmtDuur(s.min) || "0"}</b> van <b>${fmtDuur(s.nodig) || "–"}</b>${s.rest ? ` · nog <b>${fmtDuur(s.rest)}</b>` : " ✓"}${it.schatting ? "" : ` <small class="hint">(geen schatting: 30 min aangenomen)</small>`}</div>
        <div class="balk"><i style="width:${Math.min(100, Math.round(100 * (s.min || 0) / Math.max(1, s.nodig || 1)))}%"></i></div>
        ${s.rest ? `<button type="button" class="knop klein prim" data-actie="pvul" title="De eerstvolgende vrije gaten (van minstens de lengte hieronder) vullen tot de geschatte tijd is ingepland">⚡ Vul automatisch tot ${fmtDuur(s.nodig)}</button>` : ""}`}</div>
      ${melding ? `<div class="hint" style="color:var(--groen)">${melding}</div>` : ""}
      ${s.blokken.length ? `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Staat ingepland</div><div class="lijst">${s.blokken.map(b =>
        `<div class="linkrij"><span>${b.vanFamilie ? "🔗" : b.vast ? "📌" : "⚡"}</span><span>${dagKort(new Date(b.start))} ${fmtTijd(b.start)}–${fmtTijd(b.eind)}</span><span class="hint">${b.vanFamilie ? "door je gelinkte account" : b.vast ? "vastgezet" : "automatisch"}</span>
          ${b.vanFamilie ? "" : `<button type="button" class="x" data-blokweg="${b.id}" title="Uit de planning halen">✕</button>`}</div>`).join("")}</div></div>` : ""}
      ${gelinkt ? `<div class="hint">🔗 Deze lijst hoort bij je gelinkte account. Wat je hier inplant, staat in de agenda die je hieronder kiest; je gelinkte account plant het dan niet nog eens.</div>` : ""}
      ${it.status === "klaar" ? "" : `
      ${isMijn(it) ? "" : `<div class="hint">👤 Toegewezen aan ${esc(wieTekst(it))}. Plan je hem zelf in, dan staat hij in jóuw agenda.</div>`}
      ${kwadrant(it) === "doen" ? `<div><button type="button" class="knop" data-actie="pvoorrang">⚡ Met voorrang: zo snel mogelijk (andere taken wijken)</button></div>` : ""}
      ${aanpas ? `<div class="aanpas paneel"><b>Blok aanpassen — ${dagKort(new Date(aanpas.dag + "T12:00"))}</b>
        <div class="rij" style="align-items:end"><label class="veld">Van${tijdIn("avan", aanpas.van)}</label><label class="veld">Tot${tijdIn("atot", aanpas.tot)}</label>
          <button type="button" class="knop prim" data-actie="aZet">Plaatsen</button><button type="button" class="knop" data-actie="aWeg">Annuleren</button></div>
        <span class="hint">Het vrije gat loopt van ${aanpas.gatVan} tot ${aanpas.gatTot}.</span></div>` : ""}
      ${kanAgenda() ? `<label class="veld">In welke agenda<select name="pagenda">${blokAgendaOpties(agendaKeuze, standaardAgenda({ item: it.id, overzicht: it.overzicht }), viaEigenaar({ item: it.id, overzicht: it.overzicht }))}</select></label>` : ""}
      ${!agendaKeuze && viaEigenaar({ item: it.id, overzicht: it.overzicht }) ? `<div class="hint">🔗 Deze lijst hoort bij ${esc(viaEigenaar({ item: it.id, overzicht: it.overzicht }).email || "je andere account")}: dat account zet het blok in zijn eigen agenda zodra Tijdkompas daar open is (op welk apparaat dan ook).</div>` : ""}
      ${keuze ? `<div class="paneel deadlinekeuze"><b>⚠️ Let op: dit gaat ten koste van een deadline</b>
        <div class="lijst" style="margin:6px 0">${keuze.probleem.map(p => `<div class="linkrij"><span>⏰</span><span>„${esc(p.item.titel)}” <span class="hint">— deadline ${fmtDatum(p.deadline)}, ${p.tot ? "zou pas klaar zijn " + fmtDatum(p.tot) : "past dan nergens meer"}</span></span></div>`).join("")}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop prim" data-actie="pkeuzeToch">Toch zo plannen</button><button type="button" class="knop" data-actie="pkeuzeNiet">Niet doen</button></div></div>` : ""}
      ${heeftDeadline ? `<label class="schakel"><input type="checkbox" id="pdeadline" ${deadlineVoor ? "checked" : ""}> ⏰ Deadline gaat voor: taken zonder deadline (of met een latere) schuiven op naar het volgende lege moment</label>` : ""}
      <div class="rij" style="align-items:end">
        <label class="veld" title="Alleen vrije gaten van minstens deze lengte worden voorgesteld">Gaten van minstens<input type="text" name="pmin" value="${fmtDuur(minDuur)}" style="max-width:110px"></label>
        <button type="button" class="knop klein" data-actie="pmin">Zoeken</button>
      </div>
      ${isDoen() ? `<div class="hint">⚡ Doen gaat voor: hieronder staan ook de momenten waar nu een taak uit een lager kwadrant staat (⏩). Die schuift door naar het volgende lege moment${plekGebonden(it) ? "; omdat deze taak op een vaste plek moet, wijken daar ook Doen-taken die overal kunnen" : ""}.</div>` : ""}
      <div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">${isDoen() ? "Momenten" : "Vrije gaten"} — klik om het hele gat te plannen; <b>rechtsklik of lang drukken</b> om het blok in te korten of te verschuiven</div>
        ${perDag.length ? `<div class="voorstellen">${perDag.map(g => `<div class="vdag"><button type="button" class="vdagknop" data-kijk="${g.dag}" title="Laat de agenda van deze dag zien">${fmtDatum(g.dag)} 👁</button>${g.v.map(v =>
          `<button type="button" class="voorstel${v.naDeadline ? " laat" : ""}" data-zet="${v.a.toISOString()}" data-tot="${v.b.toISOString()}" title="${v.naDeadline ? "Ná de deadline · " : ""}Klik: hele gat plannen · rechtsklik of lang drukken: aanpassen">${fmtTijd(v.a.toISOString())}–${fmtTijd(v.b.toISOString())}<small>${fmtDuur(v.duur)}${v.reis ? ` · 🚗 ${v.reis}m heen/terug` : ""}</small>${v.naDeadline ? "<small>na deadline</small>" : ""}${staatEr(v).length ? `<small class="vwijkt" title="Staat er nu; schuift door naar het volgende lege moment">⏩ ${staatEr(v).map(b => esc(String(b.titel || "").slice(0, 28))).join(", ")}</small>` : ""}</button>`).join("")}</div>`).join("")}</div>
          ${vs.length >= aantal ? `<button type="button" class="knop klein" data-actie="pmeer" style="margin-top:8px">Meer gaten tonen</button>` : ""}`
          : `<div class="leeg" style="padding:14px">Geen vrij gat van ${fmtDuur(minDuur)} of langer in de komende 4 weken ${waar}. Kies een kortere lengte, of kies hieronder zelf een moment.</div>`}
      </div>
      <div id="kieszelf"><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Of kies zelf — tik in de dag op een tijd, of vul hem in</div>
        <div class="rij" style="align-items:end"><label class="veld">Dag<input type="date" name="pdag" value="${kijk.dag}"></label>
          <label class="veld">Van${tijdIn("pvan", kijk.van)}</label><label class="veld">Tot${tijdIn("ptot", kijk.tot)}</label>
          <button type="button" class="knop" data-actie="pzelf">Hier plaatsen</button></div>
        <label class="schakel" style="margin-top:6px"><input type="checkbox" id="pschuif" ${schuifMee ? "checked" : ""}> Staan er andere taken? Die schuiven automatisch door naar het volgende lege moment</label>
        <div id="dagbeeld">${dagBeeld(kijk, it, schuifMee || isDoen())}</div></div>`}
      <p class="hint" style="margin:0">Blokken beginnen op een heel of half uur: eindigt een afspraak om kwart over, dan begin je om half (de rest is pauze). Afspraken die in je agenda op „vrij” staan tellen niet mee.
        Wat je hier plaatst wordt 📌 vastgezet: ⚡ Automatisch inplannen laat het staan en plant alleen de rest; het komt meteen in de gekozen agenda.</p>
    </div>
    <div class="dvoet"><div class="rechts"><button type="button" class="knop" data-actie="popen">Open ${it.type === "project" ? "project" : "taak"}</button><button class="knop prim" value="ok">Klaar</button></div></div></form>`;
  };
  // Plaats [start, eind); met een waarschuwing als het ergens mee botst
  const zet = (start, eind, controleer = true, forceer = false) => {
    const duur = Math.round((eind - start) / 60000);
    if (!(duur > 0)) { toast("De eindtijd moet na de begintijd liggen"); return; }
    if (eind <= new Date()) { toast("Dat moment is al voorbij"); return; }
    const bots = controleer && !forceer ? botsingen(it, start, eind, { blokkenMogenWijken: schuifMee || deadlineVoor || isDoen() }) : [];
    if (bots.length && !confirm(`Let op:\n• ${bots.join("\n• ")}\n\nToch hier plaatsen?`)) return;
    const rr = plaatsMetWijken(it, start, duur, agendaKeuze || undefined, { wijken: schuifMee || deadlineVoor || isDoen(), forceer: forceer || isDoen() });
    if (!rr.ok) { keuze = { start, duur, probleem: rr.probleem }; melding = ""; teken(); $(".deadlinekeuze", dlg2)?.scrollIntoView?.({ block: "nearest" }); return; }
    keuze = null;
    const r = rr, wijk = [...rr.geschoven, ...rr.niet], nietGepast = rr.niet;
    if (nietGepast.length) zetHerplan([...herplanIds(), ...nietGepast.map(e => e.blok.item).filter(Boolean)]);
    kijk = { dag: dagStr(start), van: fmtTijd(start.toISOString()), tot: fmtTijd(r.blok.eind) };
    const geschoven = wijk.filter(e => !nietGepast.includes(e));
    const doel = doelAgendaVan(r.blok), via = viaEigenaar(r.blok);
    melding = `✓ Ingepland: ${dagKort(start)} ${fmtTijd(start.toISOString())}–${fmtTijd(r.blok.eind)}${doel ? " · komt in " + esc(agendaNaam(doel)) : via ? " · komt in de agenda van " + esc(via.email || "je andere account") : ""}${r.vervallen ? ` · ${r.vervallen} automatisch ingepland${r.vervallen === 1 ? " blok" : "e blokken"} van deze taak vervangen` : ""}${geschoven.length ? ` · doorgeschoven: ${geschoven.map(e => `„${esc(e.blok.titel)}” → ${dagKort(new Date(e.blok.start))} ${fmtTijd(e.blok.start)}`).join(", ")}` : ""}${nietGepast.length ? ` · ${nietGepast.length} paste nergens (bij „Opnieuw in te plannen”)` : ""}${rr.probleem?.length ? ` · ⚠️ ${rr.probleem.map(p => `„${esc(p.item.titel)}” haalt zijn deadline (${fmtDatum(p.deadline)}) niet`).join(", ")}` : ""}`;
    aanpas = null; minDuur = null; bewaar(); teken();
    if (wijk.length) agendaBij(wijk.flatMap(e => [e.blok, e.heen, e.terug].filter(Boolean).map(b => b.id)));
    if (doel) doeNaarAgenda(new Set(d().planning.filter(x => x.item === it.id && new Date(x.eind) > new Date()).map(x => x.id))).catch(() => {});   // meteen in die agenda (alleen dit blok en de reistijd)
  };
  const openAanpas = (b) => {
    const a = new Date(b.dataset.zet), e = new Date(b.dataset.tot);
    aanpas = { dag: dagStr(a), van: fmtTijd(a.toISOString()), tot: fmtTijd(e.toISOString()), gatVan: fmtTijd(a.toISOString()), gatTot: fmtTijd(e.toISOString()) };
    teken(); $("[name=atot]", dlg2)?.focus?.();
  };
  let lang = null, langGedaan = false;   // lang drukken (telefoon) = rechtsklik
  dlg2.oncontextmenu = (e) => { const b = e.target.closest(".voorstel"); if (!b) return; e.preventDefault(); clearTimeout(lang); langGedaan = true; openAanpas(b); };
  dlg2.onpointerdown = (e) => { const b = e.target.closest(".voorstel"); if (!b || e.button > 0) return; langGedaan = false; clearTimeout(lang); lang = setTimeout(() => { langGedaan = true; openAanpas(b); }, 550); };
  dlg2.onpointerup = dlg2.onpointercancel = dlg2.onpointerleave = () => clearTimeout(lang);
  dlg2.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.zet) {
      if (langGedaan) { langGedaan = false; return; }
      const va = new Date(b.dataset.zet); let vb = new Date(b.dataset.tot);
      // gaat het gat over andere taken heen (deadline gaat voor), neem dan alleen de tijd die nog nodig is
      const st = planStatus(it), over = d().planning.some(x => x.item && x.item !== it.id && x.soort !== "reis" && new Date(x.start) < vb && new Date(x.eind) > va);
      if (over) vb = new Date(Math.min(vb, va.getTime() + opRaster(st.rest || st.nodig || 30) * 60000));
      zet(va, vb, false); return;
    }
    if (b.dataset.kijk) {                                           // laat de agenda van die dag zien (bij "kies zelf")
      const duur = minVan(kijk.tot) - minVan(kijk.van) > 0 ? minVan(kijk.tot) - minVan(kijk.van) : 60, v1 = vsLaatst.find(v => v.dag === b.dataset.kijk);
      kijk = v1 ? { dag: v1.dag, van: fmtTijd(v1.a.toISOString()), tot: hhmm(Math.min(minVan(fmtTijd(v1.a.toISOString())) + duur, 23 * 60 + 45)) } : { ...kijk, dag: b.dataset.kijk };
      teken(); $("#kieszelf", dlg2)?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }); return;
    }
    if (b.dataset.blokweg) { const x = d().planning.find(y => y.id === b.dataset.blokweg); if (x) { haalBlokWeg(x); melding = "Blok uit de planning gehaald"; minDuur = null; bewaar(); teken(); } return; }
    const a = b.dataset.actie;
    const tijd = (n) => $(`[name=${n}]`, dlg2)?.value || "";
    if (a === "pmin") { const v = leesDuur(tijd("pmin")); if (v > 0) { minDuur = Math.max(5, Math.round(v / 5) * 5); voorkeur.zet("planMin", minDuur); aantal = 16; melding = ""; teken(); } else toast("Vul een lengte in, bv. 1u30 of 45m"); }
    else if (a === "pmeer") { aantal += 16; teken(); }
    else if (a === "pkeuzeToch" && keuze) { const k = keuze; keuze = null; zet(k.start, new Date(k.start.getTime() + k.duur * 60000), false, true); }
    else if (a === "pkeuzeNiet") { keuze = null; melding = "Niets veranderd"; teken(); }
    else if (a === "pvul") {
      // de eerstvolgende vrije gaten vullen tot de rest is ingepland (gaten van minstens de gekozen lengte, of korter als er minder over is)
      const v0 = leesDuur($("[name=pmin]", dlg2)?.value || "");
      if (v0 > 0) minDuur = Math.max(5, Math.round(v0 / 5) * 5);
      const min = minDuur || 30, gezet = [];
      for (let n = 0, st = planStatus(it); st.rest > 0 && n < 30; n++, st = planStatus(it)) {
        const v = planVoorstellen(it, Math.min(st.rest, min), { aantal: 1, negeer: negeer() })[0]; if (!v) break;
        const dur = Math.min(st.rest, v.duur), r = plaatsMetWijken(it, v.a, dur, agendaKeuze || undefined, { wijken: schuifMee || deadlineVoor || isDoen(), forceer: isDoen() });
        if (!r.ok) { keuze = { start: v.a, duur: dur, probleem: r.probleem }; break; }
        gezet.push(r.blok);
      }
      const st = planStatus(it);
      melding = gezet.length ? `✓ ${gezet.length} ${gezet.length === 1 ? "blok" : "blokken"} ingepland: ${gezet.map(b => `${dagKort(new Date(b.start))} ${fmtTijd(b.start)}–${fmtTijd(b.eind)}`).join(", ")}${st.rest ? ` — nog ${fmtDuur(st.rest)} paste niet binnen 4 weken` : ""}` : "Geen vrij gat gevonden binnen 4 weken";
      bewaar(); teken();
      if (gezet.some(b => doelAgendaVan(b))) doeNaarAgenda(new Set(d().planning.filter(x => x.item === it.id && new Date(x.eind) > new Date()).map(x => x.id))).catch(() => {});
    }
    else if (a === "pvoorrang") naSluiten(dlg2, () => doenVenster(it));
    else if (a === "aWeg") { aanpas = null; teken(); }
    else if (a === "aZet" || a === "pzelf") {
      const dag = a === "aZet" ? aanpas.dag : tijd("pdag"), van = tijd(a === "aZet" ? "avan" : "pvan"), tot = tijd(a === "aZet" ? "atot" : "ptot");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dag) || !/^\d{2}:\d{2}$/.test(van) || !/^\d{2}:\d{2}$/.test(tot)) { toast("Kies een dag, begin- en eindtijd"); return; }
      zet(new Date(dag + "T" + van), new Date(dag + "T" + tot));
    }

    else if (a === "popen") { dlg2.close(); openEditor(it); }
  };
  dlg2.onkeydown = (e) => { if (e.key === "Enter" && e.target.name === "pmin") { e.preventDefault(); $('[data-actie="pmin"]', dlg2).click(); } };
  // dagbeeld bijwerken zonder het hele venster opnieuw te tekenen
  const kijkBij = () => { const db = $("#dagbeeld", dlg2); if (db) db.innerHTML = dagBeeld(kijk, it, schuifMee || isDoen()); };
  const leesKijk = () => { const v = (n) => $(`[name=${n}]`, dlg2)?.value || ""; kijk = { dag: v("pdag") || kijk.dag, van: v("pvan") || kijk.van, tot: v("ptot") || kijk.tot }; };
  dlg2.onchange = (e) => {
    if (e.target.name === "pagenda") agendaKeuze = e.target.value;
    if (["pdag", "pvan", "ptot"].includes(e.target.name)) { leesKijk(); kijkBij(); }
    if (e.target.id === "pschuif") { schuifMee = e.target.checked; kijkBij(); }
    if (e.target.id === "pdeadline") { deadlineVoor = e.target.checked; teken(); }
  };
  dlg2.oninput = (e) => { if (["pdag", "pvan", "ptot"].includes(e.target.name)) { leesKijk(); kijkBij(); } };
  // tik in het dagbeeld = begintijd (op het halve uur), de duur blijft gelijk
  dlg2.dagTik = (min) => { if (!$("#planForm", dlg2)) return; kijk = { ...kijk }; dagTikInvullen(min, "pvan", "ptot", kijk); kijkBij(); };
  dlg2.onclose = () => { clearTimeout(lang); for (const k of ["onkeydown", "oncontextmenu", "onpointerdown", "onpointerup", "onpointercancel", "onpointerleave", "oninput", "dagTik", "onclose"]) dlg2[k] = null; };
  teken();
  if (!dlg2.open) dlg2.showModal();
}

// Een venster vervangen door een ander in hetzelfde dialoogvenster: pas verder als het oude écht dicht is.
// (De browser meldt "dicht" iets later; zou het nieuwe venster al open staan, dan ruimt de afsluiting van het oude
// de knoppen van het nieuwe op — en kun je nergens meer op klikken.)
function naSluiten(dl, verder) {
  if (!dl.open) { verder(); return; }
  let gedaan = false;
  const door = () => { if (gedaan) return; gedaan = true; setTimeout(verder, 0); };
  dl.addEventListener("close", door, { once: true });
  dl.close();
  setTimeout(door, 60);                                         // vangnet
}

// ---------- Doen: meteen, met voorrang ----------
// Taken die voor een Doen-taak uit de agenda zijn gehaald: blijven zichtbaar tot ze weer ingepland (of klaar) zijn
const herplanIds = () => voorkeur.lees("herplan", []);
function zetHerplan(ids) { voorkeur.zet("herplan", [...new Set(ids)]); }
function herplanBlok() {
  const items = herplanIds().map(id => taak(id) || project(id)).filter(t => t && t.status !== "klaar" && planStatus(t).soort !== "ja");
  if (items.length !== herplanIds().length) zetHerplan(items.map(t => t.id));
  if (!items.length) return "";
  return `<div class="paneel herplan"><div class="rij" style="align-items:center;justify-content:space-between">
      <b>🔁 Opnieuw in te plannen (${items.length})</b>
      <span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="knop klein prim" data-actie="herplanAlles">⚡ Nu opnieuw inplannen</button>
        <button type="button" class="knop klein" data-actie="herplanWis" title="Lijst wissen (de taken blijven gewoon bestaan)">Lijst wissen</button></span></div>
    <p class="hint" style="margin:4px 0 8px">Deze zijn uit je agenda gehaald om ruimte te maken voor iets uit Doen. Plan ze opnieuw in, alles tegelijk of per taak.</p>
    <div class="lijst">${items.map(t => t.type === "taak" ? itemRij(t) : projectRijPlan(t)).join("")}</div></div>`;
}
// ---------- per dag inplannen ----------
const dagVan = (ds) => { const [j, m, dd] = ds.split("-").map(Number); return new Date(j, m - 1, dd); };
const dagNaamLang = (ds) => { const t = fmtDatum(ds); return t.charAt(0).toUpperCase() + t.slice(1); };
/** Eén dag vullen met het belangrijkste werk; de wijzigingen gaan meteen naar je agenda('s), met ongedaan maken */
function planDagActie(ds) {
  const voor = d().planning.map(b => ({ ...b })), oud = new Set(voor.map(b => b.id));
  const r = planAutomatisch(actieveOverzichten(), { dag: dagVan(ds) });
  const nieuw = new Set(d().planning.map(b => b.id)), weg = [...oud].filter(id => !nieuw.has(id)), bij = [...nieuw].filter(id => !oud.has(id));
  laatsteWaarschuwingen = r.waarschuwingen; bewaar(); agendaBij([...weg, ...bij]);
  toast(r.blokken ? `⚡ ${dagNaamLang(ds)}: ${r.taken} ${r.taken === 1 ? "taak" : "taken"} ingepland${r.waarschuwingen.length ? " · " + r.waarschuwingen.length + " waarschuwing(en)" : ""}`
                  : `${dagNaamLang(ds)}: er past niets (meer) bij${r.waarschuwingen.length ? " · zie de waarschuwing" : ""}`,
    { label: "Ongedaan maken", f: () => { d().planning = voor; werkGeplandBij(d().overzichten.map(o => o.id)); laatsteWaarschuwingen = []; bewaar(); agendaBij([...weg, ...bij]); toast("Teruggezet zoals het was"); } });
}
const maandagStr = (ds) => { const x = dagVan(ds); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dagStr(x); };
/** De hele week (vanaf nu) als voorlopige planning; per dag herzien maakt die dag definitief */
function planWeekActie(ds) {
  const voor = d().planning.map(b => ({ ...b })), oud = new Set(voor.map(b => b.id));
  const r = planAutomatisch(actieveOverzichten(), { week: dagVan(ds) });
  const nieuw = new Set(d().planning.map(b => b.id)), weg = [...oud].filter(id => !nieuw.has(id)), bij = [...nieuw].filter(id => !oud.has(id));
  voorkeur.zet("weekplanGezien", maandagStr(ds));
  laatsteWaarschuwingen = r.waarschuwingen; bewaar(); agendaBij([...weg, ...bij]);
  toast(`🗓️ Voorlopige weekplanning: ${r.taken} ${r.taken === 1 ? "taak" : "taken"} ingepland — herzie elke dag met ⚡${r.waarschuwingen.length ? " · " + r.waarschuwingen.length + " waarschuwing(en)" : ""}`,
    { label: "Ongedaan maken", f: () => { d().planning = voor; werkGeplandBij(d().overzichten.map(o => o.id)); laatsteWaarschuwingen = []; bewaar(); agendaBij([...weg, ...bij]); toast("Teruggezet zoals het was"); } });
}
/** Op maandag: herinnering om de week voorlopig te plannen (tot je dat doet of "niet nu" zegt) */
function weekplanBlok() {
  const vd = vandaagStr(), ma = maandagStr(vd);
  if (dagVan(vd).getDay() !== 1 || voorkeur.lees("weekplanGezien", "") === ma) return "";
  const nu = new Date(), al = d().planning.filter(b => new Date(b.start) >= nu && maandagStr(dagStr(new Date(b.start))) === ma && b.soort !== "reis").length;
  return `<div class="paneel weekplan"><b>🗓️ Nieuwe week</b> <span class="hint">Maak een voorlopige planning voor de hele week; elke dag herzie je hem (bijv. ’s ochtends of na de lunch) met ⚡ Vandaag inplannen.${al ? ` Er staan al ${al} blokken deze week; die worden opnieuw verdeeld (vastgezette blijven).` : ""}</span>
    <span style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="knop klein prim" data-actie="planWeek" data-w="${vd}">🗓️ Week voorlopig inplannen</button><button type="button" class="knop klein" data-actie="weekplanLater">Niet nu</button></span></div>`;
}
/** Alle reserveringen vanaf nu weg (ook uit Google/Outlook), zodat je per dag met een schone lei opnieuw kunt inplannen */
function wisReserveringen() {
  const nu = new Date(), toek = d().planning.filter(b => new Date(b.start) >= nu), vast = toek.filter(b => b.vast);
  if (!toek.length) { toast("Er staan geen reserveringen meer in de toekomst"); return; }
  const inAgenda = toek.filter(b => d().extern?.[b.id]).length;
  if (!confirm(`Alle ${toek.length - vast.length} ingeplande ${toek.length - vast.length === 1 ? "reservering" : "reserveringen"} vanaf nu wissen?${inAgenda ? `\n\nOok uit je Google/Outlook-agenda (${inAgenda} ${inAgenda === 1 ? "staat" : "staan"} erin).` : ""}\nJe taken zelf blijven gewoon bestaan; daarna plan je dag voor dag opnieuw in met ⚡.`)) return;
  const ookVast = vast.length ? confirm(`Ook de ${vast.length} vastgezette ${vast.length === 1 ? "blok" : "blokken"} wissen? (Annuleren = die blijven staan)`) : false;
  const voor = d().planning.map(b => ({ ...b }));
  const weg = toek.filter(b => ookVast || !b.vast).map(b => b.id), wegSet = new Set(weg);
  d().planning = d().planning.filter(b => !wegSet.has(b.id));
  werkGeplandBij(d().overzichten.map(o => o.id)); laatsteWaarschuwingen = []; bewaar(); agendaBij(weg);
  toast(`🧹 ${weg.length} ${weg.length === 1 ? "reservering" : "reserveringen"} gewist${inAgenda ? " — ook uit je agenda" : ""}`,
    { label: "Ongedaan maken", f: () => { d().planning = voor; werkGeplandBij(d().overzichten.map(o => o.id)); bewaar(); agendaBij(weg); toast("Teruggezet zoals het was"); } });
}
// Na een wijziging: blokken die in een agenda staan of moeten komen, meteen bijwerken (alleen die)
function agendaBij(ids) {
  const set = new Set([...ids].filter(Boolean));
  if (!set.size || !verbindingen().length) return;
  if (![...set].some(id => d().extern?.[id] || (d().planning.find(b => b.id === id) && doelAgendaVan(d().planning.find(b => b.id === id))))) return;
  doeNaarAgenda(set).catch(() => {});
}
/** Komt een taak (net) in Doen? Dan meteen op het eerste moment dat kan, volgens de instelling. */
function naDoen(it, wasDoen) {
  if (!it || wasDoen || kwadrant(it) !== "doen" || it.status === "klaar" || !isMijn(it) || doorGelinktIngepland(it)) return;
  if (it.type === "project" && !zelfInTePlannen(it)) return;
  if (planStatus(it).soort === "ja") {
    const k = metVoorrang(it, { modus: "kijk" });
    if (!k.gevonden || !k.eerder) return;   // staat al zo vroeg als kan
  }
  const m = d().instellingen.doenModus || "vragen";
  if (m === "vragen") setTimeout(() => doenVenster(it), 0);
  else voerVoorrangUit(it, m, false);
}
const blokMoment = (b) => `${fmtDatum(dagStr(new Date(b.start)))} ${fmtTijd(b.start)}–${fmtTijd(b.eind)}`;
const voorrangMoment = (r) => r.blokken.length === 1 ? blokMoment(r.blokken[0]) : `in ${r.blokken.length} blokken, vanaf ${fmtDatum(dagStr(r.a))} ${fmtTijd(r.a.toISOString())}`;
const aantalTaken = (n) => `${n} ${n === 1 ? "taak" : "taken"}`;
function voerVoorrangUit(it, modus, hierAl) {
  const voor = d().planning.map(b => ({ ...b })), herplanVoor = herplanIds();
  const r = metVoorrang(it, { modus, hierAl });
  if (!r.gevonden) { toast(r.alGenoeg ? `„${it.titel}” heeft al genoeg tijd ingepland` : `Geen plek gevonden voor „${it.titel}” in de komende 4 weken`); return; }
  const terugLijst = [...new Set([...r.weg, ...r.niet].map(b => b.item).filter(Boolean))];
  if (terugLijst.length) zetHerplan([...herplanIds(), ...terugLijst]);
  bewaar();
  const delen = [`⚡ „${it.titel}” staat ${voorrangMoment(r)}`];
  if (r.verschoven.length) delen.push(`${aantalTaken(new Set(r.verschoven.map(v => v.blok.item)).size)} doorgeschoven`);
  if (r.weg.length) delen.push(`${aantalTaken(r.weg.length)} eruit gehaald (bij „Opnieuw in te plannen”)`);
  if (r.niet.length) delen.push(`${aantalTaken(r.niet.length)} paste${r.niet.length === 1 ? "" : "n"} nergens meer (bij „Opnieuw in te plannen”)`);
  if (r.rest) delen.push(`nog ${fmtDuur(r.rest)} tekort in de komende 4 weken`);
  if (r.probleem.length) delen.push(`⚠️ ${r.probleem.map(p => `„${p.item.titel}”`).join(", ")} haalt de deadline niet meer`);
  toast(delen.join(" — "), { label: "Ongedaan maken", f: () => {
    d().planning = voor; werkGeplandBij(d().overzichten.map(o => o.id)); zetHerplan(herplanVoor); bewaar(); agendaBij(r.gewijzigd); toast("Teruggezet zoals het was");
  } });
  agendaBij(r.gewijzigd);
}
function doenVenster(it, hierAl = false) {
  const k = metVoorrang(it, { modus: "kijk", hierAl });
  const p = plekVan(it), l = locatie(p.eigenLoc || p.loc);
  const plekGebonden = !!l && l.id !== "thuis" && (p.reis > 0 || (p.ov?.modus === "vast" && p.eigenLoc));
  const vandaag = vandaagStr();
  const perTaak = new Map();
  for (const v of k.verschoven || []) { const x = perTaak.get(v.blok.item); if (!x) perTaak.set(v.blok.item, { ...v }); }
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort" style="color:var(--q-doen)">⚡ Doen — zo snel mogelijk</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <h2 style="margin:0">${esc(it.titel)}</h2>
      ${k.gevonden ? `<div class="planstand">Komt vooraan: <b>${fmtDuur(k.duur)}</b>${hierAl ? ` · je bent er al (geen reistijd)` : l && l.id !== "thuis" ? ` · 📍 ${esc(l.naam)}` : ""}
          <div class="lijst" style="margin-top:6px">${k.blokken.map(b => `<div class="linkrij"><span>⚡</span><span>${blokMoment(b)}</span><span class="hint">${fmtDuur(minutenTussen(b))}</span></div>`).join("")}</div>
          ${k.rest ? `<div class="hint">⚠️ Nog ${fmtDuur(k.rest)} tekort: daar is in de komende ${hierAl ? "uren" : "4 weken"} geen werktijd meer voor.</div>` : ""}
          ${k.eigenDeadline ? `<div class="hint">⚠️ Dat is niet op tijd voor de deadline (${fmtDatum(k.eigenDeadline)}).</div>` : ""}</div>`
        : k.alGenoeg ? `<div class="leeg" style="padding:14px">Er staat al genoeg tijd voor ingepland.</div>`
        : `<div class="leeg" style="padding:14px">Geen plek gevonden in de komende 4 weken${plekGebonden ? ` op ${esc(l.naam)}` : ""}.</div>`}
      ${plekGebonden && !hierAl && (!k.gevonden || dagStr(k.a) !== vandaag) ? `<div class="hint">📍 Deze taak moet op ${esc(l.naam)}${k.gevonden ? `; daar ben je pas weer ${fmtDatum(dagStr(k.a))}` : ""}.</div>
        <div><button type="button" class="knop" data-actie="hierAl">📍 Ik ben vandaag (toch) op ${esc(l.naam)}</button></div>` : ""}
      ${k.gevonden && perTaak.size ? `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Schuift door naar achteren (in dezelfde volgorde)</div><div class="lijst">${[...perTaak.values()].map(v =>
        `<div class="linkrij"><span>⏩</span><span>${esc(v.blok.titel)}</span><span class="hint">${fmtDatum(dagStr(new Date(v.van)))} ${fmtTijd(v.van)} → ${fmtDatum(dagStr(new Date(v.naar)))} ${fmtTijd(v.naar)}${v.stukken > 1 ? ` (in ${v.stukken} stukken)` : ""}</span></div>`).join("")}</div></div>`
        : k.gevonden ? `<div class="hint">Er hoeft niets te wijken.</div>` : ""}
      ${k.gevonden && k.niet?.length ? `<div class="hint">Past daarna nergens meer (komt bij „Opnieuw in te plannen”): ${k.niet.map(b => `„${esc(b.titel)}”`).join(", ")}</div>` : ""}
      ${k.gevonden && k.probleem?.length ? `<div class="deadlinekeuze"><b>⚠️ Let op: dit gaat ten koste van een deadline</b>${k.probleem.map(x => `<div>„${esc(x.item.titel)}” (deadline ${fmtDatum(x.deadline)}) ${x.tot ? `is dan pas ${fmtDatum(x.tot)} klaar` : "past dan niet meer"}</div>`).join("")}</div>` : ""}
      <label class="schakel"><input type="checkbox" id="doenOnthoud"> Voortaan niet meer vragen, maar meteen zo doen</label>
    </div>
    <div class="dvoet"><button type="button" class="knop" data-actie="nietNu">Niet nu</button>
      <div class="rechts"><button type="button" class="knop" data-actie="zelf">📅 Zelf kiezen</button>
        ${k.gevonden ? `${k.inDeWeg.length ? `<button type="button" class="knop" data-actie="weg" title="Wat in de weg zit gaat eruit en komt op de lijst om opnieuw in te plannen">Anderen eruit</button>` : ""}
        <button type="button" class="knop prim" data-actie="schuif" title="Deze taak vooraan; wat er stond schuift in dezelfde volgorde door naar de volgende lege werktijd">⚡ ${perTaak.size ? "Vooraan, rest schuift door" : "Inplannen"}</button>` : ""}</div></div></form>`;
  dlg2.onclick = (e) => {
    const a = e.target.closest("button")?.dataset.actie; if (!a) return;
    if (a === "hierAl") { doenVenster(it, true); return; }
    if (a === "nietNu") { dlg2.close(); return; }
    if (a === "zelf") { naSluiten(dlg2, () => planTaak(it)); return; }
    if (a === "weg" || a === "schuif") {
      if ($("#doenOnthoud", dlg2)?.checked) { d().instellingen.doenModus = a; }
      naSluiten(dlg2, () => voerVoorrangUit(it, a, hierAl));
    }
  };
  dlg2.onchange = null; dlg2.onclose = () => { dlg2.onclick = null; dlg2.onclose = null; };
  if (!dlg2.open) dlg2.showModal();
}
const minutenTussen = (b) => Math.round((new Date(b.eind) - new Date(b.start)) / 60000);
// ---------- eerder klaar: wat doe je met de vrijgekomen tijd? ----------
function naarVorenTekst(r) {
  const n = new Set(r.details.map(x => x.blok.item)).size, eerste = r.details[0];
  return `${n ? `⏪ ${n} ${n === 1 ? "taak" : "taken"} naar voren gehaald${eerste ? ` („${eerste.blok.titel}” nu ${fmtDatum(dagStr(new Date(eerste.naar)))} ${fmtTijd(eerste.naar)})` : ""}` : "Er stond niets meer om naar voren te halen"}${r.uitloop ? ` · uitloop ${fmtTijd(r.uitloop.start)}–${fmtTijd(r.uitloop.eind)} gereserveerd` : ""}`;
}
function vrijeTijdVenster(it, v, na) {
  // ingesteld op meteen naar voren halen: niet vragen
  const km = d().instellingen.klaarModus;
  if (km === "voren" || km === "vorenUitloop") {
    const voor = d().planning.map(b => ({ ...b }));
    const r = vrijeTijd(it, v, "schuif", { uitloopAchteraan: km === "vorenUitloop" }); bewaar();
    const ids = [v.blok.id, ...v.overig.map(b => b.id), ...r.gewijzigd, r.uitloop?.id];
    toast(naarVorenTekst(r), { label: "Ongedaan maken", f: () => { d().planning = voor; werkGeplandBij(d().overzichten.map(o => o.id)); bewaar(); agendaBij(ids); toast("Teruggezet zoals het was"); } });
    agendaBij(ids); na?.(); return;
  }
  const tekst = `${fmtDatum(dagStr(v.a))} ${fmtTijd(v.a.toISOString())}–${fmtTijd(v.b.toISOString())}`;
  const kandidaten = [...d().taken, ...d().projecten.filter(zelfInTePlannen)]
    .filter(t => t.id !== it.id && t.status !== "klaar" && isMijn(t) && !doorGelinktIngepland(t) && actieveOverzichten().includes(t.overzicht) && !wachtNogOp(t).length && planStatus(t).soort !== "ja")
    .sort((a, b) => prioriteit(b) - prioriteit(a)).slice(0, 6);
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort">⏱ Tijd over</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <h2 style="margin:0">${fmtDuur(v.min)} vrij: ${tekst}</h2>
      <p class="hint" style="margin:0">„${esc(it.titel)}” is eerder klaar dan gepland. Wat wil je met de vrijgekomen tijd?</p>
      <div class="keuzes">
        <button type="button" class="keuzeknop" data-actie="schuif"><b>⏪ Alles naar voren halen</b><small>Al het werk hierna schuift in dezelfde volgorde naar voren, ook van latere dagen: de hele planning loopt op.</small></button>
        <label class="schakel" style="margin:-4px 0 4px 10px"><input type="checkbox" id="uitloopAchter" ${d().instellingen.klaarModus === "voren" ? "" : "checked"}> ${fmtDuur(v.min)} reserve houden als uitloop (aan het eind van dit werkmoment)</label>
        <button type="button" class="keuzeknop" data-actie="uitloop"><b>⏳ Reserveren als uitloop</b><small>Blijft in je agenda staan, voor als iets uitloopt.</small></button>
        <button type="button" class="keuzeknop" data-actie="vrij"><b>☕ Vrijlaten</b><small>De tijd komt vrij; je agenda wordt bijgewerkt.</small></button>
      </div>
      ${kandidaten.length ? `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Of meteen iets anders oppakken</div><div class="lijst">${kandidaten.map(t =>
        `<button type="button" class="keuzeknop" data-pak="${t.id}" data-ptype="${t.type}"><b>${esc(t.titel)}</b><small>${KWADRANTEN[kwadrant(t)].naam} · nog ${fmtDuur(nogNodig(t))}${nogNodig(t) > v.min ? ` (past ${fmtDuur(v.min)})` : ""}</small></button>`).join("")}</div></div>` : ""}
    </div></form>`;
  let gekozen = false;
  const voor = d().planning.map(b => ({ ...b }));
  const klaar = (r, msg) => {
    gekozen = true; bewaar(); dlg2.close();
    const ids = [v.blok.id, ...v.overig.map(b => b.id), ...(r?.verschoven || []).map(b => b.id), ...(r?.gewijzigd || []), r?.uitloop?.id, r?.nieuw];
    toast(msg, { label: "Ongedaan maken", f: () => { d().planning = voor; werkGeplandBij(d().overzichten.map(o => o.id)); bewaar(); agendaBij(ids); toast("Teruggezet zoals het was"); } });
    agendaBij(ids);
  };
  dlg2.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pak) {
      const t = b.dataset.ptype === "project" ? project(b.dataset.pak) : taak(b.dataset.pak);
      vrijeTijd(it, v, "vrij");
      const duur = Math.min(v.min, Math.max(15, nogNodig(t)));
      const r = plaatsBlok(t, v.a, duur);
      klaar({ nieuw: r.blok.id }, `„${t.titel}” staat nu ${fmtTijd(v.a.toISOString())}–${fmtTijd(r.blok.eind)}`); return;
    }
    const a = b.dataset.actie; if (!["schuif", "uitloop", "vrij"].includes(a)) return;
    const r = vrijeTijd(it, v, a, { uitloopAchteraan: !!$("#uitloopAchter", dlg2)?.checked });
    klaar(r, a === "schuif" ? naarVorenTekst(r)
      : a === "uitloop" ? "Gereserveerd als uitloop" : "Tijd vrijgelaten");
  };
  // dicht zonder keuze = vrijlaten
  dlg2.onclose = () => { if (!gekozen) { vrijeTijd(it, v, "vrij"); bewaar(); agendaBij([v.blok.id, ...v.overig.map(b => b.id)]); } dlg2.onclick = null; dlg2.onclose = null; na?.(); };
  if (!dlg2.open) dlg2.showModal();
}

// ---------- een afspraak uit je agenda: altijd, alleen op werkdagen, of deze keer niet ----------
function afspraakRegel(ev, soort, lijst, alles = false) {
  if (soort === "verberg") { d().verborgen = { ...(d().verborgen || {}), [afspraakSleutel(ev)]: new Date().toISOString() }; return; }
  if (soort === "werkdag") {
    d().afspraakRegels = [...(d().afspraakRegels || []).filter(r => !(r.bron === ev.bron && r.titel.trim().toLowerCase() === String(ev.titel || "").trim().toLowerCase())),
      { id: uid(), bron: ev.bron, titel: String(ev.titel || "").slice(0, 200), lijst, soort: "werkdag" }];
  }
  // bij welke rol hoort hij: alleen deze keer, of alle afspraken met die naam uit die agenda
  if (soort === "werk" || soort === "prive") {
    if (alles) {
      const t = String(ev.titel || "").trim().toLowerCase();
      d().afspraakRegels = [...(d().afspraakRegels || []).filter(r => !(r.bron === ev.bron && r.lijst === lijst && r.soort !== "werkdag" && r.titel.trim().toLowerCase() === t)),
        { id: uid(), bron: ev.bron, titel: String(ev.titel || "").slice(0, 200), lijst, soort: soort === "werk" ? "rolwerk" : "rolprive" }];
    } else d().rolKeuzes = { ...(d().rolKeuzes || {}), [afspraakSleutel(ev)]: { rol: soort, lijst } };
    return;
  }
  if (soort === "herinnering") {
    if (alles) d().afspraakRegels = [...(d().afspraakRegels || []).filter(r => !(r.bron === ev.bron && r.soort === "herinnering" && r.titel.trim().toLowerCase() === String(ev.titel || "").trim().toLowerCase())),
      { id: uid(), bron: ev.bron, titel: String(ev.titel || "").slice(0, 200), lijst: "", soort: "herinnering" }];
    else d().herinneringen = { ...(d().herinneringen || {}), [afspraakSleutel(ev)]: new Date().toISOString() };
    return;
  }
  if (soort === "geenherinnering") {
    const t = String(ev.titel || "").trim().toLowerCase(), h = { ...(d().herinneringen || {}) }; delete h[afspraakSleutel(ev)]; d().herinneringen = h;
    d().afspraakRegels = (d().afspraakRegels || []).filter(r => !(r.bron === ev.bron && r.soort === "herinnering" && r.titel.trim().toLowerCase() === t));
    return;
  }
  if (soort === "altijd") {
    const t = String(ev.titel || "").trim().toLowerCase();
    d().afspraakRegels = (d().afspraakRegels || []).filter(r => !(r.bron === ev.bron && r.soort === "werkdag" && r.titel.trim().toLowerCase() === t));
  }
}
/** Waarom telt deze afspraak niet mee (en zie je hem niet)? "" = hij telt gewoon */
function verborgenReden(ev) {
  const k = afspraakSleutel(ev), f = familieRegels();
  if (d().verborgen?.[k]) return "weggedrukt";
  if (f.verborgen?.[k] && !d().tochTonen?.[k]) return "weggedrukt in je andere inlog";
  const r = regelVoor(ev);
  if (r?.soort === "werkdag" && !d().tochTonen?.[k]) { const o = overzicht(r.lijst); if (o && !dagTijden(o, dagStr(new Date(ev.start))).length) return `alleen op werkdagen van ${o.naam}`; }
  return "";
}
/** Alle weggedrukte afspraken: hier ({k, hier:true}) en in je andere inlog ({k, hier:false}), met de afspraak erbij als we die kennen */
function weggedrukt() {
  const mijn = d().verborgen || {}, fam = familieRegels().verborgen || {}, toch = d().tochTonen || {};
  const alle = [...d().bezet, ...familieAgenda().bezet], perK = new Map();
  for (const ev of alle) { const k = afspraakSleutel(ev); if (!perK.has(k)) perK.set(k, ev); }
  return [...Object.keys(mijn).map(k => ({ k, hier: true, ev: perK.get(k) || null })),
          ...Object.keys(fam).filter(k => !mijn[k] && !toch[k]).map(k => ({ k, hier: false, ev: perK.get(k) || null }))];
}
/** Weggedrukte afspraken (niet meetellen) terughalen, één voor één of allemaal */
function verborgenVenster() {
  const l = weggedrukt(), bekend = l.filter(x => x.ev).sort((a, b) => a.ev.start.localeCompare(b.ev.start)), los = l.filter(x => !x.ev);
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort">🙈 Weggedrukte afspraken</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      ${bekend.length ? `<div class="lijst">${bekend.map(({ k, hier, ev }) => { const a = new Date(ev.start); return `<div class="linkrij"><span>📅</span><span><b>${esc(ev.titel || "Afspraak")}</b><br><small class="hint">${dagVol(a, true)} · ${fmtTijd(ev.start)}–${fmtTijd(ev.eind)}${plaatsVan(ev) ? " · " + esc(plaatsVan(ev)) : ""}${hier ? "" : " · weggedrukt in je andere inlog"}</small></span>
        <button type="button" class="knop klein" data-vterug="${esc(k)}">↩ Terughalen</button></div>`; }).join("")}</div>` : `<div class="leeg" style="padding:12px">Geen weggedrukte afspraken in de agenda's die nu zijn opgehaald.</div>`}
      ${los.length ? `<p class="hint">Plus ${los.length} van afspraken die niet (meer) in je opgehaalde agenda's staan (voorbij, of verplaatst). <button type="button" class="knop klein" data-vterug="~los">Vergeten</button></p>` : ""}
    </div>
    <div class="dvoet"><button type="button" class="knop" data-sluit>Sluiten</button><div class="rechts">${bekend.length > 1 ? `<button type="button" class="knop prim" data-vterug="*">↩ Alles terughalen</button>` : ""}</div></div></form>`;
  dlg2.onclick = (e) => {
    const k = e.target.closest("[data-vterug]")?.dataset.vterug; if (!k) return;
    const mijn = { ...(d().verborgen || {}) }, toch = { ...(d().tochTonen || {}) }, nu = new Date().toISOString();
    const doe = (x) => { if (x.hier) delete mijn[x.k]; else toch[x.k] = nu; };
    if (k === "*") bekend.forEach(doe);
    else if (k === "~los") los.forEach(x => { if (x.hier) delete mijn[x.k]; });
    else { const x = l.find(y => y.k === k); if (x) doe(x); }
    d().verborgen = mijn; d().tochTonen = toch; bewaar(); render();
    toast(k === "*" ? "Alles telt weer mee" : k === "~los" ? "Opgeruimd" : "Afspraak teruggehaald");
    if (weggedrukt().some(x => x.ev)) verborgenVenster(); else dlg2.close();
  };
  dlg2.onchange = null; dlg2.onclose = () => { dlg2.onclick = null; dlg2.onclose = null; };
  if (!dlg2.open) dlg2.showModal();
}

// ---------- agenda's om in te schrijven: hier gekoppeld, of van je andere inlog (via een verzoek) ----------
function alleDoelAgendas() {
  const hier = schrijfAgendas(), al = new Set(hier.map(a => a.k));
  const daar = familieSchrijfAgendas().filter(a => !al.has(a.k)).map(a => ({ k: `fam|${a.uid}|${a.k}`, naam: `${a.naam} — via je inlog ${a.email || "(gelinkt)"}`, primair: a.primair, account: a.account, fam: true }));
  return [...hier, ...daar];
}
const famDeel = (key) => { const i = key.indexOf("|", 4); return { uid: key.slice(4, i), k: key.slice(i + 1) }; };
function verzoekMaak(uid, k, x) {
  d().afspraakVerzoeken = [...(d().afspraakVerzoeken || []), { id: "v" + Math.random().toString(36).slice(2, 12), voor: uid, soort: "maak", k, ...x, gemaakt: new Date().toISOString() }];
}
function verzoekWis(uid, k, extId, titel) {
  d().afspraakVerzoeken = [...(d().afspraakVerzoeken || []), { id: "v" + Math.random().toString(36).slice(2, 12), voor: uid, soort: "wis", k, extId, titel, gemaakt: new Date().toISOString() }];
}
// Verzoeken van je andere inlog uitvoeren (in een agenda die hier gekoppeld is), en je eigen afgehandelde verzoeken opruimen
let verzoekBezig = false;
async function verwerkVerzoeken() {
  if (verzoekBezig || !ingelogd()) return;
  const mijn = d().afspraakVerzoeken || [], over = mijn.filter(v => !verzoekGedaan(v.id) && Date.now() - Date.parse(v.gemaakt || 0) < 30 * 864e5);
  if (over.length !== mijn.length) { d().afspraakVerzoeken = over; bewaar(); }
  const hier = new Set(schrijfAgendas().map(a => a.k)), lijst = verzoekenVoorMij().filter(v => hier.has(v.k));
  if (!lijst.length) return;
  verzoekBezig = true;
  try {
    for (const v of lijst) {
      let ok = true, fout = "";
      try {
        if (v.soort === "wijzig") { const ev = d().bezet.find(e => e.bron === v.k && e.extId === v.extId) || { bron: v.k, extId: v.extId, id: v.k + "#" + v.extId };
          await wijzigAgendaAfspraak(ev, { titel: v.titel, plaats: v.plaats, ...(v.start ? { start: v.start, eind: v.eind } : {}) }); }
        else if (v.soort === "wis") { const ev = d().bezet.find(e => e.bron === v.k && e.extId === v.extId) || { bron: v.k, extId: v.extId, id: v.k + "#" + v.extId }; await verwijderAgendaAfspraak(ev); }
        else { const r = await maakAfspraak({ titel: v.titel, start: v.start, eind: v.eind, plaats: v.plaats, omschrijving: v.omschrijving, doelen: [{ k: v.k, titel: v.titel }], extra: v.extra || [] }); if (r.fouten.length) { ok = false; fout = r.fouten[0]; } }
      } catch (e) { ok = false; fout = e.message; }
      d().afspraakGedaan = { ...(d().afspraakGedaan || {}), [v.id]: { ok, t: new Date().toISOString(), ...(fout ? { fout } : {}) } };
      toast(ok ? `${v.soort === "wis" ? "🗑" : v.soort === "wijzig" ? "✏️" : "📅"} „${v.titel}” ${v.soort === "wis" ? "uit" : v.soort === "wijzig" ? "aangepast in" : "in"} ${agendaNaam(v.k) || "je agenda"} (op verzoek van je andere inlog)` : `⚠️ „${v.titel}” van je andere inlog lukte niet: ${fout}`);
    }
    bewaar(); render();
  } finally { verzoekBezig = false; }
}
setInterval(() => verwerkVerzoeken().catch(() => {}), 20000);
setTimeout(() => verwerkVerzoeken().catch(() => {}), 4000);

/**
 * Nieuwe afspraak, zoals in een gewone agenda: komt in je Google/Outlook-agenda('s), of alleen in Tijdkompas.
 * Privé tijdens werktijd (huisarts, tandarts…): in je privé- én je werkagenda (daar desgewenst als „Privé-afspraak"),
 * telt niet als botsing met je werk, en de reistijd (vanaf kantoor en terug) kan er als blok bij.
 */
function nieuweAfspraak(start, eind = new Date(start.getTime() + 3600e3)) {
  const ag = alleDoelAgendas(), eig = eigenAgenda();
  const st = { titel: "", datum: dagStr(start), van: fmtTijd(start.toISOString()), tot: fmtTijd(eind.toISOString()), plaats: "", priveWerk: false, reisBlok: false,
    doelen: new Map(ag.filter(a => a.k === eig || (!eig && a === ag[0])).map(a => [a.k, "echt"])) };
  let timer = null, bezig = false;
  const tijden = () => { const a = new Date(st.datum + "T" + st.van), b = new Date(st.datum + "T" + st.tot); return isNaN(a) || isNaN(b) || b <= a ? null : { a, b }; };
  const plaatsVoorAgenda = () => { const l = d().locaties.find(x => x.naam.toLowerCase() === st.plaats.trim().toLowerCase()); return l ? (l.adres || l.naam) : st.plaats.trim(); };
  const reisInfo = () => {
    const t = tijden(); if (!t || !st.plaats.trim()) return null;
    return reisRond({ id: "__nieuw", titel: st.titel || "Afspraak", plaats: st.plaats.trim(), start: t.a.toISOString(), eind: t.b.toISOString(), bron: "tk" });
  };
  const beenTekst = (r, wat) => !r ? "" : `<div class="linkrij"><span>${r.status === "rood" ? "⛔" : r.status === "geel" ? "⚠️" : VERVOER[vervoer()].icoon}</span><span>${wat}: <b>${Math.round(r.min)} min</b>${r.marge ? ` + ${r.marge} marge` : ""}
      <span class="hint">· ${esc(r.van || "")} → ${esc(r.naar || "")}${r.status === "rood" ? ` — past niet (${Math.max(0, Math.round(r.beschikbaar))} min ertussen)` : r.status === "geel" ? " — krap, alleen zonder marge" : ""}${r.route ? "" : " (vaste reistijd)"}</span></span></div>`;
  const teken = () => {
    const t = tijden(), ri = reisInfo();
    const vertrek = ri?.heen && t ? new Date(t.a - (ri.heen.min + ri.heen.marge) * 6e4) : null;
    dlg2.innerHTML = `<form method="dialog" class="nieuweafspraak"><div class="dkop"><span class="soort">📅 Nieuwe afspraak</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <input type="text" name="titel" value="${esc(st.titel)}" placeholder="Titel, bv. Huisarts" maxlength="200" style="font-size:17px;font-weight:600" autocomplete="off">
      <div class="rij" style="align-items:end">
        <label class="veld">Datum<input type="date" name="datum" value="${esc(st.datum)}"></label>
        <label class="veld">Van<input type="time" name="van" value="${esc(st.van)}" step="300"></label>
        <label class="veld">Tot<input type="time" name="tot" value="${esc(st.tot)}" step="300"></label>
      </div>
      ${t ? "" : `<div class="hint" style="color:var(--q-doen)">De eindtijd moet na de begintijd liggen.</div>`}
      <label class="veld">Locatie<input type="text" name="plaats" data-adreszoek value="${esc(st.plaats)}" list="naLocaties" placeholder="adres, of een van je locaties (leeg of online = geen reistijd)" autocomplete="off"></label>
      <datalist id="naLocaties">${d().locaties.filter(l => l.id !== "thuis").map(l => `<option value="${esc(l.naam)}">`).join("")}</datalist>
      <label class="schakel"><input type="checkbox" name="priveWerk" ${st.priveWerk ? "checked" : ""}> 🩺 Privé-afspraak onder werktijd (bv. huisarts, tandarts) — mag tijdens je werk, in je privé- én werkagenda</label>
      ${ri && (ri.heen || ri.weg) ? `<div class="paneel naReis">${beenTekst(ri.heen, "Heen")}${beenTekst(ri.weg, "Daarna")}
          ${vertrek ? `<div class="hint">Vertrek ± <b>${fmtTijd(vertrek.toISOString())}</b>${ri.heen.van ? " vanaf " + esc(ri.heen.van) : ""}.</div>` : ""}
          ${reisNaarAgendaAan() ? `<div class="hint">🚗 De reistijd komt vanzelf als „voorlopig” in je agenda.</div>` : `<label class="schakel"><input type="checkbox" name="reisBlok" ${st.reisBlok ? "checked" : ""}> Reistijd ook als blok in de agenda('s) zetten</label>`}</div>`
        : st.plaats.trim() && routeStand.bezig ? `<div class="hint">⏳ Reistijd berekenen…</div>` : ""}
      <div><div class="hint" style="margin-bottom:4px">In welke agenda('s)</div>
        ${ag.length ? `<div class="lijst naAgendas">${ag.map(a => { const aan = st.doelen.has(a.k); return `<div class="linkrij"><label class="schakel" style="flex:1"><input type="checkbox" data-nadoel="${esc(a.k)}" ${aan ? "checked" : ""}> ${esc(a.naam)}</label>
            ${aan ? `<select data-natitel="${esc(a.k)}" title="Wat er in deze agenda als titel staat"><option value="echt" ${st.doelen.get(a.k) === "echt" ? "selected" : ""}>met titel</option><option value="prive" ${st.doelen.get(a.k) === "prive" ? "selected" : ""}>als „Privé-afspraak”</option></select>` : ""}</div>`; }).join("")}</div>
          ${st.doelen.size ? "" : `<div class="hint">Geen agenda gekozen: de afspraak staat alleen in Tijdkompas.</div>`}`
        : `<div class="hint">Er is (op dit apparaat) geen Google- of Outlook-agenda gekoppeld waarin Tijdkompas mag schrijven: de afspraak komt alleen in Tijdkompas. <a href="#instellingen" data-tab="koppelingen">Koppelen</a></div>`}
      </div>
    </div>
    <div class="dvoet"><button type="button" class="knop" data-sluit>Annuleren</button><div class="rechts"><button type="button" class="knop prim" data-na="opslaan" ${t && !bezig ? "" : "disabled"}>${bezig ? "Bezig…" : "Opslaan"}</button></div></div></form>`;
  };
  const lees = () => { for (const n of ["titel", "datum", "van", "tot", "plaats"]) { const el = dlg2.querySelector(`[name=${n}]`); if (el) st[n] = el.value; } };
  const herteken = () => { const f = document.activeElement, naam = f?.name, pos = f?.selectionStart; teken(); if (naam) { const el = dlg2.querySelector(`[name=${naam}]`); el?.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch {} } };
  dlg2.oninput = (e) => { if (e.target.name === "titel") { st.titel = e.target.value; return; } if (e.target.name === "plaats") lees(); };   // opnieuw tekenen pas bij "change" (keuze uit de adreszoeker of het veld verlaten)
  dlg2.onchange = (e) => {
    lees();
    const el = e.target;
    if (el.name === "priveWerk") {
      st.priveWerk = el.checked;
      if (st.priveWerk) {      // in alle hoofdagenda's (één per account); je eigen met titel, de rest als „Privé-afspraak"
        const perAccount = new Map(); for (const a of ag) if (!perAccount.has(a.account) || a.primair) perAccount.set(a.account, perAccount.get(a.account)?.primair ? perAccount.get(a.account) : a);
        for (const a of perAccount.values()) st.doelen.set(a.k, st.doelen.get(a.k) || (a.k === eig || st.doelen.size === 0 ? "echt" : "prive"));
        st.reisBlok = !reisNaarAgendaAan();
      }
    } else if (el.name === "reisBlok") st.reisBlok = el.checked;
    else if (el.dataset.nadoel) { el.checked ? st.doelen.set(el.dataset.nadoel, st.doelen.size ? "prive" : "echt") : st.doelen.delete(el.dataset.nadoel); if (!st.priveWerk && el.checked) st.doelen.set(el.dataset.nadoel, "echt"); }
    else if (el.dataset.natitel) st.doelen.set(el.dataset.natitel, el.value);
    herteken();
  };
  dlg2.onclick = async (e) => {
    if (e.target.closest("[data-tab]")) { dlg2.close(); return; }
    if (e.target.closest("[data-na]")?.dataset.na !== "opslaan") return;
    lees(); const t = tijden(); if (!t || bezig) return;
    const titel = st.titel.trim() || "Afspraak", plaats = plaatsVoorAgenda(), ri = st.reisBlok ? reisInfo() : null;
    const extra = [];
    if (ri?.heen) extra.push({ titel: `🚗 Reistijd naar ${st.priveWerk ? "afspraak" : titel}`, start: new Date(t.a - (ri.heen.min + ri.heen.marge) * 6e4).toISOString(), eind: t.a.toISOString() });
    if (ri?.weg) extra.push({ titel: `🚗 Reistijd terug${ri.weg.naar ? " naar " + ri.weg.naar : ""}`, start: t.b.toISOString(), eind: new Date(t.b.getTime() + (ri.weg.min + ri.weg.marge) * 6e4).toISOString() });
    const alle = [...st.doelen].map(([k, w]) => ({ k, titel: w === "prive" ? "Privé-afspraak" : titel }));
    const doelen = alle.filter(x => !x.k.startsWith("fam|")), doorgeven = alle.filter(x => x.k.startsWith("fam|"));
    bezig = true; teken();
    const oms = st.priveWerk ? "Privé-afspraak onder werktijd (via Tijdkompas)" : "";
    const r = doelen.length || !doorgeven.length ? await maakAfspraak({ titel, start: t.a.toISOString(), eind: t.b.toISOString(), plaats, doelen, extra, omschrijving: oms }) : { fouten: [] };
    for (const x of doorgeven) { const { uid, k } = famDeel(x.k); verzoekMaak(uid, k, { titel: x.titel, plaats: x.titel === titel ? plaats : "", start: t.a.toISOString(), eind: t.b.toISOString(), extra, omschrijving: oms }); }
    // privé onder werktijd: geen botsing met je werk melden (voor elke titel waaronder hij in een agenda staat)
    if (st.priveWerk) { const m = { ...(d().medisch || {}) }; for (const ev of r.gemaakt || []) if (!/^🚗/.test(ev.titel || "")) m[afspraakSleutel(ev)] = vandaagStr(); d().medisch = m; }
    if (st.priveWerk) for (const o of vasteLijsten()) {
      const g = { ...(o.genegeerd || {}) };
      for (const tt of new Set([titel, "Privé-afspraak", ...extra.map(x => x.titel)])) for (const x of [{ start: t.a.toISOString(), titel: tt }, ...extra.map(x => ({ start: x.start, titel: tt }))])
        g[`${o.id}|${x.start}|${vingerafdruk(x.titel)}`] = vandaagStr();
      o.genegeerd = g;
    }
    bewaar(); bezig = false; dlg2.close(); render();
    toast(r.fouten.length ? `⚠️ ${r.fouten[0]}` : `„${titel}” staat ${doelen.length ? "in " + (doelen.length === 1 ? "je agenda" : doelen.length + " agenda's") : doorgeven.length ? "klaar" : "in Tijdkompas"}${extra.length ? " (met reistijd)" : ""}${doorgeven.length ? ` — ${doorgeven.length === 1 ? "komt" : "komen"} in de agenda van je andere inlog zodra Tijdkompas daar open is` : ""}`);
  };
  // reistijden komen binnen terwijl het venster open is: even bijwerken
  const peil = setInterval(() => { if (!dlg2.open) { clearInterval(peil); return; } if (st.plaats.trim() && !bezig && !dlg2.contains(document.activeElement)) herteken(); }, 2000);
  dlg2.onclose = () => { clearInterval(peil); clearTimeout(timer); dlg2.onclick = null; dlg2.onclose = null; dlg2.oninput = null; dlg2.onchange = null; };
  teken();
  if (!dlg2.open) dlg2.showModal();
  setTimeout(() => dlg2.querySelector("[name=titel]")?.focus(), 30);
}
// ---------- een afspraak uit je agenda bekijken en aanpassen ----------
/** Hoe de reistijd naar deze afspraak gaat — of waarom die er niet is */
function reisUitleg(ev) {
  const pl = String(plaatsVan(ev) || "").trim(), herk = herkenLocatie(pl), thuis = locatie("thuis");
  const regel = (t) => `<div class="hint areis">${t}</div>`;
  if (!pl) return regel("🚗 Geen locatie bij deze afspraak, dus geen reistijd. Vul hieronder een adres in als je ergens heen moet.");
  if (!herk && isKamer(pl)) return regel(`📍 „${esc(pl)}” lijkt een kamer of zaal: tijdens werktijd of in je werkagenda geldt dat als op kantoor, dus geen reistijd. Is het toch ergens anders? Vul dan met ✏️ Wijzigen het adres in.`);
  if (!herk && !isFysiek(pl)) return regel(`🚗 „${esc(pl)}” ziet eruit als online (Teams, Zoom, een link): geen reistijd.`);
  { const ruw = thuis?.adres ? routeReistijd(thuis.adres, pl) : null;
    if (ruw && ruw.min > 240 && ruw.bron !== "zelf") return regel(`⚠️ De kaart vond voor „${esc(pl)}” een reistijd van ${Math.round(ruw.min / 60)} uur vanaf huis. Dat klopt vast niet, dus Tijdkompas negeert hem. Maak de locatie preciezer met ✏️ Wijzigen, of pas de reistijd aan bij Instellingen → Locaties → Bewaarde reistijden.`); }
  if (herk === "thuis") return regel("🏠 Thuis: geen reistijd.");
  if (!routesAan()) return regel("🚗 Reistijd berekenen staat uit (Instellingen → Locaties).");
  const r = reisRond(ev), deel = (x, wat) => {
    if (!x) return "";
    const waarom = x.route ? "" : routeUitleg(x.vanAdres, x.naarAdres);
    return `<div class="linkrij"><span>${x.status === "rood" ? "⛔" : x.status === "geel" ? "⚠️" : VERVOER[vervoer()].icoon}</span><span>${wat}: <b>${Math.round(x.min)} min</b>${x.marge ? ` + ${x.marge} marge` : ""} <span class="hint">· ${esc(x.van || "")} → ${esc(x.naar || "")}${x.route ? "" : waarom === "bezig" ? " · ⏳ route wordt berekend" : waarom === "niet gevonden" ? " · ⚠️ adres niet gevonden op de kaart: maak het preciezer (straat + huisnummer + plaats)" : waarom === "geen adres" ? " · vaste reistijd (geen adres bekend)" : ""}</span></span></div>`;
  };
  const geenThuis = !thuis?.adres ? `<div class="hint">📍 Je thuisadres ontbreekt (Instellingen → Locaties → Thuis): zonder startpunt geen reistijd van of naar huis.</div>` : "";
  if (!r.heen && !r.weg) return `<div class="paneel areis">${geenThuis || `<div class="hint">🚗 ${routeStand.bezig ? "⏳ Reistijd wordt berekend…" : "Geen reistijd gevonden voor dit adres."}</div>`}</div>`;
  return `<div class="paneel areis">${deel(r.heen, "Heen")}${deel(r.weg, "Daarna")}${geenThuis}${reisInAgenda(ev)}</div>`;
}
/** Staat de reistijd van deze afspraak als blok in Tijdkompas en als voorlopige afspraak in Google/Outlook? Zo niet: waarom niet */
function reisInAgenda(ev) {
  const a = new Date(ev.start), I = dagIndeling(new Date(a.getFullYear(), a.getMonth(), a.getDate()));
  const titel = ev.titel || "Afspraak", legs = I.reis.filter(r => r.afspraak === titel || r.vanAfspraak === titel);
  const regel = (ok, t) => `<div class="hint">${ok ? "✓" : "✗"} ${t}</div>`;
  if (!legs.length) {
    const soort = ev.vanUid ? ev.soortF : eventSoort(ev);
    const waarom = ev.eigen ? "deze afspraak is door Tijdkompas zelf gemaakt" : verborgenReden(ev) ? `de afspraak is verborgen (${verborgenReden(ev)})`
      : isHerinnering(ev) ? "de afspraak staat als herinnering (telt niet als bezet)"
      : soort && soort !== "bezet" ? `afspraken uit deze agenda tellen niet als bezet (instelling: „${soort}”, te wijzigen bij Instellingen → Agenda's & accounts)` : "onbekend";
    return regel(false, `Niet in je agenda als blok: ${esc(waarom)}.`);
  }
  if (!reisNaarAgendaAan()) return regel(true, "Staat als blok in Tijdkompas.") + regel(false, "Reistijd in je Google/Outlook-agenda staat uit (vinkje bij Instellingen → Locaties).");
  if (!verbindingen().length) return regel(true, "Staat als blok in Tijdkompas.") + regel(false, "Geen Google- of Outlook-agenda gekoppeld op dit apparaat.");
  const ex = d().reisExtern || {}, uit = legs.map(r => {
    const k = reisSleutel(r), doel = reisDoel(r), w = r.vanAfspraak === titel ? "daarna" : "heen";
    if (ex[k]) return regel(true, `Reistijd ${w} staat als „voorlopig” in ${esc(agendaNaam(ex[k].bron) || "je agenda")}.`);
    if (r.vanAdres && r.naarAdres && !r.route && routeUitleg(r.vanAdres, r.naarAdres) === "bezig") return regel(false, `Reistijd ${w}: wacht nog op de routeberekening.`);
    if (!doel) return regel(false, `Reistijd ${w}: geen agenda waarin Tijdkompas mag schrijven (de agenda van deze afspraak niet, en geen hoofdagenda gevonden).`);
    return regel(false, `Reistijd ${w}: nog niet in ${esc(agendaNaam(doel) || "je agenda")} gezet${reisStand.fout ? ` — laatste fout: ${esc(reisStand.fout)}` : ""}.`);
  });
  return regel(true, "Staat als blok in Tijdkompas.") + uit.join("") + (uit.some(x => x.includes("✗")) ? `<div><button type="button" class="knop klein prim" data-actie="reisNuAgenda">Nu in agenda zetten</button></div>` : "");
}
/** Velden om titel, tijd en locatie aan te passen — in Google/Outlook zelf, via je andere inlog, of (alleen locatie) in Tijdkompas */
function afspraakBewerk(ev) {
  const eigen = kanVerplaatsen(ev), fam = !!(ev.vanUid && ev.vanUid !== sessie.ik && ev.extId), lokaal = ev.bron === "tk";
  const kan = eigen || fam || lokaal, a = new Date(ev.start), b = new Date(ev.eind);
  const ov = d().afspraakPlaats?.[afspraakSleutel(ev)] != null;
  return `<details class="abewerk"><summary>✏️ Wijzigen${kan ? ": titel, tijd en locatie" : " (alleen de locatie — deze agenda is alleen-lezen)"}</summary>
    <div class="abewerkvelden">
      <input type="text" name="atitel" value="${esc(ev.titel || "")}" maxlength="200" ${kan ? "" : "disabled"} aria-label="Titel">
      <div class="rij" style="align-items:end">
        <label class="veld">Datum<input type="date" name="adatum" value="${dagStr(a)}" ${kan ? "" : "disabled"}></label>
        <label class="veld">Van<input type="time" name="avan" value="${fmtTijd(ev.start)}" step="300" ${kan ? "" : "disabled"}></label>
        <label class="veld">Tot<input type="time" name="atot" value="${fmtTijd(ev.eind)}" step="300" ${kan ? "" : "disabled"}></label>
      </div>
      <label class="veld">Locatie<input type="text" name="aplaats" data-adreszoek value="${esc(plaatsVan(ev))}" list="aLocaties" placeholder="adres, of een van je locaties" autocomplete="off"></label>
      <datalist id="aLocaties">${d().locaties.filter(l => l.id !== "thuis").map(l => `<option value="${esc(l.naam)}">`).join("")}</datalist>
      <div class="hint">${eigen ? `Wordt aangepast in ${esc(agendaNaam(ev.bron) || "je agenda")}.` : fam ? "Je andere inlog past hem aan in die agenda zodra Tijdkompas daar open is; de locatie telt hier meteen voor de reistijd."
        : lokaal ? "Staat alleen in Tijdkompas." : "Deze agenda kan Tijdkompas niet aanpassen (alleen lezen): de locatie geldt alleen hier, voor de reistijd."}${ov ? " · locatie is hier aangepast" : ""}</div>
      <div><button type="button" class="knop prim klein" data-abewaar>Opslaan</button></div>
    </div></details>`;
}
async function bewaarAfspraak(ev) {
  const v = (n) => $(`[name=${n}]`, dlg2)?.value ?? "";
  const titel = v("atitel").trim() || ev.titel || "Afspraak", plaatsRuw = v("aplaats").trim();
  const loc = d().locaties.find(l => l.naam.toLowerCase() === plaatsRuw.toLowerCase());
  const plaats = loc ? (loc.adres || loc.naam) : plaatsRuw;
  const s = new Date(v("adatum") + "T" + v("avan")), e = new Date(v("adatum") + "T" + v("atot"));
  if (isNaN(s) || isNaN(e) || e <= s) { toast("De eindtijd moet na de begintijd liggen"); return; }
  const x = { titel, plaats, start: s.toISOString(), eind: e.toISOString() };
  const sl = afspraakSleutel(ev), zetPlaats = (p) => { d().afspraakPlaats = { ...(d().afspraakPlaats || {}), [sl]: p }; };
  try {
    if (kanVerplaatsen(ev)) { await wijzigAgendaAfspraak(ev, x); const p = { ...(d().afspraakPlaats || {}) }; delete p[sl]; d().afspraakPlaats = p; toast(`„${titel}” aangepast in ${agendaNaam(ev.bron) || "je agenda"}`); }
    else if (ev.bron === "tk") { const y = d().bezet.find(z => z.id === ev.id); if (y) Object.assign(y, x); toast(`„${titel}” aangepast`); }
    else if (ev.vanUid && ev.vanUid !== sessie.ik && ev.extId) {
      d().afspraakVerzoeken = [...(d().afspraakVerzoeken || []), { id: "v" + Math.random().toString(36).slice(2, 12), voor: ev.vanUid, soort: "wijzig", k: ev.bron, extId: ev.extId, ...x, gemaakt: new Date().toISOString() }];
      zetPlaats(plaats); toast(`„${titel}” wordt aangepast door je andere inlog; de locatie telt hier al`);
    } else { zetPlaats(plaats); toast("Locatie onthouden voor de reistijd"); }
    bewaar(); dlg2.close(); render();
  } catch (err) { toast("Aanpassen lukte niet: " + err.message); }
}
// ---------- medische afspraak (huisarts, tandarts…): mag onder werktijd ----------
const isMedisch = (ev) => !!d().medisch?.[afspraakSleutel(ev)];
/** Markeren als medisch: geen botsing met je werk (voor elke lijst met vaste tijden). Daarna eventueel ook in je werkagenda. */
function zetMedisch(ev, aan = true) {
  const titel = ev.titel || "Afspraak", sl = afspraakSleutel(ev), m = { ...(d().medisch || {}) };
  if (aan) m[sl] = vandaagStr(); else delete m[sl];
  d().medisch = m;
  for (const o of vasteLijsten()) {
    const g = { ...(o.genegeerd || {}) }, k = `${o.id}|${ev.start}|${vingerafdruk(titel)}`;
    if (aan) g[k] = vandaagStr(); else delete g[k];
    o.genegeerd = g;
  }
  bewaar();
  if (!aan) { toast(`„${titel}” is geen medische afspraak meer`); return; }
  // een agenda bij je werk waar hij nog niet in staat: aanbieden om hem daar als "Privé-afspraak" te zetten
  const werkAg = alleDoelAgendas().find(a => a.k !== ev.bron && (Object.entries(d().agendas || {}).some(([k, x]) => k === a.k && x.lijst && vasteLijsten().some(o => o.id === x.lijst)) || vasteLijsten().some(o => o.doelAgenda === a.k)));
  toast(`🩺 „${titel}” is een medische afspraak: mag onder werktijd, geen botsing met je werk`,
    werkAg ? { label: "Ook in werkagenda", f: () => {
      const x = { titel: "Privé-afspraak", plaats: "", start: ev.start, eind: ev.eind };
      if (werkAg.fam) { const { uid, k } = famDeel(werkAg.k); verzoekMaak(uid, k, { ...x, extra: [] }); bewaar(); toast("Je andere inlog zet hem in de werkagenda zodra Tijdkompas daar open is"); }
      else maakAfspraak({ ...x, doelen: [{ k: werkAg.k, titel: x.titel }] }).then(r => { toast(r.fouten.length ? "⚠️ " + r.fouten[0] : `In ${agendaNaam(werkAg.k) || "je werkagenda"} gezet als „Privé-afspraak”`); render(); });
    } } : undefined);
}
/** Een afspraak naar een andere agenda: nieuw maken in de gekozen agenda, de oude weghalen (zelf, of via je andere inlog) */
async function verplaatsNaarAgenda(ev, naar) {
  const x = { titel: ev.titel || "Afspraak", plaats: ev.plaats || "", start: ev.start, eind: ev.eind };
  let waar;
  if (naar.startsWith("fam|")) { const { uid, k } = famDeel(naar); verzoekMaak(uid, k, { ...x, extra: [] }); waar = "de agenda van je andere inlog (zodra Tijdkompas daar open is)"; }
  else { const r = await maakAfspraak({ ...x, doelen: [{ k: naar, titel: x.titel }] }); if (r.fouten.length) throw new Error(r.fouten[0]); waar = agendaNaam(naar) || "de andere agenda"; }
  let oud = "";
  if (ev.vanUid && ev.vanUid !== sessie.ik) { verzoekWis(ev.vanUid, ev.bron, ev.extId, x.titel); oud = " De oude haalt je andere inlog weg."; }
  else if (kanVerwijderen(ev)) await verwijderAgendaAfspraak(ev);
  else oud = " De oude kon Tijdkompas niet weghalen: doe dat in die agenda zelf.";
  bewaar();
  return `„${x.titel}” staat nu in ${waar}.${oud}`;
}
function afspraakVenster(ev) {
  const a = new Date(ev.start), titel = ev.titel || "Afspraak", r = regelVoor(ev);
  const vast = vasteLijsten();
  const bron = ev.vanFamilie ? `agenda van ${ev.vanFamilie}` : (d().agendas?.[ev.bron] ? agendaNaam(ev.bron) || d().agendas[ev.bron].naam : "agenda");
  const standaardLijst = r?.lijst || d().agendas?.[ev.bron]?.lijst || (vast.find(o => (o.eigenaar || sessie.ik) === (ev.vanUid || sessie.ik)) || vast[0])?.id || "";
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort">📅 Afspraak</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <div class="akop"><h2 style="margin:0">${esc(titel)}</h2><button type="button" class="knop prim" data-awijzig>✏️ Wijzigen</button></div>
      ${(() => { const rd = verborgenReden(ev); if (!rd) return "";
        const regel = r?.soort === "werkdag" && rd.startsWith("alleen");
        return `<div class="paneel averborgen"><b>🙈 Deze afspraak is verborgen</b> <span class="hint">(${esc(rd)}): hij telt niet mee en staat normaal niet in je agenda.</span>
          <div class="rij" style="margin-top:6px;gap:6px"><button type="button" class="knop prim klein" data-akeuze="zichtbaar">↩ Weer zichtbaar maken</button>
          ${regel ? `<button type="button" class="knop klein" data-akeuze="altijd">↩ Alle „${esc(r.titel)}” weer altijd tonen</button>` : ""}</div></div>`; })()}
      <div class="hint">${dagVol(a, true)} · ${fmtTijd(ev.start)}–${fmtTijd(ev.eind)}${plaatsVan(ev) ? " · 📍 " + esc(plaatsVan(ev)) : ""} · ${esc(bron)}</div>
      ${reisUitleg(ev)}
      ${botsingBijAfspraak(ev)}
      ${afspraakBewerk(ev)}
      ${r ? `<div class="planstand">🗓 Alle „${esc(r.titel)}” uit deze agenda tellen alleen op werkdagen van ${esc(overzicht(r.lijst)?.naam || "je werk")}.</div>` : ""}
      <p class="hint" style="margin:0">Tijdkompas plant om je afspraken heen. Is dit een reservering (zoals lunch) die niet op elk moment hoort, kies dan hier:</p>
      <div class="keuzes">
        ${vast.length ? `<button type="button" class="keuzeknop" data-akeuze="werkdag"><b>🗓 Alleen meetellen op werkdagen</b><small>Geldt voor alle „${esc(titel)}” uit deze agenda. Op dagen zonder werk staan ze er niet en zitten ze niet in de weg.</small></button>
        ${vast.length > 1 ? `<label class="veld" style="margin-left:10px">Werkdagen van<select name="alijst">${vast.map(o => `<option value="${o.id}" ${o.id === standaardLijst ? "selected" : ""}>${esc(o.icoon)} ${esc(o.naam)}</option>`).join("")}</select></label>` : ""}` : `<div class="hint">„Alleen op werkdagen” kan zodra je een lijst met vaste tijden hebt (zoals Werk).</div>`}
        ${vast.length ? (() => { const huidig = rolKeuze(ev, standaardLijst), naam = overzicht(standaardLijst)?.naam || "werk";
          return `<div class="rij" style="gap:6px"><button type="button" class="keuzeknop" style="flex:1" data-akeuze="werk" aria-pressed="${huidig === "werk"}"><b>💼 Hoort bij ${esc(naam)}</b><small>Telt als werktijd</small></button>
          <button type="button" class="keuzeknop" style="flex:1" data-akeuze="prive" aria-pressed="${huidig === "prive"}"><b>🏠 Is privé</b><small>Telt als eigen tijd</small></button></div>
`; })() : ""}
        <label class="schakel" style="margin:-2px 0 4px 10px"><input type="checkbox" id="arolAlles"> Werk/privé en herinnering: voor alle „${esc(titel)}” uit deze agenda</label>
        ${isHerinnering(ev) ? `<button type="button" class="keuzeknop" data-akeuze="geenherinnering"><b>↩ Geen herinnering meer</b><small>Telt weer als bezet.</small></button>`
          : `<button type="button" class="keuzeknop" data-akeuze="herinnering"><b>🔔 Is een herinnering</b><small>Blijft als belletje staan, maar telt niet als bezet (er mag doorheen gepland worden).</small></button>`}
        <button type="button" class="keuzeknop" data-akeuze="medisch" aria-pressed="${isMedisch(ev)}"><b>${isMedisch(ev) ? "🩺 Medische afspraak ✓ — klik om terug te zetten" : "🩺 Medische afspraak (huisarts, tandarts…)"}</b><small>Privé, maar mag onder werktijd: geen botsing met je werk en niets in te halen. De reistijd vanaf kantoor (en terug) telt gewoon mee.</small></button>
        <button type="button" class="keuzeknop" data-akeuze="verberg"><b>🙈 Deze keer niet meetellen</b><small>Alleen deze afspraak; hij verdwijnt hier en er mag doorheen gepland worden. Terughalen kan met „🙈 weggedrukt” boven de agenda.</small></button>
        ${(() => { const opties = alleDoelAgendas().filter(a => a.k !== ev.bron && a.k !== `fam|${ev.vanUid}|${ev.bron}`); return opties.length ? `<div class="keuzeknop" style="cursor:default"><b>📅 In een andere agenda zetten</b><small>Verkeerde agenda gekozen? Verplaats hem (titel, tijd en locatie gaan mee; ${ev.vanUid ? "de oude haalt je andere inlog weg" : kanVerwijderen(ev) ? "de oude gaat weg" : "de oude kan Tijdkompas niet weghalen"}).</small>
          <div class="rij" style="margin-top:6px"><select id="anaar" style="flex:1">${opties.map(a => `<option value="${esc(a.k)}">${esc(a.naam)}</option>`).join("")}</select><button type="button" class="knop klein prim" data-akeuze="verplaats">Verplaatsen</button></div></div>` : ""; })()}
        ${kanVerwijderen(ev) || (ev.vanUid && ev.extId && ev.vanUid !== sessie.ik) ? `<button type="button" class="keuzeknop" data-akeuze="wis"><b>🗑 Afspraak verwijderen</b><small>${ev.bron === "tk" ? "Staat alleen in Tijdkompas." : ev.vanUid && ev.vanUid !== sessie.ik ? "Je andere inlog haalt hem uit die agenda zodra Tijdkompas daar open is." : "Ook uit " + esc(agendaNaam(ev.bron) || "je agenda") + "."}</small></button>` : ""}
        ${r ? `<button type="button" class="keuzeknop" data-akeuze="altijd"><b>↩ Weer altijd meetellen</b><small>De regel voor „${esc(r.titel)}” vervalt.</small></button>` : ""}
      </div>
      <p class="hint" style="margin:0">De keuzes hierboven (werkdagen, werk/privé, herinnering, niet meetellen) veranderen niets in je agenda zelf. Weggedrukt? Terughalen met „🙈 weggedrukt” boven de agenda.</p>
    </div></form>`;
  dlg2.onclick = (e) => {
    if (e.target.closest("[data-abewaar]")) { bewaarAfspraak(ev); return; }
    if (e.target.closest("[data-awijzig]")) { const det = $(".abewerk", dlg2); if (det) { det.open = true; det.scrollIntoView({ block: "nearest", behavior: "smooth" }); setTimeout(() => $("[name=atitel]:not([disabled]), [name=aplaats]", dlg2)?.focus(), 50); } return; }
    if (e.target.closest("[data-akeuze]")?.dataset.akeuze === "zichtbaar") {
      const sl = afspraakSleutel(ev), v = { ...(d().verborgen || {}) };
      if (v[sl]) { delete v[sl]; d().verborgen = v; } else d().tochTonen = { ...(d().tochTonen || {}), [sl]: new Date().toISOString() };
      bewaar(); dlg2.close(); render(); toast(`„${titel}” is weer zichtbaar`); return;
    }
    const k = e.target.closest("[data-akeuze]")?.dataset.akeuze; if (!k) return;
    if (k === "medisch") { zetMedisch(ev, !isMedisch(ev)); dlg2.close(); render(); return; }
    if (k === "wis") {
      if (!confirm(`„${titel}” verwijderen${ev.bron === "tk" ? "" : " uit " + (agendaNaam(ev.bron) || "je agenda")}?`)) return;
      dlg2.close();
      if (ev.vanUid && ev.vanUid !== sessie.ik) { verzoekWis(ev.vanUid, ev.bron, ev.extId, titel); bewaar(); toast(`„${titel}” wordt door je andere inlog verwijderd`); return; }
      verwijderAgendaAfspraak(ev).then(() => { toast(`„${titel}” verwijderd`); render(); }).catch(err => toast("Verwijderen lukte niet: " + err.message));
      return;
    }
    if (k === "verplaats") {
      const naar = $("#anaar", dlg2)?.value; if (!naar) return;
      dlg2.close();
      verplaatsNaarAgenda(ev, naar).then(m => { toast(m); render(); }).catch(err => toast("Verplaatsen lukte niet: " + err.message));
      return;
    }
    if (k === "verberg") {
      const sl = afspraakSleutel(ev); afspraakRegel(ev, k); bewaar(); dlg2.close();
      toast(`„${titel}” telt niet meer mee`, { label: "Ongedaan maken", f: () => { const v = { ...(d().verborgen || {}) }; delete v[sl]; d().verborgen = v; bewaar(); } });
      return;
    }
    if (k === "altijd" && r && !(d().afspraakRegels || []).some(x => x.bron === r.bron && x.titel === r.titel)) { toast("Deze regel is gezet in je andere inlog; haal hem daar weg"); return; }
    const lijst = $("[name=alijst]", dlg2)?.value || standaardLijst;
    afspraakRegel(ev, k, lijst, !!$("#arolAlles", dlg2)?.checked); bewaar(); dlg2.close();
    toast(k === "herinnering" ? `„${titel}” is ${$("#arolAlles", dlg2)?.checked ? "voortaan " : ""}een herinnering` : k === "geenherinnering" ? `„${titel}” telt weer als bezet` : k === "werk" || k === "prive" ? `„${titel}” telt als ${k === "werk" ? "werk" : "privé"}` : k === "werkdag" ? `„${titel}” telt voortaan alleen op werkdagen` : k === "verberg" ? "Deze afspraak telt niet meer mee" : `„${titel}” telt weer altijd`);
  };
  dlg2.onchange = null; dlg2.onclose = () => { dlg2.onclick = null; dlg2.onclose = null; };
  if (!dlg2.open) dlg2.showModal();
}
function regelsBlok() {
  const regels = d().afspraakRegels || [], n = Object.keys(d().verborgen || {}).length + Object.keys(d().rolKeuzes || {}).length + Object.keys(d().herinneringen || {}).length;
  if (!regels.length && !n) return "";
  return `<h3>Afspraken die niet altijd meetellen</h3>
  <div class="lijst">${regels.map(r => `<div class="linkrij"><span>${r.soort === "rolwerk" ? "💼" : r.soort === "rolprive" ? "🏠" : r.soort === "herinnering" ? "🔔" : "🗓"}</span><span>„${esc(r.titel)}” <span class="hint">· ${esc(d().agendas?.[r.bron]?.naam || "agenda van je andere inlog")} · ${r.soort === "herinnering" ? "herinnering (telt niet als bezet)" : r.soort === "rolwerk" ? "telt als " + esc(overzicht(r.lijst)?.naam || "werk") : r.soort === "rolprive" ? "telt als privé (niet " + esc(overzicht(r.lijst)?.naam || "werk") + ")" : "alleen op werkdagen van " + esc(overzicht(r.lijst)?.naam || "?")}</span></span>
    <button type="button" class="x" data-regelweg="${esc(r.id)}" title="Weer altijd meetellen">✕</button></div>`).join("")}
  ${n ? `<div class="linkrij"><span>🙈</span><span>${n} losse ${n === 1 ? "afspraak" : "afspraken"} niet meegeteld of zelf als werk/privé aangeduid</span><button type="button" class="knop klein" data-actie="verborgenWeg">Weer meetellen</button></div>` : ""}</div>`;
}

// ---------- buiten je beschikbaarheid: verplaatsen, herinnering, of klopt zo ----------
let laatsteBuiten = [];
function buitenBlok() {
  const bots = new Set(laatsteBotsingen.map(c => c.ev.start + "|" + c.ev.titel));   // al gemeld als botsing werk/privé
  laatsteBuiten = buitenBeschikbaarheid().filter(c => c.soort === "blok" || !bots.has(c.ev.start + "|" + c.ev.titel));
  if (!laatsteBuiten.length) return "";
  const regel = (c, i) => { const x = c.ev || c.blok, a = new Date(x.start);
    return `<div class="linkrij"><span>${c.soort === "blok" ? "📅" : "📌"}</span>
      <span><b>${dagKort(a)} ${fmtTijd(x.start)}–${fmtTijd(x.eind)}</b> ${esc(x.titel || "Afspraak")}<br><small class="hint">${c.weg ? "op een dag dat je weg bent" : `${fmtDuur(c.min)} buiten je ${c.soort === "blok" && effLijst(overzicht(c.blok.overzicht))?.modus === "vast" ? "werktijden" : "beschikbaarheid"}`}${c.soort === "blok" ? " · ingepland blok" : ""}</small></span>
      <button type="button" class="knop klein" data-actie="buiten" data-w="${i}">Kiezen…</button></div>`; };
  return `<div class="paneel botsingen buiten"><b>🌙 Buiten je beschikbaarheid (${laatsteBuiten.length})</b>
    <p class="hint" style="margin:4px 0 8px">Verplaats het, geef aan dat het een herinnering is (telt dan niet als bezet), of laat het zo.</p>
    <div class="lijst">${laatsteBuiten.slice(0, 6).map(regel).join("")}${laatsteBuiten.length > 6 ? `<div class="hint">+ ${laatsteBuiten.length - 6} meer</div>` : ""}</div></div>`;
}
function buitenVenster(c) {
  const x = c.ev || c.blok, a = new Date(x.start), b = new Date(x.eind), titel = x.titel || "Afspraak", duur = Math.round((b - a) / 60000);
  const it = c.blok ? (taak(c.blok.item) || project(c.blok.item)) : null, kan = c.ev ? kanVerplaatsen(c.ev) : false;
  // voorstel: hetzelfde tijdstip binnen je beschikbaarheid van die dag (begin of eind ervan)
  const besch = dagIndeling(new Date(a.getFullYear(), a.getMonth(), a.getDate())).beschikbaar;
  const eerste = besch[0], laatste = besch.at(-1);
  const voor = !eerste ? a : a < eerste[0] ? eerste[0] : laatste && b > laatste[1] ? new Date(laatste[1].getTime() - duur * 60000) : a;
  const bkijk = { dag: dagStr(voor), van: fmtTijd(voor.toISOString()), tot: fmtTijd(new Date(voor.getTime() + duur * 60000).toISOString()) };
  const bBij = () => { const el = $("#bdagbeeld", dlg2); if (el && c.ev) el.innerHTML = dagBeeld(bkijk, { id: "__afspraak", titel }, false, { zonderEv: c.ev.id, label: "📅 " + titel }); };
  const bLees = () => { const v = (n) => $(`[name=${n}]`, dlg2)?.value || ""; bkijk.dag = v("vdag") || bkijk.dag; bkijk.van = v("vvan") || bkijk.van; bkijk.tot = v("vtot") || bkijk.tot; bBij(); };
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort">🌙 Buiten je beschikbaarheid</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <h2 style="margin:0">${esc(titel)}</h2>
      <div class="planstand">${dagVol(a, true)} · ${fmtTijd(x.start)}–${fmtTijd(x.eind)} · ${c.weg ? "je bent die dag weg" : fmtDuur(c.min) + " buiten je " + (c.blok ? "tijden voor deze lijst" : "beschikbare uren")}</div>
      <div class="keuzes">
        ${c.blok ? `<button type="button" class="keuzeknop" data-bkeuze="blokverplaats"><b>🕘 Verplaatsen</b><small>Kies een ander moment binnen je beschikbaarheid.</small></button>`
        : `<button type="button" class="keuzeknop" data-bkeuze="herinnering"><b>🔔 Het is een herinnering</b><small>Blijft als belletje in je agenda, maar telt niet als bezet en wordt hier niet meer gemeld.</small></button>
        <label class="schakel" style="margin:-2px 0 4px 10px"><input type="checkbox" id="bAlles"> Voor alle „${esc(titel)}” uit deze agenda</label>
        ${kan ? `<div class="paneel"><b>🕘 Verplaatsen</b> <small class="hint">— in je ${esc(d().agendas?.[c.ev.bron]?.accountSoort === "ms" ? "Outlook" : "Google")}-agenda zelf</small>
          <div class="rij" style="align-items:end;margin-top:6px"><label class="veld">Dag<input type="date" name="vdag" value="${dagStr(voor)}"></label>
          <label class="veld">Van<input type="time" name="vvan" value="${fmtTijd(voor.toISOString())}" step="300"></label>
          <label class="veld">Tot<input type="time" name="vtot" value="${fmtTijd(new Date(voor.getTime() + duur * 60000).toISOString())}" step="300"></label>
          <button type="button" class="knop" data-bkeuze="verplaats">Verplaatsen</button></div>
          ${c.ev.herhalend ? `<div class="hint">Dit is één keer uit een herhalende reeks: alleen deze keer wordt verplaatst.</div>` : ""}
          <div id="bdagbeeld">${dagBeeld(bkijk, { id: "__afspraak", titel }, false, { zonderEv: c.ev.id, label: "📅 " + titel })}</div></div>`
        : `<div class="hint">🕘 Verplaatsen kan Tijdkompas hier niet: ${c.ev.extId ? "deze agenda is alleen-lezen of niet op dit apparaat gekoppeld" : "deze afspraak komt via een link (alleen lezen)"}. Verplaats hem in je agenda zelf.</div>`}`}
        <button type="button" class="keuzeknop" data-bkeuze="klopt"><b>✓ Klopt zo</b><small>Niet meer melden.</small></button>
      </div>
    </div></form>`;
  dlg2.dagTik = (min) => { if (!$("#bdagbeeld", dlg2)) return; dagTikInvullen(min, "vvan", "vtot", bkijk); bBij(); };
  dlg2.oninput = (e) => { if (["vdag", "vvan", "vtot"].includes(e.target.name)) bLees(); };
  dlg2.onclick = async (e) => {
    const k = e.target.closest("[data-bkeuze]")?.dataset.bkeuze; if (!k) return;
    if (k === "klopt") { d().buitenOk = { ...(d().buitenOk || {}), [c.sleutel]: new Date().toISOString() }; bewaar(); dlg2.close(); toast("Wordt niet meer gemeld"); return; }
    if (k === "herinnering") { const alles = !!$("#bAlles", dlg2)?.checked; afspraakRegel(c.ev, "herinnering", "", alles); bewaar(); dlg2.close(); toast(`„${titel}” is ${alles ? "voortaan " : ""}een herinnering`); return; }
    if (k === "blokverplaats") { const bl = d().planning.find(y => y.id === c.blok.id); if (bl) haalBlokWeg(bl); bewaar(); if (it) naSluiten(dlg2, () => planTaak(it)); else dlg2.close(); return; }
    if (k === "verplaats") {
      const v = (n) => $(`[name=${n}]`, dlg2)?.value || "";
      const dag = v("vdag"), van = v("vvan"), tot = v("vtot");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dag) || !/^\d{2}:\d{2}$/.test(van) || !/^\d{2}:\d{2}$/.test(tot) || tot <= van) { toast("Kies een dag en van–tot"); return; }
      const knop = e.target.closest("button"); knop.disabled = true;
      try { await verplaatsAgendaAfspraak(c.ev, new Date(dag + "T" + van).toISOString(), new Date(dag + "T" + tot).toISOString()); dlg2.close(); toast(`„${titel}” verplaatst naar ${fmtDatum(dag)} ${van}`); }
      catch (err) { knop.disabled = false; toast("Verplaatsen lukte niet: " + (err?.message || err)); }
    }
  };
  dlg2.onchange = (e) => { if (["vdag", "vvan", "vtot"].includes(e.target.name)) bLees(); };
  dlg2.onclose = () => { dlg2.onclick = null; dlg2.oninput = null; dlg2.onchange = null; dlg2.dagTik = null; dlg2.onclose = null; };
  if (!dlg2.open) dlg2.showModal();
}

// ---------- werk en privé door elkaar: melden en zelf kiezen ----------
let laatsteBotsingen = [];
function botsingBlok() {
  laatsteBotsingen = rolBotsingen();
  if (!laatsteBotsingen.length) return "";
  const regel = (c, i) => { const o = overzicht(c.lijst), a = new Date(c.ev.start), b = new Date(c.ev.eind);
    return `<div class="linkrij"><span>${c.soort === "prive" ? "🏠" : "💼"}</span>
      <span><b>${dagKort(a)} ${fmtTijd(c.ev.start)}–${fmtTijd(c.ev.eind)}</b> ${esc(c.ev.titel || "Afspraak")}<br><small class="hint">${c.soort === "prive"
        ? `valt ${fmtDuur(c.min)} in je vaste tijden van ${esc(o?.icoon || "")} ${esc(o?.naam || "")}` : `${esc(o?.naam || "")}-afspraak, ${fmtDuur(c.min)} buiten je vaste tijden`}</small></span>
      <button type="button" class="knop klein" data-actie="botsing" data-w="${i}">Kiezen…</button></div>`; };
  return `<div class="paneel botsingen"><b>⚖️ Werk en privé lopen door elkaar (${laatsteBotsingen.length})</b>
    <p class="hint" style="margin:4px 0 8px">Tijd is tijd: kies per afspraak of je extra vrij neemt, het inhaalt, een dag ruilt, of het zo laat. Het geldt voor al je inlogs.</p>
    <div class="lijst">${laatsteBotsingen.slice(0, 6).map(regel).join("")}${laatsteBotsingen.length > 6 ? `<div class="hint">+ ${laatsteBotsingen.length - 6} meer</div>` : ""}</div></div>`;
}
// Eerstvolgende dag (na `vanaf`) met (of juist zonder) vaste tijden voor deze lijst
function volgendeDag(o, vanaf, metTijden) {
  for (let i = 1; i <= 28; i++) {
    const x = new Date(vanaf.getFullYear(), vanaf.getMonth(), vanaf.getDate() + i), ds = dagStr(x), wd = x.getDay();
    if (ds < vandaagStr()) continue;
    const t = dagTijden(o, ds);
    if (metTijden ? t.length : !t.length && wd >= 1 && wd <= 5) return ds;
  }
  return dagStr(new Date(vanaf.getTime() + 864e5));
}
function botsingVenster(c) {
  const o = overzicht(c.lijst); if (!o) return;
  const a = new Date(c.ev.start), b = new Date(c.ev.eind), ea = fmtTijd(c.ev.start), eb = fmtTijd(c.ev.eind);
  const titel = c.ev.titel || "Afspraak", r = raster();
  const opRaster = (m) => Math.ceil(m / r) * r;
  // voorstel voor het "andere moment"
  const dagW = volgendeDag(o, a, true), dagVrij = volgendeDag(o, a, false);
  const eindVan = (ds) => { const t = dagTijden(o, ds); return t.length ? t.at(-1).tot : "17:00"; };
  const duur = opRaster(c.min);
  const inhaalVan = eindVan(dagW), inhaalTot = hhmm(Math.min(minVan(inhaalVan) + duur, 23 * 60 + 45));
  const minderTot = eindVan(dagW), minderVan = hhmm(Math.max(0, minVan(minderTot) - duur));
  const prive = c.soort === "prive";
  const okijk = { dag: dagW, van: prive ? inhaalVan : minderVan, tot: prive ? inhaalTot : minderTot };
  const oBij = () => { const el = $("#bodagbeeld", dlg2); if (el) el.innerHTML = dagBeeld(okijk, { id: "__werk", titel: "" }, false, { label: prive ? "＋ inhalen" : "− minder werken" }); };
  const oLees = () => { const v = (n) => $(`[name=${n}]`, dlg2)?.value || ""; okijk.dag = v("bdag") || okijk.dag; okijk.van = v("bvan") || okijk.van; okijk.tot = v("btot") || okijk.tot; oBij(); };
  dlg2.dagTik = (min) => { if (!$("#bodagbeeld", dlg2)) return; dagTikInvullen(min, "bvan", "btot", okijk); oBij(); };
  dlg2.oninput = (e) => { if (["bdag", "bvan", "btot"].includes(e.target.name)) oLees(); };
  dlg2.onchange = (e) => { if (["bdag", "bvan", "btot"].includes(e.target.name)) oLees(); };
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort">⚖️ ${prive ? "Privé in je werktijd" : "Werk in je eigen tijd"}</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <h2 style="margin:0">${esc(titel)}</h2>
      <div class="planstand">${dagVol(a, true)} · ${ea}–${eb} · ${prive ? `${fmtDuur(c.min)} binnen je vaste tijden van ${esc(o.icoon)} ${esc(o.naam)} (${esc(tijdenTekst(dagTijden(o, c.ds), null) || "—")})` : `${fmtDuur(c.min)} buiten je vaste tijden van ${esc(o.icoon)} ${esc(o.naam)}`}</div>
      <div class="keuzes">
        ${prive ? `<button type="button" class="keuzeknop" data-keuze="medisch"><b>🩺 Medische afspraak (huisarts, tandarts…) — mag onder werktijd</b><small>Niets in te halen of in te korten; de reistijd vanaf kantoor en terug telt gewoon mee.</small></button>
        <button type="button" class="keuzeknop" data-keuze="inkorten"><b>⏱ Werktijd die dag inkorten</b><small>Je neemt die ${fmtDuur(c.min)} extra vrij.</small></button>
        <button type="button" class="keuzeknop" data-keuze="inhalen"><b>🔁 Inkorten en inhalen op een ander moment</b><small>Kies hieronder wanneer je de ${fmtDuur(c.min)} inhaalt.</small></button>
        <button type="button" class="keuzeknop" data-keuze="ruilen"><b>🔀 De hele dag ruilen</b><small>Die dag vrij, en op een andere dag (hieronder) de werktijden van die dag.</small></button>`
        : `<button type="button" class="keuzeknop" data-keuze="compenseren"><b>⏱ Elders minder werken</b><small>De ${fmtDuur(c.min)} gaan op een ander moment (hieronder) van je werktijd af.</small></button>
        <button type="button" class="keuzeknop" data-keuze="dagvrij"><b>🔀 Een hele werkdag vrij in ruil</b><small>Kies hieronder welke dag.</small></button>`}
        <button type="button" class="keuzeknop" data-keuze="${prive ? "rolwerk" : "rolprive"}"><b>${prive ? "💼 Dit is eigenlijk een werkafspraak" : "🏠 Dit is eigenlijk een privé-afspraak"}</b><small>${prive ? "Staat in je privé-agenda, maar hoort bij werk: dan valt hij gewoon in je werktijd." : `Staat in je ${esc(o.naam.toLowerCase())}-agenda, maar is privé: dan telt hij als privé-tijd.`}</small></button>
        <label class="schakel" style="margin:-2px 0 4px 10px"><input type="checkbox" id="rolAlles"> Voor alle „${esc(titel)}” uit deze agenda (werk/privé en herinnering)</label>
        <button type="button" class="keuzeknop" data-keuze="laten"><b>✓ Zo laten — de werktijd van die dag eromheen leggen</b><small>${prive ? "Je werktijd die dag wordt zonder deze afspraak" : "Je werktijd die dag rekt op tot alle werkafspraken erin vallen"}, zonder iets elders te compenseren. Alle botsingen van die dag gaan zo mee, zodat duidelijk is wat werk en wat privé is.</small></button>
        ${prive ? "" : `<button type="button" class="keuzeknop" data-keuze="werkdag"><b>🗓 „${esc(titel)}” telt alleen op werkdagen</b><small>Bijv. een lunch-reservering: op dagen zonder werk staat hij er niet en zit hij niet in de weg (alle „${esc(titel)}” uit deze agenda).</small></button>`}
        <button type="button" class="keuzeknop" data-keuze="herinnering"><b>🔔 Het is een herinnering</b><small>Blijft gewoon staan (als belletje), maar telt niet als bezet en geeft geen botsing. Met het vinkje hierboven: voor alle „${esc(titel)}” uit deze agenda.</small></button>
        <button type="button" class="keuzeknop" data-keuze="verberg"><b>🙈 Deze afspraak niet meetellen</b><small>Alleen deze keer; hij staat er dan niet meer en er wordt doorheen gepland.</small></button>
      </div>
      <div class="paneel"><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Ander moment</div>
        <div class="rij" style="align-items:end">
          <label class="veld">Dag<input type="date" name="bdag" value="${prive ? dagW : dagW}"></label>
          <label class="veld">Van<input type="time" name="bvan" value="${prive ? inhaalVan : minderVan}" step="300"></label>
          <label class="veld">Tot<input type="time" name="btot" value="${prive ? inhaalTot : minderTot}" step="300"></label>
        </div>
        <div class="hint">Bij een hele dag ruilen telt alleen de dag${prive ? ` (voorstel: ${fmtDatum(dagVrij)}, een werkdag zonder vaste tijden)` : ""}.</div>
        <div id="bodagbeeld">${dagBeeld(okijk, { id: "__werk", titel: "" }, false, { label: prive ? "＋ inhalen" : "− minder werken" })}</div>
        ${prive ? `<button type="button" class="knop klein" data-actie="bdagvrij" style="margin-top:6px">Dag zonder werk voorstellen: ${fmtDatum(dagVrij)}</button>` : ""}</div>
    </div></form>`;
  dlg2.onclick = (e) => {
    const k = e.target.closest("button"); if (!k) return;
    if (k.dataset.actie === "bdagvrij") { const i = $("[name=bdag]", dlg2); i.value = dagVrij; i.setAttribute("value", dagVrij); oLees(); return; }
    const keuze = k.dataset.keuze; if (!keuze) return;
    if (keuze === "medisch") { dlg2.close(); zetMedisch(c.ev, true); render(); return; }
    const v = (n) => $(`[name=${n}]`, dlg2)?.value || "";
    const dag2 = v("bdag"), van2 = v("bvan"), tot2 = v("btot");
    const nodigAnder = ["inhalen", "ruilen", "compenseren", "dagvrij"].includes(keuze);
    if (nodigAnder && (!/^\d{4}-\d{2}-\d{2}$/.test(dag2) || (["inhalen", "compenseren"].includes(keuze) && (!/^\d{2}:\d{2}$/.test(van2) || !/^\d{2}:\d{2}$/.test(tot2) || tot2 <= van2)))) { toast("Kies een dag (en van–tot)"); return; }
    if (nodigAnder && dag2 === c.ds) { toast("Kies een andere dag dan die van de afspraak"); return; }
    const bij = [c.sleutel], kort = `${titel} (${fmtDatum(c.ds)})`;
    const zet = (ds, tijden, reden) => zetAfwijking(o, ds, tijden.length ? { soort: "anders", tijden, reden, bij } : { soort: "vrij", tijden: [], reden, bij });
    if (keuze === "rolwerk" || keuze === "rolprive") {
      const alles = !!$("#rolAlles", dlg2)?.checked;
      afspraakRegel(c.ev, keuze === "rolwerk" ? "werk" : "prive", o.id, alles); bewaar(); dlg2.close();
      const nog = rolBotsingen().find(x => x.ev.start === c.ev.start && x.ev.titel === c.ev.titel && x.lijst === c.lijst);
      toast(`„${titel}” telt${alles ? " voortaan" : ""} als ${keuze === "rolwerk" ? "werk" : "privé"}${nog ? ` — en valt nu ${nog.soort === "prive" ? "in je werktijd" : "buiten je werktijd"}: kies hoe` : ""}`,
        nog ? { label: "Kiezen…", f: () => botsingVenster(nog) } : undefined);
      return;
    }
    if (keuze === "herinnering") {
      const alles = !!$("#rolAlles", dlg2)?.checked;
      afspraakRegel(c.ev, "herinnering", "", alles); bewaar(); dlg2.close(); toast(`„${titel}” is ${alles ? "voortaan " : ""}een herinnering — blijft staan, telt niet`); return;
    }
    if (keuze === "werkdag" || keuze === "verberg") { afspraakRegel(c.ev, keuze, o.id); bewaar(); dlg2.close(); toast(keuze === "werkdag" ? `„${titel}” telt voortaan alleen op werkdagen` : "Deze afspraak telt niet meer mee"); return; }
    if (keuze === "laten") {
      // de grens tussen werk en privé die dag precies leggen: werkafspraken erbinnen, privé-afspraken erbuiten
      const dezeDag = rolBotsingen().filter(x => x.lijst === c.lijst && x.ds === c.ds);
      if (!dezeDag.some(x => x.sleutel === c.sleutel)) dezeDag.push(c);
      const tijdVan = (x) => fmtTijd(x.ev.start), tijdTot = (x) => dagStr(new Date(x.ev.eind)) === x.ds ? fmtTijd(x.ev.eind) : "23:59";
      let t = dagTijden(o, c.ds);
      for (const x of dezeDag.filter(x => x.soort === "werk")) t = tijdenMet(t, { van: tijdVan(x), tot: tijdTot(x), locatie: "" });
      for (const x of dezeDag.filter(x => x.soort === "prive")) t = tijdenZonder(t, tijdVan(x), tijdTot(x));
      zetAfwijking(o, c.ds, t.length ? { soort: "anders", tijden: t, reden: "Werk en privé zo gelaten", bij: dezeDag.map(x => x.sleutel) }
                                      : { soort: "vrij", tijden: [], reden: "Werk en privé zo gelaten", bij: dezeDag.map(x => x.sleutel) });
    }
    else if (keuze === "inkorten" || keuze === "inhalen") {
      zet(c.ds, tijdenZonder(dagTijden(o, c.ds), ea, eb), `Vrij voor ${titel}`);
      if (keuze === "inhalen") zet(dag2, tijdenMet(dagTijden(o, dag2), { van: van2, tot: tot2, locatie: effLijst(o).locatie || "" }), `Inhalen voor ${kort}`);
    } else if (keuze === "ruilen") {
      const oud = dagTijden(o, c.ds);
      zet(c.ds, [], `Geruild met ${fmtDatum(dag2)} (${titel})`);
      zet(dag2, oud.length ? oud : [{ van: "09:00", tot: "17:00", locatie: effLijst(o).locatie || "" }], `Geruild met ${fmtDatum(c.ds)}`);
    } else if (keuze === "compenseren" || keuze === "dagvrij") {
      // de werkafspraak zelf telt als werktijd die dag
      zet(c.ds, tijdenMet(dagTijden(o, c.ds), { van: ea, tot: eb, locatie: "" }), `Werkafspraak: ${titel}`);
      if (keuze === "compenseren") zet(dag2, tijdenZonder(dagTijden(o, dag2), van2, tot2), `Minder werken voor ${kort}`);
      else zet(dag2, [], `Vrij in ruil voor ${kort}`);
    }
    bewaar(); dlg2.close();
    toast(keuze === "laten" ? `Werktijd ${fmtDatum(c.ds)}: ${tijdenTekst(dagTijden(o, c.ds), null) || "vrij"}` : "Aangepast — geldt voor al je inlogs. Laat ⚡ Inplannen de planning erop aanpassen.",
      { label: "⚡ Inplannen", f: () => { const r2 = planAutomatisch(actieveOverzichten()); laatsteWaarschuwingen = r2.waarschuwingen; bewaar(); toast(`${r2.blokken} blokken ingepland`); } });
  };
  dlg2.onclose = () => { dlg2.onclick = null; dlg2.oninput = null; dlg2.onchange = null; dlg2.dagTik = null; dlg2.onclose = null; };
  if (!dlg2.open) dlg2.showModal();
}

// ---------- dagbeeld: zo ziet die dag eruit, met het nieuwe blok erin ----------
// Tik in een dagbeeld: het venster dat het dagbeeld toont zet dlg2.dagTik(minuten) om de begintijd te kiezen
dlg2.addEventListener("click", (e) => {
  const db = e.target.closest?.(".dagbeeld"); if (!db || !dlg2.dagTik || e.target.closest(".dbblok")) return;
  const r = db.getBoundingClientRect?.(); if (!r || !r.height) return;
  const vanU = +db.dataset.van, totU = +db.dataset.tot;
  dlg2.dagTik(vanU * 60 + (e.clientY - r.top) / r.height * (totU - vanU) * 60);
});
// Een tijd uit een dagbeeld in de van/tot-velden zetten (duur blijft gelijk, begin op het raster)
function dagTikInvullen(min, vanNaam, totNaam, kijkObj) {
  const R = raster(), duur = Math.max(R, minVan(kijkObj.tot) - minVan(kijkObj.van)), begin = Math.max(0, Math.min(Math.round(min / R) * R, 24 * 60 - duur));
  kijkObj.van = hhmm(begin); kijkObj.tot = hhmm(begin + duur);
  for (const [n, w] of [[vanNaam, kijkObj.van], [totNaam, kijkObj.tot]]) { const i = $(`[name=${n}]`, dlg2); if (i) { i.value = w; i.setAttribute("value", w); } }
}
/** Uitleg bij een reisband: van waar naar waar, hoe lang, marge, en of het past */
function reisTitel(r) {
  const naar = r.naar || locatie(r.locatie)?.naam || "", van = r.van || "";
  let t = `${VERVOER[vervoer()].icoon} ${r.richting === "terug" ? "Terug" : "Reis"}${van ? " van " + van : ""}${naar ? " naar " + naar : ""}${r.afspraak && r.richting !== "terug" ? " (" + r.afspraak + ")" : ""}: ${Math.round(r.min || minutenTussen({ start: r.a, eind: r.b }))} min`;
  if (r.km) t += ` · ${String(r.km).replace(".", ",")} km`;
  if (r.marge) t += ` + ${r.marge} min marge`;
  t += r.route ? " (berekend)" : " (vaste reistijd van de locatie)";
  if (r.status === "rood") t += ` — ⛔ PAST NIET: maar ${Math.max(0, Math.round(r.beschikbaar))} min tussen de twee afspraken`;
  else if (r.status === "geel") t += ` — ⚠️ krap: ${Math.round(r.beschikbaar)} min ertussen, past alleen zonder marge — opschieten`;
  else if (r.flex) t += " — eerder weg / later terug op je werk";
  return t;
}
function dagBeeld(kijk, it, schuifMee, { zonderEv = null, label = null, wijkt: wijktFn = null } = {}) {
  if (!kijk?.dag || !/^\d{4}-\d{2}-\d{2}$/.test(kijk.dag)) return "";
  const dag = new Date(kijk.dag + "T00:00"), eindDag = new Date(dag.getTime() + 864e5), I = dagIndeling(dag), nu = new Date();
  const inDag = (x) => new Date(x.start) < eindDag && new Date(x.eind) > dag;
  const kA = /^\d{2}:\d{2}$/.test(kijk.van) ? new Date(kijk.dag + "T" + kijk.van) : null, kB = /^\d{2}:\d{2}$/.test(kijk.tot) ? new Date(kijk.dag + "T" + kijk.tot) : null;
  const eigen = d().planning.filter(b => inDag(b) && b.soort !== "reis");
  const afspr = d().bezet.filter(ev => ev.id !== zonderEv && inDag(ev) && !ev.eigen && afspraakZichtbaar(ev) && (eventSoort(ev) === "bezet" || isHerinnering(ev)));
  const fam = famAgenda(), famB = [...fam.planning.filter(b => b.soort !== "reis" && inDag(b)), ...fam.bezet.filter(ev => ev.soortF === "bezet" && !ev.eigen && inDag(ev))];
  // bereik: van de vroegste tot de laatste activiteit, minstens 7–22
  const uren = [...I.beschikbaar.flat(), ...I.vast.flatMap(v => [v.a, v.b]), ...eigen.flatMap(b => [new Date(b.start), new Date(b.eind)]), ...afspr.flatMap(e => [new Date(e.start), new Date(e.eind)]), ...(kA && kB ? [kA, kB] : [])]
    .map(t => (t - dag) / 36e5).filter(h => h >= 0 && h <= 24);
  const van = Math.max(0, Math.min(7, Math.floor(Math.min(...uren, 7)))), tot = Math.min(24, Math.max(22, Math.ceil(Math.max(...uren, 22))));
  const H = 26, hoogte = (tot - van) * H, y = (t) => ((new Date(t) - dag) / 36e5 - van) * H;
  const band = (a, b, cls, inh = "", titel = "", extra = "") => { const t = Math.max(0, y(a)), h = Math.min(hoogte, y(b)) - t; return h > 0 ? `<div class="${cls}" style="top:${t}px;height:${Math.max(h, 3)}px" title="${esc(titel)}" ${extra}>${inh}</div>` : ""; };
  const wijkt = (b) => schuifMee && kA && kB && b.item && b.item !== it.id && new Date(b.start) < kB && new Date(b.eind) > kA && (!wijktFn || wijktFn(b));
  const kort = (s) => esc(String(s || "").slice(0, 40));
  return `<div class="dbkop"><b>${dagVol(dag, true)}</b>${I.weg ? " · ✈️ weg" : ""}<span class="hint"> · zo ziet die dag eruit${kA && kB ? " met het nieuwe blok" : ""}</span></div>
  <div class="dagbeeld" data-van="${van}" data-tot="${tot}" style="height:${hoogte}px">
    ${Array.from({ length: tot - van + 1 }, (_, i) => `<div class="dbuur" style="top:${i * H}px">${String(van + i).padStart(2, "0")}:00</div>`).join("")}
    ${I.beschikbaar.map(([a, b]) => band(a, b, "dbbeschikb", "", "Beschikbaar")).join("")}
    ${I.vast.map(v => band(v.a, v.b, "dbvenster", `<span>${esc(overzicht(v.lijst)?.icoon || "")}</span>`, `${overzicht(v.lijst)?.naam || ""} (vaste tijden)`)).join("")}
    ${I.reis.map(r => band(r.a, r.b, `dbreis${r.status && r.status !== "ok" ? " " + r.status : ""}`, r.status === "rood" ? "⛔" : r.status === "geel" ? "⚠️" : VERVOER[vervoer()].icoon, reisTitel(r))).join("")}
    ${famB.map(b => band(b.start, b.eind, "dbblok dbfam", kort(b.titel), `${b.titel} · ${b.vanFamilie || "andere inlog"}`)).join("")}
    ${afspr.map(ev => isHerinnering(ev) ? band(ev.start, new Date(new Date(ev.start).getTime() + 15 * 60000), "dbblok dbherinn", "🔔 " + kort(ev.titel), ev.titel + " (herinnering)")
      : band(ev.start, ev.eind, "dbblok dbafspraak", "📅 " + kort(ev.titel), `${ev.titel} ${fmtTijd(ev.start)}–${fmtTijd(ev.eind)}`)).join("")}
    ${eigen.map(b => band(b.start, b.eind, `dbblok dbeigen${b.item === it.id ? " dbzelf" : ""}${wijkt(b) ? " dbwijkt" : ""}`, (wijkt(b) ? "⏩ " : "") + kort(b.titel), `${b.titel} ${fmtTijd(b.start)}–${fmtTijd(b.eind)}${wijkt(b) ? " — schuift door naar het volgende lege moment" : ""}`, `style="--ok:${ovKleur(b.overzicht)}"`).replace('style="top', `style="--ok:${ovKleur(b.overzicht)};top`).replace(` style="--ok:${ovKleur(b.overzicht)}"`, "")).join("")}
    ${kA && kB && kB > kA ? band(kA, kB, "dbblok dbnieuw", (label ? "" : "＋ ") + kort(label || it.titel), `Nieuw: ${kijk.van}–${kijk.tot}`) : ""}
    ${dagStr(nu) === kijk.dag ? `<div class="dbnu" style="top:${y(nu)}px"></div>` : ""}
  </div>
  ${eigen.some(wijkt) ? `<div class="hint">⏩ ${eigen.filter(wijkt).map(b => "„" + esc(b.titel) + "”").join(", ")} ${eigen.filter(wijkt).length === 1 ? "schuift" : "schuiven"} door naar het volgende lege moment.</div>` : ""}`;
}

// ---------- weekrooster: per dag hoe lang en waar ----------
const minVan = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const hhmm = (min) => String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
const duurVak = (t) => Math.max(0, minVan(t.tot) - minVan(t.van));
function roosterLijst(sleutel) {
  if (sleutel === "besch") return d().beschikbaar;
  const o = overzicht(sleutel.slice(3)); if (!o) return null;
  o.tijden ||= []; return o.tijden;
}
// Een tijdvak dat voor meerdere dagen geldt, splitsen zodat je één dag apart kunt aanpassen
function losMaken(lijst, i, dg) {
  const t = lijst[i]; if (!t) return null;
  if ((t.dagen || []).length <= 1) return t;
  t.dagen = t.dagen.filter(x => x !== dg);
  const n = { ...structuredClone(t), dagen: [dg] }; lijst.push(n); return n;
}
function weekRooster(lijst, sleutel, { metLocatie = false, leeg = "vrij" } = {}) {
  let week = 0;
  const rijen = DAGVOLGORDE.map(dg => {
    const slots = lijst.map((t, i) => ({ t, i })).filter(({ t }) => (t.dagen || []).includes(dg)).sort((a, b) => a.t.van.localeCompare(b.t.van));
    const totaal = slots.reduce((s, { t }) => s + duurVak(t), 0); week += totaal;
    return `<div class="rdag${slots.length ? "" : " leeg"}"><b class="rdnaam" title="${DAGLANG[dg]}">${DAG[dg]}</b>
      <div class="rdslots">${slots.map(({ t, i }) => `<div class="rslot" data-ri="${i}" data-dg="${dg}">
        <input type="time" value="${esc(t.van)}" data-rveld="van" aria-label="${DAGLANG[dg]} van"><span>–</span><input type="time" value="${esc(t.tot)}" data-rveld="tot" aria-label="${DAGLANG[dg]} tot">
        ${metLocatie ? `<select data-rveld="locatie" aria-label="Waar op ${DAGLANG[dg]}">${locOpties(t.locatie || "", "geen vaste plek")}</select>` : ""}
        <button type="button" class="x" data-actie="roosterWeg" title="Dit tijdvak op ${DAGLANG[dg]} weghalen">✕</button></div>`).join("") || `<span class="hint">${leeg}</span>`}</div>
      <span class="rdduur">${totaal ? fmtDuur(totaal) : ""}</span>
      <button type="button" class="knop klein" data-actie="roosterBij" data-w="${dg}" title="Tijdvak toevoegen op ${DAGLANG[dg]}">＋</button></div>`;
  }).join("");
  return `<div class="rooster" data-rooster="${esc(sleutel)}">${rijen}<div class="rtotaal">Per week: <b>${fmtDuur(week) || "0"}</b></div></div>`;
}
// ---------- standaard werktijd: eerst de tijd, dan de dagen aanvinken; een dag die afwijkt pas je in het weekrooster aan ----------
const zelfdeVak = (t, s) => t.van === s.van && t.tot === s.tot && (t.locatie || "") === (s.locatie || "");
function standaardTijd(o) {
  if (o.standaard?.van) return o.standaard;
  const tel = new Map();                                   // anders: het tijdvak dat op de meeste dagen staat
  for (const t of o.tijden || []) { const k = `${t.van}|${t.tot}|${t.locatie || ""}`; tel.set(k, (tel.get(k) || 0) + (t.dagen || []).length); }
  const [k] = [...tel].sort((a, b) => b[1] - a[1])[0] || [];
  if (k) { const [van, tot, locatie] = k.split("|"); return { van, tot, locatie }; }
  return { van: "09:00", tot: "17:00", locatie: o.locatie || "" };
}
function standaardTijdBlok(o) {
  const st = standaardTijd(o), aan = (dg) => (o.tijden || []).some(t => (t.dagen || []).includes(dg));
  return `<div class="paneel standaardtijd" data-std="${esc(o.id)}"><b>⏰ Standaard werktijd</b>
    <div class="rij" style="align-items:center;gap:8px;flex-wrap:wrap">
      <input type="time" value="${esc(st.van)}" data-stdveld="van" aria-label="Standaard van"><span>–</span><input type="time" value="${esc(st.tot)}" data-stdveld="tot" aria-label="Standaard tot">
      <select data-stdveld="locatie" aria-label="Standaard plek">${locOpties(st.locatie || "", "geen vaste plek")}</select></div>
    <div class="segment stddagen" role="group" aria-label="Werkdagen">${DAGVOLGORDE.map(dg => `<button type="button" data-actie="stdDag" data-w="${dg}" aria-pressed="${aan(dg)}" title="${DAGLANG[dg]}: ${aan(dg) ? "uitzetten" : "werken op de standaardtijd"}">${DAG[dg]}</button>`).join("")}</div>
    <div class="hint">Vink de dagen aan waarop je werkt: ze krijgen de standaardtijd. Pas je de standaardtijd aan, dan gaan de dagen die hem volgden mee; een dag met een eigen tijd blijft zoals hij is.</div></div>`;
}
function stdDagKlik(el) {
  const o = overzicht(el.closest("[data-std]")?.dataset.std); if (!o) return;
  const dg = +el.dataset.w, st = standaardTijd(o); o.tijden ||= [];
  if (o.tijden.some(t => (t.dagen || []).includes(dg))) {
    for (const t of o.tijden) t.dagen = (t.dagen || []).filter(x => x !== dg);
    o.tijden = o.tijden.filter(t => t.dagen.length);
  } else {
    const zelfde = o.tijden.find(t => zelfdeVak(t, st));
    if (zelfde) zelfde.dagen = [...zelfde.dagen, dg].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)); else o.tijden.push({ dagen: [dg], van: st.van, tot: st.tot, locatie: st.locatie || "" });
  }
  o.standaard = { ...st }; bewaar();
}
function stdWijzig(e) {
  const o = overzicht(e.target.closest("[data-std]")?.dataset.std); if (!o) return false;
  const veld = e.target.dataset.stdveld, w = e.target.value, oud = standaardTijd(o);
  if ((veld === "van" || veld === "tot") && !/^\d{2}:\d{2}$/.test(w)) { render(); return true; }
  const nieuw = { ...oud, [veld]: w };
  if (minVan(nieuw.tot) <= minVan(nieuw.van)) toast("Let op: de eindtijd ligt vóór de begintijd");
  for (const t of o.tijden || []) if (zelfdeVak(t, oud)) Object.assign(t, { van: nieuw.van, tot: nieuw.tot, locatie: nieuw.locatie || "" });
  o.standaard = nieuw; bewaar(); return true;
}
function roosterKlik(el, a) {
  const r = el.closest("[data-rooster]"), lijst = r && roosterLijst(r.dataset.rooster); if (!lijst) return;
  const besch = r.dataset.rooster === "besch";
  if (a === "roosterBij") {
    const dg = +el.dataset.w;
    const zelfde = lijst.filter(t => t.dagen.includes(dg)).sort((x, y) => y.tot.localeCompare(x.tot))[0];
    // tweede tijdvak op dezelfde dag (bijv. gesplitste dienst) of de tijden van de dag ervoor overnemen
    const vorige = DAGVOLGORDE.slice(0, DAGVOLGORDE.indexOf(dg)).reverse().map(x => lijst.find(t => t.dagen.includes(x))).find(Boolean) || lijst[0];
    const nieuw = zelfde ? { van: hhmm(Math.min(minVan(zelfde.tot) + 60, 22 * 60)), tot: hhmm(Math.min(minVan(zelfde.tot) + 240, 23 * 60 + 45)), locatie: zelfde.locatie || "" }
      : !besch && overzicht(r.dataset.rooster.slice(3)) ? { ...standaardTijd(overzicht(r.dataset.rooster.slice(3))) }
      : vorige ? { van: vorige.van, tot: vorige.tot, locatie: vorige.locatie || "" } : besch ? { van: "07:00", tot: "22:30" } : { van: "09:00", tot: "17:00", locatie: "" };
    if (besch) delete nieuw.locatie;
    lijst.push({ dagen: [dg], ...nieuw });
  } else if (a === "roosterWeg") {
    const s = el.closest("[data-ri]"), i = +s.dataset.ri, dg = +s.dataset.dg, t = lijst[i]; if (!t) return;
    if (besch && lijst.length === 1 && t.dagen.length === 1) { toast("Er moet minstens één tijdvak blijven"); return; }
    if (t.dagen.length > 1) t.dagen = t.dagen.filter(x => x !== dg); else lijst.splice(i, 1);
  }
  bewaar();
}
function roosterWijzig(e) {
  const s = e.target.closest("[data-ri]"), r = e.target.closest("[data-rooster]"), lijst = r && roosterLijst(r.dataset.rooster);
  if (!s || !lijst) return false;
  const t = losMaken(lijst, +s.dataset.ri, +s.dataset.dg); if (!t) return true;
  const veld = e.target.dataset.rveld, w = e.target.value;
  if ((veld === "van" || veld === "tot") && !/^\d{2}:\d{2}$/.test(w)) { render(); return true; }
  t[veld] = w;
  if (minVan(t.tot) <= minVan(t.van)) toast("Let op: de eindtijd ligt vóór de begintijd; dit tijdvak telt zo niet mee");
  bewaar(); return true;
}

/** Eén dag thuis ↔ op kantoor: zelfde tijden, andere plek (als afwijking, net als in "Afwijkende week") */
function wisselThuis(lijstId, ds) {
  const o = overzicht(lijstId); if (!o) return;
  const wd = new Date(ds + "T12:00").getDay(), e = effLijst(o);
  const std = standaardTijden(o, wd).map(t => ({ van: t.van, tot: t.tot, locatie: t.locatie ?? e.locatie ?? "" }));
  const nu = afwijkingOp(o, ds), basis = nu?.soort === "anders" ? nu.tijden : std;
  if (!basis?.length) return;
  const thuis = basis.every(t => t.locatie === "thuis");
  const kantoor = std.find(t => t.locatie && t.locatie !== "thuis")?.locatie || (e.locatie !== "thuis" ? e.locatie : "") || "";
  const nieuw = basis.map(t => ({ van: t.van, tot: t.tot, locatie: thuis ? kantoor : "thuis" }));
  const zoalsAltijd = JSON.stringify(nieuw) === JSON.stringify(std);
  zetAfwijking(o, ds, zoalsAltijd ? null : { soort: "anders", tijden: nieuw, reden: thuis ? "Op kantoor" : "Thuis werken" });
  bewaar();
  toast(`${fmtDatum(ds)}: ${thuis ? (kantoor && locatie(kantoor) ? locatie(kantoor).naam : "op de vaste plek") : "thuis werken"}${zoalsAltijd ? " (zoals altijd)" : ""} — Tijdkompas past de reistijd en planning aan`);
}

// ---------- afwijkende weken: vakantie, cursus, geruilde dag, dagdeel vrij ----------
function weekNr(x) {
  const t = new Date(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())), dn = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dn + 3);
  const j = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((t - j) / 864e5 - 3 + ((j.getUTCDay() + 6) % 7)) / 7);
}
const maandagVan = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate() - ((x.getDay() + 6) % 7));
const vasteLijsten = () => d().overzichten.filter(o => !o.slot && effLijst(o).modus === "vast");
function dagLabel(I) {
  if (I.weg) return { kort: "✈️", titel: "Hele dag weg" + (I.weg.reden ? ": " + I.weg.reden : "") };
  if (!I.afwijkingen.length) return null;
  return { kort: [...new Set(I.afwijkingen.map(a => AFWIJKING[a.soort]?.icoon || ""))].join(""),
           titel: I.afwijkingen.map(a => `${overzicht(a.lijst)?.naam || ""}: ${AFWIJKING[a.soort]?.naam || ""}${a.reden ? " — " + a.reden : ""}`).join("\n") + "\n(klik om aan te passen)" };
}
const tijdenTekst = (tijden, o) => (tijden || []).map(t => `${t.van}–${t.tot}${t.locatie && locatie(t.locatie) && t.locatie !== o?.locatie ? " " + locatie(t.locatie).icoon + " " + locatie(t.locatie).naam : ""}`).join(", ");
// Tijden waarmee een afwijking begint: die van die dag, anders de meest gebruikte van de lijst
function beginTijden(o, weekdag) {
  const st = standaardTijden(o, weekdag);
  o = effLijst(o);
  if (st.length) return st.map(t => ({ van: t.van, tot: t.tot, locatie: t.locatie ?? o.locatie ?? "" }));
  const t = (o.tijden || [])[0];
  return [t ? { van: t.van, tot: t.tot, locatie: t.locatie ?? o.locatie ?? "" } : { van: "09:00", tot: "17:00", locatie: o.locatie || "" }];
}
// Dagdeel vrij: de dag in tweeën knippen (midden afgerond op een half uur)
function dagdeel(o, weekdag, welk) {
  const st = beginTijden(o, weekdag), a = Math.min(...st.map(t => minVan(t.van))), b = Math.max(...st.map(t => minVan(t.tot)));
  const mid = Math.round((a + b) / 2 / 30) * 30;
  const [x, y] = welk === "ochtend" ? [mid, b] : [a, mid];
  return st.map(t => ({ ...t, van: hhmm(Math.max(minVan(t.van), x)), tot: hhmm(Math.min(minVan(t.tot), y)) })).filter(t => minVan(t.tot) > minVan(t.van));
}
function openWeek(begin) {
  let ma = maandagVan(begin ? new Date(begin + "T12:00") : new Date());
  let periode = { van: "", tot: "", soort: "vrij", reden: "" };
  const teken = () => {
    const dagen = Array.from({ length: 7 }, (_, i) => new Date(ma.getFullYear(), ma.getMonth(), ma.getDate() + i));
    const lijsten = vasteLijsten(), zo = dagen[6];
    const vandaag = vandaagStr();
    const dagRij = (dag) => {
      const ds = dagStr(dag), wd = dag.getDay(), weg = d().afwezig?.[ds];
      return `<div class="wdagrij${weg ? " weg" : ""}${ds === vandaag ? " vandaag" : ""}${ds < vandaag ? " voorbij" : ""}" data-ds="${ds}">
        <div class="wdkop"><b>${DAGLANG[wd][0].toUpperCase() + DAGLANG[wd].slice(1)} ${dag.getDate()} ${MAAND[dag.getMonth()]}</b>
          <label class="schakel" title="Vakantie of anders weg: die dag wordt niets ingepland, ook niet uit andere lijsten"><input type="checkbox" data-weg ${weg ? "checked" : ""}> ✈️ Hele dag weg</label>
          ${weg ? `<input type="text" data-wegreden value="${esc(weg.reden || "")}" placeholder="Reden, bijv. vakantie" maxlength="100" aria-label="Reden">` : ""}</div>
        ${weg ? "" : lijsten.map(o => {
          const afw = afwijkingOp(o, ds), st = standaardTijden(o, wd);
          const stTekst = st.length ? tijdenTekst(st, null) : "geen vaste tijden";
          return `<div class="wdlijst" data-wl="${o.id}" style="--ok:${esc(o.kleur)}">
            <span class="wdnaam">${esc(o.icoon)} ${esc(o.naam)}</span>
            <select data-wsoort aria-label="${esc(o.naam)} op ${DAGLANG[wd]}">
              <option value="" ${afw ? "" : "selected"}>Zoals altijd (${esc(stTekst)})</option>
              ${Object.entries(AFWIJKING).map(([k, x]) => `<option value="${k}" ${afw?.soort === k ? "selected" : ""}>${x.icoon} ${x.naam}</option>`).join("")}
            </select>
            ${!afw && st.length ? `<span class="chips"><button type="button" data-actie="halfVrij" data-w="ochtend" title="Alleen 's middags werken">🌅 Ochtend vrij</button><button type="button" data-actie="halfVrij" data-w="middag" title="Alleen 's ochtends werken">🌇 Middag vrij</button></span>` : ""}
            ${afw ? `<div class="wddetail">
              ${afw.soort === "vrij" ? "" : (afw.tijden || []).map((t, i) => `<div class="rslot" data-wi="${i}">
                <input type="time" value="${esc(t.van)}" data-wveld="van" aria-label="Van"><span>–</span><input type="time" value="${esc(t.tot)}" data-wveld="tot" aria-label="Tot">
                <select data-wveld="locatie" aria-label="Waar">${locOpties(t.locatie || "", "geen vaste plek")}</select>
                <button type="button" class="x" data-actie="wTijdWeg" title="Weghalen">✕</button></div>`).join("")}
              ${afw.soort === "vrij" ? "" : `<button type="button" class="knop klein" data-actie="wTijdBij">＋ tijdvak</button>`}
              <input type="text" data-wreden value="${esc(afw.reden || "")}" maxlength="100" placeholder="${afw.soort === "vrij" ? "Reden, bijv. vakantie of geruild met woensdag" : afw.soort === "bezet" ? "Wat, bijv. cursus projectleiden" : "Reden, bijv. geruild met vrijdag"}" aria-label="Reden">
              <span class="hint">${esc(AFWIJKING[afw.soort].uitleg)}</span></div>` : ""}
          </div>`; }).join("")}
      </div>`;
    };
    // komende afwijkingen (overzicht)
    const komend = [];
    for (const [ds, x] of Object.entries(d().afwezig || {})) if (ds >= vandaag) komend.push({ ds, tekst: `✈️ Hele dag weg${x.reden ? " — " + x.reden : ""}`, weg: true });
    for (const o of lijsten) for (const ds of afwijkingDatums(o).filter(x => x >= vandaag)) { const x = afwijkingOp(o, ds);
      komend.push({ ds, lijst: o.id, tekst: `${o.icoon} ${o.naam}: ${AFWIJKING[x.soort].icoon} ${AFWIJKING[x.soort].naam}${x.tijden?.length ? " " + tijdenTekst(x.tijden, o) : ""}${x.reden ? " — " + x.reden : ""}` }); }
    komend.sort((a, b) => a.ds.localeCompare(b.ds));
    dlg2.innerHTML = `<form method="dialog" id="weekForm"><div class="dkop"><span class="soort">🗓️ Week aanpassen</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf">
      <div class="weeknav"><button type="button" class="knop klein" data-wnav="-1" aria-label="Vorige week">◀</button>
        <b>Week ${weekNr(ma)} · ${ma.getDate()} ${MAAND[ma.getMonth()]} – ${zo.getDate()} ${MAAND[zo.getMonth()]} ${zo.getFullYear()}</b>
        <button type="button" class="knop klein" data-wnav="1" aria-label="Volgende week">▶</button>
        ${maandagVan(new Date()).getTime() === ma.getTime() ? "" : `<button type="button" class="knop klein" data-wnav="0">Deze week</button>`}</div>
      <p class="hint" style="margin:0">Alleen voor deze datums; je gewone weekrooster blijft zoals het is${lijsten.length ? ` (aan te passen bij ⚙️ ${lijsten.map(o => esc(o.naam)).join(", ")})` : ""}.
        Geruilde dag? Zet de oude dag op 🏖️ Vrij en de nieuwe op 🕘 Andere tijden.</p>
      ${lijsten.length ? "" : `<div class="hint">Je hebt nog geen lijst met 🕘 vaste tijden (zoals Werk). Die stel je in bij een lijst → Soort: Vaste tijden. „Hele dag weg” werkt altijd.</div>`}
      <div class="weekdagen">${dagen.map(dagRij).join("")}</div>
      <details class="paneel"><summary><b>Langere periode in één keer</b> <span class="hint">— bijv. twee weken vakantie</span></summary>
        <div class="rij" style="align-items:end;margin-top:8px">
          <label class="veld">Van<input type="date" name="pvan" value="${esc(periode.van)}"></label>
          <label class="veld">Tot en met<input type="date" name="ptot" value="${esc(periode.tot)}"></label>
          <label class="veld">Wat<select name="psoort"><option value="vrij" ${periode.soort === "vrij" ? "selected" : ""}>🏖️ Vrij van ${lijsten.length === 1 ? esc(lijsten[0].naam) : "vaste tijden"} (vrije tijd blijft)</option><option value="weg" ${periode.soort === "weg" ? "selected" : ""}>✈️ Helemaal weg: niets inplannen</option></select></label>
          <label class="veld">Reden<input type="text" name="preden" value="${esc(periode.reden)}" placeholder="bijv. zomervakantie" maxlength="100"></label>
          <button type="button" class="knop" data-actie="periode">Toepassen</button></div></details>
      ${komend.length ? `<div><div class="veld" style="font-size:13px;color:var(--meta);margin-bottom:6px">Komende afwijkingen</div><div class="lijst">${komend.slice(0, 40).map(k =>
        `<div class="linkrij"><button type="button" class="knop klein" data-naarweek="${k.ds}">${dagKort(new Date(k.ds + "T12:00"))}</button><span>${esc(k.tekst)}</span>
          <button type="button" class="x" data-afwweg="${k.ds}" data-afwlijst="${k.lijst || ""}" title="Weghalen (weer zoals altijd)">✕</button></div>`).join("")}${komend.length > 40 ? `<div class="hint">+ ${komend.length - 40} meer</div>` : ""}</div></div>` : ""}
    </div>
    <div class="dvoet"><span class="hint">Klaar? Laat ⚡ Automatisch inplannen de planning hierop aanpassen.</span><div class="rechts"><button type="button" class="knop" data-actie="wPlan">⚡ Opnieuw inplannen</button><button class="knop prim" value="ok">Klaar</button></div></div></form>`;
  };
  const rij = (el) => { const r = el.closest("[data-ds]"); return r ? { ds: r.dataset.ds, wd: new Date(r.dataset.ds + "T12:00").getDay() } : null; };
  const lijstVan = (el) => overzicht(el.closest("[data-wl]")?.dataset.wl);
  const zetAfw = (o, ds, x) => zetAfwijking(o, ds, x);
  const leesPeriode = () => { const v = (n) => $(`[name=${n}]`, dlg2)?.value ?? ""; if ($("#weekForm")) periode = { van: v("pvan"), tot: v("ptot"), soort: v("psoort") || "vrij", reden: v("preden").trim() }; };
  dlg2.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.wnav !== undefined) { leesPeriode(); ma = b.dataset.wnav === "0" ? maandagVan(new Date()) : new Date(ma.getFullYear(), ma.getMonth(), ma.getDate() + 7 * +b.dataset.wnav); teken(); return; }
    if (b.dataset.naarweek) { leesPeriode(); ma = maandagVan(new Date(b.dataset.naarweek + "T12:00")); teken(); return; }
    if (b.dataset.afwweg) {
      const ds = b.dataset.afwweg;
      if (b.dataset.afwlijst) { const o = overzicht(b.dataset.afwlijst); if (o) zetAfw(o, ds, null); }
      else { d().afwezig = { ...(d().afwezig || {}) }; delete d().afwezig[ds]; }
      leesPeriode(); bewaar(); teken(); return;
    }
    const a = b.dataset.actie;
    if (a === "halfVrij") {
      const r = rij(b), o = lijstVan(b); if (!r || !o) return;
      zetAfw(o, r.ds, { soort: "anders", tijden: dagdeel(o, r.wd, b.dataset.w), reden: b.dataset.w === "ochtend" ? "Ochtend vrij" : "Middag vrij" });
    } else if (a === "wTijdBij") {
      const r = rij(b), o = lijstVan(b), x = afwijkingOp(o, r.ds); if (!x) return;
      const laatste = x.tijden.at(-1);
      zetAfw(o, r.ds, { ...x, tijden: [...x.tijden, laatste ? { van: laatste.tot, tot: hhmm(Math.min(minVan(laatste.tot) + 120, 23 * 60 + 45)), locatie: laatste.locatie } : beginTijden(o, r.wd)[0]] });
    } else if (a === "wTijdWeg") {
      const r = rij(b), o = lijstVan(b), x = afwijkingOp(o, r.ds), i = +b.closest("[data-wi]").dataset.wi; if (!x) return;
      const tijden = x.tijden.filter((_, j) => j !== i);
      zetAfw(o, r.ds, tijden.length ? { ...x, tijden } : { ...x, soort: "vrij", tijden: [] });
    } else if (a === "periode") {
      leesPeriode();
      const { van, tot, soort, reden } = periode;
      if (!van || !tot || tot < van) { toast("Kies een begin- en einddatum"); return; }
      const lijsten = vasteLijsten(); let n = 0;
      for (let x = new Date(van + "T12:00"), i = 0; dagStr(x) <= tot && i < 400; x.setDate(x.getDate() + 1), i++) {
        const ds = dagStr(x);
        if (soort === "weg") { d().afwezig = { ...(d().afwezig || {}), [ds]: { reden } }; n++; }
        else for (const o of lijsten) if (standaardTijden(o, x.getDay()).length) { zetAfw(o, ds, { soort: "vrij", tijden: [], reden }); n++; }
      }
      if (!n) { toast(soort === "weg" ? "Geen dagen in die periode" : "In die periode zijn geen dagen met vaste tijden"); return; }
      ma = maandagVan(new Date(van + "T12:00")); periode = { van: "", tot: "", soort, reden: "" };
      toast(soort === "weg" ? `${n} ${n === 1 ? "dag" : "dagen"} op „weg” gezet` : `${n} ${n === 1 ? "dag" : "dagen"} vrij gezet`);
    } else if (a === "wPlan") {
      const r = planAutomatisch(actieveOverzichten()); laatsteWaarschuwingen = r.waarschuwingen; bewaar(); dlg2.close();
      toast(`${r.blokken} blokken ingepland${r.waarschuwingen.length ? " · " + r.waarschuwingen.length + " waarschuwing(en)" : ""}`); return;
    } else return;
    leesPeriode(); bewaar(); teken();
  };
  dlg2.onchange = (e) => {
    const t = e.target, r = rij(t);
    if (t.name?.startsWith("p")) return;                       // periodevelden: pas bij Toepassen
    if (!r) return;
    if (t.matches("[data-weg]")) { d().afwezig = { ...(d().afwezig || {}) }; if (t.checked) d().afwezig[r.ds] = { reden: "" }; else delete d().afwezig[r.ds]; }
    else if (t.matches("[data-wegreden]")) { d().afwezig = { ...(d().afwezig || {}), [r.ds]: { reden: t.value.trim().slice(0, 100) } }; }
    else {
      const o = lijstVan(t); if (!o) return;
      const x = afwijkingOp(o, r.ds);
      if (t.matches("[data-wsoort]")) {
        const soort = t.value;
        zetAfw(o, r.ds, !soort ? null : { soort, reden: x?.reden || "", tijden: soort === "vrij" ? [] : (x?.tijden?.length ? x.tijden : beginTijden(o, r.wd)) });
      } else if (t.matches("[data-wreden]") && x) zetAfw(o, r.ds, { ...x, reden: t.value.trim().slice(0, 100) });
      else if (t.dataset.wveld && x) {
        const i = +t.closest("[data-wi]").dataset.wi, veld = t.dataset.wveld;
        if ((veld === "van" || veld === "tot") && !/^\d{2}:\d{2}$/.test(t.value)) { teken(); return; }
        zetAfw(o, r.ds, { ...x, tijden: x.tijden.map((y, j) => j === i ? { ...y, [veld]: t.value } : y) });
      } else return;
    }
    leesPeriode(); bewaar(); teken();
  };
  dlg2.onkeydown = (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type === "text") { e.preventDefault(); e.target.blur(); } };
  dlg2.onclose = () => { dlg2.onkeydown = null; dlg2.onclose = null; };
  teken();
  if (!dlg2.open) dlg2.showModal();
}

// ---------- blok in agenda ----------
function openBlok(id) {
  const b = d().planning.find(x => x.id === id); if (!b) return;
  const it = b.type === "project" ? project(b.item) : taak(b.item);
  dlg2.innerHTML = `<form method="dialog"><div class="dkop"><span class="soort" style="color:${ovKleur(b.overzicht)}">Ingepland blok</span><button type="button" class="sluit" data-sluit aria-label="Sluiten">×</button></div>
    <div class="dlijf"><h2>${esc(b.titel)}</h2>
      <div class="hint">${fmtDatum(dagStr(new Date(b.start)))} · ${fmtTijd(b.start)}–${fmtTijd(b.eind)}${b.locatie && locatie(b.locatie) ? " · 📍 " + esc(locatie(b.locatie).naam) : ""}</div>
      ${d().extern?.[b.id] ? `<div class="hint">✓ Staat in je agenda (${esc(agendaNaam(d().extern[b.id].bron) || d().agendas[d().extern[b.id].bron]?.naam || "")})</div>`
        : doelAgendaVan(b) ? `<div class="hint">Komt in ${esc(agendaNaam(doelAgendaVan(b)))} bij „📤 In mijn agenda zetten”.</div>`
        : viaEigenaar(b) ? `<div class="hint">🔗 Komt in de agenda van ${esc(viaEigenaar(b).email || "je andere account")}: dat account zet het erin zodra Tijdkompas daar open is.</div>` : ""}
      ${b.soort !== "reis" && Object.entries(d().agendas || {}).some(([k, a]) => a.schrijf && verbindingVanBron(k)) ? `<label class="veld">In welke agenda<select id="blokAgenda">${blokAgendaOpties(b.agenda || "", standaardAgenda(b), viaEigenaar(b))}</select></label>` : ""}
      <div class="chips"><a class="knop" target="_blank" rel="noopener" href="${esc(googleLink(b))}">＋ Google Agenda</a>
        <a class="knop" target="_blank" rel="noopener" href="${esc(outlookLink(b, true))}">＋ Outlook (werk/school)</a>
        <a class="knop" target="_blank" rel="noopener" href="${esc(outlookLink(b, false))}">＋ Outlook.com</a></div>
      <label class="schakel"><input type="checkbox" id="blokVast" ${b.vast ? "checked" : ""}> 📌 Vastzetten (blijft staan bij opnieuw inplannen)</label>
    </div>
    <div class="dvoet"><button type="button" class="knop gevaar" data-actie="blokWeg">Blok verwijderen</button>
      <div class="rechts">${it && b.soort !== "reis" ? `<button type="button" class="knop" data-actie="blokPlan" title="Ander moment kiezen">📅 Verplaatsen</button>` : ""}${it ? `<button type="button" class="knop" data-actie="blokItem">Open ${b.type === "project" ? "project" : "taak"}</button>` : ""}<button class="knop prim" value="ok">Sluiten</button></div></div></form>`;
  dlg2.onclick = (e) => {
    const a = e.target.closest("button")?.dataset.actie;
    if (a === "blokWeg") { if (b.soort === "reis") d().planning = d().planning.filter(x => x !== b); else haalBlokWeg(b); bewaar(); dlg2.close(); }
    if (a === "blokItem") { dlg2.close(); openEditor(it); }
    if (a === "blokPlan") { haalBlokWeg(b); bewaar(); dlg2.onclick = null; dlg2.onchange = null; planTaak(it); }
  };
  dlg2.onchange = (e) => {
    if (e.target.id === "blokVast") { b.vast = e.target.checked; bewaar(); }
    if (e.target.id === "blokAgenda") {
      if (e.target.value) b.agenda = e.target.value; else delete b.agenda;
      b.vast = true; bewaar();                                    // eigen keuze: blok vastzetten zodat het niet vervalt
      const box = $("#blokVast", dlg2); if (box) box.checked = true;
      doeNaarAgenda(new Set([b.id])).catch(() => {});             // verplaatsen naar de nieuwe agenda (of eruit halen)
    }
  };
  dlg2.onclose = null;
  dlg2.showModal();
}

// ---------- snelinvoer ----------
function verwerkSnel(tekst) {
  let t = " " + tekst + " ", v = { urgent: false, belangrijk: true };
  const neem = (re, f) => { t = t.replace(re, (...m) => { f(...m); return " "; }); };
  neem(/\s~\s*(\S+)/g, (_, x) => v.schatting = leesDuur(x));
  neem(/\s!(u|urgent)(?=\s)/gi, () => v.urgent = true);
  neem(/\s!(nb|niet-belangrijk)(?=\s)/gi, () => v.belangrijk = false);
  neem(/\s!(b|belangrijk)(?=\s)/gi, () => v.belangrijk = true);
  neem(/\s\^(\S+)/g, (_, x) => v.deadline = leesDatum(x));
  neem(/\s\+(\S+)/g, (_, x) => { const o = d().overzichten.find(o => o.naam.toLowerCase().startsWith(x.toLowerCase())); if (o) v.overzicht = o.id; });
  neem(/\s#(\S+)/g, (_, x) => { const p = d().projecten.find(p => p.status !== "klaar" && p.titel.toLowerCase().includes(x.toLowerCase())); if (p) { v.project = p.id; v.overzicht = p.overzicht; } });
  const namen = [];
  neem(/\s@(\S+)/g, (_, x) => namen.push(x.toLowerCase()));
  v.titel = t.replace(/\s+/g, " ").trim();
  if (!v.overzicht) v.overzicht = standaardLijst();
  if (namen.length) {
    const o = overzicht(v.overzicht), pers = personen(o), nieuw = [];
    if (namen.includes("team") || namen.includes("iedereen")) v.wie = [];
    else v.wie = [...new Set(namen.map(n => {
      if (n === "ik" || n === "mij") return mijnId();
      const p = pers.find(p => !p.ik && p.naam.toLowerCase().startsWith(n));
      if (p) return p.id;
      // onbekend in deze lijst: iemand zonder Tijdkompas erbij zetten (bekende naam uit een andere lijst, anders zoals getypt)
      const elders = d().overzichten.flatMap(x => x.mensen || []).find(m => m.toLowerCase().startsWith(n));
      const naam = elders || n[0].toUpperCase() + n.slice(1);
      if ((o.mensen || []).length >= GRENS.mensen) return null;   // lijst zit vol (Firebase-regels): niet toevoegen
      o.mensen = [...(o.mensen || []), naam]; nieuw.push(naam); return "~" + naam;
    }).filter(Boolean))];
    if (nieuw.length) setTimeout(() => toast(`${nieuw.join(", ")} toegevoegd aan „${o.naam}”`), 2700);
  }
  if (!v.titel) return null;
  if (!v.deadline) delete v.deadline;
  if (!v.overzicht) { eersteLijst(); return null; }
  return nieuweTaak(v);
}
function leesDatum(x) {
  x = x.toLowerCase(); const n = new Date();
  if (x === "vandaag") return vandaagStr();
  if (x === "morgen") { n.setDate(n.getDate() + 1); return dagStr(n); }
  if (x === "overmorgen") { n.setDate(n.getDate() + 2); return dagStr(n); }
  const di = DAG.findIndex(dg => x.startsWith(dg));
  if (di >= 0 && x.length <= 9) { let s = (di - n.getDay() + 7) % 7 || 7; n.setDate(n.getDate() + s); return dagStr(n); }
  const m = x.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?$/);
  if (m) { let j = m[3] ? +m[3] : n.getFullYear(); if (j < 100) j += 2000; const dt = new Date(j, m[2] - 1, +m[1]); if (!m[3] && dt < new Date(n.toDateString())) dt.setFullYear(j + 1); return dagStr(dt); }
  return "";
}

// ---------- bestanden ----------
function download(naam, inhoud, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([inhoud], { type })); a.download = naam; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
/**
 * Samenvoegend herstel uit een back-up of herstelpunt: projecten (en deelprojecten) die er nu niet meer zijn komen terug,
 * en taken die nu los staan maar toen bij een project hoorden, worden er weer aan gehangen. Niets wat er nu is wordt
 * overschreven of weggegooid.
 */
function herstelProjecten(x, bron) {
  const D = d(), nuP = new Set(D.projecten.map(p => p.id)), lijsten = new Set(D.overzichten.map(o => o.id));
  const terug = (x.projecten || []).filter(p => p && p.id && !nuP.has(p.id) && lijsten.has(p.overzicht));
  const pBestaat = (id) => nuP.has(id) || terug.some(p => p.id === id);
  const taakLinks = (x.taken || []).filter(bt => bt.project && pBestaat(bt.project)).map(bt => [taak(bt.id), bt.project]).filter(([t]) => t && !t.project);
  const ouderLinks = (x.projecten || []).filter(bp => bp.ouder && pBestaat(bp.ouder)).map(bp => [project(bp.id), bp.ouder]).filter(([p]) => p && !p.ouder);
  if (!terug.length && !taakLinks.length && !ouderLinks.length) { toast("Niets te herstellen: alles uit " + bron + " is er nog"); return; }
  const namen = terug.slice(0, 12).map(p => "• " + p.titel).join("\n") + (terug.length > 12 ? `\n… en nog ${terug.length - 12}` : "");
  if (!confirm(`Uit ${bron}:\n\n${terug.length} ${terug.length === 1 ? "project komt" : "projecten komen"} terug${terug.length ? ":\n" + namen : ""}\n\n${taakLinks.length} losse ${taakLinks.length === 1 ? "taak wordt" : "taken worden"} weer aan hun project gehangen${ouderLinks.length ? `, ${ouderLinks.length} deelproject(en) weer onder hun project` : ""}.\n\nWat er nu staat, blijft staan. Doorgaan?`)) return;
  for (const p of terug) { const kopie = structuredClone(p); delete kopie.ext; D.projecten.push(kopie); }   // ext niet: anders weer meteen "weg" bij de takenlijst
  for (const [t, pid] of taakLinks) t.project = pid;
  for (const [p, oid] of ouderLinks) p.ouder = oid;
  bewaar(); render();
  toast(`🛟 Hersteld: ${terug.length} projecten terug, ${taakLinks.length} taken weer bij hun project`);
}
/**
 * Dubbelingen opruimen die de takenlijst-koppeling binnenhaalde toen een lijst (nog) niet geladen was. Per lijst + titel
 * (+ soort) blijft de oudste staan (het origineel, met project en notities); alleen kopieën die de laatste 24 uur via de
 * koppeling binnenkwamen (met 'ext') gaan weg. Taken die je zelf maakte, blijven altijd. De koppeling van een kopie gaat
 * naar het origineel als dat er zelf geen had, zodat de koppeling niets opnieuw binnenhaalt of in Google weggooit.
 */
function dubbelePlan() {
  const D = d(), grens = Date.now() - 24 * 36e5, norm = (x) => String(x || "").trim().toLowerCase().replace(/\s+/g, " ");
  const tijd = (x) => Date.parse(x.gemaakt || "") || 0, weg = [], overdracht = [];
  for (const soort of ["projecten", "taken"]) {
    const groepen = new Map();
    for (const x of D[soort]) { if (x.status === "klaar") continue; const k = x.overzicht + "|" + norm(x.titel); if (!groepen.has(k)) groepen.set(k, []); groepen.get(k).push(x); }
    for (const [k, g] of groepen) {
      g.sort((a, b) => tijd(a) - tijd(b));
      // een project dat als losse taak binnenkwam (Google/To Do kennen geen projecten): weg als het echte project er (ouder) nog is
      const proj = soort === "taken" ? D.projecten.find(p => p.status !== "klaar" && p.overzicht + "|" + norm(p.titel) === k && tijd(p) < tijd(g[0]) && !weg.includes(p)) : null;
      if (proj) {
        const kopie = g.filter(x => x.ext && tijd(x) > grens);
        if (!proj.ext) { const metExt = kopie.find(x => x.ext); if (metExt) overdracht.push([proj, metExt.ext]); }
        weg.push(...kopie); continue;
      }
      if (g.length < 2) continue;
      const houd = g[0], rest = g.slice(1).filter(x => x.ext && tijd(x) > grens);
      if (!rest.length) continue;
      if (!houd.ext) { const metExt = rest.find(x => x.ext); if (metExt) overdracht.push([houd, metExt.ext]); }
      weg.push(...rest);
    }
  }
  return { weg, overdracht };
}
async function dubbelOpruimen() {
  const { weg, overdracht } = dubbelePlan();
  if (!weg.length) { await dubbelOpruimenDaar(); return; }
  const tel = new Map(); for (const x of weg) tel.set(x.titel, (tel.get(x.titel) || 0) + 1);
  const voorbeeld = [...tel].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t, n]) => `• ${t} (${n}× te veel)`).join("\n");
  const P = weg.filter(x => x.type === "project").length;
  if (!confirm(`${weg.length} dubbel binnengehaalde ${weg.length === 1 ? "item" : "items"} weghalen (${weg.length - P} taken, ${P} projecten)? Per titel blijft de oudste staan.\n\n${voorbeeld}${tel.size > 12 ? `\n… en nog ${tel.size - 12} titels` : ""}\n\nEerst wordt een herstelpunt gemaakt.`)) return;
  doeTakenSync.bezig = true;   // niet tussendoor afstemmen
  try {
    await maakHerstelpunt("vóór dubbele taken opruimen");
    for (const [houd, ext] of overdracht) houd.ext = { ...ext };
    for (const x of weg.filter(x => x.type === "taak")) verwijder(x);
    for (const x of weg.filter(x => x.type === "project")) verwijder(x);
    bewaar(); render();
    toast(`🧹 ${weg.length} dubbele items weggehaald uit Tijdkompas`);
  } finally { doeTakenSync.bezig = false; }
  await dubbelOpruimenDaar();
}
/** Daarna: dubbelingen in de gekoppelde Google Taken / To Do-lijsten */
async function dubbelOpruimenDaar() {
  if (!takenVerbindingen().length || !magAfstemmen()) { toast("Tijdkompas heeft geen dubbele taken (meer)"); return; }
  doeTakenSync.bezig = true;
  try {
    toast("🔍 Kijken of er ook in je takenlijst (Google/To Do) dubbelingen staan…");
    const plan = await dubbelDaar(), n = plan.reduce((s, p) => s + p.weg.length, 0);
    if (!n) { toast("Ook in je takenlijst staan geen dubbelingen"); return; }
    const per = plan.map(p => `• „${p.naam}” (${p.soort === "google" ? "Google Taken" : "To Do"}): ${p.weg.length} te veel`).join("\n");
    const vb = [...new Set(plan.flatMap(p => p.weg.map(e => e.titel)))].slice(0, 8).map(t => "  – " + t).join("\n");
    if (!confirm(`Ook in je takenlijst staan dubbelingen:\n${per}\n\nBijvoorbeeld:\n${vb}\n\nPer titel blijft één exemplaar staan (het exemplaar dat aan Tijdkompas hangt). Weghalen?`)) return;
    const weg = await dubbelDaarUitvoeren(plan);
    toast(`🧹 ${weg} dubbelingen weggehaald uit je takenlijst`); render();
  } catch (e) { toast("⚠️ Opruimen in je takenlijst lukte niet: " + (e.message || e)); }
  finally { doeTakenSync.bezig = false; }
}
// ---------- herstelpunten: elke paar uur een kopie van je gegevens op dit apparaat (IndexedDB, laatste 12) ----------
function hpOpen() {
  // onversionchange: wil iets de database wissen (uitloggen), dan deze verbinding meteen sluiten in plaats van het tegen te houden
  return new Promise((ok, nee) => { const r = indexedDB.open(HP_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("punten", { keyPath: "t" }); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => nee(r.error); });
}
async function herstelpunten() {
  try { const db = await hpOpen(); return await new Promise(ok => { const q = db.transaction("punten").objectStore("punten").getAll(); q.onsuccess = () => ok((q.result || []).sort((a, b) => b.t - a.t)); q.onerror = () => ok([]); }); }
  catch { return []; }
}
async function maakHerstelpunt(reden = "", extra = {}) {
  try {
    if (modus === "demo" || d().demo || !(d().taken || []).length || !magAfstemmen()) return false;   // Demo: nooit iets bewaren
    const l = await herstelpunten(); if (!reden && l[0] && Date.now() - l[0].t < 3 * 36e5) return false;   // gewoon: hooguit elke 3 uur
    const db = await hpOpen(), st = db.transaction("punten", "readwrite").objectStore("punten");
    st.put({ ...extra, t: Date.now(), reden, p: (d().projecten || []).length, n: (d().taken || []).length, data: structuredClone(d()) });
    // v210: herstelpunten van vóór een update apart: de laatste 3 blijven, ook als er daarna veel gewone bij kwamen
    const upd = l.filter(h => h.update), gewoon = l.filter(h => !h.update);
    for (const oud of [...gewoon.slice(extra.update ? 12 : 11), ...upd.slice(extra.update ? 2 : 3)]) st.delete(oud.t);
    hpLijst = null; return true;
  } catch { return false; }
}
// Na een update: zodra alles (opnieuw) geladen is één herstelpunt "na update" (de vorige versie maakte er al een "vóór update")
(function naUpdate() {
  const v = () => fetch("sw.js", { cache: "no-store" }).then(r => r.text()).then(t => (t.match(/tijdkompas-v\d+/) || [""])[0]).catch(() => "");
  (beheerd ? swStand().then(st => st?.gekozen || "") : v()).then(nu => { if (!nu) return; const oud = voorkeur.lees("laatsteVersie", "");
    if (oud === nu) return;
    const probeer = (n) => maakHerstelpunt(`na update naar ${nu}`).then(ok => { if (ok || n > 40) voorkeur.zet("laatsteVersie", nu); else setTimeout(() => probeer(n + 1), 15e3); });
    setTimeout(() => probeer(0), 10e3); });
})();
setTimeout(maakHerstelpunt, 20e3); setInterval(maakHerstelpunt, 30 * 6e4);
let hpLijst = null;
function herstelpuntenBlok() {
  // v228: staan herstelpunten uit in je cookie-instellingen, dan dat zeggen (met de knop) in plaats van "bewaart voortaan …"
  if (modus !== "demo" && !functieMag("herstelpunten")) return `<p class="hint">🛟 Herstelpunten staan uit in je cookie-instellingen: Tijdkompas maakt op dit apparaat geen reservekopieën.
    <button type="button" class="linkknop" data-actie="cookieFunctie" data-w="herstelpunten">Cookies voor herstelpunten activeren</button></p>`;
  if (!hpLijst) { herstelpunten().then(l => { hpLijst = l; if (l.length) render(); }); return ""; }
  if (!hpLijst.length) return `<p class="hint">🛟 Herstelpunten: Tijdkompas bewaart voortaan elke paar uur een kopie op dit apparaat, zodat je verdwenen projecten kunt terughalen.</p>`;
  return `<details class="herstelpunten"><summary>🛟 Herstelpunten op dit apparaat (${hpLijst.length})</summary>
    <p class="hint">Een kopie van je gegevens van dat moment. <b>Projecten herstellen</b> haalt verdwenen projecten terug en hangt losgeraakte taken er weer aan; wat er nu staat blijft staan.</p>
    ${hpLijst.map(h => `<div class="feedrij" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>${esc(new Date(h.t).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${h.p} projecten, ${h.n} taken${h.reden ? ` · <i>${esc(h.reden)}</i>` : ""}</span>
      <button class="knop klein prim" data-actie="herstelpunt" data-w="${h.t}" data-soort="alles" title="Alles terugzetten zoals het op dat moment was (wat er daarna bij kwam, verdwijnt)">⏪ Alles terugzetten</button>
      <button class="knop klein" data-actie="herstelpunt" data-w="${h.t}" data-soort="herstel">🛟 Alleen projecten herstellen</button><button class="knop klein" data-actie="herstelpunt" data-w="${h.t}" data-soort="download">⬇ Downloaden</button></div>`).join("")}</details>`;
}
// v210: Instellingen → Updates: kanaal, bijwerken, en terugdraaien (herstelpunt van vóór een update terugzetten)
let updTerugOpen = false;   // blijft open bij een nieuwe weergave (synchroniseren e.d.)
document.addEventListener("toggle", (e) => { if (e.target?.matches?.("details.updateterug")) updTerugOpen = e.target.open; }, true);
function updateBlok() {
  const a = updateStaat.aanbod || {}, mijn = kortV(updateStaat.mijn);
  const upd = (hpLijst || []).filter(h => h.update || /^vóór update/.test(h.reden || ""));
  const wanneer = (t) => new Date(t).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const eigen = eigenOpslagMag() && schilVerbindingen().length;
  return `<h3 id="updates">🔄 Updates</h3>
  <p>Je gebruikt <b>${esc(mijn || "…")}</b>. ${esc(kanaalUitleg())}</p>
  ${a.aanbieden ? `<div class="updatebox"><p><b>${esc(kortV(a.naar))} staat klaar.</b> Vóór het bijwerken maakt Tijdkompas een herstelpunt${eigen ? " en een kopie in je eigen opslag" : ""}.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="knop prim" data-actie="updateBij">⬆ Bijwerken naar ${esc(kortV(a.naar))}</button><button class="knop" data-actie="updateWat">Wat verandert er?</button></div><div id="updateWat"></div></div>`
    : beheerd ? `<button class="knop klein" data-actie="updateZoek">Zoeken naar een update</button>` : ""}
  <details class="herstelpunten updateterug" ${updTerugOpen ? "open" : ""}><summary>⏪ Terugdraaien na een update${upd.length ? ` (${upd.length})` : ""}</summary>
    <p class="hint">Ging er na een update iets mis met je gegevens? Zet dan het herstelpunt van <b>vóór die update</b> terug. Dat zet al je gegevens (lijsten, taken, projecten, instellingen) terug naar dat moment; wat je daarna veranderde verdwijnt. Eerst maakt Tijdkompas nog een herstelpunt van nu, dus ook het terugzetten kun je weer ongedaan maken. De laatste 3 herstelpunten van vóór een update blijven altijd bewaard.</p>
    <p class="hint">Dit zet je <b>gegevens</b> terug, niet de app. De app zelf terug naar een oudere versie zetten doet de beheerder op de server (versie vastzetten). Een oudere versie overschrijft nooit gegevens die een nieuwere versie schreef.${eigen ? " In je eigen opslag staat per update ook een kopie: <i>tijdkompas-herstelpunt-voor-vNNN.json</i>." : ""}</p>
    ${upd.length ? upd.map(h => `<div class="feedrij" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>${esc(wanneer(h.t))} · <i>${esc(h.reden || "vóór update")}</i>${h.update?.van ? ` (toen ${esc(h.update.van)})` : ""} · ${h.p} projecten, ${h.n} taken</span>
      <button class="knop klein prim" data-actie="herstelpunt" data-w="${h.t}" data-soort="alles">⏪ Terugzetten</button><button class="knop klein" data-actie="herstelpunt" data-w="${h.t}" data-soort="download">⬇ Downloaden</button></div>`).join("")
      : `<p class="hint">Nog geen herstelpunt van vóór een update op dit apparaat.</p>`}
  </details>`;
}
function kiesBestand(accept) {
  return new Promise(res => { const i = document.createElement("input"); i.type = "file"; i.accept = accept; i.multiple = true;
    i.onchange = async () => res(await Promise.all([...i.files].map(f => f.text().then(t => ({ naam: f.name, tekst: t }))))); i.click(); });
}

// ---------- event-delegatie in hoofdvenster ----------
async function hoofdKlik(e) {
  if (e.target.closest(".bspagina")) return;            // boodschappen: eigen afhandeling (boodschappen.js)
  if (e.target.closest(".aiklaar a[target=_blank], .aitekst a[target=_blank], a.aibekijk")) return;
  if (e.target.closest("[data-voorlees],[data-inspreek],[data-stemproef]")) return;   // v170: 🔊/🎤 (spraak.js) openen geen taak   // v166: link/Bekijken opent een tabblad, niet ook de taak
  if (e.target.closest("[data-beschikbaarwissel]")) {
    const W = beschikbaarWeergave(actieveOverzichten()), nieuw = W.werk ? "prive" : "werk";
    voorkeur.zet(beschikbaarSleutel(), nieuw === (W.auto ? "werk" : "prive") ? "" : nieuw);   // terug naar wat automatisch al zo is: niets onthouden
    toast(nieuw === "werk" ? "Agenda: je werktijden zijn de beschikbare tijd (de rest donkerder)" : "Agenda: je vrije tijd is de beschikbare tijd (werktijden donkerder)");
    render(); return;
  }
  const th = e.target.closest("[data-thuis]");
  if (th) { const [lid, ds] = th.dataset.thuis.split("|"); wisselThuis(lid, ds); return; }
  const sg = e.target.closest("[data-aistilgezien]");
  if (sg) { const [aid, t] = sg.dataset.aistilgezien.split("|"); d().aiStilGezien = { ...(d().aiStilGezien || {}), [aid]: +t }; bewaar(); return; }
  const aw = e.target.closest("[data-aiwachtweg]");
  if (aw) { aiWachtEinde(aw.dataset.aiwachtweg); delete d().aiWacht?.[aw.dataset.aiwachtweg]; bewaar(); return; }
  const gs = e.target.closest("[data-gesloten]");
  if (gs) { zetGeslotenTerug(+gs.dataset.gesloten); return; }
  const di = e.target.closest("[data-deelin]");
  if (di) {                                             // langlopend project: direct een deelproject (tussendoel) erin maken
    const p = project(di.dataset.deelin);
    if (p) openEditor(null, { type: "project", looptijd: "kort", ouder: p.id, overzicht: p.overzicht, urgent: !!p.urgent, belangrijk: p.belangrijk ?? true });
    return;
  }
  const ait = e.target.closest("[data-aitaakin]");
  if (ait) {                                            // v189: AI-scherm, ＋ bij een projectkop: nieuwe AI-taak in dat project
    const p = project(ait.dataset.aitaakin); if (!p) return;
    // in een AI-project hoort een taak vanzelf bij de agent; anders de agent die in dit project het meest werkt
    const tel = {}; for (const x of [p, ...deelprojecten(p.id), ...takenVan(p.id), ...deelprojecten(p.id).flatMap(dp => takenVan(dp.id))]) { const a = isAi(x) && aiAgent(x); if (a) tel[a] = (tel[a] || 0) + 1; }
    const agent = Object.entries(tel).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
    openEditor(null, { project: p.id, overzicht: p.overzicht, urgent: !!p.urgent, belangrijk: p.belangrijk ?? true,
      ...(p.ai?.aan || !agent ? {} : { ai: { aan: true, agent, ...ikDoor(), status: "open", deeltaken: [], log: [], chat: [] } }) });
    return;
  }
  const ti = e.target.closest("[data-taakin]");
  if (ti) {                                             // Taken per project: direct een taak in dit (deel)project toevoegen
    const p = project(ti.dataset.taakin);
    if (p) openEditor(null, { project: p.id, overzicht: p.overzicht, urgent: !!p.urgent, belangrijk: p.belangrijk ?? true });
    return;
  }
  const wk = e.target.closest("[data-wketen],[data-wsoort]");
  if (wk) {                                             // winkel bij een locatie: welke supermarkten en soorten winkels er zitten
    const l = locatie(wk.closest("[data-loc]")?.dataset.loc); if (!l) return;
    const veld = wk.dataset.wketen ? "ketens" : "soorten", w = wk.dataset.wketen || wk.dataset.wsoort, set = new Set(l[veld] || []);
    set.has(w) ? set.delete(w) : set.add(w); l[veld] = [...set]; winkelOpen.add(l.id); bewaar(); return;
  }
  const ek = e.target.closest("[data-emoji]");
  if (ek) {
    const orij = ek.closest("[data-ov]"), mrij = ek.closest("[data-map]"), lrij = ek.closest("[data-loc]");
    const x = orij ? overzicht(orij.dataset.ov) : mrij ? map(mrij.dataset.map) : lrij ? locatie(lrij.dataset.loc) : null;
    if (x) kiesEmoji(ek, { naam: x.naam, soort: orij ? "lijst" : mrij ? "map" : "locatie", huidig: x.icoon }, (v) => { x.icoon = v; bewaar(); });
    return;
  }
  if (e.target.closest("[data-bookmarklet]")) { e.preventDefault(); alert("Sleep deze knop naar je bladwijzerbalk."); return; }
  const ins = e.target.closest("[data-inst]");
  if (ins) { openInst(ins.dataset.inst); return; }
  if (e.target.closest("a[href^='http']")) return;
  const tabLink = e.target.closest("[data-tab]");
  if (tabLink) { voorkeur.zet("instTab", tabLink.dataset.tab); }
  const kk = e.target.closest("[data-koppel],[data-nee],[data-ontkoppel],[data-afspraak]");
  if (kk) {
    const [aid, tid] = (kk.dataset.koppel || kk.dataset.nee || kk.dataset.ontkoppel || "").split("|"), a = afspraak(aid || kk.dataset.afspraak);
    if (kk.dataset.afspraak) openAfspraak(a);
    else if (kk.dataset.koppel) { koppelKoers(taak(tid), aid); bewaar(); }
    else if (kk.dataset.nee) { a.nee.push(tid); bewaar(); }
    else { a.taken = a.taken.filter(x => x !== tid); bewaar(); }
    return;
  }
  if (aiPlanKlik(e)) return;   // v232: planning van AI-taken
  const pa = e.target.closest("[data-projlive],[data-projgoed]");
  if (pa) { projectAlles(pa.dataset.projlive ? "live" : "goed", project(pa.dataset.projlive || pa.dataset.projgoed)); return; }
  const ail = e.target.closest("[data-ailive]");
  if (ail) {
    const x = aiItem(ail.dataset.ailive, ail.dataset.aitype); if (!x) return;
    if (!confirm(`„${x.titel}” live zetten? ${agentNaam(aiAgent(x))} krijgt een seintje, zet het live en meldt waar het staat. Daarna keur je het goed.`)) return;
    if (aiStuur(x, "🚀 Zet het live — akkoord.")) { toast(`🚀 ${agentNaam(aiAgent(x))} zet „${x.titel}” live`); render(); }
    return;
  }
  const agl = e.target.closest("[data-aigoedlive]");
  if (agl) { aiGoedLiveKlik(aiItem(agl.dataset.aigoedlive, agl.dataset.aitype)); return; }
  const apr = e.target.closest("[data-aipromoot]");
  if (apr) { aiPromootVenster(aiItem(apr.dataset.aipromoot, apr.dataset.aitype)); return; }
  const vjk = e.target.closest("[data-voorjouklaar]");
  if (vjk) { voorJouKlaar(vjk); return; }
  const vjr = e.target.closest("[data-voorjoureageer]");
  if (vjr) { const k = vjr.dataset.voorjoureageer; vjOpen.add(k); render(); setTimeout(() => [...document.querySelectorAll("textarea[data-voorjoutekst]")].find(t => t.dataset.voorjoutekst === k)?.focus(), 0); return; }
  const vjs = e.target.closest("[data-voorjoustuur]");
  if (vjs) {
    const k = vjs.dataset.voorjoustuur, veld = vjs.closest(".aiinvoer")?.querySelector("textarea"), r = voorJouStuur(k, veld?.value);
    if (r) { vjOpen.delete(k); toast(`💬 Verstuurd naar ${agentNaam(aiAgent(r.dr))}; het antwoord komt bij „${voorJouTitel(r.i.titel)}”`); render(); } else veld?.focus();
    return;
  }
  const aig = e.target.closest("[data-aigelezen]");
  if (aig) { aiZetGelezen(aiItem(aig.dataset.aigelezen, aig.dataset.aitype)); render(); return; }
  const aia = e.target.closest("[data-aiantwoordstuur]");
  if (aia) {
    const x = aiItem(aia.dataset.aiantwoordstuur, aia.dataset.aitype), veld = aia.closest(".aiinvoer")?.querySelector("textarea");
    const hoe = aiBericht(x, veld?.value);
    // v252: verstuurd = veld leeg en toetsenbord weg (op een iPhone bleef de cursor anders in het veld staan, met de verstuurde tekst)
    if (hoe) { if (veld) { veld.value = ""; veld.blur(); } toast(hoe === "terug" ? `↩ „${x.titel}” teruggestuurd naar ${agentNaam(aiAgent(x))} met je bericht` : `Antwoord verstuurd naar ${agentNaam(aiAgent(x))}`); render(); } else veld?.focus();
    return;
  }
  const aik = e.target.closest("[data-aigoed],[data-aiterug],[data-aiopen]");
  if (aik) {
    e.preventDefault();
    const x = aiItem(aik.dataset.aigoed || aik.dataset.aiterug || aik.dataset.aiopen, aik.dataset.aitype);
    if (aik.dataset.aigoed) aiGoedkeuren(x); else if (aik.dataset.aiterug) aiTerug(x); else if (x) openEditor(x);
    return;
  }
  const vink = e.target.closest(".vink");
  const pl = e.target.closest("[data-plan]");
  if (pl) { planTaak(pl.dataset.ptype === "project" ? project(pl.dataset.plan) : taak(pl.dataset.plan)); return; }
  const el = e.target.closest("[data-actie]");
  if (vink) {
    const rij = vink.closest("[data-id]"); const t = rij.dataset.type === "project" ? project(rij.dataset.id) : taak(rij.dataset.id);
    if (t.status === "klaar") heropenMeld(t); else vraagAfronden(t);
    return;
  }
  if (el && el.tagName !== "FORM" && el.tagName !== "DIV" || (el?.tagName === "DIV" && e.target.closest("button[data-w]"))) {
    const a = el.dataset.actie, w = e.target.closest("[data-w]")?.dataset.w;
    if (a === "leeg") {
      if (!confirm(`Alles wissen en opnieuw beginnen, alsof je nieuw bent?

Weg gaan: lijsten, mappen, taken, projecten, planning, koersafspraken, kleuren en koppelingen${ingelogd() ? " — voor al je gekoppelde accounts en apparaten" : ""}.
Blijven: gedeelde lijsten van anderen${ingelogd() ? ", en welke accounts bij dit Tijdkompas horen" : ""}. Wat in Google of Outlook staat blijft daar staan; alleen de blokken die Tijdkompas in je agenda had gezet worden weggehaald.`)) return;
      el.disabled = true; toast("Bezig met wissen…");
      try { if (verbindingen().length) { d().planning = []; await zetNaarAgendas(); } } catch {}   // ingeplande blokken uit je agenda halen
      for (const v of alleVerbindingen()) { try { await ontkoppel(v); } catch {} }
      d().overzichten.forEach(o => lijstWeg(o.id)); opslag.wis();
      actief = null; for (const k of ["actief", "instTab"]) voorkeur.zet(k, null);
      zetThema(); toast("Alles gewist — je begint opnieuw"); location.hash = "#vandaag"; render();
    }
    else if (a === "demo") { if (confirm("Huidige gegevens vervangen door voorbeelddata?")) opslag.demo(); }
    else if (a === "cookies") cookieVenster();
    else if (a === "cookieFunctie" && w) { if (vraagCookies(w)) render(); }   // v228: via "Dit kan nu niet …"; mag het al, dan alleen bijwerken
    else if (a === "lokaalOverzetten") lokaalVraag();
    else if (a === "nieuwProject") { if (!eersteLijst()) openEditor(null, { type: "project" }, { naNieuw: huidige() === "taken" ? toonProjectenInTaken : null }); }
    else if (a === "nieuweAfspraak") openAfspraak();
    else if (a === "koersRapport") koersRapport();
    else if (a === "matrixToon" && w) { voorkeur.zet("matrixToon", w); render(); }
    else if (a === "matrixSoort" && w) { voorkeur.zet("matrixSoort", w); render(); }
    else if (a === "thema" && w) { voorkeur.zet("thema", w); zetThema(); render(); }
    else if (a === "themaKies" && w) { d().instellingen.thema = w; voorkeur.zet("thema", w); bewaar(); zetThema(); }
    else if (a === "roosterBij" || a === "roosterWeg") roosterKlik(el, a);
    else if (a === "stdDag") stdDagKlik(el);
    else if (a?.startsWith("feed")) feedActie(a, el);
    else if (["aiBij", "aiKopieLink", "aiKopieOpdracht", "aiTest", "aiNieuw", "aiIntrekken", "aiSeinTest", "aiAutoGemini", "aiAutoNu", "aiAutoUit"].includes(a)) aiToegangActie(a, el);
    else if (a === "herplanAlles") { const r = planAutomatisch(actieveOverzichten()); laatsteWaarschuwingen = r.waarschuwingen; bewaar(); toast(`${r.blokken} blokken ingepland`); }
    else if (a === "herplanWis") { zetHerplan([]); render(); }
    else if (a === "verborgenWeg") { d().verborgen = {}; d().rolKeuzes = {}; d().herinneringen = {}; bewaar(); toast("Alles telt weer zoals de agenda zegt"); }
    else if (a === "famToggle" && w) { const l = famUit(); voorkeur.zet("famUit", l.includes(w) ? l.filter(x => x !== w) : [...l, w]); render(); }
    else if (a === "buiten") { const c = laatsteBuiten[+w]; if (c) buitenVenster(c); }
    else if (a === "botsing") { const c = laatsteBotsingen[+w]; if (c) botsingVenster(c); }
    else if (a === "werkweek") openWeek(w || "");
    else if (a === "week") { weekVerschuiving = w === "0" ? 0 : weekVerschuiving + +w; render(); }
    else if (a === "vdDag") { vdVerschuif = w === "0" ? 0 : vdVerschuif + +w; vdScroll = null; render(); }
    else if (a === "plan") {
      const r = planAutomatisch(actieveOverzichten()); laatsteWaarschuwingen = r.waarschuwingen; bewaar();
      toast(`${r.blokken} blokken ingepland${r.waarschuwingen.length ? " · " + r.waarschuwingen.length + " waarschuwing(en)" : ""}`);
    }
    else if (a === "tussendoel") { const o = project(w); if (o) openEditor(null, { type: "project", looptijd: "kort", ouder: o.id, overzicht: o.overzicht, urgent: false, belangrijk: true }); }
    else if (a === "naarVoren") {
      const voor = d().planning.map(b => ({ ...b }));
      const r = trekAllesNaarVoren(actieveOverzichten());
      bewaar(); agendaBij(r.gewijzigd);
      const n = new Set(r.verschoven.map(v => v.blok.item)).size;
      toast(n ? `⏪ ${n} ${n === 1 ? "taak" : "taken"} naar voren gehaald` : "Alles staat al zo vroeg als kan", n ? { label: "Ongedaan maken", f: () => {
        d().planning = voor; werkGeplandBij(d().overzichten.map(o => o.id)); bewaar(); agendaBij(r.gewijzigd); toast("Teruggezet zoals het was"); } } : undefined);
    }
    else if (a === "planDag" && w) planDagActie(w);
    else if (a === "planWeek") planWeekActie(w || vandaagStr());
    else if (a === "weekplanLater") { voorkeur.zet("weekplanGezien", maandagStr(vandaagStr())); render(); }
    else if (a === "wisReserveringen") wisReserveringen();
    else if (a === "wisPlanning") { if (confirm("Alle toekomstige, niet-vastgezette blokken wissen?")) { const nu = new Date(); d().planning = d().planning.filter(b => b.vast || new Date(b.eind) <= nu); werkGeplandBij(d().overzichten.map(o => o.id)); laatsteWaarschuwingen = []; bewaar(); } }
    else if (a === "exportIcs") {
      const bl = d().planning.filter(b => new Date(b.eind) > new Date() && actieveOverzichten().includes(b.overzicht));
      download("tijdkompas-planning.ics", maakIcs(bl), "text/calendar");
      toast("Open het .ics-bestand of importeer het in Google Agenda / Outlook");
    }
    else if (a === "importIcs") {
      const bestanden = await kiesBestand(".ics,text/calendar"); if (!bestanden.length) return;
      let n = 0, herh = 0;
      for (const b of bestanden) {
        d().bezet = d().bezet.filter(x => x.bron !== b.naam);
        const ev = leesIcs(b.tekst, b.naam); n += ev.length; herh += ev.filter(x => x.herhalend).length;
        d().bezet.push(...ev);
      }
      bewaar(); toast(`${n} afspraken geïmporteerd${herh ? ` (${herh} herhalende: alleen eerste keer)` : ""}`);
    }
    else if (a === "wisBezet") { e.preventDefault(); d().bezet = d().bezet.filter(b => verbindingVanBron(b.bron)); bewaar(); }
    else if (a === "updateBij") updateBijwerken();
    else if (a === "updateZoek") { el.disabled = true; await controleerUpdate({ zoek: true }); toonVersie(); toast(updateStaat.aanbod?.aanbieden ? `${kortV(updateStaat.aanbod.naar)} staat klaar` : "Geen update beschikbaar"); render(); }
    else if (a === "updateWat") { const x = await leesVersies(); const w = $("#updateWat"); if (w) w.innerHTML = wijzigingenHtml(wijzigingenTussen(x, updateStaat.stand?.gekozen, updateStaat.aanbod?.naar)); }
    else if (a === "exportJson") download(`tijdkompas-backup-${vandaagStr()}.json`, JSON.stringify(d(), null, 1), "application/json");
    else if (a === "dubbelOpruimen") await dubbelOpruimen();
    else if (a === "herstelProjecten") {
      const [b] = await kiesBestand(".json,application/json"); if (!b) return;
      let x; try { x = JSON.parse(b.tekst); if (!Array.isArray(x.taken) || !Array.isArray(x.projecten)) throw 0; } catch { toast("Dit is geen geldige Tijdkompas-back-up"); return; }
      herstelProjecten(x, b.naam || "de back-up");
    }
    else if (a === "herstelpunt") {
      const p = (await herstelpunten()).find(h => String(h.t) === el.dataset.w); if (!p) return;
      if (el.dataset.soort === "download") download(`tijdkompas-herstelpunt-${new Date(p.t).toISOString().slice(0, 16).replace(":", "")}.json`, JSON.stringify(p.data, null, 1), "application/json");
      else if (el.dataset.soort === "alles") {
        const wanneer = new Date(p.t).toLocaleString("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
        if (!confirm(`Alles terugzetten naar ${wanneer}?\n\nDan heb je weer ${p.p} projecten en ${p.n} taken, zoals op dat moment. Wat er daarna bij kwam (ook dubbel binnengehaalde taken) verdwijnt.\n\nVoor de zekerheid wordt eerst een herstelpunt van de huidige stand gemaakt.`)) return;
        doeTakenSync.bezig = true;
        try { await maakHerstelpunt("vóór terugzetten naar " + wanneer); opslag.vervang(structuredClone(p.data)); toast(`⏪ Teruggezet naar ${wanneer}: ${p.p} projecten, ${p.n} taken`); render(); }
        finally { setTimeout(() => { doeTakenSync.bezig = false; }, 60e3); }   // de takenlijst-koppeling pas na een minuut weer laten afstemmen
      }
      else herstelProjecten(p.data, "het herstelpunt van " + new Date(p.t).toLocaleString("nl-NL"));
    }
    else if (a === "importJson") {
      const [b] = await kiesBestand(".json,application/json"); if (!b) return;
      try { const x = JSON.parse(b.tekst); if (!Array.isArray(x.taken)) throw 0; if (confirm("Huidige gegevens vervangen door deze back-up?")) { opslag.vervang(x); toast("Back-up teruggezet"); } }
      catch { toast("Dit is geen geldige Tijdkompas-back-up"); }
    }
    else if (a === "ovBij") nieuweLijst();
    else if (a === "mensBij") {
      const o = overzicht(el.closest("[data-ov]").dataset.ov), n = prompt(`Naam van iemand zonder Tijdkompas (bv. een collega) voor „${o.naam}”:`, "")?.trim();
      if (n && (o.mensen || []).length >= GRENS.mensen && !(o.mensen || []).includes(n)) toast(`Hooguit ${GRENS.mensen} mensen zonder Tijdkompas per lijst`);
      else if (n && !(o.mensen || []).includes(n)) { o.mensen = [...(o.mensen || []), n]; bewaar(); }
    }
    else if (a === "mensWeg") {
      const o = overzicht(el.closest("[data-ov]").dataset.ov), n = d().taken.filter(t => t.overzicht === o.id && wie(t).includes("~" + w)).length;
      if (confirm(`${w} weghalen uit „${o.naam}”?${n ? `\n${n} taken van ${w} gaan dan naar de hele groep.` : ""}`)) {
        o.mensen = (o.mensen || []).filter(x => x !== w);
        d().taken.forEach(t => { if (t.overzicht === o.id && wie(t).includes("~" + w)) t.wie = wie(t).filter(x => x !== "~" + w); });
        bewaar();
      }
    }
    else if (a === "instTab" && w) { e.preventDefault(); voorkeur.zet("instTab", w); render(); window.scrollTo(0, 0); }
    else if (a.startsWith("afgerond") && a !== "afgerondKopie") {
      const f = voorkeur.lees("afgerondFilter", { soort: "week", stap: 0, keus: {} });
      if (a === "afgerondSoort" && w) { f.soort = w; f.stap = 0; }
      else if (a === "afgerondStap") f.stap = w === "0" ? 0 : Math.min(0, f.stap + (+w || 0));
      else if (a === "afgerondKeus" && w) { const nu = el.getAttribute("aria-pressed") === "true"; f.keus = { ...f.keus, [w]: !nu }; }
      voorkeur.zet("afgerondFilter", f); render();
    }
    else if (a === "afgerondKopie") { try { await navigator.clipboard.writeText(afgerondTekst()); toast("Gekopieerd — plak het in je verslag of mail"); } catch { toast("Kopiëren lukte niet"); } }
    else if (a === "modus" && w) {
      const o = overzicht(el.closest("[data-ov]").dataset.ov); o.modus = w;
      if (w === "vast" && !o.tijden?.length) o.tijden = [{ dagen: [1, 2, 3, 4, 5], van: "09:00", tot: "17:00", locatie: o.locatie || "" }];
      bewaar();
    }
    else if (a === "agendaAfspraak") { const t = new Date(); t.setMinutes(0, 0, 0); t.setHours(t.getHours() + 1); nieuweAfspraak(t); }
    else if (a === "verborgenLijst") verborgenVenster();
    else if (a === "toonVerborgen") { voorkeur.zet("toonVerborgen", !voorkeur.lees("toonVerborgen", false)); render(); }
    else if (a === "reisNuAgenda") { toast("Reistijden naar je agenda…"); zetReisNaarAgendas().then(r => { meldReis(r); render(); }).catch(e => toast("⚠️ " + e.message)); }
    else if (a === "reisUitAgenda") { d().instellingen.reisNaarAgenda = false; bewaar(); haalReisUitAgendas().then(r => { toast(r.fouten.length ? r.fouten[0] : `${r.weg} reistijden uit je agenda gehaald (en het wegschrijven staat uit)`); render(); }); }
    else if (a === "routesWis") { wisRoutes(); toast("Reistijden worden opnieuw berekend"); render(); }
    else if (a === "locBij") { d().locaties.push({ id: uid(), naam: "Nieuwe locatie", icoon: "📍", reistijd: 15, adres: "" }); bewaar(); }
    else if (a === "locWeg") {
      const id = el.closest("[data-loc]").dataset.loc, l = locatie(id);
      const n = [...d().taken, ...d().projecten, ...d().overzichten].filter(x => x.locatie === id).length + d().overzichten.reduce((s, o) => s + (o.tijden || []).filter(t => t.locatie === id).length, 0);
      if (confirm(`Locatie „${l.naam}” verwijderen?${n ? `\nDie wordt nog ${n}× gebruikt; daar wordt het „geen vaste plek”.` : ""}`)) {
        [...d().taken, ...d().projecten, ...d().overzichten].forEach(x => { if (x.locatie === id) x.locatie = ""; });
        d().overzichten.forEach(o => (o.tijden || []).forEach(t => { if (t.locatie === id) t.locatie = ""; }));
        d().locaties = d().locaties.filter(x => x !== l); bewaar();
      }
    }
    else if (["login", "koppelAccount", "uitloggen", "inlogBij", "inlogWeg", "mailLink", "mailKoppel", "koppelVraag", "koppelGebruik", "koppelJa", "koppelNee", "koppelStop", "mailBevestig", "mailBevestigd"].includes(a)) accountActie(a, w);
    else if (a === "accepteer") { accepteer(w).then(() => toast("Je doet nu mee met deze lijst")).catch(e => toast(e.message)); }
    else if (a === "weiger") { weiger(w).catch(e => toast(e.message)); }
    else if (a === "lidWeg") {
      const dd = deelDoel(el), o = dd.x;
      if (confirm(`${o.ledenInfo?.[w]?.naam || "Dit lid"} uit „${o.naam}” halen?${dd.isMap ? "\nOok uit alles in deze map." : ""}`)) {
        for (const x of deelBereik(dd)) { x.leden = (x.leden || []).filter(y => y !== w); if (x.ledenInfo) delete x.ledenInfo[w]; }
        bewaar();
      }
    }
    else if (a === "uitnodigingWeg") { for (const x of deelBereik(deelDoel(el))) x.uitgenodigd = (x.uitgenodigd || []).filter(y => y !== w); bewaar(); }
    else if (a === "nieuwIn") nieuweLijst({ map: el.closest("[data-map]").dataset.map });
    else if (a === "verdeling" && w) { overzicht(el.closest("[data-ov]").dataset.ov).verdeling = w; bewaar(); }
    else if (a === "mapWeg") {
      const m = map(el.closest("[data-map]").dataset.map), ouder = m.ouder || "", n = lijstenIn(m.id).length + submappen(m.id).length;
      const waar = ouder ? `de map „${map(ouder).naam}”` : "de hoofdmap";
      const anders = m.eigenaar && sessie.ik && !isIk(m.eigenaar);
      if (!confirm(`${anders ? "Gedeelde map" : "Map"} „${m.naam}” ${anders ? "verlaten" : "verwijderen"}?${n ? `\nWat erin staat (${n}) gaat naar ${waar}; er gaat niets verloren.` : ""}`)) return;
      lijstenIn(m.id).forEach(o => o.map = ouder); submappen(m.id).forEach(x => x.ouder = ouder);
      d().koers.forEach(k => { if (k.doel?.soort === "map" && k.doel.id === m.id) k.doel = ouder ? { soort: "map", id: ouder } : { soort: "", id: "" }; });
      d().mappen = d().mappen.filter(x => x !== m); bewaar();
    }
    else if (a === "koppelGoogle") doeKoppel("google", w || "agenda+taken", null, el.dataset.email || "");
    else if (a === "welkomKoppel") doeKoppel(el.dataset.soort === "ms" ? "ms" : "google", w || "agenda+taken", null, el.dataset.email || "");
    else if (a === "welkomWeg") { localStorage.setItem(WELKOMWEG, "1"); render(); }
    else if (a === "opslagKoppel") doeKoppel(el.dataset.soort === "ms" ? "ms" : "google", el.dataset.soort === "ms" ? "map" : "map+schijf", null, el.dataset.email || "");   // v228: vaste melding
    else if (a === "opslagCookies") { if (vraagCookies("opslag", () => naarEigenOpslag())) naarEigenOpslag(); }
    else if (a === "naarEigenOpslag") naarEigenOpslag();
    else if (a === "koppelMs") doeKoppel("ms", w || "agenda+taken", null, el.dataset.email || "");
    else if (a === "vernieuw") { const id = el.dataset.verbid || el.closest("[data-verb]")?.dataset.verb; doeVernieuw(alleVerbindingen().find(v => v.id === id)); }
    else if (a === "aiProj" && w) {   // v188: project op het AI-scherm aan/uit (gaat mee naar je andere apparaten)
      const uit = aiProjUit(); uit.has(w) ? uit.delete(w) : uit.add(w);
      d().instellingen = { ...(d().instellingen || {}), aiProjUit: [...uit].slice(0, 200) }; bewaar();
    }
    else if (a === "aiProjAlles") {   // v189: één knop — alles aan, of alles (wat nu in beeld kan komen) uit
      const alle = String(el.dataset.alle || "").split(" ").filter(Boolean);
      d().instellingen = { ...(d().instellingen || {}), aiProjUit: w === "uit" ? [...new Set([...aiProjUit(), ...alle])].slice(0, 200) : [] }; bewaar();
    }
    else if (a === "aiDemp" && w) { const x = taak(w) || project(w); if (x) { const nu = aiGedempt(x); aiDemp(x, !nu); toast(nu ? "🔔 Weer zichtbaar" : "🔇 Gedempt: hij komt terug als de agent iets nieuws stuurt, of via 'gedempte tonen'"); } }
    else if (a === "aiGedemptTonen") { voorkeur.zet("aiGedemptTonen", !!el.checked); render(); }
    else if (a === "blijvend") {
      const v = alleVerbindingen().find(x => x.id === el.closest("[data-verb]")?.dataset.verb); if (!v) return;
      const doe = () => maakBlijvend(v).then(() => { verlopenSessies.delete(v.id); toast("🔒 Blijvend verbonden: je hoeft niet meer opnieuw te verbinden"); render(); })
        // v187: venster dicht of tegengehouden is geen storing (geen ⚠️-melding/fouttaak), maar uitleg met 'Opnieuw' (een nieuwe klik mag een venster openen)
        .catch(e => cookieFout(e, "google", doe) || (e?.venster ? toast("🔒 Blijvend verbinden: " + e.message, { label: "Opnieuw proberen", f: doe }) : toast("⚠️ Blijvend verbinden lukte niet: " + (e?.message || e))));
      if (koppelCookies("koppel-google", "google", doe)) doe();   // v228
    }
    else if (a === "ontkoppel") {
      const v = alleVerbindingen().find(x => x.id === el.closest("[data-verb]").dataset.verb);
      if (confirm(`Agenda en takenlijsten van ${v.email} ontkoppelen?\nAfspraken uit dit account worden niet meer meegenomen. Taken blijven aan beide kanten staan, ze worden alleen niet meer bijgewerkt.`)) {
        for (const k of Object.keys(d().takenlijsten || {})) if (k.startsWith(v.id + "|")) { koppelTakenlijst(k, ""); delete d().takenlijsten[k]; }
        if (heeft(v, "agenda")) await zonderDoel(v, "agenda");
        const nu = alleVerbindingen().find(x => x.id === v.id); if (nu && heeft(nu, "taken")) await zonderDoel(nu, "taken");
        d().bezet = d().bezet.filter(b => !String(b.bron).startsWith(v.id + "|")); bewaar(); toast("Ontkoppeld"); render();
      }
    }
    else if (a === "schilLijstMaak") {
      const id = el.closest(".schilnieuw")?.querySelector("select")?.value; if (!id) return;
      el.disabled = true;
      try { await maakSchilLijst(id); toast(`„${overzicht(id)?.naam}” is nu een schil-lijst: alles staat in je map en is gecontroleerd ✓`); }
      catch (e) { toast("Schil-lijst maken lukte niet: " + (e.message || e)); }
      render();
    }
    else if (a === "oudeTakenWeg" || a === "oudeTakenLaten") {
      const k = el.closest("[data-oudk]")?.dataset.oudk, x = verhuisdeLijsten().find(y => y.k === k); if (!x) return;
      const dienst = x.soort === "ms" ? "To Do" : "Google Taken";
      if (a === "oudeTakenLaten") { oudeTakenLaten(k); toast(`De taken blijven in ${dienst} „${x.naam}” staan`); render(); return; }
      if (!confirm(`De ${x.n} verhuisde ${x.n === 1 ? "taak" : "taken"} weghalen uit ${dienst} „${x.naam}”${x.account ? ` (${x.account})` : ""}?\n\nIn Tijdkompas verandert niets: daar staan ze met alles erop en eraan, en ze staan al in de nieuwe takenlijst. Alleen die taken gaan weg in ${dienst}; andere taken in die lijst blijven staan.${x.soort === "ms" ? "" : "\nLet op: Google Taken heeft geen prullenbak."}`)) return;
      el.disabled = true;
      try { const r = await oudeTakenWeghalen(k); toast(r.rest ? `${r.n} weggehaald, ${r.rest} nog niet (probeer het straks opnieuw)` : `✓ ${r.n} ${r.n === 1 ? "taak" : "taken"} weggehaald uit ${dienst} „${x.naam}”`); }
      catch (e) { toast("Weghalen lukte niet: " + (e.message || e)); }
      render();
    }
    else if (a === "schilLijstStop") {
      const id = el.closest("[data-lijst]").dataset.lijst;
      if (confirm(`„${overzicht(id)?.naam || "Deze lijst"}” geen schil-lijst meer?\nDe lijst blijft gewoon in Tijdkompas en in de cloud staan, met alle taken. Alleen het bestand in je map wordt bijgewerkt.`)) {
        try { await stopSchilLijst(id); toast("Gestopt"); } catch (e) { toast("Stoppen lukte niet: " + (e.message || e)); }
        render();
      }
    }
    else if (a?.startsWith("kluis")) { await kluisActie(a, el); render(); }
    else if (a?.startsWith("profiel")) { await profielActie(a, el); render(); }
    else if (["bronAan", "bronUit", "bronNu", "bronOvernemen"].includes(a)) await bronActie(a, el);
    else if (a === "schilMapTerug") {
      const v = schilVerbindingen().find(x => x.id === el.dataset.verb); if (!v) return;
      el.disabled = true;
      try { await mapTerugUitPrullenbak(v); toast("♻️ Je oude map Tijdkompas staat terug; de twee mappen worden samengevoegd"); } catch (e) { toast(`⚠️ Terugzetten lukte niet: ${e.message || e}`); }
      render();
    }
    else if (a === "volledigNu") { el.disabled = true; await volledigControleren(); const st = Object.values(volledig.stand)[0]; toast(st ? volledigSamenvatting(st).slice(0, 300) : "Nog niets te controleren"); render(); }
    else if (a === "bestandenNaarMap") { el.disabled = true; workerKanVergeet(); await bestandenBijwerken({ handmatig: true }); toast(bestandenSamenvatting()); render(); }
    else if (a === "schilToestemming") await toestemmingGeven(alleVerbindingen().find(x => x.id === el.dataset.verb), el.dataset.w || "map");   // v220
    else if (a === "bestandenOpruimen") {
      const p = opruimenMag(); if (!p.mag) { toast(p.waarom); return; }   // v223: op live nooit (zie opruimenMag)
      const n = telBestanden().opruimbaar;
      if (!confirm(`De kopieën bij Tijdkompas van ${n} ${n === 1 ? "bestand" : "bestanden"} weghalen?\n\nZe staan gecontroleerd in je eigen map (submap Bestanden). Tijdkompas leest elk bestand daar eerst nog een keer en vergelijkt het; klopt iets niet, dan blijft die kopie staan.\n\nLet op: gooi je daarna je map of een bestand weg, dan heeft Tijdkompas geen reservekopie. Haal het dan terug uit je prullenbak.\nBestanden in gedeelde lijsten en bij taken voor een AI-agent blijven ook bij Tijdkompas staan.`)) return;
      el.disabled = true;
      try { const r = await kopieenOpruimen(); toast(`${r.weg} ${r.weg === 1 ? "kopie" : "kopieën"} bij Tijdkompas weggehaald${r.overgeslagen ? `; ${r.overgeslagen} bleven staan (niet te controleren)` : ""}`); }
      catch (e) { toast(`⚠️ ${e.message || e}`); }
      render();
    }
    else if (a === "opslagKlaar") {   // v230: map aanmaken opnieuw proberen (melding bovenin)
      const v = alleVerbindingen().find(x => x.id === el.dataset.verbid);
      if (v && await mapAanmaken(v)) kopieerAlles({ altijd: true }).catch(() => {});
    }
    else if (a === "schilNu") {
      el.disabled = true;
      const voor = Object.fromEntries(schrijfMappen().map(v => [v.id, schil.stand[v.id]?.t || ""]));
      await kopieerAlles({ altijd: true }); await stemAllesAf();
      const f = Object.values(schil.fout)[0] || Object.values(schilLijst.fout)[0];
      // v230: geen "gelukt" als de kopie stil oversloeg (nog niet alles geladen, een laadfout, of geen map om naar te schrijven)
      const nieuw = schrijfMappen().some(v => schil.stand[v.id]?.t && schil.stand[v.id].t !== voor[v.id]);
      toast(f ? `Kopie niet (helemaal) gelukt: ${f}` : nieuw ? "Kopie gemaakt en gecontroleerd ✓"
        : !schrijfMappen().length ? "Er is op dit apparaat geen map om naar te kopiëren (staat je hoofdopslag bij een ander account?)"
        : "Nog niet gekopieerd: Tijdkompas wacht tot al je lijsten zonder fouten geladen zijn; daarna gaat het vanzelf.");
      render();
    }
    else if (a === "schilUit") {
      const v = alleVerbindingen().find(x => x.id === el.closest("[data-verb]").dataset.verb);
      if (v && confirm(`Stoppen met kopiëren naar ${v.email}?\nDe map Tijdkompas en de bestanden erin blijven gewoon staan; je kunt ze zelf weggooien.`)) { await zonderDoel(v, "map"); toast("Kopiëren gestopt"); render(); }
    }
    else if (a === "schijfWeg") {
      const v = schijfVerbindingen().find(x => x.id === el.closest("[data-verb]").dataset.verb);
      const n = d().overzichten.filter(o => o.opslag === v.id);
      if (n.length) { toast(`Zet eerst ${n.map(o => "„" + o.naam + "”").join(", ")} op een andere opslag (Instellingen → Lijsten)`); return; }
      if (confirm(`${naamVan(v.id)} ontkoppelen?`)) { await zonderDoel(v, "schijf"); toast("Ontkoppeld"); render(); }
    }
    else if (a === "ophalen") { el.disabled = true; await doeOphalen(); render(); }
    else if (a === "eersteLijst") nieuweLijst();
    else if (a === "linkWeg") {
      const id = el.closest("[data-link]").dataset.link, l = d().agendaLinks.find(x => x.id === id);
      if (confirm(`Agenda „${l.naam}” weghalen uit Tijdkompas? In Outlook verandert niets.`)) {
        d().agendaLinks = d().agendaLinks.filter(x => x !== l); d().bezet = d().bezet.filter(e => e.bron !== linkBron(l)); delete d().agendas[linkBron(l)]; bewaar();
      }
    }
    else if (a === "takenOphalen") { el.disabled = true; await doeTakenSync(false); }
    else if (a === "takenHerstel") { if (confirm("Koppelingen met je takenlijst herstellen?\n\nTaken die hun koppeling met Google Taken / To Do kwijt zijn, worden op titel opnieuw gekoppeld; dubbel binnengekomen taken worden samengevoegd (niets gaat verloren; er wordt eerst een herstelpunt gemaakt).")) { el.disabled = true; await doeTakenSync(false, { herstel: true }); } }
    else if (a === "takenWeg") {
      const v = takenVerbindingen().find(x => x.id === el.closest("[data-verb]").dataset.verb);
      if (confirm(`Takenlijsten van ${v.email} ontkoppelen?\nDe taken blijven aan beide kanten staan, ze worden alleen niet meer bijgewerkt.`)) {
        for (const k of Object.keys(d().takenlijsten || {})) if (k.startsWith(v.id + "|")) { koppelTakenlijst(k, ""); delete d().takenlijsten[k]; }
        await zonderDoel(v, "taken"); bewaar(); toast("Ontkoppeld"); render();
      }
    }
    else if (a === "naarAgenda") { el.disabled = true; await doeNaarAgenda(); }
    else if (a === "ovWeg") {
      const o = overzicht(el.closest("[data-ov]").dataset.ov);
      if (o.eigenaar && sessie.ik && !isIk(o.eigenaar)) {      // andermans lijst: verlaten (taken blijven voor de anderen)
        if (confirm(`De gedeelde lijst „${o.naam}” verlaten? De taken blijven bestaan voor de andere leden.`)) {
          d().overzichten = d().overzichten.filter(x => x !== o);
          d().taken = d().taken.filter(t => t.overzicht !== o.id); d().projecten = d().projecten.filter(p => p.overzicht !== o.id);
          d().planning = d().planning.filter(b => b.overzicht !== o.id); bewaar(); toast("Lijst verlaten");
        }
        return;
      }
      lijstVerwijderen(o);
    }
    else if (a === "ovDelen") {
      const dd = deelDoel(el), o = dd.x;
      if (!ingelogd()) { toast("Log eerst in om te delen"); $("#accountKnop").click(); return; }
      if (o.opslag) { toast("Deze lijst staat in je eigen schijf. Zet hem eerst op „Tijdkompas-cloud” om te delen."); return; }
      const m = prompt(`${dd.isMap ? "Map" : "Lijst"} „${o.naam}” delen met (e-mailadres van hun Google- of Microsoft-account):${dd.isMap ? "\nAlles in deze map gaat mee, ook wat je er later in zet." : ""}`, "");
      if (m && /^\S+@\S+\.\S+$/.test(m.trim())) {
        const mail = m.trim().toLowerCase(), overgeslagen = [];
        const vol = deelBereik(dd).filter(x => !x.opslag && !(x.uitgenodigd || []).includes(mail) && (x.uitgenodigd || []).length >= GRENS.uitgenodigd);
        if (vol.length) { toast(`Er staan al ${GRENS.uitgenodigd} uitnodigingen open bij „${vol[0].naam}”. Haal er eerst een paar weg.`); return; }
        for (const x of deelBereik(dd)) { if (x.opslag) { overgeslagen.push(x.naam); continue; } x.uitgenodigd = [...new Set([...(x.uitgenodigd || []), mail])]; }
        bewaar();
        toast(`Uitgenodigd — ${m.trim()} ziet de uitnodiging zodra die inlogt op ${location.host + location.pathname}${overgeslagen.length ? `. Niet gedeeld (staat in je eigen schijf): ${overgeslagen.join(", ")}` : ""}`);
      } else if (m) toast("Dat lijkt geen e-mailadres");
    }
    return;
  }
  const rtw = e.target.closest("[data-rtweg]");
  if (rtw) { reistijdWeg(rtw.dataset.rtweg); toast("Vergeten — wordt opnieuw berekend"); return; }
  const rw = e.target.closest("[data-regelweg]");
  if (rw) { d().afspraakRegels = (d().afspraakRegels || []).filter(r => r.id !== rw.dataset.regelweg); bewaar(); return; }
  const evk = e.target.closest("[data-ev]");
  if (evk) { const ev = (evk.dataset.evfam ? familieAgenda().bezet : d().bezet).find(x => x.id === evk.dataset.ev); if (ev) afspraakVenster(ev); return; }
  const blok = e.target.closest("[data-blok]");
  if (blok) { openBlok(blok.dataset.blok); return; }
  const kol = e.target.closest(".wdag[data-dag]");
  if (kol && !e.target.closest("button, a, .wblok")) {
    const uh = +kol.dataset.uurh || UUR_H, v0 = kol.dataset.van ? +kol.dataset.van : UUR_VAN;   // v175: ook de ingezoomde dag op Vandaag
    const r = kol.getBoundingClientRect(), min = Math.max(0, Math.round(((e.clientY - r.top) / uh + v0) * 60 / 15) * 15);
    const start = new Date(kol.dataset.dag + "T00:00"); start.setMinutes(Math.min(min, 23 * 60));
    nieuweAfspraak(start); return;
  }
  const rij = e.target.closest("[data-id]");
  if (rij) { const it = rij.dataset.type === "project" ? project(rij.dataset.id) : taak(rij.dataset.id); if (it) openEditor(it); }
}
main.addEventListener("submit", async (e) => {
  if (e.target.dataset.actie === "linkBij") {
    e.preventDefault();
    const f = e.target, naam = f.querySelector("[name=naam]").value.trim(), url = f.querySelector("[name=url]").value.trim();
    if (!naam || !url) return;
    d().agendaLinks = [...(d().agendaLinks || []), { id: uid(), naam, url, kleur: "#4f8fd8" }]; bewaar();
    toast("Agenda ophalen…");
    const fouten = await verversLinks(); render();
    toast(fouten.length ? fouten[0] : `„${naam}” toegevoegd`);
    return;
  }
  if (e.target.dataset.actie !== "snel") return;
  e.preventDefault();
  const inv = e.target.t, t = verwerkSnel(inv.value);
  if (t) {
    const ks = koersSuggesties(t)[0];
    toast(`„${t.titel}” toegevoegd${t.project ? " aan " + project(t.project).titel : ""}${ks ? ` — hoort dit bij koersafspraak „${ks.titel}”?` : ""}`,
      [kwadrant(t) === "doen" ? null : { label: "📅 Inplannen", f: () => planTaak(taak(t.id)) },
       ks ? { label: "🎯 Koppel", f: () => { koppelKoers(t, ks.id); bewaar(); toast("Gekoppeld aan „" + ks.titel + "”"); } } : null]);
    if (kwadrant(t) === "doen") naDoen(t, false); else setTimeout(() => $(".snel input")?.focus(), 0);
  }
});
function hoofdWijzig(e) {
  if (e.target.closest?.(".bspagina")) return;
  const fd = e.target.closest?.("[data-feed]");
  if (fd && (e.target.dataset.feedlijst || e.target.dataset.feedopt || e.target.dataset.feedveld)) {
    const f = feedVan(e.target); if (!f) return;
    if (e.target.dataset.feedlijst) { const id = e.target.dataset.feedlijst; f.lijsten = e.target.checked ? [...new Set([...(f.lijsten || []), id])] : (f.lijsten || []).filter(x => x !== id); }
    else if (e.target.dataset.feedopt) f[e.target.dataset.feedopt] = e.target.checked;
    else f.naam = e.target.value.trim().slice(0, 100) || "Tijdkompas";
    bewaar(); feedsBijwerken().then(render).catch(() => {}); return;
  }
  if (e.target.dataset?.aigedeeld) {
    const id = e.target.dataset.aigedeeld, nu = { ...(d().aiGedeeldOk || {}) };
    if (e.target.checked) nu[id] = true; else delete nu[id];
    d().aiGedeeldOk = nu; bewaar();
    toast(e.target.checked ? "Je AI-agenten mogen taken uit deze lijst krijgen (alleen wat jij ze geeft)" : "Je AI-agenten krijgen niets meer uit deze lijst");
    return;
  }
  const ad = e.target.closest?.("[data-aitoegang]");
  if (ad && e.target.dataset.aiveld) {
    const t = aiToegangVan(e.target); if (!t) return;
    if (e.target.dataset.aiveld === "aisleutel") {
      const sl = e.target.value.trim(), au = aiAutoInfo(t); if (!sl || !au) return;
      if (!/^[A-Za-z0-9_.-]{20,200}$/.test(sl)) { toast("Dat lijkt geen API-sleutel (alleen letters, cijfers, - en _)"); return; }
      seinVastleggen(t, aiAutoUrl(t, au.ai, sl)).then((r) => { bewaar(); aiBijwerken().then(render).catch(() => {}); toast(r === "overgang" ? "Sleutel opgeslagen (versleuteld zodra het doorgeefluik is bijgewerkt)" : "Sleutel opgeslagen (versleuteld)"); })
        .catch(err => toast(err.message || String(err)));
      return;
    }
    if (e.target.dataset.aiveld === "sein") {
      const v = e.target.value.trim();
      if (v && !/^https:\/\/[^\s<>"']{3,490}$/.test(v)) { toast("Een webhook-adres begint met https://"); return; }
      // eerst versleutelen; lukt dat niet, dan geen seintje opslaan (het vak toont weer het oude adres)
      seinVastleggen(t, v).then(() => { bewaar(); aiBijwerken().then(render).catch(() => {}); })
        .catch(err => { toast(err.message || String(err)); render(); });
      return;
    } else if (e.target.dataset.aiveld === "toegang") {
      const w = e.target.dataset.wat, l = new Set(t.toegang || []); e.target.checked ? l.add(w) : l.delete(w); t.toegang = [...l].slice(0, 20);
    } else if (e.target.dataset.aiveld === "toegangnieuw") {
      const nieuw = e.target.value.split(",").map(x => x.trim().slice(0, 60)).filter(Boolean); if (!nieuw.length) return;
      t.toegang = [...new Set([...(t.toegang || []), ...nieuw])].slice(0, 20); e.target.value = "";
    } else if (e.target.dataset.aiveld === "reactie") t.reactie = Math.max(2, Math.min(1440, Math.round(+e.target.value) || 5));
    else if (["wijze", "schema", "marge"].includes(e.target.dataset.aiveld)) {
      // v181: aanhaakwijze (eigen instelling; de agent kan hem ook zelf doorgeven, wat het laatst binnenkomt geldt)
      const D = d(), oud = D.aiAanhaak?.[t.aid] || {}, v = e.target.dataset.aiveld;
      const nieuw = { wijze: oud.wijze || "luisteraar", schema: oud.schema || "", ...(oud.marge != null ? { marge: oud.marge } : {}) };
      if (v === "wijze") nieuw.wijze = e.target.value === "momenten" ? "momenten" : "luisteraar";
      else if (v === "schema") nieuw.schema = e.target.value;
      else nieuw.marge = e.target.value;
      const a = veiligAanhaak(nieuw); if (!a) return;
      D.aiAanhaak = { ...(D.aiAanhaak || {}), [t.aid]: { ...a, door: "jij", t: new Date().toISOString() } };
      if (v === "schema" && a.fout) toast("Dit schema klopt niet: " + a.fout);
    }
    else t.naam = e.target.value.trim().slice(0, 100) || "AI";
    bewaar(); aiBijwerken().then(render).catch(() => {}); return;
  }
  if (e.target.dataset?.rveld && roosterWijzig(e)) return;
  if (e.target.dataset?.stdveld && stdWijzig(e)) return;
  if (e.target.matches?.("[data-linkkleur]")) {
    const l = d().agendaLinks.find(x => x.id === e.target.closest("[data-link]").dataset.link);
    l.kleur = e.target.value; if (d().agendas[linkBron(l)]) d().agendas[linkBron(l)].kleur = l.kleur; bewaar(); return;
  }
  if (e.target.matches?.("[data-tverhuis]")) { doeLijstVerhuizen(e.target.dataset.tverhuis, e.target.value); return; }
  if (e.target.matches?.("[data-tlijst],[data-tlijstvan]")) {
    let k, lijstId;
    if (e.target.dataset.tlijstvan !== undefined) {           // vanuit de lijst: kies de takenlijst
      lijstId = e.target.dataset.tlijstvan; k = e.target.value;
      if (!k) { const oud = takenlijstVan(lijstId); if (oud) koppelTakenlijst(oud, ""); render(); return; }
    } else {                                                  // vanuit de takenlijst: kies de lijst
      k = e.target.closest("[data-tl]").dataset.tl; lijstId = e.target.value;
      if (lijstId === "+nieuw") {
        const x = d().takenlijsten[k];
        lijstId = maakTakenLijst(x.naam, x.accountSoort);
      }
    }
    koppelTakenlijst(k, lijstId);
    if (lijstId) doeTakenSync(false); else render();
    return;
  }
  const loc = e.target.closest("[data-loc]"), ag = e.target.closest("[data-agenda]");
  if (loc && e.target.dataset.locveld) {
    const l = locatie(loc.dataset.loc), k = e.target.dataset.locveld;
    if (k === "soort") { l.soort = e.target.checked ? "winkel" : ""; if (l.soort) { l.ketens ||= []; l.soorten ||= []; l.bereik ||= "langs"; if (l.icoon === "📍") l.icoon = "🏪"; } }
    else l[k] = k === "reistijd" || k === "omweg" ? Math.max(0, Math.min(k === "omweg" ? 120 : 1e4, +e.target.value || 0)) : e.target.value;
    bewaar(); return;
  }
  if (ag && e.target.dataset.aveld) {
    const a = d().agendas[ag.dataset.agenda]; a[e.target.dataset.aveld] = e.target.value;
    if (e.target.dataset.aveld === "soort") a.lijst = "";
    bewaar();
    if (e.target.dataset.aveld === "soort" && verbindingVanBron(ag.dataset.agenda)) doeOphalen(true).then(render);
    return;
  }
  const mr = e.target.closest("[data-map]");
  if (mr && e.target.dataset.mveld) {
    const m = map(mr.dataset.map), veld = e.target.dataset.mveld, oud = m.ouder;
    m[veld] = e.target.value;
    if (veld === "ouder") verhuisd(m, e.target.value, oud);
    bewaar(); return;
  }
  const ov0 = e.target.closest("[data-ov]");
  if (ov0 && e.target.dataset.veld) {
    const o = overzicht(ov0.dataset.ov), veld = e.target.dataset.veld;
    if (veld === "opslag") {
      const w = e.target.value;
      if (w === "+google" || w === "+ms") { e.target.value = o.opslag || ""; doeKoppel(w === "+ms" ? "ms" : "google", "schijf", o.id); return; }
      if (w && !confirm(`„${o.naam}” in je ${naamVan(w)} bewaren?\n\nDe lijst wordt dan persoonlijk (niet te delen)${ingelogd() ? " en verdwijnt uit de Tijdkompas-cloud" : ""}.`)) { e.target.value = o.opslag || ""; return; }
      doeVerplaats(o.id, w); return;
    }
    const waarde = veld === "doelAgenda" ? (e.target.value || null) : e.target.value;
    if (veld === "map") { const oud = o.map; o.map = waarde; verhuisd(o, waarde, oud); bewaar(); return; }
    o[veld] = waarde;
    bewaar(); return;
  }
  if (e.target.dataset.rtmin) { const m = +e.target.value; if (m > 0) { reistijdZelf(e.target.dataset.rtmin, m); toast("Reistijd aangepast — de marge komt er nog bij"); render(); } return; }
  if (e.target.dataset.route) {
    const k = e.target.dataset.route, inst = d().instellingen;
    if (k === "routes") inst.routes = e.target.checked;
    else if (k === "reisNaarAgenda") { inst.reisNaarAgenda = e.target.checked; if (!e.target.checked) toast("Nieuwe reistijden komen niet meer in je agenda; wat er al staat, haal je weg met „Reistijd uit agenda halen”"); }
    else if (k === "vervoer") inst.vervoer = e.target.value;
    else if (k === "mapsSleutel") { const v = e.target.value.trim(); if (v && !/^[A-Za-z0-9_-]{20,80}$/.test(v)) { toast("Dat lijkt geen Google Maps-sleutel"); return; } inst.mapsSleutel = v; }
    bewaar(); render(); return;
  }
  if (e.target.name === "klaarModus") { d().instellingen.klaarModus = e.target.value; bewaar(); return; }
  if (e.target.name === "doenModus") { d().instellingen.doenModus = e.target.value; bewaar(); return; }
  if (e.target.name === "agendaDoel" || e.target.name === "vasteAgenda") {
    d().instellingen[e.target.name] = e.target.value; bewaar(); render(); return;
  }
  if (e.target.name === "wie") { voorkeur.zet("wie", e.target.value); render(); return; }
  if (e.target.name === "koersPeriode") { voorkeur.zet("koersPeriode", e.target.value); render(); return; }
  if (e.target.name === "koersWie") { voorkeur.zet("koersWie", e.target.value); render(); return; }
  const g = e.target.closest("[data-actie]"); if (!g) return;
  if (g.dataset.actie === "takenFilter" && e.target.name !== "zoek") {
    const f = voorkeur.lees("takenFilter", { status: "open", groep: "project", zoek: "" }); f[e.target.name] = e.target.value; voorkeur.zet("takenFilter", f); render();
  } else if (g.dataset.actie === "inst") {
    d().instellingen[e.target.name] = e.target.type === "checkbox" ? e.target.checked : Math.max(0, +e.target.value || 0); bewaar();
  } else if (g.dataset.actie === "toonKlaarProj") { voorkeur.zet("toonKlaarProj", e.target.checked); render(); }
  else if (g.dataset.actie === "serverMag") bronActie("serverMag", e.target);   // v218
}
main.addEventListener("click", hoofdKlik);
main.addEventListener("toggle", (e) => { const id = e.target.dataset?.wopen; if (id) e.target.open ? winkelOpen.add(id) : winkelOpen.delete(id); }, true);
main.addEventListener("change", hoofdWijzig);
main.addEventListener("input", (e) => {
  if (e.target.name === "zoek") {
    const f = voorkeur.lees("takenFilter", { status: "open", groep: "project", zoek: "" }); f.zoek = e.target.value; voorkeur.zet("takenFilter", f);
    const pos = e.target.selectionStart; render(); const z = $('input[name="zoek"]'); z.focus(); z.setSelectionRange(pos, pos);
  }
});

initBoodschappen({ main, toast, render, planTaak, agendaBij });
initAdresZoeker();
// nieuwe reistijden binnen: opnieuw tekenen, maar niet terwijl je in een venster of veld bezig bent
let routeTimer = null;
const naRoute = () => { clearTimeout(routeTimer); const el = document.activeElement;
  if (document.querySelector("dialog[open]") || (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) { routeTimer = setTimeout(naRoute, 3000); return; } render(); };
opRoute(naRoute);
$("#nieuwKnop").addEventListener("click", () => { if (huidige() === "boodschappen") { focusInvoer(); return; } if (!eersteLijst()) openEditor(null, huidige() === "projecten" ? { type: "project" } : {}); });
// Telefoon: schermtoetsenbord. Zolang het open is, staan de onderbalk en ＋ even weg (op een iPhone zweefden ze anders
// half over je tekst); zodra het toetsenbord weg is, komen ze terug en zet de pagina zich recht — iOS liet vaste balken
// na het wegklappen soms verschoven of buiten beeld staan tot je even scrolde.
(() => {
  const vv = window.visualViewport; if (!vv) return;
  const typveld = () => !!document.activeElement?.matches?.("input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select,[contenteditable=true]");
  let open = false, laatst = 0;
  const herstel = () => {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo(window.scrollX, Math.min(window.scrollY, max));       // ook als hij al goed staat: dwingt iOS de vaste balken opnieuw te plaatsen
  };
  const kijk = () => {
    const nu = window.innerWidth <= 860 && typveld() && vv.height < window.innerHeight * 0.78;
    if (nu === open) return;
    open = nu; document.body.classList.toggle("toetsenbord", nu);
    if (!nu) { herstel(); clearTimeout(laatst); laatst = setTimeout(herstel, 250); }
  };
  vv.addEventListener("resize", kijk);
  window.addEventListener("resize", kijk);
  document.addEventListener("focusin", () => setTimeout(kijk, 300));
  document.addEventListener("focusout", () => setTimeout(kijk, 150));   // naar een ander veld: blijft open; nergens meer: dicht
  window.addEventListener("pageshow", kijk);
})();
// Nog geen lijsten? Eerst er een maken (geeft true als dat venster nu opent)
function eersteLijst() {
  if (d().overzichten.some(o => !o.slot)) return false;
  toast("Maak eerst een lijst, bijvoorbeeld Werk of Thuis"); nieuweLijst(); return true;
}
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input,textarea,select,dialog")) return;
  if (e.key === "n") { e.preventDefault(); openEditor(); }
  if (e.key === "p") { e.preventDefault(); openEditor(null, { type: "project" }); }
});

$$("dialog").forEach(dl => dl.addEventListener("click", (e) => { if (e.target.closest("[data-sluit]")) dl.close(); }));

// Kleuren van dit account; een gelinkt account zonder eigen keuze krijgt aubergine, zodat het verschil meteen opvalt
function huidigThema() {
  let t = voorkeur.lees("thema", "donker");
  try { if (ingelogd()) t = d().instellingen?.thema || (cloud.hoofdUid ? "aubergine" : t); } catch {}
  return THEMAS[t] ? t : "donker";
}
function zetThema() {
  let t = voorkeur.lees("thema", "donker");
  t = huidigThema();
  document.documentElement.dataset.theme = THEMAS[t] ? t : "donker";
  document.documentElement.dataset.themasoort = THEMAS[t]?.soort || "gewoon";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMAS[t]?.bg || "#0f2419");
}

// ---------- start ----------
zetThema();
render();
voorbereiden();
// v182: Lokaal en Demo laden de inlogdienst niet (dan kan er ook niets naar de cloud); staat inloggen uit, dan ook niet
if (modus === "cloud" && mag("inlog.sessie")) cloudStart();
startSchijf();
// v216: bestanden bij taken naar je eigen map. v220: vanzelf, zonder klik: zodra alles geladen is, na wijzigingen (hooguit eens per
// minuut) en zolang er nog bestanden alleen bij Tijdkompas staan elke paar minuten opnieuw (ook een net bijgewerkte Worker of een
// nieuwe Google-sleutel na 'Toestemming geven' wordt zo vanzelf opgemerkt)
const bestandenLus = bestandenAuto();
opslag.luister(() => bestandenLus.wijziging());
// v221: na het laden een kopie en een volledigheidscontrole, daarna na elke kopie of bestandenronde (vanzelf, zonder klik)
startVolledig();
opVolledig(() => { if (location.hash.startsWith("#instellingen") && !document.activeElement?.matches?.("input,select,textarea")) render(); });
opBestanden(() => { if (location.hash.startsWith("#instellingen")) render(); });
startSchil();
startSchilLijst();
kluisStart(); opKluis(() => { if (location.hash.startsWith("#instellingen")) render(); });
// v211: geheimen naar de kluis (kopie; wissen uit de cloud alleen na akkoord). Na een wijziging (bijv. nieuwe agent) binnen een minuut.
startGeheimen();
if (modus === "cloud") startProfiel();   // v212: hoofdopslag, toegang tot de opslag van je andere account, wachtrij (koppelen fase 2/3)
{ let t = null; opslag.luister(() => { clearTimeout(t); t = setTimeout(() => kopieerNaarKluis(), 60e3); }); }
startWelkom({ cloud, opCloud, cloudStart, login, foutTekst, uitloggen, toast, render, verbindingen: alleVerbindingen, voorbereiden, koppelingenWeg: vergeetSleutels,
  accountVenster: () => $("#accountKnop").click(), wachtendBewijs });
inlogHaak.nieuwAccount = nieuwAccountVraag; inlogHaak.koppelInlog = koppelInlogVraag;   // v229: nieuw Microsoft-account -> eerst vragen of je al een Tijdkompas hebt
verbindingen().filter(isVerlopen).forEach(v => verlopenSessies.set(v.id, v));
// Google geeft een toegangssleutel die een uur geldig is, en een nieuwe vragen mag alleen tijdens een klik (pop-upregels).
// Daarom: bij je eerstvolgende klik of toets, als een Google-koppeling (bijna) verlopen is, ongemerkt een nieuwe sleutel vragen.
// Google geeft die zonder vragen omdat je al toestemming gaf (hooguit flitst er even een venstertje).
const gVernieuwd = new Map();
function googleBijKlik() {
  for (const v of alleVerbindingen()) {
    if (v.soort !== "google" || !v.email || v.blijvend) continue;
    const bijna = !v.token || Date.now() > (v.verloopt || 0) - 10 * 6e4;
    if (!bijna || Date.now() - (gVernieuwd.get(v.id) || 0) < 3 * 6e4) continue;
    gVernieuwd.set(v.id, Date.now());
    vernieuw(v).then(() => { verlopenSessies.delete(v.id); render(); }).catch(() => {});   // lukt het niet, dan blijft de bekende 'opnieuw verbinden'
    break;   // één per klik
  }
}
document.addEventListener("pointerdown", googleBijKlik, true);
// Blijvende koppelingen: elke minuut kijken of de sleutel bijna verloopt, en dan ongemerkt vernieuwen (geen klik nodig)
blijvendHaak.idToken = idToken;
blijvendMogelijk().then(k => { blijvendKan = k; if (k && location.hash === "#instellingen") render(); });
function blijvendWacht() {
  for (const v of alleVerbindingen()) {
    if (v.soort !== "google" || !v.blijvend || Date.now() < (v.verloopt || 0) - 10 * 6e4) continue;
    vernieuwStil(v).then(nv => { if (nv && verlopenSessies.delete(v.id)) render(); });
  }
}
setInterval(blijvendWacht, 6e4); setTimeout(blijvendWacht, 4000);
document.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") googleBijKlik(); }, true);

// Gedeelde link / bookmarklet / Android-delen: ?nieuw=1&titel=…&url=…&tekst=…
(() => {
  const q = new URLSearchParams(location.search);
  if (!q.has("nieuw") && !q.has("url") && !q.has("tekst")) return;
  let url = q.get("url") || "", tekst = q.get("tekst") || "";
  if (!url) { const m = tekst.match(/https?:\/\/\S+/); if (m) { url = m[0]; tekst = tekst.replace(m[0], "").trim(); } }
  const titel = (q.get("titel") || tekst || "").slice(0, 140);
  history.replaceState(null, "", location.pathname + location.hash);
  url = veiligeUrl(url);   // alleen http(s)/mailto, nooit javascript: e.d.
  openEditor(null, { titel, links: url ? [{ url, label: titel ? "Mail: " + titel.slice(0, 50) : "" }] : [], notitie: tekst && tekst !== titel ? tekst : "" });
})();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
// Versiewacht: staat er een nieuwere versie live dan waarmee dit tabblad startte, dan verwerkt dit tabblad geen AI-meldingen
// meer en schrijft het de AI-link niet meer (een oud tabblad kon nieuwere gegevens overschrijven), en herlaadt het zodra dat
// kan: als je terugkomt naar het tabblad, of na een minuut zonder dat je iets aan het typen bent of een venster open hebt.
const leesVersie = () => fetch("sw.js", { cache: "no-store" }).then(r => r.ok ? r.text() : "").then(t => (t.match(/tijdkompas-v\d+/) || [""])[0]).catch(() => "");
let mijnVersie = "", nieuwsteVersie = "";
const kort = (v) => String(v).replace("tijdkompas-", "");
function toonVersie() {
  const b = $("#versieLabel"); if (!b || !mijnVersie) return;
  updateStaat.mijn = mijnVersie;
  if (beheerd) {   // v210: beheerd updatekanaal — de klaarstaande versie, nooit herladen zonder Bijwerken
    const a = updateStaat.aanbod || {};
    b.hidden = false; b.classList.toggle("nieuwer", !!a.aanbieden);
    b.textContent = a.aanbieden ? `${kort(mijnVersie)} → ${kortV(a.naar)} ⬆` : kort(mijnVersie);
    b.title = a.aanbieden ? `Je gebruikt ${kort(mijnVersie)}; ${kortV(a.naar)} staat klaar — klik om bij te werken (eerst een herstelpunt)` : `Je gebruikt ${kort(mijnVersie)} (${kanaalUitleg().split(":")[0].toLowerCase()} bijwerken)`;
    return;
  }
  const nieuwer = nieuwsteVersie && nieuwsteVersie !== mijnVersie;
  b.hidden = false; b.classList.toggle("nieuwer", !!nieuwer);
  b.textContent = nieuwer ? `${kort(mijnVersie)} → ${kort(nieuwsteVersie)} ⟳` : kort(mijnVersie);
  b.title = nieuwer ? `Je gebruikt ${kort(mijnVersie)}; ${kort(nieuwsteVersie)} staat klaar — klik om te herladen` : `Je gebruikt de nieuwste versie (${kort(mijnVersie)})`;
}
$("#versieLabel")?.addEventListener("click", () => {
  if (beheerd) {
    if (updateStaat.aanbod?.aanbieden) { updateStaat.later = ""; controleerUpdate(); toast(`${kortV(updateStaat.aanbod.naar)} staat klaar: kies Bijwerken in de balk bovenin`); }
    else controleerUpdate({ zoek: true }).then(() => { toonVersie(); toast(updateStaat.aanbod?.aanbieden ? `${kortV(updateStaat.aanbod.naar)} staat klaar` : `Geen update beschikbaar (je gebruikt ${kort(mijnVersie)})`); });
    return;
  }
  if (nieuwsteVersie && nieuwsteVersie !== mijnVersie) location.reload(); else { leesVersie().then(v => { nieuwsteVersie = v; toonVersie(); toast(v && v !== mijnVersie ? "Er staat een nieuwere versie klaar" : `Je gebruikt de nieuwste versie (${kort(mijnVersie)})`); }); }
});
// v210 beheerd: de versie die dit apparaat draait staat in de service worker (de server kan al verder zijn)
(beheerd ? swStand().then(st => st?.gekozen || leesVersie()) : leesVersie()).then(v => { mijnVersie = v; toonVersie(); if (beheerd) controleerUpdate().then(toonVersie); });
updateHaak.toast = (t) => toast(t);
// Vóór het bijwerken: herstelpunt op dit apparaat + kopie in je eigen opslag (als die aan staat). Lukt iets niet, dan vragen.
updateHaak.voorBijwerken = async (naar, van) => {
  const heeftData = modus !== "demo" && !d().demo && (d().taken || []).length > 0;
  if (heeftData && !magAfstemmen()) return { ok: false, uitleg: "Even wachten: eerst moeten al je lijsten geladen zijn, zodat het herstelpunt compleet is. Probeer het zo opnieuw." };
  if (!heeftData) return { ok: true };
  const reden = `vóór update naar ${kortV(naar)}`;
  const hp = await maakHerstelpunt(reden, { update: { van: kortV(van), naar: kortV(naar) } });
  if (!hp && !confirm("Het herstelpunt op dit apparaat lukte niet (staan herstelpunten uit, of is de opslag vol?).\n\nToch bijwerken?")) return { ok: false, uitleg: "Bijwerken gestopt" };
  const fouten = [];
  if (eigenOpslagMag()) for (const v of schrijfMappen()) {   // v225: alleen in je hoofdopslag (niet meer in een map waar je uit verhuisde)
    try {
      const kopie = { ...maakKopie(), soort: "herstelpunt", reden, vanVersie: kortV(van), naarVersie: kortV(naar) };
      await Promise.race([schrijfInMap(v, `tijdkompas-herstelpunt-voor-${kortV(naar)}.json`, JSON.stringify(kopie)), new Promise((_, nee) => setTimeout(() => nee(new Error("duurde te lang")), 30e3))]);
    } catch (e) { fouten.push(`${dienstNaam(v)}: ${e?.message || e}`); }
  }
  if (fouten.length && !confirm(`De kopie in je eigen opslag lukte niet:\n${fouten.join("\n")}\n\n${hp ? "Het herstelpunt op dit apparaat is wel gemaakt. " : ""}Toch bijwerken?`)) return { ok: false, uitleg: "Bijwerken gestopt" };
  return { ok: true };
};
setInterval(async () => {
  if (!mijnVersie) return;
  const v = await leesVersie();
  if (beheerd) {   // v210: niet herladen, niet 'verouderd' (dit is de gekozen versie); de nieuwe versie klaarzetten en aanbieden
    const was = updateStaat.aanbod?.naar || "";
    await controleerUpdate({ zoek: !!v && v !== updateStaat.stand?.nieuwste });
    if (updateStaat.aanbod?.aanbieden && updateStaat.aanbod.naar !== was && updateKanaal.soort === "uitgesteld") maakHerstelpunt("vóór update naar " + kortV(updateStaat.aanbod.naar), { update: { van: kort(mijnVersie), naar: kortV(updateStaat.aanbod.naar) } });
    toonVersie(); return;
  }
  if (!v || v === mijnVersie) return;
  const opnieuw = v !== nieuwsteVersie; nieuwsteVersie = v; toonVersie();
  if (opnieuw) {   // één keer per nieuwe versie: herstelpunt + melding
    appStaat.verouderd = true;
    maakHerstelpunt("vóór update naar " + v);   // eerst je gegevens veiligstellen
    if (document.visibilityState === "hidden") return;
    toast("Er staat een nieuwe versie van Tijdkompas klaar — herlaad als het je uitkomt", { label: "Nu herladen", f: () => location.reload() });
  }
}, 60e3);
// (niet meer vanzelf herladen: elke herlaad betekent opnieuw alles laden, en dat bleek riskant)
