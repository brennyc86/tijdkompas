// Tijdkompas — test v212 koppelen fase 3: de hoofdopslag van het profiel kiezen, zonder dat er iets verloren gaat.
//  H1 alleen het hoofdaccount kiest;  H2 zonder toegang tot de nieuwe plek: fout, niets veranderd
//  H3 wisselen: kopie + kluis op de nieuwe plek (teruggelezen, eigen accountsleutel daar), wijzer om, oude plek ongewijzigd + briefje
//  H4 mislukt schrijven op de nieuwe plek → fout, wijzer en kluis blijven waar ze waren
//  H5 terug naar een plek waar al een (oudere) kluis staat → samengevoegd: niets van beide kanten kwijt
//  H6 beheerde omgeving (testbv): geen hoofdopslag, toegang of wachtrij (geen privé-Drive)
// Draai met:  cd tests && node hoofdopslag.mjs
const { ROOT, fout, fouten, ok, wacht, store, F, mem, nieuwToken, worker, gis, bestandIn, appdataIn, stoor, resultaat } = await import("./nep-profiel.mjs");

const A = "uidA", B = "uidB", AM = "a@prive.example", A2 = "a@tweede.example", BM = "b@werk.example";
const V1 = { id: "google:" + AM, soort: "google", email: AM, naam: "Privé", doelen: ["agenda", "schijf"], token: nieuwToken(AM), verloopt: Date.now() + 3600e3 };
const V2 = { id: "google:" + A2, soort: "google", email: A2, naam: "Tweede", doelen: ["agenda"] };
mem["tk_verbindingen"] = JSON.stringify([V1, V2]); mem["tk_schilacc"] = JSON.stringify([V1.id]);
worker.uid = () => A;
store.set("gebruikers/" + A, { schema: 1, aliassen: [B], aliasInfo: { [B]: { email: BM } }, profiel: { email: AM }, instellingen: {},
  koppelingen: [{ id: V1.id, soort: "google", email: AM, doelen: ["agenda", "schijf"] }, { id: V2.id, soort: "google", email: A2, doelen: ["agenda"] }] });
