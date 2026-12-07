// Tijdkompas — test van de grenzen in het doorgeefluik (worker/agenda-doorgeef.js) zonder uitrollen (T5, v157):
//  1. de centrale OpenAI-sleutel alleen voor de uid's in OPENAI_UIDS, en dan alleen de modellen uit OPENAI_MODELLEN (geen &model=);
//  2. hooguit 100 onverwerkte meldingen per AI-link (ook die met alleen 'gebruik'), daarna 429;
//  3. agendalinks: doorverwijzingen zelf volgen (max. 3, elke stap https + bekende dienst) en niet groter dan 5 MB.
// Draai met:  cd tests && node worker-grenzen.mjs
// Firestore, OpenAI en de agendadiensten worden nagebootst; er gaat niets het internet op.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [], fout = (x) => fouten.push(x);
const bron = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { meldingOpslaan, autoAi, centraleSleutel, openaiModellen };";
const W = await import("data:text/javascript;base64," + Buffer.from(bron).toString("base64"));

const SL = "s".repeat(40), FSB = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
let meldingen = new Map(), aanroepen = [], web = () => new Response("nee", { status: 404 });
globalThis.fetch = async (url, o = {}) => {
  url = String(url); aanroepen.push([url, o]);
  if (url.startsWith(FSB)) {
    const pad = url.slice(FSB.length);
    if (pad.startsWith(`/ai/${SL}/meldingen?documentId=`) && o.method === "POST") { meldingen.set(pad.split("documentId=")[1], JSON.parse(o.body).fields); return new Response("{}"); }
    if (pad.startsWith(`/ai/${SL}/meldingen`)) {
      const n = +(new URL("https://x" + pad).searchParams.get("pageSize") || 300);
      return new Response(JSON.stringify({ documents: [...meldingen].slice(0, n).map(([id, fields]) => ({ name: id, fields })) }));
    }
    if (pad === `/ai/${SL}`) return new Response(JSON.stringify({ fields: { json: sv("{}") } }));
    return new Response("{}", { status: 404 });
  }
  return web(url, o);
};
const sv = (x) => ({ stringValue: x });

// ---------- 1. centrale OpenAI-sleutel ----------
const CENTRAAL = "sk-centraalCENTRAALcentraal1234";
const ENV = { OPENAI_VOOR_IEDEREEN: "ja", OPENAI_API_KEY: CENTRAAL, OPENAI_UIDS: " uidA , uidB" };
const aiDoc = (eigenaar) => ({ eigenaar: sv(eigenaar), json: sv(JSON.stringify({ agent: "GPT", aandacht: [{ taak: "t1", titel: "x", reden: "nieuw" }], taken: [{ id: "t1", titel: "x", status: "open" }] })) });
const openaiOk = () => new Response(JSON.stringify({ id: "r1", output: [{ type: "message", content: [] }] }));
const naarOpenai = () => aanroepen.filter(([u]) => u === "https://api.openai.com/v1/responses");
const P = (q) => new URLSearchParams(q);

if (W.centraleSleutel("openai", aiDoc("uidA"), ENV) !== CENTRAAL) fout("centrale sleutel niet voor een uid in OPENAI_UIDS");
if (W.centraleSleutel("openai", aiDoc("uidX"), ENV)) fout("centrale sleutel voor een uid buiten OPENAI_UIDS");
if (W.centraleSleutel("openai", aiDoc("uidA"), { ...ENV, OPENAI_UIDS: "" })) fout("centrale sleutel terwijl OPENAI_UIDS leeg is");
if (W.centraleSleutel("openai", aiDoc("uidA"), { ...ENV, OPENAI_VOOR_IEDEREEN: "nee" })) fout("centrale sleutel terwijl OPENAI_VOOR_IEDEREEN uit staat");
if (W.centraleSleutel("gemini", aiDoc("uidA"), ENV)) fout("centrale sleutel voor een andere dienst dan OpenAI");
if (W.centraleSleutel("openai", {}, ENV)) fout("centrale sleutel zonder eigenaar");

