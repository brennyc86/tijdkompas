// Tijdkompas — test v212 koppelen fase 2, kant van het gelinkte account (werk, account 2) dat in de opslag van het hoofd
// (privé, account 1) schrijft en diens kluis leest. Firestore, Google Drive per account, Google-venster en doorgeefluik nagebootst.
//  T1 zonder toestemming: agent van het hoofd (koppellink alleen als hash) → niets naar ai/<hash>; wachtrij wacht zichtbaar
//  T2 stille aanvraag (geen sleutel; bij een klik prompt 'none' met login_hint) lukt niet → één knop; verkeerd account gekozen → niets bewaard
//  T3 knop (één venster, blijvende sleutel voor DEZE inlog): toegang staat alleen op dit apparaat, niet in de koppelingen/cloud
//  T4 wachtrij: eigen kopie in de map van het hoofd (eigen bestandsnaam), LEESMIJ en kopie van het hoofd ongemoeid; fout → mislukt + waarom → opnieuw → gelukt; bewaard na herladen
//  T5 kluis van het hoofd lezen: agent werkt weer met de echte koppellink (ai/<link>, nooit ai/<hash>), bewijs kluisLeest in het eigen document (geen waarden)
//  T6 verlopen token: stil vernieuwd via de eigen blijvende sleutel (geen venster)
//  T7 toegang ingetrokken: geen bewijs meer en de geheimen van het hoofd zijn weg uit het geheugen
//  T8 stil bij een klik lukt als het account in deze browser bij Google is ingelogd (prompt 'none', geen scherm)
// Draai met:  cd tests && node koppelen-toegang.mjs
import { ROOT, fout, fouten, ok, wacht, store, lever, F, mem, drives, bestandIn, zetBestand, worker, gis, maakKluisVoor, resultaat, stoor, verzoeken } from "./nep-profiel.mjs";

const A = "uidA", B = "uidB", AM = "a@prive.example", BM = "b@werk.example";
const LINK = "L".repeat(32), SEIN = "https://ntfy.sh/geheim-onderwerp-123";
const PLEK = { id: "google:" + AM, soort: "google", email: AM };
worker.uid = () => B;
const { geheimHash } = await import(ROOT + "/js/geheimen.js");
const HASH = await geheimHash(LINK);
store.set("gebruikers/" + A, { schema: 2, geheimen: "kluis", aliassen: [B], aliasInfo: { [B]: { email: BM, naam: "Werk" } }, profiel: { email: AM, naam: "Privé" },
  aiToegang: [{ id: HASH, geheim: true, aid: "a1", naam: "Claude", aangemaakt: "2026-12-01", toegang: [] }],
  koppelingen: [{ id: PLEK.id, soort: "google", email: AM, doelen: ["agenda", "taken"] }], kluisPlek: PLEK, instellingen: {} });
store.set("gebruikers/" + B, { hoofd: A, aliassen: [A], schema: 1, instellingen: {} });
store.set("lijsten/L1", { naam: "Thuis", eigenaar: A, leden: [A, B], ledenInfo: {} });
store.set("lijsten/L1/items/t1", { titel: "Boot winterklaar", type: "taak", status: "open", ai: { aan: true, agent: "a1", door: A } });
// in de map van het hoofd staat al zijn eigen werk: dat mag nooit veranderen
zetBestand(AM, "LEESMIJ.txt", "LEESMIJ VAN HET HOOFD"); zetBestand(AM, "tijdkompas-kopie.json", '{"van":"hoofd"}');
await maakKluisVoor(AM, [
  { id: "k1", naam: "Koppellink Claude", soort: "geheim", ref: "ai:a1:link", waarde: LINK, log: [] },
  { id: "k2", naam: "Seintje Claude", soort: "geheim", ref: "ai:a1:sein", waarde: SEIN, log: [] },
  { id: "k3", naam: "Grok", soort: "api", waarde: "xai-GEHEIM", log: [] }]);
const kluisVoor = bestandIn(AM, "tijdkompas-kluis.json").inhoud;

