// Tijdkompas — v221 volledigheidscontrole: staat écht alles in je eigen map? (Brendan, 14 dec 2026: "alle data naar de Google Drive",
// en straks ook OneDrive.) Vergelijkt wat de app nu heeft met wat er in je map staat, teruggelezen uit de map zelf:
//   tijdkompas-kopie.json    lijsten, taken (met AI-gesprekken en logboek), projecten, mappen, koers, planningsblokken, afspraken,
//                            locaties, werktijden/beschikbaarheid, boodschappen, instellingen, gekoppelde accounts, agenten,
//                            abonnementen en meldingen (geheime links en sleutels niet: die staan versleuteld in de kluis);
//   tijdkompas-gedeeld.json  de lijsten die anderen met je delen;
//   Bestanden/               elk bestand bij je taken (en uit gedeelde lijsten).
// Meldt precies wat ontbreekt of verouderd is. Alles gaat vanzelf: na het laden zorgt startVolledig() voor een kopie, en na elke
// kopie of bestandenronde (hooguit eens per 10 minuten, of meteen als er iets veranderde) voor een nieuwe controle. Leest alleen.
import { opslag } from "./data.js";
import { schil, schilHaak, schrijfMappen, kopieerAlles, leesUitMap, maakKopie, maakGedeeld, stabiel, KOPIE, GEDEELD, bestandIdsInMap, dienstNaam } from "./schil.js";
import { bestandStand, mapVoorBestanden, telBestanden, bestandenHerstel } from "./bestanden.js";
import { cloud } from "./cloud.js";
import { VerlopenFout, isNetwerkFout, isToestemmingFout } from "./koppeling.js";
import { modus } from "./toestemming.js";

// stand[vId] = { t, goed, tellers, ontbreekt: [{ wat, n, namen: [] }], verouderd: [{ wat, n }], fout, bezig }
export const volledig = { stand: {} };
const luisteraars = new Set();
export const opVolledig = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });

// onderdelen met een id per stuk (per stuk vergelijken) en hoe ze heten
const PER_STUK = [["overzichten", "lijsten"], ["taken", "taken"], ["projecten", "projecten"], ["mappen", "mappen"], ["koers", "koersafspraken"],
  ["planning", "planningsblokken"], ["bezet", "afspraken"], ["locaties", "locaties"], ["aiToegang", "AI-agenten"], ["koppelingen", "gekoppelde accounts"],
  ["feeds", "abonneerlinks"], ["agendaLinks", "agendalinks"], ["meldingen", "meldingen"]];
const NAAM = { instellingen: "instellingen", beschikbaar: "werktijden en beschikbaarheid", boodschappen: "boodschappen", afwezig: "afwezigheid",
  afspraakRegels: "afspraakregels", takenlijsten: "gekoppelde takenlijsten", agendas: "agenda-instellingen", herinneringen: "herinneringen", reistijden: "reistijden" };
const naamVan = (k) => NAAM[k] || k;
const titel = (x) => String(x?.titel || x?.naam || x?.email || x?.id || "").slice(0, 60);
const bestandItems = () => [...opslag.d.taken, ...opslag.d.projecten].filter(x => (x.bestanden || []).length && !opslag.d.overzichten.find(o => o.id === x.overzicht)?.opslag);

/** Vergelijkt de app (d) met de map van verbinding v → stand (ook in volledig.stand[v.id]).
 *  v225: bestanden = true controleert de bestanden ook als v (nog) niet de map voor bestanden is (bij verhuizen: de nieuwe plek). */
