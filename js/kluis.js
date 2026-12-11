// Tijdkompas — sleutelkluis (v201, op test). API-sleutels en tokens van diensten (Grok, OpenAI …) en AI-links, versleuteld in je
// EIGEN map Tijdkompas (Google Drive drive.file / OneDrive Apps › Tijdkompas). Nooit in Firestore, KV, logs of leesbaar op je Drive.
//
//  - Versleuteling volledig in de browser: AES-GCM 256 met een sleutel uit je kluiswachtwoord (PBKDF2-SHA-256, 600.000 rondes,
//    eigen zout). Het wachtwoord gaat nergens heen. Kwijt = de kluis is niet meer te openen (niemand kan je helpen; bewust).
//  - Onthouden op dit apparaat (optioneel): alleen de afgeleide sleutel als NIET-exporteerbare CryptoKey in IndexedDB. Een script
//    kan hem gebruiken maar niet uitlezen; wissen met 'Vergeet op dit apparaat'.
//  - Voor de geheimen die jij (en de app) gebruikt: koppellinks van je AI-agenten en API-sleutels voor de automatische AI.
//    Een item kan bij een agent horen ('voor') of algemeen zijn. Elke wijziging komt in het logboek van het item (in de kluis).
//  - Bewust GEEN uitlevering van ruwe sleutels aan een AI: een AI krijgt alleen zijn eigen koppellink; diensten gebruikt hij via
//    Tijdkompas/het doorgeefluik namens hem (zoals /auto). Zo kan een AI een sleutel niet lekken of ergens anders gebruiken.
//  - Beleid per omgeving (omgeving.js): in een beheerde omgeving (testbv/kantoor) nooit in een privé-Drive; daar regelt de beheerder
//    geheimen en koppelingen (komt met de kantoor-backend). Dan staat de kluis hier uit (status 'beheerder').
import { schilVerbindingen, schrijfInMap, leesUitMap } from "./schil.js";
import { beleid } from "./omgeving.js";

export const KLUISBESTAND = "tijdkompas-kluis.json";
export const ITER = 600000;
export const SOORTEN = { ailink: "Koppellink AI-agent", api: "API-sleutel (automatische AI)", token: "Token", anders: "Anders" };
const MIN_WACHTWOORD = 12;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u8) => { let t = ""; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(t); };
const unb64 = (s) => Uint8Array.from(atob(String(s || "")), c => c.charCodeAt(0));
const nieuwId = () => "k" + b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[+/=]/g, "").slice(0, 12);

/** Toestand in het geheugen van dit tabblad (NIET in opslag.d: dat gaat naar Firestore) */
export const kluis = { status: "onbekend", items: [], weg: {}, fout: "", v: null };   // status: onbekend | geen | dicht | open | geenMap | beheerder
let sleutel = null, zout = null, rondes = ITER;
const luisteraars = new Set();
export const opKluis = (f) => luisteraars.add(f);
const meld = () => { for (const f of luisteraars) try { f(); } catch {} };
export const kluisHaak = { mag: () => beleid.kluisEigenOpslag !== false, verbinding: () => schilVerbindingen()[0] || null, lees: leesUitMap, schrijf: schrijfInMap, idb: () => globalThis.indexedDB, nu: () => Date.now() };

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
const isBestand = (b) => b && b.tk === "kluis" && b.v === 1 && b.kdf?.alg === "PBKDF2-SHA-256" && +b.kdf.iter >= 100000 && b.kdf.zout && b.iv && b.ct;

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
    if (!b) { kluis.status = "geen"; meld(); return; }
    const k = await idbPak(idbSleutel(v));
    if (k?.key && k.zout === b.kdf.zout) {
      try { zetInhoud(await open(k.key, b)); sleutel = k.key; zout = unb64(b.kdf.zout); rondes = +b.kdf.iter; kluis.status = "open"; kluis.fout = ""; meld(); return; }
      catch { await idbWeg(idbSleutel(v)); }   // wachtwoord elders gewijzigd: opnieuw vragen
    }
    kluis.status = "dicht"; meld();
  } catch (e) { kluis.fout = String(e?.message || e); kluis.status = "dicht"; meld(); }
}
export async function kluisMaak(wachtwoord, onthoud = false) {
  if (!kluisHaak.mag()) throw new Error("in deze omgeving regelt de beheerder sleutels en tokens");
  const v = kluisHaak.verbinding(); if (!v) throw new Error("zet eerst 'Je eigen opslag' aan (Instellingen → Agenda's & accounts)");
  if (String(wachtwoord || "").length < MIN_WACHTWOORD) throw new Error(`kies een kluiswachtwoord van minstens ${MIN_WACHTWOORD} tekens`);
  if (await leesBestand(v)) throw new Error("er staat al een kluis in je map; open die met je kluiswachtwoord");
  zout = crypto.getRandomValues(new Uint8Array(16)); rondes = ITER;
  sleutel = await afleiden(wachtwoord, zout, rondes); kluis.v = v;
  zetInhoud({ items: [], weg: {} });
  await kluisHaak.schrijf(v, KLUISBESTAND, JSON.stringify(await sluit(sleutel, zout, rondes, { items: [], weg: {} })));
  if (onthoud) await idbZet(idbSleutel(v), { key: sleutel, zout: b64(zout) });
  kluis.status = "open"; kluis.fout = ""; meld();
}
export async function kluisOpen(wachtwoord, onthoud = false) {
  if (!kluisHaak.mag()) throw new Error("in deze omgeving regelt de beheerder sleutels en tokens");
  const v = kluisHaak.verbinding(); if (!v) throw new Error("zet eerst 'Je eigen opslag' aan");
  const b = await leesBestand(v); if (!b) throw new Error("er is nog geen kluis");
  const z = unb64(b.kdf.zout), key = await afleiden(wachtwoord, z, +b.kdf.iter);
  let x; try { x = await open(key, b); } catch { throw new Error("verkeerd kluiswachtwoord"); }
  sleutel = key; zout = z; rondes = +b.kdf.iter; kluis.v = v; zetInhoud(x);
  if (onthoud) await idbZet(idbSleutel(v), { key, zout: b.kdf.zout });
  kluis.status = "open"; kluis.fout = ""; meld();
}
/** Dichtdoen in dit tabblad; 'vergeet' haalt ook de onthouden sleutel van dit apparaat weg */
export async function kluisDicht(vergeet = false) {
  if (vergeet) await idbWeg(idbSleutel(kluis.v));
  sleutel = null; kluis.items = []; kluis.weg = {}; kluis.status = kluis.status === "open" ? "dicht" : kluis.status; meld();
}
export const kluisOnthouden = async () => !!(await idbPak(idbSleutel(kluis.v)))?.key;

