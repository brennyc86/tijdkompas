// Tijdkompas — test v226: geen enkel Microsoft-recht dat met mail te maken heeft (js/koppeling.js).
// Tot v225 vroeg de agenda-koppeling ook MailboxSettings.Read, alleen om de kleuren van je Outlook-categorieën op te halen
// (/me/outlook/masterCategories). Nagebootst: MSAL (welke rechten er gevraagd worden; een stille sleutel alleen als die rechten al
// gegeven zijn, anders "Sessie verlopen") en Microsoft Graph. Geen echte diensten.
//  R1 in de code staat nergens meer een mailrecht of een mail-adres van Graph (MailboxSettings, Mail.*, masterCategories, mailFolders)
//  R2 nieuwe koppeling (agenda + taken + schijf) en toegang tot een ander account: precies User.Read, Calendars.ReadWrite,
//     Tasks.ReadWrite, Files.ReadWrite.AppFolder; nooit iets met mail
//  R3 bestaande koppeling die MailboxSettings.Read al had: afspraken ophalen werkt gewoon, zonder venster en zonder "Sessie verlopen",
//     en masterCategories wordt niet meer gevraagd
//  R4 kleuren van Outlook-categorieën uit de vaste tabel: standaardnamen (NL/EN) en kale kleurnamen → preset-kleur;
//     eigen namen ("Werk", "Groen project") → geen eigen kleur (dan de kleur van Tijdkompas); eerste bekende categorie telt
//  R5 koppeling zónder het oude recht (nieuwe toestemming, alleen de vier rechten): ook geen venster, geen "Sessie verlopen"
//     en dezelfde kleuren; elke stille aanvraag vraagt alleen de nieuwe set
//  R6 Google Agenda ongewijzigd: kleuren van afspraken via /colors
// Draai met:  cd tests && node outlook-rechten.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x), ok = (x) => console.log("  ✓ " + x);
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
const VG = { id: "google:ik@example.com", soort: "google", email: "ik@example.com", naam: "Ik", doelen: ["agenda"], token: "gtok", verloopt: Date.now() + 24 * 3600e3 };
const VM = { id: "ms:ik@werk.nl", soort: "ms", email: "ik@werk.nl", naam: "Ik", doelen: ["agenda", "taken", "schijf"], homeAccountId: "h1" };
const mem = { tk_verbindingen: JSON.stringify([VG, VM]), tk_schilacc: JSON.stringify([VM.id]) };   // ook de eigen map (doel "map") aan
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://test.tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {}, visibilityState: "visible", scripts: [] });
zet("addEventListener", () => {});
zet("confirm", () => false);
zet("indexedDB", undefined);
console.warn = () => {};
process.on("unhandledRejection", e => fout("onverwacht: " + (e?.stack || e?.message || e)));

// ---------- nagebootste MSAL: onthoudt welke rechten er gevraagd worden; een stille sleutel alleen als die rechten al gegeven zijn ----------
const MOET = ["User.Read", "Calendars.ReadWrite", "Tasks.ReadWrite", "Files.ReadWrite.AppFolder"];
const OUD = [...MOET, "MailboxSettings.Read"];   // toestemming van vóór v226
const msal = { gegeven: new Set(OUD), gevraagd: [], vensters: 0 };
const vraag = (soort, o) => { msal.gevraagd.push([soort, [...(o.scopes || [])]]); };
document.scripts = [{ src: pathToFileURL(ROOT + "/js/vendor/msal-browser-3.28.1.min.js").href, dataset: { geladen: "1" } }];
globalThis.msal = { PublicClientApplication: class {
  async initialize() {}
  getAccountByHomeId(h) { return h ? { homeAccountId: h, username: VM.email } : null; }
  async acquireTokenSilent(o) {
    vraag("stil", o);
    // zoals MSAL: een sleutel uit de cache geldt als hij minstens de gevraagde rechten heeft; anders is er toestemming nodig
    // (de app maakt daar "Sessie van … is verlopen" van)
    if (!o.scopes.every(s => msal.gegeven.has(s))) { const e = new Error("consent_required"); e.errorCode = "consent_required"; throw e; }
    return { accessToken: "ms-tok" };
  }
  async acquireTokenPopup(o) { vraag("venster", o); msal.vensters++; o.scopes.forEach(s => msal.gegeven.add(s)); return { accessToken: "ms-tok" }; }
  async ssoSilent(o) { vraag("sso", o); return { account: { homeAccountId: "h1", username: VM.email }, accessToken: "ms-tok" }; }
  async loginPopup(o) { vraag("login", o); msal.vensters++; o.scopes.forEach(s => msal.gegeven.add(s)); return { account: { homeAccountId: "h1", username: o.loginHint || VM.email }, accessToken: "ms-tok" }; }
  async clearCache() {}
} };

