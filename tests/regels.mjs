// Tijdkompas — test van firestore.rules tegen de echte Firestore-emulator (v160).
// Wat hier staat, mag of mag niet, precies zoals de app het schrijft:
//   basis  eigen gebruikersdocument, eigen lijst, gedeelde lijst als lid, vreemde lijst, uitnodiging, mappen, koersafspraken, feeds
//   T1     ai/{sleutel}: seintje alleen versleuteld (seinBlob), geen leesbaar 'sein', lengtes; meldingen
//   T2     toewijzing aan een AI-agent: niet op andermans naam; status/logboek/gesprek bijwerken mag; lege 'door' mag
//   T4     gelinkte accounts alleen wederzijds; jezelf bij een ander weghalen (mezelfEraf); koppelen met een koppelcode
//   T7     grenzen (titel, omschrijving, notitie, links, mensen, uitnodigingen, koerstitel) — en grote maar geldige data mag wél
//   v161   bestanden bij taken: hooguit 30 per taak; melding van een agent met 'bestand' (zet het doorgeefluik)
//   v181   melding met 'aanhaak' (hoe de agent aanhaakt; zet het doorgeefluik)
//   v232   melding met 'verbruik' (tokens en minuten van één taak)
//
// Draaien (Java + emulator nodig):
//   lokaal:   java -jar cloud-firestore-emulator-v1.22.0.jar --host 127.0.0.1 --port 8181 &
//             cd tests && FIRESTORE_EMULATOR_HOST=127.0.0.1:8181 node regels.mjs
//   Actions:  npx firebase-tools emulators:exec --only firestore --project demo-tijdkompas "node regels.mjs"
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, collection, query, where,
         arrayUnion, arrayRemove, deleteField, Timestamp, setLogLevel } from "firebase/firestore";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
setLogLevel("silent");   // verwachte weigeringen niet als ruis in het log

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host) {
  console.log("Geen Firestore-emulator (FIRESTORE_EMULATOR_HOST is leeg).");
  if (process.env.CI) { console.log("✗ regelstest niet gedraaid"); process.exit(1); }
  console.log("– regelstest overgeslagen (start de emulator, zie bovenaan dit bestand)"); process.exit(0);
}
const [h, p] = host.split(":");
const env = await initializeTestEnvironment({
  projectId: "demo-tijdkompas",
  firestore: { host: h, port: +p, rules: fs.readFileSync(process.env.REGELS || ROOT + "/firestore.rules", "utf8") },   // REGELS=pad: een andere versie van de regels testen
});

// ---------- hulpjes ----------
const fouten = []; let n = 0;
async function mag(naam, f) {
  n++;
  try { await assertSucceeds(f()); } catch (e) { fouten.push(`${naam} — geweigerd, maar moet mogen (${String(e?.message || e).split("\n")[0].slice(0, 200)})`); }
}
async function magNiet(naam, f) {
  n++;
  try { await assertFails(f()); } catch { fouten.push(`${naam} — toegestaan, maar moet geweigerd worden`); }
}
const mail = (uid) => `${uid}@voorbeeld.nl`;
const db = (uid, extra = {}) => env.authenticatedContext(uid, { email: mail(uid), email_verified: true, ...extra }).firestore();
const anoniem = () => env.unauthenticatedContext().firestore();
const info = (uid) => ({ naam: uid[0].toUpperCase() + uid.slice(1), email: mail(uid), foto: "" });
async function zaai(data) {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => { const d = c.firestore(); for (const [pad, x] of Object.entries(data)) await setDoc(doc(d, pad), x); });
}
const lijst = (eigenaar, leden, extra = {}) => ({ naam: "Lijst van " + eigenaar, kleur: "#4a90d9", icoon: "📋", eigenaar, leden,
  ledenInfo: Object.fromEntries(leden.map(u => [u, info(u)])), uitgenodigd: [], mensen: [], verdeling: "samen", map: "", ...extra });
const taak = (extra = {}) => ({ type: "taak", titel: "Boodschappen doen", status: "open", prioriteit: 2, deadline: "2026-12-10", gemaakt: "2026-12-01T10:00:00.000Z", ...extra });
const tekst = (lengte, stuk = "Één régel met accenten — ") => stuk.repeat(Math.ceil(lengte / stuk.length)).slice(0, lengte);
const b64 = (lengte) => "v1." + "AbCdEfGh0123+/xy".repeat(Math.ceil(lengte / 16)).slice(0, lengte - 3);
const SLEUTEL = "AiSleutel_" + "x".repeat(30);           // 40 tekens, voldoet aan ^[A-Za-z0-9_-]{32,64}$

// Familie: hoofd ← werk, hobby (wederzijds). vreemd = iemand anders. kaper wijst naar hoofd, maar hoofd kent hem niet.
const FAMILIE = {
  "gebruikers/hoofd": { aliassen: ["werk", "hobby"], aliasInfo: { werk: info("werk"), hobby: info("hobby") }, planning: [], instellingen: { thema: "licht" } },
  "gebruikers/werk": { hoofd: "hoofd", aliassen: ["hoofd"], planning: [] },
  "gebruikers/hobby": { hoofd: "hoofd", aliassen: ["hoofd"] },
  "gebruikers/vreemd": { planning: [] },
  "gebruikers/kaper": { hoofd: "hoofd", aliassen: ["hoofd"] },
  "lijsten/L1": lijst("hoofd", ["hoofd", "werk", "hobby"]),
  "lijsten/L1/items/t1": taak(),
  "lijsten/G": lijst("vreemd", ["vreemd", "hoofd"]),                    // gedeeld: van vreemd, hoofd is lid
  "lijsten/G/items/g1": taak({ titel: "Gedeelde taak" }),
  "lijsten/V": lijst("vreemd", ["vreemd"]),                             // vreemd, hoofd is geen lid
  "lijsten/V/items/v1": taak({ titel: "Niet van jou" }),
  "lijsten/U": lijst("vreemd", ["vreemd"], { uitgenodigd: [mail("hoofd"), mail("onbevestigd")] }),
  "mappen/M": { naam: "Werk", kleur: "#336699", icoon: "📁", eigenaar: "hoofd", leden: ["hoofd", "werk", "hobby"], ledenInfo: { hoofd: info("hoofd") }, uitgenodigd: [], ouder: "" },
  "mappen/MS": { naam: "Samen", kleur: "#993366", icoon: "🤝", eigenaar: "vreemd", leden: ["vreemd", "hoofd"], ledenInfo: { vreemd: info("vreemd"), hoofd: info("hoofd") }, uitgenodigd: [], ouder: "" },
};