store.set("gebruikers/" + B, { hoofd: A, aliassen: [A], schema: 1, instellingen: {}, koppelingen: [{ id: "ms:" + BM, soort: "ms", email: BM, doelen: ["agenda"] }] });
store.set("lijsten/L1", { naam: "Thuis", eigenaar: A, leden: [A, B], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Boot winterklaar", type: "taak", status: "open" });

const K = await import(ROOT + "/js/kluis.js");
const C = await import(ROOT + "/js/cloud.js");
const P = await import(ROOT + "/js/profiel.js");
const { beleid } = await import(ROOT + "/js/omgeving.js");
let cb; const AUTH = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A: AUTH, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
await cb({ uid: A, email: AM, displayName: "Privé", emailVerified: true, providerData: [] });
await wacht(500);
P.startProfiel();
await K.kluisStart(); await K.kluisMaak();
await K.itemErbij({ naam: "Grok", soort: "api", waarde: "xai-SLEUTEL-1" });
await K.geheimenErin([{ ref: "ai:a1:link", naam: "Koppellink Claude", waarde: "L".repeat(32) }]);
await wacht(3500);
const doc = () => store.get("gebruikers/" + A);
const opties = P.opslagOpties();
if (!opties.some(o => o.id === V2.id) || !opties.some(o => o.id === "ms:" + BM && o.uid === B)) fout("opzet: niet alle opslag van het profiel als keuze: " + JSON.stringify(opties));
if (P.hoofdopslag()?.id !== V1.id || P.hoofdopslag().gekozen) fout("opzet: standaard hoofdopslag is niet de map van de kluis: " + JSON.stringify(P.hoofdopslag()));

// H1
const echt = P.profielHaak.profiel;
P.profielHaak.profiel = () => ({ ...echt(), ik: B });
try { await P.kiesHoofdopslag(V2); fout("H1: een gelinkt account kon de hoofdopslag kiezen"); } catch (e) { if (!/hoofdaccount/.test(e.message)) fout("H1: onduidelijke fout: " + e.message); }
P.profielHaak.profiel = echt;
// H2
try { await P.kiesHoofdopslag(V2); fout("H2: wisselen zonder toegang tot de nieuwe plek"); } catch (e) { if (!/toestemming/.test(e.message)) fout("H2: onduidelijke fout: " + e.message); }
if (doc().hoofdopslag || bestandIn(A2, K.KLUISBESTAND)) fout("H2: er veranderde iets zonder toegang");
if (!fouten.length) ok("alleen het hoofdaccount kiest; zonder toegang tot de nieuwe plek verandert er niets");

// H3
await P.geefToegang(V2);
const verslag = await P.kiesHoofdopslag(V2);
await wacht(100);
const nieuw = bestandIn(A2, K.KLUISBESTAND), sleutel = appdataIn(A2, K.SLEUTELBESTAND);
if (!bestandIn(A2, "tijdkompas-kopie.json") || !JSON.parse(bestandIn(A2, "tijdkompas-kopie.json").inhoud).gegevens.taken.some(t => t.titel === "Boot winterklaar")) fout("H3: geen (volledige) kopie op de nieuwe plek");
if (!nieuw || !sleutel || nieuw.inhoud.includes("xai-SLEUTEL")) fout("H3: kluis of accountsleutel niet (versleuteld) op de nieuwe plek");
const oud = await K.leesKluisVan(P.verbindingVoor(V1));   // de oude kluis blijft (als reserve) volledig te openen
if (!bestandIn(AM, K.KLUISBESTAND) || oud.status !== "open" || oud.geheimen.get("ai:a1:link") !== "L".repeat(32)) fout("H3: oude kluis weg of niet meer te openen: " + oud.status);
if (!bestandIn(AM, P.VERHUISD)) fout("H3: geen briefje op de oude plek");
if (doc().hoofdopslag?.id !== V2.id || doc().hoofdopslag.vorige?.id !== V1.id || doc().kluisPlek?.id !== V2.id || !doc().kluisPlek.vast) fout("H3: wijzer niet omgezet: " + JSON.stringify({ h: doc().hoofdopslag, k: doc().kluisPlek }));
if (K.kluis.v?.id !== V2.id || K.kluis.items.find(i => i.naam === "Grok")?.waarde !== "xai-SLEUTEL-1") fout("H3: kluis in dit tabblad niet op de nieuwe plek of items kwijt");
const gm = await K.geheimenInMap();
if (gm.get("ai:a1:link") !== "L".repeat(32)) fout("H3: geheim niet terug te lezen op de nieuwe plek");
const r2 = await K.leesKluisVan(P.verbindingVoor(V2));
if (r2.status !== "open" || r2.geheimen.size !== 1) fout("H3: een ander (gelinkt) account kan de verhuisde kluis niet lezen: " + r2.status);
if (P.hoofdopslag()?.id !== V2.id || !P.hoofdopslag().gekozen) fout("H3: hoofdopslag niet gewijzigd");
if (!fouten.length) ok("wisselen: kopie + kluis op de nieuwe plek (teruggelezen, eigen accountsleutel), wijzer om, oude plek ongewijzigd met briefje — " + verslag.length + " stappen gemeld");

// H4 mislukt schrijven: terug naar V1 terwijl uploaden faalt
stoor.upload = 99; stoor.uploadFout = 500;
try { await P.kiesHoofdopslag(V1); fout("H4: wisselen 'gelukt' terwijl schrijven faalde"); } catch {}
stoor.upload = 0;
if (doc().hoofdopslag?.id !== V2.id || K.kluis.v?.id !== V2.id || doc().kluisPlek?.id !== V2.id) fout("H4: wijzer of kluis veranderd na een mislukte wissel");
else ok("mislukt schrijven op de nieuwe plek: fout, wijzer en kluis blijven waar ze waren");

// H5 terug naar V1 (daar staat de oude kluis nog): samenvoegen
await K.itemErbij({ naam: "Alleen nieuw", soort: "api", waarde: "NIEUW-2" });
await P.kiesHoofdopslag(V1); await wacht(100);
const namen = K.kluis.items.map(i => i.naam).sort().join(",");
if (K.kluis.v?.id !== V1.id || !/Alleen nieuw/.test(namen) || !/Grok/.test(namen) || !/Koppellink Claude/.test(namen)) fout("H5: samenvoegen met de oude kluis verloor iets: " + namen);
if (doc().hoofdopslag?.id !== V1.id || doc().hoofdopslag.vorige?.id !== V2.id) fout("H5: wijzer niet terug");
if (!bestandIn(A2, K.KLUISBESTAND) || !bestandIn(A2, P.VERHUISD)) fout("H5: tussenplek niet ongemoeid (met briefje)");
if (!fouten.length) ok("terug naar een plek met een oudere kluis: samengevoegd, niets kwijt; de tussenplek blijft staan");

// H6 beheerde omgeving
const was = beleid.eigenOpslag; beleid.eigenOpslag = false;
try { await P.kiesHoofdopslag(V2); fout("H6: hoofdopslag kiezen in een beheerde omgeving"); } catch {}
if (P.toegangNodig().length || P.zetInRij({ soort: "kopie" }) || P.verbindingVoor({ id: "google:x", soort: "google", email: "x" })) fout("H6: toegang of wachtrij in een beheerde omgeving");
beleid.eigenOpslag = was;
if (!fouten.length) ok("beheerde omgeving (testbv): geen hoofdopslag, toegang of wachtrij naar een privé-Drive");

void gis;
resultaat("hoofdopslag-test");
