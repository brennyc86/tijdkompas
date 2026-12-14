// Tijdkompas — schil-lijst (v194 schil-fase 2; v195 fase 3: je map is de bron, zie stemAf): een lijst die "in je eigen opslag woont".
//
// Een schil-lijst is een Tijdkompas-lijst die gekoppeld is aan een takenlijst in Google Taken of Microsoft To Do (takensync.js
// doet titel, notitie, deadline, afgerond en projecten-als-taak), en waarvan ALLES wat Google/Microsoft niet kan bewaren (matrix,
// duur, streefdatum, wie, wacht op, AI, bestanden-verwijzingen…) in je map staat: tijdkompas-lijsten.json.
// v225: los van de dienst. Het bestand staat in je hoofdmap (hoofdMap in schil.js: de gekozen hoofdopslag, anders de map van je
// login), niet meer in de map van het account van de takenlijst. Zo kan een lijst van Google Taken naar To Do (of andersom)
// verhuizen zonder dat er iets van de extra's verloren gaat: het register onthoudt de lijst, niet de dienst. Stonden schil-lijsten
// vóór v225 in de map van een ander account, dan neemt Tijdkompas ze één keer over (overgenomen[map] in het bestand).
// Welke lijsten schil-lijst zijn, staat ook in dat bestand (het register), niet in de Tijdkompas-cloud: zo ziet live v192 er
// niets van en behandelt hij de lijst gewoon als cloudlijst. De Tijdkompas-cloud (Firestore) wordt parallel bijgewerkt zoals altijd.
//
// Afstemmen per item, 3-wegs (vorige afgestemde stand = basis, als vingerafdruk per item):
//   alleen het bestand veranderd       → in Tijdkompas overnemen (en zo ook naar de cloud en de takenlijst)
//   alleen hier veranderd / beide      → wat hier staat wint en gaat naar het bestand
//   nieuw in het bestand (niet in basis) → in Tijdkompas erbij (alleen als er al een basis is: nooit bij de eerste keer,
//                                          dan zou iets terugkomen dat intussen elders is weggegooid)
//   hier weg, bestand ongewijzigd       → uit het bestand
//   NOOIT: iets in Tijdkompas weggooien omdat het in het bestand ontbreekt (veiligheid: een leeg of kapot bestand wist niets).
import { opslag, bewaar } from "./data.js";
import { VerlopenFout, isNetwerkFout } from "./koppeling.js";
import { vingerafdruk } from "./sync.js";
import { sfx, modus } from "./toestemming.js";
import { schrijfInMap, leesUitMap, schilHaak, eigenOpslagMag, samenvoegers, hoofdMap, alleMappen } from "./schil.js";

export const LIJSTBESTAND = "tijdkompas-lijsten.json";
const OPSLAG = "tk_schillijst" + sfx;
export const schilLijst = { bezig: false, fout: {}, stand: {} };   // stand[vId] = { basis:{id:hash}, lijsten:{id:{naam,bron,sinds}}, t, tellers, verschil, gecontroleerd }
try { Object.assign(schilLijst.stand, JSON.parse(localStorage.getItem(OPSLAG) || "{}")); } catch {}
const bewaarStand = () => { try { localStorage.setItem(OPSLAG, JSON.stringify(schilLijst.stand)); } catch {} };
const luisteraars = new Set();
export const opSchilLijst = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });

function stabiel(x) {
  if (Array.isArray(x)) return "[" + x.map(stabiel).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).filter(k => x[k] !== undefined && k !== "_t").sort().map(k => JSON.stringify(k) + ":" + stabiel(x[k])).join(",") + "}";
  return JSON.stringify(x ?? null);
}
export const hashVan = (x) => vingerafdruk(stabiel(x)) + ":" + stabiel(x).length;
const kopie = (x) => JSON.parse(JSON.stringify(x));
const d = () => opslag.d;