// =====================================================================================================
// basis
// =====================================================================================================
await zaai(FAMILIE);
{
  const H = db("hoofd"), W = db("werk"), X = db("vreemd"), K = db("kaper");
  // gebruikersdocument
  await mag("eigen gebruikersdocument lezen", () => getDoc(doc(H, "gebruikers/hoofd")));
  await mag("eigen gebruikersdocument bijwerken (planning)", () => setDoc(doc(H, "gebruikers/hoofd"), { planning: [{ id: "b1", start: "2026-12-07T09:00" }] }, { mergeFields: ["planning"] }));
  await mag("gelinkt account (wederzijds) leest het hoofd", () => getDoc(doc(W, "gebruikers/hoofd")));
  await mag("hoofd leest gelinkt account", () => getDoc(doc(H, "gebruikers/werk")));
  await mag("werk leest hobby (zelfde hoofd, alle drie eens)", () => getDoc(doc(W, "gebruikers/hobby")));
  await mag("gelinkt account werkt planning van het hoofd bij", () => updateDoc(doc(W, "gebruikers/hoofd"), { planning: [] }));
  await magNiet("vreemde leest jouw gebruikersdocument", () => getDoc(doc(X, "gebruikers/hoofd")));
  await magNiet("vreemde schrijft in jouw gebruikersdocument", () => updateDoc(doc(X, "gebruikers/hoofd"), { planning: [] }));
  await magNiet("niet ingelogd leest gebruikersdocument", () => getDoc(doc(anoniem(), "gebruikers/hoofd")));
  await magNiet("account dat zelf naar het hoofd wijst maar niet is toegelaten, leest het hoofd", () => getDoc(doc(K, "gebruikers/hoofd")));
  await magNiet("gelinkt account voegt iemand toe aan de aliassen van het hoofd", () => updateDoc(doc(W, "gebruikers/hoofd"), { aliassen: arrayUnion("vreemd") }));

  // eigen lijst
  await mag("nieuwe eigen lijst met gelinkte accounts als lid", () => setDoc(doc(H, "lijsten/nieuw1"), lijst("hoofd", ["hoofd", "werk", "hobby"])));
  await mag("gelinkt account maakt lijst met eigenaar = hoofd", () => setDoc(doc(W, "lijsten/nieuw2"), lijst("hoofd", ["werk", "hoofd"])));
  await magNiet("nieuwe lijst met een vreemde als lid (zonder dat die accepteert)", () => setDoc(doc(H, "lijsten/nieuw3"), lijst("hoofd", ["hoofd", "vreemd"])));
  await magNiet("nieuwe lijst op naam van een ander", () => setDoc(doc(H, "lijsten/nieuw4"), lijst("vreemd", ["hoofd"])));
  await magNiet("nieuwe lijst met nep-e-mailadres in je eigen ledenregel", () => setDoc(doc(H, "lijsten/nieuw5"), lijst("hoofd", ["hoofd"], { ledenInfo: { hoofd: { naam: "H", email: "baas@bank.nl", foto: "" } } })));
  await magNiet("nieuwe lijst met ongeldige id", () => setDoc(doc(H, "lijsten/a.b"), lijst("hoofd", ["hoofd"])));
  await magNiet("nieuwe lijst met code in het icoon", () => setDoc(doc(H, "lijsten/nieuw6"), lijst("hoofd", ["hoofd"], { icoon: "<img>" })));
  await mag("eigen lijst hernoemen", () => updateDoc(doc(H, "lijsten/L1"), { naam: "Privé", kleur: "#ff8800" }));
  await mag("taak in eigen lijst schrijven", () => setDoc(doc(H, "lijsten/L1/items/t2"), taak({ titel: "Nieuwe taak" })));
  await mag("taak in eigen lijst bijwerken (alleen gewijzigde velden)", () => updateDoc(doc(H, "lijsten/L1/items/t1"), { status: "klaar", afgerond: "2026-12-07T10:00:00.000Z" }));
  await mag("taken van eigen lijst ophalen", () => getDocs(collection(H, "lijsten/L1/items")));
  await mag("gelinkt account leest taken in lijst van het hoofd", () => getDocs(collection(W, "lijsten/L1/items")));
  await mag("eigen lijsten opvragen (array-contains)", () => getDocs(query(collection(H, "lijsten"), where("leden", "array-contains", "hoofd"))));
  await magNiet("taak met ongeldige id", () => setDoc(doc(H, "lijsten/L1/items/a.b"), taak()));

  // gedeelde lijst (van vreemd) als lid
  await mag("lid leest gedeelde lijst", () => getDoc(doc(H, "lijsten/G")));
  await mag("lid schrijft taak in gedeelde lijst", () => setDoc(doc(H, "lijsten/G/items/g2"), taak({ titel: "Door hoofd" })));
  await mag("eigenaar leest taak van het lid", () => getDoc(doc(X, "lijsten/G/items/g2")));
  await mag("lid zet zijn gelinkte account erbij (zoals de app: hele document terug)", async () => {
    const srv = (await getDoc(doc(H, "lijsten/G"))).data();
    return setDoc(doc(H, "lijsten/G"), { ...srv, leden: [...srv.leden, "werk"], ledenInfo: { ...srv.ledenInfo, werk: info("werk") } });
  });
  await magNiet("lid hernoemt andermans lijst", () => updateDoc(doc(H, "lijsten/G"), { naam: "Van mij" }));
  await magNiet("lid zet een vreemde erbij", () => updateDoc(doc(H, "lijsten/G"), { leden: arrayUnion("kaper") }));
  await magNiet("lid haalt de eigenaar eruit", () => updateDoc(doc(H, "lijsten/G"), { leden: arrayRemove("vreemd") }));
  await magNiet("lid past de ledenregel van een ander aan", () => updateDoc(doc(H, "lijsten/G"), { "ledenInfo.vreemd": { naam: "Gek", email: mail("vreemd"), foto: "" } }));
  await magNiet("lid verwijdert andermans lijst", () => deleteDoc(doc(H, "lijsten/G")));
  await mag("lid verlaat gedeelde lijst (zichzelf en gelinkte accounts eruit)", () =>
    updateDoc(doc(H, "lijsten/G"), { leden: arrayRemove("hoofd", "werk"), "ledenInfo.hoofd": deleteField(), "ledenInfo.werk": deleteField() }));
  await magNiet("na verlaten: taak in die lijst lezen", () => getDoc(doc(H, "lijsten/G/items/g1")));

  // vreemde lijst
  await magNiet("vreemde lijst lezen", () => getDoc(doc(H, "lijsten/V")));
  await magNiet("taak in vreemde lijst lezen", () => getDoc(doc(H, "lijsten/V/items/v1")));
  await magNiet("taken van vreemde lijst opvragen", () => getDocs(collection(H, "lijsten/V/items")));
  await magNiet("taak in vreemde lijst schrijven", () => setDoc(doc(H, "lijsten/V/items/x1"), taak()));
  await magNiet("taak in vreemde lijst wissen", () => deleteDoc(doc(H, "lijsten/V/items/v1")));
  await magNiet("jezelf lid maken van een vreemde lijst", () => updateDoc(doc(H, "lijsten/V"), { leden: arrayUnion("hoofd") }));
  await magNiet("alle lijsten opvragen", () => getDocs(collection(H, "lijsten")));
  await magNiet("niet ingelogd: taak lezen", () => getDoc(doc(anoniem(), "lijsten/L1/items/t1")));

  // uitnodiging
  await mag("uitgenodigde (bevestigd e-mailadres) ziet de lijst", () => getDoc(doc(H, "lijsten/U")));
  await magNiet("uitgenodigde met onbevestigd e-mailadres ziet de lijst", () => getDoc(doc(db("onbevestigd", { email_verified: false }), "lijsten/U")));
  await magNiet("niet uitgenodigd: zichzelf lid maken", () => updateDoc(doc(db("anders"), "lijsten/U"), { leden: arrayUnion("anders") }));
  await magNiet("uitgenodigde zet ook een ander erbij", () => updateDoc(doc(H, "lijsten/U"), { leden: arrayUnion("hoofd", "kaper"), uitgenodigd: arrayRemove(mail("hoofd")) }));
  await mag("uitnodiging accepteren (zoals accepteer())", () =>
    updateDoc(doc(H, "lijsten/U"), { leden: arrayUnion("hoofd"), uitgenodigd: arrayRemove(mail("hoofd")), "ledenInfo.hoofd": info("hoofd") }));
  await mag("daarna gelinkte accounts erbij", () => updateDoc(doc(H, "lijsten/U"), { leden: arrayUnion("hoofd", "werk", "hobby") }));
  await mag("uitnodiging weigeren", () => updateDoc(doc(db("onbevestigd"), "lijsten/U"), { uitgenodigd: arrayRemove(mail("onbevestigd")) }));

  // mappen en koersafspraken
  await mag("nieuwe map", () => setDoc(doc(H, "mappen/M2"), { naam: "Hobby", kleur: "#228822", icoon: "🎨", eigenaar: "hoofd", leden: ["hoofd"], ledenInfo: { hoofd: info("hoofd") }, uitgenodigd: [], ouder: "M" }));
  await magNiet("vreemde leest map", () => getDoc(doc(X, "mappen/M")));
  await mag("lijst in gedeelde map met de leden van die map", () => setDoc(doc(H, "lijsten/inMap"), lijst("hoofd", ["hoofd", "vreemd"], { map: "MS" })));
  await magNiet("zelfde lijst buiten de map (vreemde zonder accepteren erbij)", () => setDoc(doc(H, "lijsten/buitenMap"), lijst("hoofd", ["hoofd", "vreemd"], { map: "" })));
  await magNiet("lijst in map waar je zelf geen lid van bent", () => setDoc(doc(db("kaper"), "lijsten/inMap2"), lijst("kaper", ["kaper", "vreemd"], { map: "MS" })));
  const koers = (extra = {}) => ({ id: "a1", titel: "Zelfstandig klantdemo's geven", toelichting: "Drie demo's zonder hulp", status: "loopt", taken: ["t1"], nee: [], doel: { soort: "lijst", id: "L1" }, gedeeld: true, ...extra });
  await mag("koersafspraak in eigen lijst", () => setDoc(doc(H, "lijsten/L1/koers/a1"), koers()));
  await mag("gelinkt account leest koersafspraak", () => getDoc(doc(W, "lijsten/L1/koers/a1")));
  await mag("koersafspraak in eigen map", () => setDoc(doc(H, "mappen/M/koers/a2"), koers({ id: "a2", doel: { soort: "map", id: "M" } })));
  await magNiet("vreemde leest koersafspraak", () => getDoc(doc(X, "lijsten/L1/koers/a1")));
  await magNiet("vreemde schrijft koersafspraak", () => setDoc(doc(X, "lijsten/L1/koers/a9"), koers({ id: "a9" })));
  await magNiet("vreemde schrijft koersafspraak in map", () => setDoc(doc(X, "mappen/M/koers/a9"), koers({ id: "a9" })));
  await mag("koersafspraak wissen", () => deleteDoc(doc(H, "lijsten/L1/koers/a1")));

  // feeds (abonneer-link)
  const FEED = "Feed_" + "k".repeat(35);
  const feed = (extra = {}) => ({ eigenaar: "hoofd", naam: "Werkagenda", ics: "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n", hash: "abc123", bijgewerkt: "2026-12-07T10:00:00.000Z", ...extra });
  await mag("eigen feed schrijven", () => setDoc(doc(H, "feeds/" + FEED), feed()));
  await mag("feed lezen met de sleutel (niet ingelogd, zoals het doorgeefluik)", () => getDoc(doc(anoniem(), "feeds/" + FEED)));
  await magNiet("feeds opsommen", () => getDocs(collection(anoniem(), "feeds")));
  await magNiet("feed op naam van een ander", () => setDoc(doc(X, "feeds/Feed_" + "z".repeat(35)), feed()));
  await magNiet("feed met korte sleutel", () => setDoc(doc(H, "feeds/kort"), feed()));

  // lijst met inhoud weggooien (verwijderMetInhoud): eerst de taken, dan de lijst
  await mag("taak in eigen lijst wissen", () => deleteDoc(doc(H, "lijsten/nieuw1/items/geen")));
  await mag("eigen lijst wissen", () => deleteDoc(doc(H, "lijsten/nieuw1")));
  await magNiet("lid wist lijst van een ander", () => deleteDoc(doc(H, "lijsten/U")));
}

