// AI-taken plannen (v232): schatten zonder AI en een startmoment per taak, per agent met zijn eigen budget.
// Puur rekenwerk (geen DOM, geen opslag): app.js toont het, cloud.js zet het op de AI-link. Getest in tests/aiplan.mjs.
//
// Eenheid: "punten". 1 punt ≈ 1000 tokens (zoals de agent ze meldt in `verbruik.tokens`). Per periode van een agent zegt het
// kalibratiegetal `k` hoeveel punten 1% van die periode is. Dat getal leert Tijdkompas bij (zie leerK) en is met de hand aan te passen.
//
// Instellingen per agent (instellingen.aiPlan[aid], gaat mee naar je andere apparaten):
//   { periodes: [{ naam, uren, reset (ISO, eerstvolgende reset), pct (verbruikt, 0-100), t (ISO, wanneer die stand gold), k, n }],
//     grens: { start, eind, tempo (% per dag), opmaak (uren), vanaf: { klasse: uren vóór het eind } } (v233, zie grensVan),
//     uitstelTot: ISO (v233: alles vanaf Plannen niet vóór dit moment) }
// Per taak (bovenaan de taak, oudere versies laten het staan):
//   aiPlan: { stand: "nu" | "volgendePeriode" | "datum" (ontbreekt = automatisch), start?: ISO, max?: getal, t: ISO }
//   aiVerbruik: { tokens, minuten, t, ids: [melding-id's], log: [{ t, tokens }] }

export const PUNT_TOKENS = 1000;
const UUR = 36e5, MIN = 6e4;

// ---------- schatten ----------
// Woorden die op een zware of juist lichte klus wijzen (stammen; matcht ook samenstellingen). Bewust kort en aan te vullen.
const ZWAAR = ["algoritme", "synchronis", "sync", "veilig", "beveilig", "migrat", "verhuiz", "architect", "refactor", "herschrijf", "ontwerp",
  "integrat", "koppel", "oauth", "inlog", "versleutel", "database", "firestore", "rules", "worker", "server", "performance", "sneller",
  "onderzo", "uitzoek", "analyse", "bug", "crash", "werkt niet", "kwijt", "verlies", "planner", "plannen", "kalibr", "script", "test",
  "automatisch", "api", "privacy", "meertalig", "vertal", "offline", "dataverlies", "nieuwe functie", "app"];
const LICHT = ["typo", "spelfout", "tekst", "label", "kleur", "icoon", "knop", "spatie", "link", "hernoem", "klein", "even ", "alleen ",
  "lettertype", "uitlijn", "marge", "tooltip", "opmaak"];
/** Woorden van een tekst (klein, zonder accenten, vanaf 4 letters, ruwe stam) voor het vergelijken met eerdere taken */
export function woorden(s) {
  return new Set(String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/)
    .filter(w => w.length >= 4).map(w => w.replace(/(en|e|s)$/, "")));
}
const tekstVan = (x) => [x.titel, x.omschrijving, x.notitie, ...(x.ai?.deeltaken || []).map(y => y.titel)].filter(Boolean).join("\n");
/** Formule zonder leren: lengte, signaalwoorden, je inschatting (inspanning/impact), deeltaken, bestanden */
export function formule(x) {
  const t = tekstVan(x), laag = t.toLowerCase(), n = t.split(/\s+/).filter(Boolean).length;
  let p = 40 + 0.5 * n, f = 1;
  for (const w of ZWAAR) if (laag.includes(w)) f *= 1.12;
  f = Math.min(f, 2.2);
  for (const w of LICHT) if (laag.includes(w)) f *= 0.88;
  f = Math.max(f, 0.5);
  if (x.inspanning === true) f *= 1.6; else if (x.inspanning === false) f *= 0.6;
  if (x.impact === true) f *= 1.1;
  f *= Math.min(1.8, 1 + 0.08 * (x.ai?.deeltaken || []).length);
  if ((x.bestanden || []).length) f *= 1.15;
  if (x.type === "project") f *= 1.5;
  return Math.max(10, p * f);
}
const echtPunten = (x) => (+x?.aiVerbruik?.tokens || 0) / PUNT_TOKENS;
/** Wat Tijdkompas leerde uit eerdere taken met gemeld verbruik: correctiefactor en minuten per punt */
export function leerSchatting(historie) {
  const h = (historie || []).filter(x => echtPunten(x) > 0).slice(-60);
  let som = 0; for (const x of h) som += Math.log(echtPunten(x) / formule(x));
  const n = h.length, factor = n ? Math.exp(som / (n + 3)) : 1;   // +3: met weinig voorbeelden voorzichtig bijstellen
  const metMin = h.filter(x => +x.aiVerbruik.minuten > 0);
  const sp = metMin.reduce((s, x) => s + echtPunten(x), 0), sm = metMin.reduce((s, x) => s + +x.aiVerbruik.minuten, 0);
  const STD = 0.06, nm = metMin.length;
  const mpp = nm ? (STD * 3 + (sp ? sm / sp : STD) * nm) / (3 + nm) : STD;
  return { factor, mpp, n, h };
}
/** Schatting voor één taak → { punten, minuten, bron }. leer = leerSchatting(...) (één keer per ronde) */
export function schat(x, leer = leerSchatting([])) {
  if (echtPunten(x) > 0 && x.status === "klaar") return { punten: Math.round(echtPunten(x)), minuten: Math.round(+x.aiVerbruik.minuten || 0), bron: "gemeten" };
  let p = formule(x) * leer.factor, bron = leer.n ? "formule + geleerd" : "formule";
  // eerdere taken die erop lijken (woorden gemeen): hun echte verbruik telt mee
  const w = woorden(tekstVan(x));
  if (w.size >= 3 && leer.h?.length) {
    const lijk = leer.h.filter(y => y.id !== x.id).map(y => { const v = woorden(tekstVan(y)); let s = 0; for (const a of w) if (v.has(a)) s++;
      return { y, sim: s / (w.size + v.size - s || 1) }; }).filter(o => o.sim >= 0.12).sort((a, b) => b.sim - a.sim).slice(0, 3);
    if (lijk.length) {
      const gs = lijk.reduce((s, o) => s + o.sim, 0), knn = Math.exp(lijk.reduce((s, o) => s + o.sim * Math.log(echtPunten(o.y)), 0) / gs);
      const g = Math.min(0.6, gs);
      p = Math.exp((1 - g) * Math.log(p) + g * Math.log(knn)); bron += " + vergelijkbare taken";
    }
  }
  const punten = Math.max(5, Math.round(p));
  return { punten, minuten: Math.max(5, Math.round(5 + punten * leer.mpp)), bron };
}

