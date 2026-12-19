// Test van het plannen van AI-taken (v232, js/aiplan.js): schatter, kalibratie en het planalgoritme in scenario's.
// Draaien: node tests/aiplan.mjs (ook in Actions)
import { periodeNu as pNu, grensOp, schat, formule, leerSchatting, periodeNu, budgetVan, planAgent, leerK, verbruikTussen, budgetVoorLink, planVoorLink, planVoorAgent, klasse } from "../js/aiplan.js";

let fout = 0;
const ok = (c, m) => { if (c) console.log("  ✓ " + m); else { fout++; console.log("  ✗ ONVEILIG/FOUT: " + m); } };
const UUR = 36e5, NU = Date.parse("2026-12-14T09:00:00Z");   // maandag
const iso = (t) => new Date(t).toISOString();
const T = (id, o = {}) => ({ id, type: "taak", titel: id, urgent: false, belangrijk: true, punten: 100, minuten: 30, ...o });
// Claude-achtig: 5-uursvenster (1% = 20 punten) en week (1% = 200 punten), week reset zaterdag 12:00 UTC (alleen voorbeeld)
const cfg = (weekPct, o = {}) => ({ periodes: [
  { naam: "5 uur", uren: 5, reset: iso(NU + 2 * UUR), pct: 10, t: iso(NU), k: 20 },
  { naam: "week", uren: 168, reset: "2026-12-19T12:00:00Z", pct: weekPct, t: iso(NU), k: 200 }], nacht: { aan: false }, ...o });   // secties 5-12: zonder nachtvenster (v236)
const EIND = Date.parse("2026-12-19T12:00:00Z");

console.log("1. schatter");
const kort = formule({ titel: "Typo in knoplabel" }), lang = formule({ titel: "Synchronisatie", omschrijving: "Ontwerp een algoritme voor de sync met firestore ".repeat(40), inspanning: true });
ok(kort < 60 && lang > 500, `kort ${Math.round(kort)} < lang ${Math.round(lang)}`);
ok(formule({ titel: "x", inspanning: false }) < formule({ titel: "x" }) && formule({ titel: "x" }) < formule({ titel: "x", inspanning: true }), "inspanning weinig < onbekend < veel");
const s0 = schat({ id: "a", titel: "Kleur van de knop" });
ok(s0.punten >= 5 && s0.minuten >= 5 && s0.bron === "formule", `schatting zonder historie (${s0.punten} p, ${s0.minuten} min)`);

console.log("2. leren van werkelijk verbruik");
const hist = [1, 2, 3, 4, 5, 6].map(i => ({ id: "h" + i, titel: "Kleur van de knop " + i, omschrijving: "pas de kleur van de opslaanknop aan in instellingen", aiVerbruik: { tokens: 300000, minuten: 40 } }));
const leer = leerSchatting(hist);
ok(leer.factor > 1.5 && leer.n === 6, `factor gaat omhoog als taken duurder blijken (${leer.factor.toFixed(2)})`);
const s1 = schat({ id: "n", titel: "Kleur van de knop", omschrijving: "pas de kleur van de opslaanknop aan in instellingen" }, leer);
ok(s1.punten > s0.punten * 2 && /vergelijkbare/.test(s1.bron), `vergelijkbare taken tellen mee (${s1.punten} p, ${s1.bron})`);
ok(s1.minuten > s0.minuten, `duur leert mee (${s1.minuten} min)`);

console.log("3. kalibratie (punten per 1%)");
const p = { naam: "week", uren: 168, reset: "2026-12-19T12:00:00Z", pct: 40, t: iso(NU), k: 200 };
const l1 = leerK(p, 50, iso(NU + 5 * UUR), 3000);   // 10% voor 3000 punten → 300 per %
ok(l1.k > 200 && l1.k < 300 && l1.n === 1, `k schuift richting 300 (${l1.k})`);
ok(leerK(p, 41, iso(NU + UUR), 3000).k === 200, "te klein verschil: niets leren");
ok(leerK(p, 50, "2026-12-20T00:00:00Z", 3000).k === 200, "na de reset (andere periode): niets leren");
ok(leerK({ ...p, k: 200 }, 90, iso(NU + UUR), 100000).k === 260, "hooguit 2× per keer (gedempt)");
ok(verbruikTussen([{ aiVerbruik: { log: [{ t: iso(NU + UUR), tokens: 50000 }, { t: iso(NU - UUR), tokens: 9e6 }] } }], NU, NU + 2 * UUR) === 50, "verbruik tussen twee standen");

