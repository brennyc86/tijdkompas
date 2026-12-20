// Tijdkompas — v238: voortgangsbalk bij taken waar een AI aan werkt (puur rekenwerk: geen DOM, geen netwerk, geen AI).
//
// De balk is een SCHATTING: de tijd dat de AI bezig is, afgezet tegen de geschatte tijd. Alles volgt uit wat al bij de taak staat:
//  - begin: de melding 'bezig' in het logboek (ai.log);
//  - bijstelling door de AI: een eigen regel in 'tekst', die ook in het logboek staat:
//        Voortgang: 60%, nog 12 min        Voortgang: 60%        Voortgang: nog 1 uur 20 min
//    Daarom is er geen nieuw veld in het doorgeefluik of de Firestore-regels nodig, en toont een oudere versie het als tekst.
//  - geschatte tijd: van de AI (bijstelling), anders 'geschatte tijd' van de taak, anders geleerd uit minstens LEER_MIN eerdere
//    taken met gemelde minuten. Zonder dat alles: geen percentage, alleen hoe lang de AI bezig is.
//  - stilstand telt niet mee: een open vraag aan jou, en 'wacht' (toestemming, limiet) van de agent. Afgelopen wachttijden staan
//    in x.aiStil = [{ van, tot }] (de app schrijft ze als 'wacht' eindigt; oudere versies laten het veld staan).
// Uit zichzelf komt de balk nooit verder dan PLAFOND; 100% is er pas als de AI klaar meldt (status 'beoordelen').
import { leerSchatting, schat } from "./aiplan.js";

export const PLAFOND = 98;          // % waar de balk blijft staan zonder bericht van de AI
export const CONTROLE_DEEL = 0.75;  // volgende controle als dit deel van het resterende werk naar verwachting gedaan is
export const CONTROLE_MIN = 10;     // minuten: nooit vaker controleren dan zo
const LEER_MIN = 3, MIN = 60000, MAX_MIN = 10000;

const getal = (s) => parseFloat(String(s).replace(",", "."));
/** Voortgangsregel in een tekst → { pct?, rest? (minuten) } of null. De laatste geldige regel telt. */
export function leesVoortgang(tekst) {
  let uit = null;
  const DUUR = "(?:nog\\s+)?(?:±\\s*|ca\\.?\\s*)?(?:(\\d+(?:[.,]\\d+)?)\\s*(?:uur|uren|u)(?=[\\s\\d.,;(]|$))?\\s*(?:(\\d+(?:[.,]\\d+)?)\\s*(?:minuten|minuut|min|m)(?=[\\s.,;(]|$))?";
  const EIND = "\\s*(?:$|[.,;(])";
  const metPct = new RegExp(`^(?:±\\s*)?(\\d{1,3}(?:[.,]\\d+)?)\\s*%(?:\\s*[,;]?\\s*${DUUR})?${EIND}`, "i"), alleenDuur = new RegExp(`^(?=nog\\s)${DUUR}${EIND}`, "i");
  for (const m of String(tekst || "").matchAll(/(?:^|\n| — )[ \t]*voortgang:[ \t]*([^\n]*)/gi)) {
    const r = m[1].trim(), a = r.match(metPct), b = a ? null : r.match(alleenDuur);
    if (!a && !b) continue;
    const [u, n] = a ? [a[2], a[3]] : [b[1], b[2]];
    const rest = u != null || n != null ? Math.min(MAX_MIN, (u != null ? getal(u) * 60 : 0) + (n != null ? getal(n) : 0)) : null;
    const pct = a ? getal(a[1]) : null;
    if ((pct == null && rest == null) || pct > 100) continue;
    uit = { ...(pct != null ? { pct } : {}), ...(rest != null ? { rest } : {}) };
  }
  return uit;
}

