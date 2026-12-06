// Tijdkompas — test: geen internet (net wakker uit de slaapstand, wifi wisselt) is geen fout van je koppeling.
// De browser zegt dan alleen "Failed to fetch". Dat mag geen 🔔-melding "jij@gmail.com: Failed to fetch" geven, maar moet
// als netwerkstoring terugkomen (zodat de app het straks stil opnieuw probeert).
// Draai met:  cd tests && node netwerk.mjs
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const mem = {
  tk_verbindingen: JSON.stringify([{ id: "google:test@example.com", soort: "google", email: "test@example.com", naam: "Test", doelen: ["agenda", "taken"], token: "nep", verloopt: Date.now() + 3600e3 }]),
};
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
let aanvragen = [], gedrag = "netwerk";
zet("localStorage", { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k], key: () => null, length: 0 });
zet("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
zet("navigator", { onLine: true });
zet("window", globalThis); zet("location", new URL("https://brennyc86.github.io/tijdkompas/"));
zet("document", { createElement: () => ({}), head: { appendChild() {} }, querySelector: () => null, addEventListener() {} });
zet("addEventListener", () => {});
// pauzes in de code (opnieuw proberen na 2,5 s) direct laten gebeuren
const echtTimeout = globalThis.setTimeout; zet("setTimeout", (f, ms) => echtTimeout(f, 0));
zet("fetch", async (url, opties = {}) => {
  aanvragen.push([(opties.method || "GET").toUpperCase(), String(url)]);
  if (gedrag === "netwerk") throw new TypeError("Failed to fetch");
  if (gedrag === "firefox") throw new TypeError("NetworkError when attempting to fetch resource.");
  return new Response(JSON.stringify({ error: { message: "kapot" } }), { status: 500 });
});

const k = await import(ROOT + "/js/koppeling.js");
const v = k.verbindingen()[0];

// 1. lezen: één keer opnieuw, daarna een NetwerkFout (geen VerlopenFout, geen "Failed to fetch")
aanvragen = [];
try { await k.api(v, "https://www.googleapis.com/calendar/v3/users/me/calendarList"); fout("api gaf geen fout terwijl fetch faalt"); }
catch (e) {
  if (!(e instanceof k.NetwerkFout)) fout(`lezen: verwacht NetwerkFout, kreeg ${e.constructor.name}: ${e.message}`);
  if (/failed to fetch/i.test(e.message)) fout("de melding bevat nog 'Failed to fetch'");
}
if (aanvragen.length !== 2) fout(`lezen: verwacht 2 pogingen (1 herhaling), kreeg ${aanvragen.length}`);

// 2. schrijven: niet herhalen (misschien kwam het wél aan), wel een NetwerkFout
aanvragen = [];
try { await k.api(v, "https://www.googleapis.com/calendar/v3/calendars/x/events", { method: "POST", body: "{}" }); } catch (e) { if (!(e instanceof k.NetwerkFout)) fout(`schrijven: verwacht NetwerkFout, kreeg ${e.message}`); }
if (aanvragen.length !== 1) fout(`schrijven: verwacht 1 poging, kreeg ${aanvragen.length}`);

// 3. Firefox-tekst wordt ook herkend
gedrag = "firefox";
try { await k.api(v, "https://www.googleapis.com/x"); } catch (e) { if (!(e instanceof k.NetwerkFout)) fout(`Firefox-netwerkfout niet herkend: ${e.message}`); }

// 4. een echte fout van Google blijft een gewone fout (die wél gemeld wordt)
gedrag = "500";
try { await k.api(v, "https://www.googleapis.com/x"); } catch (e) { if (e instanceof k.NetwerkFout || !/Google 500/.test(e.message)) fout(`echte fout werd ${e.constructor.name}: ${e.message}`); }

// 5. agenda's en takenlijsten: netwerkstoring komt in 'netwerk', niet in 'fouten'
gedrag = "netwerk";
const { opslag } = await import(ROOT + "/js/data.js");
opslag.d.instellingen ||= {}; opslag.d.instellingen.horizon ||= 14;
const s = await import(ROOT + "/js/sync.js"), ts = await import(ROOT + "/js/takensync.js");
const a = await s.verversAgendas();
if (a.fouten.length || a.netwerk?.length !== 1) fout(`verversAgendas: fouten ${JSON.stringify(a.fouten)}, netwerk ${a.netwerk?.length}`);
const t = await ts.syncTaken({});
if (t.fouten.length || t.netwerk?.length !== 1) fout(`syncTaken: fouten ${JSON.stringify(t.fouten)}, netwerk ${t.netwerk?.length}`);

console.log(fouten.length ? "FOUT:\n- " + fouten.join("\n- ") : "✓ netwerktest geslaagd");
process.exit(fouten.length ? 1 : 0);