// ---------- periodes en budget ----------
const getal = (v) => v === null || v === "" || v === undefined || !Number.isFinite(+v) ? null : +v;
// v234: een periode = aantal × eenheid (uur, dag, week, maand, jaar). Het resetmoment komt (op volgorde):
//   1. eigen: jouw resetregel (p.eigen; herstel of overschrijving): { tijd: "HH:MM", dag?: 0-6 (zo=0), datum?: "YYYY-MM-DD", dagVanMaand?: 1-31, utc?: bool }
//   2. gebruik: wat de agent meldt (Claude Code: five_hour ↔ 5 uur, seven_day ↔ 1 week), schuift vanzelf mee
//   3. opgeslagen: een eerder bewaard resetmoment (v232/v233: p.reset)
//   4. aanname: de periode begint nu (staat er dan bij)
/** v235: zonder kalibratie kost een gemiddelde open taak aangenomen zoveel % van de hoofdperiode */
export const AANNAME_PCT = 2;
export const EENHEDEN = { uur: 1, dag: 24, week: 168, maand: 730, jaar: 8766 };   // uren (maand/jaar gemiddeld; alleen voor 'uren' en de standaarden)
/** Oude periodes (v232/v233: alleen 'uren') → aantal + eenheid */
export function eenheidVan(p) {
  if (EENHEDEN[p?.eenheid] && getal(p.aantal) > 0) return { aantal: +p.aantal, eenheid: p.eenheid };
  const u = getal(p?.uren) || 0;
  if (u > 0 && u % 168 === 0) return { aantal: u / 168, eenheid: "week" };
  if (u > 0 && u % 24 === 0) return { aantal: u / 24, eenheid: "dag" };
  return { aantal: u > 0 ? u : 1, eenheid: "uur" };
}
/** Welke stand uit 'gebruik' bij deze periode hoort (of null) */
export const gebruikSleutel = (p) => { const e = eenheidVan(p); return e.eenheid === "uur" && e.aantal === 5 ? "five_hour" : e.eenheid === "week" && e.aantal === 1 ? "seven_day" : null; };
/** Moment k stappen na anker A (ms), in jouw tijd of UTC; maanden/jaren met de dag ingekort (31 jan + 1 maand = 28/29 feb) */
function stap(A, e, k, utc) {
  if (e.eenheid === "uur") return A + k * e.aantal * UUR;
  const d = new Date(A), G = utc ? "UTC" : "";
  if (e.eenheid === "dag" || e.eenheid === "week") { d[`set${G}Date`](d[`get${G}Date`]() + k * e.aantal * (e.eenheid === "week" ? 7 : 1)); return +d; }
  const mnd = k * e.aantal * (e.eenheid === "jaar" ? 12 : 1), dag = d[`get${G}Date`]();
  d[`set${G}Date`](1); d[`set${G}Month`](d[`get${G}Month`]() + mnd);
  const lengte = new Date(Date.UTC(d[`get${G}FullYear`](), d[`get${G}Month`]() + 1, 0)).getUTCDate();
  d[`set${G}Date`](Math.min(dag, lengte)); return +d;
}
/** Eerste reset na nu (en het begin van de lopende periode) vanaf anker A */
function rondNu(A, e, nu, utc) {
  const L = e.aantal * EENHEDEN[e.eenheid] * UUR;
  let k = Math.floor((nu - A) / L);
  while (stap(A, e, k, utc) <= nu) k++;
  while (stap(A, e, k - 1, utc) > nu) k--;
  return { reset: stap(A, e, k, utc), begin: stap(A, e, k - 1, utc) };
}
/** Anker (ms) uit jouw resetregel */
export function ankerUitRegel(r, e, nu) {
  const utc = !!r?.utc, G = utc ? "UTC" : "";
  const [hh, mm] = /^\d{1,2}:\d{2}$/.test(r?.tijd || "") ? r.tijd.split(":").map(Number) : [0, 0];
  const mk = (y, mo, d) => utc ? Date.UTC(y, mo, d, hh, mm) : +new Date(y, mo, d, hh, mm);
  const n = new Date(nu), datum = /^\d{4}-\d{2}-\d{2}$/.test(r?.datum || "") ? r.datum.split("-").map(Number) : null;
  const vandaag = [n[`get${G}FullYear`](), n[`get${G}Month`](), n[`get${G}Date`]()];
  const meer = e.aantal > 1;
  if (e.eenheid === "uur" || (e.eenheid === "dag" && !meer)) return mk(...vandaag);
  if (e.eenheid === "week") {
    const basis = meer && datum ? [datum[0], datum[1] - 1, datum[2]] : vandaag, b = new Date(mk(...basis));
    const wd = b[`get${G}Day`](), doel = Number.isInteger(+r?.dag) ? +r.dag : wd;
    // meer weken: die dag in de week (ma-zo) van de opgegeven datum; 1 week: de laatste keer (rondNu schuift door)
    return meer ? mk(basis[0], basis[1], basis[2] - (wd + 6) % 7 + (doel + 6) % 7) : mk(basis[0], basis[1], basis[2] + ((doel - wd + 7) % 7) - 7);
  }
  if (e.eenheid === "maand" && !meer) {
    const dvm = Math.min(31, Math.max(1, Math.round(+r?.dagVanMaand || 1)));
    const lengte = new Date(Date.UTC(vandaag[0], vandaag[1] + 1, 0)).getUTCDate();
    return mk(vandaag[0], vandaag[1], Math.min(dvm, lengte));
  }
  return datum ? mk(datum[0], datum[1] - 1, datum[2]) : mk(...vandaag);   // dag (meer), maand (meer), jaar: een datum met een reset
}
/** Eén periode op moment nu: begin, eerstvolgende reset, verbruik, waar die vandaan komen en wat er is aangenomen.
 *  g = de stand uit 'gebruik' die bij deze periode hoort ({pct, reset}) met gT = wanneer die binnenkwam */
