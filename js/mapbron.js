// Tijdkompas — schil fase 4 (v218, testversie): je eigen map als ENIGE bron, Firestore niet meer voor je eigen gegevens.
//
// Brendan (13 dec 2026): alle inhoud staat uitsluitend in het account van de gebruiker. Deze module is een tussenlaag voor
// Firestore (dezelfde functies die js/cloud.js gebruikt: doc, collection, query, where, onSnapshot, getDoc(s), setDoc, updateDoc,
// deleteDoc, writeBatch, deleteField, arrayUnion, arrayRemove). Staat de bron voor dit account op "map", dan gaan je EIGEN
// documenten naar een bestand in je eigen map in plaats van naar Firestore:
//   gebruikers/<jij>, en je eigen lijsten en mappen (alleen jij als lid) met hun taken, projecten en koers.
// Alles wat echt gedeeld moet worden blijft via Firestore lopen: lijsten met iemand anders, uitnodigingen, de versleutelde
// brievenbus van de AI-link (aibus), abonneerlinks (feeds, alleen als je dat toestaat) en koppelcodes.
// cloud.js merkt er niets van; daardoor blijft alles (afstemmen, herstelpunten, AI, delen) hetzelfde werken.
//
// Het bestand: tijdkompas-bron.json in je map (Google: map Tijdkompas; OneDrive: Apps › Tijdkompas). Per document per veld een
// tijdstempel; twee apparaten voegen samen per veld (nieuwste wint), zodat niemand het werk van een ander apparaat overschrijft.
// Na elke keer schrijven leest Tijdkompas het bestand terug en vergelijkt het.
//
// Alleen op de testomgeving en alleen voor een account zonder gelinkte accounts (fase 4 is een test). De testomgeving deelt de
// database met tijdkompas.nl: in deze stand schrijft test NIETS van je eigen gegevens naar Firestore, dus tijdkompas.nl blijft
// precies zoals het was. Terug = de schakelaar uit: Tijdkompas leest weer uit Firestore (wat je in de testmodus veranderde, blijft
// in tijdkompas-bron.json en in het herstelpunt staan).
import { isTest } from "./omgeving.js";
import { schilVerbindingen, schrijfInMap, leesUitMap, bestandVersie, eigenOpslagMag, samenvoegers } from "./schil.js";

export const BRON = "tijdkompas-bron.json";
const VLAG = "tk_bron";
export const bronStand = { actief: false, uid: "", vId: "", geladen: false, fout: "", bezig: false, laatst: 0, gecontroleerd: false, docs: 0 };
const luisteraars = new Set();
export const opBron = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });
/** Door app.js/tests gezet: de map (verbinding) van dit account, schrijven en lezen in die map, en de versie van een bestand */
export const bronHaak = {
  verbinding: () => { if (!eigenOpslagMag()) return null; const k = bronKeuze(bronStand.uid); const l = schilVerbindingen(); return l.find(v => v.id === (k?.v || bronStand.vId)) || null; },
  schrijf: (v, naam, tekst) => schrijfInMap(v, naam, tekst), lees: (v, naam) => leesUitMap(v, naam), versie: (v, naam) => bestandVersie(v, naam),
  isTest: () => isTest,
};

// ---------- de keuze op dit apparaat ----------
const vlaggen = () => { try { return JSON.parse(localStorage.getItem(VLAG) || "{}") || {}; } catch { return {}; } };
export const bronKeuze = (uid) => vlaggen()[uid] || null;
/** Staat op dit apparaat voor een account de map als bron? Alleen dan zit de tussenlaag ertussen (anders verandert er niets) */
export const bronOpDitApparaat = () => Object.values(vlaggen()).some(x => x?.bron === "map");
export function zetBronKeuze(uid, waarde) {
  const v = vlaggen(); if (waarde) v[uid] = waarde; else delete v[uid];
  try { localStorage.setItem(VLAG, JSON.stringify(v)); } catch {}
}

// ---------- het geheugen (wat in het bestand staat) ----------
// docs: pad → { v: gegevens, t: { veld: tijdstempel } }; weg: pad → tijdstempel (weggegooid)
// lid: "lijsten/<id>" of "mappen/<id>" → [staat in je map?, tijdstempel]. Ook "eruit" (gedeeld, naar Firestore) heeft een tijdstempel,
// zodat een ander apparaat met een oudere stand hem niet terugzet.
const docs = new Map(), weg = new Map(), lid = new Map();
const zetLid = (pad, ja, ts = nu()) => { if ((lid.get(pad)?.[1] || 0) <= ts) lid.set(pad, [!!ja, ts]); };
const isLid = (pad) => lid.get(pad)?.[0] === true;
const telLid = (soort) => [...lid].filter(([p, [ja]]) => ja && p.startsWith(soort + "/")).length;
const kloon = (x) => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
export function stabiel(x) {
  if (Array.isArray(x)) return "[" + x.map(stabiel).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + stabiel(x[k])).join(",") + "}";
  return JSON.stringify(x ?? null);
}
let klok = 0;
const nu = () => (klok = Math.max(klok + 1, Date.now()));

/** Welke lijst of map hoort bij dit pad, en staat die in je map? */
function inMap(pad) {
  const [soort, id] = pad.split("/");
  if (soort === "gebruikers") return id === bronStand.uid;
  if (soort === "lijsten" || soort === "mappen") return isLid(`${soort}/${id}`);
  return false;
}
const alleenIk = (x) => { const l = Array.isArray(x?.leden) ? x.leden : []; return l.every(u => u === bronStand.uid) && !(x?.uitgenodigd || []).length; };