export async function controleer(v, d = opslag.d, { bestanden = false } = {}) {
  const st = (volledig.stand[v.id] ||= {});
  st.bezig = true; meld();
  try {
    const rond = (x) => JSON.parse(JSON.stringify(x));   // zoals het in het bestand komt (undefined weg, enz.)
    const k = rond(maakKopie(d)), gd = rond(maakGedeeld(d));
    const ontbreekt = [], verouderd = [];
    const mis = (wat, lijst) => { if (lijst.length) ontbreekt.push({ wat, n: lijst.length, namen: lijst.slice(0, 5).map(titel).filter(Boolean) }); };
    let daar = null;
    try { daar = JSON.parse(await leesUitMap(v, KOPIE) || "null"); } catch (e) { if (e instanceof VerlopenFout || isNetwerkFout(e) || isToestemmingFout(e)) throw e; daar = null; }
    if (daar?.app !== "tijdkompas" || !daar.gegevens) ontbreekt.push({ wat: "de kopie van je gegevens", n: 1, namen: [KOPIE] });
    else {
      const g = daar.gegevens;
      for (const [sl, wat] of PER_STUK) {
        const hier = Array.isArray(k.gegevens[sl]) ? k.gegevens[sl] : [], m = new Map((Array.isArray(g[sl]) ? g[sl] : []).map(x => [x?.id, x]));
        const metId = hier.filter(x => x?.id !== undefined);
        mis(wat, metId.filter(x => !m.has(x.id)));
        const anders = metId.filter(x => m.has(x.id) && stabiel(x) !== stabiel(m.get(x.id))).length;
        // zonder id (oude afspraken of meldingen): dan op aantal en inhoud
        const zonder = hier.length - metId.length;
        if (zonder && stabiel(hier.filter(x => x?.id === undefined)) !== stabiel((Array.isArray(g[sl]) ? g[sl] : []).filter(x => x?.id === undefined))) verouderd.push({ wat, n: zonder });
        if (anders) verouderd.push({ wat, n: anders });
      }
      for (const sl of Object.keys(k.gegevens)) {
        if (PER_STUK.some(([x]) => x === sl) || sl === "gewijzigd") continue;
        if (!(sl in g) && k.gegevens[sl] !== undefined) ontbreekt.push({ wat: naamVan(sl), n: 1, namen: [] });
        else if (stabiel(k.gegevens[sl]) !== stabiel(g[sl])) verouderd.push({ wat: naamVan(sl), n: 1 });
      }
    }
    // lijsten die anderen met je delen
    if (gd.lijsten.length) {
      let gm = null;
      try { gm = JSON.parse(await leesUitMap(v, GEDEELD) || "null"); } catch (e) { if (e instanceof VerlopenFout || isNetwerkFout(e) || isToestemmingFout(e)) throw e; }
      const lm = new Map((gm?.lijsten || []).map(o => [o.id, o]));
      mis("gedeelde lijsten", gd.lijsten.filter(o => !lm.has(o.id)));
      const tk = gd.lijsten.flatMap(o => o.taken.map(t => [o.id, t])), tm = new Set((gm?.lijsten || []).flatMap(o => (o.taken || []).map(t => o.id + "/" + t.id)));
      mis("taken in gedeelde lijsten", tk.filter(([o, t]) => lm.has(o) && !tm.has(o + "/" + t.id)).map(([, t]) => t));
      const anders = gd.lijsten.filter(o => lm.has(o.id) && stabiel(o) !== stabiel(lm.get(o.id))).length;
      if (anders) verouderd.push({ wat: "gedeelde lijsten", n: anders });
    }
    // bestanden (alleen als bestanden in je map horen: de map van dit apparaat voor bestanden)
    let nBestanden = 0;
    if (bestanden || mapVoorBestanden()?.id === v.id) {
      const ids = await bestandIdsInMap(v), weg = [];
      for (const x of bestandItems()) for (const b of x.bestanden) { nBestanden++; if (!ids.has(b.id)) weg.push({ titel: b.naam, wacht: !b.map, id: b.id, map: !!b.map }); }
      st.weg = new Set(weg.filter(w => w.map).map(w => w.id));   // stonden al in je map, nu niet meer: opnieuw erin zetten
      if (weg.length) ontbreekt.push({ wat: "bestanden", n: weg.length, namen: weg.slice(0, 5).map(w => w.titel), uitleg: bestandStand.toestemming ? "wacht op toestemming voor je map" : bestandStand.wachtWorker && weg.some(w => !w.map) ? "wacht op de Worker tijdkompas-agenda"
        : weg.every(w => w.map) ? "stonden er wel, worden vanzelf teruggezet (uit je prullenbak of de kopie bij Tijdkompas)" : "worden vanzelf gekopieerd" });
    }
    const ai = k.gegevens.taken.filter(t => (t.ai?.chat || []).length || (t.ai?.log || []).length).length;
    Object.assign(st, { t: Date.now(), goed: !ontbreekt.length && !verouderd.length, ontbreekt, verouderd, fout: "",
      tellers: { ...k.tellers, bestanden: nBestanden, gedeeld: gd.lijsten.length, aiGesprekken: ai, agenten: (k.gegevens.aiToegang || []).length } });
  } catch (e) {
    st.fout = e instanceof VerlopenFout ? "de koppeling met je map is verlopen" : isNetwerkFout(e) ? "even geen verbinding" : String(e?.message || e);
    st.t = Date.now(); st.goed = false;
  } finally { st.bezig = false; meld(); }
  return st;
}