// ---------- nagebootste Graph en Google Agenda ----------
const graaf = [], antw = (x, status = 200) => new Response(x == null ? null : JSON.stringify(x), { status });
const dag = new Date(Date.now() + 864e5); dag.setUTCHours(0, 0, 0, 0);
const tijd = (u) => new Date(+dag + u * 3600e3).toISOString().replace("Z", "");
const EV = [
  ["e1", ["Rode categorie"]], ["e2", ["Blue category"]], ["e3", ["Groen"]], ["e4", ["Donkerblauw"]], ["e5", ["Dark red category"]],
  ["e6", ["Werk"]], ["e7", ["Groen project"]], ["e8", ["Werk", "Gele categorie"]], ["e9", ["Tijdkompas"]], ["e10", []],
  ["e11", ["Paarse Categorie"]], ["e12", ["Oranje"]], ["e13", ["Grijs"]], ["e14", ["Donker grijs"]], ["e15", ["Zwart"]],
].map(([id, categories], i) => ({ id, subject: "Afspraak " + id, start: { dateTime: tijd(8 + i * 0.5) }, end: { dateTime: tijd(8.25 + i * 0.5) },
  showAs: "busy", isAllDay: false, isCancelled: false, location: { displayName: "" }, categories, type: "singleInstance" }));
zet("fetch", async (url, o = {}) => {
  const u = new URL(String(url)), p = decodeURIComponent(u.pathname);
  if (u.host === "graph.microsoft.com") {
    graaf.push(p);
    if (o.headers?.Authorization !== "Bearer ms-tok") return antw({}, 401);
    // zonder het oude recht zou dit adres een 403 geven (en het had hier nooit mogen komen)
    if (/\/outlook\/|mail/i.test(p)) return antw({ error: { code: "ErrorAccessDenied", message: "Access is denied." } }, 403);
    if (/^\/v1\.0\/me\/calendars\/[^/]+\/calendarView$/.test(p)) return antw({ value: EV });
    return antw({}, 404);
  }
  if (u.host === "www.googleapis.com") {
    if (o.headers?.Authorization !== "Bearer gtok") return antw({}, 401);
    if (p === "/calendar/v3/colors") return antw({ event: { "5": { background: "#fbd75b" }, "11": { background: "#dc2127" } } });
    if (/^\/calendar\/v3\/calendars\/[^/]+\/events$/.test(p)) return antw({ items: [
      { id: "g1", status: "confirmed", summary: "Tandarts", start: { dateTime: dag.toISOString() }, end: { dateTime: new Date(+dag + 3600e3).toISOString() }, colorId: "11" },
      { id: "g2", status: "confirmed", summary: "Overleg", start: { dateTime: dag.toISOString() }, end: { dateTime: new Date(+dag + 3600e3).toISOString() } },
    ] });
    return antw({}, 404);
  }
  return antw({}, 404);
});

const K = await import(ROOT + "/js/koppeling.js");
const MAIL = /mail|outlook\/mastercategories/i;
const metMail = (lijst) => lijst.filter(([, s]) => s.some(x => /mail/i.test(x)));
const buitenSet = (lijst) => lijst.filter(([, s]) => s.some(x => !MOET.includes(x)));