// ---------- samenvoegen per veld (nieuwste wint) ----------
/** Voegt het bestand b samen in het geheugen. Geeft de paden die hier veranderden, en of het geheugen iets nieuwers heeft dan b. */
function voegSamen(b) {
  const veranderd = new Set(); let hierNieuwer = false;
  const bd = b?.docs || {}, bw = b?.weg || {};
  for (const [pad, [ja, ts]] of Object.entries(b?.lid || {})) {
    const hier = lid.get(pad);
    if (!hier || hier[1] < ts) { if (hier?.[0] !== !!ja) veranderd.add(pad); lid.set(pad, [!!ja, ts]); }
    else if (hier[1] > ts) hierNieuwer = true;
  }
  for (const pad of lid.keys()) if (!(pad in (b?.lid || {}))) hierNieuwer = true;
  for (const [pad, ts] of Object.entries(bw)) {
    const hier = docs.get(pad), laatste = hier ? Math.max(0, ...Object.values(hier.t || {})) : 0;
    if ((weg.get(pad) || 0) < ts) weg.set(pad, ts);
    if (hier && laatste < ts) { docs.delete(pad); veranderd.add(pad); }
  }
  for (const [pad, d] of Object.entries(bd)) {
    const hier = docs.get(pad);
    if ((weg.get(pad) || 0) > Math.max(0, ...Object.values(d.t || {}))) { hierNieuwer = true; continue; }
    if (!hier) { docs.set(pad, kloon(d)); veranderd.add(pad); continue; }
    for (const k of new Set([...Object.keys(d.t || {}), ...Object.keys(hier.t || {})])) {
      const td = d.t?.[k] || 0, th = hier.t?.[k] || 0;
      if (td > th) { if (k in (d.v || {})) hier.v[k] = kloon(d.v[k]); else delete hier.v[k]; hier.t[k] = td; veranderd.add(pad); }
      else if (th > td) hierNieuwer = true;
    }
  }
  for (const pad of docs.keys()) if (!(pad in bd)) hierNieuwer = true;
  for (const pad of weg.keys()) if (!(pad in bw)) hierNieuwer = true;
  return { veranderd, hierNieuwer };
}
export function alsBestand() {
  const o = {}; for (const [p, d] of [...docs].sort(([a], [b]) => a.localeCompare(b))) o[p] = d;
  return { app: "tijdkompas", soort: "bron", versie: 1, uid: bronStand.uid,
    uitleg: "Je eigen gegevens in Tijdkompas: dit bestand is de bron (testversie). Niet zelf wijzigen; Tijdkompas werkt het bij en voegt de wijzigingen van je apparaten samen. Zie LEESMIJ.txt.",
    lid: Object.fromEntries([...lid].sort()), docs: o, weg: Object.fromEntries([...weg].sort()) };
}

/** Meerdere bronbestanden (bijv. twee apparaten maakten tegelijk een nieuw bestand) samenvoegen: per veld de nieuwste, niets kwijt.
 *  Los van het geheugen hierboven; voor het opruimen van dubbele bestanden in de map (js/schil.js). null = niet samen te voegen. */
export function voegBronnenSamen(teksten) {
  const js = teksten.map(t => { try { return JSON.parse(t); } catch { return null; } }).filter(j => j?.app === "tijdkompas" && j?.soort === "bron");
  if (!js.length || js.length !== teksten.length || new Set(js.map(j => j.uid)).size > 1) return null;
  const D = {}, W = {}, Ld = {};
  for (const j of js) {
    for (const [p, ts] of Object.entries(j.weg || {})) W[p] = Math.max(W[p] || 0, +ts || 0);
    for (const [p, x] of Object.entries(j.lid || {})) if (Array.isArray(x) && (!Ld[p] || Ld[p][1] < x[1])) Ld[p] = [!!x[0], +x[1] || 0];
    for (const [p, d] of Object.entries(j.docs || {})) {
      const h = D[p] || (D[p] = { v: {}, t: {} });
      for (const [k, ts] of Object.entries(d.t || {})) if (+ts > (h.t[k] || 0)) { if (k in (d.v || {})) h.v[k] = d.v[k]; else delete h.v[k]; h.t[k] = +ts; }
      for (const k of Object.keys(d.v || {})) if (!(k in h.t) && !(k in h.v)) h.v[k] = d.v[k];
    }
  }
  for (const [p, d] of Object.entries(D)) if ((W[p] || 0) > Math.max(0, ...Object.values(d.t))) delete D[p];
  const sorteer = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  return { ...js.at(-1), lid: sorteer(Ld), docs: sorteer(D), weg: sorteer(W) };
}
samenvoegers.set(BRON, async (v, versies) => {
  const u = voegBronnenSamen(versies.map(x => x.tekst));
  return u && { hoofd: versies[0].id, tekst: JSON.stringify(u) };
});

// ---------- lezen en schrijven in je map ----------
let schrijfTimer = null, schrijftNu = null, vuil = false, mislukt = 0;
async function leesBestand() {
  if (!bronHaak.verbinding()) throw new Error("de koppeling met je map staat niet aan op dit apparaat (Instellingen → Agenda's & accounts → Je eigen opslag)");
  const t = await bronHaak.lees(bronHaak.verbinding(), BRON);
  if (t == null || t === "") return null;
  const j = JSON.parse(t);
  if (j?.app !== "tijdkompas" || j?.soort !== "bron") throw new Error(`${BRON} in je map is geen bronbestand van Tijdkompas; er is niets overschreven`);
  if (j.uid !== bronStand.uid) throw new Error(`${BRON} in je map hoort bij een ander Tijdkompas-account; er is niets overschreven`);
  return j;
}
/** Bestand lezen, samenvoegen, (als het hier iets nieuwers heeft) schrijven en teruglezen. Meerdere aanroepen = één tegelijk. */
export function bronBijwerken() {
  if (schrijftNu) { vuil = true; return schrijftNu; }
  schrijftNu = (async () => {
    bronStand.bezig = true; meld();
    try {
      do {
        vuil = false;
        const b = await leesBestand();
        const { veranderd, hierNieuwer } = b ? voegSamen(b) : { veranderd: new Set(), hierNieuwer: true };
        if (veranderd.size) geef(veranderd);
        if (hierNieuwer || !b) {
          const tekst = JSON.stringify(alsBestand());
          await bronHaak.schrijf(bronHaak.verbinding(), BRON, tekst);
          const terug = await bronHaak.lees(bronHaak.verbinding(), BRON);
          bronStand.gecontroleerd = !!terug && stabiel(JSON.parse(terug)) === stabiel(JSON.parse(tekst));
          if (!bronStand.gecontroleerd) throw new Error(`${BRON} in je map komt niet overeen met wat Tijdkompas schreef; straks opnieuw`);
        } else bronStand.gecontroleerd = true;
      } while (vuil);
      bronStand.fout = ""; bronStand.laatst = Date.now();
      mislukt = 0;
    } catch (e) { bronStand.fout = String(e?.message || e); mislukt++; setTimeout(() => planSchrijven(Math.min(120e3, 5e3 * 2 ** (mislukt - 1))), 0); }
    finally { bronStand.bezig = false; bronStand.docs = docs.size; schrijftNu = null; meld(); }
  })();
  return schrijftNu;
}
function planSchrijven(ms = 1500) { clearTimeout(schrijfTimer); schrijfTimer = setTimeout(() => bronBijwerken(), ms); }
/** Kijk of een ander apparaat iets veranderde (eens per 30 s als het venster zichtbaar is, en bij terugkomen) */
let versieLaatst = "", pollTimer = null;
async function kijk() {
  if (!bronStand.actief || !bronStand.geladen || schrijftNu) return;
  try {
    const v = bronHaak.versie ? await bronHaak.versie(bronHaak.verbinding(), BRON) : "";
    if (v && v === versieLaatst) return;
    versieLaatst = v;
    await bronBijwerken();
  } catch {}
}
function startKijken() {
  clearInterval(pollTimer);
  pollTimer = setInterval(() => { if (globalThis.document?.visibilityState !== "hidden") kijk(); }, 30e3);
  globalThis.addEventListener?.("visibilitychange", () => { if (globalThis.document?.visibilityState === "visible") kijk(); });
}

