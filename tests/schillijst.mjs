// Tijdkompas — test v194/v195 schil-fase 2 en 3: schil-lijst (js/schillijst.js) en uploaden in delen (js/schil.js).
// Nagebootste Google Drive (ook resumable upload), geen echte diensten. Draait in Actions.
//  - 3-wegs afstemmen (stemAf): alleen bestand veranderd → overnemen; hier veranderd → naar bestand; nieuw elders → erbij;
//    ontbreekt in het bestand → terugzetten, NOOIT hier weggooien; eerste keer: hier wint en niets uit het bestand erbij
//  - maken (register + items in tijdkompas-lijsten.json, gecontroleerd, geen verschil), wijzigen hier en "op een ander apparaat",
//    weggegooid op een ander apparaat → niet hier weg, hier weggegooid → uit het bestand, beschadigd bestand → niet overschreven,
//    stoppen → Tijdkompas ongewijzigd; geen Firestore; niet in demo / half geladen
//  - bestanden groter dan 4 MB in delen (Content-Range, veelvoud van 256 KiB), en terug te lezen
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken"], token: "nep", verloopt: Date.now() + 3600e3 };
const mem = { tk_verbindingen: JSON.stringify([G]), tk_schilacc: JSON.stringify([G.id]) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: () => null, length: 0 });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});

// ---------- nagebootste Google Drive ----------
const drive = new Map(); let nr = 0, aanvragen = [], sessies = new Map(), delen = [];
const antw = (x, status = 200, headers = {}) => new Response(typeof x === "string" ? x : JSON.stringify(x), { status, headers });
const zoek = (qs) => { const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes("vnd.google-apps.folder");
  return [...drive.values()].filter(f => f.name === naam && f.parents.includes(ouder) && !f.trashed && (!map || f.map)); };