console.log("4. periodes");
const pn = periodeNu({ uren: 168, reset: "2026-12-12T12:00:00Z", pct: 80, t: "2026-12-11T00:00:00Z", k: 200 }, NU);
ok(pn.reset === EIND && pn.pct === 0, "verlopen reset schuift door, oude stand telt niet meer");
const pa = periodeNu({ uren: 5 }, NU);
ok(pa.aanname.length === 2 && pa.reset === NU + 5 * UUR && pa.bron === "aanname" && !pa.kBekend, "zonder instelling: aannames staan erbij");
ok(budgetVan({ periodes: [] }, null, NU) === null, "geen periodes = geen budget");
const bg = budgetVan(cfg(20), { t: iso(NU + 1000), seven_day: { pct: 55, reset: "2026-12-19T12:00:00Z" } }, NU + 2000);
ok(bg.hoofd.pct === 55 && bg.venster.uren === 5, "nieuwere stand van de agent gaat voor; langste = hoofdperiode");
ok(budgetVan({ periodes: [{ uren: 24, k: 10, pct: 0, reset: iso(NU + UUR) }] }, null, NU).venster === null, "één periode (bv. per dag) werkt ook");
{ const b0 = budgetVan({ periodes: [{ uren: 720, pct: 10, reset: iso(NU + 9 * 864e5) }] }, null, NU), pl0 = planAgent([T("a"), T("b", { belangrijk: false })], b0, NU);
  ok(b0.geenK && pl0.get("a").start <= pl0.get("b").start && /kalibratie/.test(pl0.get("a").reden), "periode zonder kalibratie: geen verzonnen getal, alleen volgorde (met uitleg)"); }

console.log("5. scenario: vakantieweek (veel over, alleen lage kwadranten)");
{
  const taken = [T("plan1"), T("del1", { urgent: true, belangrijk: false }), T("schrap1", { belangrijk: false }), T("zout1", { belangrijk: false, impact: false, inspanning: true })];
  const pl = planAgent(taken, budgetVan(cfg(10), null, NU), NU);
  ok([...pl.values()].every(x => x.periode === 0), "alles past deze week (tokens worden opgemaakt)");
  ok(pl.get("plan1").start <= NU + 5 * 6e4, "Plannen begint meteen als er ruim genoeg is");
  ok(pl.get("zout1").start >= EIND - 40 * UUR && pl.get("zout1").start < EIND, `zout pas vanaf ±40 uur vóór het eind (do-avond bij een reset op za; ${iso(pl.get("zout1").start)})`);
  ok(pl.get("schrap1").start < pl.get("zout1").start, "extraatje vóór zout");
}

console.log("6. scenario: drukke week (Doen eet het budget)");
{
  const taken = [T("doen1", { urgent: true, punten: 6000 }), T("doen2", { urgent: true, punten: 6000 }), T("plan1", { punten: 1000 }), T("zout1", { belangrijk: false, impact: false, inspanning: true, punten: 1000 })];
  const pl = planAgent(taken, budgetVan(cfg(30), null, NU), NU);
  ok(pl.get("doen1").periode === 0 && pl.get("doen1").start <= NU + 5 * 6e4, "Doen meteen");
  ok(pl.get("doen2").start > pl.get("doen1").start, "tweede Doen na de eerste (5-uursvenster vol)");
  ok(pl.get("plan1").periode === 0 && pl.get("plan1").start > EIND - 12 * UUR, `Plannen past nog maar net: pas tegen het eind (${iso(pl.get("plan1").start)})`);
  ok(pl.get("zout1").periode === 1, "zout schuift door naar de volgende periode");
}

console.log("7. scenario: deadline in de volgende periode gaat vóór Plannen");
{
  const dl = "2026-12-22";
  const taken = [T("plan1", { punten: 1000 }), T("del1", { urgent: true, belangrijk: false, deadline: dl, punten: 1000 }), T("del2", { urgent: true, belangrijk: false, punten: 1000 })];
  ok(klasse(taken[1], EIND + 168 * UUR) === 2 && klasse(taken[2], EIND + 168 * UUR) === 4, "klassen: met deadline 2, zonder 4");
  const pl = planAgent(taken, budgetVan(cfg(93), null, NU), NU);   // tot de eindgrens (98%) nog 5% = 1000 punten: maar één past
  ok(pl.get("del1").periode === 0 && pl.get("plan1").periode === 1, "deadline-taak krijgt de laatste tokens, Plannen schuift door");
  ok(pl.get("del2").periode >= 1, "Delegeren zonder deadline wacht");
}

