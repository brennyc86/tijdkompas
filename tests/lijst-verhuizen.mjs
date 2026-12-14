// Tijdkompas — test v225: een lijst verhuizen van Google Taken naar Microsoft To Do en terug (js/takensync.js lijstVerhuizen),
// met nagebootste Google Taken, To Do, Google Agenda en Outlook. Geen echte diensten (Microsoft is nog niet echt te testen).
//  L1 halverwege mislukt (To Do geeft een fout) → niets omgezet: de lijst hangt nog aan Google Taken, de taken ook; in Google
//     Taken is niets veranderd
//  L2 opnieuw → verder waar het bleef: geen tweede takenlijst en geen dubbele taken in To Do; alles teruggelezen
//  L3 na het omzetten: lijst en taken hangen aan To Do; ⭐ voor matrix „Nu doen”; afgeronde taken en taken van een ander niet naar
//     To Do; alles wat Tijdkompas extra bewaart (matrix, duur, streefdatum, wie, AI-gesprek) is er nog; in Google Taken staat alles nog
//  L4 de gewone afstemming daarna: niets dubbel, niets weg, niets in Google Taken aangeraakt
//  L5 agenda: het ingeplande blok gaat eerst naar Outlook, pas daarna uit Google Agenda; lukt weghalen niet, dan later opnieuw
//  L6 de oude taken in Google Taken weghalen kan alleen met akkoord (aparte stap), en alleen díe taken
//  L7 terug naar Google Taken (nieuwe takenlijst): projecten weer met hun taken eronder; To Do blijft staan
// Draai met:  cd tests && node lijst-verhuizen.mjs
import path from "path";
import { fileURLToPath } from "url";
import { nepMsal } from "./nep-onedrive.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const VG = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken"], token: "gtok", verloopt: Date.now() + 24 * 3600e3 };
const VM = { id: "ms:ik@werk.nl", soort: "ms", email: "ik@werk.nl", naam: "Ik", doelen: ["agenda", "taken"], homeAccountId: "h1" };
const mem = { tk_verbindingen: JSON.stringify([VG, VM]) };
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible", scripts: [] });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
nepMsal(ROOT, { username: VM.email });

