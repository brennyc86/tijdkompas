// Tijdkompas — test van inloggen met Microsoft (v229), zonder internet (Firebase en Firestore nagebootst, de echte app in linkedom):
//  N1  nieuw Microsoft-account (nog geen Tijdkompas): eerst de vraag "Nieuw Tijdkompas, of heb je er al een?"; er wordt niets geschreven
//      zolang er geen antwoord is. "Nieuw" → eerste keer (lijsten in Firestore). "Ik heb er al een" → uitgelogd zonder herladen, niets
//      aangemaakt, welkomstpagina met uitleg (Gelinkte accounts), daarna kan in dezelfde pagina met Google worden ingelogd.
//  N2  bestaand Microsoft-account of een nieuw Google-account: geen vraag (zoals het was).
//  B1  zelfde e-mailadres al met Google: het Microsoft-inlogbewijs wordt onthouden (OAuthProvider.credentialFromError) en na de
//      Google-inlog met hetzelfde (bevestigde) adres, na een ja ("Ook met Microsoft inloggen?"), gekoppeld (linkWithCredential);
//      Niet koppelen → niets; ander of niet-bevestigd adres → geen vraag, niet gekoppeld; bewijs maar één keer.
//  B2  voegInlogToe (Gelinkte accounts → ＋ Microsoft-account toevoegen): zelfde e-mailadres als je account → Microsoft als extra
//      inlogmethode op je eigen account (linkWithCredential op de huidige gebruiker, geen tweede account); ander adres dat al Google
//      heeft → uitleg, en bij ＋ Google-account toevoegen met dat adres komt de Microsoft-inlog er meteen bij.
//  V1  bevestigingspaneel: bij een Microsoft-inlog zonder bevestigd adres blijft het (de beveiligingsregels vragen email_verified),
//      met uitleg waarom; een Google-account dat Microsoft erbij koppelde blijft bevestigd.
// Draai met:  cd tests && node microsoft-inlog.mjs     (start zichzelf opnieuw per rol)
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const ROOT = path.resolve(process.env.TK_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const ROL = process.env.TK_MS_ROL || "";
const fouten = [];
const fout = (x) => { fouten.push(x); };
const wacht = (ms = 30) => new Promise(r => setTimeout(r, ms));

class Storage {
  constructor(init = {}) { Object.defineProperty(this, "_m", { value: new Map(Object.entries(init)) }); }
  getItem(k) { return this._m.has(String(k)) ? this._m.get(String(k)) : null; }
  setItem(k, v) { this._m.set(String(k), String(v)); }
  removeItem(k) { this._m.delete(String(k)); }
  key(i) { return [...this._m.keys()][i] ?? null; }
  get length() { return this._m.size; }
}
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const INLOG = ["inlog.google", "inlog.sessie", "inlog.account", "sync.kopie", "sync.firestore"];

async function start() {
  zet("Storage", Storage);
  zet("localStorage", new Storage({ tk_toestemming: JSON.stringify({ v: 2, aan: INLOG }) })); zet("sessionStorage", new Storage());
  zet("indexedDB", { open: () => ({}), deleteDatabase: () => { const r = {}; setTimeout(() => r.onsuccess?.(), 0); return r; }, databases: async () => [] });
  zet("caches", { open: async () => ({ match: async () => null, put: async () => {} }), keys: async () => [], delete: async () => true });
  const { window, document } = parseHTML(fs.readFileSync(ROOT + "/index.html", "utf8"));
  for (const [k, v] of Object.entries({ window, document, location: new URL("https://tijdkompas.nl/#vandaag"), history: { replaceState() {} }, navigator: {},
    matchMedia: () => ({ matches: false }), scrollY: 0, scrollTo() {}, confirm: () => true, alert() {}, prompt: () => "", structuredClone: globalThis.structuredClone,
    HTMLElement: window.HTMLElement, fetch: async () => new Response("nee", { status: 404 }), CSS: { escape: (s) => String(s) } })) zet(k, v);
  window.top = window.self = window;
  globalThis.addEventListener = () => {}; globalThis.setInterval = () => 0;
  window.HTMLElement.prototype.showModal = function () { this.open = true; };
  window.HTMLElement.prototype.close = function () { this.open = false; this.dispatchEvent?.(new window.Event("close")); };
  window.HTMLElement.prototype.scrollIntoView = function () {};
  document.elementsFromPoint = () => [];
  process.on("unhandledRejection", e => { if (!/firebase|gstatic|https:/i.test(String(e?.message || e))) fout("onverwacht: " + (e?.message || e)); });
  console.warn = () => {}; console.error = () => {};
  await import(ROOT + "/js/app.js");
  await wacht(50);
  return { C: await import(ROOT + "/js/cloud.js"), W: await import(ROOT + "/js/welkom.js"), document, window, main: document.querySelector("#main") };
}

/** Firebase nagebootst: gebruikers (per uid), wie er nu is ingelogd, popups met een vooraf gekozen uitkomst, gekoppelde bewijzen */
function nepFirebase() {
  const docs = new Map(), log = { geschreven: [], gekoppeld: [], uit: 0, popups: [] };
  let cb = null, cb2 = null, volgende = [];   // volgende: wat de volgende popups doen (per keer: { user } of { fout })
  class OAuthProvider { constructor(id) { this.providerId = id; } setCustomParameters(p) { this.p = p; }
    static credentialFromError(e) { return e?.bewijs || null; } }
  class GoogleAuthProvider extends OAuthProvider { constructor() { super("google.com"); } static credentialFromError(e) { return e?.bewijs || null; } }
  const auth = { currentUser: null }, auth2 = { currentUser: null };
  const A = {
    OAuthProvider, GoogleAuthProvider,
    onAuthStateChanged: (a, f) => { if (a === auth2) cb2 = f; else cb = f; },
    signInWithPopup: async (a, p) => {
      log.popups.push((a === auth2 ? "tweede:" : "") + p.providerId);
      const x = volgende.shift() || { fout: { code: "auth/popup-closed-by-user" } };
      if (x.fout) throw Object.assign(new Error("Firebase: Error (" + x.fout.code + ")."), x.fout);
      a.currentUser = x.user;
      if (a === auth) setTimeout(() => cb?.(x.user), 0);
      return { user: x.user };
    },
    signOut: async (a) => { log.uit++; a.currentUser = null; if (a !== auth2) setTimeout(() => cb?.(null), 0); },
    linkWithCredential: async (u, bewijs) => { log.gekoppeld.push({ uid: u.uid, bewijs: bewijs?.id }); u.providerData.push({ providerId: bewijs.providerId, email: bewijs.email }); return { user: u }; },
  };
  const snap = (p) => ({ exists: () => docs.has(p), data: () => structuredClone(docs.get(p)), id: p.split("/").pop() });
  const F = { doc: (db, ...p) => ({ path: p.join("/") }), collection: (db, ...p) => ({ path: p.join("/"), col: true }), query: (c) => c, where: () => ({}),
    getDocFromServer: async (r) => snap(r.path), getDoc: async (r) => snap(r.path), getDocs: async () => ({ docs: [], forEach() {} }),
    onSnapshot: (r, f) => { setTimeout(() => f(r.col ? { docs: [], forEach() {} } : snap(r.path)), 0); return () => {}; },
    arrayUnion: (...x) => x, arrayRemove: (...x) => x, deleteField: () => null,
    setDoc: async (r, o) => { log.geschreven.push(r.path); docs.set(r.path, { ...(docs.get(r.path) || {}), ...o }); },
    updateDoc: async (r, o) => { log.geschreven.push(r.path); docs.set(r.path, { ...(docs.get(r.path) || {}), ...o }); },
    writeBatch: () => ({ set: (r, o) => { log.geschreven.push(r.path); docs.set(r.path, o); }, delete() {}, update: (r) => log.geschreven.push(r.path), commit: async () => {} }) };
  return { A, F, auth, auth2, docs, log, volgende, db: {}, tweede: { auth: auth2, db: {} } };
}
const gebruiker = (uid, email, provider, verified = true) => ({ uid, email, displayName: "Ik", emailVerified: verified, providerData: [{ providerId: provider, email }], getIdToken: async () => "t" });
const klaar = () => { console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ ok"); process.exit(fouten.length ? 1 : 0); };
const welkomZichtbaar = (doc) => { const w = doc.querySelector("#welkom"); return !!w && !w.hidden; };
const klik = async (doc, el, ms = 40) => { if (!el) return false; el.dispatchEvent(new doc.defaultView.Event("click", { bubbles: true })); await wacht(ms); return true; };

if (ROL === "nieuw") {
  // ---------- N1/N2: nieuw Microsoft-account ----------
  const { C, document } = await start();
  const nb = nepFirebase();
  await C.cloudStart({ A: nb.A, F: nb.F, db: nb.db, auth: nb.auth, tweede: nb.tweede });
  const vraag = () => document.querySelector("#nieuwvraag");
  // 1. "Ik heb er al een": geen enkel document geschreven, uitgelogd, welkomstpagina met uitleg
  nb.volgende.push({ user: gebruiker("uidMs", "ik@outlook.com", "microsoft.com", false) });
  await klik(document, document.querySelector('#welkom [data-welkom="microsoft"]'), 80);
  if (!vraag()?.open) fout("N1: geen vraag 'Nieuw Tijdkompas, of heb je er al een?' bij een nieuw Microsoft-account");
  else {
    if (!/Nieuw Tijdkompas, of heb je er al een\?/.test(vraag().textContent) || !/ik@outlook\.com/.test(vraag().textContent)) fout("N1: vraag zonder titel of adres: " + vraag().textContent.slice(0, 200));
    await wacht(80);
    if (nb.log.geschreven.length) fout("N1: al geschreven vóór het antwoord: " + nb.log.geschreven);
    await klik(document, vraag().querySelector('[data-keuze="bestaand"]'), 120);
    if (vraag()?.open) fout("N1: vraag bleef open");
    if (nb.log.geschreven.length) fout("N1: 'Ik heb er al een' maakte toch iets aan: " + nb.log.geschreven);
    if (nb.log.uit !== 1 || C.cloud.gebruiker) fout("N1: niet uitgelogd");
    if (C.isGesloten()) fout("N1: uitgelogd mét afsluiten (dan moet de pagina herladen)");
    const t = document.querySelector("#welkom .welkommelding")?.textContent || "";
    if (!welkomZichtbaar(document) || !/niets aangemaakt/.test(t) || !/Gelinkte accounts/.test(t) || !/Microsoft-account toevoegen/.test(t)) fout("N1: welkomstpagina zonder uitleg: " + t);
  }
  // 2. daarna in dezelfde pagina met Google (bestaand account): gewoon ingelogd, geen vraag
  nb.docs.set("gebruikers/uidG", { profiel: { email: "ik@gmail.com" } });
  nb.volgende.push({ user: gebruiker("uidG", "ik@gmail.com", "google.com") });
  await klik(document, document.querySelector('#welkom [data-welkom="google"]'), 120);
  if (C.cloud.gebruiker?.uid !== "uidG" || vraag()?.open) fout("N1: daarna met Google inloggen in dezelfde pagina lukt niet");
  // 3. uitloggen (gewoon, Firestore niet afsluiten in de test), nieuw Microsoft-account → "Nieuw" → eerste keer
  await nb.A.signOut(nb.auth); await wacht(60);
  nb.log.geschreven.length = 0;
  nb.volgende.push({ user: gebruiker("uidMs2", "nieuw@outlook.com", "microsoft.com", false) });
  await klik(document, document.querySelector('#welkom [data-welkom="microsoft"]'), 80);
  if (!vraag()?.open) fout("N1: geen vraag bij het tweede nieuwe Microsoft-account");
  await klik(document, vraag()?.querySelector('[data-keuze="nieuw"]'), 150);
  if (!("lijstVolgorde" in (nb.docs.get("gebruikers/uidMs2") || {})) || C.cloud.gebruiker?.uid !== "uidMs2") fout("N1: 'Nieuw' maakte geen Tijdkompas aan: " + nb.log.geschreven);
  // 4. N2: nieuw Google-account: geen vraag
  await nb.A.signOut(nb.auth); await wacht(60);
  nb.volgende.push({ user: gebruiker("uidG2", "nieuw@gmail.com", "google.com") });
  await klik(document, document.querySelector('#welkom [data-welkom="google"]'), 120);
  if (vraag()?.open) fout("N2: vraag bij een nieuw Google-account");
  klaar();
} else if (ROL === "bewijs") {
  // ---------- B1: zelfde e-mailadres al met Google → Microsoft-inlog na de Google-inlog gekoppeld ----------
  const { C, document } = await start();
  const nb = nepFirebase();
  await C.cloudStart({ A: nb.A, F: nb.F, db: nb.db, auth: nb.auth, tweede: nb.tweede });
  nb.docs.set("gebruikers/uidG", { profiel: { email: "ik@gmail.com" } });
  const bestaat = (email, id) => ({ fout: { code: "auth/account-exists-with-different-credential", customData: { email }, bewijs: { id, providerId: "microsoft.com", email } } });
  const koppelVraag = () => document.querySelector("#koppelinlog");
  // 1. ander adres bij Google: niet koppelen
  nb.volgende.push(bestaat("Ik@Gmail.com", "msBewijs1"));
  await klik(document, document.querySelector('#welkom [data-welkom="microsoft"]'), 60);
  const t = document.querySelector("#welkom .welkommelding")?.textContent || "";
  if (!/ik@gmail\.com/.test(t) || !/meteen/.test(t) || !document.querySelector('#welkom .welkommelding [data-welkom="google"]')) fout("B1: melding zegt niet dat Microsoft na de Google-inlog gekoppeld wordt: " + t);
  nb.volgende.push({ user: gebruiker("uidAnder", "ander@gmail.com", "google.com") });
  nb.docs.set("gebruikers/uidAnder", {});
  await klik(document, document.querySelector('#welkom [data-welkom="google"]'), 120);
  if (nb.log.gekoppeld.length) fout("B1: Microsoft gekoppeld aan een account met een ander e-mailadres");
  await nb.A.signOut(nb.auth); await wacht(60);
  // het bewijs is na één Google-inlog op (ook al paste het niet): later niet alsnog koppelen
  nb.volgende.push({ user: gebruiker("uidG", "ik@gmail.com", "google.com") });
  await klik(document, document.querySelector('#welkom [data-welkom="google"]'), 120);
  if (nb.log.gekoppeld.length) fout("B1: oud bewijs alsnog gekoppeld");
  await nb.A.signOut(nb.auth); await wacht(60);
  if (koppelVraag()?.open) fout("B1: koppelvraag zonder passend bewijs");
  // 2. zelfde adres: na de Google-inlog eerst de vraag; Niet koppelen → niets gekoppeld
  nb.volgende.push(bestaat("ik@gmail.com", "msNee"));
  await klik(document, document.querySelector('#welkom [data-welkom="microsoft"]'), 60);
  nb.volgende.push({ user: gebruiker("uidG", "ik@gmail.com", "google.com") });
  await klik(document, document.querySelector('#welkom [data-welkom="google"]'), 150);
  if (!koppelVraag()?.open || !/ik@gmail\.com/.test(koppelVraag().textContent) || !/Was jij dat niet/.test(koppelVraag().textContent)) fout("B1: geen vraag vóór het koppelen");
  else await klik(document, koppelVraag().querySelector('[data-keuze="nee"]'), 100);
  if (nb.log.gekoppeld.length || C.cloud.gebruiker?.uid !== "uidG") fout("B1: Niet koppelen koppelde toch (of niet ingelogd)");
  await nb.A.signOut(nb.auth); await wacht(60);
  // 3. zelfde adres, Koppelen: gekoppeld aan de juiste gebruiker, met het juiste bewijs, en een melding
  nb.volgende.push(bestaat("ik@gmail.com", "msBewijs2"));
  await klik(document, document.querySelector('#welkom [data-welkom="microsoft"]'), 60);
  nb.volgende.push({ user: gebruiker("uidG", "ik@gmail.com", "google.com") });
  await klik(document, document.querySelector('#welkom [data-welkom="google"]'), 150);
  if (nb.log.gekoppeld.length) fout("B1: gekoppeld vóór het antwoord");
  await klik(document, koppelVraag()?.querySelector('[data-keuze="ja"]'), 500);
  if (JSON.stringify(nb.log.gekoppeld) !== JSON.stringify([{ uid: "uidG", bewijs: "msBewijs2" }])) fout("B1: niet (goed) gekoppeld: " + JSON.stringify(nb.log.gekoppeld));
  if (!/Microsoft/.test(document.querySelector("#toast")?.textContent || "")) fout("B1: geen melding dat Microsoft gekoppeld is: " + document.querySelector("#toast")?.textContent);
  if (!C.cloud.gebruiker?.aanbieders?.some(a => a.soort === "microsoft")) fout("B1: aanbieders niet bijgewerkt");
  // 4. niet bevestigd Google-adres (kan niet bij Google, wel als test): niet koppelen
  await nb.A.signOut(nb.auth); await wacht(60);
  nb.volgende.push(bestaat("x@gmail.com", "msBewijs3"));
  await klik(document, document.querySelector('#welkom [data-welkom="microsoft"]'), 60);
  nb.docs.set("gebruikers/uidX", {});
  nb.volgende.push({ user: gebruiker("uidX", "x@gmail.com", "google.com", false) });
  await klik(document, document.querySelector('#welkom [data-welkom="google"]'), 120);
  if (nb.log.gekoppeld.some(x => x.bewijs === "msBewijs3") || koppelVraag()?.open) fout("B1: vraag of koppeling bij een niet-bevestigd adres");
  klaar();
} else if (ROL === "toevoegen") {
  // ---------- B2: voegInlogToe ----------
  const { C } = await start();
  const nb = nepFirebase();
  await C.cloudStart({ A: nb.A, F: nb.F, db: nb.db, auth: nb.auth, tweede: nb.tweede });
  nb.docs.set("gebruikers/uidG", { profiel: { email: "ik@gmail.com" } });
  const ik = gebruiker("uidG", "ik@gmail.com", "google.com");
  nb.volgende.push({ user: ik });
  await C.login("google").catch(e => fout("B2: inloggen " + e.message)); await wacht(120);
  if (C.cloud.gebruiker?.uid !== "uidG") fout("B2: opzet: niet ingelogd");
  // 1. zelfde adres → als extra inlogmethode op je eigen account
  const bestaat = (email, id, providerId = "microsoft.com") => ({ fout: { code: "auth/account-exists-with-different-credential", customData: { email }, bewijs: { id, providerId, email } } });
  nb.volgende.push(bestaat("ik@gmail.com", "msZelf"));
  const r = await C.voegInlogToe("microsoft").catch(e => ({ fout: e.message }));
  if (!r?.methode || JSON.stringify(nb.log.gekoppeld) !== JSON.stringify([{ uid: "uidG", bewijs: "msZelf" }])) fout("B2: zelfde adres niet als inlogmethode gekoppeld: " + JSON.stringify(r) + " " + JSON.stringify(nb.log.gekoppeld));
  if (nb.docs.get("gebruikers/uidG")?.aliassen?.length || nb.log.uit !== 0) fout("B2: toch als tweede account gelinkt (of uitgelogd)");
  // 2. ander adres dat al Google heeft → uitleg; daarna dat Google-account toevoegen → Microsoft erbij, en gelinkt
  nb.log.gekoppeld.length = 0;
  nb.volgende.push(bestaat("werk@bedrijf.nl", "msWerk"));
  const r2 = await C.voegInlogToe("microsoft").then(() => "gelukt", e => e.message);
  if (!/werk@bedrijf\.nl/.test(r2) || !/Google-account toevoegen/.test(r2)) fout("B2: geen uitleg bij een ander adres met Google: " + r2);
  if (nb.log.gekoppeld.length) fout("B2: ander adres toch gekoppeld");
  nb.docs.set("gebruikers/uidWerk", {});
  nb.volgende.push({ user: gebruiker("uidWerk", "werk@bedrijf.nl", "google.com") });
  const r3 = await C.voegInlogToe("google").catch(e => ({ fout: e.message }));
  if (JSON.stringify(nb.log.gekoppeld) !== JSON.stringify([{ uid: "uidWerk", bewijs: "msWerk" }])) fout("B2: Microsoft niet gekoppeld bij het toevoegen van het Google-account: " + JSON.stringify(nb.log.gekoppeld) + " " + JSON.stringify(r3));
  if (r3?.email !== "werk@bedrijf.nl" || !r3?.microsoft) fout("B2: toevoegen gaf geen goed resultaat: " + JSON.stringify(r3));
  klaar();
} else if (ROL === "bevestig") {
  // ---------- V1: bevestigingspaneel ----------
  const { C, document } = await start();
  const nb = nepFirebase();
  await C.cloudStart({ A: nb.A, F: nb.F, db: nb.db, auth: nb.auth, tweede: nb.tweede });
  nb.docs.set("gebruikers/uidMs", { profiel: {} });
  nb.volgende.push({ user: gebruiker("uidMs", "ik@outlook.com", "microsoft.com", false) });
  await C.login("microsoft"); await wacht(120);
  if (C.cloud.gebruiker?.geverifieerd) fout("V1: Microsoft-adres zonder bevestiging telt als bevestigd (onveilig: werkaccounts kunnen elk adres hebben)");
  document.querySelector("#accountKnop")?.dispatchEvent(new document.defaultView.Event("click", { bubbles: true })); await wacht();
  const t = document.querySelector("#dlg")?.textContent || "";
  if (!/nog niet bevestigd/.test(t) || !/Microsoft/.test(t)) fout("V1: paneel zonder uitleg waarom bij Microsoft: " + t.slice(0, 300));
  klaar();
} else {
  for (const rol of ["nieuw", "bewijs", "toevoegen", "bevestig"]) {
    const p = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, TK_MS_ROL: rol }, encoding: "utf8", timeout: 120000 });
    const uit = (p.stdout + p.stderr).trim();
    if (p.status !== 0 || !/✓ ok/.test(uit)) fout(`${rol}: ${uit.split("\n").slice(-12).join(" | ")}`);
  }
  console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ microsoft-inlog geslaagd");
  process.exit(fouten.length ? 1 : 0);
}