console.log("8. scenario: alleen nog kwadrant 4");
{
  const z = (id) => T(id, { belangrijk: false, impact: false, inspanning: true, punten: 400, minuten: 60 });
  const pl = planAgent([z("z1"), z("z2"), z("z3")], budgetVan(cfg(50), null, NU), NU);
  const st = ["z1", "z2", "z3"].map(i => pl.get(i).start);
  ok(st.every(s => s >= EIND - 40 * UUR) && st[0] < st[1] && st[1] < st[2], "achter elkaar, pas vanaf hun moment vóór het eind");
  ok(pl.get("z3").start + 60 * 6e4 <= EIND, "met marge vóór het eind");
  ok(pl.get("z1").maxProcent >= 50 && pl.get("z3").maxProcent >= pl.get("z1").maxProcent, `maximum % volgt de grens (${pl.get("z1").maxProcent}%, ${pl.get("z3").maxProcent}%)`);
}

console.log("9. scenario: tokens voor maar 2 taken");
{
  const taken = [T("p1", { punten: 300, minuten: 60 }), T("p2", { punten: 300, minuten: 60 }), T("p3", { punten: 300, minuten: 60 })];
  const pl = planAgent(taken, budgetVan(cfg(95), null, NU), NU);   // tot de eindgrens 98%: 3% = 600 punten
  ok(pl.get("p1").periode === 0 && pl.get("p2").periode === 0 && pl.get("p3").periode === 1, "twee passen, de derde schuift door");
  const marge = EIND - (pl.get("p2").start + 60 * 6e4);
  ok(marge >= 30 * 6e4 && marge <= 3 * UUR, `wachten tot er precies genoeg tijd is (marge ${Math.round(marge / 6e4)} min, max 3 uur)`);
  ok(pl.get("p1").start === pl.get("p2").start - 60 * 6e4, "direct na elkaar");
}

console.log("10. handmatige keuze gaat voor de planning");
{
  const taken = [T("doen1", { urgent: true, aiPlan: { stand: "volgendePeriode", start: iso(EIND), t: iso(NU) } }),
    T("zout1", { belangrijk: false, impact: false, inspanning: true, aiPlan: { stand: "nu", t: iso(NU) } }),
    T("plan1", { aiPlan: { stand: "datum", start: "2027-01-05T08:00:00Z", t: iso(NU) } }),
    T("plan2", { aiPlan: { max: 40, t: iso(NU) } })];
  const pl = planAgent(taken, budgetVan(cfg(20), null, NU), NU);
  ok(pl.get("doen1").start === EIND && pl.get("doen1").stand === "volgendePeriode", "Doen 'niet deze periode' → start bij de nieuwe periode");
  ok(pl.get("zout1").stand === "nu" && pl.get("zout1").start <= NU + 5 * 6e4, "zout met 'nu' → meteen");
  ok(pl.get("plan1").start === Date.parse("2027-01-05T08:00:00Z") && pl.get("plan1").stand === "datum", "op/na datum (over 3 weken)");
  ok(pl.get("plan2").maxProcent === 40, "jouw maximum % blijft staan");
  const later = planAgent(taken, budgetVan(cfg(20), null, EIND + UUR), EIND + UUR);
  ok(later.get("doen1").start <= EIND + UUR + 5 * 6e4, "na de reset: meteen");
}

console.log("11. zonder budget en op de AI-link");
{
  const pl = planAgent([T("a", { belangrijk: false }), T("b", { urgent: true })], null, NU);
  ok(pl.get("b").start <= pl.get("a").start && /geen periodes/.test(pl.get("a").reden) && pl.get("a").maxProcent === null, "zonder periodes: volgorde, geen verzonnen maximum (eerst invullen)");
  const bl = budgetVoorLink(budgetVan(cfg(98), null, NU));
  ok(bl.ingesteld && bl.periodes.length === 2 && bl.periodes[1].over_punten === 400 && bl.hoofdperiode === "week", "budget op de link");
  ok(budgetVoorLink(null).ingesteld === false, "zonder instelling: ingesteld false");
  const v = planVoorLink(planAgent([T("b", { urgent: true })], budgetVan(cfg(10), null, NU), NU).get("b"));
  ok(/^\d{4}-\d\d-\d\dT/.test(v.start) && typeof v.maxProcent === "number" && v.stand === "gepland" && v.punten > 0 && v.minuten > 0, "plan op de link (start ISO, maxProcent, punten, minuten, stand)");
  const D = { taken: [{ id: "t1", type: "taak", titel: "x", ai: { aan: true, agent: "c1", status: "open" } }, { id: "t2", type: "taak", titel: "y", ai: { aan: true, agent: "c1", status: "bezig" } },
    { id: "t3", type: "taak", titel: "z", ai: { aan: true, agent: "c2", status: "open" } }], projecten: [], instellingen: { aiPlan: { c1: cfg(10) } }, aiGebruik: {} };
  const r = planVoorAgent(D, "c1", NU, { aiAgent: (x) => x.ai?.agent || "", aiStatus: (x) => x.ai?.status || "open" });
  ok(r.plan.has("t1") && !r.plan.has("t2") && !r.plan.has("t3") && r.budget, "per agent, alleen open taken die nog moeten beginnen");
  const r2 = planVoorAgent(D, "c2", NU, { aiAgent: (x) => x.ai?.agent || "", aiStatus: (x) => x.ai?.status || "open" });
  ok(r2.budget === null && r2.plan.has("t3"), "andere agent zonder instelling: eigen (lege) budget");
}

