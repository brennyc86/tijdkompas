// Tijdkompas — de "schil" (v193, schil-fase 1 uit het ontwerp): je gegevens ook in je eigen Google Drive of OneDrive.
//
// Een zichtbare map "Tijdkompas" met een LEESMIJ, een leesbaar overzicht en een volledige kopie van je eigen lijsten, taken,
// projecten, koers en instellingen. Fase 1 is ALLEEN KOPIËREN: de Tijdkompas-cloud (Firestore) blijft de bron en wordt hier
// nooit gewijzigd of gewist. Na elke kopie leest Tijdkompas het bestand terug en vergelijkt het met wat het schreef ("gecontroleerd").
//   Google     map "Tijdkompas" in Mijn Drive, scope drive.file: Tijdkompas ziet alleen bestanden die het zelf maakte, niet de rest
//   Microsoft  de app-map "Apps › Tijdkompas" in OneDrive (Files.ReadWrite.AppFolder), ook alleen die map
// Taken (Google Taken / To Do, met projecten als taak) en agenda (Google Agenda / Outlook) lopen via de bestaande koppelingen.
// De verwijzing (dienst-account + map-id) staat op dit apparaat; elk apparaat vindt de map terug op naam (Google) of vast pad (MS).
// Geheime dingen (agenda-abonneerlinks, AI-toegang, koppelingen met tokens) gaan nooit mee in de kopie.
import { opslag, isIk } from "./data.js";
import { verbindingen, heeft, api, VerlopenFout, isNetwerkFout } from "./koppeling.js";
import { modus, sfx } from "./toestemming.js";
import { omgeving, beleid } from "./omgeving.js";

export const MAPNAAM = "Tijdkompas";
export const KOPIE = "tijdkompas-kopie.json", OVERZICHT = "Tijdkompas-overzicht.txt", LEESMIJ = "LEESMIJ.txt";
const OPSLAG = "tk_schil" + sfx;
/** Nooit in de kopie: geheime links/sleutels, tokens, en afspraken die al in je eigen agenda staan */
export const NIET_MEE = ["feeds", "aiToegang", "agendaLinks", "koppelingen", "bezet", "extern", "reisExtern", "meldingen", "meldingNegeer", "demo", "aiGebruik"];

export const schil = { bezig: false, fout: {}, stand: {} };   // stand[vId] = { map, gecontroleerd, tellers, t }
const luisteraars = new Set();
export const opSchil = (f) => luisteraars.add(f);
const meld = () => luisteraars.forEach(f => { try { f(); } catch {} });
try { Object.assign(schil.stand, JSON.parse(localStorage.getItem(OPSLAG) || "{}")); } catch {}
const bewaarStand = () => { try { localStorage.setItem(OPSLAG, JSON.stringify(schil.stand)); } catch {} };

/** app.js zet hier of alles geladen is (ingelogd: cloud volledig geladen, zonder laadfouten): nooit een halve stand kopiëren */
export const schilHaak = { klaar: () => true };
// v202: in een beheerde omgeving (beleid.eigenOpslag false, bijv. testbv) nooit naar een privé-Drive/OneDrive
export const eigenOpslagMag = () => beleid.eigenOpslag !== false;
export const schilVerbindingen = () => eigenOpslagMag() ? verbindingen().filter(v => heeft(v, "map")) : [];
export const dienstNaam = (v) => v.soort === "ms" ? "OneDrive (Apps › Tijdkompas)" : "Google Drive (map Tijdkompas)";

// ---------- inhoud ----------
function stabiel(x) {
  if (Array.isArray(x)) return "[" + x.map(stabiel).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + stabiel(x[k])).join(",") + "}";
  return JSON.stringify(x ?? null);
}
const vanMij = (o) => !o.eigenaar || isIk(o.eigenaar);

