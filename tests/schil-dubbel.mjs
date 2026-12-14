// Tijdkompas — test v215: nooit twee mappen "Tijdkompas" (en geen dubbele bestanden erin), en zelf herstellen als het toch gebeurde.
// Nagebootste Google Drive met wat de echte ook doet: elke aanvraag duurt even (aanroepen lopen door elkaar), zoeken op naam loopt
// achter op wat net gemaakt/verplaatst is (opvragen op id niet), verborgen app-opslag (appDataFolder), verplaatsen, hernoemen,
// prullenbak. Definitief wissen (DELETE) mag nooit voorkomen. Draait in Actions.
//  A  de oorzaak (Brendan, 13 dec 2026): na 'Toestemming geven' starten de kopie en de kluis tegelijk → v214 maakte twee mappen
//     (één met LEESMIJ/overzicht/kopie, één leeg). Met TK_ROOT=<map met de code van v214> laat deze test dat zien (en faalt hij).
//  B  twee tabbladen tegelijk (navigator.locks), zonder navigator.locks (wachtrij per tabblad), een tweede apparaat (wijzer in de
//     app-opslag), zoeken dat achterloopt bij een net gemaakt bestand → steeds één map en elk bestand één keer
//  C  Brendans map: één met 3 bestanden + één lege (die ook nog de oudste is en waar dit apparaat naar wees) → de lege gaat naar de
//     prullenbak (niet gewist), de bestanden blijven, één melding "Dubbele map Tijdkompas opgeruimd"
//  D  twee mappen met elk bestanden (ook twee kluizen met elk een eigen sleutel in twee sleutelbestanden): alles komt in één map,
//     de kluis wordt samengevoegd (alle items, de nieuwste versie), de oude kluis bewaard als tijdkompas-kluis-oud-…, oudere kopie
//     en overzicht naar de prullenbak, niets met inhoud weg
//  E  twee kluizen in dezelfde map, één met een kluiswachtwoord (niet te openen): niet samenvoegen, de andere bewaard
//  F  twee keer tijdkompas-lijsten.json: samengevoegd, afwijkende versie in 'conflicten'
//  G  twee tabbladen die tegelijk de eerste kluis maken (itemErbij): één kluis met beide items
//  H  v230 (Brendan: geen map in OneDrive te zien): de map komt meteen, met LEESMIJ.txt, ook zonder gegevens en ook als de kopie nog
//     niet mag (niet alles geladen) of je hoofdopslag bij een ander account staat; Google: tegelijk met kopie en kluis nog steeds één map;
//     OneDrive (nep-onedrive.mjs): een echte PUT van LEESMIJ.txt in special/approot, teruggelezen, webUrl van de map onthouden;
//     een Graph-fout (403 accessDenied) wordt de fout bij dat account (met de tekst van Microsoft) en de map telt dan niet als klaar
import path from "path";
import { fileURLToPath } from "url";

const HIER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = process.env.TK_ROOT ? path.resolve(process.env.TK_ROOT) : HIER;
const alleenOorzaak = !!process.env.TK_ROOT;
const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const G = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda", "taken", "schijf"], token: "nep", verloopt: Date.now() + 24 * 3600e3 };
const mem = { tk_verbindingen: JSON.stringify([G]), tk_schilacc: JSON.stringify([G.id]) };
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};

// ---------- navigator.locks (Web Locks): gedeeld door alle 'tabbladen' van dezelfde herkomst ----------
const sloten = new Map();
const locks = { request(naam, opties, cb) {
  if (typeof opties === "function") { cb = opties; opties = {}; }
  const voor = sloten.get(naam) || Promise.resolve();
  let los; const mijn = new Promise(r => los = r);
  sloten.set(naam, voor.then(() => mijn));
  return new Promise((ja, nee) => {
    let gekregen = false;
    opties.signal?.addEventListener("abort", () => { if (!gekregen) { nee(Object.assign(new Error("afgebroken"), { name: "AbortError" })); voor.then(() => los()); } });
    voor.then(async () => {
      if (opties.signal?.aborted) return;
      gekregen = true;
      try { ja(await cb({ name: naam })); } catch (e) { nee(e); } finally { los(); }
    });
  });
} };
zet("navigator", { onLine: true, locks });
// v230: OneDrive (Microsoft Graph) nagebootst voor H
const { nepOneDrive, nepMsal } = await import("./nep-onedrive.mjs");
const od = nepOneDrive({ token: "ms-tok" });