// ---------- laden ----------
let klaarBeloofd = null, klaarLos = null;
const klaar = () => klaarBeloofd || (klaarBeloofd = new Promise(r => (klaarLos = r)));
/** Zet de bron aan voor dit account (bij het inloggen, als de keuze op dit apparaat "map" is): het bestand lezen */
export async function bronStart(uid) {
  const k = bronKeuze(uid);
  if (!k || k.bron !== "map" || !bronHaak.isTest()) { bronStand.actief = false; return false; }
  Object.assign(bronStand, { actief: true, uid, vId: k.v || "", geladen: false, fout: "" });
  klaar();
  try {
    if (!bronHaak.verbinding()) throw new Error("de koppeling met je map staat niet aan op dit apparaat (Instellingen → Agenda's & accounts → Je eigen opslag)");
    const b = await leesBestand();
    if (!b) throw new Error(`${BRON} staat niet (meer) in je map. Zet hem terug uit je prullenbak, of zet 'Firestore niet meer gebruiken' uit`);
    docs.clear(); weg.clear(); lid.clear();
    voegSamen(b);
    bronStand.geladen = true; bronStand.gecontroleerd = true; bronStand.docs = docs.size;
    startKijken();
  } catch (e) { bronStand.fout = String(e?.message || e); }
  klaarLos?.(); meld();
  return bronStand.geladen;
}

// ---------- de tussenlaag voor Firestore ----------
const DEL = Object.freeze({ __tk: "del" });
const isSentinel = (x) => x && typeof x === "object" && typeof x.__tk === "string";
let ECHT = null, DB = null;
/** Een verwijzing van deze tussenlaag (doc, collectie of query). Echte Firestore-verwijzingen (x.ref uit een echte snapshot) gaan
 *  ongewijzigd door. */
const maakRef = (soort, dbx, delen) => ({ __bron: true, soort, db: dbx, delen: delen.filter(x => typeof x === "string").flatMap(x => x.split("/")).filter(Boolean),
  get pad() { return this.delen.join("/"); }, get id() { return this.delen.at(-1); }, get path() { return this.pad; } });
const echtRef = (r) => !r?.__bron ? r : r.soort === "doc" ? ECHT.doc(r.db, ...r.delen) : r.soort === "col" ? ECHT.collection(r.db, ...r.delen)
  : ECHT.query(echtRef(r.col), ECHT.where(r.w.f, r.w.op, r.w.v));
function naarEcht(o) {
  if (isSentinel(o)) return o.__tk === "del" ? ECHT.deleteField() : o.__tk === "union" ? ECHT.arrayUnion(...o.x) : ECHT.arrayRemove(...o.x);
  if (Array.isArray(o)) return o.map(naarEcht);
  if (o && typeof o === "object" && Object.getPrototypeOf(o) === Object.prototype) return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, naarEcht(v)]));
  return o;
}
const naarMap = (r) => !!r?.__bron && bronStand.actief && r.db === DB && inMap(r.pad);
/** Harde grens: staat de bron op je map maar is het bestand (nog) niet geladen, dan weet Tijdkompas niet welke lijsten van jou zijn.
 *  Dan gaat er NIETS naar gebruikers/, lijsten/ of mappen/ in Firestore (anders zou de testversie tijdkompas.nl kunnen overschrijven). */
function bewaak(r) {
  const pad = r?.__bron ? (r.db === DB ? r.pad : "") : String(r?.path || "");
  if (bronStand.actief && !bronStand.geladen && /^(gebruikers|lijsten|mappen)(\/|$)/.test(pad))
    throw Object.assign(new Error("Je map Tijdkompas is (nog) niet geladen; er is niets opgeslagen. " + (bronStand.fout || "")), { code: "unavailable" });
}
/** Je eigen lijst/map die alleen in Firestore staat (bijv. op tijdkompas.nl gemaakt nadat je dit aanzette): in deze stand niet tonen,
 *  zodat de testversie er nooit in schrijft */
export const verborgen = new Set();
const eigenInFirestore = (soort, x) => { const d = x.data?.() || {}; const ja = alleenIk(d) && d.eigenaar === bronStand.uid; if (ja) verborgen.add(`${soort}/${x.id}`); return ja; };

// luisteraars op het geheugen: pad (doc) of collectiepad (col) → Set van functies
const mapLuister = new Set();
function geef(paden) {
  // een lijst/map ging je map in of uit: wie op de taken/koers ervan luistert, kiest opnieuw waar hij luistert
  if ([...paden].some(p => /^(lijsten|mappen)\/[^/]+$/.test(p))) for (const l of [...mapLuister]) l.herkies?.();
  for (const l of [...mapLuister]) if ([...paden].some(p => l.raakt(p))) l.vuur();
}
const docSnap = (pad) => { const d = docs.get(pad); return { id: pad.split("/").pop(), ref: maakRef("doc", DB, pad.split("/")), exists: () => !!d, data: () => d ? kloon(d.v) : undefined }; };
function colDocs(col, w = null) {
  const n = col.split("/").length + 1;
  return [...docs.keys()].filter(p => p.startsWith(col + "/") && p.split("/").length === n)
    .filter(p => !w || (Array.isArray(docs.get(p).v?.[w.f]) && docs.get(p).v[w.f].includes(w.v))).sort().map(docSnap);
}
const colSnap = (lijst) => ({ docs: lijst, size: lijst.length, empty: !lijst.length, forEach: (f) => lijst.forEach(f) });