/** De kopie van je eigen gegevens (zonder geheimen en zonder de inhoud van andermans lijsten) */
export function maakKopie(d = opslag.d, nu = new Date()) {
  const eigen = d.overzichten.filter(vanMij), ids = new Set(eigen.map(o => o.id));
  const gegevens = {};
  for (const [k, w] of Object.entries(d)) if (!NIET_MEE.includes(k)) gegevens[k] = w;
  gegevens.overzichten = eigen;
  gegevens.taken = d.taken.filter(x => ids.has(x.overzicht));
  gegevens.projecten = d.projecten.filter(x => ids.has(x.overzicht));
  gegevens.mappen = (d.mappen || []).filter(vanMij);
  gegevens.planning = (d.planning || []).filter(b => !b.overzicht || ids.has(b.overzicht));
  const tellers = { lijsten: eigen.length, taken: gegevens.taken.length, projecten: gegevens.projecten.length, mappen: gegevens.mappen.length, koers: (d.koers || []).length };
  return {
    app: "tijdkompas", soort: "kopie", versie: 1, gemaakt: nu.toISOString(), omgeving: omgeving.id,
    uitleg: "Kopie van je Tijdkompas (alleen je eigen lijsten). Tijdkompas werkt dit bestand zelf bij; zie LEESMIJ.txt.",
    tellers,
    andermansLijsten: d.overzichten.filter(o => !vanMij(o)).map(o => ({ id: o.id, naam: o.naam || "" })),
    gegevens,
  };
}

/** Leesbaar overzicht (lijsten → projecten → open taken), zodat je ook zonder Tijdkompas ziet wat er staat */
export function maakOverzicht(k) {
  const g = k.gegevens, r = [`Tijdkompas — overzicht van ${new Date(k.gemaakt).toLocaleString("nl-NL")}`, "",
    `${k.tellers.lijsten} lijsten, ${k.tellers.projecten} projecten, ${k.tellers.taken} taken. Alles staat ook in ${KOPIE}.`, ""];
  const open = (x) => x.status !== "klaar";
  const regel = (x) => `${x.titel || "(zonder titel)"}${x.deadline ? `  [deadline ${x.deadline}]` : ""}`;
  for (const o of g.overzichten) {
    r.push(`== ${o.naam || "Lijst"} ==`);
    for (const p of g.projecten.filter(p => p.overzicht === o.id && open(p))) {
      r.push(`  ◆ ${regel(p)}`);
      for (const t of g.taken.filter(t => t.project === p.id && open(t))) r.push(`      - ${regel(t)}`);
    }
    for (const t of g.taken.filter(t => t.overzicht === o.id && !t.project && open(t))) r.push(`  - ${regel(t)}`);
    r.push("");
  }
  return r.join("\n");
}