// ---------- nagebootste Google Drive ----------
const MAPTYPE = "application/vnd.google-apps.folder";
const drive = new Map(), log = [], LAG = { ms: 0 }, TRAAG = { ms: 6 };
let nr = 0, tik = Date.parse("2026-12-13T09:00:00Z");
const stempel = () => new Date(tik += 1000).toISOString();
// zoeken ziet een wijziging pas na LAG ms (daarvoor de vorige stand; een nieuw bestand helemaal niet); op id altijd de echte stand
const maak = (staat, inhoud = "") => { const id = (staat.mimeType === MAPTYPE ? "m" : "f") + ++nr; const nu = stempel();
  drive.set(id, { id, staat: { trashed: false, createdTime: nu, modifiedTime: nu, ...staat }, vorig: null, sinds: Date.now(), inhoud }); return id; };
const wijzig = (f, w) => { f.vorig = { ...f.staat, parents: [...f.staat.parents] }; Object.assign(f.staat, w); f.sinds = Date.now(); };
const zoekStaat = (f) => Date.now() - f.sinds >= LAG.ms ? f.staat : f.vorig;
const meta = (f) => ({ id: f.id, ...f.staat, parents: [...f.staat.parents] });
const antw = (x, status = 200) => new Response(typeof x === "string" ? x : JSON.stringify(x), { status });
zet("fetch", async (url, opties = {}) => {
  const u = new URL(String(url)), m = (opties.method || "GET").toUpperCase();
  await wacht(TRAAG.ms);
  const odAntw = await od.fetchDeel(url, opties); if (odAntw) return odAntw;   // v230: OneDrive (H)
  if (u.host !== "www.googleapis.com") { fout("onverwachte dienst: " + u.host); return antw({}, 500); }
  if (opties.headers?.Authorization !== "Bearer nep") return antw({ error: "geen toegang" }, 401);
  log.push(`${m} ${u.pathname}${u.search}`);
  if (m === "DELETE") { fout("DEFINITIEF GEWIST: " + u.pathname); return antw({}, 204); }
  const deel = u.pathname.split("/");
  if (u.pathname.startsWith("/upload/drive/v3/files")) {
    const id = deel[5];
    if (m === "PATCH") { const f = drive.get(id); if (!f) return antw({}, 404); f.inhoud = String(opties.body); wijzig(f, { modifiedTime: stempel() }); return antw({ id }); }
    const delen = String(opties.body).split(/--tk[a-z0-9]+(?:--)?\r?\n?/).filter(Boolean);
    const md = JSON.parse(delen[0].split("\r\n\r\n")[1]), inhoud = delen[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, "");
    return antw({ id: maak({ name: md.name, parents: md.parents, mimeType: "application/json" }, inhoud) });
  }
  if (!u.pathname.startsWith("/drive/v3/files")) return antw({}, 404);
  const id = deel[4];
  if (!id && m === "GET") {
    const qs = u.searchParams.get("q") || "", app = u.searchParams.get("spaces") === "appDataFolder";
    const naam = /name='([^']+)'/.exec(qs)?.[1], ouder = /'([^']+)' in parents/.exec(qs)?.[1], map = qs.includes(`mimeType='${MAPTYPE}'`);
    const r = [...drive.values()].map(f => ({ f, s: zoekStaat(f) })).filter(({ s }) => s && (!/trashed=false/.test(qs) || !s.trashed)
      && (app ? s.parents.includes("appDataFolder") : !s.parents.includes("appDataFolder")) && (!naam || s.name === naam) && (!ouder || s.parents.includes(ouder)) && (!map || s.mimeType === MAPTYPE));
    if (/createdTime/.test(u.searchParams.get("orderBy") || "")) r.sort((a, b) => a.s.createdTime.localeCompare(b.s.createdTime));
    return antw({ files: r.map(({ f, s }) => ({ id: f.id, name: s.name, mimeType: s.mimeType, createdTime: s.createdTime, modifiedTime: s.modifiedTime })) });
  }
  if (!id && m === "POST") { const b = JSON.parse(opties.body); return antw({ id: maak({ name: b.name, parents: b.parents, mimeType: b.mimeType }) }); }
  const f = drive.get(id); if (!f) return antw({ error: "niet gevonden" }, 404);
  if (m === "GET") return u.searchParams.get("alt") === "media" ? antw(f.inhoud) : antw(meta(f));
  if (m === "PATCH") {
    const b = JSON.parse(opties.body || "{}"), w = {};
    if (b.trashed !== undefined) w.trashed = !!b.trashed;
    if (b.name) w.name = b.name;
    const bij = u.searchParams.get("addParents"), af = u.searchParams.get("removeParents");
    if (bij || af) w.parents = [...f.staat.parents.filter(p => p !== af), ...(bij ? [bij] : [])];
    wijzig(f, w); return antw(meta(f));
  }
  return antw({}, 400);
});