/** Een veld-pad met punten (updateDoc) in een object zetten */
function zetPad(o, pad, w, t, ts) {
  const delen = pad.split("."), top = delen[0];
  if (delen.length === 1) {
    if (w === DEL || w?.__tk === "del") delete o[top];
    else if (w?.__tk === "union") o[top] = [...new Set([...(Array.isArray(o[top]) ? o[top] : []), ...w.x])];
    else if (w?.__tk === "remove") o[top] = (Array.isArray(o[top]) ? o[top] : []).filter(x => !w.x.some(y => stabiel(y) === stabiel(x)));
    else o[top] = kloon(w);
  } else {
    let x = (o[top] && typeof o[top] === "object" && !Array.isArray(o[top])) ? o[top] : (o[top] = {});
    for (const d of delen.slice(1, -1)) x = (x[d] && typeof x[d] === "object" && !Array.isArray(x[d])) ? x[d] : (x[d] = {});
    const laatste = delen.at(-1);
    if (w?.__tk === "del") delete x[laatste];
    else if (w?.__tk === "union") x[laatste] = [...new Set([...(Array.isArray(x[laatste]) ? x[laatste] : []), ...w.x])];
    else if (w?.__tk === "remove") x[laatste] = (Array.isArray(x[laatste]) ? x[laatste] : []).filter(y => !w.x.some(z => stabiel(z) === stabiel(y)));
    else x[laatste] = kloon(w);
  }
  t[top] = ts;
}
function diepSamen(oud, nieuw) {   // setDoc met merge: geneste objecten samenvoegen, lijsten vervangen
  const u = { ...(oud || {}) };
  for (const [k, v] of Object.entries(nieuw)) {
    if (isSentinel(v) && v.__tk === "del") delete u[k];
    else if (v && typeof v === "object" && !Array.isArray(v) && !isSentinel(v) && u[k] && typeof u[k] === "object" && !Array.isArray(u[k])) u[k] = diepSamen(u[k], v);
    else if (isSentinel(v)) { const t = {}; zetPad(u, k, v, t, 0); }
    else u[k] = kloon(v);
  }
  return u;
}
/** Welke soort schrijfactie hoort bij setDoc/batch.set met deze opties (Firestore: merge = diep samenvoegen; mergeFields = alleen
 *  deze velden vervangen, de rest blijft) */
const setSoort = (opt) => opt?.mergeFields ? ["velden", opt.mergeFields] : opt?.merge ? "merge" : "set";
/** Eén schrijfactie op het geheugen. soort: set | merge | upd | del | ["velden", lijst] */
function doeOpMap(soort, pad, data) {
  if (Array.isArray(soort)) {   // mergeFields
    const ts = nu(), d = docs.get(pad), v = kloon(d?.v || {}), t = { ...(d?.t || {}) };
    for (const k of soort[1]) {
      const top = String(k).split(".")[0], w = String(k).split(".").reduce((o, x) => o?.[x], data);
      if (w === undefined) { const tt = {}; zetPad(v, String(k), DEL, tt, ts); t[top] = ts; } else zetPad(v, String(k), w, t, ts);
    }
    docs.set(pad, { v, t }); weg.delete(pad); return;
  }
  const ts = nu(), d = docs.get(pad);
  if (soort === "del") { if (d) { docs.delete(pad); weg.set(pad, ts); } return; }
  if (soort === "upd" && !d) { const e = new Error(`Geen document om bij te werken: ${pad}`); e.code = "not-found"; throw e; }
  const v = soort === "set" ? {} : kloon(d?.v || {}), t = { ...(d?.t || {}) };
  if (soort === "set") {
    for (const k of Object.keys(d?.v || {})) t[k] = ts;   // vervangen: oude velden weg (met tijdstempel)
    for (const [k, w] of Object.entries(data)) { if (!(isSentinel(w) && w.__tk === "del")) v[k] = kloon(naarGewoon(w)); t[k] = ts; }
  } else if (soort === "merge") {
    const nieuw = diepSamen(v, data); for (const k of Object.keys(data)) t[k.split(".")[0]] = ts;
    Object.keys(v).forEach(k => delete v[k]); Object.assign(v, nieuw);
  } else for (const [k, w] of Object.entries(data)) zetPad(v, k, w, t, ts);
  docs.set(pad, { v, t }); weg.delete(pad);
}
const naarGewoon = (o) => isSentinel(o) ? undefined : Array.isArray(o) ? o.map(naarGewoon) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).filter(([, w]) => !isSentinel(w)).map(([k, w]) => [k, naarGewoon(w)])) : o;

/** Hoe het document eruitziet na deze update (zonder iets te veranderen), om te zien of de update de lijst deelt */
function naUpdate(pad, data) { const v = kloon(docs.get(pad)?.v || {}), t = {}; for (const [k, w] of Object.entries(data)) zetPad(v, k, w, t, 0); return v; }
/** Een eigen lijst krijgt een ander lid of een uitnodiging: hij gaat (met alles erin) van je map naar Firestore, want de ander kan
 *  niet in jouw map. Dat is de enige weg van je map naar Firestore, en alleen omdat jij de lijst deelt. */