console.log("12. v233: oplopende verbruiksgrens, vanaf-moment en uitstellen");
{
  const begin = NU, reset = NU + 168 * UUR;   // de week begint nu (zoals za 13:00 bij Brendan; alleen een voorbeeld)
  const c = { periodes: [{ naam: "week", uren: 168, reset: iso(reset), pct: 0, t: iso(NU), k: 200 }], nacht: { aan: false } };
  const b = budgetVan(c, null, NU);
  ok(b.grens.start === 5 && b.grens.eind === 98 && b.grens.tempo === 10 && b.grens.opmaak === 40 && b.grens.vanaf[5] === 40 && b.grens.vanaf[3] === null, "standaarden relatief aan een week: 5% → 10%/dag → 98%, opmaken 40 uur (v236), lager vanaf 40 uur");
  const bd = budgetVan({ periodes: [{ uren: 24, reset: iso(NU + 24 * UUR), k: 10 }] }, null, NU).grens;
  ok(bd.tempo === 70 && bd.opmaak === 6 && bd.vanaf[6] === 6, "bij een periode van een dag schalen ze mee");
  const g = (t) => Math.round(grensOp(b.grens, begin, reset, t));
  ok(g(NU) === 5 && g(NU + 24 * UUR) === 15 && g(NU + 72 * UUR) === 35 && g(reset - 30 * UUR) === 68 && g(reset) === 98, "grens: 5% nu, 15% na een dag, 98% bij de reset");
  const pl = planAgent([1, 2, 3, 4, 5].map(i => T("p" + i, { punten: 400, minuten: 20 })), b, NU);   // 2% per taak
  ok(pl.get("p1").start <= NU + 5 * 6e4 && pl.get("p1").maxProcent === 3, `vandaag: max ${pl.get("p1").maxProcent}% (grens 5% min de taak)`);
  ok(pl.get("p2").start <= NU + 5 * 6e4 + 20 * 6e4 && pl.get("p3").start > NU + 2 * UUR && pl.get("p4").start > pl.get("p3").start + 2 * UUR, "Plannen in stapjes: wat boven de grens van nu komt, wacht (de grens loopt 10% per dag op)");
  ok(pl.get("p5").start < NU + 24 * UUR + 60 * 6e4 && pl.get("p5").maxProcent <= 15, `na een dag weer ruimte (p5 ${iso(pl.get("p5").start)}, max ${pl.get("p5").maxProcent}%)`);
  const doen = planAgent([T("d", { urgent: true, punten: 400 })], b, NU).get("d");
  ok(doen.start <= NU + 5 * 6e4 && doen.maxProcent === 98, "Doen: meteen, alleen 'het moet passen'");
  const woe = NU + 48 * UUR;
  const pu = planAgent([T("pl", { punten: 400 }), T("dd", { urgent: true, punten: 400 }), T("zz", { belangrijk: false, impact: false, inspanning: true, punten: 400 })],
    budgetVan({ ...c, uitstelTot: iso(woe) }, null, NU), NU);
  ok(pu.get("pl").start >= woe && pu.get("pl").start < woe + UUR && /uitgesteld/.test(pu.get("pl").reden), "alles vanaf Plannen uitgesteld tot woensdag");
  ok(pu.get("dd").start <= NU + 5 * 6e4, "Doen valt buiten het uitstel");
  ok(pu.get("zz").start >= reset - 40 * UUR, "Zout nog steeds pas vanaf 40 uur vóór het eind");
  const zelf = budgetVan({ ...c, grens: { start: 20, tempo: 0, eind: 99, opmaak: 10, vanaf: { 5: 2, 6: 1, 3: 100 } } }, null, NU);
  const pz = planAgent([T("pl", { punten: 400 }), T("zz", { belangrijk: false, impact: false, inspanning: true, punten: 400 })], zelf, NU);
  ok(Math.round(grensOp(zelf.grens, begin, reset, NU + 24 * UUR)) === 20 && pz.get("pl").start >= reset - 100 * UUR && pz.get("zz").start >= reset - UUR, "alles in te stellen (start, tempo, eind, opmaken, vanaf per klasse)");
  const zonder = planAgent([T("pl")], null, NU, 8, { uitstelTot: iso(woe) }).get("pl");
  ok(zonder.start >= woe, "uitstellen werkt ook zonder periodes");
  const bl = budgetVoorLink(budgetVan({ ...c, uitstelTot: iso(woe) }, null, NU));
  ok(bl.grens?.tempo_pct_per_dag === 10 && bl.grens.vanaf_uren_voor_eind.Zout === 40 && bl.grens.plannen_en_lager_niet_voor === iso(woe), "grens en uitstel op de AI-link");
}