export function periodeNu(p, nu, g = null, gT = "") {
  const e = eenheidVan(p), aanname = [], Lnom = e.aantal * EENHEDEN[e.eenheid] * UUR;
  let bron, A, utc = false;
  const gReset = Date.parse(g?.reset || "");
  if (p.eigen && typeof p.eigen === "object") { bron = "eigen"; utc = !!p.eigen.utc; A = ankerUitRegel(p.eigen, e, nu); }
  else if (Number.isFinite(gReset)) { bron = "gebruik"; A = gReset; utc = true; }
  else if (Number.isFinite(Date.parse(p.reset || ""))) { bron = "opgeslagen"; A = Date.parse(p.reset); utc = true; }
  else { bron = "aanname"; A = nu + Lnom; utc = true; aanname.push("reset onbekend: aangenomen dat de periode nu begint"); }
  const { reset, begin } = rondNu(A, e, nu, utc);
  // verbruik: de nieuwste stand (van jou of uit 'gebruik'); van vóór deze periode = weer 0
  let pct = getal(p.pct), t = Date.parse(p.t || ""), pctBron = "jij";
  const tg = Date.parse(gT || "");
  if (g && getal(g.pct) != null && Number.isFinite(tg) && !(tg <= (Number.isFinite(t) ? t : -Infinity))) { pct = +g.pct; t = tg; pctBron = "gebruik"; }
  if (pct != null && Number.isFinite(t) && t <= begin) pct = 0;
  if (pct == null) { pct = 0; aanname.push("verbruik onbekend: 0% aangenomen"); pctBron = "aanname"; }
  const k = getal(p.k) > 0 ? +p.k : null;
  const naam = String(p.naam || (e.aantal === 1 ? e.eenheid : `${e.aantal} ${e.eenheid === "maand" ? "maanden" : e.eenheid === "jaar" ? "jaar" : e.eenheid + "en"}`));
  return { naam, ...e, uren: (reset - begin) / UUR, L: reset - begin, reset, begin, pct: Math.min(100, Math.max(0, pct)), k: k || 1, kBekend: !!k, aanname,
    bron, pctBron, standT: Number.isFinite(t) ? t : null, gebruikT: Number.isFinite(tg) ? tg : null };
}
/** Periodes van een agent voor nu. Zonder eigen periodes maar mét 'gebruik' (bijv. Claude Code): vanzelf 5 uur en week. */
export function budgetVan(cfg, gebruik, nu) {
  let lijst = (Array.isArray(cfg?.periodes) ? cfg.periodes : []).filter(p => (getal(p?.uren) || 0) > 0 || (EENHEDEN[p?.eenheid] && getal(p?.aantal) > 0)).slice(0, 3);
  const auto = !lijst.length;
  if (auto) lijst = [["five_hour", { naam: "5 uur", aantal: 5, eenheid: "uur" }], ["seven_day", { naam: "week", aantal: 1, eenheid: "week" }]].filter(([k]) => gebruik?.[k]).map(([, p]) => p);
  const ps = lijst.map(p => { const sl = gebruikSleutel(p); return { ...periodeNu(p, nu, sl ? gebruik?.[sl] : null, gebruik?.t), auto }; });
  if (!ps.length) return null;
  const hoofd = ps.reduce((a, b) => b.L > a.L ? b : a);
  const venster = ps.filter(p => p.kBekend).reduce((a, b) => !a || b.L < a.L ? b : a, null);
  // zonder kalibratie van de hoofdperiode weten we niet hoeveel een taak ervan kost: dan telt de grootte niet mee (geen verzonnen getal)
  return { periodes: ps, hoofd, venster: !venster || venster === hoofd ? null : venster, grens: grensVan(cfg, hoofd.L), uitstelTot: Date.parse(cfg?.uitstelTot || "") || null, geenK: !hoofd.kBekend };
}
/** v233: de oplopende verbruiksgrens van de hoofdperiode (alles relatief, per agent in te stellen; dit zijn de standaarden):
 *  start % aan het begin, dan 'tempo' % per dag (Plannen/Delegeren in stapjes), in de laatste 'opmaak' uren oplopend naar 'eind' %.
 *  vanaf[klasse] = pas vanaf zoveel uur vóór het eind (standaard Extraatje en Zout: ±24% van de periode, bij een week ±40 uur). */