async function naarFirestore(soort, id) {
  const pre = `${soort}/${id}`, onder = [...docs.keys()].filter(p => p.startsWith(pre + "/"));
  // eerst de lijst zelf (de regels voor taken kijken naar de lijst), dan wat erin zit
  if (docs.has(pre)) await ECHT.setDoc(ECHT.doc(DB, soort, id), docs.get(pre).v);
  for (let i = 0; i < onder.length; i += 400) {
    const b = ECHT.writeBatch(DB);
    for (const p of onder.slice(i, i + 400)) b.set(ECHT.doc(DB, ...p.split("/")), docs.get(p).v);
    await b.commit();
  }
  const paden = [pre, ...onder], ts = nu();
  if (docs.has(pre)) onderweg.set(pre, kloon(docs.get(pre).v));   // tot Firestore hem laat zien: niet even laten verdwijnen
  for (const p of paden) if (docs.has(p)) { docs.delete(p); weg.set(p, ts); }
  zetLid(pre, false, ts);
  bekendInFirestore.add(pre);
  // wie op de taken of koers van deze lijst luisterde (in je map), luistert voortaan in Firestore
  geef(new Set(paden)); planSchrijven(200);
}
/** Je eigen lijsten die alleen in Firestore staan (verborgen) toch in je map zetten. In Firestore verandert niets; de kopie daar
 *  telt in deze stand niet meer mee. */
export async function bronOvernemen() {
  if (!bronStand.actief || !bronStand.geladen) throw new Error("de bron staat niet op je map");
  const ts = nu(), zet = (pad, v) => docs.set(pad, { v: kloon(v), t: Object.fromEntries(Object.keys(v).map(k => [k, ts])) });
  let n = 0;
  for (const pad of [...verborgen]) {
    const [soort, id] = pad.split("/");
    const x = await ECHT.getDoc(ECHT.doc(DB, soort, id));
    if (!x.exists() || !alleenIk(x.data()) || x.data().eigenaar !== bronStand.uid) { verborgen.delete(pad); continue; }
    zet(pad, x.data());
    for (const sub of soort === "lijsten" ? ["items", "koers"] : ["koers"]) {
      const ss = await ECHT.getDocs(ECHT.collection(DB, soort, id, sub));
      for (const y of ss.docs) zet(`${pad}/${sub}/${y.id}`, y.data());
    }
    zetLid(pad, true, ts); verborgen.delete(pad); n++;
  }
  await bronBijwerken();
  geef(new Set([...lid.keys()]));
  return n;
}
/** Gaat deze schrijfactie een lijst/map delen? (anders dan alleen jij) → eerst naar Firestore */
async function deeltHet(pad, data) {
  const [soort, id, sub] = pad.split("/");
  if (sub || !["lijsten", "mappen"].includes(soort) || !isLid(`${soort}/${id}`)) return false;
  const leden = Array.isArray(data?.leden) ? data.leden : null, uit = Array.isArray(data?.uitgenodigd) ? data.uitgenodigd : null;
  if ((leden && leden.some(u => u !== bronStand.uid)) || (uit && uit.length)) { await naarFirestore(soort, id); return true; }
  return false;
}
/** Nieuwe eigen lijst of map (alleen jij): in je map */
function nieuwEigen(pad, data) {
  const [soort, id, sub] = pad.split("/");
  if (!bronStand.actief || sub || !["lijsten", "mappen"].includes(soort) || inMap(pad) || bekendInFirestore.has(pad)) return;
  if (data && alleenIk(data) && !lid.has(pad)) zetLid(pad, true);   // ooit gedeeld (eruit) = blijft in Firestore
}
const bekendInFirestore = new Set();   // lijsten/mappen die (ook) in Firestore staan: een gedeelde lijst blijft daar
const onderweg = new Map();             // net naar Firestore verhuisd (gedeeld), nog niet in de Firestore-snapshot

