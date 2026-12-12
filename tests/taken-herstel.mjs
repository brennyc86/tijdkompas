// Tijdkompas — test v206: herstel van koppelingen met Google Taken die door de oude fout (vóór v204) verloren gingen.
//  H1 de echte situatie: taak in Tijdkompas zonder Google-id, dezelfde taak in Google afgevinkt (en 'bekend') → opnieuw gekoppeld,
//     hier afgevinkt, en NIET in Google weggegooid (de oude code gooide hem daar weg als 'hier weggegooid')
//  H2 dubbel binnengekomen: origineel zonder koppeling + nieuwere kopie die aan de Google-taak hangt (en daar is afgevinkt)
//     → één item over (het origineel), met de koppeling, afgevinkt, notitie van beide, project en planning van het origineel behouden
//  H3 origineel open en gekoppeld aan een kopie in Google, terwijl de oorspronkelijke Google-taak is afgevinkt → hier afgevinkt
//     en de kopie in Google ook afgevinkt
//  H4 niet te gretig: een nieuwe "Boodschappen" wordt niet aan die van vorige week (al afgevinkt) gekoppeld en niet afgevinkt;
//     een overgeslagen taak wordt niet gekoppeld
//  H5 één keer per lijst automatisch; daarna alleen met de knop (herstel: true); melding met aantallen
// Draai met:  cd tests && node taken-herstel.mjs
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const V = "google:test@example.com", K = V + "|L1";
const mem = { tk_verbindingen: JSON.stringify([{ id: V, soort: "google", email: "test@example.com", naam: "Test", doelen: ["agenda", "taken"], token: "nep", verloopt: Date.now() + 3600e3 }]) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: () => null, length: 0 });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://tijdkompas.nl/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {} });
zet("addEventListener", () => {});

let google = new Map(), log = [];
const iso = (dagen) => new Date(Date.now() + dagen * 864e5).toISOString();
zet("fetch", async (url, o = {}) => {
  url = String(url); const m = (o.method || "GET").toUpperCase();
  if (url.includes("/users/@me/lists")) return new Response(JSON.stringify({ items: [{ id: "L1", title: "Werk" }] }));
  if (m === "GET" && /\/lists\/L1\/tasks\?/.test(url)) return new Response(JSON.stringify({ items: [...google.values()] }));
  const id = (url.match(/\/lists\/L1\/tasks\/([^?/]+)/) || [])[1];
  if (m === "DELETE" && id) { log.push(["DELETE", id]); google.delete(id); return new Response(null, { status: 204 }); }
  if (m === "PATCH" && id) { const b = JSON.parse(o.body); log.push(["PATCH", id, b.status]); Object.assign(google.get(id), { title: b.title, notes: b.notes, status: b.status, ...(b.status === "completed" ? { completed: google.get(id).completed || iso(0) } : {}) }); return new Response(JSON.stringify(google.get(id))); }
  if (m === "POST" && /\/lists\/L1\/tasks/.test(url)) { const b = JSON.parse(o.body), nid = "n" + (google.size + 1); log.push(["POST", nid, b.title]); google.set(nid, { id: nid, title: b.title, notes: b.notes, status: b.status }); return new Response(JSON.stringify({ id: nid })); }
  return new Response("{}", { status: 404 });
});

const data = await import(ROOT + "/js/data.js"), { opslag } = data;
const ts = await import(ROOT + "/js/takensync.js");
const d = () => opslag.d;
function begin(taken, gtaken, bekend, extra = {}) {
  d().overzichten = [{ id: "werk", naam: "Werk", modus: "vrij", tijden: [] }];
  d().projecten = []; d().taken = taken; d().planning = [];
  d().takenlijsten = { [K]: { lijst: "werk", bekend, naam: "Werk", ...extra } };
  google = new Map(gtaken.map(g => [g.id, g])); log = [];
}
const taak = (id) => d().taken.find(t => t.id === id);
const basis = (id, titel, extra = {}) => ({ id, type: "taak", titel, status: "open", overzicht: "werk", gemaakt: iso(-10), wie: [], ...extra });

// H1
begin([basis("t1", "Demo: boodschappen", { notitie: "melk, brood" })],
      [{ id: "g1", title: "Demo: boodschappen", status: "completed", completed: iso(-1) }], ["g1"]);