const K = await import(ROOT + "/js/koppeling.js");
const { opslag } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const P = await import(ROOT + "/js/profiel.js");
let cb; const AUTH = { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} };
await C.cloudStart({ A: AUTH, F, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
K.blijvendHaak.idToken = async () => "id-" + B;
await cb({ uid: B, email: BM, displayName: "Werk", emailVerified: true, providerData: [] });
await wacht(500);
if (!C.cloudGeladen()) fout("opzet: cloud niet geladen");
if (C.profiel().hoofd !== A || !C.profiel().leden.includes(A)) fout("opzet: niet gelinkt aan het hoofd: " + JSON.stringify(C.profiel()));
P.startProfiel();
const aiDocs = () => [...store.keys()].filter(k => /^ai\//.test(k));

// T1 zonder toestemming
const ag = C.alleAgenten().find(a => a.aid === "a1");
if (!ag || !ag.geheimWeg || ag.id !== HASH) fout("T1: agent van het hoofd zonder kluis niet als 'geheimWeg' herkend: " + JSON.stringify(ag));
await C.aiBijwerken().catch(e => fout("T1: aiBijwerken: " + e.message));
if (aiDocs().length) fout("T1: zonder kluis toch naar de AI-link geschreven: " + aiDocs());
if (P.toegangStand(PLEK) !== "nodig" || !P.toegangNodig().some(m => m.id === PLEK.id)) fout("T1: toegang voor de opslag van het hoofd niet als nodig herkend");
if (!P.rijNodig()) fout("T1: gelinkt account schrijft niet via de wachtrij");
P.zetInRij({ soort: "kopie" }); await P.verwerkRij();
const w0 = P.wachtrij.items[0];
if (w0?.status !== "klaar" || !/toestemming/.test(w0.reden) || w0.naam !== "tijdkompas-kopie-b-werk-example.json") fout("T1: wachtrij-item wacht niet zichtbaar op toestemming: " + JSON.stringify(w0));
if (!fouten.length) ok("zonder toestemming: agent van het hoofd schrijft niets naar ai/<hash>; wachtrij-item wacht zichtbaar op toestemming");

// T2 stil lukt niet → knop; verkeerd account
await P.probeerStil(false);
if (P.toegangStand(PLEK) !== "nodig" || gis.vensters.length) fout("T2: stille aanvraag zonder sleutel opende een venster of gaf toegang");
await P.probeerStil(true);   // binnen een klik: prompt 'none' met login_hint; niet ingelogd bij Google → geen scherm, geen toegang
const v0 = gis.vensters[0];
if (!v0 || v0.prompt !== "none" || v0.hint !== AM || P.toegangStand(PLEK) !== "nodig") fout("T2: stille klik-aanvraag niet met prompt 'none' + login_hint, of gaf toch toegang: " + JSON.stringify(gis.vensters));
gis.kies = "iemand@anders.example";
try { await P.geefToegang(PLEK, { blijvend: true }); fout("T2: verkeerd account gekozen en toch toegang"); } catch (e) { if (!/kies a@prive/.test(e.message)) fout("T2: onduidelijke fout bij verkeerd account: " + e.message); }
if (K.losVerbinding(PLEK)) fout("T2: verkeerd account toch bewaard");
gis.kies = "";
if (!fouten.length) ok("stille aanvraag (zonder sleutel, en bij een klik met prompt 'none' + login_hint) lukt niet → knop; verkeerd account → niets bewaard");

// T3 knop (het tweede codevenster; het eerste was het verkeerde account in T2)
await P.geefToegang(PLEK, { blijvend: true });
const los = K.losVerbinding(PLEK);
if (!los?.token || !los.blijvend || P.toegangStand(PLEK) !== "ok") fout("T3: geen toegang na de knop: " + JSON.stringify(los));
if (gis.vensters.filter(v => v.soort === "code").length !== 2 || gis.vensters.at(-1).hint !== AM) fout("T3: niet precies één venster met login_hint: " + JSON.stringify(gis.vensters));
if (K.verbindingen().some(v => v.id === PLEK.id) || JSON.stringify(opslag.d.koppelingen || []).includes(AM)) fout("T3: toegang kwam in de koppelingen van account 2 (gaan naar de cloud)");
await wacht(900); C.planSchrijven(); await wacht(900);
if (JSON.stringify(store.get("gebruikers/" + B)).includes("tok-") || JSON.stringify(store.get("gebruikers/" + B)).includes(los.blijvend)) fout("T3: token of blijvende sleutel in de cloud");
if (!mem["tk_toegang"]?.includes(AM)) fout("T3: toegang niet op dit apparaat (tk_toegang)");
if (!fouten.length) ok("knop: één venster met login_hint, toegang + blijvende sleutel alleen op dit apparaat (niet in koppelingen of cloud)");

// T4 wachtrij
await wacht(50); await P.verwerkRij({ nu: true });
const kop = bestandIn(AM, "tijdkompas-kopie-b-werk-example.json");
if (P.wachtrij.items[0].status !== "gelukt" || !kop) fout("T4: kopie niet in de map van het hoofd: " + JSON.stringify(P.wachtrij.items[0]));
else if (!JSON.parse(kop.inhoud).gegevens.taken.some(t => t.titel === "Boot winterklaar")) fout("T4: kopie zonder de taken van het profiel");
if (bestandIn(AM, "LEESMIJ.txt").inhoud !== "LEESMIJ VAN HET HOOFD" || bestandIn(AM, "tijdkompas-kopie.json").inhoud !== '{"van":"hoofd"}') fout("T4: LEESMIJ of kopie van het hoofd overschreven");
if (bestandIn(AM, "tijdkompas-kluis.json").inhoud !== kluisVoor) fout("T4: kluis van het hoofd veranderd");
if ([...(drives.get(BM)?.values() || [])].length) fout("T4: schreef in de Drive van account 2 in plaats van die van het hoofd");
// fout → mislukt met reden → opnieuw → gelukt
stoor.upload = 9; stoor.uploadFout = 403;
P.zetInRij({ soort: "bestand", naam: "notitie.txt", tekst: "Hallo van werk" }); await P.verwerkRij();
let w = P.wachtrij.items.find(i => i.naam === "notitie.txt");
if (w?.status !== "mislukt" || !/weigert/.test(w.reden) || !(w.volgende > Date.now())) fout("T4: fout niet zichtbaar als mislukt + waarom + volgende poging: " + JSON.stringify(w));
stoor.upload = 9; stoor.uploadFout = -1; await P.verwerkRij({ nu: true });
w = P.wachtrij.items.find(i => i.naam === "notitie.txt");
if (w?.status !== "mislukt" || !/verbinding/.test(w.reden) || w.pogingen !== 2) fout("T4: netwerkfout niet als 'even geen verbinding': " + JSON.stringify(w));
const bewaard = JSON.parse(mem["tk_wachtrij"] || "[]");
if (!bewaard.some(i => i.naam === "notitie.txt" && i.status === "mislukt" && i.tekst === "Hallo van werk")) fout("T4: wachtrij niet bewaard voor na herladen");
stoor.upload = 0; await P.verwerkRij({ nu: true });
w = P.wachtrij.items.find(i => i.naam === "notitie.txt");
if (w?.status !== "gelukt" || bestandIn(AM, "notitie.txt")?.inhoud !== "Hallo van werk") fout("T4: na opnieuw proberen niet gelukt: " + JSON.stringify(w));
try { P.zetInRij({ soort: "bestand", naam: "tijdkompas-kluis.json", tekst: "x" }); fout("T4: kluisbestand van het hoofd overschrijfbaar via de wachtrij"); } catch {}
if (!fouten.length) ok("wachtrij: kopie in de map van het hoofd (eigen bestandsnaam, zijn bestanden en kluis ongemoeid); mislukt + waarom (geweigerd, geen verbinding), bewaard, opnieuw → gelukt");

// T5 kluis van het hoofd lezen
await P.leesFamilieKluizen(); await wacht(400);
const fk = P.famKluis.get(A);
if (fk?.status !== "open" || fk.n !== 2) fout("T5: kluis van het hoofd niet gelezen: " + JSON.stringify(fk));
const ag2 = C.alleAgenten().find(a => a.aid === "a1");
if (ag2?.id !== LINK || ag2.geheimWeg || ag2.sein !== SEIN) fout("T5: agent van het hoofd niet ingevuld uit zijn kluis: " + JSON.stringify(ag2));
await C.aiBijwerken().catch(e => fout("T5: aiBijwerken: " + e.message));
if (!store.has("aibus/" + (await (await import(ROOT + "/js/bus.js")).busId(LINK))) && !store.has("ai/" + LINK)) fout("T5: met de kluis van het hoofd niet naar de AI-link geschreven: " + aiDocs());
if (store.has("ai/" + HASH)) fout("T5: naar ai/<hash> geschreven");
const bewijs = store.get("gebruikers/" + B)?.kluisLeest?.[A];
if (!bewijs?.kenmerk || !bewijs.h || bewijs.n !== 2 || bewijs.plek !== PLEK.id) fout("T5: geen (volledig) bewijs kluisLeest in het eigen document: " + JSON.stringify(bewijs));
if (/L{32}|ntfy|xai-GEHEIM/.test(JSON.stringify(store.get("gebruikers/" + B)))) fout("T5: geheim van het hoofd in het document van account 2");
if (!fouten.length) ok("kluis van het hoofd gelezen met dezelfde toestemming: agent werkt met de echte koppellink, nooit ai/<hash>; bewijs zonder waarden in het eigen document");

// T6 verlopen token → stil vernieuwd
const vensters = gis.vensters.length;
const oud = JSON.parse(mem["tk_toegang"]); oud[PLEK.id].verloopt = 0; mem["tk_toegang"] = JSON.stringify(oud);
P.zetInRij({ soort: "kopie" }); await P.verwerkRij({ nu: true });
if (P.wachtrij.items[0].status !== "gelukt" || gis.vensters.length !== vensters || !(K.losVerbinding(PLEK).verloopt > Date.now())) fout("T6: verlopen toegang niet stil vernieuwd: " + JSON.stringify(P.wachtrij.items[0]));
else ok("verlopen toegang: stil vernieuwd met de eigen blijvende sleutel, geen venster");

// T7 ingetrokken
worker.ingetrokken.add(AM);
const o2 = JSON.parse(mem["tk_toegang"]); o2[PLEK.id].verloopt = 0; mem["tk_toegang"] = JSON.stringify(o2);
await P.leesFamilieKluizen(); await wacht(400);
if (store.get("gebruikers/" + B)?.kluisLeest?.[A]) fout("T7: bewijs bleef staan na intrekken (dan zou het hoofd ten onrechte mogen wissen)");
const ag3 = C.alleAgenten().find(a => a.aid === "a1");
if (!ag3?.geheimWeg) fout("T7: geheimen van het hoofd bleven in het geheugen na intrekken: " + JSON.stringify(ag3));
if (P.toegangStand(PLEK) === "nodig" && !P.toegangNodig().length) fout("T7: geen knop meer zichtbaar");
if (!fouten.length) ok("toegang ingetrokken: bewijs weg uit het document, geheimen van het hoofd weg uit het geheugen");

// T8 stil bij een klik als het account in deze browser bij Google is ingelogd
P.trekToegangIn(PLEK.id); worker.ingetrokken.clear(); gis.ingelogd.add(AM); P.toegangStaat.geprobeerd.clear();
await P.probeerStil(true);
if (P.toegangStand(PLEK) !== "ok" || gis.vensters.at(-1).prompt !== "none") fout("T8: stil bij een klik (prompt 'none') gaf geen toegang");
else ok("ingelogd bij Google in deze browser: stil bij de eerste klik (prompt 'none', login_hint), zonder knop");

void lever; void verzoeken;
resultaat("koppelen-toegang-test");