export function grensVan(cfg, L) {
  const c = cfg?.grens || {}, dagen = L / (24 * UUR), n = (v, min, max, std) => getal(v) != null ? Math.min(max, Math.max(min, +v)) : std;
  const vanaf = {};
  for (const kl of [2, 3, 4, 5, 6]) { const v = getal(c.vanaf?.[kl]); vanaf[kl] = v != null ? Math.max(0, v) : kl >= 5 ? Math.round(0.24 * L / UUR) : null; }
  const tempo = n(c.tempo, 0, 100, Math.round(Math.min(100, 70 / Math.max(dagen, 1e-9)) * 10) / 10);
  // v236: nachtvenster (in de tijdzone van de gebruiker): Plannen en lager alleen 's nachts, per nacht hooguit nacht.pct % (standaard
  // = het tempo per dag, bij een week 10%). Alleen bij een hoofdperiode van minstens een dag. Opmaakfase standaard ±24% vóór het eind
  // (bij een week ±40 uur: do-avond bij een reset op za); daarin mag het ook overdag en meer.
  const nc = cfg?.nacht || {}, tijd = (x, std) => /^\d{1,2}:\d{2}$/.test(x || "") ? x : std;
  const nacht = { aan: nc.aan !== false && dagen >= 1, van: tijd(nc.van, "23:00"), tot: tijd(nc.tot, "07:00"), pct: n(nc.pct, 0, 100, tempo),
    tz: typeof nc.tz === "string" && nc.tz ? nc.tz : (Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC") };
  return { start: n(c.start, 0, 100, 5), eind: n(c.eind, 1, 100, 98), tempo, opmaak: n(c.opmaak, 0, L / UUR, Math.round(0.24 * L / UUR)), vanaf, nacht };
}
// ---------- v236: tijd in een tijdzone en de nachten van een periode ----------
const fmts = new Map();
function lokaal(ms, tz) {
  let f = fmts.get(tz);
  if (!f) { try { f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }); }
    catch { f = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }); }
    fmts.set(tz, f); }
  const o = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { y: +o.year, m: +o.month - 1, d: +o.day, hh: +o.hour % 24, mm: +o.minute };
}
/** Lokale datum en tijd in tijdzone tz → ms (ook over de zomertijd heen) */
export function lokaalNaarMs(y, m, d, hh, mm, tz) {
  const doel = Date.UTC(y, m, d, hh, mm); let t = doel;
  for (let i = 0; i < 3; i++) { const p = lokaal(t, tz); t += doel - Date.UTC(p.y, p.m, p.d, p.hh, p.mm); }
  return t;
}
/** Alle nachten [start, eind] die (deels) in [begin, eind) vallen */
export function nachten(begin, eind, nacht) {
  const [vh, vm] = nacht.van.split(":").map(Number), [th, tm] = nacht.tot.split(":").map(Number), over = th * 60 + tm <= vh * 60 + vm ? 1 : 0;
  const p = lokaal(begin - 864e5, nacht.tz), uit = [];
  for (let i = 0; i < 800; i++) {
    const s = lokaalNaarMs(p.y, p.m, p.d + i, vh, vm, nacht.tz); if (s >= eind) break;
    const e = lokaalNaarMs(p.y, p.m, p.d + i + over, th, tm, nacht.tz); if (e > begin) uit.push([s, e]);
  }
  return uit;
}
/** De verbruiksgrens van één periode: op(t) = hoeveel % er op t verbruikt mag zijn; t0 = begin van de opmaakfase.
 *  Met nachtvenster: start % + nacht.pct % per begonnen nacht (stapjes), vanaf t0 oplopend naar eind %. Zonder: start % + tempo %/dag. */