/** Welke takenlijst (sleutel "account|lijst") hoort bij deze Tijdkompas-lijst? */
export const bronVan = (lijstId, D = d()) => Object.entries(D.takenlijsten || {}).find(([, x]) => x?.lijst === lijstId)?.[0] || "";
/** v225: de map waar tijdkompas-lijsten.json staat (één, los van de dienst van de takenlijst) */
export const lijstAccounts = () => { const h = eigenOpslagMag() ? hoofdMap() : null; return h ? [h] : []; };
/** Alle schil-lijsten die dit apparaat kent: [{ lijstId, vId, naam, bron, sinds }] (per lijst één: die uit je hoofdmap gaat voor) */
export const schilLijsten = () => {
  const h = hoofdMap()?.id || "", per = new Map();
  for (const [vId, st] of Object.entries(schilLijst.stand).sort(([a], [b]) => (a === h) - (b === h)))
    for (const [lijstId, x] of Object.entries(st.lijsten || {})) per.set(lijstId, { lijstId, vId, ...x });
  return [...per.values()];
};
export const isSchilLijst = (lijstId) => schilLijsten().some(x => x.lijstId === lijstId);

/** Kan deze lijst een schil-lijst worden? Geeft "" (ja) of de reden. */
export function kanSchilLijst(lijstId, D = d()) {
  const o = D.overzichten.find(x => x.id === lijstId);
  if (!o) return "lijst bestaat niet";
  if (o.opslag) return "deze lijst staat al in je Drive/OneDrive (oude manier)";
  const bron = bronVan(lijstId, D);
  if (!bron) return "koppel de lijst eerst aan een takenlijst van Google Taken of To Do";
  if (!eigenOpslagMag()) return "in deze beheerde omgeving regelt de beheerder de opslag";
  if (!hoofdMap()) return "zet eerst je eigen map aan (Je eigen opslag)";
  return "";
}

/**
 * 3-wegs afstemmen (puur). v195 (fase 3): je eigen opslag is de bron.
 * basis: {id: {h, f:{veld: hash}}} (v195) of {id: hash} (v194) of null; lokaal/ver: {id: item}.
 *   gelijk / alleen hier veranderd      → hier (gaat naar het bestand; ook wijzigingen die via de cloud binnenkwamen, bijv. van live)
 *   alleen in het bestand veranderd     → bestand (in Tijdkompas overnemen)
 *   beide veranderd                     → per veld samenvoegen; zelfde veld aan beide kanten anders: het BESTAND wint (bron) en
 *                                          de versie van hier wordt bewaard in 'conflicten' (niets raakt kwijt)
 *   eerste keer op dit apparaat         → hier wint (het bestand kan achterlopen op wat live intussen in de cloud zette)
 *   ontbreekt in het bestand            → terugzetten; NOOIT in Tijdkompas weggooien
 *   nieuw in het bestand                → erbij (niet bij de eerste keer)
 * Geeft { bestand, naarHier, basis, conflicten: [{id, t, velden:{veld: waarde van hier}}] }.
 */