// ---------- hulp ----------
const mappen = () => [...drive.values()].filter(f => f.staat.mimeType === MAPTYPE && f.staat.name === "Tijdkompas");
const levend = () => mappen().filter(f => !f.staat.trashed);
const inMap = (mapId, alleenLevend = true) => [...drive.values()].filter(f => f.staat.parents.includes(mapId) && (!alleenLevend || !f.staat.trashed));
const namen = (mapId) => inMap(mapId).map(f => f.staat.name).sort();
const appdata = (naam) => [...drive.values()].filter(f => f.staat.parents.includes("appDataFolder") && f.staat.name === naam);
const leegDrive = () => { drive.clear(); delete mem.tk_schil; S?.vergeetMapGeheugen?.(); };
const b64 = (u8) => Buffer.from(u8).toString("base64");

const { opslag } = await import(ROOT + "/js/data.js");
var S = await import(ROOT + "/js/schil.js");
const K = await import(ROOT + "/js/kluis.js");
const d = opslag.d;
d.demo = false;
d.overzichten = [{ id: "A", naam: "Privé", kleur: "#0a0", icoon: "🏠" }];
d.projecten = [{ id: "p1", type: "project", titel: "Boot winterklaar", overzicht: "A", status: "open" }];
d.taken = Array.from({ length: 5 }, (_, i) => ({ id: "t" + i, type: "taak", titel: "Taak " + i, overzicht: "A", status: "open" }));
const meldingen = [];
S.opSchil?.(() => { if (S.schil.melding) { meldingen.push(S.schil.melding); S.schil.melding = ""; } });
const v = () => S.schilVerbindingen()[0];

// ---------- A: de oorzaak ----------
console.log("A  na 'Toestemming geven': kopie en kluis starten tegelijk");
{
  leegDrive(); LAG.ms = 400;
  await Promise.all([S.kopieerAlles({ altijd: true }), K.kluisStart()]);
  const l = levend();
  if (l.length !== 1) fout(`A: ${l.length} mappen Tijdkompas gemaakt (${l.map(m => `${m.id}: ${namen(m.id).length} bestanden`).join(", ")}) — dit is wat Brendan zag`);
  else {
    if (namen(l[0].id).join("|") !== ["LEESMIJ.txt", "Tijdkompas-overzicht.txt", "tijdkompas-kopie.json"].join("|")) fout("A: bestanden in de map kloppen niet: " + namen(l[0].id));
    if (!alleenOorzaak) {
      const w = appdata("tijdkompas-map.json");
      if (w.length !== 1 || JSON.parse(w[0].inhoud).map !== l[0].id) fout("A: de map-id staat niet (één keer) in de app-opslag");
      if (S.schil.stand[G.id]?.map !== l[0].id) fout("A: de map-id staat niet op dit apparaat");
    }
    ok("één map, drie bestanden");
  }
  if (K.kluis.status !== "geen") fout("A: kluis-status " + K.kluis.status + " (verwacht: geen kluis)");
  if (S.schil.fout[G.id]) fout("A: fout bij de kopie: " + S.schil.fout[G.id]);
}
if (alleenOorzaak) {
  console.log(fouten.length ? "✗ zoals verwacht met de oude code:\n- " + fouten.join("\n- ") : "geen dubbele map met deze code");
  process.exit(fouten.length ? 1 : 0);
}