// ---------- nagebootste diensten ----------
const gt = new Map(), todo = new Map(), gcal = new Map(), outlook = new Map(), log = [];
const stuk = { todoNa: Infinity, gcalWeg: false };   // To Do geeft een fout na n keer taken aanmaken; Google Agenda weghalen mislukt
let nr = 0;
const nid = (p) => p + ++nr;
const antw = (x, status = 200) => new Response(x == null ? null : JSON.stringify(x), { status });
gt.set("GL1", { title: "Werk", taken: new Map() });
todo.set("TD0", { displayName: "Taken", wellknownListName: "defaultList", taken: new Map() });
zet("fetch", async (url, o = {}) => {
  const u = new URL(String(url)), m = (o.method || "GET").toUpperCase(), p = decodeURIComponent(u.pathname), b = o.body ? JSON.parse(o.body) : {};
  if (u.host === "tasks.googleapis.com") {
    if (o.headers?.Authorization !== "Bearer gtok") return antw({}, 401);
    if (p === "/tasks/v1/users/@me/lists" && m === "GET") return antw({ items: [...gt].map(([id, l]) => ({ id, title: l.title })) });
    if (p === "/tasks/v1/users/@me/lists" && m === "POST") { const id = nid("GL"); gt.set(id, { title: b.title, taken: new Map() }); log.push(["gt+lijst", id]); return antw({ id }); }
    const r = /^\/tasks\/v1\/lists\/([^/]+)\/tasks(?:\/([^/]+))?(\/move)?$/.exec(p); if (!r) return antw({}, 404);
    const l = gt.get(r[1]); if (!l) return antw({}, 404);
    if (!r[2] && m === "GET") return antw({ items: [...l.taken.values()] });
    if (!r[2] && m === "POST") { const id = nid("g"); l.taken.set(id, { id, title: b.title, notes: b.notes, due: b.due, status: b.status, ...(u.searchParams.get("parent") ? { parent: u.searchParams.get("parent") } : {}) }); log.push(["gt+", r[1], id]); return antw({ id }); }
    const t = l.taken.get(r[2]); if (!t) return antw({}, 404);
    if (r[3]) { log.push(["gt-move", r[1], r[2]]); const pa = u.searchParams.get("parent"); pa ? t.parent = pa : delete t.parent; return antw(t); }
    if (m === "PATCH") { log.push(["gt~", r[1], r[2]]); Object.assign(t, { title: b.title, notes: b.notes, due: b.due, status: b.status }); return antw(t); }
    if (m === "DELETE") { log.push(["gt-", r[1], r[2]]); l.taken.delete(r[2]); return antw(null, 204); }
    return antw({}, 400);
  }
  if (u.host === "www.googleapis.com" && p.startsWith("/calendar/v3/calendars/")) {
    if (o.headers?.Authorization !== "Bearer gtok") return antw({}, 401);
    const r = /^\/calendar\/v3\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/.exec(p); if (!r) return antw({}, 404);
    if (!r[2] && m === "POST") { const id = nid("ev"); gcal.set(id, { id, cal: r[1], ...b }); log.push(["gcal+", id]); return antw({ id }); }
    if (m === "PATCH") { const e = gcal.get(r[2]); if (!e) return antw({}, 404); Object.assign(e, b); return antw({ id: r[2] }); }
    if (m === "DELETE") { if (stuk.gcalWeg) return antw({ error: "tijdelijk" }, 500); log.push(["gcal-", r[2]]); gcal.delete(r[2]); return antw(null, 204); }
    return antw({}, 400);
  }
  if (u.host === "graph.microsoft.com") {
    if (o.headers?.Authorization !== "Bearer ms-tok") return antw({}, 401);
    if (p === "/v1.0/me/todo/lists" && m === "GET") return antw({ value: [...todo].map(([id, l]) => ({ id, displayName: l.displayName, wellknownListName: l.wellknownListName || "none" })) });
    if (p === "/v1.0/me/todo/lists" && m === "POST") { const id = nid("TD"); todo.set(id, { displayName: b.displayName, taken: new Map() }); log.push(["td+lijst", id]); return antw({ id }, 201); }
    const r = /^\/v1\.0\/me\/todo\/lists\/([^/]+)\/tasks(?:\/([^/]+))?$/.exec(p);
    if (r) {
      const l = todo.get(r[1]); if (!l) return antw({}, 404);
      if (!r[2] && m === "GET") return antw({ value: [...l.taken.values()] });
      if (!r[2] && m === "POST") {
        if (stuk.todoNa-- <= 0) return antw({ error: { code: "serviceNotAvailable" } }, 503);
        const id = nid("td"); l.taken.set(id, { id, title: b.title, body: b.body, importance: b.importance, dueDateTime: b.dueDateTime, status: b.status }); log.push(["td+", r[1], id]); return antw({ id }, 201);
      }
      const t = l.taken.get(r[2]); if (!t) return antw({}, 404);
      if (m === "PATCH") { log.push(["td~", r[1], r[2]]); Object.assign(t, { title: b.title, body: b.body, importance: b.importance, dueDateTime: b.dueDateTime, status: b.status }); return antw(t); }
      if (m === "DELETE") { log.push(["td-", r[1], r[2]]); l.taken.delete(r[2]); return antw(null, 204); }
    }
    const c = /^\/v1\.0\/me\/calendars\/([^/]+)\/events$/.exec(p);
    if (c && m === "POST") { const id = nid("oe"); outlook.set(id, { id, cal: c[1], ...b }); log.push(["outlook+", id]); return antw({ id }, 201); }
    const e = /^\/v1\.0\/me\/events\/([^/]+)$/.exec(p);
    if (e && m === "PATCH") { const x = outlook.get(e[1]); if (!x) return antw({}, 404); Object.assign(x, b); return antw({ id: e[1] }); }
    if (e && m === "DELETE") { log.push(["outlook-", e[1]]); outlook.delete(e[1]); return antw(null, 204); }
    return antw({}, 404);
  }
  return antw({}, 404);
});