const LEEG = "∅";
const veldHash = (w) => w === undefined ? LEEG : vingerafdruk(stabiel(w));
export const basisVan = (x) => ({ h: hashVan(x), f: Object.fromEntries(Object.keys(x).filter(k => k !== "_t" && x[k] !== undefined).map(k => [k, veldHash(x[k])])) });
export function stemAf(basis, lokaal, ver, nu = new Date().toISOString()) {
  const B = basis || {}, eerst = !basis, bestand = {}, naarHier = [], conflicten = [];
  for (const id of new Set([...Object.keys(B), ...Object.keys(lokaal), ...Object.keys(ver)])) {
    const l = lokaal[id], r = ver[id], b = B[id], hb = typeof b === "string" ? b : b?.h, hl = l && hashVan(l), hr = r && hashVan(r);
    if (l && r) {
      if (hl === hr || hr === hb || eerst) bestand[id] = l;
      else if (hl === hb) { bestand[id] = r; naarHier.push(r); }
      else if (b && typeof b === "object") {                          // beide veranderd: per veld
        const m = {}, botst = {};
        for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
          if (k === "_t") continue;
          const vl = veldHash(l[k]), vr = veldHash(r[k]), vb = b.f?.[k] ?? LEEG;
          const w = vl === vr || vr === vb ? l[k] : vl === vb ? r[k] : (botst[k] = l[k] ?? null, r[k]);
          if (w !== undefined) m[k] = w;
        }
        bestand[id] = m;
        if (hashVan(m) !== hl) naarHier.push(m);
        if (Object.keys(botst).length) conflicten.push({ id, t: nu, velden: botst });
      } else {                                                         // oude basis (alleen een hash): het bestand wint, hier bewaard
        bestand[id] = r; naarHier.push(r); conflicten.push({ id, t: nu, versie: l });
      }
    } else if (l) bestand[id] = l;
    else if (r && !hb && !eerst) { bestand[id] = r; naarHier.push(r); }
  }
  const nieuweBasis = Object.fromEntries(Object.entries(bestand).map(([id, x]) => [id, basisVan(x)]));
  return { bestand, naarHier, basis: nieuweBasis, conflicten };
}
export const MAX_CONFLICTEN = 500;

/**
 * v215: twee keer tijdkompas-lijsten.json in de map (dubbele map samengevoegd, of twee apparaten tegelijk): één bestand met alles.
 * Register: alle lijsten (bij dezelfde lijst de nieuwste). Items: alle; staat een item in beide anders, dan wint het nieuwste
 * bestand en komt de andere versie in 'conflicten' (niets raakt kwijt). Conflicten van beide blijven. Beschadigd → niet
 * samenvoegen (schil.js bewaart dan de andere onder een andere naam).
 */
export function voegLijstbestandenSamen(teksten, nu = new Date().toISOString()) {
  const p = teksten.map(t => { try { return JSON.parse(t); } catch { return null; } });
  if (p.some(j => !j || j.soort !== "schil-lijsten" || !j.items || typeof j.items !== "object")) return null;
  const nieuwstEerst = p.map((j, i) => ({ j, i })).sort((a, b) => String(b.j.gewijzigd || "").localeCompare(String(a.j.gewijzigd || "")) || b.i - a.i).map(x => x.j);
  const lijsten = {}, items = {}, nieuw = [];
  for (const j of [...nieuwstEerst].reverse()) Object.assign(lijsten, j.lijsten || {});
  for (const j of nieuwstEerst) for (const [id, x] of Object.entries(j.items)) {
    if (!items[id]) items[id] = x;
    else if (hashVan(items[id]) !== hashVan(x)) nieuw.push({ id, t: nu, versie: x });
  }
  const conflicten = [...new Map(p.flatMap(j => j.conflicten || []).map(c => [stabiel(c), c])).values()]
    .sort((a, b) => String(a.t || "").localeCompare(String(b.t || ""))).concat(nieuw).slice(-MAX_CONFLICTEN);
  return { ...nieuwstEerst[0], gewijzigd: nu, lijsten, items, conflicten };
}
samenvoegers.set(LIJSTBESTAND, async (v, versies) => {
  const uit = voegLijstbestandenSamen(versies.map(x => x.tekst));
  return uit && { hoofd: versies[0].id, tekst: JSON.stringify(uit) };
});

/**
 * v225 (verhuizen van je hoofdopslag): tijdkompas-lijsten.json op de nieuwe plek zetten, samengevoegd uit alle plekken waar het
 * nu staat (bronnen: je andere mappen; ook wat er op de nieuwe plek al stond), teruggelezen en vergeleken. Verandert niets aan de
 * oude plekken. → { lijsten, items } of null als er nergens schil-lijsten zijn.
 */