console.log("13. v234: reset automatisch uit 'gebruik', eenheden en eigen resetregel");
{
  const nu = Date.parse("2026-12-19T14:21:00Z");   // za; Claude Code meldde: 5u 66% (reset 14:40), week 6% (reset 26 dec 12:00 UTC)
  const gb = { t: "2026-12-19T14:21:00.000Z", dienst: "claude", five_hour: { pct: 66, reset: "2026-12-19T14:40:00Z" }, seven_day: { pct: 6, reset: "2026-12-26T12:00:00Z" } };
  const a = budgetVan({}, gb, nu);
  ok(a && a.periodes.length === 2 && a.periodes.every(p => p.auto && p.bron === "gebruik" && p.pctBron === "gebruik"), "zonder instelling, met gebruik: vanzelf 5 uur + week");
  ok(a.hoofd.naam === "week" && a.hoofd.reset === Date.parse("2026-12-26T12:00:00Z") && a.hoofd.pct === 6 && a.venster === null, "week: reset en % uit gebruik (zonder kalibratie geen tempo-venster)");
  const a2 = budgetVan({}, gb, Date.parse("2026-12-19T15:00:00Z"));
  const v5 = a2.periodes.find(p => p.eenheid === "uur");
  ok(v5.reset === Date.parse("2026-12-19T19:40:00Z") && v5.pct === 0, "nieuw 5-uursvenster: reset schuift mee, verbruik weer 0");
  ok(planAgent([T("p", { punten: 400 })], a, nu).get("p").maxProcent !== null, "met gebruik: meteen een max % (ook zonder periodes in te stellen)");
  // oude instelling (v232/v233: uren + reset) gaat over: gebruik wint van een opgeslagen reset, jouw regel wint van gebruik
  const oud = { periodes: [{ naam: "week", uren: 168, reset: "2026-12-20T09:00:00Z", pct: 20, t: "2026-12-19T13:00:00Z", k: 200 }], grens: { tempo: 12 } };
  const o = budgetVan(oud, gb, nu);
  ok(o.hoofd.eenheid === "week" && o.hoofd.aantal === 1 && o.hoofd.bron === "gebruik" && o.hoofd.reset === Date.parse("2026-12-26T12:00:00Z") && o.hoofd.pct === 6 && o.hoofd.k === 200 && o.grens.tempo === 12, "oude instelling: eenheid afgeleid, kalibratie en grens blijven, reset uit gebruik");
  ok(budgetVan(oud, null, nu).hoofd.bron === "opgeslagen" && budgetVan(oud, null, nu).hoofd.reset === Date.parse("2026-12-20T09:00:00Z"), "oude instelling zonder gebruik: bewaarde reset");
  const eigen = budgetVan({ periodes: [{ ...oud.periodes[0], eigen: { dag: 6, tijd: "12:00", utc: true } }] }, gb, nu);
  ok(eigen.hoofd.bron === "eigen" && eigen.hoofd.reset === Date.parse("2026-12-26T12:00:00Z"), "eigen resetregel za 12:00 UTC (na de reset van vandaag: volgende za)");
  const vroeg = budgetVan({ periodes: [{ aantal: 1, eenheid: "week", eigen: { dag: 6, tijd: "12:00", utc: true } }] }, null, Date.parse("2026-12-19T11:00:00Z"));
  ok(vroeg.hoofd.reset === Date.parse("2026-12-19T12:00:00Z") && vroeg.hoofd.begin === Date.parse("2026-12-12T12:00:00Z"), "vóór de reset van vandaag: reset vandaag 12:00");
  // eenheden
  const R = (p, t = nu) => { const x = pNu(p, t); return [new Date(x.begin).toISOString(), new Date(x.reset).toISOString()]; };
  ok(R({ aantal: 3, eenheid: "uur", eigen: { tijd: "08:00", utc: true } })[1] === "2026-12-19T17:00:00.000Z", "uur: vanaf een tijdstip doorgerekend (08:00 + 3u-stappen → 17:00)");
  ok(R({ aantal: 1, eenheid: "dag", eigen: { tijd: "02:00", utc: true } })[1] === "2026-12-20T02:00:00.000Z", "dag: een tijd");
  ok(R({ aantal: 4, eenheid: "week", eigen: { dag: 1, tijd: "00:00", datum: "2026-12-01", utc: true } }).join() === "2026-11-30T00:00:00.000Z,2026-12-28T00:00:00.000Z", "4 weken: dag, tijd en de week van een reset");
  ok(R({ aantal: 1, eenheid: "maand", eigen: { dagVanMaand: 31, tijd: "00:00", utc: true } }).join() === "2026-11-30T00:00:00.000Z,2026-12-31T00:00:00.000Z", "maand: dag van de maand (31 → 30 nov / 31 dec)");
  ok(R({ aantal: 3, eenheid: "maand", eigen: { datum: "2026-02-15", tijd: "00:00", utc: true } }).join() === "2026-11-15T00:00:00.000Z,2027-02-15T00:00:00.000Z", "meer maanden: een datum");
  ok(R({ aantal: 1, eenheid: "jaar", eigen: { datum: "2024-03-01", tijd: "00:00", utc: true } })[1] === "2027-03-01T00:00:00.000Z", "jaar: een datum");
  const lok = pNu({ aantal: 1, eenheid: "week", eigen: { dag: 6, tijd: "13:00" } }, nu);
  ok(new Date(lok.reset).getDay() === 6 && new Date(lok.reset).getHours() === 13, "zonder UTC: jouw eigen tijd");
  ok(budgetVoorLink(o).periodes[0].reset_bron === "gebruik" && budgetVoorLink(o).periodes[0].eenheid === "week", "op de AI-link: eenheid en waar de reset vandaan komt");
}