const { opslag } = await import(ROOT + "/js/data.js");
const TS = await import(ROOT + "/js/takensync.js");
const SY = await import(ROOT + "/js/sync.js");
const d = () => opslag.d;
const KG = VG.id + "|GL1", morgen = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
// Google Taken: een project met een taak eronder, twee losse taken, een afgeronde
const L = gt.get("GL1").taken;
L.set("gp1", { id: "gp1", title: "Boot winterklaar", status: "needsAction" });
L.set("gt1", { id: "gt1", title: "Motor spoelen", notes: "met zoet water", status: "needsAction", parent: "gp1", due: morgen + "T00:00:00.000Z" });
L.set("gt2", { id: "gt2", title: "Zeilen drogen", status: "needsAction" });
L.set("gt3", { id: "gt3", title: "Huur betaald", status: "completed", completed: new Date().toISOString() });
const ext = (id, x) => ({ bron: KG, id, h: "" , ...x });
Object.assign(d(), {
  overzichten: [{ id: "werk", naam: "Werk", modus: "vrij", tijden: [], doelAgenda: VG.id + "|primary" }],
  projecten: [{ id: "p1", type: "project", titel: "Boot winterklaar", status: "open", overzicht: "werk", ext: ext("gp1") }],
  taken: [
    { id: "t1", type: "taak", titel: "Motor spoelen", notitie: "met zoet water", deadline: morgen, status: "open", overzicht: "werk", project: "p1", urgent: true, belangrijk: true,
      duur: 90, streef: morgen, wie: [], ai: { aan: true, chat: [{ id: "c1", van: "ai", tekst: "Welke motor?" }] }, ext: ext("gt1") },
    { id: "t2", type: "taak", titel: "Zeilen drogen", status: "open", overzicht: "werk", duur: 30, wie: [], ext: ext("gt2") },
    { id: "t3", type: "taak", titel: "Huur betaald", status: "klaar", overzicht: "werk", wie: [], ext: ext("gt3") },
    { id: "t4", type: "taak", titel: "Voor Sanne", status: "open", overzicht: "werk", wie: ["sanne@example.com"] },
  ],
  planning: [{ id: "b1", item: "t2", overzicht: "werk", titel: "Zeilen drogen", start: morgen + "T09:00:00.000Z", eind: morgen + "T09:30:00.000Z" }],
  takenlijsten: { [KG]: { lijst: "werk", bekend: ["gp1", "gt1", "gt2", "gt3"], naam: "Werk", standaard: true, account: VG.email, accountSoort: "google" } },
  agendas: { [VG.id + "|primary"]: { soort: "bezet", naam: "Ik", schrijf: true, primair: true, account: VG.email, accountSoort: "google" },
             [VM.id + "|CAL1"]: { soort: "bezet", naam: "Agenda", schrijf: true, primair: true, account: VM.email, accountSoort: "ms" } },
});
// eerst een gewone afstemming (zoals elke dag): de afdrukken kloppen, het blok staat in Google Agenda
await TS.syncTaken({});
await SY.zetNaarAgendas();
const gEv = d().extern?.b1?.eventId;
if (!gEv || !gcal.has(gEv)) fout("opzet: blok niet in Google Agenda");
const gVoor = JSON.stringify([...L]);
const T = (id) => d().taken.find(x => x.id === id) || d().projecten.find(x => x.id === id);
const todoTaken = () => [...todo].filter(([id]) => id !== "TD0").flatMap(([, l]) => [...l.taken.values()]);

// ---------- L1 ----------
console.log("L1 halverwege mislukt → niets omgezet");
{
  const f0 = fouten.length;
  stuk.todoNa = 2;
  let fe = null; try { await TS.lijstVerhuizen("werk", { nieuw: VM.id, naam: "Werk" }); } catch (e) { fe = e; }
  if (!fe) fout("L1: geen fout terwijl To Do halverwege faalde");
  if (TS.takenlijstVan("werk") !== KG) fout("L1: de koppeling is toch omgezet: " + TS.takenlijstVan("werk"));
  if (["p1", "t1", "t2", "t3"].some(id => T(id)?.ext?.bron !== KG)) fout("L1: taken hangen niet meer aan Google Taken");
  if (d().takenlijsten[KG].lijst !== "werk" || d().takenlijsten[KG].uit) fout("L1: oude takenlijst los");
  if (JSON.stringify([...L]) !== gVoor || log.some(([s]) => s.startsWith("gt-") || s.startsWith("gt~"))) fout("L1: Google Taken aangeraakt");
  if ([...todo].length !== 2) fout("L1: verwacht 1 nieuwe takenlijst in To Do, er zijn er " + ([...todo].length - 1));
  if (!/niets omgezet/.test(fe?.message || "")) fout("L1: melding zegt niet dat er niets omgezet is: " + fe?.message);
  if (fouten.length === f0) ok(`fout gemeld („${String(fe?.message || "").slice(0, 90)}…”), Google Taken onaangeroerd`);
}