// ---------- B: tabbladen, geen navigator.locks, tweede apparaat, achterlopend zoeken ----------
console.log("B  twee tabbladen, oude browser, tweede apparaat, zoeken loopt achter");
{
  // B1 twee tabbladen tegelijk (elk een eigen schil.js; zelfde localStorage en navigator.locks)
  leegDrive(); LAG.ms = 400;
  const T2 = await import(ROOT + "/js/schil.js?tab=2");
  await Promise.all([S.schrijfInMap(v(), "a.json", "{\"a\":1}"), T2.leesUitMap(v(), "a.json"), T2.schrijfInMap(v(), "b.json", "{}"), S.leesUitMap(v(), "b.json")]);
  if (levend().length !== 1) fout(`B1: twee tabbladen maakten ${levend().length} mappen`);
  else if (namen(levend()[0].id).join("|") !== "a.json|b.json") fout("B1: bestanden: " + namen(levend()[0].id));
  else ok("twee tabbladen tegelijk: één map, elk bestand één keer");
  // B2 browser zonder navigator.locks: wachtrij binnen het tabblad
  leegDrive(); navigator.locks = undefined;
  const T3 = await import(ROOT + "/js/schil.js?tab=3");
  await Promise.all([T3.schrijfInMap(v(), "a.json", "1"), T3.schrijfInMap(v(), "a.json", "2"), T3.leesUitMap(v(), "x.json"), T3.mapVan(v())]);
  navigator.locks = locks;
  if (levend().length !== 1 || namen(levend()[0].id).join("|") !== "a.json") fout(`B2: zonder navigator.locks ${levend().length} mappen / ${levend()[0] && namen(levend()[0].id)}`);
  else ok("zonder navigator.locks: één map, één bestand");
  // B3 zoeken loopt achter: een net gemaakt bestand opnieuw schrijven maakt geen tweede
  const map = levend()[0].id;
  await T3.schrijfInMap(v(), "c.json", "1"); await T3.schrijfInMap(v(), "c.json", "2");
  if (inMap(map).filter(f => f.staat.name === "c.json").length !== 1 || await T3.leesUitMap(v(), "c.json") !== "2") fout("B3: net gemaakt bestand kwam er twee keer in of las verkeerd");
  else ok("net gemaakt bestand (nog niet in de zoekresultaten): niet dubbel, goed teruggelezen");
  // B4 tweede apparaat (niets onthouden op het apparaat): vindt dezelfde map via de app-opslag
  await wacht(LAG.ms + 50); delete mem.tk_schil;
  const T4 = await import(ROOT + "/js/schil.js?tab=4");
  const zoeken = log.length;
  if (await T4.mapVan(v()) !== map || levend().length !== 1) fout("B4: tweede apparaat koos een andere of nieuwe map");
  else if (!log.slice(zoeken).some(r => r.includes("appDataFolder"))) fout("B4: de app-opslag (wijzer) is niet gelezen");
  else ok("tweede apparaat: zelfde map via de app-opslag");
  // B5 map in de prullenbak gegooid → een nieuwe (zoals voorheen), niet terug in de prullenbak schrijven
  drive.get(map).staat.trashed = true;
  await T4.schrijfInMap(v(), "d.json", "1");
  if (levend().length !== 1 || levend()[0].id === map || inMap(map, false).some(f => f.staat.name === "d.json")) fout("B5: na weggooien geschreven in de weggegooide map");
  else ok("weggegooide map: nieuwe map, niets in de prullenbak geschreven");
}

// ---------- C: Brendans map ----------
console.log("C  één map met 3 bestanden en één lege");
{
  leegDrive(); LAG.ms = 0; meldingen.length = 0;
  const leeg = maak({ name: "Tijdkompas", parents: ["root"], mimeType: MAPTYPE });          // de oudste, en dit apparaat wees ernaar
  const vol = maak({ name: "Tijdkompas", parents: ["root"], mimeType: MAPTYPE });
  const inh = { "LEESMIJ.txt": "leesmij", "Tijdkompas-overzicht.txt": "overzicht", "tijdkompas-kopie.json": JSON.stringify({ app: "tijdkompas", soort: "kopie" }) };
  for (const [n, t] of Object.entries(inh)) maak({ name: n, parents: [vol], mimeType: "text/plain" }, t);
  mem.tk_schil = JSON.stringify({ [G.id]: { map: leeg } });
  const T5 = await import(ROOT + "/js/schil.js?tab=5");   // = de pagina opnieuw laden
  T5.opSchil(() => { if (T5.schil.melding) { meldingen.push(T5.schil.melding); T5.schil.melding = ""; } });
  const gekozen = await T5.mapVan(v());
  if (gekozen !== vol) fout("C: niet de map met bestanden gekozen");
  if (!drive.get(leeg)?.staat.trashed) fout("C: lege map niet in de prullenbak");
  if (drive.get(vol).staat.trashed) fout("C: map met bestanden in de prullenbak");
  for (const [n, t] of Object.entries(inh)) if (inMap(vol).filter(f => f.staat.name === n && f.inhoud === t).length !== 1) fout("C: " + n + " niet (één keer, ongewijzigd) in de map");
  if (meldingen.join("|") !== "Dubbele map Tijdkompas opgeruimd") fout("C: melding: " + JSON.stringify(meldingen));
  if (JSON.parse(appdata("tijdkompas-map.json")[0]?.inhoud || "{}").map !== vol || JSON.parse(mem.tk_schil)[G.id].map !== vol) fout("C: app-opslag/apparaat wijzen niet naar de goede map");
  await T5.mapVan(v()); await T5.schrijfInMap(v(), "LEESMIJ.txt", "nieuw");
  if (meldingen.length !== 1 || levend().length !== 1) fout("C: tweede keer opnieuw hersteld of gemeld");
  if (!fouten.some(f => f.startsWith("C:"))) ok("lege map in de prullenbak (niet gewist), bestanden ongemoeid, één melding");
}