console.log("15. v235: Brendans echte stand (week 6%, reset za 26 dec 12:00Z; 5 uur 66%, reset 14:40Z), zonder kalibratie");
{
  const nu = Date.parse("2026-12-19T14:45:00Z");
  const gb = { t: "2026-12-19T14:21:00.000Z", dienst: "claude", five_hour: { pct: 66, reset: "2026-12-19T14:40:00Z" }, seven_day: { pct: 6, reset: "2026-12-26T12:00:00Z" } };
  const P = (id, o = {}) => T(id, { punten: 150, minuten: 15, ...o });
  const taken = [P("doen1", { urgent: true }), ...[1, 2, 3, 4, 5, 6].map(i => P("plan" + i)), P("del1", { urgent: true, belangrijk: false }), P("zout1", { belangrijk: false, impact: false, inspanning: true })];
  const pl = planAgent(taken, budgetVan({ nacht: { tz: "Europe/Amsterdam" } }, gb, nu), nu), st = (id) => pl.get(id).start;
  console.log("    " + [...pl].map(([k, v]) => `${k} ${new Date(v.start).toISOString().slice(5, 16)} max ${v.maxProcent}%`).join(" · "));
  ok(st("doen1") <= nu + 5 * 6e4, "Doen meteen");
  const vanavond = ["plan1", "plan2", "plan3", "plan4", "plan5", "plan6", "del1"].filter(id => st(id) < Date.parse("2026-12-19T22:00:00Z")).length;
  ok(vanavond === 0, `niet alles vanmiddag (${vanavond} van 7 vóór 23:00 NL; v234: alle 7 tussen 15:00 en 16:30 UTC)`);
  ok(st("del1") - st("plan1") >= 20 * UUR && st("del1") < Date.parse("2026-12-24T00:00:00Z"), "Plannen en Delegeren gespreid over meerdere nachten");
  ok(pl.get("plan1").maxProcent <= 15 && pl.get("del1").maxProcent > pl.get("plan1").maxProcent, `max % laag aan het begin, oplopend (${pl.get("plan1").maxProcent}% → ${pl.get("del1").maxProcent}%)`);
  ok(st("zout1") >= Date.parse("2026-12-24T20:00:00Z"), "Zout pas vanaf ±40 uur vóór de weekreset (do 24 dec 20:00Z = 21:00 NL)");
  ok(/aangenomen/.test(pl.get("plan1").reden), "de aanname (kalibratie onbekend) staat in de reden");
  const dl = planAgent([P("dl", { urgent: true, belangrijk: false, deadline: "2026-12-20" }), ...[1, 2, 3].map(i => P("p" + i))], budgetVan({ nacht: { tz: "Europe/Amsterdam" } }, gb, nu), nu);
  ok(dl.get("dl").start + 15 * 6e4 <= Date.parse("2026-12-20T23:59:59"), "met deadline: op tijd vóór de deadline");
  // 5 uur alleen als plafond: met kalibratie en een bijna vol venster schuift een taak naar het volgende venster, maar spreidt niet over vanavond
  const c = { periodes: [{ aantal: 5, eenheid: "uur", uren: 5, k: 20 }, { aantal: 1, eenheid: "week", uren: 168, k: 200 }], nacht: { aan: false } };
  const vol = { ...gb, t: "2026-12-19T14:44:00.000Z", five_hour: { pct: 99, reset: "2026-12-19T18:00:00Z" } };
  const pv = planAgent([P("d1", { urgent: true, punten: 100 }), P("d2", { urgent: true, punten: 100 })], budgetVan(c, vol, nu), nu);
  ok(pv.get("d1").start === Date.parse("2026-12-19T18:00:00Z") && pv.get("d2").start === pv.get("d1").start + 15 * 6e4, "venster vol: wacht op het volgende venster; daarna gewoon na elkaar (geen tempo uit het venster)");
}

