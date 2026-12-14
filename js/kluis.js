// Tijdkompas — sleutelkluis (v201, op test; v202: standaard zonder wachtwoord). API-sleutels en tokens van diensten (Grok, OpenAI …) en AI-links, versleuteld in je
// EIGEN map Tijdkompas (Google Drive drive.file / OneDrive Apps › Tijdkompas). Nooit in Firestore, KV, logs of leesbaar op je Drive.
//
//  - Versleuteling volledig in de browser met AES-GCM 256. De sleutel is (v202) standaard een willekeurige ACCOUNTSLEUTEL in de
//    verborgen app-opslag van je eigen account: Google Drive appDataFolder (scope drive.appdata; onzichtbaar in Drive, alleen
//    Tijdkompas kan erbij) of OneDrive Apps › Tijdkompas (approot; Microsoft heeft geen verborgen map, dus daar staat hij naast de
//    kluis, met een waarschuwing in LEESMIJ). Inloggen met je Google/Microsoft-account is dan genoeg, op elk apparaat.
//    Optioneel 'extra beveiliging': een kluiswachtwoord (PBKDF2-SHA-256, 600.000 rondes, eigen zout); dan wordt de accountsleutel
//    weggehaald en kan alleen wie het wachtwoord kent de kluis openen. Wachtwoord kwijt = kluis niet meer te openen (bewust).
//  - Onthouden op dit apparaat (optioneel): alleen de afgeleide sleutel als NIET-exporteerbare CryptoKey in IndexedDB. Een script
//    kan hem gebruiken maar niet uitlezen; wissen met 'Vergeet op dit apparaat'.
//  - Voor de geheimen die jij (en de app) gebruikt: koppellinks van je AI-agenten en API-sleutels voor de automatische AI.
//    Een item kan bij een agent horen ('voor') of algemeen zijn. Elke wijziging komt in het logboek van het item (in de kluis).
//  - Bewust GEEN uitlevering van ruwe sleutels aan een AI: een AI krijgt alleen zijn eigen koppellink; diensten gebruikt hij via
//    Tijdkompas/het doorgeefluik namens hem (zoals /auto). Zo kan een AI een sleutel niet lekken of ergens anders gebruiken.
//  - Beleid per omgeving (omgeving.js): in een beheerde omgeving (testbv/kantoor) nooit in een privé-Drive; daar regelt de beheerder
//    geheimen en koppelingen (komt met de kantoor-backend). Dan staat de kluis hier uit (status 'beheerder').
import { schilVerbindingen, schrijfInMap, leesUitMap, appdataAlle, appdataZet, samenvoegers, slot } from "./schil.js";
import { beleid } from "./omgeving.js";
import { heeft, isToestemmingFout } from "./koppeling.js";

export const KLUISBESTAND = "tijdkompas-kluis.json";
export const SLEUTELBESTAND = "tijdkompas-kluissleutel.json";
export const ITER = 600000;
export const SOORTEN = { ailink: "Koppellink AI-agent", api: "API-sleutel (automatische AI)", token: "Token", anders: "Anders" };
// v211: geheimen die Tijdkompas zelf gebruikt (uit je gebruikersdocument: AI-links, seintjes, abonneerlinks, agendalinks,
// blijvende Google-koppeling), met een vaste verwijzing 'ref'. Niet in de gewone lijst en niet met de hand weg te halen
// (zie js/geheimen.js): de app heeft ze nodig zodra de kopie in de Tijdkompas-cloud gewist is.
export const GEHEIM = "geheim";
const MIN_WACHTWOORD = 12;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u8) => { let t = ""; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(t); };
const unb64 = (s) => Uint8Array.from(atob(String(s || "")), c => c.charCodeAt(0));
const nieuwId = () => "k" + b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[+/=]/g, "").slice(0, 12);