/** Geldt deze 'wacht' van de agent ook voor deze taak? Een limiet raakt al zijn werk, toestemming alleen de taak (of het project) erbij. */
export const wachtRaakt = (w, x) => !!w && (w.soort === "limiet" || !w.taak || w.taak === "algemeen" || w.taak === x.id || w.taak === x.project);
/** 'wacht' van een agent is voorbij: de stilstand bij deze taak bewaren (dubbel verwerken verandert niets). Geeft true bij een wijziging. */
export function stilBij(x, w, tot) {
  const a = Date.parse(w?.t), b = Math.min(Date.parse(tot), w?.soort === "limiet" && w.tot ? Date.parse(w.tot) || Infinity : Infinity);
  if (!(b > a) || !wachtRaakt(w, x) || (x.aiStil || []).some(s => s.van === w.t)) return false;
  x.aiStil = [...(x.aiStil || []), { van: w.t, tot: new Date(b).toISOString() }].slice(-20);
  return true;
}
/** Minuten tussen a en b, zonder de stilstand */
function werkMin(a, b, stil) {
  let som = Math.max(0, b - a);
  for (const [s, e] of stil) som -= Math.max(0, Math.min(b, e) - Math.max(a, s));
  return Math.max(0, som) / MIN;
}
/** Het moment waarop er na a zoveel minuten gewerkt is (stilstand schuift op) */
function naWerk(a, min, stil) {
  let t = a + min * MIN;
  for (const [s, e] of stil) if (e > a && Math.max(a, s) < t) t += e - Math.max(a, s);
  return t;
}
/** Overlappende periodes samenvoegen, oplopend */
function samen(l) {
  const uit = [];
  for (const [a, b] of l.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0])) {
    const v = uit.at(-1); if (v && a <= v[1]) v[1] = Math.max(v[1], b); else uit.push([a, b]);
  }
  return uit;
}
const vanAi = (l) => !!l?.door && l.door !== "jij";

/** Geleerde minuten voor deze taak, of null als er te weinig gemeten taken zijn. items = alle taken/projecten van deze agent */
export function geleerdeMinuten(x, items) {
  const h = (items || []).filter(y => y.id !== x.id && +y.aiVerbruik?.minuten > 0 && +y.aiVerbruik?.tokens > 0)
    .sort((a, b) => String(a.aiVerbruik.t || "").localeCompare(String(b.aiVerbruik.t || "")));
  return h.length < LEER_MIN ? null : Math.max(1, Math.round(schat(x, leerSchatting(h)).minuten));
}

/**
 * De stand van een taak waar een AI aan werkt, of null (niet begonnen, klaar, of geen AI-werk).
 *  status = aiStatus(x); wacht = aiWacht[agent] of null; geleerd = functie die de geleerde minuten geeft (alleen gebruikt als het moet)
 * → { klaar: true, pct: 100, sinds } bij 'beoordelen', anders
 *   { begin, beginMinstens, bezigMin, pct (of null), over (minuten of null), bron, bevestigd: { pct, rest, t } | null, stil: { soort, sinds, tot } | null,
 *     vast (op het plafond), verwacht, controle, slot (ms of null) }
 */