console.log("16. v236: nachtvenster, hooguit 10% per nacht, opmaakfase, 70% en tijdzone");
{
  const AMS = "Europe/Amsterdam", reset = Date.parse("2026-12-26T12:00:00Z"), t0 = reset - 40 * UUR;   // opmaakfase vanaf do 24 dec 21:00 NL
  const uurNL = (t) => +new Intl.DateTimeFormat("nl-NL", { timeZone: AMS, hour: "2-digit", hourCycle: "h23" }).format(new Date(t));
  const inNacht = (t) => uurNL(t) >= 23 || uurNL(t) < 7;
  const wk = (pct, t, nacht = {}) => budgetVan({ periodes: [{ naam: "week", aantal: 1, eenheid: "week", uren: 168, reset: iso(reset), pct, t: iso(t), k: 200 }], nacht: { tz: AMS, ...nacht } }, null, t);
  const P = (id, o = {}) => T(id, { punten: 400, minuten: 20, ...o });                 // 400 punten = 2% van de week
  const nachtVan = (t) => { const d = new Date(t - 7 * UUR); return d.toISOString().slice(0, 10); };
  // Brendans stand (zie 15): alle Plannen/Delegeren 's nachts, hooguit 10% per nacht
  { const nu = Date.parse("2026-12-19T14:45:00Z"), gb = { t: "2026-12-19T14:21:00.000Z", five_hour: { pct: 66, reset: "2026-12-19T14:40:00Z" }, seven_day: { pct: 6, reset: "2026-12-26T12:00:00Z" } };
    const pl = planAgent([P("d", { urgent: true }), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => P("p" + i))], budgetVan({ nacht: { tz: AMS } }, gb, nu), nu);
    const ps = [1, 2, 3, 4, 5, 6, 7, 8].map(i => pl.get("p" + i));
    ok(pl.get("d").start <= nu + 5 * 6e4 && ps.every(p => inNacht(p.start)), "Brendans stand: Doen meteen, Plannen alleen 's nachts (23:00-07:00 NL)");
    const per = {}; for (const p of ps) per[nachtVan(p.start)] = (per[nachtVan(p.start)] || 0) + 2;
    ok(Object.values(per).every(v => v <= 10) && Object.keys(per).length >= 2, `hooguit 10% per nacht (${JSON.stringify(per)})`);
    console.log("    NL: " + [["d", pl.get("d")], ...ps.map((p, i) => ["p" + (i + 1), p])].map(([k, v]) => `${k} ${new Date(v.start).toLocaleString("nl-NL", { timeZone: AMS, weekday: "short", hour: "2-digit", minute: "2-digit" })} max ${v.maxProcent}%`).join(" · ")); }
  // nachtvenster: een lege week, 10 taken van 2%: de eerste nacht hooguit 5
  { const nu = Date.parse("2026-12-19T13:00:00Z"), pl = planAgent([...Array(10)].map((_, i) => P("n" + i)), wk(0, nu), nu), st = [...pl.values()].map(p => p.start);
    const eerste = st.filter(t => t < Date.parse("2026-12-20T07:00:00Z")).length;
    ok(eerste === 5 && st.every(inNacht), `eerste nacht ${eerste} taken van 2% (10%), de rest de nachten erna`); }
  { const nu = Date.parse("2026-12-19T13:00:00Z"), pl = planAgent([P("groot", { punten: 1600 }), P("k1"), P("k2"), P("k3")], wk(0, nu), nu);
    ok(pl.get("groot").start < Date.parse("2026-12-20T07:00:00Z") && pl.get("k2").start > Date.parse("2026-12-20T07:00:00Z"), "een grote taak (8%) laat in die nacht nog ruimte voor één kleine"); }
  // opmaakfase: ook overdag en meer dan 10% per nacht
  { const nu = t0 + 2 * UUR, pl = planAgent([...Array(12)].map((_, i) => P("o" + i)), wk(50, nu), nu), st = [...pl.values()].map(p => p.start);
    ok(st.every(t => t >= t0 && t < reset) && st.some(t => !inNacht(t)), "opmaakfase (vanaf do 21:00 NL): ook overdag");
    ok(st.filter(t => t < Date.parse("2026-12-25T06:00:00Z")).length > 5, "opmaakfase: meer dan 5 taken in die nacht");
    ok(wk(0, nu).grens.opmaak === 40 && budgetVan({ periodes: [{ aantal: 1, eenheid: "week", uren: 168, reset: iso(reset), k: 200 }], grens: { opmaak: 20 }, nacht: { tz: AMS } }, null, nu).grens.opmaak === 20, "opmaakfase is te verschuiven (instelling)"); }
  // 70%: alles schuift meteen naar het eerste moment waarop de grens het toelaat; wat niet past naar de volgende periode, met reden
  { const nu = Date.parse("2026-12-21T10:00:00Z"), pl = planAgent([...Array(16)].map((_, i) => P("z" + i)), wk(70, nu), nu), l = [...pl.values()];
    const deze = l.filter(p => p.periode === 0), volgende = l.filter(p => p.periode === 1);
    ok(deze.length && deze.every(p => p.start >= t0 && p.maxProcent >= 70), `70% op maandag: alles pas in de opmaakfase (eerste ${new Date(Math.min(...deze.map(p => p.start))).toLocaleString("nl-NL", { timeZone: AMS, weekday: "short", hour: "2-digit", minute: "2-digit" })} NL)`);
    ok(/boven de grens/.test(deze[0].reden), "reden: verbruik al boven de grens");
    ok(volgende.length && volgende.every(p => /paste niet meer in de vorige periode/.test(p.reden)) && deze.length + volgende.length === 16, `niets valt weg: ${deze.length} deze week, ${volgende.length} volgende (met reden)`); }
  // tijdzone: zelfde instelling in New York → 23:00 daar
  { const nu = Date.parse("2026-12-19T13:00:00Z"), b = budgetVan({ periodes: [{ aantal: 1, eenheid: "week", uren: 168, reset: iso(reset), pct: 0, t: iso(nu), k: 200 }], nacht: { tz: "America/New_York" } }, null, nu);
    ok(planAgent([P("ny")], b, nu).get("ny").start === Date.parse("2026-12-20T04:00:00Z"), "tijdzone New York: eerste nacht om 23:00 daar (04:00 UTC)"); }
  ok(budgetVoorLink(wk(6, Date.parse("2026-12-19T15:00:00Z"))).grens.nacht?.van === "23:00" && budgetVoorLink(wk(6, Date.parse("2026-12-19T15:00:00Z"))).grens.opmaak_vanaf === iso(t0), "nachtvenster en opmaakfase op de AI-link");
  ok(budgetVan({ periodes: [{ aantal: 5, eenheid: "uur", uren: 5, k: 20 }] }, null, Date.now()).grens.nacht.aan === false, "geen nachtvenster bij een hoofdperiode korter dan een dag");
}