// ---------- L2 + L3 ----------
console.log("L2 opnieuw → verder waar het bleef; L3 alles omgezet, extra's intact, Google Taken staat er nog");
{
  const f0 = fouten.length, aantalVoor = todoTaken().length;
  // tussendoor een gewone afstemming: de nieuwe (lege) takenlijst wordt geen nieuwe Tijdkompas-lijst
  await TS.syncTaken({ maakLijst: () => { fout("L2: afstemmen maakte een nieuwe lijst voor de half verhuisde takenlijst"); return "x"; } });
  stuk.todoNa = Infinity;
  const r = await TS.lijstVerhuizen("werk", { nieuw: VM.id, naam: "Werk" });
  const nk = r.naarK, tdl = todo.get(nk.split("|")[1]);
  if ([...todo].length !== 2) fout("L2: tweede takenlijst gemaakt in To Do");
  const titels = [...(tdl?.taken.values() || [])].map(t => t.title).sort();
  if (JSON.stringify(titels) !== JSON.stringify(["Boot winterklaar", "Motor spoelen", "Zeilen drogen"])) fout("L2: To Do bevat " + JSON.stringify(titels) + " (na eerst " + aantalVoor + ")");
  if (fouten.length === f0) ok(`verder gegaan: ${aantalVoor} stonden er al, nu ${titels.length}, niets dubbel`);
  const f3 = fouten.length;
  if (TS.takenlijstVan("werk") !== nk || !nk.startsWith(VM.id + "|")) fout("L3: lijst hangt niet aan To Do");
  for (const id of ["p1", "t1", "t2"]) if (T(id)?.ext?.bron !== nk || !tdl?.taken.has(T(id)?.ext?.id)) fout("L3: " + id + " niet gekoppeld aan To Do");
  if (T("t3")?.ext || T("t4")?.ext) fout("L3: afgeronde taak of taak van een ander hangt aan To Do");
  if (tdl && [...tdl.taken.values()].find(t => t.title === "Motor spoelen")?.importance !== "high") fout("L3: ⭐ (matrix 'Nu doen') niet gezet");
  const t1 = T("t1");
  if (!(t1.urgent && t1.belangrijk && t1.duur === 90 && t1.streef === morgen && t1.project === "p1" && t1.ai?.chat?.[0]?.tekst === "Welke motor?" && t1.notitie === "met zoet water")) fout("L3: extra's kwijt: " + JSON.stringify(t1));
  if (d().taken.length !== 4 || d().projecten.length !== 1) fout("L3: aantal taken/projecten veranderd");
  if (JSON.stringify([...L]) !== gVoor || log.some(([s]) => s === "gt-" || s === "gt~")) fout("L3: Google Taken aangeraakt");
  const oud = d().takenlijsten[KG];
  if (oud.lijst || !oud.uit || oud.bekend.length || JSON.stringify(oud.verhuisd?.ids?.sort()) !== JSON.stringify(["gp1", "gt1", "gt2", "gt3"])) fout("L3: oude takenlijst niet netjes los: " + JSON.stringify(oud));
  if (!r.oud || r.oud.n !== 4) fout("L3: verslag oud: " + JSON.stringify(r.oud));
  if (r.agenda !== VM.id + "|CAL1" || d().overzichten[0].doelAgenda !== VM.id + "|CAL1") fout("L3: lijstagenda niet naar Outlook: " + r.agenda);
  if (fouten.length === f3) ok(`omgezet: ${r.n} taken in To Do, ⭐ gezet, extra's intact, Google Taken onaangeroerd (${oud.verhuisd.ids.length} staan er nog)`);
}

// ---------- L4 ----------
console.log("L4 de gewone afstemming daarna");
{
  const f0 = fouten.length, n0 = todoTaken().length, l0 = log.length;
  await TS.syncTaken({ maakLijst: () => { fout("L4: nieuwe lijst gemaakt"); return "x"; } });
  await TS.syncTaken({});
  if (todoTaken().length !== n0) fout("L4: aantal in To Do veranderd: " + n0 + " → " + todoTaken().length);
  if (log.slice(l0).some(([s]) => s.startsWith("gt") || s.startsWith("td+") || s.startsWith("td-"))) fout("L4: afstemmen deed iets: " + JSON.stringify(log.slice(l0)));
  if (d().taken.length !== 4 || d().projecten.length !== 1 || T("t1").status !== "open") fout("L4: taken in Tijdkompas veranderd");
  if (fouten.length === f0) ok("niets dubbel, niets weg, niets in Google Taken aangeraakt");
}