// ---------- D: twee mappen met elk bestanden, twee kluizen, twee sleutelbestanden ----------
async function kluisBestand(items, weg = {}) {
  const raw = crypto.getRandomValues(new Uint8Array(32)), id = "sl" + Math.random().toString(36).slice(2, 12).replace(/[^a-z0-9]/g, "x");
  const key = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  const b = await K.sluit(key, new Uint8Array(0), 0, { items, weg }); b.kdf = { alg: "accountsleutel", id };
  return { tekst: JSON.stringify(b), id, raw: b64(raw), key };
}
const sleutelBestand = (...ks) => JSON.stringify({ tk: "kluissleutel", v: 1, sleutels: Object.fromEntries(ks.map(k => [k.id, k.raw])) });
async function leesKluis(tekst, sleutels) { const b = JSON.parse(tekst); const k = sleutels.find(x => x.id === b.kdf.id); return k ? K.open(k.key, b) : null; }
console.log("D  twee mappen met elk bestanden en elk een kluis");
{
  leegDrive(); LAG.ms = 0; meldingen.length = 0;
  const it = (id, naam, waarde, gewijzigd) => ({ id, naam, soort: "api", waarde, voor: "", notitie: "", log: [], gewijzigd });
  const k1 = await kluisBestand([it("i1", "Grok", "SLEUTEL-1", "2026-12-13T09:00:00Z"), it("i2", "OpenAI", "OUD-2", "2026-12-13T09:00:00Z")]);
  const k2 = await kluisBestand([it("i2", "OpenAI", "NIEUW-2", "2026-12-13T10:00:00Z"), it("i3", "Mistral", "SLEUTEL-3", "2026-12-13T10:00:00Z")]);
  maak({ name: K.SLEUTELBESTAND, parents: ["appDataFolder"], mimeType: "application/json" }, sleutelBestand(k1));
  maak({ name: K.SLEUTELBESTAND, parents: ["appDataFolder"], mimeType: "application/json" }, sleutelBestand(k2));   // tegelijk gemaakt: twee sleutelbestanden
  const A = maak({ name: "Tijdkompas", parents: ["root"], mimeType: MAPTYPE }), B = maak({ name: "Tijdkompas", parents: ["root"], mimeType: MAPTYPE });
  const zetIn = (map, n, t) => maak({ name: n, parents: [map], mimeType: "application/json" }, t);
  zetIn(A, "LEESMIJ.txt", "leesmij"); zetIn(A, "Tijdkompas-overzicht.txt", "overzicht-oud"); zetIn(A, "tijdkompas-kopie.json", "{\"kopie\":\"oud\"}");
  zetIn(A, K.KLUISBESTAND, k1.tekst); zetIn(A, "tijdkompas-lijsten.json", "{\"soort\":\"schil-lijsten\",\"items\":{}}");
  zetIn(B, "LEESMIJ.txt", "leesmij"); zetIn(B, "Tijdkompas-overzicht.txt", "overzicht-nieuw"); zetIn(B, "tijdkompas-kopie.json", "{\"kopie\":\"nieuw\"}");
  zetIn(B, K.KLUISBESTAND, k2.tekst); zetIn(B, "tijdkompas-herstelpunt-voor-v215.json", "{\"herstel\":1}");
  const voor = drive.size;
  S.vergeetMapGeheugen();   // = pagina opnieuw geladen
  await K.kluisStart();     // leest de kluis: de map wordt gekozen en hersteld, de kluizen samengevoegd
  await wacht(50); await K.kluisStart();
  if (levend().length !== 1 || levend()[0].id !== A || !drive.get(B).staat.trashed) fout("D: niet de oudste map met bestanden gehouden of de andere niet in de prullenbak");
  if (drive.size < voor) fout("D: er is iets definitief weg");
  const n = namen(A), moet = ["LEESMIJ.txt", "Tijdkompas-overzicht.txt", "tijdkompas-herstelpunt-voor-v215.json", "tijdkompas-kopie.json", "tijdkompas-kluis.json", "tijdkompas-lijsten.json"];
  for (const x of moet) if (n.filter(y => y === x).length !== 1) fout(`D: ${x} niet precies één keer in de map: ${n}`);
  const oud = n.filter(y => /^tijdkompas-kluis-oud-2026-\d\d-\d\d-.+\.json$/.test(y));
  if (oud.length !== 1) fout("D: tweede kluis niet bewaard als tijdkompas-kluis-oud-…: " + n);
  const f = (naam) => inMap(A).find(x => x.staat.name === naam);
  if (f("Tijdkompas-overzicht.txt")?.inhoud !== "overzicht-nieuw" || f("tijdkompas-kopie.json")?.inhoud !== "{\"kopie\":\"nieuw\"}") fout("D: niet de nieuwste kopie/overzicht gehouden");
  const pb = [...drive.values()].filter(x => x.staat.trashed && x.staat.mimeType !== MAPTYPE).map(x => x.inhoud).sort();
  if (pb.join("|") !== ["leesmij", "overzicht-oud", "{\"kopie\":\"oud\"}"].sort().join("|")) fout("D: in de prullenbak hoort alleen de dubbele LEESMIJ en de oudere kopie/overzicht: " + pb);
  const samen = await leesKluis(f(K.KLUISBESTAND)?.inhoud || "{}", [k1, k2]);
  const w = Object.fromEntries((samen?.items || []).map(i => [i.id, i.waarde]));
  if (w.i1 !== "SLEUTEL-1" || w.i2 !== "NIEUW-2" || w.i3 !== "SLEUTEL-3" || Object.keys(w).length !== 3) fout("D: samengevoegde kluis klopt niet: " + JSON.stringify(w));
  if (K.kluis.status !== "open" || K.kluis.items.length !== 3) fout(`D: kluis daarna niet open met 3 items (${K.kluis.status}, ${K.kluis.items.length}, ${K.kluis.fout})`);
  if (meldingen[0] !== "Dubbele map Tijdkompas opgeruimd" || meldingen.length !== 1) fout("D: melding: " + JSON.stringify(meldingen));
  if (!fouten.some(x => x.startsWith("D:"))) ok("één map; kluis samengevoegd (alle items, nieuwste versie), oude kluis bewaard; oudere kopie/overzicht in de prullenbak");
}