export function maakGrens(g, begin, eind) {
  const t0 = Math.max(begin, eind - g.opmaak * UUR), N = g.nacht?.aan ? nachten(begin, eind, g.nacht) : null;
  const lijn = (x) => N ? Math.min(g.eind, g.start + g.nacht.pct * N.filter(([s]) => s <= x).length)
    : Math.min(g.eind, g.start + g.tempo * Math.max(0, x - begin) / (24 * UUR));
  const op = (t) => { if (t <= t0) return lijn(t); const v = lijn(t0); return Math.min(g.eind, v + (g.eind - v) * Math.min(1, (t - t0) / Math.max(1, eind - t0))); };
  /** Eerste moment ≥ van waarop de grens minstens v % is (binnen [van, tot]); null = niet */
  const zoek = (van, tot, v) => {
    if (van > tot) return null;
    if (op(van) >= v - 1e-9) return van;
    if (op(tot) < v - 1e-9) return null;
    let a = van, b = tot;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (op(m) >= v - 1e-9) b = m; else a = m; }
    return b;
  };
  /** Vroegste start ≥ van voor een taak van e % als er al v % verwacht is verbruikt. Met nachtvenster: in een nacht vóór de
   *  opmaakfase (met hooguit nacht.pct % per nacht: 'gebruikt' per nacht), anders in de opmaakfase (ook overdag). → { s, nacht } of null */
  const vroegste = (van, v, e, gebruikt = new Map()) => {
    if (!N) { const s = zoek(van, eind, v); return s == null ? null : { s, nacht: -1 }; }
    for (let i = 0; i < N.length; i++) {
      const [ns, ne] = N[i], s = Math.max(ns, van);
      if (ns >= t0 || s >= t0) break;
      if (s >= Math.min(ne, t0) || (gebruikt.get(i) || 0) + e > g.nacht.pct + 1e-9 || op(s) < v - 1e-9) continue;
      return { s, nacht: i };
    }
    const s = zoek(Math.max(van, t0), eind, v); return s == null ? null : { s, nacht: -1 };
  };
  return { op, t0, nachten: N, vroegste };
}
/** Hoeveel % van de hoofdperiode er op moment t verbruikt mag zijn (periode van begin tot eind) */
export const grensOp = (g, begin, eind, t) => maakGrens(g, begin, eind).op(t);

// ---------- plannen ----------
/** Volgorde: 0 jouw "nu" · 1 Doen · 2 deadline in deze of de volgende periode (Delegeren) · 3 Plannen · 4 Delegeren · 5 Schrappen · 6 zout */
export const KLASSEN = ["Nu (jouw keuze)", "Doen", "Met deadline", "Plannen", "Later, met deadline", "Extraatje", "Zout"];
const kwadrant = (x) => x.urgent && x.belangrijk ? "doen" : x.belangrijk ? "plannen" : x.urgent ? "delegeren" : "schrappen";
const vakVolgorde = (x) => typeof x.impact !== "boolean" || typeof x.inspanning !== "boolean" ? 2
  : x.impact ? (x.inspanning ? 1 : 0) : (x.inspanning ? 4 : 3);   // quick win, grote klus, onbekend, opvuller, niet doen
const dlEind = (x) => { const t = Date.parse(x.deadline ? x.deadline + "T23:59:59" : ""); return Number.isFinite(t) ? t : null; };
export function klasse(x, eindVolgende) {
  const q = kwadrant(x);
  if (q === "doen") return 1;
  if (q === "plannen") return 3;
  if (q === "delegeren") { const dl = dlEind(x); return dl != null && dl <= eindVolgende ? 2 : 4; }
  return vakVolgorde(x) === 4 ? 6 : 5;
}
const r5 = (t) => Math.round(t / (5 * MIN)) * 5 * MIN;
/**
 * Plan voor de open taken van één agent.
 *  taken: [{ id, punten, minuten, ...item }] (alleen taken die nog moeten beginnen), budget = budgetVan(...) of null, nu = ms
 * → Map(id → { stand, start (ms|null), maxProcent (null = onbekend), punten, minuten, periode, klasse, reden, handmatig })
 * v233: Doen (en jouw 'nu') meteen; Plannen en Delegeren volgen een oplopende verbruiksgrens (laag aan het begin, in stapjes per dag,
 * opmaken aan het eind); Extraatje en Zout pas vanaf hun moment vóór het eind; alles vanaf Plannen niet vóór 'uitstelTot'.
 */