export async function lijstbestandNaar(naar, bronnen = []) {
  const teksten = [], van = [];
  for (const v of [naar, ...bronnen.filter(b => b.id !== naar.id)]) {
    const t = await leesUitMap(v, LIJSTBESTAND);
    if (t != null && t !== "") { teksten.push(t); van.push(v.id); }
  }
  if (!teksten.length) return null;
  const nu = new Date().toISOString();
  let uit;
  if (teksten.length === 1) { try { uit = JSON.parse(teksten[0]); } catch { uit = null; } }
  else uit = voegLijstbestandenSamen(teksten, nu);
  if (!uit || uit.soort !== "schil-lijsten") throw new Error(`${LIJSTBESTAND} is op een van de plekken beschadigd; herstel of verwijder het daar, dan kan het verhuizen verder (er is niets veranderd)`);
  uit.overgenomen = { ...(uit.overgenomen || {}), ...Object.fromEntries(van.filter(id => id !== naar.id).map(id => [id, nu])) };
  const tekst = JSON.stringify(uit);
  await schrijfInMap(naar, LIJSTBESTAND, tekst);
  let terug = null; try { terug = JSON.parse(await leesUitMap(naar, LIJSTBESTAND)); } catch {}
  if (!terug || stabiel(terug) !== stabiel(uit)) throw new Error(`${LIJSTBESTAND} op de nieuwe plek komt niet overeen met wat Tijdkompas schreef; er is niets veranderd`);
  return { lijsten: Object.keys(uit.lijsten || {}).length, items: Object.keys(uit.items || {}).length };
}

const itemsVan = (lijstIds, D = d()) => Object.fromEntries([...D.taken, ...D.projecten].filter(x => lijstIds.has(x.overzicht)).map(x => [x.id, kopie(x)]));
function zetHier(items) {
  const D = d();
  for (const x of items) {
    const soort = x.type === "project" ? "projecten" : "taken", ander = soort === "taken" ? "projecten" : "taken";
    if (!D.overzichten.some(o => o.id === x.overzicht)) continue;              // lijst bestaat hier (nog) niet
    D[ander] = D[ander].filter(y => y.id !== x.id);                            // taak werd project of andersom
    const i = D[soort].findIndex(y => y.id === x.id), { _t, ...schoon } = x;
    if (i >= 0) D[soort][i] = schoon; else D[soort].push(schoon);
  }
}

