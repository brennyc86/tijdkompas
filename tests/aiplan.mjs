// Test van het plannen van AI-taken (v232, js/aiplan.js): schatter, kalibratie en het planalgoritme in scenario's.
// Draaien: node tests/aiplan.mjs (ook in Actions)
import { schat, formule, leerSchatting, periodeNu, budgetVan, planAgent, leerK, verbruikTussen, budgetVoorLink, planVoorLink, planVoorAgent, klasse } from "../js/aiplan.js";

let fout = 0;
const ok = (c, m) => { if (c) console.log("  ✓ " + m); else { fout++; console.log("  ✗ ONVEILIG/FOUT: " + m); } };
const UUR = 36e5, NU = Date.parse("2026-12-14T09:00:00Z");   // maandag
const iso = (t) => new Date(t).toISOString();
const T = (id, o = {}) => ({ id, type: "taak", titel: id, urgent: false, belangrijk: true, punten: 100, minuten: 30, ...o });
// Claude-achtig: 5-uursvenster (1% = 20 punten) en week (1% = 200 punten), week reset zaterdag 12:00 UTC (alleen voorbeeld)
const cfg = (weekPct, o = {}) => ({ periodes: [
  { naam: "5 uur", uren: 5, reset: iso(NU + 2 * UUR), pct: 10, t: iso(NU), k: 20 },
  { naam: "week", uren: 168, reset: "2026-12-19T12:00:00Z", pct: weekPct, t: iso(NU), k: 200 }], reserve: 30, ...o });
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
ok(pa.aanname.length === 3 && pa.reset === NU + 5 * UUR, "zonder instelling: aannames staan erbij");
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
  ok(pl.get("zout1").start > EIND - 6 * UUR && pl.get("zout1").start < EIND, `zout pas tegen het eind (${iso(pl.get("zout1").start)})`);
  ok(pl.get("schrap1").start < pl.get("zout1").start, "extraatje vóór zout");
}

console.log("6. scenario: drukke week (Doen eet het budget)");
{
  const taken = [T("doen1", { urgent: true, punten: 6000 }), T("doen2", { urgent: true, punten: 6000 }), T("plan1", { punten: 2000 }), T("zout1", { belangrijk: false, impact: false, inspanning: true, punten: 500 })];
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
  const pl = planAgent(taken, budgetVan(cfg(95), null, NU), NU);   // 5% over = 1000 punten: maar één past
  ok(pl.get("del1").periode === 0 && pl.get("plan1").periode === 1, "deadline-taak krijgt de laatste tokens, Plannen schuift door");
  ok(pl.get("del2").periode >= 1, "Delegeren zonder deadline wacht");
}

console.log("8. scenario: alleen nog kwadrant 4");
{
  const z = (id) => T(id, { belangrijk: false, impact: false, inspanning: true, punten: 400, minuten: 60 });
  const pl = planAgent([z("z1"), z("z2"), z("z3")], budgetVan(cfg(50), null, NU), NU);
  const st = ["z1", "z2", "z3"].map(i => pl.get(i).start);
  ok(st.every(s => s > EIND - 10 * UUR) && st[0] < st[1] && st[1] < st[2], "achter elkaar, zo laat mogelijk");
  ok(pl.get("z3").start + 60 * 6e4 <= EIND, "met marge vóór het eind");
  ok(pl.get("z1").maxProcent >= 90, `maximaal verbruik hoog (${pl.get("z1").maxProcent}%): alleen wat anders verloren gaat`);
}

console.log("9. scenario: tokens voor maar 2 taken");
{
  const taken = [T("p1", { punten: 300, minuten: 60 }), T("p2", { punten: 300, minuten: 60 }), T("p3", { punten: 300, minuten: 60 })];
  const pl = planAgent(taken, budgetVan(cfg(97), null, NU), NU);   // 3% = 600 punten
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
  ok(pl.get("b").start <= pl.get("a").start && /geen budget/.test(pl.get("a").reden), "zonder budget: op volgorde, met uitleg");
  const bl = budgetVoorLink(budgetVan(cfg(98), null, NU));
  ok(bl.ingesteld && bl.periodes.length === 2 && bl.periodes[1].over_punten === 400 && bl.hoofdperiode === "week", "budget op de link");
  ok(budgetVoorLink(null).ingesteld === false, "zonder instelling: ingesteld false");
  const v = planVoorLink(pl.get("b"));
  ok(/^\d{4}-\d\d-\d\dT/.test(v.start) && typeof v.maxProcent === "number" && v.stand === "gepland" && v.punten > 0 && v.minuten > 0, "plan op de link (start ISO, maxProcent, punten, minuten, stand)");
  const D = { taken: [{ id: "t1", type: "taak", titel: "x", ai: { aan: true, agent: "c1", status: "open" } }, { id: "t2", type: "taak", titel: "y", ai: { aan: true, agent: "c1", status: "bezig" } },
    { id: "t3", type: "taak", titel: "z", ai: { aan: true, agent: "c2", status: "open" } }], projecten: [], instellingen: { aiPlan: { c1: cfg(10) } }, aiGebruik: {} };
  const r = planVoorAgent(D, "c1", NU, { aiAgent: (x) => x.ai?.agent || "", aiStatus: (x) => x.ai?.status || "open" });
  ok(r.plan.has("t1") && !r.plan.has("t2") && !r.plan.has("t3") && r.budget, "per agent, alleen open taken die nog moeten beginnen");
  const r2 = planVoorAgent(D, "c2", NU, { aiAgent: (x) => x.ai?.agent || "", aiStatus: (x) => x.ai?.status || "open" });
  ok(r2.budget === null && r2.plan.has("t3"), "andere agent zonder instelling: eigen (lege) budget");
}

console.log(fout ? `✗ ${fout} fout(en)` : "✓ aiplan geslaagd");
process.exit(fout ? 1 : 0);