export function leesmij(v) {
  const g = v.soort === "google";
  return `Tijdkompas — deze map is van jou
=================================

Deze map maakte Tijdkompas (https://tijdkompas.nl) in ${g ? "je Google Drive" : "je OneDrive (Apps › Tijdkompas)"}.
Hij is van jou: je kunt hem bekijken, downloaden of weggooien. Gooi je hem weg, dan maakt Tijdkompas hem
bij de volgende keer opnieuw aan (zolang deze koppeling aan staat).

Wat staat erin?
- ${KOPIE}: een volledige kopie van je eigen lijsten, projecten, taken, koers en instellingen.
  Tijdkompas werkt hem regelmatig bij en controleert daarna of hij goed is aangekomen.
- ${OVERZICHT}: hetzelfde als leesbare lijst, voor als je Tijdkompas niet bij de hand hebt.
- tijdkompas-lijsten.json (als je schil-lijsten hebt): alles van die lijsten wat ${g ? "Google Taken" : "To Do"} niet kan
  bewaren (matrix, duur, streefdatum, wie, AI…). Dit bestand is de bron voor die lijsten. Wat bij een botsing werd overschreven,
  staat erin onder "conflicten".
- ${LEESMIJ}: dit bestand.
- tijdkompas-kluis.json (als je de sleutelkluis gebruikt): je koppellinks en API-sleutels, versleuteld (AES-GCM).${g ? "" : `
- tijdkompas-kluissleutel.json: de sleutel van die kluis. LET OP: bij OneDrive kan die alleen in deze map staan. Wie bij je
  OneDrive kan, kan dus ook de kluis openen: de beveiliging is je Microsoft-account. Wil je meer, zet dan in Tijdkompas een extra
  kluiswachtwoord (Instellingen → Agenda's & accounts → Sleutelkluis); dan is dit bestand leeg. Verplaats of wijzig deze bestanden niet.`}

Wat staat er NIET in?
- Geheime links en sleutels (agenda-abonneerlinks, AI-toegang, inloggegevens).
- De inhoud van lijsten van iemand anders die met jou gedeeld zijn (alleen hun naam).

Waar kan Tijdkompas bij?
${g ? "- Alleen bij bestanden die Tijdkompas zelf heeft gemaakt (Google-toestemming 'drive.file'), niet bij je andere bestanden."
    : "- Alleen bij deze app-map (Microsoft-toestemming 'Files.ReadWrite.AppFolder'), niet bij je andere bestanden."}
- Je taken staan in ${g ? "Google Taken" : "Microsoft To Do"} en je ingeplande blokken in ${g ? "Google Agenda" : "Outlook"},
  via de koppelingen in Tijdkompas (Instellingen → Koppelingen).

Toegang intrekken: ${g ? "https://myaccount.google.com/permissions" : "https://myapps.microsoft.com (of account.live.com/consent/Manage)"}
De Tijdkompas-cloud houdt (nog) een eigen kopie als reserve; die wordt pas later en alleen na jouw akkoord opgeruimd.
`;
}

// ---------- Google Drive (drive.file) ----------
const GD = "https://www.googleapis.com/drive/v3/files", GU = "https://www.googleapis.com/upload/drive/v3/files";
const MAPTYPE = "application/vnd.google-apps.folder";
const q = (s) => encodeURIComponent(s);
async function googleMap(v) {
  const st = schil.stand[v.id] || {};
  if (st.map) {
    const m = await api(v, `${GD}/${st.map}?fields=id,trashed`, { weg: true });
    if (m && !m.trashed) return st.map;
  }
  const r = await api(v, `${GD}?q=${q(`name='${MAPNAAM}' and mimeType='${MAPTYPE}' and 'root' in parents and trashed=false`)}&fields=files(id)&orderBy=createdTime&spaces=drive`);
  if (r.files?.[0]) return r.files[0].id;
  const n = await api(v, `${GD}?fields=id`, { method: "POST", body: JSON.stringify({ name: MAPNAAM, mimeType: MAPTYPE, parents: ["root"],
    description: "Je eigen gegevens uit Tijdkompas (zie LEESMIJ.txt)" }) });
  return n.id;
}
// Grote bestanden (> 4 MB) in delen uploaden: Google accepteert in één keer tot 5 MB, OneDrive tot 4 MB.
// Een deel is 3840 KiB: een veelvoud van 256 KiB (Google) én 320 KiB (OneDrive).
export const GROOT = 4 * 1024 * 1024, BROK = 3840 * 1024;
async function delenNaar(plek, bytes, dienst) {
  let antwoord = null;
  for (let a = 0; a < bytes.length; a += BROK) {
    const b = Math.min(a + BROK, bytes.length);
    const x = await fetch(plek, { method: "PUT", body: bytes.slice(a, b), headers: { "Content-Range": `bytes ${a}-${b - 1}/${bytes.length}` } });
    if (x.status === 308 || x.status === 202) continue;            // Google: 308, OneDrive: 202 = volgende deel
    if (!x.ok) throw new Error(`${dienst} ${x.status} bij uploaden in delen`);
    antwoord = await x.json().catch(() => ({}));
  }
  return antwoord || {};
}
async function googleInDelen(v, id, map, naam, tekst, type) {
  const bytes = new TextEncoder().encode(tekst);
  const r = await api(v, id ? `${GU}/${id}?uploadType=resumable&fields=id` : `${GU}?uploadType=resumable&fields=id`, { method: id ? "PATCH" : "POST",
    body: JSON.stringify(id ? {} : { name: naam, parents: [map] }), ruw: true,
    headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": type, "X-Upload-Content-Length": String(bytes.length) } });
  const plek = r.ok && r.headers.get("Location");
  if (!plek) throw new Error(`Google ${r.status}: uploaden in delen kon niet starten`);
  return (await delenNaar(plek, bytes, "Google")).id || id;
}
async function googleZet(v, map, naam, tekst, type) {
  const r = await api(v, `${GD}?q=${q(`name='${naam}' and '${map}' in parents and trashed=false`)}&fields=files(id)&spaces=drive`);
  const id = r.files?.[0]?.id;
  if (tekst.length > GROOT / 4 && new TextEncoder().encode(tekst).length > GROOT) return googleInDelen(v, id, map, naam, tekst, type);
  if (id) { await api(v, `${GU}/${id}?uploadType=media&fields=id`, { method: "PATCH", body: tekst, headers: { "Content-Type": type } }); return id; }
  const grens = "tk" + Math.random().toString(36).slice(2);
  const body = `--${grens}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: naam, parents: [map] })}\r\n` +
               `--${grens}\r\nContent-Type: ${type}\r\n\r\n${tekst}\r\n--${grens}--`;
  return (await api(v, `${GU}?uploadType=multipart&fields=id`, { method: "POST", body, headers: { "Content-Type": `multipart/related; boundary=${grens}` } })).id;
}
const googleLees = (v, id) => api(v, `${GD}/${id}?alt=media`, { tekst: true });

// ---------- OneDrive (Apps › Tijdkompas) ----------
const MG = "https://graph.microsoft.com/v1.0/me/drive/special/approot";
async function msZet(v, naam, tekst, type) {
  if (tekst.length > GROOT / 4 && new TextEncoder().encode(tekst).length > GROOT) {
    const s = await api(v, `${MG}:/${encodeURIComponent(naam)}:/createUploadSession`, { method: "POST", body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace" } }) });
    if (!s?.uploadUrl) throw new Error("OneDrive gaf geen uploadadres");
    return (await delenNaar(s.uploadUrl, new TextEncoder().encode(tekst), "OneDrive")).id || naam;   // uploadUrl: zonder Authorization
  }
  const r = await api(v, `${MG}:/${encodeURIComponent(naam)}:/content`, { method: "PUT", body: tekst, headers: { "Content-Type": type } });
  return r?.id || naam;
}
async function msLees(v, naam) {
  const meta = await api(v, `${MG}:/${encodeURIComponent(naam)}`, { weg: true });
  if (!meta) return null;
  const r = await fetch(meta["@microsoft.graph.downloadUrl"]);
  if (!r.ok) throw new Error("OneDrive " + r.status);
  return r.text();
}

// ---------- algemeen: een bestand in de map van dit account (voor de schil-lijst) ----------
const mapMemo = new Map();   // vId → { id, t }: niet bij elke aanroep de map opnieuw zoeken
async function mapVan(v) {
  const m = mapMemo.get(v.id);
  if (m && Date.now() - m.t < 60e3) return m.id;
  const id = await googleMap(v); (schil.stand[v.id] ||= {}).map = id; bewaarStand();
  mapMemo.set(v.id, { id, t: Date.now() }); return id;
}
/** Schrijft een bestand in de map (Google: map Tijdkompas; OneDrive: Apps › Tijdkompas). Grote bestanden in delen. Geeft het bestand-id. */
export async function schrijfInMap(v, naam, tekst, type = "application/json") {
  return v.soort === "google" ? googleZet(v, await mapVan(v), naam, tekst, type) : msZet(v, naam, tekst, type);
}
/** Leest een bestand uit de map (of null als het er niet is) */
export async function leesUitMap(v, naam) {
  if (v.soort !== "google") return msLees(v, naam);
  const map = await mapVan(v);
  const r = await api(v, `${GD}?q=${q(`name='${naam}' and '${map}' in parents and trashed=false`)}&fields=files(id)&spaces=drive`);
  return r.files?.[0]?.id ? googleLees(v, r.files[0].id) : null;
}

// ---------- kopiëren met controle ----------
/** Schrijft LEESMIJ, overzicht en kopie naar één account en leest de kopie terug ter controle. */
// v212: achter = "-<account>" als een gelinkt account zijn kopie in de hoofdopslag van een ander account zet (eigen bestandsnamen,
// de LEESMIJ en de kopie van dat account blijven ongemoeid)
export const kopieNaam = (achter = "") => achter ? KOPIE.replace(".json", achter + ".json") : KOPIE;
export const overzichtNaam = (achter = "") => achter ? OVERZICHT.replace(".txt", achter + ".txt") : OVERZICHT;
export async function kopieer(v, d = opslag.d, { altijd = false, achter = "" } = {}) {
  const k = maakKopie(d), tekst = JSON.stringify(k);
  const st = (schil.stand[v.id + achter] ||= {});
  // Veel minder taken dan de vorige kopie (bijv. half geladen of iets misgegaan)? Dan de goede kopie niet automatisch overschrijven.
  const voor = (st.tellers?.taken || 0) + (st.tellers?.projecten || 0), na = k.tellers.taken + k.tellers.projecten;
  if (!altijd && voor >= 10 && na < voor / 2) throw new Error(`kopie overgeslagen: ${na} taken/projecten i.p.v. ${voor} bij de vorige kopie. Klopt dat, kies dan 'Nu kopiëren'`);
  let terug;
  if (v.soort === "google") {
    const map = await googleMap(v); st.map = map; (schil.stand[v.id] ||= {}).map = map;
    if (!achter) await googleZet(v, map, LEESMIJ, leesmij(v), "text/plain; charset=UTF-8");
    await googleZet(v, map, overzichtNaam(achter), maakOverzicht(k), "text/plain; charset=UTF-8");
    const id = await googleZet(v, map, kopieNaam(achter), tekst, "application/json");
    terug = await googleLees(v, id);
  } else {
    st.map = "approot";
    if (!achter) await msZet(v, LEESMIJ, leesmij(v), "text/plain");
    await msZet(v, overzichtNaam(achter), maakOverzicht(k), "text/plain");
    await msZet(v, kopieNaam(achter), tekst, "application/json");
    terug = await msLees(v, kopieNaam(achter));
  }
  let goed = false;
  try { goed = stabiel(JSON.parse(terug)) === stabiel(k); } catch {}
  st.t = k.gemaakt; st.tellers = k.tellers; st.gecontroleerd = goed;
  bewaarStand();
  if (!goed) throw new Error("De kopie in je " + dienstNaam(v) + " komt niet overeen met wat Tijdkompas schreef; probeer het opnieuw");
  return st;
}

let loopt = null, laatsteHash = "";
/** Kopie naar alle gekoppelde schil-accounts (niet in demo, niet zonder koppeling). Meerdere aanroepen tegelijk worden er één. */
export function kopieerAlles({ altijd = false } = {}) {
  if (loopt) return loopt;
  if (modus === "demo" || opslag.d.demo || !schilVerbindingen().length || !schilHaak.klaar()) return Promise.resolve();
  const h = stabiel(maakKopie(opslag.d, new Date(0)));
  if (!altijd && h === laatsteHash) return Promise.resolve();
  loopt = (async () => {
    schil.bezig = true; meld();
    try {
      let alles = true;
      for (const v of schilVerbindingen()) {
        try { await kopieer(v, opslag.d, { altijd }); delete schil.fout[v.id]; }
        catch (e) { alles = false; schil.fout[v.id] = e instanceof VerlopenFout ? "verbinding verlopen" : isNetwerkFout(e) ? "even geen verbinding" : e.message || String(e); }
      }
      if (alles) laatsteHash = h;
    } finally { schil.bezig = false; loopt = null; meld(); }
  })();
  return loopt;
}

// ---------- automatisch: na wijzigingen (hooguit eens per 10 minuten) en bij het openen ----------
let timer = null, laatst = 0, gestart = false;
const MIN = 10 * 60e3;
function plan() {
  clearTimeout(timer);
  timer = setTimeout(() => { laatst = Date.now(); kopieerAlles(); }, Math.max(30e3, laatst + MIN - Date.now()));
}
export function startSchil() {
  if (gestart || !schilVerbindingen().length) return;
  gestart = true;
  opslag.luister(() => plan());
  setTimeout(() => { laatst = Date.now(); kopieerAlles(); }, 8e3);   // na het laden van de cloud
}