/** Toestand in het geheugen van dit tabblad (NIET in opslag.d: dat gaat naar Firestore) */
// status: onbekend | geen | dicht (wachtwoord nodig) | open | geenMap | beheerder | toestemming (Google: drive.appdata ontbreekt)
//         | sleutelWeg (accountsleutel niet te vinden: ander account gekoppeld of het bestand is weggehaald)
// modus: "account" (sleutel in de app-opslag van je account) | "wachtwoord" (extra beveiliging)
export const kluis = { status: "onbekend", items: [], weg: {}, fout: "", v: null, modus: "" };
let sleutel = null, kdf = null;   // kdf = { alg: "PBKDF2-SHA-256", iter, zout } of { alg: "accountsleutel", id }
const luisteraars = new Set();
export const opKluis = (f) => luisteraars.add(f);
const meld = () => { for (const f of luisteraars) try { f(); } catch {} };
// ---------- de accountsleutel in de app-opslag van je account ----------
class GeenToestemming extends Error {}
// v220: ook als Google de sleutel zonder drive.appdata gaf (403 "granted scopes"): status 'toestemming' (knop), niet 'dicht'
const geenToestemming = (e) => e instanceof GeenToestemming || (isToestemmingFout(e) && e.doel === "schijf");
// v215: het sleutelbestand in de app-opslag (appdataAlle/appdataZet in schil.js). Maakten twee tabbladen of apparaten het tegelijk,
// dan staan er twee: lezen voegt ALLE sleutels samen (voorheen las Tijdkompas er één, dan leek een sleutel kwijt: 'sleutelWeg').
async function sleutelTekstGoogle(v) {
  const alle = await appdataAlle(v, SLEUTELBESTAND);
  if (alle.length <= 1) return alle[0]?.tekst ?? null;
  const sl = {};
  for (const x of alle) { try { const j = JSON.parse(x.tekst); if (j?.tk === "kluissleutel" && j.sleutels && typeof j.sleutels === "object") Object.assign(sl, j.sleutels); } catch {} }
  return JSON.stringify({ tk: "kluissleutel", v: 1, sleutels: sl });
}
const geenPlek = () => { throw new GeenToestemming("Tijdkompas mag nog niet in de verborgen app-opslag van je Google-account (toestemming 'drive.appdata')"); };
export const kluisHaak = {
  sleutelLees: async (v) => v.soort === "google" ? (heeft(v, "schijf") ? sleutelTekstGoogle(v) : geenPlek()) : leesUitMap(v, SLEUTELBESTAND),
  sleutelSchrijf: async (v, tekst) => v.soort === "google" ? (heeft(v, "schijf") ? appdataZet(v, SLEUTELBESTAND, tekst) : geenPlek()) : schrijfInMap(v, SLEUTELBESTAND, tekst),
  mag: () => beleid.kluisEigenOpslag !== false, verbinding: () => schilVerbindingen()[0] || null, lees: leesUitMap, schrijf: schrijfInMap, idb: () => globalThis.indexedDB, nu: () => Date.now() };

// ---------- versleutelen ----------
export async function afleiden(wachtwoord, salt, iter = ITER) {
  const basis = await crypto.subtle.importKey("raw", enc.encode(String(wachtwoord).normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, basis, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
/** Inhoud → bestand { tk: "kluis", v: 1, kdf, iv, ct }: alleen zout, rondes en versleutelde tekst; niets leesbaars */
export async function sluit(key, salt, iter, inhoud) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode("tijdkompas-kluis-v1") }, key, enc.encode(JSON.stringify(inhoud))));
  return { tk: "kluis", v: 1, kdf: { alg: "PBKDF2-SHA-256", iter, zout: b64(salt) }, iv: b64(iv), ct: b64(ct) };
}
/** Bestand → inhoud. Verkeerd wachtwoord of geknoeid bestand → fout (AES-GCM controleert beide) */
export async function open(key, bestand) {
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(bestand.iv), additionalData: enc.encode("tijdkompas-kluis-v1") }, key, unb64(bestand.ct));
  return JSON.parse(dec.decode(pt));
}
/** Zelfde als sluit, maar met een kdf-beschrijving (ook { alg: "accountsleutel", id }) */
async function sluitMet(key, k, inhoud) {
  const b = await sluit(key, new Uint8Array(0), 0, inhoud);
  b.kdf = { ...k }; return b;
}
const isBestand = (b) => b && b.tk === "kluis" && b.v === 1 && b.iv && b.ct && (b.kdf?.alg === "PBKDF2-SHA-256" ? +b.kdf.iter >= 100000 && !!b.kdf.zout
  : b.kdf?.alg === "accountsleutel" && /^[A-Za-z0-9]{8,40}$/.test(b.kdf.id || ""));
/** Waaraan je ziet of een onthouden sleutel bij dit bestand hoort */
const kenmerk = (k) => k?.alg === "accountsleutel" ? "acc:" + k.id : k?.zout || "";
/** Sleutelbestand: { tk: "kluissleutel", v: 1, sleutels: { id: base64 } }. Meerdere, zodat twee apparaten die tegelijk een kluis
 *  maken elkaars sleutel niet overschrijven; oude worden pas weggehaald als de kluis zeker met een andere sleutel is weggeschreven. */
async function sleutelsLees(v) {
  const t = await kluisHaak.sleutelLees(v);
  if (t == null || t === "") return {};
  const x = typeof t === "string" ? JSON.parse(t) : t;
  return x?.tk === "kluissleutel" && x.sleutels && typeof x.sleutels === "object" ? { ...x.sleutels } : {};
}
const sleutelsZet = (v, sl) => kluisHaak.sleutelSchrijf(v, JSON.stringify({ tk: "kluissleutel", v: 1,
  uitleg: "Sleutel van je Tijdkompas-sleutelkluis. Niet wijzigen of delen. Liever extra beveiliging? Zet in Tijdkompas een kluiswachtwoord.", sleutels: sl }));