// =====================================================================================================
// T1 — AI-link: seintje alleen versleuteld
// =====================================================================================================
await zaai(FAMILIE);
{
  const H = db("hoofd"), W = db("werk"), X = db("vreemd"), A = anoniem();
  const ai = (extra = {}) => ({ eigenaar: "hoofd", naam: "Claude", json: JSON.stringify({ taken: [{ id: "t1", titel: "Iets doen" }] }), hash: "h1", bijgewerkt: "2026-12-07T10:00:00.000Z", ...extra });
  await mag("T1: AI-document zonder seintje", () => setDoc(doc(H, "ai/" + SLEUTEL), ai()));
  await mag("T1: AI-document met versleuteld seintje (seinBlob)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: b64(200) })));
  await mag("T1: seinBlob op de ondergrens (43)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: b64(43) })));
  await mag("T1: seinBlob op de bovengrens (4003)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: b64(4003) })));
  await magNiet("T1: seinBlob te kort (42)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: b64(42) })));
  await magNiet("T1: seinBlob te lang (4004)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: b64(4004) })));
  await magNiet("T1: seinBlob zonder v1.-voorvoegsel", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: "x" + b64(200).slice(1) })));
  await magNiet("T1: seinBlob met vreemde tekens", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: b64(100) + "<script>" })));
  await magNiet("T1: leesbaar seintje-adres (sein)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ sein: "https://ntfy.sh/geheim" })));
  await magNiet("T1: sein naast seinBlob", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ seinBlob: b64(200), sein: "https://ntfy.sh/geheim" })));
  await magNiet("T1: sein erbij zetten via update", () => updateDoc(doc(H, "ai/" + SLEUTEL), { sein: "https://ntfy.sh/geheim" }));
  await mag("T1: gelinkt account werkt AI-document van het hoofd bij", () => updateDoc(doc(W, "ai/" + SLEUTEL), { json: "{}", hash: "h2" }));
  await mag("T1: AI-link lezen zonder in te loggen (met de sleutel)", () => getDoc(doc(A, "ai/" + SLEUTEL)));
  await magNiet("T1: AI-documenten opsommen", () => getDocs(collection(A, "ai")));
  await magNiet("T1: vreemde maakt AI-document op jouw naam", () => setDoc(doc(X, "ai/Ander_" + "y".repeat(30)), ai()));
  await magNiet("T1: vreemde overschrijft jouw AI-document", () => setDoc(doc(X, "ai/" + SLEUTEL), ai({ eigenaar: "vreemd" })));
  await magNiet("T1: AI-document met korte sleutel", () => setDoc(doc(H, "ai/kort"), ai()));
  await magNiet("T1: naam te lang (101)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ naam: "x".repeat(101) })));
  await magNiet("T1: json van 800000 tekens", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ json: "x".repeat(800000) })));
  await mag("T1: grote json (790 000 tekens) mag", () => setDoc(doc(H, "ai/" + SLEUTEL), ai({ json: JSON.stringify({ t: tekst(789000) }) })));

  // meldingen van de agent
  const meld = (extra = {}) => ({ taak: "t1", status: "bezig", tekst: "Ik begin eraan", door: "Claude", tijd: Timestamp.now(), ...extra });
  const M = (id) => doc(A, `ai/${SLEUTEL}/meldingen/${id}`);
  await mag("T1: agent meldt (niet ingelogd, met sleutel)", () => setDoc(M("m1"), meld()));
  await mag("T1: melding met alle velden op de grens", () => setDoc(M("m2"), meld({ status: "beoordelen", tekst: tekst(4000), deeltaken: JSON.stringify([{ titel: tekst(19000) }]).slice(0, 20000),
    bericht: tekst(4000), vraag: true, nieuw: tekst(20000), wacht: tekst(1000), gebruik: JSON.stringify({ dienst: "claude", five_hour: { pct: 42 } }) })));
  await magNiet("T1: melding met onbekend veld", () => setDoc(M("m3"), meld({ klaar: true })));
  await mag("bestanden: melding met een bestand van de agent", () => setDoc(M("mb1"), { taak: "t1", door: "Claude", tijd: Timestamp.now(),
    bestand: JSON.stringify({ id: "bresultaat01", naam: "resultaat.pptx", grootte: 2048, type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" }) }));
  await magNiet("bestanden: melding met te lang 'bestand' (1001)", () => setDoc(M("mb2"), { taak: "t1", tijd: Timestamp.now(), bestand: tekst(1001) }));
  await magNiet("bestanden: 'bestand' als object", () => setDoc(M("mb3"), { taak: "t1", tijd: Timestamp.now(), bestand: { id: "b1" } }));
  await mag("v181: melding met alleen 'aanhaak' (vaste momenten)", () => setDoc(M("ma1"), { taak: "algemeen", door: "Grok", tijd: Timestamp.now(),
    aanhaak: JSON.stringify({ wijze: "momenten", schema: "ma-vr 08:00, 17:00-23:00 elk uur; za-zo 09:00-23:00 elk uur", marge: 20 }) }));
  await mag("v181: 'aanhaak' op de grens (1000)", () => setDoc(M("ma2"), { taak: "algemeen", tijd: Timestamp.now(), aanhaak: tekst(1000) }));
  await magNiet("v181: te lange 'aanhaak' (1001)", () => setDoc(M("ma3"), { taak: "algemeen", tijd: Timestamp.now(), aanhaak: tekst(1001) }));
  await mag("v232: melding met 'verbruik' (tokens en minuten van een taak)", () => setDoc(M("mv1"), { taak: "t1", door: "Claude", tijd: Timestamp.now(), verbruik: JSON.stringify({ tokens: 152346, minuten: 12 }) }));
  await mag("v232: 'verbruik' op de grens (200)", () => setDoc(M("mv2"), { taak: "t1", tijd: Timestamp.now(), verbruik: tekst(200) }));
  await magNiet("v232: te lang 'verbruik' (201)", () => setDoc(M("mv3"), { taak: "t1", tijd: Timestamp.now(), verbruik: tekst(201) }));
  await magNiet("v232: 'verbruik' geen tekst", () => setDoc(M("mv4"), { taak: "t1", tijd: Timestamp.now(), verbruik: { tokens: 5 } }));
  await magNiet("v181: 'aanhaak' als object", () => setDoc(M("ma4"), { taak: "algemeen", tijd: Timestamp.now(), aanhaak: { wijze: "momenten" } }));
  await magNiet("T1: melding die afvinkt (status klaar)", () => setDoc(M("m4"), meld({ status: "klaar" })));
  await magNiet("T1: melding met te lange tekst (4001)", () => setDoc(M("m5"), meld({ tekst: tekst(4001) })));
  await magNiet("T1: melding zonder tijd", () => setDoc(M("m6"), { taak: "t1", tekst: "x" }));
  await magNiet("T1: melding wijzigen", () => updateDoc(M("m1"), { tekst: "anders" }));
  await magNiet("T1: melding bij niet-bestaande AI-sleutel", () => setDoc(doc(A, `ai/Bestaat_${"n".repeat(30)}/meldingen/m1`), meld()));
  await mag("T1: meldingen lezen met de sleutel", () => getDocs(collection(A, `ai/${SLEUTEL}/meldingen`)));
  await magNiet("T1: vreemde wist melding", () => deleteDoc(doc(X, `ai/${SLEUTEL}/meldingen/m1`)));
  await mag("T1: eigenaar wist verwerkte melding", () => deleteDoc(doc(H, `ai/${SLEUTEL}/meldingen/m1`)));
  await magNiet("T1: vreemde wist AI-document", () => deleteDoc(doc(X, "ai/" + SLEUTEL)));
  await mag("T1: eigenaar wist AI-document", () => deleteDoc(doc(H, "ai/" + SLEUTEL)));

  // v197: grafsteen (na de live-gang alleen nog de versleutelde brievenbus) en seinBlob in de brievenbus
  const GRAF = { eigenaar: "hoofd", alleenBus: true, bijgewerkt: "2026-12-11T10:00:00.000Z" };
  await mag("v197: AI-document wordt grafsteen", async () => { await setDoc(doc(H, "ai/" + SLEUTEL), ai()); await setDoc(doc(H, "ai/" + SLEUTEL), GRAF); });
  await magNiet("v197: grafsteen terug naar leesbaar (oude app-versie)", () => setDoc(doc(H, "ai/" + SLEUTEL), ai()));
  await magNiet("v197: grafsteen met json erbij", () => updateDoc(doc(H, "ai/" + SLEUTEL), { json: "{}" }));
  await magNiet("v197: grafsteen met leesbaar seintje", () => setDoc(doc(H, "ai/Graf_" + "g".repeat(30)), { ...GRAF, sein: "https://ntfy.sh/x" }));
  await magNiet("v197: grafsteen met alleenBus false", () => setDoc(doc(H, "ai/Graf_" + "g".repeat(30)), { ...GRAF, alleenBus: false }));
  await magNiet("v197: vreemde zet grafsteen op jouw naam", () => setDoc(doc(X, "ai/Graf_" + "h".repeat(30)), GRAF));
  await magNiet("v197: geen leesbare melding meer bij een grafsteen", () => setDoc(doc(A, `ai/${SLEUTEL}/meldingen/m9`), { taak: "t1", tijd: Timestamp.now(), tekst: "x" }));
  await mag("v197: grafsteen lezen (doorgeefluik ziet: brievenbus gebruiken)", () => getDoc(doc(A, "ai/" + SLEUTEL)));
  await mag("v197: eigenaar wist grafsteen (agent intrekken)", () => deleteDoc(doc(H, "ai/" + SLEUTEL)));
  const BUSID = "B".repeat(43), bus = (extra = {}) => ({ eigenaar: "hoofd", blob: "b1.abc", hash: "h1", bijgewerkt: "2026-12-11T10:00:00.000Z", ...extra });
  await mag("v197: brievenbus met versleuteld seintje", () => setDoc(doc(H, "aibus/" + BUSID), bus({ seinBlob: b64(200) })));
  await magNiet("v197: brievenbus met leesbaar seintje", () => setDoc(doc(H, "aibus/" + BUSID), bus({ sein: "https://ntfy.sh/x" })));
  await magNiet("v197: brievenbus met seinBlob zonder v1.", () => setDoc(doc(H, "aibus/" + BUSID), bus({ seinBlob: "x" + b64(200).slice(1) })));
  await magNiet("v197: vreemde overschrijft brievenbus", () => setDoc(doc(X, "aibus/" + BUSID), bus({ eigenaar: "vreemd" })));
  await mag("v197: post in de brievenbus (doorgeefluik, zonder inlog)", () => setDoc(doc(A, `aibus/${BUSID}/post/m1`), { blob: "b1.xyz", tijd: Timestamp.now() }));
  await mag("v197: eigenaar wist brievenbus", () => deleteDoc(doc(H, "aibus/" + BUSID)));

  // v198 verhuisd-slot (schil): een verhuisde lijst krijgt geen items meer in Firestore, ook niet van oude app-versies
  const VL = "VerhuisdL1";
  await mag("v198: lijst aanmaken", () => setDoc(doc(H, "lijsten/" + VL), { naam: "Schil", eigenaar: "hoofd", leden: ["hoofd"], ledenInfo: {} }));
  await mag("v198: item schrijven vóór verhuizen", () => setDoc(doc(H, `lijsten/${VL}/items/i1`), { titel: "a", type: "taak", status: "open" }));
  await mag("v198: eigenaar zet verhuisd", () => updateDoc(doc(H, "lijsten/" + VL), { verhuisd: true }));
  await magNiet("v198: item schrijven na verhuizen (oude app)", () => setDoc(doc(H, `lijsten/${VL}/items/i2`), { titel: "b", type: "taak", status: "open" }));
  await magNiet("v198: item bijwerken na verhuizen", () => updateDoc(doc(H, `lijsten/${VL}/items/i1`), { titel: "c" }));
  await mag("v198: item lezen na verhuizen", () => getDoc(doc(H, `lijsten/${VL}/items/i1`)));
  await mag("v198: item weghalen na verhuizen", () => deleteDoc(doc(H, `lijsten/${VL}/items/i1`)));
  await mag("v198: eigenaar zet verhuisd terug", () => updateDoc(doc(H, "lijsten/" + VL), { verhuisd: false }));
  await mag("v198: daarna weer items schrijven", () => setDoc(doc(H, `lijsten/${VL}/items/i3`), { titel: "d", type: "taak", status: "open" }));
}

// =====================================================================================================
// T2 — toewijzing aan een AI-agent
// =====================================================================================================
const AITAAK = { aan: true, agent: "claude", door: "hoofd", status: "open", deeltaken: [], log: [], chat: [], opmerking: "", sinds: "2026-12-06T10:00:00.000Z" };
await zaai({ ...FAMILIE, "lijsten/G/items/ait": taak({ titel: "Voor de agent", ai: AITAAK }), "lijsten/L1/items/ait": taak({ titel: "Eigen AI-taak", ai: AITAAK }) });
{
  const H = db("hoofd"), X = db("vreemd");
  await magNiet("T2: medelid wijst taak toe op jouw naam", () => setDoc(doc(X, "lijsten/G/items/n1"), taak({ ai: { ...AITAAK, door: "hoofd" } })));
  await magNiet("T2: gelinkt account zet toewijzing op naam van het hoofd", () => setDoc(doc(db("werk"), "lijsten/L1/items/n1"), taak({ ai: { ...AITAAK, door: "hoofd" } })));
  await mag("T2: medelid wijst toe op eigen naam (telt in de app niet mee)", () => setDoc(doc(X, "lijsten/G/items/n2"), taak({ ai: { ...AITAAK, door: "vreemd" } })));
  await mag("T2: toewijzing zonder 'door' (oudere app-versie)", () => setDoc(doc(X, "lijsten/G/items/n3"), taak({ ai: { aan: true, agent: "claude", status: "open" } })));
  await mag("T2: 'door' leeg", () => setDoc(doc(X, "lijsten/G/items/n4"), taak({ ai: { ...AITAAK, door: "" } })));
  await magNiet("T2: medelid verandert de agent van jouw toewijzing", () => updateDoc(doc(X, "lijsten/G/items/ait"), { ai: { ...AITAAK, agent: "grok" } }));
  await magNiet("T2: medelid zet jouw naam op een bestaande taak", () => updateDoc(doc(X, "lijsten/G/items/g1"), { ai: { ...AITAAK } }));
  await mag("T2: eigenaar van de toewijzing werkt status, logboek en gesprek bij", () => updateDoc(doc(H, "lijsten/G/items/ait"), {
    ai: { ...AITAAK, status: "beoordelen", log: [{ id: "l1", t: "2026-12-07T10:00:00.000Z", door: "Claude", tekst: "Klaar, zie PR" }],
          chat: [{ id: "c1", t: "2026-12-07T10:01:00.000Z", van: "ik", naam: "Hoofd", tekst: "Mooi!", vraag: false, uid: "hoofd" }] } }));
  await mag("T2: medelid werkt titel bij, toewijzing ongewijzigd", () => updateDoc(doc(X, "lijsten/G/items/ait"), { titel: "Voor de agent (bijgewerkt)" }));
  await mag("T2: medelid werkt status van de AI-taak bij, toewijzing ongewijzigd", () => updateDoc(doc(X, "lijsten/G/items/ait"), { ai: { ...AITAAK, status: "bezig" } }));
  await mag("T2: medelid zet de toewijzing uit", () => updateDoc(doc(X, "lijsten/G/items/ait"), { ai: { ...AITAAK, aan: false } }));
  await mag("T2: hoofd verplaatst AI-taak naar eigen lijst (nieuw document, door = hoofd)", () => setDoc(doc(H, "lijsten/L1/items/verplaatst"), taak({ ai: { ...AITAAK } })));
  await mag("T2: oudere app verplaatst AI-taak zonder 'door'", () => setDoc(doc(H, "lijsten/L1/items/verplaatst2"), taak({ ai: { aan: true, agent: "claude", status: "bezig" } })));
  await mag("T2: hoofd neemt toewijzing over in eigen lijst (door = hoofd)", () => updateDoc(doc(H, "lijsten/L1/items/ait"), { ai: { ...AITAAK, agent: "grok" } }));
  await magNiet("T2: hoofd zet toewijzing op naam van gelinkt account", () => updateDoc(doc(H, "lijsten/L1/items/ait"), { ai: { ...AITAAK, door: "werk" } }));
  await mag("T2: oude taak met 'ai' als rare waarde (geen map) uitzetten", () => setDoc(doc(H, "lijsten/L1/items/raar"), taak({ ai: null })));
}

// =====================================================================================================
// T4 — gelinkte accounts wederzijds, loskoppelen, koppelen
// =====================================================================================================
await zaai({ ...FAMILIE,
  "gebruikers/h2": { aliassen: ["los"], aliasInfo: { los: info("los") } },   // h2 noemt los nog, maar los heeft zich losgemaakt
  "gebruikers/los": { planning: [] },
});
{
  const H = db("hoofd"), W = db("werk"), Hb = db("hobby");
  await magNiet("T4: eenzijdig: hoofd leest account dat zich losmaakte", () => getDoc(doc(db("h2"), "gebruikers/los")));
  await magNiet("T4: eenzijdig: losgemaakt account leest het hoofd nog", () => getDoc(doc(db("los"), "gebruikers/h2")));
  await magNiet("T4: eenzijdig: hoofd zet losgemaakt account als lid in nieuwe lijst", () => setDoc(doc(db("h2"), "lijsten/x2"), lijst("h2", ["h2", "los"])));
  await magNiet("T4: kaper (wijst zelf naar hoofd) maakt lijst op naam van het hoofd", () => setDoc(doc(db("kaper"), "lijsten/x3"), lijst("hoofd", ["kaper", "hoofd"])));

  // mezelfEraf
  await magNiet("T4: werk haalt hobby weg bij het hoofd", () => updateDoc(doc(W, "gebruikers/hoofd"), { aliassen: arrayRemove("hobby"), "aliasInfo.hobby": deleteField() }));
  await magNiet("T4: werk haalt zichzelf én hobby weg uit de aliassen", () => updateDoc(doc(W, "gebruikers/hoofd"), { aliassen: arrayRemove("werk", "hobby"), "aliasInfo.werk": deleteField() }));
  await magNiet("T4: werk haalt zichzelf weg en zet een ander erbij", () => updateDoc(doc(W, "gebruikers/hoofd"), { aliassen: ["hobby", "kaper"], "aliasInfo.werk": deleteField() }));
  await magNiet("T4: werk haalt zichzelf weg en wijzigt meteen iets anders", () => updateDoc(doc(W, "gebruikers/hoofd"), { aliassen: arrayRemove("werk"), "aliasInfo.werk": deleteField(), planning: [{ id: "x" }] }));
  await magNiet("T4: vreemde haalt een ander weg bij het hoofd", () => updateDoc(doc(db("vreemd"), "gebruikers/hoofd"), { aliassen: arrayRemove("werk") }));
  // losVanHoofd(): eerst eigen document, dan zichzelf bij het hoofd weg
  await mag("T4: losVanHoofd stap 1 — eigen document", () => updateDoc(doc(W, "gebruikers/werk"), { aliassen: arrayRemove("hoofd"), hoofd: deleteField() }));
  await mag("T4: losVanHoofd stap 2 — zichzelf bij het hoofd weg (mezelfEraf)", () => updateDoc(doc(W, "gebruikers/hoofd"), { aliassen: arrayRemove("werk"), "aliasInfo.werk": deleteField() }));
  await magNiet("T4: daarna leest werk het hoofd niet meer", () => getDoc(doc(W, "gebruikers/hoofd")));
  await magNiet("T4: daarna leest het hoofd werk niet meer", () => getDoc(doc(H, "gebruikers/werk")));
  // verwijderInlog(): het hoofd haalt hobby eerst bij zichzelf weg, dan zichzelf bij hobby
  await mag("T4: verwijderInlog stap 1 — hoofd haalt hobby uit eigen aliassen", () => updateDoc(doc(H, "gebruikers/hoofd"), { aliassen: arrayRemove("hobby"), "aliasInfo.hobby": deleteField() }));
  await mag("T4: verwijderInlog stap 2 — hoofd haalt zichzelf weg bij hobby", () => updateDoc(doc(H, "gebruikers/hobby"), { aliassen: arrayRemove("hoofd"), hoofd: deleteField() }));
  await magNiet("T4: daarna leest hobby het hoofd niet meer", () => getDoc(doc(Hb, "gebruikers/hoofd")));
  await magNiet("T4: mezelfEraf mag 'hoofd' niet naar een ander zetten", () => updateDoc(doc(db("hoofd"), "gebruikers/kaper"), { aliassen: arrayRemove("hoofd"), hoofd: "vreemd" }));
}

// Koppelen met een koppelcode (vraagKoppelcode → gebruikKoppelcode → beantwoordKoppel)
await zaai({ "gebruikers/a": { planning: [] }, "gebruikers/c": {} });
{
  const A = db("a"), B = db("b"), C = db("c");
  const ID = "ab".repeat(32), ID2 = "cd".repeat(32);
  const code = (extra = {}) => ({ uid: "b", email: mail("b"), status: "open", verloopt: Timestamp.fromMillis(Date.now() + 10 * 60e3), ...extra });
  await magNiet("T4: code aanvragen met onbevestigd e-mailadres", () => setDoc(doc(db("b", { email_verified: false }), "koppelcodes/" + ID), code()));
  await magNiet("T4: code met zelfgekozen naam", () => setDoc(doc(B, "koppelcodes/" + ID), code({ naam: "De Bank" })));
  await magNiet("T4: code die een uur geldig is", () => setDoc(doc(B, "koppelcodes/" + ID), code({ verloopt: Timestamp.fromMillis(Date.now() + 60 * 60e3) })));
  await magNiet("T4: code op naam van een ander", () => setDoc(doc(B, "koppelcodes/" + ID), code({ uid: "c" })));
  await mag("T4: code aanvragen (account B)", () => setDoc(doc(B, "koppelcodes/" + ID), code()));
  await magNiet("T4: koppelcodes opsommen", () => getDocs(collection(A, "koppelcodes")));
  await mag("T4: hoofd A leest de code (met e-mail + code)", () => getDoc(doc(A, "koppelcodes/" + ID)));
  await magNiet("T4: A vult verzoek in op naam van een ander", () => updateDoc(doc(A, "koppelcodes/" + ID), { status: "verzocht", van: { uid: "c", email: mail("c") } }));
  await magNiet("T4: B koppelt zich aan A zonder verzoek", () => updateDoc(doc(B, "gebruikers/a"), { aliassen: arrayUnion("b"), "aliasInfo.b": info("b"), koppelcode: ID }));
  await mag("T4: A vult verzoek in", () => updateDoc(doc(A, "koppelcodes/" + ID), { status: "verzocht", van: { uid: "a", email: mail("a") } }));
  await magNiet("T4: C koppelt zich aan A met de code van B", () => {
    const b = writeBatch(C);
    b.update(doc(C, "gebruikers/a"), { aliassen: arrayUnion("c"), "aliasInfo.c": info("c"), koppelcode: ID });
    return b.commit();
  });
  await magNiet("T4: B koppelt zich zonder de code op 'klaar' te zetten", () => updateDoc(doc(B, "gebruikers/a"), { aliassen: arrayUnion("b"), "aliasInfo.b": info("b"), koppelcode: ID }));
  await mag("T4: B bevestigt (code klaar + eigen document + aliassen van A in één keer)", () => {
    const b = writeBatch(B);
    b.update(doc(B, "koppelcodes/" + ID), { status: "klaar" });
    b.set(doc(B, "gebruikers/b"), { hoofd: "a", aliassen: ["a"] }, { merge: true });
    b.update(doc(B, "gebruikers/a"), { aliassen: arrayUnion("b"), "aliasInfo.b": info("b"), koppelcode: ID });
    return b.commit();
  });
  await mag("T4: na koppelen leest B het hoofd", () => getDoc(doc(B, "gebruikers/a")));
  await mag("T4: na koppelen leest A account B", () => getDoc(doc(A, "gebruikers/b")));
  await mag("T4: na koppelen zet A lijst met B als lid", () => setDoc(doc(A, "lijsten/samen"), lijst("a", ["a", "b"])));
  await mag("T4: B zet A in zijn eigen bestaande lijsten (zoals koppelUitvoeren)", async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "lijsten/vanB"), lijst("b", ["b"])));
    return updateDoc(doc(B, "lijsten/vanB"), { leden: arrayUnion("a", "b") });
  });
  await mag("T4: A ruimt de code op", () => deleteDoc(doc(A, "koppelcodes/" + ID)));
  // een tweede, geweigerde code
  await mag("T4: C vraagt code aan", () => setDoc(doc(C, "koppelcodes/" + ID2), code({ uid: "c", email: mail("c") })));
  await mag("T4: A vult verzoek in bij C", () => updateDoc(doc(A, "koppelcodes/" + ID2), { status: "verzocht", van: { uid: "a", email: mail("a") } }));
  await mag("T4: C weigert", () => updateDoc(doc(C, "koppelcodes/" + ID2), { status: "geweigerd" }));
  await magNiet("T4: na weigeren koppelt C zich toch", () => {
    const b = writeBatch(C);
    b.update(doc(C, "gebruikers/a"), { aliassen: arrayUnion("c"), "aliasInfo.c": info("c"), koppelcode: ID2 });
    return b.commit();
  });
}

