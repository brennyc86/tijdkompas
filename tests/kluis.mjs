// Tijdkompas — test v201 sleutelkluis (js/kluis.js). Draait in Actions.
//  K1 versleutelen: PBKDF2 600.000 rondes, AES-GCM; bestand zonder leesbare naam/waarde; verkeerd wachtwoord → fout; geknoeid → fout
//  K2 kluis maken/openen in de (nagebootste) eigen map; te kort wachtwoord geweigerd; geen map → status geenMap
//  K3 items met logboek; koppellinks en API-sleutels van de automatische AI overnemen (niet dubbel); dicht/open; samenvoegen
//     met een ander apparaat (wat hier gewijzigd is wint, niet de klok)
//  K4 er gaat niets uit de kluis naar een AI (cloud.js/brievenbus kent de kluis niet)
//  K5 beheerde omgeving (testbv): nooit een kluis in een privé-Drive; beleid per omgeving (ook 'Je eigen opslag')
//  K6 (v202) standaard zonder wachtwoord: accountsleutel in de app-opslag (Google appDataFolder / OneDrive approot), op het apparaat
//     als niet-exporteerbare CryptoKey; nieuw apparaat opent vanzelf; extra wachtwoord aan/uit; nooit overschrijven als een ander
//     apparaat de beveiliging veranderde; zonder toestemming drive.appdata niets schrijven
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
if (!globalThis.crypto) globalThis.crypto = (await import("node:crypto")).webcrypto;
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.message || e)));
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const mem = {};
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible" });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
zet("fetch", async () => new Response("{}"));
console.warn = () => {};

const K = await import(ROOT + "/js/kluis.js");
const B = await import(ROOT + "/js/bus.js");
const GEHEIM = "xai-GEHEIMEsleutel1234567890abcdef", WW = "paard batterij nietje correct";

// ---------- K1 ----------
{
  const zout = crypto.getRandomValues(new Uint8Array(16)), key = await K.afleiden(WW, zout, K.ITER);
  const b = await K.sluit(key, zout, K.ITER, { items: [{ id: "k1", naam: "Grok API-sleutel", waarde: GEHEIM }] });
  const t = JSON.stringify(b);
  if (K.ITER < 600000 || b.kdf.iter !== K.ITER || b.kdf.alg !== "PBKDF2-SHA-256") fout("K1: te weinig rondes of verkeerde kdf");
  if (t.includes("Grok") || t.includes("GEHEIM") || t.includes(WW)) fout("K1: leesbare inhoud in het kluisbestand");
  if ((await K.open(key, b)).items[0].waarde !== GEHEIM) fout("K1: terug openen klopt niet");
  let ok = false; try { await K.open(await K.afleiden("verkeerd wachtwoord!!", zout, K.ITER), b); } catch { ok = true; }
  if (!ok) fout("K1: verkeerd wachtwoord opende de kluis");
  ok = false; try { await K.open(key, { ...b, ct: b.ct.slice(0, -4) + "AAAA" }); } catch { ok = true; }
  if (!ok) fout("K1: geknoeid bestand werd geaccepteerd");
}