// ---------- E: kluis met kluiswachtwoord naast een gewone: niet samenvoegen ----------
console.log("E  twee kluizen, één met een kluiswachtwoord");
{
  const map = levend()[0].id, voor = inMap(map).find(x => x.staat.name === K.KLUISBESTAND);
  const zout = crypto.getRandomValues(new Uint8Array(16)), wk = await K.afleiden("een heel lang wachtwoord", zout, 100000);
  const met = JSON.stringify(await K.sluit(wk, zout, 100000, { items: [{ id: "w1", naam: "Geheim", waarde: "MET-WACHTWOORD" }] }));
  maak({ name: K.KLUISBESTAND, parents: [map], mimeType: "application/json" }, met);
  S.vergeetMapGeheugen();   // een ander apparaat maakte de tweede kluis; dit tabblad ziet het bij het volgende nalopen (of na herladen)
  const lees = await S.leesUitMap(v(), K.KLUISBESTAND);
  const kl = inMap(map).filter(x => x.staat.name === K.KLUISBESTAND), bewaard = inMap(map).filter(x => x.inhoud === met);
  if (kl.length !== 1 || kl[0].id !== voor.id || lees !== voor.inhoud) fout("E: de kluis die dit tabblad gebruikt houdt de naam niet");
  if (bewaard.length !== 1 || !/^tijdkompas-kluis-oud-/.test(bewaard[0].staat.name) || bewaard[0].staat.trashed) fout("E: de kluis met wachtwoord is niet bewaard: " + bewaard.map(x => x.staat.name));
  if (!fouten.some(x => x.startsWith("E:"))) ok("niet samengevoegd; de andere kluis bewaard onder een andere naam");
}

// ---------- F: twee keer tijdkompas-lijsten.json ----------
console.log("F  twee keer tijdkompas-lijsten.json");
{
  await import(ROOT + "/js/schillijst.js");
  const map = levend()[0].id, oud = inMap(map).find(x => x.staat.name === "tijdkompas-lijsten.json");
  oud.inhoud = JSON.stringify({ app: "tijdkompas", soort: "schil-lijsten", versie: 1, gewijzigd: "2026-12-13T09:00:00Z", lijsten: { L1: { naam: "Boot" } },
    items: { x1: { id: "x1", titel: "Oud", overzicht: "L1" }, x2: { id: "x2", titel: "Alleen hier", overzicht: "L1" } }, conflicten: [{ id: "c0", t: "2026-12-01T00:00:00Z", versie: {} }] });
  maak({ name: "tijdkompas-lijsten.json", parents: [map], mimeType: "application/json" }, JSON.stringify({ app: "tijdkompas", soort: "schil-lijsten", versie: 1,
    gewijzigd: "2026-12-13T10:00:00Z", lijsten: { L2: { naam: "Huis" } }, items: { x1: { id: "x1", titel: "Nieuw", overzicht: "L1" }, x3: { id: "x3", titel: "Daar", overzicht: "L2" } }, conflicten: [] }));
  S.vergeetMapGeheugen();
  const j = JSON.parse(await S.leesUitMap(v(), "tijdkompas-lijsten.json") || "{}");
  if (inMap(map).filter(x => x.staat.name === "tijdkompas-lijsten.json").length !== 1) fout("F: nog steeds twee");
  if (!j.lijsten?.L1 || !j.lijsten?.L2 || j.items?.x1?.titel !== "Nieuw" || !j.items?.x2 || !j.items?.x3) fout("F: samengevoegd bestand klopt niet: " + JSON.stringify(j));
  if (!(j.conflicten || []).some(c => c.id === "x1" && c.versie?.titel === "Oud") || !(j.conflicten || []).some(c => c.id === "c0")) fout("F: oudere versie niet in conflicten");
  if (!fouten.some(x => x.startsWith("F:"))) ok("samengevoegd; de oudere versie van een item staat in 'conflicten'");
}