// via autoAi: uid in de lijst, &model= wordt genegeerd
meldingen = new Map(); aanroepen = []; web = openaiOk;
let r = await W.autoAi(SL, aiDoc("uidA"), P({ ai: "openai", model: "gpt-duur-model" }), ENV);
let o = naarOpenai()[0];
if (!o) fout(`centraal: OpenAI niet aangeroepen (${JSON.stringify(r)})`);
else {
  if (o[1].headers?.Authorization !== `Bearer ${CENTRAAL}`) fout("centraal: niet met de centrale sleutel");
  const m = JSON.parse(o[1].body).model;
  if (m === "gpt-duur-model" || !W.openaiModellen({}).includes(m)) fout(`centraal: model ${m} (verwacht een standaardmodel, &model= genegeerd)`);
}
// uid niet in de lijst: geen sleutel, geen aanroep
meldingen = new Map(); aanroepen = [];
r = await W.autoAi(SL, aiDoc("uidX"), P({ ai: "openai" }), ENV);
if (naarOpenai().length || r.status !== 400) fout(`centraal: uid buiten OPENAI_UIDS kreeg toch een aanroep (${r.status})`);
// OPENAI_MODELLEN + OPENAI_MODEL
meldingen = new Map(); aanroepen = [];
await W.autoAi(SL, aiDoc("uidB"), P({ ai: "openai", model: "iets-anders" }), { ...ENV, OPENAI_MODELLEN: "m-goedkoop, m-twee", OPENAI_MODEL: "m-twee" });
o = naarOpenai()[0];
if (JSON.parse(o?.[1]?.body || "{}").model !== "m-twee") fout(`centraal: OPENAI_MODEL binnen OPENAI_MODELLEN niet gebruikt (${o?.[1]?.body?.slice(0, 80)})`);
meldingen = new Map(); aanroepen = [];
await W.autoAi(SL, aiDoc("uidB"), P({ ai: "openai" }), { ...ENV, OPENAI_MODELLEN: "m-goedkoop", OPENAI_MODEL: "gpt-duur" });
o = naarOpenai()[0];
if (JSON.parse(o?.[1]?.body || "{}").model !== "m-goedkoop") fout("centraal: OPENAI_MODEL buiten OPENAI_MODELLEN toch gebruikt");
// reserve-modellen alleen uit de lijst
meldingen = new Map(); aanroepen = []; web = () => new Response("{}", { status: 404 });
await W.autoAi(SL, aiDoc("uidB"), P({ ai: "openai" }), { ...ENV, OPENAI_MODELLEN: "m1,m2" });
const gebruikt = naarOpenai().map(([, x]) => JSON.parse(x.body).model);
if (gebruikt.some(m => !["m1", "m2"].includes(m))) fout(`centraal: reservemodel buiten OPENAI_MODELLEN: ${gebruikt}`);
// eigen sleutel: &model= blijft gewoon werken
meldingen = new Map(); aanroepen = []; web = openaiOk;
await W.autoAi(SL, aiDoc("uidX"), P({ ai: "openai", sleutel: "sk-eigenEIGENeigen123456", model: "mijn-model" }), ENV);
o = naarOpenai()[0];
if (o?.[1]?.headers?.Authorization !== "Bearer sk-eigenEIGENeigen123456" || JSON.parse(o[1].body).model !== "mijn-model") fout("eigen sleutel: &model= of eigen sleutel werkt niet meer");

// ---------- 2. hooguit 100 onverwerkte meldingen ----------
meldingen = new Map();
for (let i = 0; i < 99; i++) meldingen.set("g" + i, { taak: sv("algemeen"), gebruik: sv("{}") });
r = await W.meldingOpslaan(SL, { taak: "t1", status: "bezig" });
if (r.status !== 200) fout(`melding 100 geweigerd: ${r.status}`);
r = await W.meldingOpslaan(SL, { taak: "t1", status: "bezig" });
if (r.status !== 429 || !/Te veel onverwerkte meldingen/.test(r.json.fout || "")) fout(`melding 101: ${r.status} ${JSON.stringify(r.json)} (verwacht 429)`);
r = await W.meldingOpslaan(SL, { taak: "algemeen", door: "x", gebruik: { dienst: "claude", five_hour: { pct: 3 } } });
if (r.status !== 429) fout("gebruik-melding boven de grens niet geweigerd");
if (meldingen.size !== 100) fout(`er staan ${meldingen.size} meldingen (verwacht 100)`);
// via de route: 429 terug aan de agent
const res = await W.default.fetch(new Request(`https://w/ai/${SL}`, { method: "POST", body: JSON.stringify({ taak: "t1", tekst: "x" }) }), {}, {});
if (res.status !== 429) fout(`route: ${res.status} (verwacht 429)`);