export function maakBronF(F, db) {
  ECHT = F; DB = db;
  const ref = maakRef;
  const B = {
    ...F,
    doc: (dbx, ...p) => ref("doc", dbx, p),
    collection: (dbx, ...p) => ref("col", dbx, p),
    where: (f, op, v) => ({ f, op, v }),
    query: (c, w) => ({ __bron: true, soort: "query", db: c.db, col: c, w, get pad() { return c.pad; } }),
    deleteField: () => DEL,
    arrayUnion: (...x) => ({ __tk: "union", x }),
    arrayRemove: (...x) => ({ __tk: "remove", x }),
    async getDoc(r) { if (naarMap(r)) { await klaar(); return docSnap(r.pad); } return F.getDoc(echtRef(r)); },
    async getDocFromServer(r) { if (naarMap(r)) { await klaar(); return docSnap(r.pad); } return F.getDocFromServer(echtRef(r)); },
    async getDocs(r) {
      if (r.__bron && r.soort === "col" && bronStand.actief && r.db === DB && inMap(r.pad + "/x")) { await klaar(); return colSnap(colDocs(r.pad)); }
      const s = await F.getDocs(echtRef(r));
      if (!bronStand.actief || r.db !== DB || !["lijsten", "mappen"].includes(r.pad)) return s;
      await klaar();
      const echt = s.docs.filter(x => { bekendInFirestore.add(`${r.pad}/${x.id}`); return !inMap(`${r.pad}/${x.id}`) && !eigenInFirestore(r.pad, x); });
      return colSnap([...echt, ...colDocs(r.pad, r.soort === "query" && r.w.op === "array-contains" ? r.w : null)]);
    },
    async setDoc(r, data, opt) {
      bewaak(r);
      if (r.db === DB && bronStand.actief) { if (await deeltHet(r.pad, data)) return F.setDoc(echtRef(r), naarEcht(data), opt); nieuwEigen(r.pad, data); }
      if (!naarMap(r)) return opt ? F.setDoc(echtRef(r), naarEcht(data), opt) : F.setDoc(echtRef(r), naarEcht(data));
      await klaar(); doeOpMap(setSoort(opt), r.pad, data); geef(new Set([r.pad])); planSchrijven();
    },
    async updateDoc(r, data) {
      bewaak(r);
      if (r.db === DB && bronStand.actief && await deeltHet(r.pad, naUpdate(r.pad, data))) return F.updateDoc(echtRef(r), naarEcht(data));
      if (!naarMap(r)) return F.updateDoc(echtRef(r), naarEcht(data));
      await klaar(); doeOpMap("upd", r.pad, data); geef(new Set([r.pad])); planSchrijven();
    },
    async deleteDoc(r) {
      bewaak(r);
      if (!naarMap(r)) return F.deleteDoc(echtRef(r));
      await klaar(); doeOpMap("del", r.pad); geef(new Set([r.pad])); planSchrijven();
    },
    writeBatch(dbx) {
      const ops = [];
      return {
        set(r, data, opt) { ops.push([setSoort(opt), r, data, opt]); return this; },
        update(r, data) { ops.push(["upd", r, data]); return this; },
        delete(r) { ops.push(["del", r]); return this; },
        async commit() {
          for (const [, r] of ops) bewaak(r);
          if (bronStand.actief) await klaar();
          for (const [s, r, data] of ops) if (s !== "del" && r.db === DB && bronStand.actief) {
            if (await deeltHet(r.pad, s === "upd" ? naUpdate(r.pad, data) : data)) continue;
            if (s !== "upd") nieuwEigen(r.pad, data);
          }
          const echt = ops.filter(([, r]) => !naarMap(r)), map = ops.filter(([, r]) => naarMap(r));
          // eerst controleren (zoals Firestore: alles of niets), dan pas iets in het geheugen veranderen
          for (const [s, r] of map) if (s === "upd" && !docs.has(r.pad)) { const e = new Error(`Geen document om bij te werken: ${r.pad}`); e.code = "not-found"; throw e; }
          if (echt.length) {
            const b = F.writeBatch(dbx);
            for (const [s, r, data, opt] of echt) s === "del" ? b.delete(echtRef(r)) : s === "upd" ? b.update(echtRef(r), naarEcht(data)) : opt ? b.set(echtRef(r), naarEcht(data), opt) : b.set(echtRef(r), naarEcht(data));
            await b.commit();
          }
          if (map.length) { for (const [s, r, data] of map) doeOpMap(s, r.pad, data); geef(new Set(map.map(([, r]) => r.pad))); planSchrijven(); }
        },
      };
    },
    onSnapshot(r, volgende, fout) {
      if (!r?.__bron || !bronStand.actief || r.db !== DB) return F.onSnapshot(echtRef(r), volgende, fout);
      const pad = r.pad, diepte = pad.split("/").length;
      const isLijstQuery = r.soort === "query" && ["lijsten", "mappen"].includes(pad) && r.w?.f === "leden";
      const isSub = r.soort === "col" && /^(lijsten|mappen)\/[^/]+\/[^/]+$/.test(pad);   // taken of koers van een lijst/map
      const isEigenDoc = r.soort === "doc" && inMap(pad);                                 // gebruikers/<jij>
      if (!isLijstQuery && !isSub && !isEigenDoc) return F.onSnapshot(echtRef(r), volgende, fout);
      let gestopt = false, echtDocs = [], echtBinnen = !isLijstQuery, stopEcht = () => {}, modus = "map";
      const vuur = () => {
        if (gestopt || modus !== "map") return;
        if (!bronStand.geladen) { fout?.(Object.assign(new Error("Je map Tijdkompas is niet bereikbaar: " + (bronStand.fout || "onbekend")), { code: "unavailable" })); return; }
        if (r.soort === "doc") volgende(docSnap(pad));
        else if (r.soort === "col") volgende(colSnap(colDocs(pad)));
        else if (echtBinnen) {
          const al = new Set(echtDocs.map(x => `${pad}/${x.id}`));
          const nog = [...onderweg].filter(([p, v]) => p.startsWith(pad + "/") && !al.has(p) && (v[r.w.f] || []).includes(r.w.v))
            .map(([p, v]) => ({ id: p.split("/").pop(), ref: echtRef(maakRef("doc", DB, p.split("/"))), exists: () => true, data: () => kloon(v) }));
          volgende(colSnap([...echtDocs.filter(x => !inMap(`${pad}/${x.id}`) && !eigenInFirestore(pad, x)), ...nog, ...colDocs(pad, r.w)]));
        }
      };
      const l = { pad, vuur,
        raakt: (p) => r.soort === "doc" ? p === pad : p.startsWith(pad + "/") && p.split("/").length === diepte + 1,
        // taken/koers: staat de lijst (nu) in je map, dan uit je map; is hij gedeeld (naar Firestore), dan uit Firestore. Wisselt vanzelf.
        herkies() {
          if (!isSub || gestopt) return;
          const wil = inMap(pad + "/x") ? "map" : "echt";
          if (wil === modus && (wil === "map" || stopEchtAan)) return;
          modus = wil; stopEcht(); stopEcht = () => {}; stopEchtAan = false;
          if (wil === "echt") { stopEcht = F.onSnapshot(echtRef(r), volgende, fout); stopEchtAan = true; } else klaar().then(vuur);
        } };
      let stopEchtAan = false;
      mapLuister.add(l);
      if (isLijstQuery) stopEcht = F.onSnapshot(echtRef(r), (s) => {
        echtDocs = s.docs; s.docs.forEach(x => { bekendInFirestore.add(`${pad}/${x.id}`); onderweg.delete(`${pad}/${x.id}`); });
        echtBinnen = true; klaar().then(vuur);
      }, fout);
      if (isSub) { modus = ""; l.herkies(); } else klaar().then(vuur);
      return () => { gestopt = true; mapLuister.delete(l); stopEcht(); };
    },
  };
  return B;
}

// ---------- aanzetten (vullen uit Firestore) en uitzetten ----------
/**
 * Vult het bronbestand met je eigen documenten zoals ze nu in Firestore staan (gebruikers/<jij>, je eigen lijsten en mappen met
 * alles erin), schrijft het in je map, leest het terug en vergelijkt. Pas daarna de keuze op dit apparaat (de app herlaadt).
 * In Firestore verandert niets. Bestaat het bestand al (ander apparaat), dan samenvoegen, nooit overschrijven.
 * extraVelden: velden die in je gebruikersdocument in de map erbij komen (bijv. geheimen: "kluis").
 */
