// AI-taken plannen (v232): schatten zonder AI en een startmoment per taak, per agent met zijn eigen budget.
// Puur rekenwerk (geen DOM, geen opslag): app.js toont het, cloud.js zet het op de AI-link. Getest in tests/aiplan.mjs.
//
// Eenheid: "punten". 1 punt ≈ 1000 tokens (zoals de agent ze meldt in `verbruik.tokens`). Per periode van een agent zegt het
// kalibratiegetal `k` hoeveel punten 1% van die periode is. Dat getal leert Tijdkompas bij (zie leerK) en is met de hand aan te passen.
//
// Instellingen per agent (instellingen.aiPlan[aid], gaat mee naar je andere apparaten):
//   { periodes: [{ naam, uren, reset (ISO, eerstvolgende reset), pct (verbruikt, 0-100), t (ISO, wanneer die stand gold), k, n }],
//     reserve: % van de langste periode dat tot het eind van de periode vrij blijft voor Doen (aflopend naar 0) }
// Per taak (bovenaan de taak, oudere versies laten het staan):
//   aiPlan: { stand: "nu" | "volgendePeriode" | "datum" (ontbreekt = automatisch), start?: ISO, max?: getal, t: ISO }
//   aiVerbruik: { tokens, minuten, t, ids: [melding-id's], log: [{ t, tokens }] }

export const PUNT_TOKENS = 1000;
export const STANDAARD_RESERVE = 30;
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
/** Eén periode op moment nu: eerstvolgende reset, hoeveel verbruikt, met welke aannames */
export function periodeNu(p, nu) {
  const L = Math.max(1, +p.uren || 0) * UUR, aanname = [];
  let reset = Date.parse(p.reset || ""), pct = getal(p.pct);
  const t = Date.parse(p.t || "");
  if (!Number.isFinite(reset)) { reset = nu + L; aanname.push("reset onbekend: aangenomen dat de periode nu begint"); }
  if (reset <= nu) reset += (Math.floor((nu - reset) / L) + 1) * L;
  if (pct != null && Number.isFinite(t) && t <= reset - L) pct = 0;         // stand van vóór deze periode: weer vol
  if (pct == null) { pct = 0; aanname.push("verbruik onbekend: 0% aangenomen"); }
  const k = getal(p.k) > 0 ? +p.k : null;
  if (!k) aanname.push("kalibratie onbekend");
  return { naam: String(p.naam || `${p.uren} uur`), uren: +p.uren, L, reset, begin: reset - L, pct: Math.min(100, Math.max(0, pct)), k: k || 1, kBekend: !!k, aanname };
}
/** Instelling van een agent + de laatste stand die de agent zelf meldde (aiGebruik five_hour/seven_day) → periodes voor nu */
export function budgetVan(cfg, gebruik, nu) {
  const ps = (Array.isArray(cfg?.periodes) ? cfg.periodes : []).filter(p => +p?.uren > 0).slice(0, 3).map(p => {
    const g = +p.uren === 5 ? gebruik?.five_hour : +p.uren === 168 ? gebruik?.seven_day : null;
    // een nieuwere stand van de agent (statusregel van Claude Code) gaat voor op wat jij eerder invulde
    return g && Date.parse(gebruik?.t || "") > (Date.parse(p.t || "") || 0) ? { ...p, pct: g.pct, ...(g.reset ? { reset: g.reset } : {}), t: gebruik.t } : p;
  }).map(p => periodeNu(p, nu));
  if (!ps.length) return null;
  const hoofd = ps.reduce((a, b) => b.L > a.L ? b : a);
  const venster = ps.filter(p => p.kBekend).reduce((a, b) => !a || b.L < a.L ? b : a, null);
  const reserve = getal(cfg?.reserve) != null ? Math.min(90, Math.max(0, +cfg.reserve)) : STANDAARD_RESERVE;
  // zonder kalibratie van de hoofdperiode weten we niet hoeveel een taak ervan kost: dan alleen een volgorde (geen verzonnen getal)
  return { periodes: ps, hoofd, venster: !venster || venster === hoofd ? null : venster, reserve, geenK: !hoofd.kBekend };
}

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
 * → Map(id → { stand, start (ms|null), maxProcent, punten, minuten, periode, klasse, reden, handmatig })
 */
