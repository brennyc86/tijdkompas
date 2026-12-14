// Tijdkompas — test van de welkomstpagina, Lokaal, Demo en de cookie-/opslagkeuze (v182).
//  1. Lokaal, Demo en je account lopen nooit door elkaar: eigen gegevenssleutel, eigen koppelingen en herstelpunten per modus;
//     Lokaal en Demo laden de inlogdienst niet; Demo schrijft niets in localStorage; Lokaal begint leeg (of met de oude lokale
//     planning van vóór v182, nooit met een kopie van een account) en onthoudt; tijdkompas_v1 blijft ongemoeid.
//     Van Lokaal naar de eerste keer inloggen: niets van Lokaal komt in je account, Lokaal blijft heel.
//  2. Welkomstpagina: niet over de planning van wie hier ingelogd was zolang Firebase het nog niet weet; wel als je niet bent
//     ingelogd of inloggen uit staat; nooit in Lokaal/Demo (daar een balk bovenin).
//  3. Cookies en opslag: aanzetten trekt wat nodig is mee aan, uitzetten zet wat ervan afhangt mee uit (met melding); wat uit staat
//     wordt echt niet bewaard (setItem/indexedDB/caches bewaakt) en wordt opgeruimd; nieuwe bezoeker: alleen noodzakelijk;
//     bestaande gebruiker: alles aan tot hij kiest; elke opslagsleutel in de code hoort bij een onderdeel met uitleg.
//  4. v227: Inloggen met Microsoft (even opvallend als Google, onder Google, boven Lokaal/Demo), via Firebase microsoft.com;
//     zelfde e-mailadres al met Google → duidelijke melding met het adres (ontsmet), venster dicht → uitleg IT-beheerder.
//  5. v228: de route "cookies nodig": inloggen, koppelen, je eigen opslag, herstelpunten … met iets wat uit staat geeft het venster
//     "Dit kan nu niet door je cookie-instellingen" (Annuleren verandert niets); Naar cookie-instellingen → bovenaan "Cookies voor <functie>
//     activeren" zet precies de nodige onderdelen aan en probeert het opnieuw; ook per functie in het gewone scherm. Vaste melding zolang je
//     eigen opslag niet werkt: verschijnt en verdwijnt op het juiste moment, nooit in Demo, Lokaal of testbv; oude keuze (v1) erft koppel.map.
// Draai met:  cd tests && node welkom.mjs     (start zichzelf opnieuw per modus; geen internet nodig)
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROL = process.env.TK_WELKOM_ROL || "";
const fouten = [];
const fout = (x) => { fouten.push(x); };

// ---------- browser nagebootst (opslag met een echt prototype, zodat de bewaking van toestemming.js meedoet) ----------
class Storage {
  constructor(init = {}) { Object.defineProperty(this, "_m", { value: new Map(Object.entries(init)) }); }
  getItem(k) { return this._m.has(String(k)) ? this._m.get(String(k)) : null; }
  setItem(k, v) { this._m.set(String(k), String(v)); }
  removeItem(k) { this._m.delete(String(k)); }
  key(i) { return [...this._m.keys()][i] ?? null; }
  get length() { return this._m.size; }
}
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const accountKopie = { versie: 2, demo: false, overzichten: [{ id: "lAccount", naam: "Werk (account)", eigenaar: "uidIk", leden: ["uidIk"] }], taken: [{ id: "tAcc", type: "taak", overzicht: "lAccount", titel: "Taak-uit-account", status: "open" }], projecten: [] };
const oudLokaal = { versie: 2, demo: false, overzichten: [{ id: "lOud", naam: "Thuis", kleur: "#8a978e" }], taken: [{ id: "tOud", type: "taak", overzicht: "lOud", titel: "Taak-van-voor-v182", status: "open" }], projecten: [] };
const dbs = [], cachesGeopend = [];
async function start({ ls = {}, ss = {}, url = "https://tijdkompas.nl/#vandaag" } = {}) {
  zet("Storage", Storage);
  zet("localStorage", new Storage(ls)); zet("sessionStorage", new Storage(ss));
  zet("indexedDB", { open: (n) => { dbs.push(n); const r = { onsuccess: null, onerror: null }; return r; }, deleteDatabase: (n) => { const r = {}; setTimeout(() => r.onsuccess?.(), 0); return r; }, databases: async () => dbs.map(name => ({ name })) });
  zet("caches", { open: async (n) => { cachesGeopend.push(n); return { match: async () => null, put: async () => {} }; }, keys: async () => [...new Set(cachesGeopend)], delete: async () => true });
  const { window, document } = parseHTML(fs.readFileSync(ROOT + "/index.html", "utf8"));
  for (const [k, v] of Object.entries({ window, document, location: new URL(url), history: { replaceState() {} }, navigator: {},
    matchMedia: () => ({ matches: false }), scrollY: 0, scrollTo() {}, confirm: () => true, alert() {}, prompt: () => "", structuredClone: globalThis.structuredClone,
    HTMLElement: window.HTMLElement, fetch: async () => new Response("nee", { status: 404 }), CSS: { escape: (s) => String(s) } })) zet(k, v);
  window.top = window.self = window;
  globalThis.addEventListener = () => {}; globalThis.setInterval = () => 0;
  window.HTMLElement.prototype.showModal = function () { this.open = true; };
  window.HTMLElement.prototype.close = function () { this.open = false; };
  window.HTMLElement.prototype.scrollIntoView = function () {};
  document.elementsFromPoint = () => [];
  process.on("unhandledRejection", e => { if (!/firebase|gstatic|https:/i.test(String(e?.message || e))) fout("onverwacht: " + (e?.message || e)); });
  console.warn = () => {}; console.error = () => {};
  await import(ROOT + "/js/app.js");
  await new Promise(r => setTimeout(r, 50));
  return { D: await import(ROOT + "/js/data.js"), C: await import(ROOT + "/js/cloud.js"), T: await import(ROOT + "/js/toestemming.js"), W: await import(ROOT + "/js/welkom.js"),
           K: await import(ROOT + "/js/koppeling.js"), S: await import(ROOT + "/js/schil.js"), main: document.querySelector("#main"), document, window };
}
const zichtbaar = (doc) => { const w = doc.querySelector("#welkom"); return !!w && !w.hidden; };
const wacht = (ms = 30) => new Promise(r => setTimeout(r, ms));
const klikOp = async (doc, el, ms = 40) => { if (!el) return false; el.dispatchEvent(new doc.defaultView.Event("click", { bubbles: true })); await wacht(ms); return true; };
const keuzeNu = () => JSON.stringify((JSON.parse(localStorage.getItem("tk_toestemming") || "null") || {}).aan || null);
const vraagOpen = (doc) => !!doc.querySelector("#cookievraag")?.open;
const cookieOpen = (doc) => !!doc.querySelector("#cookiedlg")?.open;
/** v228: de hele route voor één functie. start = klik die de functie probeert; verwacht = de onderdelen die erbij moeten komen.
 *  → { opnieuw } (opnieuw = de knop 'activeren' is geklikt; de aanroeper controleert zelf of het opnieuw geprobeerd werd) */
