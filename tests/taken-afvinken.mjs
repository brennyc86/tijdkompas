// Tijdkompas — test spoedfix v204: taken afvinken tussen Tijdkompas en Google Taken.
//  T1 afgevinkt in Google → na synchroniseren ook klaar in Tijdkompas, en "Laatst" (takenSync) bijgewerkt
//  T2 hetzelfde, maar tijdens het synchroniseren komt er een nieuwe versie uit de cloud binnen (opslag.d wordt vervangen,
//     zoals bij elke Firestore-snapshot): de uitkomst (klaar, takenSync, afdruk) mag niet in de oude kopie verdwijnen
//  T3 afgevinkt in Tijdkompas → naar Google als completed
//  T4 het venster-slot: een slot van een ander venster blokkeert een gewone (automatische) ronde, maar niet de knop;
//     een slot met een onmogelijk verre eindtijd (klok van een ander apparaat loopt voor) telt niet; na afloop is het slot vrij
// Draai met:  cd tests && node taken-afvinken.mjs
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const V = "google:test@example.com";
const mem = { tk_verbindingen: JSON.stringify([{ id: V, soort: "google", email: "test@example.com", naam: "Test", doelen: ["agenda", "taken"], token: "nep", verloopt: Date.now() + 3600e3 }]) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: () => null, length: 0 });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {} });
zet("addEventListener", () => {});

// nagebootste Google Taken
const google = new Map([["g1", { id: "g1", title: "Demo: boodschappen", status: "needsAction" }]]);
let snapshotTijdensOphalen = false, patches = [], uitgesteld = false;
const data = await import(ROOT + "/js/data.js"), { opslag } = data;
zet("fetch", async (url, o = {}) => {
  url = String(url); const m = (o.method || "GET").toUpperCase();
  if (url.includes("/users/@me/lists")) return new Response(JSON.stringify({ items: [{ id: "L1", title: "Werk" }] }));
  if (m === "GET" && /\/lists\/L1\/tasks\?/.test(url)) {
    // zoals een Firestore-snapshot die tijdens het ophalen binnenkomt: de hele data wordt een nieuw object
    // (cloud.js bouw: wacht zolang er afgestemd wordt; daarna bouwt hij opnieuw)
    if (snapshotTijdensOphalen) { if (data.afstemmenBezig?.()) uitgesteld = true; else opslag.vervang(JSON.parse(JSON.stringify(opslag.d)), { stil: true }); }
    return new Response(JSON.stringify({ items: [...google.values()] }));
  }
  const pm = url.match(/\/lists\/L1\/tasks\/([^?]+)$/);
  if (m === "PATCH" && pm) { const b = JSON.parse(o.body); patches.push({ id: pm[1], ...b }); Object.assign(google.get(pm[1]), { title: b.title, status: b.status, completed: b.status === "completed" ? new Date().toISOString() : undefined }); return new Response(JSON.stringify(google.get(pm[1]))); }
  return new Response("{}", { status: 404 });
});

const ts = await import(ROOT + "/js/takensync.js");
const d = () => opslag.d;
d().overzichten = [{ id: "werk", naam: "Werk", modus: "vrij", tijden: [] }];
d().taken = [{ id: "t1", type: "taak", titel: "Demo: boodschappen", status: "open", overzicht: "werk", ext: { bron: V + "|L1", id: "g1" } }];
d().projecten = []; d().takenlijsten = { [V + "|L1"]: { lijst: "werk", bekend: ["g1"], naam: "Werk" } };
const taak = () => d().taken.find(t => t.id === "t1");
let r = await ts.syncTaken({});
if (r.fouten.length) fout("voorbereiding: " + r.fouten.join("; "));

// T1
google.get("g1").status = "completed"; google.get("g1").completed = new Date().toISOString();
d().takenSync = "2026-12-11T21:52:00.000Z";
r = await ts.syncTaken({});
if (taak()?.status !== "klaar") fout("T1: in Google afgevinkt, maar in Tijdkompas nog " + taak()?.status);
if (d().takenSync === "2026-12-11T21:52:00.000Z") fout("T1: 'Laatst' niet bijgewerkt");

// T2: zelfde met een snapshot halverwege
google.get("g1").status = "needsAction"; delete google.get("g1").completed;
await ts.syncTaken({});                                        // weer open (uit Google)
if (taak()?.status !== "open") fout("T2-voorbereiding: weer open in Google, hier " + taak()?.status);
google.get("g1").status = "completed"; google.get("g1").completed = new Date().toISOString();
d().takenSync = "2026-12-11T21:52:00.000Z"; snapshotTijdensOphalen = true; patches = [];
r = await ts.syncTaken({}); snapshotTijdensOphalen = false;
if (taak()?.status !== "klaar") fout("T2: snapshot tijdens synchroniseren: taak in Tijdkompas nog " + taak()?.status);
if (uitgesteld && data.afstemmenBezig()) fout("T2: na afloop staat 'afstemmen' nog aan (cloud blijft wachten)");
if (!/function bouw\(\) \{[^}]*\n\s*if \(afstemmenBezig\(\)\)/.test((await import("fs")).readFileSync(ROOT + "/js/cloud.js", "utf8"))) fout("T2: cloud.js bouw wacht niet tijdens het afstemmen");
if (d().takenSync === "2026-12-11T21:52:00.000Z") fout("T2: snapshot tijdens synchroniseren: 'Laatst' niet bijgewerkt (uitkomst in de oude kopie beland)");
// volgende ronde zonder wijzigingen: niets terugzetten naar Google (anders wordt hij daar weer 'open')
patches = [];
await ts.syncTaken({});
if (patches.some(p => p.status !== "completed")) fout("T2: Tijdkompas zette de taak in Google terug op open");

// T3: afvinken in Tijdkompas → Google
google.get("g1").status = "needsAction"; delete google.get("g1").completed;
await ts.syncTaken({});
const { rondAf } = await import(ROOT + "/js/data.js");
rondAf(taak(), null); patches = [];
await ts.syncTaken({});
if (!patches.some(p => p.id === "g1" && p.status === "completed") || google.get("g1").status !== "completed") fout("T3: afvinken in Tijdkompas ging niet als completed naar Google");

// T4: slot
const nu = Date.now();
if (!ts.slotVrij(null, "ik", nu)) fout("T4: geen slot = niet vrij");
if (ts.slotVrij({ id: "ander", tot: nu + 60e3 }, "ik", nu)) fout("T4: slot van een ander venster genegeerd bij een automatische ronde");
if (!ts.slotVrij({ id: "ander", tot: nu + 60e3 }, "ik", nu, true)) fout("T4: de knop 'Taken synchroniseren' wordt door een ander venster geblokkeerd");
if (!ts.slotVrij({ id: "ander", tot: nu + 3 * 3600e3 }, "ik", nu)) fout("T4: slot met een klok die uren voorloopt blokkeert");
if (!ts.slotVrij({ id: "ander", tot: nu - 1 }, "ik", nu)) fout("T4: verlopen slot blokkeert");

console.log(fouten.length ? "✗ taken-afvinken-test MISLUKT:\n- " + fouten.join("\n- ") : "✓ taken-afvinken-test geslaagd");
process.exit(fouten.length ? 1 : 0);