export async function vulUitFirestore(F, db, uid, extraVelden = {}, v = null, bewerk = (x) => x) {
  const ts = nu(), lees = async (...p) => (await F.getDoc(F.doc(db, ...p)));
  Object.assign(bronStand, { uid, vId: v?.id || bronStand.vId });
  docs.clear(); weg.clear(); lid.clear();
  const zet = (pad, v) => docs.set(pad, { v: kloon(v), t: Object.fromEntries(Object.keys(v).map(k => [k, ts])) });
  const g = await lees("gebruikers", uid);
  if (!g.exists()) throw new Error("je gebruikersdocument is niet te lezen");
  if ((g.data().aliassen || []).length || g.data().hoofd) throw new Error("dit account is gelinkt aan een ander account; deze testversie kan nog alleen een los account");
  if (g.data().bron === "map") {
    // Firestore is al leeggemaakt (op een ander apparaat): je gegevens staan alleen in je map. Niets uit Firestore overnemen,
    // alleen controleren dat het bronbestand er is en leesbaar is.
    const t = await bronHaak.lees(bronHaak.verbinding(), BRON);
    let b = null; try { b = t ? JSON.parse(t) : null; } catch {}
    if (b?.soort !== "bron" || b?.uid !== uid) throw new Error(`je gegevens staan in je eigen map, maar ${BRON} is in deze map niet (leesbaar) te vinden. Kies dezelfde map als op je andere apparaat`);
    voegSamen(b);
    return { docs: docs.size, lijsten: telLid("lijsten"), mappen: telLid("mappen") };
  }
  const gv = bewerk({ ...g.data(), ...extraVelden });
  zet("gebruikers/" + uid, gv);
  for (const soort of ["lijsten", "mappen"]) {
    const s = await F.getDocs(F.query(F.collection(db, soort), F.where("leden", "array-contains", uid)));
    for (const x of s.docs) {
      if (!alleenIk(x.data()) || x.data().eigenaar !== uid) continue;   // gedeeld (of van een ander): blijft in Firestore
      zetLid(`${soort}/${x.id}`, true, ts);
      zet(`${soort}/${x.id}`, x.data());
      for (const sub of soort === "lijsten" ? ["items", "koers"] : ["koers"]) {
        const ss = await F.getDocs(F.collection(db, soort, x.id, sub));
        for (const y of ss.docs) zet(`${soort}/${x.id}/${sub}/${y.id}`, y.data());
      }
    }
  }
  bronStand.actief = false;   // nog niet: eerst schrijven en controleren
  const bestaand = await bronHaak.lees(bronHaak.verbinding(), BRON).catch(() => null);
  if (bestaand) {
    let b = null; try { b = JSON.parse(bestaand); } catch { throw new Error(`${BRON} in je map is onleesbaar; er is niets overschreven`); }
    if (b?.uid !== uid) throw new Error(`${BRON} in je map hoort bij een ander account; er is niets overschreven`);
    voegSamen(b);   // een ander apparaat was eerder: samenvoegen (nieuwste per veld wint)
  }
  const tekst = JSON.stringify(alsBestand());
  await bronHaak.schrijf(bronHaak.verbinding(), BRON, tekst);
  const terug = await bronHaak.lees(bronHaak.verbinding(), BRON);
  if (!terug || stabiel(JSON.parse(terug)) !== stabiel(JSON.parse(tekst))) throw new Error(`${BRON} in je map komt niet overeen met wat Tijdkompas schreef; de bron is niet veranderd`);
  return { docs: docs.size, lijsten: telLid("lijsten"), mappen: telLid("mappen") };
}
// ---------- fase 5 (v219, alleen gebouwd): Firestore leegmaken voor je eigen gegevens ----------
// Pas te gebruiken na Brendans test. Eerst: alles wat van jou in Firestore staat als archief in je map (teruggelezen en vergeleken),
// dan een merkteken in je gebruikersdocument (schema 3) zodat elke oudere app (en elk apparaat dat nog uit Firestore leest) niets meer
// schrijft, dan pas je eigen lijsten met alles erin weg. Terug kan altijd: terugInFirestore() zet de stand uit je map terug.
export const SCHEMA_BRON = 3;   // hoger dan wat apps t/m v219 begrijpen (data.js SCHEMA = 2): die schrijven dan niets meer
const BEWAAR = ["aliassen", "aliasInfo", "hoofd", "profiel"];   // blijven in Firestore (inlog en koppelen van accounts)
export const ARCHIEF = (d = new Date()) => `tijdkompas-firestore-archief-${d.toISOString().slice(0, 10)}.json`;
/** Mag het hier? Niet op live zolang de map-stand daar niet bestaat (bronStart kan alleen op test), en op test alleen met
 *  tk_testopruimen = "1" (test deelt de database met tijdkompas.nl: alleen met een testaccount!). */