export function planAgent(taken, budget, nu, maxPeriodes = 8, opties = {}) {
  const uit = new Map();
  const hand = (x) => ["nu", "volgendePeriode", "datum"].includes(x.aiPlan?.stand) ? x.aiPlan.stand : "";
  const maxHand = (x) => getal(x.aiPlan?.max) != null ? Math.min(100, Math.max(0, +x.aiPlan.max)) : null;
  if (!budget) {   // geen periodes ingesteld: alleen een volgorde; een maximum % is dan niet te geven (eerst invullen)
    const l = [...taken].sort((a, b) => klasse(a, Infinity) - klasse(b, Infinity) || vakVolgorde(a) - vakVolgorde(b) || (dlEind(a) ?? 9e15) - (dlEind(b) ?? 9e15));
    let cur = nu;
    const uitstel = Date.parse(opties.uitstelTot || "") || 0;
    for (const x of l) {
      const st = hand(x), vast = st && st !== "nu" ? Date.parse(x.aiPlan.start || "") : NaN;
      const start = Number.isFinite(vast) ? Math.max(vast, nu) : !st && klasse(x, Infinity) >= 2 ? Math.max(cur, uitstel) : cur;
      uit.set(x.id, { stand: st || "gepland", start: r5(start), maxProcent: maxHand(x), punten: x.punten, minuten: x.minuten, periode: 0, klasse: st === "nu" ? 0 : klasse(x, Infinity),
        reden: "geen periodes ingesteld: alleen een volgorde, nog geen grens (stel eerst de periodes in)", handmatig: !!st });
      if (!Number.isFinite(vast)) cur += x.minuten * MIN;
    }
    return uit;
  }
  const H = budget.hoofd, V = budget.venster, G = budget.grens, kv = V?.k || 1;
  // % van de hoofdperiode. v235: zonder kalibratie een aanname (een gemiddelde open taak ≈ AANNAME_PCT %), niet 0: anders past alles
  // meteen en staat alles vanavond. Met kalibratie (of zodra hij is bijgeleerd) de echte verhouding.
  const gem = taken.length ? taken.reduce((s, x) => s + (+x.punten || 0), 0) / taken.length : 0;
  const kEff = budget.geenK ? Math.max(1e-9, gem / AANNAME_PCT) : H.k;
  const eigen = (x) => x.punten / kEff;
  const pBegin = (i) => i === 0 ? H.begin : H.reset + (i - 1) * H.L, pEind = (i) => H.reset + i * H.L;
  // v235: het korte venster (bijv. 5 uur) is alleen een plafond (zie hieronder), geen tempo; alleen bij 'past het nog vóór de
  // deadline of het eind' telt het mee als doorlooptijd
  const eff = (x) => x.minuten * MIN, effMax = (x) => Math.max(x.minuten * MIN, V ? x.punten / (100 * kv) * V.L : 0);
  const pool = [], vast = [];
  for (const x of taken) {
    const st = hand(x), s = Date.parse(x.aiPlan?.start || "");
    if (st === "nu" || ((st === "datum" || st === "volgendePeriode") && Number.isFinite(s) && s <= nu)) pool.push({ x, kl: 0 });
    else if ((st === "datum" || st === "volgendePeriode") && Number.isFinite(s)) vast.push({ x, s });
    else pool.push({ x, kl: klasse(x, pEind(1)) });
  }
  pool.sort((a, b) => a.kl - b.kl || vakVolgorde(a.x) - vakVolgorde(b.x) || (dlEind(a.x) ?? 9e15) - (dlEind(b.x) ?? 9e15) || (a.x.volgorde ?? 0) - (b.x.volgorde ?? 0));
  const zk = budget.geenK ? ` (kalibratie onbekend: aangenomen dat een gemiddelde taak ±${AANNAME_PCT}% van de ${H.naam} kost)` : "";
  let open = pool;
  for (let i = 0; i < maxPeriodes; i++) {
    const begin = pBegin(i), eind = pEind(i), start0 = i === 0 ? nu : begin;
    let U = i === 0 ? H.pct : 0;                                                     // verbruikt % (verwacht)
    for (const v of vast) if (v.s >= begin && v.s < eind) {
      U += eigen(v.x);
      uit.set(v.x.id, { stand: v.x.aiPlan.stand, start: r5(v.s), maxProcent: maxHand(v.x) ?? Math.max(0, Math.floor(100 - eigen(v.x))), punten: v.x.punten, minuten: v.x.minuten,
        periode: i, klasse: klasse(v.x, pEind(i + 1)), reden: v.x.aiPlan.stand === "datum" ? "jouw datum" : "jouw keuze: pas in de nieuwe periode", handmatig: true });
    }
    // 1. kiezen op volgorde zolang het past: Doen tot 100%, de rest tot de eindgrens (wat niet past, kan een kleinere taak nog wel)
    const gekozen = [], rest = [];
    let tot = U;
    for (const o of open) {
      if (eigen(o.x) > 100) { uit.set(o.x.id, { stand: hand(o.x) || "gepland", start: null, maxProcent: 0, punten: o.x.punten, minuten: o.x.minuten, periode: -1, klasse: o.kl, reden: "groter dan een hele periode: splits de taak", handmatig: !!hand(o.x) }); continue; }
      if (tot + eigen(o.x) <= (o.kl <= 1 ? 100 : G.eind) + 1e-9) { gekozen.push(o); tot += eigen(o.x); } else { o.door = true; rest.push(o); }
    }
    // 2. uiterlijk beginnen (van achter naar voren): eind van de periode min marge, of de deadline
    const laag = gekozen.filter(o => o.kl >= 2);
    const marge = Math.min(180 * MIN, Math.max(30 * MIN, 0.25 * laag.reduce((s, o) => s + effMax(o.x), 0)));
    let grensT = eind - marge;
    const uiterlijk = new Map();
    for (const o of [...laag].reverse()) {
      const dl = dlEind(o.x), e = Math.min(grensT, dl ?? Infinity);
      uiterlijk.set(o, e - effMax(o.x)); grensT = e - effMax(o.x);
    }
    // 3. vooruit: Doen meteen; de rest zodra de grens het toelaat (v236: 's nachts, hooguit nacht.pct % per nacht; in de opmaakfase
    //    ook overdag), en niet vóór het vanaf-moment of je uitstel
    const GR = maakGrens(G, begin, eind), perNacht = new Map();
    let cur = start0, winEind = V ? (i === 0 ? V.reset : -Infinity) : 0, winOver = V ? (i === 0 ? (100 - V.pct) * kv : 0) : 0;
    for (const o of gekozen) {
      const x = o.x, e = eigen(x);
      let s = cur, reden = o.kl === 0 ? "jouw keuze: nu" : "Doen: zo snel mogelijk";
      if (o.kl >= 2) {
        const va = G.vanaf[o.kl] != null ? eind - G.vanaf[o.kl] * UUR : -Infinity;
        const vroegst = Math.max(cur, va, o.kl >= 2 && budget.uitstelTot ? budget.uitstelTot : -Infinity);
        const vr = GR.vroegste(vroegst, U + e, e, perNacht), opGrens = vr?.s ?? null;
        const laatst = uiterlijk.get(o);
        if (opGrens == null && !(laatst >= vroegst)) { o.door = true; rest.push(o); continue; }
        s = opGrens == null ? laatst : laatst >= vroegst ? Math.min(opGrens, laatst) : opGrens;
        const inNacht = vr && s === opGrens && vr.nacht >= 0;
        if (inNacht) o.nacht = vr.nacht;
        // het verbruik zelf hield hem tegen (niet het nachtvenster of de ruimte per nacht): de eerste mogelijke plek liet de grens niet toe
        const eerste = GR.nachten ? GR.nachten.find(([ns, ne]) => ne > vroegst && ns < GR.t0) : null, plek = eerste ? Math.max(eerste[0], vroegst) : vroegst;
        const nuPct = i === 0 ? H.pct : 0;   // het echte verbruik van nu (niet wat de planning verwacht)
        const teHoog = vr && s === opGrens && s > plek + MIN && GR.op(plek) < nuPct + e - 1e-9;
        reden = s === vroegst && budget.uitstelTot && vroegst === budget.uitstelTot ? "uitgesteld tot jouw moment"
          : s === vroegst && vroegst === va ? `pas vanaf ${G.vanaf[o.kl]} uur vóór het eind`
          : s !== opGrens ? "laatste moment om het nog af te krijgen"
          : teHoog ? `verbruik (${Math.round(nuPct)}%) al boven de grens van nu: pas als de grens het toelaat${s >= GR.t0 ? " (opmaakfase)" : ""}`
          : inNacht ? "'s nachts, zodat er overdag ruimte is voor Doen"
          : s >= GR.t0 ? "opmaakfase: de laatste tokens van de periode opmaken"
          : s > cur + MIN ? "wacht tot de verbruiksgrens het toelaat"
          : o.kl === 2 ? "deadline in deze of de volgende periode" : "past nu binnen de grens";
        if (o.door) reden = `paste niet meer in de vorige periode · ${reden}`;
        reden += zk;
      }
      if (V) {                                                           // past het niet meer in dit venster: wachten op het volgende
        if (s >= winEind) { winEind = s + V.L; winOver = 100 * kv; }
        if (x.punten > winOver && x.punten <= 100 * kv) { s = winEind; winEind = s + V.L; winOver = 100 * kv; }
        winOver = Math.max(0, winOver - x.punten);
      }
      if (o.kl >= 2 && s + eff(x) > eind) { o.door = true; rest.push(o); continue; }  // komt niet meer af in deze periode
      if (o.nacht != null) { perNacht.set(o.nacht, (perNacht.get(o.nacht) || 0) + e); delete o.nacht; }
      // maximum %: bij Doen alleen 'het moet passen'; anders de grens op het startmoment (min deze taak), nooit onder wat al verwacht is
      const maxProcent = maxHand(x) ?? Math.max(0, Math.floor(o.kl <= 1 ? 100 - e : Math.max(GR.op(s) - e, U)));
      uit.set(x.id, { stand: o.kl === 0 ? "nu" : "gepland", start: r5(Math.max(s, nu)), maxProcent, punten: x.punten, minuten: x.minuten, periode: i, klasse: o.kl, reden, handmatig: o.kl === 0 });
      U += e; cur = s + eff(x);
    }
    rest.sort((a, b) => a.kl - b.kl || vakVolgorde(a.x) - vakVolgorde(b.x));
    open = rest;
    if (!open.length && vast.every(v => v.s < eind)) break;
  }
  for (const o of open) uit.set(o.x.id, { stand: hand(o.x) || "gepland", start: null, maxProcent: 0, punten: o.x.punten, minuten: o.x.minuten, periode: -1, klasse: o.kl, reden: `past niet in de komende ${maxPeriodes} periodes`, handmatig: false });
  for (const v of vast) if (!uit.has(v.x.id)) uit.set(v.x.id, { stand: v.x.aiPlan.stand, start: r5(v.s), maxProcent: maxHand(v.x) ?? 100, punten: v.x.punten, minuten: v.x.minuten, periode: -1, klasse: klasse(v.x, Infinity), reden: "jouw datum", handmatig: true });
  return uit;
}