async function route(doc, naam, start, verwacht, functieNaam) {
  const voor = keuzeNu();
  await start();
  const d = doc.querySelector("#cookievraag");
  if (!vraagOpen(doc)) { fout(`${naam}: geen venster 'Dit kan nu niet door je cookie-instellingen'`); return; }
  if (!/Dit kan nu niet door je cookie-instellingen/.test(d.textContent) || !d.querySelector('[data-ckv="naar"]') || !d.querySelector('[data-ckv="annuleer"]')) fout(`${naam}: venster zonder titel of knoppen`);
  if (functieNaam && !d.textContent.includes(functieNaam)) fout(`${naam}: venster noemt de functie niet (${functieNaam})`);
  // Annuleren: niets veranderd, geen cookie-instellingen
  await klikOp(doc, d.querySelector('.ckknoppen [data-ckv="annuleer"]'));
  if (vraagOpen(doc) || cookieOpen(doc) || keuzeNu() !== voor) fout(`${naam}: Annuleren veranderde iets (${voor} → ${keuzeNu()})`);
  // opnieuw, nu naar de cookie-instellingen
  await start();
  await klikOp(doc, doc.querySelector('#cookievraag [data-ckv="naar"]'));
  const c = doc.querySelector("#cookiedlg");
  if (vraagOpen(doc) || !cookieOpen(doc)) { fout(`${naam}: Naar cookie-instellingen opent het scherm niet`); return; }
  const knop = c.querySelector(".ckroute .ckactiveer");
  if (!knop || (functieNaam && knop.textContent.trim() !== `Cookies voor ${functieNaam} activeren`)) fout(`${naam}: geen knop 'Cookies voor ${functieNaam} activeren' bovenaan (${knop?.textContent})`);
  if (!c.querySelector('[data-ckd="nodig"]') || !c.querySelector('[data-ckd="alles"]')) fout(`${naam}: standaardknoppen weg`);
  if (c.querySelector(".ckroute") && c.querySelector(".ckroute").compareDocumentPosition(c.querySelector(".ckgroep")) & 2) fout(`${naam}: knop staat niet bovenaan`);
  const vooraf = new Set(JSON.parse(voor || "[]"));
  await klikOp(doc, knop, 60);
  const na = new Set(JSON.parse(keuzeNu() || "[]"));
  const erbij = [...na].filter(x => !vooraf.has(x)).sort(), weg = [...vooraf].filter(x => !na.has(x));
  if (JSON.stringify(erbij) !== JSON.stringify([...verwacht].sort()) || weg.length) fout(`${naam}: aangezet ${JSON.stringify(erbij)} (verwacht ${JSON.stringify([...verwacht].sort())}), uit ${JSON.stringify(weg)}`);
  if (cookieOpen(doc)) fout(`${naam}: scherm bleef open na activeren`);
}
const klaar = () => { console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ ok"); process.exit(fouten.length ? 1 : 0); };

if (ROL === "lokaal") {
  // ---------- Lokaal: met de oude lokale planning (wordt gekopieerd) en een (andere) koppeling van het account op dit apparaat ----------
  const { D, C, T, K, main, document } = await start({ ls: { tk_modus: "lokaal", tijdkompas_v1: JSON.stringify(oudLokaal), tk_verbindingen: JSON.stringify([{ id: "google:ik@example.com", soort: "google", email: "ik@example.com" }]) } });
  if (T.modus !== "lokaal" || T.DATASLEUTEL !== "tijdkompas_lokaal" || D.HP_DB !== "tijdkompas_herstel_lokaal") fout(`lokaal: sleutels ${T.DATASLEUTEL} ${D.HP_DB}`);
  if (C.cloud.geladen) fout("lokaal: de inlogdienst werd geladen");
  if (K.verbindingen().length) fout("lokaal: gebruikt de koppelingen van het account op dit apparaat");
  if (!D.opslag.d.taken.some(t => t.titel === "Taak-van-voor-v182")) fout("lokaal: oude lokale planning niet meegenomen");
  D.opslag.d.taken.push({ id: "tNieuw", type: "taak", overzicht: "lOud", titel: "Nieuw-lokaal", status: "open" }); D.bewaar();
  if (!localStorage.getItem("tijdkompas_lokaal").includes("Nieuw-lokaal")) fout("lokaal: niet onthouden");
  if (localStorage.getItem("tijdkompas_v1").includes("Nieuw-lokaal") || JSON.parse(localStorage.getItem("tijdkompas_v1")).taken.length !== 1) fout("lokaal: tijdkompas_v1 is aangepast");
  if (zichtbaar(document)) fout("lokaal: welkomstpagina staat over de planning");
  if (!/Je werkt lokaal in deze browser/.test(main.textContent)) fout("lokaal: geen balk bovenin");
  if (!/eigen Google Drive of OneDrive/.test(main.querySelector(".modusbalk")?.textContent || "") || main.querySelector(".opslagbalk")) fout("lokaal: geen korte uitleg over je eigen opslag, of toch de vaste melding");
  if (!/Lokaal/.test(document.querySelector(".accountTekst")?.textContent || "")) fout("lokaal: accountknop zegt geen Lokaal");
  // bestaande gebruiker (er stond al iets): koppelen mag tot hij kiest; kiest hij alleen noodzakelijk, dan niet meer
  if (K.koppelenUit("google")) fout("lokaal: bestaande gebruiker mag niet meer koppelen vóór zijn keuze");
  T.bewaarKeuze(new Set());
  if (!/cookie-instellingen/.test(K.koppelenUit("google"))) fout("lokaal: koppelen met Google zonder toestemming");
  klaar();
} else if (ROL === "lokaal-leeg") {
  // ---------- Lokaal naast een kopie van een account: begint leeg, neemt niets van het account over ----------
  const { D, C } = await start({ ls: { tk_modus: "lokaal", tijdkompas_v1: JSON.stringify(accountKopie), tk_account: "1" } });
  if (D.opslag.d.taken.length || D.opslag.d.overzichten.length || D.opslag.d.projecten.length) fout("lokaal-leeg: begint niet leeg (account-kopie meegenomen?)");
  if (C.cloud.geladen) fout("lokaal-leeg: inlogdienst geladen");
  klaar();
} else if (ROL === "demo") {
  // ---------- Demo: voorbeelddata, alleen in dit tabblad; geen inlogdienst, geen koppelingen, geen herstelpunten ----------
  const { D, C, T, K, main, document } = await start({ ss: { tk_modus: "demo" }, ls: { tijdkompas_v1: JSON.stringify(accountKopie), tk_account: "1", tk_verbindingen: JSON.stringify([{ id: "google:ik@example.com", soort: "google", email: "ik@example.com" }]) } });
  const voor = JSON.stringify([...Array(localStorage.length)].map((_, i) => [localStorage.key(i), localStorage.getItem(localStorage.key(i))]));
  if (T.modus !== "demo" || !D.opslag.d.demo || !D.opslag.d.taken.length) fout("demo: geen voorbeelddata");
  if (C.cloud.geladen) fout("demo: inlogdienst geladen");
  if (K.verbindingen().length || !/Demo/.test(K.koppelenUit("google"))) fout("demo: koppelingen van het account beschikbaar");
  D.opslag.d.taken.push({ id: "tDemo", type: "taak", overzicht: D.opslag.d.overzichten[0].id, titel: "Demo-wijziging", status: "open" }); D.bewaar();
  if (!sessionStorage.getItem("tijdkompas_demo")?.includes("Demo-wijziging")) fout("demo: wijziging niet in de sessie");
  const na = JSON.stringify([...Array(localStorage.length)].map((_, i) => [localStorage.key(i), localStorage.getItem(localStorage.key(i))]));
  if (na.includes("Demo-wijziging")) fout("demo: wijziging LEKT naar localStorage");
  if (JSON.parse(localStorage.getItem("tijdkompas_v1")).taken.length !== 1) fout("demo: de kopie van het account is aangepast");
  if (zichtbaar(document)) fout("demo: welkomstpagina staat over de demo");
  if (!/Je kijkt naar de demo/.test(main.textContent) || /Begin met lege planner/.test(main.textContent)) fout("demo: balk bovenin klopt niet");
  if (main.querySelector(".opslagbalk")) fout("demo: vaste melding over je eigen opslag");
  if (dbs.some(n => /herstel|firestore|firebase/.test(n))) fout("demo: database geopend: " + dbs);
  klaar();
} else if (ROL === "bestaand") {
  // ---------- bestaande ingelogde gebruiker: niets verandert ----------
  const { C, T, W, D, document } = await start({ ls: { tijdkompas_v1: JSON.stringify(accountKopie), tk_account: "1", tk_thema: '"donker"' } });
  if (T.modus !== "cloud" || D.opslag.d.taken[0]?.titel !== "Taak-uit-account") fout("bestaand: kopie van het account niet geladen");
  if (!T.toestemming.voorlopig || !T.mag("inlog.sessie") || !T.mag("koppel.google") || !T.mag("voorkeur.weergave")) fout("bestaand: niet alles aan tot de keuze");
  if (!C.cloud.geladen) fout("bestaand: inlogdienst niet gestart");
  if (zichtbaar(document)) fout("bestaand: welkomstpagina terwijl Firebase nog niet weet of je bent ingelogd");
  if (!document.querySelector("#cookiebalk") || !/zoals je gewend was/.test(document.querySelector("#cookiebalk").textContent)) fout("bestaand: geen cookievraag");
  // Firebase: ingelogd → geen welkom, tk_account blijft; daarna uitgelogd → welkom
  let cb; await C.cloudStart({ A: { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} }, F: { doc: () => ({}), getDocFromServer: async () => ({ exists: () => true, data: () => ({}) }), getDoc: async () => ({ exists: () => true, data: () => ({}) }), onSnapshot: () => () => {}, collection: () => ({}), query: () => ({}), where: () => ({}) }, db: {}, auth: {} });
  await cb({ uid: "uidIk", email: "ik@example.com", displayName: "Ik", emailVerified: true, providerData: [] }).catch(() => {});
  await new Promise(r => setTimeout(r, 30));
  if (zichtbaar(document) || W.welkomNodig()) fout("bestaand: welkomstpagina terwijl je bent ingelogd");
  if (localStorage.getItem("tk_account") !== "1") fout("bestaand: tk_account weg");
  await cb(null); await new Promise(r => setTimeout(r, 30));
  if (!zichtbaar(document)) fout("bestaand: geen welkomstpagina na uitloggen");
  if (localStorage.getItem("tk_account")) fout("bestaand: tk_account blijft na uitloggen");
  klaar();
} else if (ROL === "na-lokaal") {
  // ---------- van Lokaal naar inloggen (eerste keer): niets van Lokaal gaat mee naar het account, en Lokaal blijft heel ----------
  const lokaal = JSON.stringify({ ...oudLokaal, taken: [{ id: "tL", type: "taak", overzicht: "lOud", titel: "Alleen-lokaal", status: "open" }] });
  const { C, D, T, document } = await start({ ls: { tijdkompas_lokaal: lokaal, tk_toestemming: JSON.stringify({ v: 1, aan: ["inlog.google", "inlog.sessie", "inlog.account", "sync.kopie", "sync.firestore"] }) }, ss: { tk_naInlog: "1" } });
  if (T.modus !== "cloud" || JSON.stringify(D.opslag.d).includes("Alleen-lokaal")) fout("na-lokaal: lokale planning in het geheugen van de account-modus");
  if (!D.opslag.d.demo) fout("na-lokaal: geen voorbeelddata onder de welkomstpagina (dan zou de eerste keer inloggen aanbieden ze mee te nemen)");
  if (!/Klik op Inloggen met Google/.test(document.querySelector("#welkom")?.textContent || "")) fout("na-lokaal: geen aanwijzing om in te loggen");
  let cb; const geschreven = [];
  const F = { doc: (db, ...p) => ({ path: p.join("/") }), getDocFromServer: async () => ({ exists: () => false, data: () => ({}) }), getDoc: async () => ({ exists: () => false, data: () => ({}) }),
    onSnapshot: () => () => {}, collection: () => ({}), query: () => ({}), where: () => ({}), arrayUnion: (...x) => x, deleteField: () => null,
    writeBatch: () => ({ set: (r, o) => geschreven.push(JSON.stringify(o)), delete() {}, update: (r, o) => geschreven.push(JSON.stringify(o)), commit: async () => {} }), setDoc: async (r, o) => geschreven.push(JSON.stringify(o)) };
  await C.cloudStart({ A: { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} }, F, db: {}, auth: {} });
  await cb({ uid: "uidNieuw", email: "nieuw@example.com", displayName: "Nieuw", emailVerified: true, providerData: [] }).catch(() => {});
  await new Promise(r => setTimeout(r, 50));
  if (!geschreven.length) fout("na-lokaal: eerste keer inloggen schreef niets (test bootst het niet goed na)");
  if (geschreven.some(x => x.includes("Alleen-lokaal") || x.includes("Taak-van-voor"))) fout("na-lokaal: LOKALE GEGEVENS NAAR HET ACCOUNT GESCHREVEN");
  await cb(null); await new Promise(r => setTimeout(r, 30));
  if (localStorage.getItem("tijdkompas_lokaal") !== lokaal) fout("na-lokaal: lokale planning veranderd door in- en uitloggen");
  klaar();
} else if (ROL === "microsoft") {
  // ---------- v227: Inloggen met Microsoft op de welkomstpagina: even groot als Google, via Firebase microsoft.com, duidelijke meldingen ----------
  const { C, T, W, document } = await start({ ls: { tk_toestemming: JSON.stringify({ v: 1, aan: ["inlog.google", "inlog.sessie", "inlog.account", "sync.kopie", "sync.firestore"] }) } });
  const g = document.querySelector('[data-welkom="google"]'), m = document.querySelector('[data-welkom="microsoft"]');
  if (!zichtbaar(document) || !g || !m) fout("microsoft: welkomstpagina zonder Google- of Microsoft-knop");
  else {
    if (!/Inloggen met Microsoft/.test(m.textContent) || !m.querySelector("svg")) fout("microsoft: knop zonder tekst of logo");
    for (const k of ["knop", "prim", "welkomgoogle"]) if (!m.classList.contains(k)) fout("microsoft: knop niet even opvallend als Google (mist " + k + ")");
    if (g.compareDocumentPosition(m) & 2) fout("microsoft: knop staat niet onder Google");
    const keuze = document.querySelector('[data-welkom="lokaal"]');
    if (!keuze || !(m.compareDocumentPosition(keuze) & 4)) fout("microsoft: Lokaal/Demo staan niet onder de inlogknoppen");
    if (m.disabled) fout("microsoft: knop uit terwijl inloggen mag");
  }
  // Firebase nagebootst: welke aanbieder, en wat Firebase teruggeeft
  const aanbieders = []; let antwoord = null;
  class OAuthProvider { constructor(id) { this.providerId = id; } setCustomParameters(p) { this.p = p; } }
  class GoogleAuthProvider extends OAuthProvider { constructor() { super("google.com"); } }
  let cb;
  await C.cloudStart({ A: { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {}, GoogleAuthProvider, OAuthProvider,
    signInWithPopup: async (auth, p) => { aanbieders.push(p.providerId + ":" + (p.p?.prompt || "")); if (antwoord) throw antwoord; return { user: {} }; } },
    F: { doc: () => ({}), getDocFromServer: async () => ({ exists: () => true, data: () => ({}) }), getDoc: async () => ({ exists: () => true, data: () => ({}) }), onSnapshot: () => () => {}, collection: () => ({}), query: () => ({}), where: () => ({}) }, db: {}, auth: {} });
  const klik = async (w) => { document.querySelector(`[data-welkom="${w}"]`)?.dispatchEvent(new window.Event("click", { bubbles: true })); await new Promise(r => setTimeout(r, 30)); };
  const tekst = () => document.querySelector("#welkom .welkommelding")?.innerHTML || "";
  // 1. zelfde e-mailadres al met Google: uitleg met het adres, wijst naar Google, niets aangemaakt
  antwoord = Object.assign(new Error("Firebase: Error (auth/account-exists-with-different-credential)."), { code: "auth/account-exists-with-different-credential", customData: { email: "Ik@Example.com" } });
  await klik("microsoft");
  if (aanbieders[0] !== "microsoft.com:select_account") fout("microsoft: niet via Firebase microsoft.com (" + aanbieders[0] + ")");
  if (!/ik@example\.com/.test(tekst()) || !/Inloggen met Google/.test(tekst()) || !/niets aangemaakt of veranderd/.test(tekst())) fout("microsoft: geen duidelijke melding bij account-exists: " + tekst());
  if (/auth\/|Firebase:/.test(tekst())) fout("microsoft: technische foutcode in de melding");
  // ontsmet: een e-mailadres met HTML erin komt er niet als HTML in
  antwoord = Object.assign(new Error("x"), { code: "auth/account-exists-with-different-credential", customData: { email: "<img src=x onerror=alert(1)>@x.nl" } });
  await klik("microsoft");
  if (document.querySelector("#welkom .welkommelding img")) fout("microsoft: e-mailadres niet ontsmet");
  // 2. venster dicht (bijv. 'Goedkeuring van beheerder vereist' bij een werkaccount): uitleg over de IT-beheerder
  antwoord = Object.assign(new Error("x"), { code: "auth/popup-closed-by-user" });
  await klik("microsoft");
  if (!/afgebroken/.test(tekst()) || !/beheerder/.test(tekst())) fout("microsoft: geen uitleg bij afgebroken (werkaccount): " + tekst());
  // 3. Google blijft Google, met de oude teksten
  await klik("google");
  if (aanbieders.at(-1) !== "google.com:select_account") fout("microsoft: Google-knop gebruikt " + aanbieders.at(-1));
  if (!/afgebroken/.test(tekst()) || /beheerder/.test(tekst())) fout("microsoft: Google-melding veranderd: " + tekst());
  // 4. gelukt: welkomstpagina weg zodra Firebase de inlog meldt
  antwoord = null; await klik("microsoft");
  await cb({ uid: "uidMs", email: "ik@outlook.com", displayName: "Ik", emailVerified: false, providerData: [{ providerId: "microsoft.com", email: "ik@outlook.com" }] }).catch(() => {});
  await new Promise(r => setTimeout(r, 30));
  if (zichtbaar(document) || C.cloud.gebruiker?.aanbieders?.[0]?.soort !== "microsoft") fout("microsoft: na inloggen nog welkomstpagina of verkeerde aanbieder");
  // 5. v228: inloggen uit (cookies): de knop blijft aan, maar geeft het venster "Dit kan nu niet …"; Annuleren doet niets; activeren zet
  //    precies aan wat inloggen nodig heeft en opent daarna (opnieuw) het inlogvenster van Microsoft
  await cb(null); await new Promise(r => setTimeout(r, 30));
  await W.slaOp(new Set()); W.toonWelkom();
  if (document.querySelector('[data-welkom="microsoft"]')?.disabled || !/Inloggen staat uit/.test(document.querySelector("#welkom").textContent)) fout("microsoft: knop uit of geen uitleg terwijl inloggen uit staat");
  const pogingen = aanbieders.length;
  await route(document, "microsoft-cookies", () => klik("microsoft"), ["inlog.google", "inlog.sessie", "sync.firestore", "sync.kopie"], "inloggen met Microsoft");
  await new Promise(r => setTimeout(r, 60));
  if (aanbieders.length !== pogingen + 1 || aanbieders.at(-1) !== "microsoft.com:select_account") fout(`microsoft: na activeren niet opnieuw ingelogd met Microsoft (${aanbieders.slice(pogingen)})`);
  if (!T.mag("inlog.sessie") || T.mag("inlog.mail") || T.mag("koppel.google") || T.mag("voorkeur.weergave")) fout("microsoft: activeren zette te veel of te weinig aan");
  klaar();
} else if (ROL === "opslag" || ROL === "opslag-testbv") {
  // ---------- v228: vaste melding zolang je eigen opslag niet werkt (en nooit in een beheerde omgeving) ----------
  const bv = ROL === "opslag-testbv";
  const { C, T, W, S, main, document } = await start({ ls: { tijdkompas_v1: JSON.stringify(accountKopie), tk_account: "1" }, url: bv ? "https://testbv.tijdkompas.nl/#vandaag" : "https://tijdkompas.nl/#vandaag" });
  const balk = () => main.querySelector(".opslagbalk");
  if (balk()) fout("opslag: melding vóórdat je bent ingelogd");
  let cb; await C.cloudStart({ A: { onAuthStateChanged: (a, f) => (cb = f), signOut: async () => {} }, F: { doc: () => ({}), getDocFromServer: async () => ({ exists: () => true, data: () => ({}) }), getDoc: async () => ({ exists: () => true, data: () => ({}) }), onSnapshot: () => () => {}, collection: () => ({}), query: () => ({}), where: () => ({}) }, db: {}, auth: {} });
  await cb({ uid: "uidIk", email: "ik@outlook.com", displayName: "Ik", emailVerified: true, providerData: [{ providerId: "microsoft.com", email: "ik@outlook.com" }] }).catch(() => {});
  await wacht(40);
  const herteken = async () => { location.hash = location.hash === "#vandaag" ? "#taken" : "#vandaag"; document.defaultView.dispatchEvent?.(new document.defaultView.Event("hashchange")); await wacht(); };
  if (bv) {
    if (balk()) fout("testbv: vaste melding in een beheerde omgeving");
    klaar();
  }
  // 1. ingelogd met Microsoft, geen map: melding met uitleg, knop die het meteen start (OneDrive) en Instellen
  if (!balk()) fout("opslag: geen melding terwijl er geen map is");
  else {
    const t = balk().textContent;
    if (!/Nog niet alles wordt in je eigen opslag bewaard/.test(t) || !/OneDrive is nog niet gekoppeld/.test(t) || !/privacy en controleerbaarheid/.test(t) || !/eigen Google Drive of OneDrive/.test(t)) fout("opslag: tekst klopt niet: " + t);
    const k = balk().querySelector('[data-actie="opslagKoppel"]');
    if (k?.dataset.soort !== "ms" || k.dataset.email !== "ik@outlook.com" || !/OneDrive koppelen/.test(k.textContent)) fout("opslag: geen knop 'OneDrive koppelen' voor dit account");
    if (!balk().querySelector('[data-actie="naarEigenOpslag"]')) fout("opslag: geen knop Instellen");
    if (main.firstElementChild !== balk()) fout("opslag: melding staat niet bovenin");
  }
  if (/OneDrive-map/.test(main.textContent)) fout("opslag: welkomstmelding vraagt ook nog om de map (dubbel)");
  // 2. Instellen → Instellingen → Agenda's & accounts → Je eigen opslag, met een knop die het meteen start
  await klikOp(document, balk()?.querySelector('[data-actie="naarEigenOpslag"]'), 120);
  if (location.hash !== "#instellingen") fout("opslag: Instellen gaat niet naar Instellingen (" + location.hash + ")");
  document.defaultView.dispatchEvent(new document.defaultView.Event("hashchange")); await wacht();   // linkedom: hashchange zelf sturen
  const kop = main.querySelector("#eigenOpslag");
  if (!kop) fout("opslag: Instellen gaat niet naar Je eigen opslag");
  if (!main.querySelector('.opslagnieuw [data-actie="opslagKoppel"][data-soort="ms"]')) fout("opslag: in Je eigen opslag geen knop 'OneDrive koppelen'");
  // 3. v230: map aan maar nog niet bevestigd → 'wordt aangemaakt'; mislukt → de fout van Microsoft en 'Opnieuw proberen'; bevestigd → weg
  localStorage.setItem("tk_verbindingen", JSON.stringify([{ id: "ms:ik@outlook.com", soort: "ms", email: "ik@outlook.com", doelen: ["agenda", "taken"] }]));
  localStorage.setItem("tk_schilacc", JSON.stringify(["ms:ik@outlook.com"]));
  delete S.schil.stand["ms:ik@outlook.com"]; await herteken();
  if (balk()?.dataset.opslag !== "bezig" || !/wordt aangemaakt/.test(balk().textContent)) fout("opslag: map aan maar nog niet aangemaakt → geen 'wordt aangemaakt' (" + balk()?.dataset.opslag + ")");
  S.schil.fout["ms:ik@outlook.com"] = "Microsoft 403: {\"error\":{\"code\":\"accessDenied\"}}"; await herteken();
  if (balk()?.dataset.opslag !== "mislukt" || !/kon niet worden aangemaakt/.test(balk().textContent) || !/accessDenied/.test(balk().textContent) || !balk().querySelector('[data-actie="opslagKlaar"][data-verbid="ms:ik@outlook.com"]'))
    fout("opslag: mislukte map zonder de fout van Microsoft of zonder 'Opnieuw proberen' (" + balk()?.dataset.opslag + ")");
  S.schil.fout["ms:ik@outlook.com"] = "even geen verbinding"; await herteken();
  if (balk()?.dataset.opslag !== "bezig") fout("opslag: even geen verbinding telt als mislukt");
  delete S.schil.fout["ms:ik@outlook.com"];
  // map werkt (LEESMIJ.txt geschreven en teruggelezen) → melding weg (vanzelf, op elke pagina)
  S.schil.stand["ms:ik@outlook.com"] = { klaar: Date.now(), map: "approot", web: "https://onedrive.live.com/?id=X" };
  await herteken();
  if (balk()) fout("opslag: melding blijft terwijl de map werkt (" + balk().dataset.opslag + ")");
  // 4. toestemming ontbreekt → melding met 'Toestemming geven'; weer goed → weg
  S.schil.toestemming["ms:ik@outlook.com"] = "map"; await herteken();
  if (balk()?.dataset.opslag !== "toestemming" || !balk().querySelector('[data-actie="schilToestemming"]')) fout("opslag: geen melding bij ontbrekende toestemming");
  delete S.schil.toestemming["ms:ik@outlook.com"]; await herteken();
  if (balk()) fout("opslag: melding blijft na toestemming");
  // 5. verbinding verlopen → 'Opnieuw verbinden'
  S.schil.fout["ms:ik@outlook.com"] = "verbinding verlopen"; await herteken();
  if (balk()?.dataset.opslag !== "verlopen" || !balk().querySelector('[data-actie="vernieuw"]')) fout("opslag: geen melding bij een verlopen verbinding");
  delete S.schil.fout["ms:ik@outlook.com"]; await herteken();
  if (balk()) fout("opslag: melding blijft na opnieuw verbinden");
  // 6. cookies voor je eigen opslag uit → melding; de knop geeft het venster; Annuleren niets; activeren zet alleen 'Je eigen opslag' aan
  await W.slaOp(new Set([...T.alles()].filter(x => x !== "koppel.map"))); await herteken();
  if (localStorage.getItem("tk_schilacc")) fout("opslag: uitgezette opslag niet opgeruimd");
  if (balk()?.dataset.opslag !== "cookies" || !/cookie-instellingen/.test(balk().textContent)) fout("opslag: geen melding over de cookie-instellingen (" + balk()?.dataset.opslag + ")");
  await route(document, "opslag-cookies", () => klikOp(document, balk()?.querySelector('[data-actie="opslagKoppel"]')), ["koppel.map"], "OneDrive");
  await herteken();
  if (balk()?.dataset.opslag !== "nooit") fout("opslag: na activeren niet terug naar 'nog niet gekoppeld' (" + balk()?.dataset.opslag + ")");
  // de app probeert opnieuw te koppelen (MSAL laadt hier niet: na hooguit 4 s de bekende melding 'klik nog een keer')
  await wacht(4300);
  if (!/Microsoft wordt nog geladen/.test(document.querySelector("#toast")?.textContent || "")) fout("opslag: na activeren niet opnieuw geprobeerd te koppelen: " + document.querySelector("#toast")?.textContent);
  // 7. uitgelogd → geen melding
  await cb(null); await wacht(40); await herteken();
  if (balk()) fout("opslag: melding na uitloggen");
  klaar();
} else if (ROL === "cookieroute") {
  // ---------- v228: elke functie die cookies nodig heeft: venster, Annuleren, precies de juiste onderdelen aan (Lokaal: geen inlog nodig) ----------
  const { T, W, main, document } = await start({ ls: { tk_modus: "lokaal", tk_toestemming: JSON.stringify({ v: 2, aan: [] }) } });
  const naarTab = async (tab) => { location.hash = "#instellingen"; document.defaultView.dispatchEvent?.(new document.defaultView.Event("hashchange")); await wacht();
    await klikOp(document, main.querySelector(`[data-actie="instTab"] [data-w="${tab}"]`)); };
  const nul = async () => { await W.slaOp(new Set()); };
  await naarTab("koppelingen");
  await route(document, "koppel-google", () => klikOp(document, main.querySelector('[data-actie="koppelGoogle"][data-w="agenda+taken"]')), ["koppel.google", "koppel.verbindingen"], "Google Agenda en Google Taken");
  await nul(); await naarTab("koppelingen");
  await route(document, "koppel-microsoft", () => klikOp(document, main.querySelector('[data-actie="koppelMs"][data-w="agenda+taken"]')), ["koppel.microsoft", "koppel.verbindingen"], "Outlook en To Do");
  await nul(); await naarTab("koppelingen");
  await route(document, "schijf-google", () => klikOp(document, main.querySelector('[data-actie="koppelGoogle"][data-w="schijf"]')), ["koppel.google", "koppel.schijf", "koppel.verbindingen"], "lijsten in je Google Drive");
  await nul(); await naarTab("koppelingen");
  await route(document, "opslag-google", () => klikOp(document, main.querySelector('[data-actie="opslagKoppel"][data-soort="google"]')), ["koppel.google", "koppel.map", "koppel.verbindingen"], "Google Drive");
  await nul(); await naarTab("overig");
  if (!/Herstelpunten staan uit in je cookie-instellingen/.test(main.textContent)) fout("cookieroute: geen uitleg dat herstelpunten uit staan");
  await route(document, "herstelpunten", () => klikOp(document, main.querySelector('[data-actie="cookieFunctie"][data-w="herstelpunten"]')), ["herstel.punten"], "herstelpunten");
  // het gewone scherm: per functie een knop; die zet precies die onderdelen aan en het scherm blijft open
  await nul(); W.cookieVenster();
  const c = document.querySelector("#cookiedlg");
  if (c.querySelector(".ckroute")) fout("cookieroute: gewoon scherm toont een route-knop");
  for (const f of ["inlog-google", "inlog-microsoft", "opslag-google", "opslag-microsoft", "koppel-google", "koppel-microsoft", "herstelpunten"])
    if (!c.querySelector(`.ckfuncties [data-ckd="functie"][data-f="${f}"]`)) fout("cookieroute: in het gewone scherm geen knop voor " + f);
  await klikOp(document, c.querySelector('.ckfuncties [data-f="opslag-microsoft"]'), 60);
  const aan = JSON.parse(keuzeNu()).sort();
  if (JSON.stringify(aan) !== JSON.stringify(["koppel.map", "koppel.microsoft", "koppel.verbindingen"])) fout("cookieroute: knop OneDrive zette aan: " + aan);
  if (!cookieOpen(document) || !/✓ OneDrive/.test(document.querySelector("#cookiedlg .ckfuncties").textContent)) fout("cookieroute: gewoon scherm dicht of geen ✓ na activeren");
  // venster sluiten zonder iets = niets veranderd, niets opnieuw
  await klikOp(document, document.querySelector('#cookiedlg [data-ckd="sluit"]'));
  if (cookieOpen(document) || JSON.stringify(JSON.parse(keuzeNu()).sort()) !== JSON.stringify(aan)) fout("cookieroute: sluiten veranderde iets");
  // mag het al, dan geen venster
  if (!W.vraagCookies("opslag-microsoft") || vraagOpen(document)) fout("cookieroute: venster terwijl het al mag");
  klaar();
} else if (ROL === "erf") {
  // ---------- v228: keuze van vóór koppel.map (v1): erft van Voorkeuren als koppelingen ook aan stonden ----------
  const geval = process.env.TK_ERF;
  const aan = { a: ["voorkeur.weergave", "koppel.verbindingen", "koppel.google"], b: ["koppel.verbindingen", "koppel.google"], c: ["voorkeur.weergave"] }[geval];
  const v = geval === "d" ? 2 : 1;
  const { T } = await start({ ls: { tk_modus: "lokaal", tk_toestemming: JSON.stringify({ v, aan: geval === "d" ? ["voorkeur.weergave", "koppel.verbindingen"] : aan }) } });
  const moet = geval === "a";
  if (T.mag("koppel.map") !== moet) fout(`erf ${geval}: koppel.map ${T.mag("koppel.map")} (verwacht ${moet})`);
  if (T.itemVanSleutel("tk_schilacc") !== "koppel.map" || T.itemVanSleutel("tk_schil_lokaal") !== "koppel.map" || T.itemVanSleutel("tk_schillijst") !== "koppel.map") fout("erf: sleutels van je eigen opslag niet bij koppel.map");
  klaar();
} else if (ROL === "nieuw") {
  // ---------- nieuwe bezoeker: welkomstpagina, alleen noodzakelijk, niets van de inlogdienst tot hij kiest ----------
  const { C, T, W, D, document } = await start();
  if (T.toestemming.gekozen || T.toestemming.voorlopig || T.mag("inlog.sessie") || T.mag("voorkeur.weergave")) fout("nieuw: optionele opslag aan zonder keuze");
  if (C.cloud.geladen) fout("nieuw: inlogdienst geladen zonder keuze");
  if (!zichtbaar(document) || !document.querySelector('[data-welkom="google"]') || !document.querySelector('[data-welkom="lokaal"]') || !document.querySelector('[data-welkom="demo"]')) fout("nieuw: welkomstpagina (Google, Lokaal, Demo) ontbreekt");
  if (document.querySelector('[data-welkom="google"]')?.disabled) fout("nieuw: Google-knop uit voordat er gekozen is");
  // bewaking: wat uit staat wordt niet bewaard, noodzakelijk wel
  localStorage.setItem("tk_thema", '"licht"'); localStorage.setItem("tk_verbindingen", "[]"); localStorage.setItem("tijdkompas_v1", "{}"); localStorage.setItem("tk_modus", "lokaal"); localStorage.removeItem("tk_modus");
  sessionStorage.setItem("msal.x", "1"); sessionStorage.setItem("tijdkompas_demo", "{}");
  if (localStorage.getItem("tk_thema") || localStorage.getItem("tk_verbindingen") || localStorage.getItem("tijdkompas_v1") || sessionStorage.getItem("msal.x")) fout("nieuw: uitgezette opslag toch bewaard");
  if (!sessionStorage.getItem("tijdkompas_demo")) fout("nieuw: noodzakelijke opslag geweigerd");
  let fout1 = null; const r = indexedDB.open("tijdkompas_herstel", 1); await new Promise(ok => { r.onerror = (e) => { fout1 = e; ok(); }; r.onsuccess = ok; setTimeout(ok, 50); });
  if (!fout1) fout("nieuw: herstelpunten-database geopend zonder toestemming");
  if (await caches.open("tk-prijzen").then(() => true, () => false)) fout("nieuw: prijzen-cache geopend zonder toestemming");
  if (!await caches.open("tijdkompas-v182").then(() => true, () => false)) fout("nieuw: app-cache geweigerd");
  // voorkeuren uit: de app onthoudt ze in het geheugen van dit tabblad (tab wisselen werkt nog)
  location.hash = "#instellingen"; D.bewaar();
  const tabKnop = document.querySelector('[data-actie="instTab"] [data-w="overig"]');
  if (!tabKnop) fout("nieuw: tabblad Overig niet gevonden");
  tabKnop?.dispatchEvent(new window.Event("click", { bubbles: true }));
  if (!/Hoe je Tijdkompas gebruikt/.test(document.querySelector("#main").textContent)) fout("nieuw: tabblad wisselen werkt niet zonder voorkeuren-opslag");
  if (localStorage.getItem("tk_instTab")) fout("nieuw: tabblad toch bewaard");
  // alles toestaan → inloggen start; daarna alleen noodzakelijk → opgeruimd, welkom zegt dat inloggen uit staat
  await W.slaOp(T.alles()); await new Promise(r => setTimeout(r, 30));
  if (!T.toestemming.gekozen || !T.mag("inlog.sessie") || !C.cloud.geladen) fout("nieuw: na 'alles toestaan' geen inlogdienst");
  localStorage.setItem("tk_thema", '"licht"'); localStorage.setItem("tk_routes_v1", "{}"); localStorage.setItem("tijdkompas_lokaal", "{}");
  if (localStorage.getItem("tk_thema") !== '"licht"') fout("nieuw: voorkeur niet bewaard terwijl het mag");
  await W.slaOp(new Set());
  if (localStorage.getItem("tk_thema") || localStorage.getItem("tk_routes_v1")) fout("nieuw: uitgezette opslag niet opgeruimd");
  if (!localStorage.getItem("tijdkompas_lokaal") || !localStorage.getItem("tk_toestemming")) fout("nieuw: noodzakelijke opslag opgeruimd");
  W.toonWelkom();
  // v228: geen uitgeschakelde knop meer, maar het venster "Dit kan nu niet door je cookie-instellingen" (Annuleren: niets veranderd)
  if (document.querySelector('[data-welkom="google"]')?.disabled || !/Inloggen staat uit/.test(document.querySelector("#welkom").textContent)) fout("nieuw: Google-knop uit of geen uitleg terwijl inloggen uit staat");
  const voorKlik = keuzeNu();
  await klikOp(document, document.querySelector('#welkom [data-welkom="google"]'));
  if (!vraagOpen(document) || !/Dit kan nu niet door je cookie-instellingen/.test(document.querySelector("#cookievraag").textContent) || !/inloggen met Google/.test(document.querySelector("#cookievraag").textContent)) fout("nieuw: geen venster bij inloggen met Google terwijl het uit staat");
  if (C.cloud.gebruiker || keuzeNu() !== voorKlik) fout("nieuw: inloggen ging toch door of de keuze veranderde");
  await klikOp(document, document.querySelector('#cookievraag .ckknoppen [data-ckv="annuleer"]'));
  if (vraagOpen(document) || keuzeNu() !== voorKlik) fout("nieuw: Annuleren veranderde iets");
  // cookievenster: groepen met uitleg en elk onderdeel met wat het doet
  W.cookieVenster();
  const dlg = document.querySelector("#cookiedlg");
  for (const g of T.GROEPEN) if (!dlg.querySelector(`[data-ckgroep="${g.id}"]`)) fout("nieuw: groep ontbreekt in het venster: " + g.id);
  if (!dlg.querySelector('[data-ckgroep="nodig"]').disabled) fout("nieuw: noodzakelijk is uit te zetten");
  const inlog = dlg.querySelector('[data-ckitem="inlog.account"]'); inlog.checked = true; inlog.dispatchEvent(new window.Event("change", { bubbles: true }));
  if (!/Ook aangezet: Kopie van je account-planning \(nodig voor Ingelogd blijven\)/.test(document.querySelector("#cookiedlg").textContent)) fout("nieuw: geen melding bij meegaand aanzetten");
  const sync = document.querySelector('#cookiedlg [data-ckgroep="sync"]'); sync.checked = false; sync.dispatchEvent(new window.Event("change", { bubbles: true }));
  const tekst = document.querySelector("#cookiedlg").textContent;
  if (!/Ook uitgezet: Ingelogd blijven/.test(tekst) || !/Ook uitgezet: Je was hier ingelogd/.test(tekst)) fout("nieuw: geen melding bij meegaand uitzetten");
  if (document.querySelector('#cookiedlg [data-ckitem="inlog.sessie"]').checked) fout("nieuw: afhankelijk onderdeel bleef aan");
  klaar();
} else {
  // ---------- hoofdproces: zuivere functies + de rollen hierboven elk in een eigen proces ----------
  zet("Storage", Storage); zet("localStorage", new Storage()); zet("sessionStorage", new Storage());
  const T = await import(ROOT + "/js/toestemming.js");
  // afhankelijkheden
  let r = T.pasToe(new Set(), ["inlog.account"], true);
  for (const id of ["inlog.account", "inlog.sessie", "inlog.google", "sync.kopie", "sync.firestore"]) if (!r.aan.has(id)) fout(`aanzetten trekt ${id} niet mee`);
  if (r.mee.length !== 4 || r.mee.some(m => !m.aan || !m.door)) fout(`meldingen bij aanzetten: ${JSON.stringify(r.mee)}`);
  r = T.pasToe(T.alles(), ["sync.firestore"], false);
  for (const id of ["inlog.sessie", "inlog.account", "inlog.mail", "inlog.koppel"]) if (r.aan.has(id)) fout(`uitzetten zet ${id} niet mee uit`);
  if (!r.aan.has("inlog.google") || !r.aan.has("sync.kopie")) fout("uitzetten zet te veel uit");
  r = T.pasToe(T.alles(), ["koppel.verbindingen"], false);
  if (["koppel.google", "koppel.microsoft", "koppel.schijf"].some(id => r.aan.has(id))) fout("koppelingen uit laat Google/Microsoft/schijf aan");
  if (T.pasToe(new Set(), ["nodig.keuze"], false).mee.length) fout("noodzakelijk is uit te zetten");
  // elke opslagsleutel in de code hoort bij een onderdeel met uitleg
  const code = fs.readdirSync(ROOT + "/js").filter(f => f.endsWith(".js")).map(f => fs.readFileSync(ROOT + "/js/" + f, "utf8")).join("\n");
  const sleutels = new Set([...code.matchAll(/["'`]((?:tk_|tk-|tijdkompas_)[A-Za-z0-9_-]*)["'`]/g)].map(m => m[1]).filter(k => !/^tijdkompas_(herstel|v\d+$)/.test(k) || k === "tijdkompas_v1"));
  for (const k of sleutels) if (!T.itemVanSleutel(k) && !T.itemVanDb(k) && !T.itemVanCache(k)) fout(`opslagsleutel zonder uitleg in cookies en opslag: ${k}`);
  for (const i of T.ITEMS) if (!i.naam || !i.wat || i.wat.length < 30 || !i.waar || !T.GROEPEN.some(g => g.id === i.groep)) fout(`onderdeel zonder concrete uitleg: ${i.id}`);
  for (const i of T.ITEMS) for (const v of i.vereist || []) if (!T.ITEMS.some(x => x.id === v)) fout(`${i.id} vereist onbekend ${v}`);
  // per modus eigen sleutels
  for (const [k, id] of [["tk_verbindingen_lokaal", "koppel.verbindingen"], ["tk_schijf_lokaal", "koppel.schijf"], ["tijdkompas_lokaal", "nodig.lokaal"], ["tijdkompas_demo", "nodig.demo"], ["tk_modus", "nodig.modus"], ["tk_naInlog", "nodig.modus"], ["msal.token.x", "koppel.microsoft"]])
    if (T.itemVanSleutel(k) !== id) fout(`${k} hoort bij ${id}, niet ${T.itemVanSleutel(k)}`);
  if (T.itemVanDb("firestore/[DEFAULT]/brennycc86-apps/main") !== "sync.firestore" || T.itemVanDb("firebaseLocalStorageDb") !== "inlog.sessie" || T.itemVanCache("tk-prijzen") !== "cache.prijzen") fout("databases/caches niet goed ingedeeld");
  // v228: per functie precies wat nodig is (vanaf niets), en niets dubbel of onbekend
  const verwacht = {
    "inlog-google": ["inlog.google", "inlog.sessie", "sync.firestore", "sync.kopie"], "inlog-microsoft": ["inlog.google", "inlog.sessie", "sync.firestore", "sync.kopie"],
    "inlog": ["inlog.google", "inlog.sessie", "sync.firestore", "sync.kopie"],
    "opslag-google": ["koppel.google", "koppel.map", "koppel.verbindingen"], "opslag-microsoft": ["koppel.map", "koppel.microsoft", "koppel.verbindingen"],
    "opslag": ["koppel.google", "koppel.map", "koppel.microsoft", "koppel.verbindingen"],
    "koppel-google": ["koppel.google", "koppel.verbindingen"], "koppel-microsoft": ["koppel.microsoft", "koppel.verbindingen"],
    "schijf-google": ["koppel.google", "koppel.schijf", "koppel.verbindingen"], "schijf-microsoft": ["koppel.microsoft", "koppel.schijf", "koppel.verbindingen"],
    "herstelpunten": ["herstel.punten"], "gesloten": ["herstel.gesloten"] };
  for (const [f, x] of Object.entries(T.FUNCTIES)) {
    if (!x.naam || !x.waarom || x.waarom.length < 40) fout(`functie ${f} zonder naam of uitleg`);
    for (const i of x.items) if (!T.ITEMS.some(y => y.id === i)) fout(`functie ${f}: onbekend onderdeel ${i}`);
    const na = [...T.functieAan(f, new Set())].sort();
    if (JSON.stringify(na) !== JSON.stringify(verwacht[f])) fout(`functie ${f} zet aan: ${na} (verwacht ${verwacht[f]})`);
    if (JSON.stringify(T.functieNodig(f, new Set()).sort()) !== JSON.stringify(verwacht[f])) fout(`functieNodig ${f} klopt niet`);
    if (T.functieNodig(f, T.alles()).length) fout(`functie ${f} mist iets met alles aan`);
    // aanzetten verandert niets aan wat al aan stond
    const al = new Set(["voorkeur.weergave", "cache.reis"]); const r = T.functieAan(f, al);
    if (!r.has("voorkeur.weergave") || !r.has("cache.reis") || r.size !== al.size + verwacht[f].length) fout(`functie ${f} raakt andere onderdelen`);
  }
  if (T.itemVanSleutel("tk_schilacc") !== "koppel.map") fout("tk_schilacc hoort bij koppel.map");
  // de rollen
  for (const [rol, extra] of [["nieuw"], ["bestaand"], ["lokaal"], ["lokaal-leeg"], ["demo"], ["na-lokaal"], ["microsoft"], ["opslag"], ["opslag-testbv"], ["cookieroute"],
                              ["erf", { TK_ERF: "a" }], ["erf", { TK_ERF: "b" }], ["erf", { TK_ERF: "c" }], ["erf", { TK_ERF: "d" }]]) {
    const p = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, TK_WELKOM_ROL: rol, ...(extra || {}) }, encoding: "utf8", timeout: 120000 });
    const uit = (p.stdout + p.stderr).trim();
    if (p.status !== 0 || !/✓ ok/.test(uit)) fout(`${rol}: ${uit.split("\n").slice(-12).join(" | ")}`);
  }
  console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ welkom-test geslaagd");
  process.exit(fouten.length ? 1 : 0);
}