// ---------- 3. agendalinks ----------
const ORIGIN = "https://brennyc86.github.io";
const ics = (url) => W.default.fetch(new Request("https://w/?url=" + encodeURIComponent(url), { headers: { Origin: ORIGIN } }), {}, {});
const AGENDA = "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n";
const kaart = new Map();
web = (url, o) => { aanroepen.push(["opties", o?.redirect]); const f = kaart.get(url); return f ? f() : new Response("nee", { status: 404 }); };
const door = (naar, status = 302) => () => new Response(null, { status, headers: { Location: naar } });
// gewone agenda
kaart.set("https://outlook.live.com/a.ics", () => new Response(AGENDA));
aanroepen = []; r = await ics("https://outlook.live.com/a.ics");
if (r.status !== 200 || !(await r.text()).includes("BEGIN:VCALENDAR")) fout("gewone agendalink werkt niet");
if (!aanroepen.some(([k, v]) => k === "opties" && v === "manual")) fout("doorverwijzingen worden niet zelf gevolgd (redirect: manual)");
// doorverwijzing binnen de bekende diensten: gevolgd
kaart.set("https://outlook.live.com/b.ics", door("https://outlook.office365.com/b2.ics"));
kaart.set("https://outlook.office365.com/b2.ics", () => new Response(AGENDA));
r = await ics("https://outlook.live.com/b.ics");
if (r.status !== 200) fout(`toegestane doorverwijzing niet gevolgd: ${r.status}`);
// doorverwijzing naar een ander adres: geweigerd, en daar niets opgehaald
let kwaadOpgehaald = false;
kaart.set("https://outlook.live.com/c.ics", door("https://kwaad.example/c.ics"));
kaart.set("https://kwaad.example/c.ics", () => { kwaadOpgehaald = true; return new Response(AGENDA); });
r = await ics("https://outlook.live.com/c.ics");
if (r.status !== 403 || kwaadOpgehaald) fout(`doorverwijzing naar een onbekend adres: ${r.status}, opgehaald: ${kwaadOpgehaald}`);
// relatieve doorverwijzing naar http: geweigerd
kaart.set("https://outlook.live.com/d.ics", door("http://outlook.live.com/d.ics", 301));
r = await ics("https://outlook.live.com/d.ics");
if (r.status !== 403) fout(`doorverwijzing naar http: ${r.status}`);
// relatieve doorverwijzing op dezelfde dienst: gevolgd
kaart.set("https://outlook.live.com/e.ics", door("/e2.ics", 307));
kaart.set("https://outlook.live.com/e2.ics", () => new Response(AGENDA));
r = await ics("https://outlook.live.com/e.ics");
if (r.status !== 200) fout(`relatieve doorverwijzing: ${r.status}`);
// meer dan 3 doorverwijzingen: geweigerd
for (let i = 0; i < 5; i++) kaart.set(`https://outlook.live.com/k${i}.ics`, door(`https://outlook.live.com/k${i + 1}.ics`));
kaart.set("https://outlook.live.com/k5.ics", () => new Response(AGENDA));
aanroepen = []; r = await ics("https://outlook.live.com/k0.ics");
if (r.status !== 502) fout(`te veel doorverwijzingen: ${r.status}`);
if (aanroepen.filter(([k]) => k === "opties").length > 4) fout("meer dan 4 aanvragen bij te veel doorverwijzingen");
// precies 3 doorverwijzingen: nog goed
kaart.set("https://outlook.live.com/k2.ics", door("https://outlook.live.com/k3.ics"));
r = await ics("https://outlook.live.com/k2.ics");   // k2 → k3 → k4 → k5
if (r.status !== 200) fout(`3 doorverwijzingen: ${r.status}`);
// te groot volgens Content-Length
kaart.set("https://outlook.live.com/g.ics", () => new Response(AGENDA, { headers: { "Content-Length": String(6 * 1024 * 1024) } }));
r = await ics("https://outlook.live.com/g.ics");
if (r.status !== 413) fout(`Content-Length 6 MB: ${r.status}`);
// te groot zonder Content-Length (stroom tellen)
const stuk = new TextEncoder().encode("X".repeat(1024 * 1024));
let gelezen = 0;
kaart.set("https://outlook.live.com/h.ics", () => new Response(new ReadableStream({ pull(c) { gelezen++; if (gelezen > 20) c.close(); else c.enqueue(stuk); } })));
r = await ics("https://outlook.live.com/h.ics");
if (r.status !== 413) fout(`stroom van 20 MB: ${r.status}`);
if (gelezen > 8) fout(`stroom niet afgebroken: ${gelezen} MB gelezen`);
// net onder de grens: goed
kaart.set("https://outlook.live.com/i.ics", () => new Response(AGENDA + "X".repeat(4 * 1024 * 1024)));
r = await ics("https://outlook.live.com/i.ics");
if (r.status !== 200) fout(`agenda van 4 MB: ${r.status}`);

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ worker-grenzen-test geslaagd");
process.exit(fouten.length ? 1 : 0);