// ---------- R1: niets met mail in de code ----------
{
  const bron = fs.readdirSync(ROOT + "/js").filter(f => f.endsWith(".js")).map(f => [f, fs.readFileSync(ROOT + "/js/" + f, "utf8")]);
  // alleen tekst tussen aanhalingstekens (rechten, adressen); commentaar mag het oude recht noemen
  const verboden = /["'`][^"'`\n]*(MailboxSettings|Mail\.(Read|Send|ReadWrite|ReadBasic)|masterCategories|mailFolders|\/me\/messages)[^"'`\n]*["'`]/;
  const f1 = bron.filter(([, t]) => verboden.test(t)).map(([f]) => f);
  if (f1.length) fout("R1: mailrecht of mail-adres in " + f1.join(", ")); else ok("R1 in js/ staat geen mailrecht en geen mail-adres van Graph");
  const regel = /const M_SCOPES = \{[^;]*\};/.exec(bron.find(([f]) => f === "koppeling.js")[1])?.[0] || "";
  if (!regel || /Mail/i.test(regel)) fout("R1: M_SCOPES: " + regel); else ok("R1 M_SCOPES zonder MailboxSettings.Read");
}

// ---------- R3: bestaande koppeling met het oude recht ----------
const van = new Date(+dag - 3600e3), tot = new Date(+dag + 24 * 3600e3);
let r3;
try { r3 = await K.haalAfspraken(VM, "CAL1", van, tot); } catch (e) { fout("R3: fout bij ophalen: " + (e?.message || e)); }
if (r3) {
  if (r3.length !== EV.length) fout("R3: " + r3.length + " afspraken in plaats van " + EV.length); else ok("R3 alle afspraken opgehaald (koppeling van vóór v226, met het oude recht)");
  if (graaf.some(p => MAIL.test(p))) fout("R3: Graph-adres met mail gevraagd: " + graaf.filter(p => MAIL.test(p)).join(", ")); else ok("R3 masterCategories (postvakinstellingen) niet meer gevraagd");
  if (msal.vensters) fout("R3: er ging een venster open"); else ok("R3 geen venster en geen 'Sessie verlopen' bij een koppeling die het recht al had");
  if (!r3.find(e => e.extId === "e9")?.eigen) fout("R3: categorie Tijdkompas niet als eigen blok herkend"); else ok("R3 categorie Tijdkompas = eigen blok (ongewijzigd)");
}

// ---------- R4: kleuren uit de vaste tabel ----------
const VERWACHT = { e1: "#d13438", e2: "#0078d4", e3: "#498205", e4: "#004e8c", e5: "#750b1c", e6: "", e7: "", e8: "#c19c00", e9: "", e10: "",
  e11: "#8764b8", e12: "#ca5010", e13: "#7a7574", e14: "#5d5a58", e15: "#393939" };
const kleurFout = (lijst) => Object.entries(VERWACHT).filter(([id, k]) => (lijst.find(e => e.extId === id)?.kleur ?? "?") !== k)
  .map(([id, k]) => `${id} (${EV.find(e => e.id === id).categories.join("+") || "geen"}): ${lijst.find(e => e.extId === id)?.kleur} ≠ ${k || "geen"}`);
if (r3) { const f = kleurFout(r3); if (f.length) fout("R4: " + f.join("; ")); else ok("R4 kleuren: standaardcategorieën NL/EN en kale kleurnamen → preset-kleur, eigen namen → kleur van Tijdkompas"); }
const los = { "Red Category": "#d13438", "rode categorie": "#d13438", "Yellow category": "#c19c00", "Gele categorie": "#c19c00", "Purple category": "#8764b8",
  "Orange category": "#ca5010", "Green category": "#498205", "Blauwe categorie": "#0078d4", "Groene categorie": "#498205", "Oranje categorie": "#ca5010",
  "Donkergroen": "#0b6a0b", "Dark Teal": "#005b70", "Teal": "#038387", "Cranberry": "#a4262c", "Werk": "", "": "", "Rood licht": "", "Privé": "", "Blauw!": "#0078d4", "Tijdkompas": "" };
