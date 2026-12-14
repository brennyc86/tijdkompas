// Tijdkompas — test v193 schil fase 1 (js/schil.js): kopie van je eigen gegevens in je eigen Google Drive / OneDrive.
// Nagebootst Google Drive (drive.file) en OneDrive (approot), geen echte diensten. Draait in Actions.
//  - map "Tijdkompas" + LEESMIJ + overzicht + kopie; tweede keer dezelfde map en dezelfde bestanden (niets dubbel)
//  - map weggegooid → nieuwe map; teruglezen klopt niet → fout, niet "gecontroleerd"
//  - geen geheimen (feeds, AI-toegang, agendalinks, koppelingen) en niet de inhoud van andermans lijsten in de kopie
//  - veel minder taken dan de vorige kopie → niet automatisch overschrijven (wel met 'Nu kopiëren')
//  - niet in demo, niet als nog niet alles geladen is; de Firestore-kant (cloud.js) wordt niet aangeroepen
//  - doel "map" alleen op dit apparaat: gaat niet mee in de koppelingen naar de cloud (oudere versies kennen het niet)
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken"], token: "nep", verloopt: Date.now() + 3600e3 };
const M = { id: "ms:ik@werk.nl", soort: "ms", email: "ik@werk.nl", naam: "Ik", doelen: ["taken"], homeAccountId: "h1" };
const mem = { tk_verbindingen: JSON.stringify([G]) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: () => null, length: 0 });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});