// =====================================================================================================
// T7 — grenzen; realistische grote maar geldige data wordt NIET geweigerd
// =====================================================================================================
await zaai(FAMILIE);
{
  const H = db("hoofd"), X = db("vreemd");
  const I = (id) => doc(H, "lijsten/L1/items/" + id);
  const links = (n) => Array.from({ length: n }, (_, i) => ({ url: `https://mail.google.com/mail/u/0/#inbox/${"f".repeat(16)}${i}`, label: `Mail ${i + 1}: offerte camper — 🚐` }));
  await mag("T7: titel 500", () => setDoc(I("g1"), taak({ titel: tekst(500) })));
  await magNiet("T7: titel 501", () => setDoc(I("g2"), taak({ titel: tekst(501) })));
  await mag("T7: omschrijving 20000", () => setDoc(I("g3"), taak({ omschrijving: tekst(20000) })));
  await magNiet("T7: omschrijving 20001", () => setDoc(I("g4"), taak({ omschrijving: tekst(20001) })));
  await mag("T7: notitie 100000", () => setDoc(I("g5"), taak({ notitie: tekst(100000) })));
  await magNiet("T7: notitie 100001", () => setDoc(I("g6"), taak({ notitie: tekst(100001) })));
  await mag("T7: 50 links", () => setDoc(I("g7"), taak({ links: links(50) })));
  await magNiet("T7: 51 links", () => setDoc(I("g8"), taak({ links: links(51) })));
  await magNiet("T7: te lange titel via update", () => updateDoc(doc(H, "lijsten/L1/items/t1"), { titel: tekst(501) }));
  await magNiet("T7: titel als getal", () => setDoc(I("g9"), taak({ titel: 12 })));
  await mag("T7: lege velden (null) mogen", () => setDoc(I("g10"), taak({ omschrijving: null, notitie: null, links: null, bestanden: null })));
  const bestanden = (n) => Array.from({ length: n }, (_, i) => ({ id: "b" + String(i).padStart(10, "0"), naam: `bijlage ${i} — schets café.pdf`, grootte: 1234567, type: "application/pdf", van: i % 2 ? "ai" : "ik", door: i % 2 ? "Claude" : "", tijd: "2026-12-07T10:00:00.000Z" }));
  await mag("bestanden: 30 bij een taak", () => setDoc(I("f1"), taak({ bestanden: bestanden(30) })));
  await magNiet("bestanden: 31 bij een taak", () => setDoc(I("f2"), taak({ bestanden: bestanden(31) })));
  await magNiet("bestanden: geen lijst", () => setDoc(I("f3"), taak({ bestanden: "x" })));
  await mag("bestanden: medelid zet bestand bij taak in gedeelde lijst", () => updateDoc(doc(H, "lijsten/G/items/g1"), { bestanden: bestanden(1) }));
  // Zoals de app inkort (JS: UTF-16-eenheden) — emoji en accenten tot precies op de grens
  const emoji = (lengte) => "Plan 🚐🏕️ café ".repeat(lengte).slice(0, lengte);
  await mag("T7: titel 500 JS-tekens met emoji (zoals binnenGrenzen inkort)", () => setDoc(I("e1"), taak({ titel: emoji(500) })));
  await mag("T7: omschrijving 20000 JS-tekens met emoji", () => setDoc(I("e2"), taak({ omschrijving: emoji(20000) })));
  await mag("T7: notitie 100000 JS-tekens met emoji", () => setDoc(I("e3"), taak({ notitie: emoji(100000) })));
  // Een echte, volle AI-taak: alles op de grens tegelijk
  const vol = taak({
    titel: tekst(500), omschrijving: tekst(20000, "Opdracht: lees AGENTS.md, bouw de test, controleer met de emulator. 🧪\n"), notitie: tekst(100000, "Notitie met afspraken, mails en context — ✔️ "),
    links: links(50), bestanden: bestanden(30), kort: "Emulator", icoon: "🧪", looptijd: "lang", doel: "Veilige regels", ouder: "p1", project: "p1", wachtOp: ["t1"], ookIn: ["G"],
    impact: true, inspanning: false, wie: ["ik", "werk", "~Jan"], schatting: 120, werkelijk: 95, streef: "2026-12-09",
    voorAf: { ai: "bezig", opmerking: tekst(2000) },
    ai: { ...AITAAK, status: "beoordelen", opmerking: tekst(2000),
      deeltaken: Array.from({ length: 50 }, (_, i) => ({ id: "d" + i, titel: tekst(200), klaar: i % 2 === 0 })),
      log: Array.from({ length: 30 }, (_, i) => ({ id: "l" + i, t: "2026-12-07T10:00:00.000Z", door: "Claude", tekst: tekst(4000) })),
      chat: Array.from({ length: 100 }, (_, i) => ({ id: "c" + i, t: "2026-12-07T10:00:00.000Z", van: i % 2 ? "ai" : "ik", naam: "Claude", tekst: tekst(4000), vraag: false })) },
  });
  console.log(`  (volle AI-taak: ${(JSON.stringify(vol).length / 1024).toFixed(0)} kB)`);
  await mag("T7: volle AI-taak (alles op de grens, 50 deeltaken, 30 logregels, 100 berichten)", () => setDoc(I("vol"), vol));
  await mag("T7: volle AI-taak bijwerken (alleen status)", () => updateDoc(I("vol"), { status: "klaar" }));

  // lijsten: uitnodigingen en mensen
  const uit = (n) => Array.from({ length: n }, (_, i) => `gast${i}@voorbeeld.nl`);
  const mensen = (n) => Array.from({ length: n }, (_, i) => `Collega ${i + 1} (${tekst(60)})`.slice(0, 100));
  await mag("T7: nieuwe lijst met 20 uitnodigingen en 50 mensen", () => setDoc(doc(H, "lijsten/vol"), lijst("hoofd", ["hoofd", "werk"], { uitgenodigd: uit(20), mensen: mensen(50), naam: tekst(200) })));
  await magNiet("T7: nieuwe lijst met 21 uitnodigingen", () => setDoc(doc(H, "lijsten/te1"), lijst("hoofd", ["hoofd"], { uitgenodigd: uit(21) })));
  await magNiet("T7: nieuwe lijst met 51 mensen", () => setDoc(doc(H, "lijsten/te2"), lijst("hoofd", ["hoofd"], { mensen: mensen(51) })));
  await magNiet("T7: lijstnaam 201 tekens", () => setDoc(doc(H, "lijsten/te3"), lijst("hoofd", ["hoofd"], { naam: tekst(201) })));
  await mag("T7: lid zet 50 mensen in andermans lijst", () => updateDoc(doc(H, "lijsten/G"), { mensen: mensen(50) }));
  await magNiet("T7: lid zet 51 mensen in andermans lijst", () => updateDoc(doc(H, "lijsten/G"), { mensen: mensen(51) }));
  await magNiet("T7: eigenaar zet 21 uitnodigingen via update", () => updateDoc(doc(X, "lijsten/V"), { uitgenodigd: uit(21) }));
  await mag("T7: map met 20 uitnodigingen", () => setDoc(doc(H, "mappen/vol"), { naam: "Vol", kleur: "#123", icoon: "📁", eigenaar: "hoofd", leden: ["hoofd"], ledenInfo: {}, uitgenodigd: uit(20), ouder: "" }));
  await magNiet("T7: map met 21 uitnodigingen", () => setDoc(doc(H, "mappen/te"), { naam: "Te vol", kleur: "#123", icoon: "📁", eigenaar: "hoofd", leden: ["hoofd"], ledenInfo: {}, uitgenodigd: uit(21), ouder: "" }));

  // koersafspraken
  await mag("T7: koerstitel 300 (met emoji, zoals de app inkort)", () => setDoc(doc(H, "lijsten/L1/koers/k1"), { id: "k1", titel: emoji(300), status: "loopt", taken: [], nee: [], gedeeld: true }));
  await magNiet("T7: koerstitel 301", () => setDoc(doc(H, "lijsten/L1/koers/k2"), { id: "k2", titel: tekst(301), status: "loopt", gedeeld: true }));
  await magNiet("T7: koerstitel 301 in een map", () => setDoc(doc(H, "mappen/M/koers/k3"), { id: "k3", titel: tekst(301), status: "loopt", gedeeld: true }));

  // gebruikersdocument: groot (een jaar planning, agenda, AI-instellingen) en geen grenzen per veld
  const groot = {
    planning: Array.from({ length: 1500 }, (_, i) => ({ id: "b" + i, taak: "t" + (i % 80), start: "2026-12-07T09:00", eind: "2026-12-07T10:00", overzicht: "L1", soort: "taak", titel: "Blok " + i })),
    bezet: Array.from({ length: 800 }, (_, i) => ({ id: "e" + i, titel: "Afspraak met een lange titel " + i, start: "2026-12-07T13:00", eind: "2026-12-07T14:00", plaats: "Kantoor, Hoofdstraat 1, Utrecht", loc: "" })),
    aiToegang: Array.from({ length: 6 }, (_, i) => ({ id: "ag" + i, naam: "Agent " + i, sleutel: "k".repeat(40), lijsten: ["L1"] })),
  };
  console.log(`  (groot gebruikersdocument: ${(JSON.stringify(groot).length / 1024).toFixed(0)} kB)`);
  await mag("T7: groot gebruikersdocument (1500 blokken, 800 afspraken)", () => setDoc(doc(H, "gebruikers/hoofd"), groot, { mergeFields: Object.keys(groot) }));
  await mag("T7: feed van 700 kB", () => setDoc(doc(H, "feeds/Feed_" + "g".repeat(35)), { eigenaar: "hoofd", naam: "Werk", ics: tekst(700000), hash: "h", bijgewerkt: "2026-12-07T10:00:00.000Z" }));
}

await env.cleanup();
for (const f of fouten) console.log("✗ " + f);
if (fouten.length) { console.log(`✗ regelstest: ${fouten.length} van ${n} controles fout`); process.exit(1); }
console.log(`✓ regelstest geslaagd (${n} controles)`);
process.exit(0);