const oK = K.outlookKleur || (() => "?");   // ontbreekt in v225
const fl = Object.entries(los).filter(([n, k]) => oK(n) !== k).map(([n, k]) => `"${n}": ${oK(n)} ≠ ${k || "geen"}`);
if (fl.length) fout("R4: " + fl.join("; ")); else ok("R4 vaste vertaling (outlookKleur) klopt voor " + Object.keys(los).length + " namen");
if (oK(undefined) !== "" || oK(null) !== "") fout("R4: lege naam geeft een kleur"); else ok("R4 geen naam → geen kleur, geen fout");

// ---------- R2: nieuwe koppeling en toegang tot een ander account ----------
msal.gevraagd.length = 0;
try {
  await K.koppelMs(["agenda", "taken", "schijf"], "ander@werk.nl");
  await K.vraagToegang({ id: "ms:los@werk.nl", soort: "ms", email: VM.email }, { stil: true });
  await K.vraagToegang({ id: "ms:los@werk.nl", soort: "ms", email: VM.email });
} catch (e) { fout("R2: " + (e?.stack || e?.message || e)); }
const login = msal.gevraagd.find(([s]) => s === "login")?.[1] || [];
if ([...new Set(login)].sort().join() !== [...MOET].sort().join()) fout("R2: koppelen vraagt " + login.join(", ")); else ok("R2 koppelen (agenda, taken, schijf) vraagt precies " + MOET.join(", "));
const soorten = new Set(msal.gevraagd.map(([s]) => s));
for (const s of ["login", "sso"]) if (!soorten.has(s)) fout("R2: geen aanvraag van soort " + s + " gezien");
if (metMail(msal.gevraagd).length) fout("R2: rechten met mail gevraagd: " + JSON.stringify(metMail(msal.gevraagd)));
else ok(`R2 ${msal.gevraagd.length} aanvragen bij Microsoft (koppelen, toegang stil en met venster): nooit iets met mail`);

// ---------- R5: koppeling zonder het oude recht (toestemming alleen voor de nieuwe set) ----------
msal.gegeven = new Set(MOET); msal.vensters = 0; msal.gevraagd.length = 0; graaf.length = 0;
let r5;
try { r5 = await K.haalAfspraken(VM, "CAL1", van, tot); } catch (e) { fout("R5: fout bij ophalen: " + (e?.message || e)); }
if (r5) {
  if (msal.vensters) fout("R5: er ging een venster open"); else ok("R5 koppeling met alleen de vier rechten: afspraken zonder venster en zonder 'Sessie verlopen'");
  const f = kleurFout(r5); if (f.length) fout("R5: " + f.join("; ")); else ok("R5 dezelfde kleuren");
  if (graaf.some(p => MAIL.test(p))) fout("R5: Graph-adres met mail gevraagd");
}
const stil = msal.gevraagd.filter(([s]) => s === "stil");
if (!stil.length) fout("R5: geen stille aanvraag gezien");
else if (buitenSet(stil).length) fout("R5: stille aanvraag buiten de nieuwe set: " + JSON.stringify(buitenSet(stil)));
else ok(`R5 elke stille aanvraag (${stil.length}) vraagt alleen ${[...new Set(stil.flatMap(([, s]) => s))].join(", ")}`);

// ---------- R6: Google ongewijzigd ----------
try {
  const g = await K.haalAfspraken(VG, "primary", van, tot);
  if (g.find(e => e.extId === "g1")?.kleur !== "#dc2127" || g.find(e => e.extId === "g2")?.kleur !== "") fout("R6: Google-kleuren: " + JSON.stringify(g.map(e => [e.extId, e.kleur])));
  else ok("R6 Google Agenda: kleur van een afspraak via /colors, zonder kleur leeg");
} catch (e) { fout("R6: " + (e?.message || e)); }

if (fouten.length) { console.log("\n✗ " + fouten.length + " fout(en):\n  - " + fouten.join("\n  - ")); process.exit(1); }
console.log("\n✓ outlook-rechten geslaagd");