/** Stemt de schil-lijsten van één account af met zijn bestand. Gooit VerlopenFout als opnieuw verbinden nodig is. */
export async function stemAccountAf(v, { nieuw = null, stop = null } = {}) {
  const st = (schilLijst.stand[v.id] ||= {});
  const tekst = await leesUitMap(v, LIJSTBESTAND);
  let ver = null;
  if (tekst) { try { ver = JSON.parse(tekst); } catch { throw new Error(`${LIJSTBESTAND} in je map is beschadigd; Tijdkompas schrijft er niet overheen. Gooi het weg of herstel het in je Drive/OneDrive`); } }
  const lijsten = { ...(ver?.lijsten || st.lijsten || {}) };
  // v225: schil-lijsten die vóór v225 in de map van een ander account stonden (bij dat account van de takenlijst): één keer overnemen
  const overgenomen = { ...(ver?.overgenomen || {}) }, alleItems = { ...(ver?.items || {}) };
  let erbij = false;
  st.gekeken ||= {};
  for (const a of alleMappen().filter(a => a.id !== v.id && !overgenomen[a.id] && !st.gekeken[a.id])) {
    let j = null;
    try { const t = await leesUitMap(a, LIJSTBESTAND); if (t == null) { st.gekeken[a.id] = new Date().toISOString(); continue; } j = JSON.parse(t); }
    catch { continue; }   // nu niet te lezen: de volgende keer
    if (j?.soort !== "schil-lijsten" || !j.items || typeof j.items !== "object") continue;
    for (const [id, info] of Object.entries(j.lijsten || {})) {
      if (lijsten[id] || id === stop) continue;
      lijsten[id] = info;
      for (const [iid, it] of Object.entries(j.items)) if (it?.overzicht === id && !alleItems[iid]) alleItems[iid] = it;
    }
    overgenomen[a.id] = new Date().toISOString(); erbij = true;
  }
  if (nieuw) lijsten[nieuw.lijstId] = { naam: nieuw.naam, bron: nieuw.bron, sinds: new Date().toISOString() };
  if (stop) delete lijsten[stop];
  // v225: actief = in het register en de lijst bestaat hier, aan welke takenlijst (of dienst) hij nu ook hangt; het register
  // onthoudt bij elke lijst de huidige takenlijst (bron), zodat een verhuizing naar een andere dienst niets kwijtmaakt
  const actief = new Set(Object.keys(lijsten).filter(id => d().overzichten.some(o => o.id === id)));
  for (const id of actief) { const b = bronVan(id); if (b && lijsten[id].bron !== b) lijsten[id] = { ...lijsten[id], bron: b }; }
  // items van actieve lijsten worden afgestemd; van lijsten die hier niet bestaan blijven ze ongemoeid staan;
  // van een gestopte lijst (of zonder lijst in het register) gaan ze uit het bestand — nooit terug naar Tijdkompas
  const verItems = Object.fromEntries(Object.entries(alleItems).filter(([, x]) => actief.has(x.overzicht)));
  const blijven = Object.fromEntries(Object.entries(alleItems).filter(([, x]) => lijsten[x.overzicht] && !actief.has(x.overzicht)));
  if (!ver && !Object.keys(lijsten).length) { Object.assign(st, { lijsten: {}, t: new Date().toISOString() }); bewaarStand(); return st; }   // nog niets te doen
  // v225: de basis (wat het laatst afgestemd was) van de andere mappen telt mee: na een verhuizing of overname is het hetzelfde item
  const andere = Object.assign({}, ...Object.entries(schilLijst.stand).filter(([id]) => id !== v.id).map(([, x]) => x.basis || {}));
  const basis = st.basis ? { ...andere, ...st.basis } : Object.keys(andere).length ? andere : null;
  const r = stemAf(basis, itemsVan(actief), verItems);
  if (r.naarHier.length) { zetHier(r.naarHier); bewaar(); }
  const uit = { app: "tijdkompas", soort: "schil-lijsten", versie: 1, gewijzigd: new Date().toISOString(),
    uitleg: "Je schil-lijsten: wat Google Taken / To Do niet kan bewaren. Tijdkompas werkt dit bestand zelf bij.",
    lijsten, items: { ...blijven, ...r.bestand },
    // v195: wat bij een botsing van hier werd overschreven door je eigen opslag (de bron); de nieuwste 500
    conflicten: [...(ver?.conflicten || []), ...r.conflicten].slice(-MAX_CONFLICTEN),
    ...(Object.keys(overgenomen).length ? { overgenomen } : {}) };
  const nieuweTekst = JSON.stringify(uit);
  const veranderd = erbij || !ver || stabiel({ l: ver.lijsten, i: ver.items, c: ver.conflicten || [] }) !== stabiel({ l: uit.lijsten, i: uit.items, c: uit.conflicten });
  let gecontroleerd = st.gecontroleerd ?? true;
  if (veranderd) {
    await schrijfInMap(v, LIJSTBESTAND, nieuweTekst);
    try { gecontroleerd = stabiel(JSON.parse(await leesUitMap(v, LIJSTBESTAND))) === stabiel(uit); } catch { gecontroleerd = false; }
  }
  // verschil tussen het bestand en wat Tijdkompas (en dus de cloud) nu heeft, per item: hoort 0 te zijn
  const hier = itemsVan(actief), verschil = Object.keys({ ...hier, ...r.bestand }).filter(id => !hier[id] || !r.bestand[id] || hashVan(hier[id]) !== hashVan(r.bestand[id])).length;
  Object.assign(st, { basis: r.basis, lijsten, t: new Date().toISOString(), gecontroleerd, verschil, overgenomen: r.naarHier.length, conflicten: uit.conflicten.length, nieuweConflicten: r.conflicten.length,
    tellers: { lijsten: actief.size, items: Object.keys(r.bestand).length } });
  bewaarStand();
  if (!gecontroleerd) throw new Error(`${LIJSTBESTAND} in je map komt niet overeen met wat Tijdkompas schreef; probeer het opnieuw`);
  return st;
}