// ---------- L5 ----------
console.log("L5 agenda: eerst in Outlook, dan pas uit Google Agenda");
{
  const f0 = fouten.length;
  stuk.gcalWeg = true;
  await SY.zetNaarAgendas();
  const x = d().extern.b1;
  if (x?.bron !== VM.id + "|CAL1" || !outlook.has(x.eventId)) fout("L5: blok niet in Outlook: " + JSON.stringify(x));
  if (!gcal.has(gEv)) fout("L5: Google-afspraak al weg terwijl weghalen mislukte");
  if (x?.oud?.eventId !== gEv) fout("L5: oude afspraak niet onthouden om later weg te halen");
  const i1 = log.findIndex(([s]) => s === "outlook+");
  if (i1 < 0) fout("L5: niets in Outlook gezet");
  stuk.gcalWeg = false;
  await SY.zetNaarAgendas();
  if (gcal.has(gEv) || d().extern.b1?.oud) fout("L5: oude afspraak niet alsnog weggehaald");
  if (outlook.size !== 1) fout("L5: " + outlook.size + " afspraken in Outlook");
  if (log.findIndex(([s]) => s === "gcal-") < i1) fout("L5: eerst weggehaald, dan pas gezet");
  if (fouten.length === f0) ok("in Outlook gezet; Google-afspraak pas daarna weg (na een mislukte poging de volgende keer)");
}

// ---------- L6 ----------
console.log("L6 oude taken weghalen alleen met akkoord, alleen díe taken");
{
  const f0 = fouten.length;
  L.set("gnieuw", { id: "gnieuw", title: "Later in Google gezet", status: "needsAction" });
  const v = TS.verhuisdeLijsten("werk");
  if (v.length !== 1 || v[0].k !== KG || v[0].n !== 4) fout("L6: verhuisdeLijsten: " + JSON.stringify(v));
  const r = await TS.oudeTakenWeghalen(KG);
  if (r.n !== 4 || r.rest) fout("L6: weghalen: " + JSON.stringify(r));
  if (JSON.stringify([...L.keys()]) !== JSON.stringify(["gnieuw"])) fout("L6: Google Taken bevat " + JSON.stringify([...L.keys()]));
  if (TS.verhuisdeLijsten().length) fout("L6: melding blijft staan");
  if (d().taken.length !== 4 || todoTaken().length !== 3) fout("L6: Tijdkompas of To Do veranderd");
  if (fouten.length === f0) ok("alleen de 4 verhuisde taken weg uit Google Taken; een later gezette taak blijft");
}

// ---------- L7 ----------
console.log("L7 terug naar Google Taken (nieuwe takenlijst)");
{
  const f0 = fouten.length, tdVoor = todoTaken().length;
  const r = await TS.lijstVerhuizen("werk", { nieuw: VG.id, naam: "Werk terug" });
  const gl = gt.get(r.naarK.split("|")[1]);
  const p = [...(gl?.taken.values() || [])].find(t => t.title === "Boot winterklaar"), m = [...(gl?.taken.values() || [])].find(t => t.title === "Motor spoelen");
  if (!p || !m || m.parent !== p.id) fout("L7: taak niet onder het project in Google Taken: " + JSON.stringify([...(gl?.taken.values() || [])]));
  if (T("t1").ext?.bron !== r.naarK || T("p1").ext?.id !== p?.id) fout("L7: niet gekoppeld aan de nieuwe Google-takenlijst");
  if (todoTaken().length !== tdVoor) fout("L7: To Do aangeraakt");
  const l7 = log.length;
  await TS.syncTaken({});
  if (gl.taken.size !== 3 || log.slice(l7).some(([s]) => s.startsWith("gt") || s.startsWith("td"))) fout("L7: afstemmen daarna veranderde iets: " + JSON.stringify(log.slice(l7)));
  // weghalen kan niet meer als de oude takenlijst weer aan een lijst hangt
  const tdK = TS.verhuisdeLijsten("werk")[0]?.k; d().takenlijsten[tdK].lijst = "werk2";
  if (await TS.oudeTakenWeghalen(tdK).then(() => true, () => false)) fout("L7: weghalen terwijl de oude takenlijst weer gekoppeld is");
  d().takenlijsten[tdK].lijst = "";
  if (fouten.length === f0) ok(`terug in Google Taken „Werk terug”: project met taak eronder; in To Do staan ze nog (${tdVoor})`);
}

console.log(fouten.length ? "✗ lijst-verhuizen MISLUKT:\n- " + fouten.join("\n- ") : "✓ lijst-verhuizen geslaagd (nagebootst: Google Taken, To Do, Google Agenda, Outlook)");
process.exit(fouten.length ? 1 : 0);