// ---------- nagebootste Google Drive + OneDrive ----------
let drive = new Map(), nr = 0, od = new Map(), beschadig = false, aanvragen = [];
const antw = (x, status = 200) => new Response(typeof x === "string" ? x : JSON.stringify(x), { status });
function zoek(qs) {
  const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes("mimeType='application/vnd.google-apps.folder'");
  return [...drive.values()].filter(f => f.name === naam && f.parents.includes(ouder) && !f.trashed && (!map || f.map));
}
zet("fetch", async (url, opties = {}) => {
  const u = new URL(String(url)), m = (opties.method || "GET").toUpperCase();
  aanvragen.push(m + " " + u.host + u.pathname);
  if (/firestore|firebase/.test(u.host)) fout("schil.js praat met Firestore");
  if (u.host === "www.googleapis.com" && u.pathname.startsWith("/upload/drive/v3/files")) {
    const id = u.pathname.split("/")[5];
    if (m === "PATCH") { drive.get(id).inhoud = opties.body; return antw({ id }); }
    const delen = String(opties.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const meta = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    const nid = "f" + ++nr; drive.set(nid, { id: nid, name: meta.name, parents: meta.parents, inhoud }); return antw({ id: nid });
  }
  if (u.host === "www.googleapis.com" && u.pathname.startsWith("/drive/v3/files")) {
    const id = u.pathname.split("/")[4];
    if (!id && m === "GET") return antw({ files: zoek(u.searchParams.get("q")).map(f => ({ id: f.id })) });
    if (!id && m === "POST") { const b = JSON.parse(opties.body), nid = "m" + ++nr; drive.set(nid, { id: nid, name: b.name, parents: b.parents, map: true }); return antw({ id: nid }); }
    const f = drive.get(id); if (!f) return antw({ error: "weg" }, 404);
    if (u.searchParams.get("alt") === "media") return antw(beschadig ? f.inhoud.replace(/"taken":\[/, '"taken":[{"id":"nep"},') : f.inhoud);
    return antw({ id: f.id, trashed: !!f.trashed });
  }
  if (u.host === "graph.microsoft.com") {
    const naam = decodeURIComponent(/approot:\/([^:]+)/.exec(u.pathname)?.[1] || "");
    if (m === "PUT") { od.set(naam, opties.body); return antw({ id: "od-" + naam }); }
    return od.has(naam) ? antw({ "@microsoft.graph.downloadUrl": "https://dl.example/" + encodeURIComponent(naam) }) : antw({}, 404);
  }
  if (u.host === "dl.example") return antw(od.get(decodeURIComponent(u.pathname.slice(1))) ?? "", od.has(decodeURIComponent(u.pathname.slice(1))) ? 200 : 404);
  return antw({ error: "onbekend " + url }, 500);
});

const k = await import(ROOT + "/js/koppeling.js");
const { opslag } = await import(ROOT + "/js/data.js");
const S = await import(ROOT + "/js/schil.js");

// ---------- gegevens: eigen lijst, andermans lijst, geheimen ----------
const d = opslag.d;
d.demo = false;
d.overzichten = [{ id: "A", naam: "Privé", kleur: "#0a0", icoon: "🏠" }, { id: "B", naam: "Van Sanne", eigenaar: "uid-sanne", kleur: "#00a", icoon: "⛵" }];
d.projecten = [{ id: "p1", type: "project", titel: "Boot winterklaar", overzicht: "A", status: "open" }];
d.taken = [
  ...Array.from({ length: 12 }, (_, i) => ({ id: "t" + i, type: "taak", titel: "Taak " + i, overzicht: "A", project: i < 3 ? "p1" : null, status: i === 11 ? "klaar" : "open" })),
  { id: "s1", type: "taak", titel: "GEHEIM-VAN-SANNE", overzicht: "B", status: "open" },
];
d.feeds = [{ sleutel: "FEEDSLEUTEL-XYZ" }]; d.aiToegang = [{ id: "a", sleutel: "AISLEUTEL-XYZ" }]; d.agendaLinks = [{ url: "https://outlook.example/AGENDALINK-XYZ.ics" }];
d.koppelingen = [{ id: "google:x", blijvend: "REFRESH-XYZ" }]; d.bezet = [{ titel: "AFSPRAAK-UIT-AGENDA" }];
d.koers = [{ id: "k1", titel: "Gezond" }];

// 1. maakKopie
const kop = S.maakKopie(d), tekst = JSON.stringify(kop);
for (const geheim of ["FEEDSLEUTEL", "AISLEUTEL", "AGENDALINK", "REFRESH-XYZ", "GEHEIM-VAN-SANNE"]) if (tekst.includes(geheim)) fout(`kopie bevat ${geheim}`);
// v221: alles gaat mee (afspraken, agenten, gekoppelde accounts, abonnementen), alleen zonder de geheime velden
if (!tekst.includes("AFSPRAAK-UIT-AGENDA")) fout("v221: afspraken (bezet) niet in de kopie");
if (kop.gegevens.koppelingen?.[0]?.id !== "google:x" || kop.gegevens.koppelingen[0].geheim !== "in je kluis") fout("v221: gekoppeld account niet (zonder geheim) in de kopie: " + JSON.stringify(kop.gegevens.koppelingen));
if (kop.gegevens.aiToegang?.length !== 1 || "id" in kop.gegevens.aiToegang[0] || kop.gegevens.feeds?.length !== 1 || "url" in (kop.gegevens.agendaLinks?.[0] || { url: 1 })) fout("v221: agenten/abonnementen/agendalinks niet zonder geheim in de kopie");
if (kop.tellers.lijsten !== 1 || kop.tellers.taken !== 12 || kop.tellers.projecten !== 1) fout("tellers kloppen niet: " + JSON.stringify(kop.tellers));
if (kop.andermansLijsten.length !== 1 || kop.andermansLijsten[0].naam !== "Van Sanne") fout("andermans lijst niet als naam genoemd");
if (!kop.gegevens.koers?.length || !kop.gegevens.locaties) fout("koers/instellingen niet in de kopie");
if (kop.omgeving !== "test") fout("omgeving niet in de kopie");
const ov = S.maakOverzicht(kop);
if (!ov.includes("◆ Boot winterklaar") || !ov.includes("      - Taak 0") || !ov.includes("  - Taak 5") || ov.includes("Taak 11") || ov.includes("Sanne")) fout("overzicht klopt niet:\n" + ov);

// 2. doel "map" alleen op dit apparaat
let naarCloud = null; k.koppelHaak.wijzig = (l) => naarCloud = l;
if (k.heeft(k.verbindingen()[0], "map")) fout("map staat al aan");
k.zetSchil(G.id, true);
if (!k.heeft(k.verbindingen()[0], "map") || S.schilVerbindingen().length !== 1) fout("map aan, maar heeft() ziet het niet");
const ruw = JSON.parse(mem.tk_verbindingen)[0];
if (ruw.doelen.includes("map")) fout("map staat in de gedeelde doelen");
// koppelen met doelen incl. map (zoals koppelGoogle doet) → map gaat niet mee naar de cloud
k.koppelHaak.wijzig = (l) => naarCloud = l;
await k.zonderDoel(k.verbindingen()[0], "taken");          // schrijft de verbinding opnieuw weg
if (!naarCloud || naarCloud.some(v => (v.doelen || []).includes("map"))) fout("map ging mee naar de cloud: " + JSON.stringify(naarCloud));
if (!k.heeft(k.verbindingen()[0], "map") || !k.heeft(k.verbindingen()[0], "agenda") || k.heeft(k.verbindingen()[0], "taken")) fout("doelen na zonderDoel(taken) kloppen niet");
// een cloud-stand van een ander apparaat (zonder map) zet de map hier niet uit
k.neemGedeeldeOver([{ ...G, doelen: ["agenda", "taken"] }].map(({ token, verloopt, ...r }) => r), "uid-ik");
if (!k.heeft(k.verbindingen()[0], "map")) fout("map verdween na overnemen van de cloud-koppelingen");

// 3. kopiëren naar Google Drive
let st = await S.kopieer(k.verbindingen()[0]);
const mappen = [...drive.values()].filter(f => f.map);
if (mappen.length !== 1 || mappen[0].name !== "Tijdkompas" || !mappen[0].parents.includes("root")) fout("geen map Tijdkompas in de root");
const inMap = (n) => [...drive.values()].filter(f => !f.map && f.parents.includes(mappen[0]?.id) && f.name === n);
for (const n of [S.LEESMIJ, S.OVERZICHT, S.KOPIE]) if (inMap(n).length !== 1) fout(`${n} niet (één keer) in de map`);
if (!st.gecontroleerd || st.map !== mappen[0]?.id) fout("niet gecontroleerd of map-id niet onthouden");
if (!inMap(S.LEESMIJ)[0]?.inhoud.includes("drive.file")) fout("LEESMIJ noemt de toegang niet");
if (JSON.parse(inMap(S.KOPIE)[0]?.inhoud || "{}").tellers?.taken !== 12) fout("kopie-inhoud klopt niet");
// tweede keer: zelfde map, geen dubbele bestanden
d.taken.push({ id: "t99", type: "taak", titel: "Nieuw", overzicht: "A", status: "open" });
st = await S.kopieer(k.verbindingen()[0]);
if ([...drive.values()].filter(f => f.map).length !== 1 || inMap(S.KOPIE).length !== 1 || st.tellers.taken !== 13) fout("tweede kopie maakte dubbele map/bestanden of telt verkeerd");
// map weggegooid → nieuwe map
drive.get(st.map).trashed = true;
st = await S.kopieer(k.verbindingen()[0]);
if ([...drive.values()].filter(f => f.map && !f.trashed).length !== 1 || drive.get(st.map)?.trashed) fout("weggegooide map niet opnieuw gemaakt");
// teruglezen klopt niet → fout en niet gecontroleerd
beschadig = true;
try { await S.kopieer(k.verbindingen()[0]); fout("beschadigde kopie gaf geen fout"); } catch { if (S.schil.stand[G.id].gecontroleerd) fout("beschadigde kopie toch 'gecontroleerd'"); }
beschadig = false;
// veel minder taken → niet automatisch, wel met altijd
const bewaard = d.taken; d.taken = d.taken.slice(0, 2);
try { await S.kopieer(k.verbindingen()[0]); fout("halve stand overschreef de kopie"); } catch (e) { if (!/overgeslagen/.test(e.message)) fout("verkeerde fout: " + e.message); }
st = await S.kopieer(k.verbindingen()[0], d, { altijd: true });
if (st.tellers.taken !== 2 || !st.gecontroleerd) fout("'Nu kopiëren' bij veel minder taken lukte niet");
d.taken = bewaard; await S.kopieer(k.verbindingen()[0], d, { altijd: true });

// 4. kopieerAlles: niet als nog niet alles geladen is, niet in demo (OneDrive zelf niet: MSAL draait niet in node)
mem.tk_verbindingen = JSON.stringify([...JSON.parse(mem.tk_verbindingen), M]); k.zetSchil(M.id, true);
aanvragen = []; S.schilHaak.klaar = () => false;
await S.kopieerAlles({ altijd: true });
if (aanvragen.length) fout("kopieerde terwijl nog niet alles geladen was");
S.schilHaak.klaar = () => true; d.demo = true;
await S.kopieerAlles({ altijd: true });
if (aanvragen.length) fout("kopieerde in demo");
d.demo = false;
k.zetSchil(M.id, false); mem.tk_verbindingen = JSON.stringify(JSON.parse(mem.tk_verbindingen).filter(v => v.soort !== "ms"));
aanvragen = [];
await S.kopieerAlles({ altijd: true });
if (!aanvragen.length || S.schil.fout[G.id]) fout("kopieerAlles deed niets of gaf een fout: " + S.schil.fout[G.id]);
aanvragen = [];
await S.kopieerAlles();   // niets veranderd: niet opnieuw
if (aanvragen.length) fout("kopieerAlles schreef opnieuw zonder wijziging");

// 5. uitzetten en ontkoppelen
await k.zonderDoel(k.verbindingen()[0], "map");
if (k.heeft(k.verbindingen()[0], "map") || !k.verbindingen().length) fout("map uitzetten werkte niet of ontkoppelde het account");
k.zetSchil(G.id, true); await k.ontkoppel(k.verbindingen()[0]);
if (k.schilAan(G.id)) fout("na ontkoppelen staat de map nog aan");

if (fouten.length) { console.log("✗ schil-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ schil-test geslaagd");