let loopt = null, opnieuw = false;
/** Alle accounts met schil-lijsten afstemmen (niet in demo, niet als nog niet alles geladen is) */
export function stemAllesAf(opties = {}) {
  if (loopt) { if (opties.v) return loopt.then(() => stemAllesAf(opties)); opnieuw = true; return loopt; }
  if (modus === "demo" || d().demo || !schilHaak.klaar()) return Promise.resolve();
  const accounts = lijstAccounts().filter(v => !opties.v || v.id === opties.v.id);
  if (!accounts.length) return Promise.resolve();
  loopt = (async () => {
    schilLijst.bezig = true; meld();
    try {
      do {
        opnieuw = false;
        for (const v of accounts) {
          try { await stemAccountAf(v, opties.v?.id === v.id ? opties : {}); delete schilLijst.fout[v.id]; }
          catch (e) { schilLijst.fout[v.id] = e instanceof VerlopenFout ? "verbinding verlopen" : isNetwerkFout(e) ? "even geen verbinding" : e.message || String(e); if (opties.v) throw e; }
        }
        opties = {};
      } while (opnieuw);
    } finally { schilLijst.bezig = false; loopt = null; meld(); }
  })();
  return loopt;
}

/** Maak van een lijst een schil-lijst (eerste keer: alles van hier naar het bestand, gecontroleerd) */
export async function maakSchilLijst(lijstId) {
  const reden = kanSchilLijst(lijstId); if (reden) throw new Error(reden);
  const bron = bronVan(lijstId), v = hoofdMap(), o = d().overzichten.find(x => x.id === lijstId);
  for (const [vId, st] of Object.entries(schilLijst.stand)) if (vId !== v.id && st.lijsten?.[lijstId]) delete st.lijsten[lijstId];
  return stemAllesAf({ v, nieuw: { lijstId, naam: o.naam || "", bron } });
}
/** Stoppen: uit het register en de items uit het bestand. In Tijdkompas en de cloud verandert niets. */
export async function stopSchilLijst(lijstId) {
  const x = schilLijsten().find(y => y.lijstId === lijstId); if (!x) return;
  const v = lijstAccounts()[0];
  if (!v) { for (const st of Object.values(schilLijst.stand)) delete st.lijsten?.[lijstId]; bewaarStand(); meld(); return; }
  for (const [vId, st] of Object.entries(schilLijst.stand)) if (vId !== v.id) delete st.lijsten?.[lijstId];   // oude stand (vóór v225) op dit apparaat
  return stemAllesAf({ v, stop: lijstId });
}

// ---------- automatisch: na wijzigingen in een schil-lijst, elke 3 minuten en bij terugkomen ----------
let timer = null, gestart = false, vorige = "";
const afdruk = () => { const ids = new Set(schilLijsten().map(x => x.lijstId)); return ids.size ? hashVan(itemsVan(ids)) : ""; };
export function startSchilLijst() {
  if (gestart || !lijstAccounts().length) return;
  gestart = true;
  opslag.luister(({ stil } = {}) => {
    if (stil || loopt) return;
    const nu = afdruk(); if (!nu || nu === vorige) return;
    vorige = nu; clearTimeout(timer); timer = setTimeout(() => stemAllesAf(), 5e3);
  });
  setTimeout(() => stemAllesAf(), 9e3);
  setInterval(() => { if (document.visibilityState === "visible") stemAllesAf(); }, 3 * 60e3);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") stemAllesAf(); });
}