// ---------- G: twee tabbladen maken tegelijk de eerste kluis ----------
console.log("G  twee tabbladen maken tegelijk de eerste kluis");
{
  leegDrive(); LAG.ms = 400;
  const K2 = await import(ROOT + "/js/kluis.js?tab=2");
  await Promise.all([K.kluisStart(), K2.kluisStart()]);
  if (K.kluis.status !== "geen" || K2.kluis.status !== "geen") fout(`G: opzet: kluis-status ${K.kluis.status}/${K2.kluis.status}`);
  const [a, b] = await Promise.allSettled([K.itemErbij({ naam: "Grok", waarde: "SLEUTEL-G1" }), K2.itemErbij({ naam: "OpenAI", waarde: "SLEUTEL-G2" })]);
  if (a.status !== "fulfilled" || b.status !== "fulfilled") fout("G: toevoegen mislukte: " + [a.reason?.message, b.reason?.message].filter(Boolean).join(" / "));
  const map = levend()[0]?.id, kl = map ? inMap(map).filter(x => x.staat.name === K.KLUISBESTAND) : [];
  if (levend().length !== 1 || kl.length !== 1) fout(`G: ${levend().length} mappen, ${kl.length} kluisbestanden`);
  await K.kluisVernieuw();
  const ws = K.kluis.items.map(i => i.waarde).sort();
  if (ws.join("|") !== "SLEUTEL-G1|SLEUTEL-G2") fout("G: niet beide items in de kluis: " + ws);
  if (!fouten.some(x => x.startsWith("G:"))) ok("één kluis met beide items");
}