// ---------- K2 / K3 ----------
const map = new Map();
let verb = null, klok = Date.now();
K.kluisHaak.verbinding = () => verb;
K.kluisHaak.lees = async (v, naam) => map.get(v.id + "/" + naam) ?? null;
K.kluisHaak.schrijf = async (v, naam, tekst) => { map.set(v.id + "/" + naam, tekst); };
K.kluisHaak.nu = () => klok;
await K.kluisStart();
if (K.kluis.status !== "geenMap") fout("K2: zonder map niet 'geenMap': " + K.kluis.status);
verb = { id: "g1", soort: "google" };
await K.kluisStart();
if (K.kluis.status !== "geen") fout("K2: lege map niet 'geen': " + K.kluis.status);
let geweigerd = false; try { await K.kluisMaak("kort"); } catch { geweigerd = true; }
if (!geweigerd) fout("K2: te kort wachtwoord geaccepteerd");
await K.kluisMaak(WW);
if (K.kluis.status !== "open" || !map.has("g1/" + K.KLUISBESTAND)) fout("K2: kluis niet gemaakt");
const alg = await K.itemErbij({ naam: "Grok API-sleutel", soort: "api", waarde: GEHEIM });
const eigen = await K.itemErbij({ naam: "OpenAI token Claude", soort: "token", waarde: "sk-CLAUDE-ALLEEN", voor: "aClaude" });
if (map.get("g1/" + K.KLUISBESTAND).includes("GEHEIM") || map.get("g1/" + K.KLUISBESTAND).includes("Grok")) fout("K3: leesbare naam of waarde in de map");
if (!eigen.log?.some(l => /hoort bij aClaude/.test(l.tekst))) fout("K3: geen logregel bij aanmaken");
// overnemen uit Tijdkompas: koppellink + API-sleutel van de automatische AI; tweede keer niets dubbel
let n = await K.neemOver([{ aid: "aGrok", naam: "Grok", link: "https://w/ai/" + "g".repeat(40), bus: "https://w/bus/" + "g".repeat(40), apisleutel: "xai-AUTO123" }, { aid: "aClaude", naam: "Claude", link: "https://w/ai/c", bus: "", apisleutel: "" }]);
if (n !== 3 || !K.kluis.items.some(i => i.naam === "API-sleutel automatische AI Grok" && i.waarde === "xai-AUTO123" && i.voor === "aGrok")) fout("K3: overnemen klopt niet (" + n + ")");
n = await K.neemOver([{ aid: "aGrok", naam: "Grok", link: "https://w/ai/" + "g".repeat(40), bus: "https://w/bus/" + "g".repeat(40), apisleutel: "xai-AUTO123" }]);
if (n !== 0) fout("K3: tweede keer overnemen maakte dubbele items");
// dicht → niets in het geheugen; opnieuw open met wachtwoord → alles terug; verkeerd wachtwoord → fout
await K.kluisDicht();
if (K.kluis.items.length) fout("K3: dichte kluis houdt items in het geheugen");
geweigerd = false; try { await K.kluisOpen("helemaal verkeerd ww"); } catch { geweigerd = true; }
if (!geweigerd || K.kluis.status === "open") fout("K3: verkeerd wachtwoord opende de kluis");
await K.kluisOpen(WW);
if (K.kluis.items.length !== 5) fout("K3: na heropenen niet alles terug: " + K.kluis.items.length);

// ander apparaat voegt tussendoor iets toe (met een klok die achterloopt); hier wordt iets gewijzigd → beide blijven
{
  const b = JSON.parse(map.get("g1/" + K.KLUISBESTAND)), zout = Uint8Array.from(atob(b.kdf.zout), c => c.charCodeAt(0));
  const key = await K.afleiden(WW, zout, b.kdf.iter), x = await K.open(key, b);
  x.items.push({ id: "kAnder", naam: "Van ander apparaat", soort: "api", waarde: "w", voor: "", toegang: {}, log: [], gewijzigd: "2000-01-01T00:00:00.000Z" });
  map.set("g1/" + K.KLUISBESTAND, JSON.stringify(await K.sluit(key, zout, b.kdf.iter, x)));
  await K.itemWaarde(eigen.id, "sk-CLAUDE-ALLEEN-2");
  await K.kluisVernieuw();
  if (!K.kluis.items.some(i => i.id === "kAnder") || K.kluis.items.find(i => i.id === eigen.id)?.waarde !== "sk-CLAUDE-ALLEEN-2") fout("K3: samenvoegen met een ander apparaat verloor iets");
}