const bestand = (naam) => [...drive.values()].find(f => f.name === naam && !f.map && !f.trashed);
zet("fetch", async (url, opties = {}) => {
  const u = new URL(String(url)), m = (opties.method || "GET").toUpperCase();
  aanvragen.push(m + " " + u.host + u.pathname + (u.searchParams.get("uploadType") ? "?" + u.searchParams.get("uploadType") : ""));
  if (/firestore|firebase/.test(u.host)) fout("praat met Firestore");
  if (u.host === "upload.example") {          // resumable sessie
    const s = sessies.get(u.pathname), [, a, b, tot] = /bytes (\d+)-(\d+)\/(\d+)/.exec(opties.headers["Content-Range"]).map(Number);
    if (a !== s.ontvangen.length) return antw({ error: "gat" }, 400);
    if ((b - a + 1) % (256 * 1024) && b + 1 !== tot) fout(`deel is geen veelvoud van 256 KiB (${b - a + 1})`);
    delen.push(b - a + 1);
    s.ontvangen = new Uint8Array([...s.ontvangen, ...opties.body]);
    if (b + 1 < tot) return antw("", 308);
    const tekst = new TextDecoder().decode(s.ontvangen);
    if (s.id) { drive.get(s.id).inhoud = tekst; return antw({ id: s.id }); }
    const nid = "f" + ++nr; drive.set(nid, { id: nid, name: s.meta.name, parents: s.meta.parents, inhoud: tekst }); return antw({ id: nid });
  }
  if (u.host === "www.googleapis.com" && u.pathname.startsWith("/upload/drive/v3/files")) {
    const id = u.pathname.split("/")[5];
    if (u.searchParams.get("uploadType") === "resumable") {
      const plek = "/sessie/" + ++nr; sessies.set(plek, { id, meta: JSON.parse(opties.body), ontvangen: new Uint8Array() });
      if (+opties.headers["X-Upload-Content-Length"] <= 4 * 1024 * 1024) fout("in delen voor een klein bestand");
      return antw("", 200, { Location: "https://upload.example" + plek });
    }
    if (String(opties.body).length > 5 * 1024 * 1024) return antw({ error: "te groot voor simpel uploaden" }, 413);
    if (m === "PATCH") { drive.get(id).inhoud = opties.body; return antw({ id }); }
    const p = String(opties.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const meta = JSON.parse(p[0].split("\r\n\r\n")[1]), inhoud = p[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    const nid = "f" + ++nr; drive.set(nid, { id: nid, name: meta.name, parents: meta.parents, inhoud }); return antw({ id: nid });
  }
  if (u.host === "www.googleapis.com" && u.pathname.startsWith("/drive/v3/files")) {
    const id = u.pathname.split("/")[4];
    if (!id && m === "GET") return antw({ files: zoek(u.searchParams.get("q")).map(f => ({ id: f.id })) });
    if (!id && m === "POST") { const b = JSON.parse(opties.body), nid = "m" + ++nr; drive.set(nid, { id: nid, name: b.name, parents: b.parents, map: true }); return antw({ id: nid }); }
    const f = drive.get(id); if (!f) return antw({ error: "weg" }, 404);
    if (u.searchParams.get("alt") === "media") return antw(f.inhoud);
    return antw({ id: f.id, trashed: !!f.trashed });
  }
  return antw({ error: "onbekend " + url }, 500);
});

const { opslag } = await import(ROOT + "/js/data.js");
const S = await import(ROOT + "/js/schil.js");
const L = await import(ROOT + "/js/schillijst.js");

// ---------- 1. stemAf (puur) ----------
const t = (id, titel, extra = {}) => ({ id, type: "taak", titel, overzicht: "A", status: "open", ...extra });
const h = L.hashVan;
{
  const b = { a: h(t("a", "A")), b: h(t("b", "B")), c: h(t("c", "C")), d: h(t("d", "D")) };
  const lokaal = { a: t("a", "A hier"), b: t("b", "B"), c: t("c", "C"), d: t("d", "D") };            // a hier veranderd
  const ver = { a: t("a", "A"), b: t("b", "B daar"), d: t("d", "D"), n: t("n", "Nieuw daar") };     // b daar veranderd, c daar weg, n nieuw
  const r = L.stemAf(b, lokaal, ver);
  if (r.bestand.a?.titel !== "A hier") fout("stemAf: wijziging hier niet naar het bestand");
  if (r.bestand.b?.titel !== "B daar" || !r.naarHier.some(x => x.id === "b")) fout("stemAf: wijziging in het bestand niet overgenomen");
  if (!r.bestand.c) fout("stemAf: c (daar weg, hier ongewijzigd) niet teruggezet in het bestand");
  if (r.naarHier.some(x => x.id === "c")) fout("stemAf: c onnodig naar hier");
  if (!r.naarHier.some(x => x.id === "n") || !r.bestand.n) fout("stemAf: nieuw item van elders niet erbij");
  const r2 = L.stemAf({ ...b, n: h(t("n", "x")) }, { a: t("a", "A"), b: t("b", "B"), d: t("d", "D") }, { a: t("a", "A"), b: t("b", "B"), c: t("c", "C"), d: t("d", "D"), n: t("n", "x") });
  if (r2.bestand.c || r2.bestand.n || r2.naarHier.length) fout("stemAf: hier weggegooid niet uit het bestand, of toch naar hier");
  // v195 fase 3: beide veranderd → per veld samenvoegen; zelfde veld: het bestand (bron) wint, versie van hier in conflicten
  const r3 = L.stemAf({ a: h(t("a", "A")) }, { a: t("a", "A hier") }, { a: t("a", "A daar") });   // oude basis (v194, alleen hash)
  if (r3.bestand.a.titel !== "A daar" || r3.naarHier[0]?.titel !== "A daar" || r3.conflicten[0]?.versie?.titel !== "A hier") fout("stemAf (oude basis): bestand hoort te winnen met de versie van hier bewaard");
  const bo = L.basisVan(t("a", "A", { duur: 30, notitie: "n" }));
  const r6 = L.stemAf({ a: bo }, { a: t("a", "A hier", { duur: 30, notitie: "n" }) }, { a: t("a", "A", { duur: 45, notitie: "n" }) });
  if (r6.bestand.a.titel !== "A hier" || r6.bestand.a.duur !== 45 || r6.conflicten.length || r6.naarHier[0]?.duur !== 45) fout("stemAf: verschillende velden niet samengevoegd: " + JSON.stringify(r6.bestand.a));
  const r7 = L.stemAf({ a: bo }, { a: t("a", "A hier", { duur: 30 }) }, { a: t("a", "A daar", { duur: 30, notitie: "n" }) });
  if (r7.bestand.a.titel !== "A daar" || r7.conflicten[0]?.velden?.titel !== "A hier" || r7.bestand.a.notitie !== undefined) fout("stemAf: botsend veld: bestand hoort te winnen, hier bewaard, weggehaald veld weg: " + JSON.stringify([r7.bestand.a, r7.conflicten]));
  if (!r7.basis.a?.h || !r7.basis.a?.f?.titel) fout("stemAf: nieuwe basis heeft geen velden");
  const r4 = L.stemAf(null, { a: t("a", "A hier") }, { a: t("a", "A daar"), z: t("z", "Oud daar") });
  if (r4.bestand.a.titel !== "A hier" || r4.bestand.z || r4.naarHier.length) fout("stemAf: eerste keer hoort hier te winnen en niets uit het bestand erbij te halen");
  const r5 = L.stemAf(b, lokaal, {});
  if (Object.keys(r5.bestand).length !== 4 || r5.naarHier.length) fout("stemAf: leeg bestand wist of haalt iets");
}

// ---------- 2. gegevens ----------
const d = opslag.d;
d.demo = false;
d.overzichten = [{ id: "A", naam: "Privé", icoon: "🏠" }, { id: "B", naam: "Werk", icoon: "💼" }, { id: "C", naam: "Los", icoon: "📦" }];
d.takenlijsten = { [G.id + "|L1"]: { lijst: "A", naam: "Mijn taken", bekend: [] }, [G.id + "|L2"]: { lijst: "B", naam: "Werk", bekend: [] } };
d.projecten = [{ id: "p1", type: "project", titel: "Boot", overzicht: "A", status: "open", urgent: true, belangrijk: true, duur: 120 }];
d.taken = [t("t1", "Een", { duur: 30, streef: "2026-12-20", project: "p1" }), t("t2", "Twee"), t("t3", "Drie"), { ...t("w1", "Werktaak"), overzicht: "B" }, { ...t("c1", "Los"), overzicht: "C" }];
const item = (id) => [...d.taken, ...d.projecten].find(x => x.id === id);
const inBestand = () => JSON.parse(bestand(L.LIJSTBESTAND)?.inhoud || "null");

if (L.kanSchilLijst("C") === "" || !/takenlijst/.test(L.kanSchilLijst("C"))) fout("lijst zonder takenlijst kan schil-lijst worden");
if (L.kanSchilLijst("A") !== "") fout("lijst A kan geen schil-lijst worden: " + L.kanSchilLijst("A"));

// maken
await L.maakSchilLijst("A");
let b1 = inBestand(), st = L.schilLijst.stand[G.id];
if (!b1 || !b1.lijsten?.A || b1.lijsten.A.bron !== G.id + "|L1") fout("register niet in het bestand");
if (Object.keys(b1?.items || {}).sort().join() !== "p1,t1,t2,t3") fout("items in het bestand: " + Object.keys(b1?.items || {}));
if (b1?.items?.t1?.duur !== 30 || b1?.items?.t1?.streef !== "2026-12-20" || b1?.items?.p1?.urgent !== true) fout("extra's (duur, streef, matrix) niet in het bestand");
if (!st?.gecontroleerd || st.verschil !== 0 || st.tellers?.items !== 4) fout("stand na maken: " + JSON.stringify({ g: st?.gecontroleerd, v: st?.verschil, t: st?.tellers }));
if (!L.isSchilLijst("A") || L.isSchilLijst("B")) fout("isSchilLijst klopt niet");
const bestandMap = [...drive.values()].find(f => f.map && f.name === "Tijdkompas");
if (!bestandMap || !bestand(L.LIJSTBESTAND).parents.includes(bestandMap.id)) fout("bestand niet in de map Tijdkompas");

// hier wijzigen
item("t2").titel = "Twee aangepast";
await L.stemAllesAf();
if (inBestand().items.t2.titel !== "Twee aangepast") fout("wijziging hier niet naar het bestand");

// "ander apparaat": bestand wijzigen, item toevoegen, item weghalen
let x = inBestand();
x.items.t3.titel = "Drie van elders"; x.items.t3.duur = 45;
x.items.t9 = t("t9", "Nieuw van elders");
delete x.items.t1;
bestand(L.LIJSTBESTAND).inhoud = JSON.stringify(x);
await L.stemAllesAf();
if (item("t3").titel !== "Drie van elders" || item("t3").duur !== 45) fout("wijziging van elders niet overgenomen");
if (!item("t9")) fout("nieuw item van elders niet in Tijdkompas");
if (!item("t1")) fout("t1 hier weggegooid omdat hij in het bestand ontbrak");
if (!inBestand().items.t1) fout("t1 niet teruggezet in het bestand");
if (L.schilLijst.stand[G.id].overgenomen !== 2) fout("overgenomen ≠ 2: " + L.schilLijst.stand[G.id].overgenomen);

// v195: beide kanten veranderd (zelfde veld en ander veld) → bestand wint bij botsing, conflict bewaard in het bestand
x = inBestand(); x.items.t2.titel = "Twee van elders"; x.items.t2.duur = 15; bestand(L.LIJSTBESTAND).inhoud = JSON.stringify(x);
item("t2").titel = "Twee hier"; item("t2").streef = "2026-12-24";
await L.stemAllesAf();
if (item("t2").titel !== "Twee van elders" || item("t2").duur !== 15 || item("t2").streef !== "2026-12-24") fout("samenvoegen in het echt klopt niet: " + JSON.stringify(item("t2")));
if (inBestand().conflicten?.at(-1)?.velden?.titel !== "Twee hier" || L.schilLijst.stand[G.id].conflicten !== 1) fout("conflict niet bewaard in het bestand");

// hier weggooien → uit het bestand
d.taken = d.taken.filter(y => y.id !== "t9");
await L.stemAllesAf();
if (inBestand().items.t9) fout("hier weggegooid, maar nog in het bestand");
if (item("t9")) fout("t9 kwam terug");

// beschadigd bestand → fout, niet overschrijven
bestand(L.LIJSTBESTAND).inhoud = "{kapot";
item("t2").titel = "Nog eens";
await L.stemAllesAf();
if (!/beschadigd/.test(L.schilLijst.fout[G.id] || "")) fout("beschadigd bestand gaf geen duidelijke fout: " + L.schilLijst.fout[G.id]);
if (bestand(L.LIJSTBESTAND).inhoud !== "{kapot") fout("beschadigd bestand overschreven");
bestand(L.LIJSTBESTAND).inhoud = JSON.stringify(x);   // hersteld door de gebruiker
await L.stemAllesAf();
if (L.schilLijst.fout[G.id] || inBestand().items.t2.titel !== "Nog eens") fout("na herstel niet verder: " + L.schilLijst.fout[G.id]);

// niet in demo, niet half geladen
aanvragen = []; d.demo = true; await L.stemAllesAf(); d.demo = false;
S.schilHaak.klaar = () => false; await L.stemAllesAf(); S.schilHaak.klaar = () => true;
if (aanvragen.length) fout("afgestemd in demo of terwijl nog niet alles geladen was");

// v225: los van de dienst — een lijst die met To Do werkt kan een schil-lijst in je Google Drive zijn; verhuist een lijst naar een
// andere takenlijst (Google Taken → To Do), dan volgt het register en blijven de items (met hun extra's) in het bestand
d.takenlijsten["ms:ik@werk.nl|TD1"] = { lijst: "B", naam: "Werk (To Do)", bekend: [], accountSoort: "ms" }; d.takenlijsten[G.id + "|L2"].lijst = "";
if (L.kanSchilLijst("B") !== "") fout("v225: lijst met To Do kan geen schil-lijst worden in je Google Drive: " + L.kanSchilLijst("B"));
await L.maakSchilLijst("B");
if (inBestand()?.lijsten?.B?.bron !== "ms:ik@werk.nl|TD1" || !inBestand()?.items?.w1) fout("v225: To Do-lijst niet als schil-lijst in de Google-map: " + JSON.stringify(inBestand()?.lijsten?.B));
d.takenlijsten["ms:ik@werk.nl|TD2"] = { lijst: "A", naam: "Privé", bekend: [], accountSoort: "ms" }; d.takenlijsten[G.id + "|L1"].lijst = "";
await L.stemAllesAf();
if (inBestand().lijsten.A?.bron !== "ms:ik@werk.nl|TD2" || inBestand().items.t2?.titel !== "Nog eens" || !L.isSchilLijst("A")) fout("v225: na verhuizen van de lijst volgt het register niet: " + JSON.stringify(inBestand().lijsten.A));
if (L.schilLijsten().length !== 2) fout("v225: verwacht 2 schil-lijsten, zie " + L.schilLijsten().map(x => x.lijstId));
await L.stopSchilLijst("B");

// stoppen: register en items weg uit het bestand, Tijdkompas ongewijzigd
const voor = JSON.stringify([d.taken, d.projecten]);
await L.stopSchilLijst("A");
const na = inBestand();
if (na.lijsten.A || Object.keys(na.items).length) fout("na stoppen nog in het bestand");
if (JSON.stringify([d.taken, d.projecten]) !== voor) fout("stoppen veranderde Tijdkompas");
if (L.isSchilLijst("A")) fout("na stoppen nog schil-lijst");

// ---------- 3. groot bestand in delen ----------
const groot = JSON.stringify({ x: "é".repeat(3 * 1024 * 1024) });   // ~6 MB in UTF-8
delen = []; aanvragen = [];
const v = (await import(ROOT + "/js/koppeling.js")).verbindingen()[0];
await S.schrijfInMap(v, "groot.json", groot);
if (!aanvragen.some(a => a.endsWith("?resumable"))) fout("groot bestand niet in delen geüpload");
if (delen.length < 2) fout("maar " + delen.length + " deel/delen");
if (await S.leesUitMap(v, "groot.json") !== groot) fout("groot bestand komt niet goed terug");
await S.schrijfInMap(v, "groot.json", groot.replace("é", "e"));   // bijwerken: zelfde bestand
if ([...drive.values()].filter(f => f.name === "groot.json").length !== 1 || (await S.leesUitMap(v, "groot.json")) !== groot.replace("é", "e")) fout("groot bestand bijwerken maakte een tweede bestand of klopt niet");
aanvragen = [];
await S.schrijfInMap(v, "klein.json", "{}");
if (aanvragen.some(a => a.endsWith("?resumable"))) fout("klein bestand in delen");

if (fouten.length) { console.log("✗ schillijst-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ schillijst-test geslaagd");