// ---------- H: de map meteen, met LEESMIJ.txt (v230) ----------
console.log("H  de map komt meteen, met LEESMIJ.txt, ook zonder gegevens (Google Drive en OneDrive)");
{
  const echtKlaar = S.schilHaak.klaar;
  d.overzichten = []; d.projecten = []; d.taken = [];
  // H1 Google, geen gegevens, de kopie mag nog niet (niet alles geladen): toch meteen de map met LEESMIJ.txt
  leegDrive(); LAG.ms = 400; delete S.schil.fout[G.id];
  for (const k of Object.keys(S.schil.stand)) delete S.schil.stand[k];
  S.schilHaak.klaar = () => false;
  await S.kopieerAlles({ altijd: true });
  if (levend().length) fout("H1: opzet: de kopie schreef terwijl niet alles geladen was");
  if (S.mapBevestigd(v())) fout("H1: map telt als bevestigd zonder dat er iets staat");
  await S.mappenKlaarzetten();
  const m1 = levend();
  if (m1.length !== 1 || namen(m1[0].id).join("|") !== "LEESMIJ.txt") fout(`H1: ${m1.length} mappen, bestanden: ${m1.map(m => namen(m.id)).join(" / ")}`);
  else if (!/Mijn Drive › Tijdkompas/.test(inMap(m1[0].id)[0].inhoud) || !/privacy/.test(inMap(m1[0].id)[0].inhoud) || !/weggooit|Gooi je/.test(inMap(m1[0].id)[0].inhoud)) fout("H1: LEESMIJ zegt niet waar de map staat, waarom, of wat er gebeurt als je hem weggooit");
  if (!S.mapBevestigd(v()) || S.schil.stand[G.id]?.map !== m1[0]?.id || !S.schil.stand[G.id]?.klaar) fout("H1: stand na klaarzetten klopt niet: " + JSON.stringify(S.schil.stand[G.id]));
  const voorLog = log.length;
  await S.mappenKlaarzetten();
  if (log.length !== voorLog) fout("H1: een bevestigde map wordt bij elke start opnieuw geschreven");
  if (!fouten.some(x => x.startsWith("H1:"))) ok("Google: één map met alleen LEESMIJ.txt, ook zonder gegevens en terwijl de kopie nog wacht");
  // H2 Google: klaarzetten, kopie en kluis tegelijk → één map
  leegDrive(); LAG.ms = 400;
  for (const k of Object.keys(S.schil.stand)) delete S.schil.stand[k];
  S.schilHaak.klaar = echtKlaar;
  await Promise.all([S.mapKlaar(v()), S.kopieerAlles({ altijd: true }), K.kluisStart()]);
  if (levend().length !== 1) fout(`H2: ${levend().length} mappen Tijdkompas`);
  else if (!namen(levend()[0].id).includes("LEESMIJ.txt") || namen(levend()[0].id).filter(n => n === "LEESMIJ.txt").length !== 1) fout("H2: LEESMIJ.txt ontbreekt of staat er dubbel: " + namen(levend()[0].id));
  if (!fouten.some(x => x.startsWith("H2:"))) ok("Google: klaarzetten, kopie en kluis tegelijk → één map, één LEESMIJ.txt");
  // H3 OneDrive: alleen ingelogd/gekoppeld voor de map, geen gegevens → een echte PUT van LEESMIJ.txt, teruggelezen, webUrl bewaard
  const M = { id: "ms:ik@outlook.com", soort: "ms", email: "ik@outlook.com", naam: "Ik", doelen: [], homeAccountId: "h1" };
  nepMsal(ROOT, { username: M.email });
  mem.tk_verbindingen = JSON.stringify([G, M]); mem.tk_schilacc = JSON.stringify([M.id]);
  od.inhoud.clear(); od.log.length = 0; od.stand.aangemaakt = false;
  S.schilHaak.klaar = () => false;
  await S.mappenKlaarzetten();
  const sm = S.schil.stand[M.id] || {};
  if ([...od.inhoud.keys()].join("|") !== "LEESMIJ.txt") fout("H3: in Apps › Tijdkompas staat: " + [...od.inhoud.keys()].join(", "));
  else if (!/Mijn bestanden › Apps › Tijdkompas/.test(String(od.inhoud.get("LEESMIJ.txt")))) fout("H3: LEESMIJ zegt niet waar de map in OneDrive staat");
  if (!od.log.includes("PUT /v1.0/me/drive/special/approot:/LEESMIJ.txt:/content")) fout("H3: geen echte schrijfactie in special/approot: " + od.log.join(", "));
  if (!od.stand.aangemaakt) fout("H3: de app-map is niet aangemaakt");
  if (!/^https:\/\/onedrive\.live\.com\//.test(sm.web || "") || sm.map !== "approot" || !sm.klaar || S.schil.fout[M.id]) fout("H3: stand na klaarzetten klopt niet: " + JSON.stringify(sm) + " " + (S.schil.fout[M.id] || ""));
  if (!fouten.some(x => x.startsWith("H3:"))) ok("OneDrive: PUT van LEESMIJ.txt in Apps › Tijdkompas, teruggelezen, webUrl voor 'Map openen'");
  // H4 OneDrive weigert (Graph 403): de fout van Microsoft bij dat account, niet klaar, niets "gelukt"
  od.inhoud.clear(); od.log.length = 0; delete S.schil.stand[M.id];
  od.stand.weiger = { status: 403, code: "accessDenied", message: "Access denied by tenant policy" };
  let gegooid = null;
  await S.mapKlaar(S.schilVerbindingen().find(x => x.id === M.id)).catch(e => { gegooid = e; });
  if (!gegooid || !/Microsoft 403/.test(S.schil.fout[M.id] || "") || !/accessDenied/.test(S.schil.fout[M.id] || "")) fout("H4: Graph-fout niet bij het account: " + (S.schil.fout[M.id] || gegooid?.message || "geen fout"));
  if (S.mapBevestigd(M) || od.inhoud.size) fout("H4: map telt als klaar na een geweigerde schrijfactie");
  od.stand.weiger = null;
  await S.mappenKlaarzetten();
  if (!S.mapBevestigd(M) || S.schil.fout[M.id]) fout("H4: na een nieuwe poging niet hersteld: " + (S.schil.fout[M.id] || ""));
  if (!fouten.some(x => x.startsWith("H4:"))) ok("OneDrive: geweigerd → de fout van Microsoft bij dat account; volgende poging lukt");
  // H5 hoofdopslag bij een ander account: de nieuwe map komt er toch (als bevestiging), de kopie gaat naar de hoofdopslag
  od.inhoud.clear(); delete S.schil.stand[M.id];
  mem.tk_schilacc = JSON.stringify([G.id, M.id]);
  const echtHoofd = S.schilHaak.hoofd;
  S.schilHaak.hoofd = () => ({ id: G.id, v: G });
  if (S.schrijfMappen().some(x => x.id === M.id)) fout("H5: opzet: OneDrive hoort niet bij de schrijfmappen");
  await S.mappenKlaarzetten();
  if (!od.inhoud.has("LEESMIJ.txt") || !S.mapBevestigd(M)) fout("H5: geen map in OneDrive omdat de hoofdopslag bij Google staat");
  if (!fouten.some(x => x.startsWith("H5:"))) ok("hoofdopslag bij Google: de map in OneDrive komt er toch (met LEESMIJ.txt)");
  S.schilHaak.hoofd = echtHoofd; S.schilHaak.klaar = echtKlaar;
  mem.tk_verbindingen = JSON.stringify([G]); mem.tk_schilacc = JSON.stringify([G.id]);
}

if (log.some(r => r.startsWith("DELETE"))) fout("er is iets definitief gewist");
if (fouten.length) { console.log("✗ schil-dubbel-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ schil-dubbel-test geslaagd");
process.exit(0);