// ---------- K6 (v202) standaard zonder wachtwoord: accountsleutel in de app-opslag van je account ----------
{
  const opslag = new Map(), idb = new Map();
  const echtLees = K.kluisHaak.sleutelLees, echtSchrijf = K.kluisHaak.sleutelSchrijf;
  // de echte haak: Google zonder drive.appdata → status 'toestemming' (en NIETS geschreven)
  K.kluisHaak.idb = () => undefined;
  verb = { id: "g2", soort: "google", doelen: ["agenda", "taken"] };
  await K.kluisStart();
  geweigerd = false; try { await K.kluisMaak(); } catch (e) { geweigerd = /drive\.appdata/.test(e.message); }
  if (!geweigerd || map.has("g2/" + K.KLUISBESTAND)) fout("K6: zonder toestemming drive.appdata toch een kluis gemaakt");
  // nagebootste app-opslag + IndexedDB
  K.kluisHaak.sleutelLees = async (v) => opslag.get(v.id) ?? null;
  K.kluisHaak.sleutelSchrijf = async (v, t) => { opslag.set(v.id, t); };
  K.kluisHaak.idb = () => ({ open() { const r = {}; setTimeout(() => { r.result = { close() {}, transaction() { const tx = {}; const st = {
    get(k) { const q = { result: idb.get(k) }; setTimeout(() => tx.oncomplete()); return q; },
    put(v, k) { idb.set(k, v); setTimeout(() => tx.oncomplete()); return {}; }, delete(k) { idb.delete(k); setTimeout(() => tx.oncomplete()); return {}; } };
    tx.objectStore = () => st; return tx; } }; r.onsuccess(); }); return r; } });
  verb = { id: "g2", soort: "google", doelen: ["agenda", "taken", "schijf"] };
  await K.kluisStart();
  // eerste item: kluis gaat vanzelf aan, zonder wachtwoord
  await K.itemErbij({ naam: "Gemini API-sleutel", soort: "api", waarde: "AIza-GEHEIM-7" });
  const kb = JSON.parse(map.get("g2/" + K.KLUISBESTAND) || "{}"), sb = opslag.get("g2") || "";
  if (K.kluis.status !== "open" || K.kluis.modus !== "account" || kb.kdf?.alg !== "accountsleutel") fout("K6: kluis niet vanzelf aan zonder wachtwoord: " + K.kluis.status + "/" + K.kluis.modus);
  if (!JSON.parse(sb).sleutels?.[kb.kdf?.id]) fout("K6: accountsleutel niet in de app-opslag");
  if (JSON.stringify(kb).includes("AIza") || sb.includes("AIza")) fout("K6: leesbaar geheim in kluis- of sleutelbestand");
  const onth = [...idb.values()][0];
  if (!onth?.key || onth.key.extractable !== false || onth.key.type !== "secret") fout("K6: sleutel niet als niet-exporteerbare CryptoKey onthouden");
  // nieuw apparaat (lege IndexedDB): alleen ingelogd met hetzelfde account → kluis vanzelf open
  await K.kluisDicht(true); idb.clear();
  await K.kluisStart();
  if (K.kluis.status !== "open" || !K.kluis.items.some(i => i.waarde === "AIza-GEHEIM-7")) fout("K6: nieuw apparaat opent de kluis niet vanzelf: " + K.kluis.status);
  if (idb.size !== 1) fout("K6: nieuw apparaat onthoudt de sleutel niet");
  // extra beveiliging aan: wachtwoord, accountsleutel weg; nieuw apparaat moet het wachtwoord geven
  await K.kluisWachtwoordZet(WW);
  if (K.kluis.modus !== "wachtwoord" || Object.keys(JSON.parse(opslag.get("g2")).sleutels).length) fout("K6: accountsleutel niet weggehaald na wachtwoord");
  if (idb.size) fout("K6: sleutel nog onthouden na wachtwoord zonder 'onthoud'");
  await K.kluisDicht(true); await K.kluisStart();
  if (K.kluis.status !== "dicht") fout("K6: kluis met wachtwoord ging zonder wachtwoord open: " + K.kluis.status);
  await K.kluisOpen(WW);
  if (K.kluis.status !== "open" || !K.kluis.items.some(i => i.waarde === "AIza-GEHEIM-7")) fout("K6: openen met wachtwoord na omzetten mislukt");
  // en weer uit: terug naar de accountsleutel
  await K.kluisZonderWachtwoord();
  await K.kluisDicht(true); idb.clear(); await K.kluisStart();
  if (K.kluis.status !== "open" || K.kluis.modus !== "account") fout("K6: terug naar zonder wachtwoord mislukt: " + K.kluis.status);
  // ander apparaat zet tussendoor een wachtwoord → hier NIET overschrijven met de oude sleutel
  const voor = map.get("g2/" + K.KLUISBESTAND);
  { const z = crypto.getRandomValues(new Uint8Array(16)), key = await K.afleiden("ander ww van apparaat 2", z, K.ITER);
    map.set("g2/" + K.KLUISBESTAND, JSON.stringify(await K.sluit(key, z, K.ITER, { items: [{ id: "kX", naam: "x", waarde: "y" }], weg: {} }))); }
  const anders = map.get("g2/" + K.KLUISBESTAND);
  geweigerd = false; try { await K.itemErbij({ naam: "Nog een", waarde: "z" }); } catch { geweigerd = true; }
  await new Promise(r => setTimeout(r, 50));
  if (!geweigerd || map.get("g2/" + K.KLUISBESTAND) !== anders) fout("K6: kluis van een ander apparaat overschreven met een oude sleutel");
  // accountsleutel kwijt (bijv. ander account) → 'sleutelWeg', niets overschreven
  map.set("g2/" + K.KLUISBESTAND, voor); opslag.set("g2", JSON.stringify({ tk: "kluissleutel", v: 1, sleutels: {} })); idb.clear();
  await K.kluisStart();
  if (K.kluis.status !== "sleutelWeg" || map.get("g2/" + K.KLUISBESTAND) !== voor) fout("K6: verdwenen accountsleutel niet als 'sleutelWeg' gemeld: " + K.kluis.status);
  K.kluisHaak.sleutelLees = echtLees; K.kluisHaak.sleutelSchrijf = echtSchrijf; K.kluisHaak.idb = () => undefined;
  verb = { id: "g1", soort: "google" };
}