// ---------- kalibratie ----------
/** Nieuwe stand van een periode (pct op moment t) na een eerdere stand in dezelfde periode: hoeveel punten was 1%?
 *  punten = wat de agent in die tussentijd meldde. Geeft { k, n } terug (of de oude als er niets te leren valt). */
export function leerK(p, nieuwPct, nieuwT, punten) {
  const oud = getal(p?.pct), t0 = Date.parse(p?.t || ""), t1 = Date.parse(nieuwT || ""), L = (+p?.uren || 0) * UUR, r = Date.parse(p?.reset || "");
  const k = getal(p?.k) > 0 ? +p.k : null, n = +p?.n || 0;
  // alleen binnen één periode (zelfde reset, oude stand ná het begin ervan), met genoeg verschil en echt gemeld verbruik
  if (oud == null || !k || !Number.isFinite(t0) || !Number.isFinite(t1) || t1 <= t0 || !Number.isFinite(r) || t0 <= r - L || t1 > r) return { k, n };
  const d = nieuwPct - oud;
  if (d < 3 || !(punten > 0)) return { k, n };
  const nieuw = Math.min(k * 2, Math.max(k / 2, punten / d));
  return { k: Math.round((k * 0.7 + nieuw * 0.3) * 10) / 10, n: n + 1 };
}
/** Verbruik (in punten) dat een agent meldde tussen t0 en t1, uit de taken (aiVerbruik.log) */
export function verbruikTussen(items, t0, t1) {
  let s = 0;
  for (const x of items) for (const l of x?.aiVerbruik?.log || []) { const t = Date.parse(l.t); if (t > t0 && t <= t1) s += (+l.tokens || 0) / PUNT_TOKENS; }
  return s;
}