const importeer = (raw) => crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);   // niet exporteerbaar
async function accountSleutel(v, id) {
  const raw = (await sleutelsLees(v))[id];
  if (!raw) { const e = new Error("de sleutel van je kluis staat niet (meer) in de app-opslag van dit account"); e.weg = true; throw e; }
  return importeer(unb64(raw));
}
/** Nieuwe accountsleutel maken en EERST in de app-opslag zetten (dan is er nooit een kluis zonder sleutel) */
async function nieuweAccountSleutel(v) {
  const raw = crypto.getRandomValues(new Uint8Array(32)), id = nieuwId().slice(1);
  const sl = await sleutelsLees(v); sl[id] = b64(raw);
  const ids = Object.keys(sl); for (const x of ids.slice(0, Math.max(0, ids.length - 5))) delete sl[x];
  await sleutelsZet(v, sl);
  return { key: await importeer(raw), k: { alg: "accountsleutel", id } };
}

// ---------- onthouden op dit apparaat (niet-exporteerbare CryptoKey in IndexedDB) ----------
function idbStore(modus, werk) {
  return new Promise((ok, fout) => {
    const idb = kluisHaak.idb(); if (!idb) return ok(null);
    const r = idb.open("tijdkompas-kluis", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("sleutel");
    r.onerror = () => fout(r.error);
    r.onsuccess = () => { const tx = r.result.transaction("sleutel", modus), s = tx.objectStore("sleutel"); const q = werk(s);
      tx.oncomplete = () => { r.result.close(); ok(q?.result ?? null); }; tx.onerror = () => fout(tx.error); };
  });
}
const idbPak = (k) => idbStore("readonly", s => s.get(k)).catch(() => null);
const idbZet = (k, v) => idbStore("readwrite", s => s.put(v, k)).catch(() => null);
const idbWeg = (k) => idbStore("readwrite", s => s.delete(k)).catch(() => null);
const idbSleutel = (v) => "kluis:" + (v?.id || "");

// ---------- openen, maken, sluiten ----------
async function leesBestand(v) {
  const t = await kluisHaak.lees(v, KLUISBESTAND);
  if (t == null) return null;
  const b = typeof t === "string" ? JSON.parse(t) : t;
  if (!isBestand(b)) throw new Error("het kluisbestand in je map is onleesbaar of van een onbekende versie");
  return b;
}
const zetInhoud = (x) => { vuil.clear(); kluis.items = Array.isArray(x?.items) ? x.items.filter(i => i && i.id && i.naam) : []; kluis.weg = x?.weg && typeof x.weg === "object" ? x.weg : {}; };

/** Bij het starten: is er een kluis, en staat de sleutel op dit apparaat? Dan meteen open. */
export async function kluisStart() {
  if (!kluisHaak.mag()) { kluis.status = "beheerder"; meld(); return; }
  const v = kluisHaak.verbinding(); kluis.v = v;
  if (!v) { kluis.status = "geenMap"; meld(); return; }
  try {
    const b = await leesBestand(v);
    if (!b) { kluis.status = "geen"; kluis.modus = ""; meld(); return; }
    kluis.modus = b.kdf.alg === "accountsleutel" ? "account" : "wachtwoord";
    const k = await idbPak(idbSleutel(v));
    if (k?.key && k.zout === kenmerk(b.kdf)) {
      try { zetInhoud(await open(k.key, b)); sleutel = k.key; kdf = { ...b.kdf }; kluis.status = "open"; kluis.fout = ""; meld(); return; }
      catch { await idbWeg(idbSleutel(v)); }   // sleutel of wachtwoord elders gewijzigd: opnieuw ophalen/vragen
    }
    if (kluis.modus === "account") {
      // geen wachtwoord: de sleutel uit de app-opslag van je account halen en op dit apparaat onthouden
      try {
        const key = await accountSleutel(v, b.kdf.id);
        zetInhoud(await open(key, b)); sleutel = key; kdf = { ...b.kdf };
        await idbZet(idbSleutel(v), { key, zout: kenmerk(kdf) });
        kluis.status = "open"; kluis.fout = ""; meld(); return;
      } catch (e) {
        kluis.fout = String(e?.message || e);
        kluis.status = geenToestemming(e) ? "toestemming" : e.weg ? "sleutelWeg" : "dicht"; meld(); return;
      }
    }
    kluis.status = "dicht"; meld();
  } catch (e) { kluis.fout = String(e?.message || e); kluis.status = geenToestemming(e) ? "toestemming" : "dicht"; meld(); }
}
/** Kluis maken. Zonder wachtwoord (standaard): accountsleutel in de app-opslag van je account. Met wachtwoord: extra beveiliging. */
/** Accountsleutel kwijt (status sleutelWeg): het oude bestand bewaren onder een andere naam en een nieuwe lege kluis beginnen.
 *  Er wordt nooit iets weggegooid: komt de sleutel terug (bijv. ander account), dan is het oude bestand er nog. */
export async function kluisOpnieuw() {
  if (kluis.status !== "sleutelWeg") throw new Error("alleen als de sleutel van je kluis kwijt is");
  const v = kluis.v, oud = await kluisHaak.lees(v, KLUISBESTAND);
  if (oud != null) {
    const naam = `tijdkompas-kluis-oud-${new Date(kluisHaak.nu()).toISOString().slice(0, 10)}-${nieuwId().slice(1, 6)}.json`;
    await kluisHaak.schrijf(v, naam, typeof oud === "string" ? oud : JSON.stringify(oud));
  }
  return kluisMaak("", false, true);
}
export async function kluisMaak(wachtwoord = "", onthoud = false, overschrijf = false) {
  if (!kluisHaak.mag()) throw new Error("in deze omgeving regelt de beheerder sleutels en tokens");
  const v = kluisHaak.verbinding(); if (!v) throw new Error("zet eerst 'Je eigen opslag' aan (Instellingen → Agenda's & accounts)");
  if (wachtwoord && String(wachtwoord).length < MIN_WACHTWOORD) throw new Error(`kies een kluiswachtwoord van minstens ${MIN_WACHTWOORD} tekens`);
  // v215: controleren en maken achter één slot (ook over tabbladen): twee tabbladen maken nooit elk een eigen kluis
  return slot("tijdkompas-kluis:" + v.id, async () => {
    if (!overschrijf && await leesBestand(v)) throw new AlEenKluis("er staat al een kluis in je map");
    let key, k;
    if (wachtwoord) { const z = crypto.getRandomValues(new Uint8Array(16)); key = await afleiden(wachtwoord, z, ITER); k = { alg: "PBKDF2-SHA-256", iter: ITER, zout: b64(z) }; }
    else ({ key, k } = await nieuweAccountSleutel(v));
    sleutel = key; kdf = k; kluis.v = v; kluis.modus = wachtwoord ? "wachtwoord" : "account";
    zetInhoud({ items: [], weg: {} });
    await kluisHaak.schrijf(v, KLUISBESTAND, JSON.stringify(await sluitMet(sleutel, kdf, { items: [], weg: {} })));
    if (onthoud || !wachtwoord) await idbZet(idbSleutel(v), { key: sleutel, zout: kenmerk(kdf) });
    kluis.status = "open"; kluis.fout = ""; meld();
  });
}
class AlEenKluis extends Error {}
/** v215: de eerste keer vanzelf een kluis. Maakte een ander tabblad of apparaat er net een, dan die openen (nooit een tweede). */
async function maakOfOpen() {
  try { await kluisMaak(); }
  catch (e) {
    if (!(e instanceof AlEenKluis)) throw e;
    // de sleutel die het andere tabblad net in de app-opslag zette, staat soms nog niet in de zoekresultaten: even opnieuw proberen
    for (let i = 0; i < 4; i++) {
      await kluisStart();
      if (kluis.status !== "sleutelWeg") break;
      await new Promise(r => setTimeout(r, 1000));
    }
    if (kluis.status !== "open") throw new Error("er staat al een kluis in je map; open die eerst (" + (kluis.fout || kluis.status) + ")");
  }
}
/** Extra beveiliging aan (of wachtwoord wijzigen): opnieuw versleutelen met een kluiswachtwoord; daarna de accountsleutel weghalen */
export async function kluisWachtwoordZet(wachtwoord, onthoud = false) {
  if (kluis.status !== "open" || !sleutel) throw new Error("open eerst de kluis");
  if (String(wachtwoord || "").length < MIN_WACHTWOORD) throw new Error(`kies een kluiswachtwoord van minstens ${MIN_WACHTWOORD} tekens`);
  const v = kluis.v, oud = kdf;
  await bewaarKluis();   // eerst alles van andere apparaten erbij
  const z = crypto.getRandomValues(new Uint8Array(16)), key = await afleiden(wachtwoord, z, ITER), k = { alg: "PBKDF2-SHA-256", iter: ITER, zout: b64(z) };
  await kluisHaak.schrijf(v, KLUISBESTAND, JSON.stringify(await sluitMet(key, k, { items: kluis.items, weg: kluis.weg })));
  sleutel = key; kdf = k; kluis.modus = "wachtwoord";
  if (onthoud) await idbZet(idbSleutel(v), { key, zout: kenmerk(k) }); else await idbWeg(idbSleutel(v));
  if (oud?.alg === "accountsleutel") { try { const sl = await sleutelsLees(v); delete sl[oud.id]; await sleutelsZet(v, sl); } catch {} }
  meld();
}
/** Extra beveiliging uit: terug naar de accountsleutel (inloggen met je account is dan weer genoeg) */
export async function kluisZonderWachtwoord() {
  if (kluis.status !== "open" || !sleutel) throw new Error("open eerst de kluis");
  const v = kluis.v;
  await bewaarKluis();
  const { key, k } = await nieuweAccountSleutel(v);   // eerst de sleutel, dan pas de kluis
  await kluisHaak.schrijf(v, KLUISBESTAND, JSON.stringify(await sluitMet(key, k, { items: kluis.items, weg: kluis.weg })));
  sleutel = key; kdf = k; kluis.modus = "account";
  await idbZet(idbSleutel(v), { key, zout: kenmerk(k) });
  meld();
}
export async function kluisOpen(wachtwoord, onthoud = false) {
  if (!kluisHaak.mag()) throw new Error("in deze omgeving regelt de beheerder sleutels en tokens");
  const v = kluisHaak.verbinding(); if (!v) throw new Error("zet eerst 'Je eigen opslag' aan");
  const b = await leesBestand(v); if (!b) throw new Error("er is nog geen kluis");
  if (b.kdf.alg === "accountsleutel") return kluisStart();   // geen wachtwoord nodig
  const z = unb64(b.kdf.zout), key = await afleiden(wachtwoord, z, +b.kdf.iter);
  let x; try { x = await open(key, b); } catch { throw new Error("verkeerd kluiswachtwoord"); }
  sleutel = key; kdf = { ...b.kdf }; kluis.v = v; kluis.modus = "wachtwoord"; zetInhoud(x);
  if (onthoud) await idbZet(idbSleutel(v), { key, zout: kenmerk(kdf) });
  kluis.status = "open"; kluis.fout = ""; meld();
}
/** Dichtdoen in dit tabblad; 'vergeet' haalt ook de onthouden sleutel van dit apparaat weg */
export async function kluisDicht(vergeet = false) {
  if (vergeet) await idbWeg(idbSleutel(kluis.v));
  sleutel = null; kluis.items = []; kluis.weg = {}; kluis.status = kluis.status === "open" ? "dicht" : kluis.status; meld();
}
export const kluisOnthouden = async () => !!(await idbPak(idbSleutel(kluis.v)))?.key;

/** Wegschrijven: eerst de versie in de map lezen en samenvoegen (ander apparaat kan tussendoor iets gewijzigd hebben), per item de nieuwste */
// alleenLezen (v225, verhuizen): wel de nieuwste stand van de map ophalen en samenvoegen, maar alleen terugschrijven als hier iets
// gewijzigd is dat daar nog niet staat; zo blijft de oude plek bij een verhuizing zoals hij was
async function bewaarKluis({ alleenLezen = false } = {}) {
  if (kluis.status !== "open" || !sleutel) throw new Error("de kluis is dicht");
  const v = kluis.v;
  const b0 = await leesBestand(v).catch(() => undefined);
  if (b0 && kenmerk(b0.kdf) !== kenmerk(kdf)) {
    // op een ander apparaat is het wachtwoord/de sleutel veranderd: NIET overschrijven (dan raakt dat apparaat alles kwijt)
    sleutel = null; kluis.status = "dicht"; await idbWeg(idbSleutel(v)); kluisStart();
    throw new Error("de kluis is op een ander apparaat opnieuw beveiligd; open hem opnieuw en probeer het nog eens");
  }
  try {
    const b = b0;
    if (b) {
      const daar = await open(sleutel, b);
      // wat hier gewijzigd is wint (niet op klok: klokken van apparaten lopen niet gelijk); de rest komt uit de map
      const weg = { ...(daar.weg || {}), ...kluis.weg }, per = new Map();
      for (const i of daar.items || []) per.set(i.id, i);
      for (const i of kluis.items) if (vuil.has(i.id) || !per.has(i.id)) per.set(i.id, i);
      kluis.weg = weg; kluis.items = [...per.values()].filter(i => !weg[i.id]);
    }
  } catch {}
  if (alleenLezen && b0 && !vuil.size) { meld(); return; }
  await kluisHaak.schrijf(v, KLUISBESTAND, JSON.stringify(await sluitMet(sleutel, kdf, { items: kluis.items, weg: kluis.weg })));
  vuil.clear(); meld();
}
/** Nieuwste versie uit de map halen (bijv. bij het openen van Instellingen) */
export async function kluisVernieuw() {
  if (kluis.status !== "open" || !sleutel) return;
  try { const b = await leesBestand(kluis.v); if (b && kenmerk(b.kdf) === kenmerk(kdf)) { zetInhoud(await open(sleutel, b)); meld(); } else if (b) { sleutel = null; kluisStart(); } } catch {}
}

// ---------- items ----------
const vuil = new Set();   // ids die hier gewijzigd zijn sinds het laatste wegschrijven
const log = (i, tekst) => { vuil.add(i.id); i.log = [...(i.log || []), { t: new Date(kluisHaak.nu()).toISOString(), tekst: String(tekst).slice(0, 200) }].slice(-50); i.gewijzigd = new Date(kluisHaak.nu()).toISOString(); };
const vind = (id) => { const i = kluis.items.find(x => x.id === id); if (!i) throw new Error("onbekend item"); return i; };
/** voor = "" (algemeen) of aid (bij welke agent het hoort; alleen ter informatie: er gaat niets naar een AI) */
export async function itemErbij({ naam, soort = "api", waarde, voor = "", notitie = "" }, agentNaam = (a) => a) {
  naam = String(naam || "").trim().slice(0, 80); waarde = String(waarde || "");
  if (!naam || !waarde) throw new Error("geef een naam en een waarde");
  if (kluis.status === "geen") await maakOfOpen();   // standaard zonder wachtwoord: de eerste keer vanzelf
  if (waarde.length > 8000) throw new Error("waarde te lang (hooguit 8000 tekens)");
  const i = { id: nieuwId(), naam, soort: SOORTEN[soort] ? soort : "anders", waarde, voor: String(voor || ""), notitie: String(notitie || "").slice(0, 500), log: [] };
  log(i, i.voor ? `Aangemaakt, hoort bij ${agentNaam(i.voor)}` : "Aangemaakt");
  kluis.items.push(i); await bewaarKluis(); return i;
}
export async function itemWaarde(id, waarde) {
  const i = vind(id); waarde = String(waarde || ""); if (!waarde || waarde.length > 8000) throw new Error("geef een waarde (hooguit 8000 tekens)");
  if (i.waarde === waarde) return;
  i.waarde = waarde; log(i, "Waarde vervangen"); await bewaarKluis();
}
export async function itemWeg(id) {
  const i = vind(id);
  if (i.soort === GEHEIM) throw new Error("dit geheim gebruikt Tijdkompas zelf; het gaat weg als je het in Tijdkompas weghaalt (agent, link of koppeling)"); kluis.weg[id] = new Date(kluisHaak.nu()).toISOString(); kluis.items = kluis.items.filter(x => x !== i); await bewaarKluis();
}
/**
 * Geheimen die Tijdkompas nu al bewaart in de kluis zetten (kopie, als reserve): per agent de koppellink (gewoon + versleuteld) en
 * de API-sleutel van de automatische AI (uit het seintje-adres). Bestaat een item met die naam al, dan wordt alleen de waarde bijgewerkt.
 * agenten = [{ aid, naam, link, bus, apisleutel? }] → aantal nieuw/bijgewerkt
 */
export async function neemOver(agenten) {
  let n = 0;
  for (const a of agenten) {
    for (const [naam, soort, waarde] of [[`Koppellink ${a.naam}`, "ailink", [a.link, a.bus].filter(Boolean).join("\n")], [`API-sleutel automatische AI ${a.naam}`, "api", a.apisleutel || ""]]) {
      if (!waarde) continue;
      const er = kluis.items.find(i => i.naam === naam);
      if (er) { if (er.waarde !== waarde) { er.waarde = waarde; log(er, "Bijgewerkt vanuit Tijdkompas"); n++; } continue; }
      const i = { id: nieuwId(), naam, soort, waarde, voor: a.aid, notitie: "", log: [] }; log(i, "Overgenomen uit Tijdkompas"); kluis.items.push(i); n++;
    }
  }
  if (n) await bewaarKluis();
  return n;
}

// ---------- v211: geheimen van Tijdkompas zelf (js/geheimen.js) ----------
/** Wat er nu in de MAP staat (opnieuw gelezen en ontsleuteld, niet uit het geheugen): Map(ref → waarde) */
export async function geheimenInMap() {
  if (kluis.status !== "open" || !sleutel) throw new Error("de kluis is niet open");
  const b = await leesBestand(kluis.v);
  if (!b) return new Map();
  if (kenmerk(b.kdf) !== kenmerk(kdf)) throw new Error("de kluis is op een ander apparaat opnieuw beveiligd; open hem opnieuw");
  const x = await open(sleutel, b);
  return new Map((x.items || []).filter(i => i && i.soort === GEHEIM && typeof i.ref === "string" && typeof i.waarde === "string" && !(x.weg || {})[i.id]).map(i => [i.ref, i.waarde]));
}
/**
 * Geheimen [{ ref, naam, waarde }] in de kluis zetten of bijwerken (per ref), wegschrijven en teruglezen uit de map.
 * Haalt nooit iets weg. Geeft Map(ref → waarde) zoals het daarna in de map staat (alleen dát telt als 'bevestigd').
 */
export async function geheimenErin(lijst) {
  if (kluis.status === "geen") await maakOfOpen();
  if (kluis.status !== "open" || !sleutel) throw new Error("de kluis is niet open");
  let n = 0;
  for (const g of lijst) {
    if (!g?.ref || typeof g.waarde !== "string" || !g.waarde || g.waarde.length > 8000) continue;
    const er = kluis.items.find(i => i.soort === GEHEIM && i.ref === g.ref);
    if (er) { if (er.waarde !== g.waarde) { er.waarde = g.waarde; er.naam = String(g.naam || er.naam).slice(0, 80); log(er, "Bijgewerkt vanuit Tijdkompas"); n++; } continue; }
    const i = { id: nieuwId(), naam: String(g.naam || g.ref).slice(0, 80), soort: GEHEIM, ref: g.ref, waarde: g.waarde, voor: String(g.voor || ""), notitie: "", log: [] };
    log(i, "Overgenomen uit de Tijdkompas-cloud"); kluis.items.push(i); n++;
  }
  if (n) await bewaarKluis();
  return geheimenInMap();
}


// ---------- v212 koppelen fase 2/3: kluis van een ander (gelinkt) account lezen, en de kluis verhuizen ----------
/** Kenmerk van de open kluis (welke sleutel/beveiliging), als korte hash: zo kan een gelinkt account laten zien dat het
 *  precies deze kluis las, zonder dat er iets bruikbaars in de cloud komt. "" als de kluis niet open is. */
export async function kluisKenmerk() {
  if (kluis.status !== "open" || !kdf) return "";
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("tijdkompas-kluiskenmerk|" + (kluis.v?.id || "") + "|" + kenmerk(kdf))));
  return b64(h.subarray(0, 12)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/** Zelfde kenmerk voor een kluis van een ander account (plek = verbinding-id, k = kdf uit het bestand) */
async function kenmerkVan(plekId, k) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("tijdkompas-kluiskenmerk|" + plekId + "|" + kenmerk(k))));
  return b64(h.subarray(0, 12)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/**
 * v215: twee kluisbestanden in dezelfde map (dubbele map samengevoegd, of twee apparaten tegelijk). schil.js roept dit aan met
 * alle versies (oudste eerst). Kan Tijdkompas ze allemaal openen (accountsleutels uit de app-opslag, of de open kluis van dit
 * tabblad), dan één kluis met ALLE items: per item de nieuwste ('gewijzigd'); weg alleen als het wegzetten nieuwer is dan de
 * laatste wijziging. Versleuteld met de beveiliging van dit tabblad (anders die van de oudste). De andere bestanden blijven
 * bewaard als tijdkompas-kluis-oud-….json (schil.js). Kan een versie niet open (ander kluiswachtwoord, sleutel kwijt), dan niet
 * samenvoegen: de kluis die dit tabblad gebruikt (anders de nieuwste) houdt de naam, de andere blijven bewaard. Nooit iets weg.
 */
async function voegKluizenSamen(v, versies) {
  const hier = (b) => sleutel && kluis.v?.id === v.id && kenmerk(b.kdf) === kenmerk(kdf);
  const delen = [];
  let sl = null;
  for (const x of versies) {
    let b = null; try { b = JSON.parse(x.tekst); } catch {}
    if (!isBestand(b)) return null;
    let key = hier(b) ? sleutel : null;
    if (!key && b.kdf.alg === "accountsleutel") {
      sl ||= await sleutelsLees(v).catch(() => ({}));
      if (sl[b.kdf.id]) key = await importeer(unb64(sl[b.kdf.id]));
    }
    let inh = null;
    if (key) try { inh = await open(key, b); } catch {}
    delen.push({ x, b, key, inh });
  }
  const eigen = delen.find(d => hier(d.b));
  if (delen.some(d => !d.inh)) return eigen ? { hoofd: eigen.x.id } : null;
  const doel = eigen || delen[0], per = new Map(), weg = {};
  const t = (w) => String(w || "");
  for (const d of delen) {
    for (const [id, w] of Object.entries(d.inh.weg || {})) if (t(w) > t(weg[id])) weg[id] = w;
    for (const i of d.inh.items || []) if (i?.id && (!per.has(i.id) || t(i.gewijzigd) > t(per.get(i.id).gewijzigd))) per.set(i.id, i);
  }
  const items = [...per.values()].filter(i => !weg[i.id] || t(i.gewijzigd) > t(weg[i.id]));
  for (const i of items) delete weg[i.id];
  // dit tabblad straks de samengevoegde stand laten lezen (niet nu: we zitten binnen het slot van de map)
  if (kluis.v?.id === v.id) setTimeout(() => { (kluis.status === "open" ? kluisVernieuw() : kluisStart()).catch(() => {}); }, 0);
  return { hoofd: doel.x.id, tekst: JSON.stringify(await sluitMet(doel.key, doel.b.kdf, { items, weg })) };
}
samenvoegers.set(KLUISBESTAND, voegKluizenSamen);

/**
 * Alleen lezen: de kluis van een ander account (v = verbinding met toegang tot zijn map, zie koppeling.js vraagToegang).
 * Raakt de eigen kluis van dit tabblad niet. → { status: "open"|"geen"|"dicht"|"sleutelWeg"|"toestemming", geheimen: Map(ref → waarde), kenmerk, fout }
 * Met een kluiswachtwoord (extra beveiliging) is dat wachtwoord nodig; de afgeleide sleutel wordt (niet-exporteerbaar) onthouden.
 */
export async function leesKluisVan(v, wachtwoord = "") {
  const r = await openVan(v, wachtwoord);
  const geheimen = r.x ? new Map((r.x.items || []).filter(i => i && i.soort === GEHEIM && typeof i.ref === "string" && typeof i.waarde === "string" && !(r.x.weg || {})[i.id]).map(i => [i.ref, i.waarde])) : new Map();
  return { status: r.status, geheimen, kenmerk: r.kenmerk || "", fout: r.fout || "" };
}
async function openVan(v, wachtwoord = "") {
  const leeg = (status, fout = "") => ({ status, fout });
  if (!kluisHaak.mag()) return leeg("beheerder");
  let b;
  try { b = await leesBestand(v); } catch (e) { return leeg(geenToestemming(e) ? "toestemming" : "fout", String(e?.message || e)); }
  if (!b) return leeg("geen");
  const plek = "fam:" + v.id, km = await kenmerkVan(v.id, b.kdf);
  let key = null;
  const k = await idbPak(plek);
  if (k?.key && k.zout === kenmerk(b.kdf)) key = k.key;
  try {
    if (!key && b.kdf.alg === "accountsleutel") key = await accountSleutel(v, b.kdf.id);
    if (!key && wachtwoord) key = await afleiden(wachtwoord, unb64(b.kdf.zout), +b.kdf.iter);
  } catch (e) { return leeg(geenToestemming(e) ? "toestemming" : e.weg ? "sleutelWeg" : "fout", String(e?.message || e)); }
  if (!key) return leeg("dicht", "deze kluis heeft een kluiswachtwoord");
  let x;
  try { x = await open(key, b); } catch { await idbWeg(plek); return leeg("dicht", wachtwoord ? "verkeerd kluiswachtwoord" : "de kluis kon niet worden geopend"); }
  await idbZet(plek, { key, zout: kenmerk(b.kdf) });
  return { status: "open", x, key, k: { ...b.kdf }, kenmerk: km };
}
/**
 * Fase 3: de (open) kluis naar een andere plek (naar = verbinding) verhuizen, zonder iets kwijt te raken:
 *  1. staat er daar al een kluis: die openen en samenvoegen (niets valt weg); anders een nieuwe met een eigen accountsleutel
 *     in de app-opslag van dát account (met kluiswachtwoord: dezelfde beveiliging),
 *  2. wegschrijven en teruglezen: elk item (en elk geheim met zijn waarde) moet er daarna staan,
 *  3. pas dan wisselt deze kluis van plek. De oude kluis blijft ongewijzigd staan (reserve).
 * Lukt iets niet, dan gooit het een fout en blijft alles zoals het was.
 * v225: in twee stappen, zodat een verhuizing van je hele hoofdopslag eerst ALLES kan kopiëren en controleren en pas daarna
 * omzet: kluisNaar (stap 1 en 2: kopiëren en controleren, deze kluis blijft waar hij is) en kluisWissel (stap 3).
 */
const afdrukItems = () => JSON.stringify([kluis.items.map(i => [i.id, i.waarde, i.gewijzigd || ""]), kluis.weg]);
export async function kluisNaar(naar) {
  if (kluis.status !== "open" || !sleutel) throw new Error("open eerst de kluis");
  if (!naar || naar.id === kluis.v?.id) return null;
  await bewaarKluis({ alleenLezen: true });   // eerst de nieuwste stand van de oude plek (daar alleen schrijven als hier iets nieuw is)
  const items = kluis.items.map(i => ({ ...i })), weg = { ...kluis.weg };
  let key, k, items2 = items;
  const daar = await leesBestand(naar);
  if (daar) {
    const r = await openVan(naar);
    if (r.status !== "open") throw new Error("op de nieuwe plek staat al een kluis die Tijdkompas niet kan openen (" + (r.fout || r.status) + "); er is niets veranderd");
    key = r.key; k = r.k;
    const per = new Map((r.x.items || []).map(i => [i.id, i]));
    for (const i of items) per.set(i.id, i);                       // wat hier staat wint, de rest van daar blijft
    Object.assign(weg, r.x.weg || {}, kluis.weg);
    const eigen = new Set(items.map(i => i.id));
    items2 = [...per.values()].filter(i => eigen.has(i.id) || !weg[i.id]);
  } else if (kdf.alg === "accountsleutel") ({ key, k } = await nieuweAccountSleutel(naar));
  else { key = sleutel; k = { ...kdf }; }
  await kluisHaak.schrijf(naar, KLUISBESTAND, JSON.stringify(await sluitMet(key, k, { items: items2, weg })));
  // teruglezen: alles moet er staan
  const terug = await leesBestand(naar), x = terug && await open(key, terug).catch(() => null);
  const daarIds = new Map((x?.items || []).map(i => [i.id, i]));
  const mist = kluis.items.filter(i => daarIds.get(i.id)?.waarde !== i.waarde);
  if (!x || mist.length) throw new Error(`de kluis op de nieuwe plek is niet compleet (${mist.length} ${mist.length === 1 ? "item ontbreekt" : "items ontbreken"}); er is niets veranderd`);
  return { naar, key, k, x, items: daarIds.size, van: kluis.v, afdruk: afdrukItems() };
}
/** Stap 3: deze kluis gebruikt voortaan de plek uit kluisNaar. Veranderde de kluis intussen (item erbij in een ander tabblad of
 *  hier), dan eerst nog een keer kopiëren, zodat er niets achterblijft op de oude plek. */
export async function kluisWissel(r) {
  if (!r) return null;
  if (kluis.status === "open" && kluis.v?.id !== r.naar.id && afdrukItems() !== r.afdruk) r = await kluisNaar(r.naar) || r;
  sleutel = r.key; kdf = r.k; kluis.v = r.naar; kluis.modus = r.k?.alg === "accountsleutel" ? "account" : "wachtwoord"; zetInhoud(r.x);
  await idbZet(idbSleutel(r.naar), { key: r.key, zout: kenmerk(r.k) });
  meld();
  return r;
}
export async function kluisVerhuis(naar) {
  const r = await kluisNaar(naar);
  if (!r) return { verhuisd: false };
  await kluisWissel(r);
  return { verhuisd: true, van: r.van, naar, items: r.items };
}