// ---------- K5 beheerde omgeving: nooit een privé-Drive ----------
K.kluisHaak.mag = () => false;
await K.kluisStart();
if (K.kluis.status !== "beheerder") fout("K5: beheerde omgeving zonder status 'beheerder': " + K.kluis.status);
geweigerd = false; try { await K.kluisOpen(WW); } catch { geweigerd = true; }
if (!geweigerd) fout("K5: kluis in een privé-Drive te openen in een beheerde omgeving");
const O = await import(ROOT + "/js/omgeving.js");
if (O.OMGEVINGEN.testbv.beleid.kluisEigenOpslag !== false || O.OMGEVINGEN.testbv.beleid.koppelenAlleenBeheerder !== true || O.OMGEVINGEN.testbv.beleid.eigenOpslag !== false || O.OMGEVINGEN.live.beleid.kluisEigenOpslag !== true) fout("K5: beleid per omgeving klopt niet");
// ---------- K4 er gaat niets uit de kluis naar een AI ----------
// v211: cloud.js kent de kluis zelf niet; alleen geheimen.js leest er de geheimen van Tijdkompas zelf uit (soort "geheim": wat
// eerder in de cloud stond, zoals de eigen koppellink van een agent), nooit de items die jij erin zet (API-sleutels e.d.).
const fsm = await import("fs");
const cloudBron = fsm.readFileSync(ROOT + "/js/cloud.js", "utf8"), gehBron = fsm.readFileSync(ROOT + "/js/geheimen.js", "utf8");
if (/from\s+["']\.\/kluis\.js["']|kluis\.items|itemWaarde|neemOver/.test(cloudBron)) fout("K4: cloud.js (AI-link/brievenbus) gebruikt de kluis");
if (/kluis\.items|itemWaarde|neemOver|itemErbij/.test(gehBron) || !/import \{ kluis, geheimenErin, geheimenInMap, opKluis, kluisHaak \} from "\.\/kluis\.js"/.test(gehBron)) fout("K4: geheimen.js leest meer uit de kluis dan de eigen geheimen van Tijdkompas");
const kluisBron = fsm.readFileSync(ROOT + "/js/kluis.js", "utf8");
if (!/i\.soort === GEHEIM && typeof i\.ref === "string"/.test(kluisBron)) fout("K4: geheimenInMap filtert niet op soort 'geheim'");

if (fouten.length) { console.log("✗ kluis-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ kluis-test geslaagd");
process.exit(0);