export function planAgent(taken, budget, nu, maxPeriodes = 8) {
  const uit = new Map();
  const hand = (x) => ["nu", "volgendePeriode", "datum"].includes(x.aiPlan?.stand) ? x.aiPlan.stand : "";
  const maxHand = (x) => getal(x.aiPlan?.max) != null ? Math.min(100, Math.max(0, +x.aiPlan.max)) : null;
  if (!budget || budget.geenK) {   // geen budget (of kalibratie) ingesteld: alles op volgorde, nu (of op jouw datum)
    const l = [...taken].sort((a, b) => klasse(a, Infinity) - klasse(b, Infinity) || vakVolgorde(a) - vakVolgorde(b) || (dlEind(a) ?? 9e15) - (dlEind(b) ?? 9e15));
    let cur = nu;
    for (const x of l) {
      const st = hand(x), vast = st && st !== "nu" ? Date.parse(x.aiPlan.start || "") : NaN;
      const start = Number.isFinite(vast) ? Math.max(vast, nu) : cur;
      uit.set(x.id, { stand: st || "gepland", start: r5(start), maxProcent: maxHand(x) ?? 100, punten: x.punten, minuten: x.minuten, periode: 0, klasse: st === "nu" ? 0 : klasse(x, Infinity),
        reden: budget ? "kalibratie (punten per 1%) nog onbekend: op volgorde, zonder limiet" : "geen budget ingesteld: op volgorde, zonder limiet", handmatig: !!st });
      if (!Number.isFinite(vast)) cur += x.minuten * MIN;
    }
    return uit;
  }
  const H = budget.hoofd, V = budget.venster, k = H.k, kv = V?.k || 1;
  const pBegin = (i) => i === 0 ? nu : H.reset + (i - 1) * H.L, pEind = (i) => H.reset + i * H.L;
  const eff = (x) => Math.max(x.minuten * MIN, V ? x.punten / (100 * kv) * V.L : 0);   // het 5-uursvenster bepaalt het tempo
  // vaste startmomenten (jouw keuze): ze gaan voor in hun periode en verbruiken daar eerst
  const pool = [], vast = [];
  for (const x of taken) {
    const st = hand(x), s = Date.parse(x.aiPlan?.start || "");
    if (st === "nu" || ((st === "datum" || st === "volgendePeriode") && Number.isFinite(s) && s <= nu)) pool.push({ x, kl: 0 });
    else if ((st === "datum" || st === "volgendePeriode") && Number.isFinite(s)) vast.push({ x, s });
    else pool.push({ x, kl: klasse(x, pEind(1)) });
  }
  pool.sort((a, b) => a.kl - b.kl || vakVolgorde(a.x) - vakVolgorde(b.x) || (dlEind(a.x) ?? 9e15) - (dlEind(b.x) ?? 9e15) || (a.x.volgorde ?? 0) - (b.x.volgorde ?? 0));
  let open = pool;
  for (let i = 0; i < maxPeriodes; i++) {
    const begin = pBegin(i), eind = pEind(i), L = H.L;
    let over = (100 - (i === 0 ? H.pct : 0)) * k;                                        // punten over in deze periode
    for (const v of vast) if (v.s >= begin && v.s < eind) {
      over -= v.x.punten;
      uit.set(v.x.id, { stand: v.x.aiPlan.stand, start: r5(v.s), maxProcent: maxHand(v.x) ?? Math.max(0, Math.floor(100 - v.x.punten / k)), punten: v.x.punten, minuten: v.x.minuten,
        periode: i, klasse: klasse(v.x, pEind(i + 1)), reden: v.x.aiPlan.stand === "datum" ? "jouw datum" : "jouw keuze: pas in de nieuwe periode", handmatig: true });
    }
    // 1. kiezen: op volgorde zolang het past (wat niet past, kan een kleinere taak verderop nog wel)
    const gekozen = [], rest = [];
    for (const o of open) {
      if (o.x.punten > 100 * k) { uit.set(o.x.id, { stand: hand(o.x) || "gepland", start: null, maxProcent: 0, punten: o.x.punten, minuten: o.x.minuten, periode: -1, klasse: o.kl, reden: "groter dan een hele periode: splits de taak", handmatig: !!hand(o.x) }); continue; }
      if (o.x.punten <= over) { gekozen.push(o); over -= o.x.punten; } else rest.push(o);
    }
    // 2. uiterlijk beginnen (van achter naar voren): eind van de periode min marge, of de deadline
    const laag = gekozen.filter(o => o.kl >= 2);
    const marge = Math.min(180 * MIN, Math.max(30 * MIN, 0.25 * laag.reduce((s, o) => s + eff(o.x), 0)));
    let grens = eind - marge;
    const uiterlijk = new Map();
    for (const o of [...laag].reverse()) {
      const dl = dlEind(o.x), e = Math.min(grens, dl ?? Infinity);
      uiterlijk.set(o, e - eff(o.x)); grens = e - eff(o.x);
    }
    // 3. vooruit: Doen meteen; de rest pas als er daarna nog genoeg over is voor de Doen-reserve (die loopt af naar 0)
    const krap = rest.length > 0;
    let cur = begin, besteed = 0, winEind = V ? (i === 0 ? V.reset : -Infinity) : 0, winOver = V ? (i === 0 ? (100 - V.pct) * kv : 0) : 0;
    const budgetP = (100 - (i === 0 ? H.pct : 0)) * k - (vast.filter(v => v.s >= begin && v.s < eind).reduce((s, v) => s + v.x.punten, 0));
    const res = (t) => budget.reserve / 100 * 100 * k * Math.max(0, Math.min(1, (eind - t) / L));
    for (const o of gekozen) {
      const x = o.x;
      let s = cur;
      if (o.kl >= 2) {
        // krap (niet alles past) of een extraatje/zout: zo laat mogelijk (precies genoeg tijd, met marge). Anders: zodra er
        // na deze taak nog genoeg over is voor de Doen-reserve.
        const ruimte = budgetP - besteed - x.punten;                     // wat er na deze taak nog over is
        const vanaf = krap || o.kl >= 5 ? Infinity : budget.reserve > 0 ? eind - ruimte / (budget.reserve * k) * L : begin;
        s = Math.max(cur, Math.min(vanaf, uiterlijk.get(o)));
      }
      if (V) {                                                           // past het niet meer in dit venster: wachten op het volgende
        if (s >= winEind) { winEind = s + V.L; winOver = 100 * kv; }
        if (x.punten > winOver && x.punten <= 100 * kv) { s = winEind; winEind = s + V.L; winOver = 100 * kv; }
        winOver = Math.max(0, winOver - x.punten);
      }
      if (o.kl >= 2 && s + eff(x) > eind) { rest.push(o); continue; }  // komt niet meer af in deze periode
      const maxProcent = maxHand(x) ?? Math.max(0, Math.floor(100 - (x.punten + (o.kl >= 2 ? res(s) : 0)) / k));
      const reden = o.kl === 0 ? "jouw keuze: nu" : o.kl === 1 ? "Doen: zo snel mogelijk"
        : s > cur + MIN ? (o.kl === 6 ? "zout: alleen met wat anders verloren gaat, tegen het eind" : "wacht: tot het laatst ruimte voor Doen")
        : o.kl === 2 ? "deadline in deze of de volgende periode" : "past nu";
      uit.set(x.id, { stand: o.kl === 0 ? "nu" : "gepland", start: r5(Math.max(s, nu)), maxProcent, punten: x.punten, minuten: x.minuten, periode: i, klasse: o.kl, reden, handmatig: o.kl === 0 });
      besteed += x.punten; cur = s + eff(x);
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
  if (!budget) return { ingesteld: false, eenheid: "punten (1 punt ≈ 1000 tokens)", uitleg: "Geen periodes ingesteld voor deze agent: plan = volgorde, zonder limiet." };
  return { ingesteld: true, eenheid: "punten (1 punt ≈ 1000 tokens)", reserve_doen_pct: budget.reserve, hoofdperiode: budget.hoofd.naam,
    periodes: budget.periodes.map(p => ({ naam: p.naam, uren: p.uren, begin: new Date(p.begin).toISOString(), reset: new Date(p.reset).toISOString(),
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
  return { budget, plan: planAgent(open, budget, nu), leer, open };
}