/** Korte samenvatting voor het scherm, bijv. "Alles staat in je map ✓ — 123 taken, 8 lijsten, 14 bestanden" */
export function samenvatting(st, v) {
  if (!st?.t) return "";
  if (st.fout) return `⚠️ Volledigheid niet te controleren: ${st.fout}`;
  const t = st.tellers || {}, delen = [`${t.taken ?? 0} taken`, `${t.lijsten ?? 0} lijsten`, `${t.projecten ?? 0} projecten`];
  if (t.mappen) delen.push(`${t.mappen} mappen`);
  if (t.koers) delen.push(`${t.koers} koersafspraken`);
  if (t.planning) delen.push(`${t.planning} planningsblokken`);
  if (t.afspraken) delen.push(`${t.afspraken} afspraken`);
  if (t.bestanden) delen.push(`${t.bestanden} bestanden`);
  if (t.gedeeld) delen.push(`${t.gedeeld} gedeelde lijsten`);
  if (t.aiGesprekken) delen.push(`${t.aiGesprekken} AI-gesprekken`);
  if (t.agenten) delen.push(`${t.agenten} agenten`);
  delen.push("instellingen, werktijden, locaties en boodschappen");
  if (st.goed) return `Alles staat in je map ✓ — ${delen.join(", ")}`;
  const r = [];
  for (const o of st.ontbreekt) r.push(`ontbreekt: ${o.n} ${o.wat}${o.namen?.length ? ` (${o.namen.map(n => `„${n}”`).join(", ")}${o.n > o.namen.length ? ", …" : ""})` : ""}${o.uitleg ? ` — ${o.uitleg}` : ""}`);
  for (const o of st.verouderd) r.push(`nog niet bijgewerkt: ${o.n > 1 ? o.n + " " : ""}${o.wat}`);
  return `⚠️ Nog niet alles in je map${v ? ` (${dienstNaam(v)})` : ""}: ${r.join("; ")}. Tijdkompas werkt het vanzelf bij.`;
}

/** Alles nalopen voor elke map op dit apparaat (eerst een kopie als er iets veranderde) */
let loopt = null;
export function controleerAlles() {
  if (loopt) return loopt;
  loopt = (async () => {
    try {
      if (modus === "demo" || opslag.d.demo || !schilHaak.klaar()) return;
      await kopieerAlles().catch(() => {});
      for (const v of schrijfMappen()) {
        if (schil.toestemming[v.id] === "map") { volledig.stand[v.id] = { t: Date.now(), goed: false, fout: schil.fout[v.id] || "geen toestemming voor je map", ontbreekt: [], verouderd: [] }; continue; }
        let st = await controleer(v);
        if (st.fout || st.goed) continue;
        // zelf herstellen: ontbreekt er iets uit de kopie (bijv. het bestand in je map werd met de hand veranderd of teruggezet),
        // dan de kopie opnieuw schrijven; bestanden die er stonden maar weg zijn opnieuw erin zetten. Daarna nog één keer controleren.
        const kopieMist = [...st.ontbreekt, ...st.verouderd].some(o => o.wat !== "bestanden");
        if (kopieMist) await kopieerAlles({ altijd: true }).catch(() => {});
        if (st.weg?.size) { try { await bestandenHerstel(st.weg); } catch {} }
        if (kopieMist || st.weg?.size) st = await controleer(v);
      }
    } finally { loopt = null; meld(); }
  })();
  return loopt;
}

/** v221: vanzelf (app.js roept dit één keer aan): na het laden een kopie en een controle, daarna na elke kopie of bestandenronde
 *  (na 20 s rust) en hooguit eens per 10 minuten; ook als er nog iets ontbrak elke 10 minuten opnieuw. */
export function startVolledig({ kijk = 30e3, rust = 20e3, elke = 10 * 60e3 } = {}) {
  let laatst = 0, gezien = "", timer = null;
  const kenmerk = () => JSON.stringify([Object.values(schil.stand).map(x => x?.t || ""), bestandStand.laatst, telBestanden().inMap]);
  const straks = (ms) => { clearTimeout(timer); timer = setTimeout(() => { laatst = Date.now(); gezien = kenmerk(); controleerAlles().catch(() => {}); }, ms); };
  const hartslag = setInterval(() => {
    if (!schrijfMappen().length || !schilHaak.klaar() || !cloud.gebruiker && modus === "cloud" || schil.bezig || bestandStand.bezig || loopt) return;
    const nu = Date.now();
    if (!laatst) { straks(1e3); laatst = nu; return; }                                 // net alles geladen: meteen een kopie + controle
    if (kenmerk() !== gezien && nu - laatst >= rust) { straks(rust); laatst = nu; return; }   // een nieuwe kopie of bestanden: controleren
    if (nu - laatst >= elke && Object.values(volledig.stand).some(s => !s.goed)) { straks(1e3); laatst = nu; }
  }, kijk);
  return { stop: () => { clearInterval(hartslag); clearTimeout(timer); }, nu: () => straks(0) };
}