// ---------- AI-link ----------
/** budget op de AI-link (alleen getallen en tijden) */
export function budgetVoorLink(budget) {
  if (!budget) return { ingesteld: false, eenheid: "punten (1 punt ≈ 1000 tokens)", uitleg: "Geen periodes ingesteld voor deze agent: plan = alleen een volgorde, zonder grens (maxProcent null). De eigenaar moet eerst de periodes invullen." };
  return { ingesteld: true, eenheid: "punten (1 punt ≈ 1000 tokens)", hoofdperiode: budget.hoofd.naam, ...(budget.geenK ? { kalibratie_onbekend: true } : {}),
    grens: { start_pct: budget.grens.start, eind_pct: budget.grens.eind, tempo_pct_per_dag: budget.grens.tempo, opmaak_uren: budget.grens.opmaak,
      opmaak_vanaf: new Date(Math.max(budget.hoofd.begin, budget.hoofd.reset - budget.grens.opmaak * UUR)).toISOString(),
      nacht: budget.grens.nacht.aan ? { van: budget.grens.nacht.van, tot: budget.grens.nacht.tot, max_pct_per_nacht: budget.grens.nacht.pct, tijdzone: budget.grens.nacht.tz } : null,
      vanaf_uren_voor_eind: Object.fromEntries(Object.entries(budget.grens.vanaf).filter(([, v]) => v != null).map(([kl, v]) => [KLASSEN[kl], v])),
      ...(budget.uitstelTot ? { plannen_en_lager_niet_voor: new Date(budget.uitstelTot).toISOString() } : {}) },
    periodes: budget.periodes.map(p => ({ naam: p.naam, aantal: p.aantal, eenheid: p.eenheid, reset_bron: p.bron, uren: Math.round(p.uren * 10) / 10, begin: new Date(p.begin).toISOString(), reset: new Date(p.reset).toISOString(),
      verbruikt_pct: Math.round(p.pct * 10) / 10, punten_per_pct: p.k, over_punten: Math.round((100 - p.pct) * p.k), ...(p.aanname.length ? { aanname: p.aanname } : {}) })) };
}
/** plan van één taak op de AI-link */
export const planVoorLink = (p) => p && ({ stand: p.stand, start: p.start != null ? new Date(p.start).toISOString() : null, maxProcent: p.maxProcent,
  punten: p.punten, minuten: p.minuten, periode: p.periode, volgorde: KLASSEN[p.klasse] || "", reden: p.reden });

/** Alles voor één agent uit de gegevens: open taken (nog niet begonnen) met schatting en plan.
 *  h = { aiAgent, aiStatus } (uit data.js), D = opslag.d */
export function planVoorAgent(D, aid, nu, h) {
  const alle = [...(D.projecten || []), ...(D.taken || [])];
  const van = alle.filter(x => h.aiAgent(x) === aid);
  const leer = leerSchatting(alle.filter(x => x.aiVerbruik && h.aiAgent(x) === aid).sort((a, b) => String(a.aiVerbruik.t || "").localeCompare(String(b.aiVerbruik.t || ""))));
  const metKind = new Set(van.filter(x => x.type === "taak" && x.project).map(x => x.project));
  const open = van.filter(x => x.status !== "klaar" && h.aiStatus(x) === "open" && !(x.type === "project" && metKind.has(x.id)))
    .map((x, i) => ({ ...x, ...schat(x, leer), volgorde: i }));
  const budget = budgetVan(D.instellingen?.aiPlan?.[aid], D.aiGebruik?.[aid], nu);
  return { budget, plan: planAgent(open, budget, nu, 8, { uitstelTot: D.instellingen?.aiPlan?.[aid]?.uitstelTot }), leer, open };
}