console.log("14. ontsmetten van de instellingen (oud en nieuw)");
{
  const { veiligAiPlanInst } = await import("../js/veilig.js");
  const r = veiligAiPlanInst({ c1: { periodes: [{ uren: 168, reset: "2026-12-20T09:00:00Z", pct: 20, k: 200 }, { uren: 168, aantal: 1, eenheid: "week", eigen: { dag: 6, tijd: "13:00", utc: true, x: "<b>" } },
    { uren: 2190, aantal: 3, eenheid: "eeuw", eigen: { datum: "gisteren" } }], grens: { tempo: 15, vanaf: { 6: 30, 9: 1 } }, uitstelTot: "x" }, "<x>": {} }).c1;
  ok(r.periodes[0].uren === 168 && r.periodes[0].k === 200 && !r.periodes[0].eenheid, "oude periode blijft zoals hij was");
  ok(JSON.stringify(r.periodes[1].eigen) === JSON.stringify({ tijd: "13:00", dag: 6, utc: true }) && r.periodes[1].eenheid === "week", "eigen resetregel: alleen bekende velden");
  ok(!r.periodes[2].eenheid && !r.periodes[2].eigen && !("uitstelTot" in r) && JSON.stringify(r.grens) === JSON.stringify({ tempo: 15, vanaf: { 6: 30 } }), "onbekende eenheid, datum, klasse en uitstel vallen weg");
}

console.log(fout ? `✗ ${fout} fout(en)` : "✓ aiplan geslaagd");
process.exit(fout ? 1 : 0);
