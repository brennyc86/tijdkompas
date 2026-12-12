// Tijdkompas — test v212 koppelen fase 2, kant van het hoofd: de oude kopie van de geheimen in de cloud wissen mag met gelinkte
// accounts alleen als elk gelinkt account de kluis van het hoofd AANTOONBAAR kan lezen (controle, geen aanname).
//  W1 gelinkt account zonder bewijs → niet wissen, met uitleg wie en wat te doen
//  W2 bewijs zoals het gelinkte account het maakt (zelfde kluis, alle geheimen) → wissen mag; geen waarden in het bewijs
//  W3 bewijs van een andere/oudere kluis (ander kenmerk) → niet
//  W4 er kwam een geheim bij (nieuwe agent) dat het gelinkte account nog niet las → niet; opnieuw gelezen → wel
//  W5 bewijs weggehaald (toegang ingetrokken) → niet;  W6 wissen zelf lukt met een geldig bewijs
// Draai met:  cd tests && node koppelen-wissen.mjs
process.env.TK_ADRES = "https://brennyc86.github.io/tijdkompas/";   // live: alleen daar mag wissen
const { ROOT, fout, fouten, ok, wacht, store, lever, F, mem, nieuwToken, worker, resultaat } = await import("./nep-profiel.mjs");

const A = "uidA", B = "uidB", AM = "a@prive.example", BM = "b@werk.example";
const LINK = "L".repeat(32), SEIN = "https://ntfy.sh/geheim-onderwerp-123";
const VA = { id: "google:" + AM, soort: "google", email: AM, naam: "Privé", doelen: ["agenda", "schijf"], token: nieuwToken(AM), verloopt: Date.now() + 3600e3 };
mem["tk_verbindingen"] = JSON.stringify([VA]); mem["tk_schilacc"] = JSON.stringify([VA.id]);
worker.uid = () => A;
store.set("gebruikers/" + A, { schema: 1, aliassen: [B], aliasInfo: { [B]: { email: BM, naam: "Werk" } }, profiel: { email: AM, naam: "Privé" }, instellingen: {},
  aiToegang: [{ id: LINK, aid: "a1", naam: "Claude", sein: SEIN, aangemaakt: "2026-12-01", toegang: [] }], koppelingen: [{ id: VA.id, soort: "google", email: AM, doelen: ["agenda", "schijf"] }] });
store.set("gebruikers/" + B, { hoofd: A, aliassen: [A], schema: 1, instellingen: {} });
store.set("lijsten/L1", { naam: "Thuis", eigenaar: A, leden: [A, B], ledenInfo: {} });

const K = await import(ROOT + "/js/kluis.js");
const G = await import(ROOT + "/js/geheimen.js");
const C = await import(ROOT + "/js/cloud.js");
const P = await import(ROOT + "/js/profiel.js");
const { opslag } = await import(ROOT + "/js/data.js");
let cb; const AUTH = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A: AUTH, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: A, email: AM, displayName: "Privé", emailVerified: true, providerData: [] });
await wacht(500);
if (!C.cloudGeladen() || C.profiel().leden.length !== 2) fout("opzet: cloud/profiel niet geladen: " + JSON.stringify(C.profiel()));
P.startProfiel();
await K.kluisStart(); await K.kluisMaak();
G.startGeheimen();
if (!(await G.kopieerNaarKluis())) fout("opzet: kopiëren naar de kluis: " + G.geheimStaat.fout);
await G.leesBevestigd(); await wacht(3500);   // profiel.js zet de plek van de kluis in het document
if (store.get("gebruikers/" + A)?.kluisPlek?.id !== VA.id) fout("opzet: kluisPlek niet in het document van het hoofd: " + JSON.stringify(store.get("gebruikers/" + A)?.kluisPlek));

// zoals het gelinkte account het doet (koppelen-toegang T5): de kluis lezen met toegang tot deze map, bewijs in ZIJN document
async function bewijsVanB() {
  const r = await K.leesKluisVan({ ...VA });
  if (r.status !== "open") fout("opzet: kluis niet te lezen voor B: " + r.status + " " + r.fout);
  await G.zetFamilieBevestigd("nep-" + A, r.geheimen, r.kenmerk);
  return G.leesBewijs("nep-" + A, VA.id);
}
const zetBewijs = async (b) => { store.set("gebruikers/" + B, { ...store.get("gebruikers/" + B), kluisLeest: { [A]: b } }); lever(); await wacht(200); };

// W1
let m = await G.wissenMag();
if (m.mag || !m.waarom.includes(BM) || !/toestemming/.test(m.waarom)) fout("W1: wissen mag zonder bewijs van het gelinkte account, of geen uitleg: " + JSON.stringify(m));
else ok("gelinkt account zonder bewijs: wissen kan niet, met uitleg wie en wat te doen");
// W2
const b = await bewijsVanB();
if (/L{32}|ntfy/.test(JSON.stringify(b)) || b.n !== 2) fout("W2: bewijs bevat een geheim of telt verkeerd: " + JSON.stringify(b));
await zetBewijs(b);
m = await G.wissenMag();
if (!m.mag) fout("W2: wissen mag niet met een geldig bewijs: " + m.waarom);
else ok("geldig bewijs (zelfde kluis, alle geheimen, zonder waarden) → wissen mag");
// W3
await zetBewijs({ ...b, kenmerk: "anderKenmerk" });
m = await G.wissenMag();
if (m.mag || !/andere/.test(m.waarom)) fout("W3: bewijs van een andere kluis geaccepteerd: " + JSON.stringify(m));
else ok("bewijs van een andere/oudere kluis → niet");
// W4
await zetBewijs(b);
opslag.d.aiToegang.push({ id: "N".repeat(32), aid: "a2", naam: "Nieuw", aangemaakt: "2026-12-12", toegang: [] });
await G.kopieerNaarKluis(); await G.leesBevestigd();
m = await G.wissenMag();
if (m.mag || !/kwam iets bij/.test(m.waarom)) fout("W4: nieuw geheim dat B nog niet las, toch wissen: " + JSON.stringify(m));
await zetBewijs(await bewijsVanB());
m = await G.wissenMag();
if (!m.mag) fout("W4: na opnieuw lezen mag wissen nog steeds niet: " + m.waarom);
if (!fouten.length) ok("nieuw geheim dat het gelinkte account nog niet las → niet; na opnieuw lezen → wel");
// W5
await zetBewijs(null);
if ((await G.wissenMag()).mag) fout("W5: wissen mag nadat het bewijs is weggehaald");
else ok("bewijs weggehaald (toegang ingetrokken) → niet");
// W6
await zetBewijs(await bewijsVanB());
const r = await G.wisCloudKopie();
const doc = store.get("gebruikers/" + A);
if (!r.ok || doc.geheimen !== "kluis" || JSON.stringify(doc).includes(LINK)) fout("W6: wissen met geldig bewijs mislukt: " + JSON.stringify(r));
else ok("wissen met gelinkt account en geldig bewijs: gelukt, niets leesbaars meer in de cloud");

resultaat("koppelen-wissen-test");