let r = await ts.syncTaken({});
if (taak("t1")?.status !== "klaar") fout("H1: taak niet afgevinkt (status " + taak("t1")?.status + ")");
if (taak("t1")?.ext?.id !== "g1") fout("H1: niet opnieuw gekoppeld aan g1");
if (!google.has("g1") || log.some(l => l[0] === "DELETE")) fout("H1: de taak werd in Google weggegooid");
if (log.some(l => l[0] === "POST")) fout("H1: er werd een nieuwe kopie in Google gemaakt");
if (taak("t1")?.notitie !== "melk, brood") fout("H1: lokale notitie kwijt");
if (r.gekoppeld !== 1) fout("H1: melding telt " + r.gekoppeld + " opnieuw gekoppeld");

// H2
begin([basis("t1", "Offerte maken", { notitie: "voor Jansen", project: "p1" }),
       basis("t2", "Offerte maken", { gemaakt: iso(-2), notitie: "uit Google", ext: { bron: K, id: "g1", h: "x" } })],
      [{ id: "g1", title: "Offerte maken", notes: "uit Google", status: "completed", completed: iso(-1) }], ["g1"]);
d().planning = [{ id: "b1", item: "t1", start: iso(1), eind: iso(1.05), overzicht: "werk" }];
r = await ts.syncTaken({});
if (d().taken.length !== 1 || !taak("t1")) fout("H2: niet samengevoegd tot het origineel (" + d().taken.map(t => t.id).join(",") + ")");
if (taak("t1")?.ext?.id !== "g1" || taak("t1")?.status !== "klaar") fout("H2: origineel niet gekoppeld of niet afgevinkt");
if (!/voor Jansen/.test(taak("t1")?.notitie || "") || !/uit Google/.test(taak("t1")?.notitie || "") || taak("t1")?.project !== "p1") fout("H2: lokale extra's kwijt: " + JSON.stringify(taak("t1")));
if (!google.has("g1") || log.some(l => l[0] === "DELETE")) fout("H2: in Google weggegooid");
if (r.samengevoegd !== 1) fout("H2: melding telt " + r.samengevoegd + " samengevoegd");

// H3
begin([basis("t1", "Belasting", { ext: { bron: K, id: "g2", h: "" } })],
      [{ id: "g1", title: "Belasting", status: "completed", completed: iso(-1) }, { id: "g2", title: "Belasting", status: "needsAction" }], ["g1", "g2"]);
await ts.syncTaken({});   // eerste ronde zet de afdruk (h)
d().takenlijsten[K].herstelV = 0;
r = await ts.syncTaken({});
if (taak("t1")?.status !== "klaar") fout("H3: origineel in Google afgevinkt, hier nog open");
if (google.get("g2")?.status !== "completed") fout("H3: kopie in Google niet afgevinkt");
if (!google.has("g1")) fout("H3: oorspronkelijke Google-taak weggegooid");

// H4
begin([basis("t1", "Boodschappen", { gemaakt: iso(-1) }), basis("t2", "Overslaan")],
      [{ id: "g1", title: "Boodschappen", status: "completed", completed: iso(-7) }, { id: "g9", title: "Overslaan", status: "needsAction" }], ["g1"], { overslaan: ["g9"] });
r = await ts.syncTaken({});
if (taak("t1")?.status !== "open") fout("H4: nieuwe 'Boodschappen' afgevinkt door die van vorige week");
if (taak("t1")?.ext?.id === "g1") fout("H4: nieuwe 'Boodschappen' aan die van vorige week gekoppeld");
if (taak("t2")?.ext?.id === "g9") fout("H4: overgeslagen taak toch gekoppeld");

// H5: één keer per lijst gemarkeerd; daarna herstelt alleen de knop (herstel: true)
begin([basis("t1", "Later kwijt")], [{ id: "g1", title: "Later kwijt", status: "needsAction" }], ["g1"]);
await ts.syncTaken({});
if (d().takenlijsten[K].herstelV !== ts.HERSTELV) fout("H5: lijst niet gemarkeerd als hersteld");
begin([basis("t1", "Demo: boodschappen")], [{ id: "g1", title: "Demo: boodschappen", status: "completed", completed: iso(-1) }], ["g1"], { herstelV: ts.HERSTELV });
r = await ts.syncTaken({ herstel: true });
if (taak("t1")?.ext?.id !== "g1" || taak("t1")?.status !== "klaar" || r.gekoppeld !== 1) fout("H5: knop 'Koppelingen herstellen' herstelde niet");

console.log(fouten.length ? "✗ taken-herstel-test MISLUKT:\n- " + fouten.join("\n- ") : "✓ taken-herstel-test geslaagd");
process.exit(fouten.length ? 1 : 0);