/** Wegschrijven: eerst de versie in de map lezen en samenvoegen (ander apparaat kan tussendoor iets gewijzigd hebben), per item de nieuwste */
async function bewaarKluis() {
  if (kluis.status !== "open" || !sleutel) throw new Error("de kluis is dicht");
  const v = kluis.v;
  try {
    const b = await leesBestand(v);
    if (b && b.kdf.zout === b64(zout)) {
      const daar = await open(sleutel, b);
      // wat hier gewijzigd is wint (niet op klok: klokken van apparaten lopen niet gelijk); de rest komt uit de map
      const weg = { ...(daar.weg || {}), ...kluis.weg }, per = new Map();
      for (const i of daar.items || []) per.set(i.id, i);
      for (const i of kluis.items) if (vuil.has(i.id) || !per.has(i.id)) per.set(i.id, i);
      kluis.weg = weg; kluis.items = [...per.values()].filter(i => !weg[i.id]);
    }
  } catch {}
  await kluisHaak.schrijf(v, KLUISBESTAND, JSON.stringify(await sluit(sleutel, zout, rondes, { items: kluis.items, weg: kluis.weg })));
  vuil.clear(); meld();
}
/** Nieuwste versie uit de map halen (bijv. bij het openen van Instellingen) */
export async function kluisVernieuw() {
  if (kluis.status !== "open" || !sleutel) return;
  try { const b = await leesBestand(kluis.v); if (b && b.kdf.zout === b64(zout)) { zetInhoud(await open(sleutel, b)); meld(); } } catch {}
}

// ---------- items ----------
const vuil = new Set();   // ids die hier gewijzigd zijn sinds het laatste wegschrijven
const log = (i, tekst) => { vuil.add(i.id); i.log = [...(i.log || []), { t: new Date(kluisHaak.nu()).toISOString(), tekst: String(tekst).slice(0, 200) }].slice(-50); i.gewijzigd = new Date(kluisHaak.nu()).toISOString(); };
const vind = (id) => { const i = kluis.items.find(x => x.id === id); if (!i) throw new Error("onbekend item"); return i; };
/** voor = "" (algemeen) of aid (bij welke agent het hoort; alleen ter informatie: er gaat niets naar een AI) */
export async function itemErbij({ naam, soort = "api", waarde, voor = "", notitie = "" }, agentNaam = (a) => a) {
  naam = String(naam || "").trim().slice(0, 80); waarde = String(waarde || "");
  if (!naam || !waarde) throw new Error("geef een naam en een waarde");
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
  const i = vind(id); kluis.weg[id] = new Date(kluisHaak.nu()).toISOString(); kluis.items = kluis.items.filter(x => x !== i); await bewaarKluis();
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