export function leegMag() {
  if (!bronStand.actief || !bronStand.geladen) return { mag: false, waarom: "Zet eerst 'Firestore niet meer gebruiken' aan en laat je map laden." };
  if (bronHaak.isTest() && globalThis.localStorage?.getItem("tk_testopruimen") !== "1")
    return { mag: false, waarom: "Op de testomgeving niet: die deelt de database met tijdkompas.nl. Dit komt pas na de test, en dan per account met je akkoord." };
  if (bronStand.fout || !bronStand.gecontroleerd) return { mag: false, waarom: "Je map is nog niet gecontroleerd bijgewerkt" + (bronStand.fout ? ": " + bronStand.fout : ".") };
  if (verborgen.size) return { mag: false, waarom: `${verborgen.size} eigen ${verborgen.size === 1 ? "lijst staat" : "lijsten staan"} alleen in Firestore. Zet ${verborgen.size === 1 ? "die" : "ze"} eerst in je map.` };
  return { mag: true, waarom: "" };
}
/** Alles van jou in Firestore lezen (zonder de tussenlaag): gebruikersdocument + eigen lijsten/mappen met alles erin */
async function firestoreVanMij() {
  const uid = bronStand.uid, uit = {};
  const g = await ECHT.getDoc(ECHT.doc(DB, "gebruikers", uid));
  if (g.exists()) uit["gebruikers/" + uid] = g.data();
  for (const soort of ["lijsten", "mappen"]) {
    const s = await ECHT.getDocs(ECHT.query(ECHT.collection(DB, soort), ECHT.where("leden", "array-contains", uid)));
    for (const x of s.docs) {
      if (!alleenIk(x.data()) || x.data().eigenaar !== uid) continue;
      uit[`${soort}/${x.id}`] = x.data();
      for (const sub of soort === "lijsten" ? ["items", "koers"] : ["koers"]) {
        const ss = await ECHT.getDocs(ECHT.collection(DB, soort, x.id, sub));
        for (const y of ss.docs) uit[`${soort}/${x.id}/${sub}/${y.id}`] = y.data();
      }
    }
  }
  return uit;
}
/** Leegmaken. akkoord moet true zijn (de gebruiker koos er uitdrukkelijk voor). Geeft { weg, archief }. */
export async function leegmaken(akkoord = false) {
  if (akkoord !== true) throw new Error("zonder akkoord gebeurt er niets");
  const m = leegMag(); if (!m.mag) throw new Error(m.waarom);
  await bronBijwerken(); if (bronStand.fout) throw new Error(bronStand.fout);
  const uid = bronStand.uid, v = bronHaak.verbinding();
  const fs = await firestoreVanMij();
  // elke eigen lijst/map in Firestore moet ook in je map staan (anders eerst overnemen)
  const los = Object.keys(fs).filter(p => /^(lijsten|mappen)\/[^/]+$/.test(p) && !isLid(p));
  if (los.length) throw new Error(`${los.length} eigen ${los.length === 1 ? "lijst staat" : "lijsten staan"} alleen in Firestore; zet ze eerst in je map. Er is niets weggehaald.`);
  if (!docs.has("gebruikers/" + uid)) throw new Error("je gebruikersdocument staat niet in je map; er is niets weggehaald");
  // 1. archief in je map, teruggelezen en vergeleken
  const naam = ARCHIEF(), tekst = JSON.stringify({ app: "tijdkompas", soort: "firestore-archief", versie: 1, uid, gemaakt: new Date().toISOString(),
    uitleg: "Alles wat er van jou in de Tijdkompas-cloud (Firestore) stond op het moment dat je die liet leegmaken. Je gegevens staan nu in tijdkompas-bron.json; dit is een extra vangnet.", docs: fs });
  await bronHaak.schrijf(v, naam, tekst);
  const terug = await bronHaak.lees(v, naam);
  if (!terug || stabiel(JSON.parse(terug)) !== stabiel(JSON.parse(tekst))) throw new Error(`${naam} in je map komt niet overeen; er is niets weggehaald`);
  // 2. merkteken: vanaf nu schrijft geen enkele app nog iets van jou in Firestore
  const g = fs["gebruikers/" + uid] || {};
  await ECHT.setDoc(ECHT.doc(DB, "gebruikers", uid), { ...Object.fromEntries(BEWAAR.filter(k => k in g).map(k => [k, g[k]])),
    schema: SCHEMA_BRON, bron: "map", bronSinds: new Date().toISOString() });
  // 3. je eigen lijsten en mappen weg: eerst wat erin zit, dan de lijst zelf (de regels kijken naar de lijst)
  const onder = Object.keys(fs).filter(p => p.split("/").length === 4), boven = Object.keys(fs).filter(p => p.split("/").length === 2 && !p.startsWith("gebruikers/"));
  for (const groep of [onder, boven]) for (let i = 0; i < groep.length; i += 400) {
    const b = ECHT.writeBatch(DB);
    for (const p of groep.slice(i, i + 400)) b.delete(ECHT.doc(DB, ...p.split("/")));
    await b.commit();
  }
  // 4. controleren
  const na = await firestoreVanMij(), rest = Object.keys(na).filter(p => !p.startsWith("gebruikers/"));
  if (rest.length) throw new Error(`${rest.length} documenten staan nog in Firestore; probeer het opnieuw (je archief staat in je map)`);
  return { weg: onder.length + boven.length, archief: naam };
}
/** Staat Firestore voor dit account op 'leeggemaakt' (merkteken)? */
export async function leegGemaakt(uid = bronStand.uid) {
  const g = await ECHT.getDoc(ECHT.doc(DB, "gebruikers", uid));
  return g.exists() && g.data().bron === "map" ? g.data() : null;
}
/** De weg terug: je eigen gegevens uit je map weer in Firestore (lijsten met alles erin, gebruikersdocument zonder merkteken),
 *  teruggelezen. Daarna kan 'Terug naar Firestore'. */
export async function terugInFirestore() {
  if (!bronStand.actief || !bronStand.geladen) throw new Error("de bron staat niet op je map");
  await bronBijwerken(); if (bronStand.fout) throw new Error(bronStand.fout);
  const uid = bronStand.uid, g = (await ECHT.getDoc(ECHT.doc(DB, "gebruikers", uid))).data() || {};
  const paden = [...docs.keys()], lijstPaden = paden.filter(p => p.split("/").length === 2 && !p.startsWith("gebruikers/")), onder = paden.filter(p => p.split("/").length === 4);
  for (const p of lijstPaden) await ECHT.setDoc(ECHT.doc(DB, ...p.split("/")), docs.get(p).v);
  for (let i = 0; i < onder.length; i += 400) {
    const b = ECHT.writeBatch(DB);
    for (const p of onder.slice(i, i + 400)) b.set(ECHT.doc(DB, ...p.split("/")), docs.get(p).v);
    await b.commit();
  }
  const ik = { ...(docs.get("gebruikers/" + uid)?.v || {}) };
  for (const k of BEWAAR) { if (k in g) ik[k] = g[k]; else delete ik[k]; }
  delete ik.bron; delete ik.bronSinds;
  await ECHT.setDoc(ECHT.doc(DB, "gebruikers", uid), ik);   // als laatste: pas nu mogen andere apps weer schrijven
  for (const p of [...lijstPaden, ...onder]) {
    const x = await ECHT.getDoc(ECHT.doc(DB, ...p.split("/")));
    if (!x.exists() || stabiel(x.data()) !== stabiel(docs.get(p).v)) throw new Error(`${p} staat niet goed terug in Firestore; probeer het opnieuw`);
  }
  return { docs: lijstPaden.length + onder.length + 1 };
}

/** Voor de tests: het geheugen leeg (zoals een nieuwe pagina) */
export function bronVergeet() { docs.clear(); weg.clear(); onderweg.clear(); verborgen.clear(); lid.clear(); bekendInFirestore.clear(); mapLuister.clear(); klaarBeloofd = null; klaarLos = null; clearInterval(pollTimer); clearTimeout(schrijfTimer); Object.assign(bronStand, { actief: false, geladen: false, fout: "", uid: "" }); }
export const bronInhoud = () => ({ docs, weg, lid });