export function voortgangVan(x, { nu = Date.now(), status, wacht = null, geleerd = null } = {}) {
  if (!x || x.status === "klaar") return null;
  const log = (x.ai?.log || []).map(l => ({ ...l, ms: Date.parse(l.t) })).filter(l => Number.isFinite(l.ms)).sort((a, b) => a.ms - b.ms);
  if (status === "beoordelen") return { klaar: true, pct: 100, sinds: [...log].reverse().find(l => vanAi(l) && /Status: Ter beoordeling/.test(l.tekst || ""))?.ms ?? null };
  if (status !== "bezig") return null;
  // begin van deze ronde: de eerste melding na het begin, een terugsturen of een eerdere oplevering
  let begin = null, exact = false, ankers = [], gereset = false;
  for (const l of log) {
    const s = String(l.tekst || "");
    if (!vanAi(l)) { if (/^Teruggestuurd/.test(s)) { begin = null; ankers = []; gereset = true; } else if (/^Heropend/.test(s)) { begin = l.ms; exact = true; ankers = []; } continue; }
    if (/(^| — )Status: (Ter beoordeling|Nog te doen)/.test(s)) { begin = null; ankers = []; gereset = true; continue; }
    const bezig = /(^| — )Status: AI is bezig/.test(s);
    if (begin == null && !bezig && (/^Aangemaakt door /.test(s) || /^(Vraag gesteld|Bericht) \(zie gesprek\)$/.test(s))) continue;   // nog geen begin van het werk
    if (begin == null) { begin = l.ms; exact = bezig; }
    const v = leesVoortgang(s); if (v) ankers.push({ ...v, ms: l.ms });
  }
  if (begin == null) return null;
  const beginMinstens = !exact && !gereset && log.length >= 30;   // het logboek bewaart 30 regels: het echte begin kan er al uit zijn

  // stilstand: bewaarde wachttijden, vragen aan jou (tot je antwoord, of tot de AI meldt dat hij toch verder werkt) en 'wacht' van nu
  const stil = (x.aiStil || []).map(s => [Date.parse(s.van), Date.parse(s.tot)]).filter(([a, b]) => a < b);
  const chat = x.ai?.chat || []; let nuStil = null;
  chat.forEach((c, i) => {
    const t = Date.parse(c.t); if (c.van !== "ai" || !c.vraag || !Number.isFinite(t)) return;
    const einden = [...chat.slice(i + 1).filter(y => y.van !== "ai").map(y => Date.parse(y.t)),
      ...log.filter(l => vanAi(l) && l.ms > t && (/(^| — )Status: AI is bezig/.test(l.tekst || "") || leesVoortgang(l.tekst))).map(l => l.ms)].filter(e => e > t);
    if (einden.length) stil.push([t, Math.min(...einden)]);
    else { stil.push([t, Math.max(t, nu)]); if (!nuStil || t < nuStil.sinds) nuStil = { soort: "vraag", sinds: t, tot: null }; }
  });
  if (wachtRaakt(wacht, x)) {
    const t = Date.parse(wacht.t), tot = wacht.soort === "limiet" && wacht.tot ? Date.parse(wacht.tot) || null : null;
    if (Number.isFinite(t)) {
      stil.push([t, tot ? Math.min(tot, Math.max(t, nu)) : Math.max(t, nu)]);
      if (!tot || tot > nu) nuStil = { soort: ["toestemming", "limiet"].includes(wacht.soort) ? wacht.soort : "anders", sinds: t, tot };
    }
  }
  const rust = samen(stil), bezigMin = werkMin(begin, nu, rust);

  // geschatte totale tijd, en vanaf de laatste bijstelling: { ms, pct, rest }
  let totaal = +x.schatting > 0 ? +x.schatting : null, bron = totaal ? "taak" : null;
  if (!totaal && !ankers.some(a => a.rest != null)) { const g = typeof geleerd === "function" ? geleerd() : geleerd; if (g > 0) { totaal = g; bron = "geleerd"; } }
  let punt = { ms: begin, pct: 0, rest: totaal }, bevestigd = null;
  for (const a of ankers) {
    const gewerkt = werkMin(begin, a.ms, rust);
    let pct = a.pct, rest = a.rest;
    if (pct == null) pct = gewerkt + rest > 0 ? 100 * gewerkt / (gewerkt + rest) : 0;
    pct = Math.min(99, pct);                                                  // 100% is pas bij 'beoordelen'
    if (rest == null) rest = pct >= 10 && gewerkt >= 1 ? gewerkt * (100 - pct) / pct : totaal != null ? totaal * (100 - pct) / 100 : null;
    if (rest != null) { totaal = rest / (1 - pct / 100); bron = "ai"; }
    punt = { ms: a.ms, pct, rest }; bevestigd = { pct: a.pct ?? null, rest: a.rest ?? null, t: a.ms };
  }
  const basis = { begin, beginMinstens, bezigMin, bron, bevestigd, stil: nuStil };
  if (punt.rest == null) return { ...basis, pct: bevestigd ? punt.pct : null, over: null, vast: false, verwacht: null, controle: null, slot: null };
  const sinds = werkMin(punt.ms, nu, rust), plafond = Math.max(PLAFOND, punt.pct);
  const echt = punt.rest > 0 ? punt.pct + (100 - punt.pct) * sinds / punt.rest : sinds > 0 ? 100 : punt.pct;
  const pct = Math.min(plafond, echt);
  // controle door de AI: na 75% van het resterende werk, nooit binnen CONTROLE_MIN; is het dan al (bijna) af, dan op het slotmoment
  const slotMin = punt.rest * Math.max(0, PLAFOND - punt.pct) / (100 - punt.pct), deel = punt.rest * CONTROLE_DEEL;
  const controleMin = deel >= CONTROLE_MIN ? deel : Math.max(CONTROLE_MIN, slotMin);
  return { ...basis, pct, over: Math.max(0, punt.rest - sinds), vast: echt >= plafond,
    verwacht: nuStil ? null : naWerk(punt.ms, punt.rest, rust), controle: nuStil ? null : naWerk(punt.ms, controleMin, rust), slot: nuStil ? null : naWerk(punt.ms, Math.max(CONTROLE_MIN, slotMin), rust) };
}

/** Wat er op de AI-link komt. Alleen vaste momenten (geen lopend percentage): anders zou de link elke minuut veranderen. */
export function voortgangVoorLink(v) {
  if (!v || v.klaar) return null;
  const iso = (t) => t == null ? null : new Date(Math.round(t / 1000) * 1000).toISOString();
  return { gestart: iso(v.begin), schatting_van: { ai: "agent", taak: "taak", geleerd: "eerdere taken" }[v.bron] || null,
    ...(v.bevestigd ? { bevestigd: { ...(v.bevestigd.pct != null ? { pct: v.bevestigd.pct } : {}), ...(v.bevestigd.rest != null ? { nog_minuten: Math.round(v.bevestigd.rest) } : {}), tijd: iso(v.bevestigd.t) } } : {}),
    ...(v.stil ? { stil: v.stil.soort } : { verwacht_klaar: iso(v.verwacht), volgende_controle: iso(v.controle), slotcontrole: iso(v.slot) }) };
}
