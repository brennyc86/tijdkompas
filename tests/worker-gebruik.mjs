// Tijdkompas — test van het doorgeefluik (worker/agenda-doorgeef.js) zonder uitrollen: het veld 'gebruik' in meldingen
// (ontsmetten, opslaan, niet als 'wachtend' tonen) en het meten van limieten/tokens in de automatische AI-routes.
// Draai met:  cd tests && node worker-gebruik.mjs
//
// Firestore en de AI-diensten worden nagebootst met een eigen fetch; er gaat niets het internet op.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [];
const fout = (x) => { fouten.push(x); };
const bron = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8")
  + "\nexport { meldingOpslaan, schoonGebruik, autoAi, geefAi, duurTot, alleenGebruik };";
const W = await import("data:text/javascript;base64," + Buffer.from(bron).toString("base64"));

// ---------- nagebootst Firestore + AI ----------
const SL = "s".repeat(40), P = `"'><xss-w data-xss="1">`;
let docs = new Map();            // id → fields (ai/<SL>/meldingen)
let aiDoc = {};                  // velden van ai/<SL>
const aanroepen = [];            // [url, body]
let aiAntwoord = () => new Response("{}", { status: 500 });
const fsVeld = (v) => typeof v === "boolean" ? { booleanValue: v } : { stringValue: String(v) };
globalThis.fetch = async (url, opties = {}) => {
  url = String(url); aanroepen.push([url, opties.body || ""]);
  const fsBasis = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
  if (url.startsWith(fsBasis)) {
    const pad = url.slice(fsBasis.length);
    if (opties.method === "POST" && pad.startsWith(`/ai/${SL}/meldingen?documentId=`)) {
      const id = pad.split("documentId=")[1];
      docs.set(id, JSON.parse(opties.body).fields);
      return new Response("{}", { status: 200 });
    }
    if (pad.startsWith(`/ai/${SL}/meldingen`)) return new Response(JSON.stringify({ documents: [...docs].map(([id, fields]) => ({ name: id, fields })) }));
    if (pad === `/ai/${SL}`) return new Response(JSON.stringify({ fields: aiDoc }));
    return new Response("{}", { status: 404 });
  }
  if (url === "https://openrouter.ai/api/v1/key")
    return new Response(JSON.stringify({ data: { label: "x", usage: 1.234, limit: 10, limit_remaining: 8.766, usage_daily: 0.5, is_free_tier: false } }));
  return aiAntwoord(url, opties);
};
const gebruikVan = () => [...docs.values()].filter(f => f.gebruik).map(f => JSON.parse(f.gebruik.stringValue));
const leeg = () => { docs = new Map(); aanroepen.length = 0; };

// ---------- 1. schoonGebruik ----------
const nu = Date.now(), over2u = new Date(nu + 2 * 36e5).toISOString();
let g = W.schoonGebruik({ dienst: "claude", five_hour: { pct: 42.04, reset: Math.round((nu + 36e5) / 1000) }, seven_day: { used_percentage: "61", resets_at: over2u }, extra: P });
if (g?.dienst !== "claude" || g.five_hour?.pct !== 42.04 || g.seven_day?.pct !== 61) fout(`schoonGebruik claude: ${JSON.stringify(g)}`);
if (!g?.five_hour?.reset || Math.abs(Date.parse(g.five_hour.reset) - (nu + 36e5)) > 2000) fout("resets_at in seconden niet omgezet");
if (g?.seven_day?.reset !== over2u) fout("ISO-resettijd niet bewaard");
if ("extra" in (g || {})) fout("onbekend veld bleef staan");
g = W.schoonGebruik({ dienst: P, five_hour: { pct: 500, reset: P }, aanvragen: { over: -1, limiet: P }, tokens: { over: "12", limiet: 100, reset: "1" },
  run: { in: 1e20, uit: P }, tegoed: { gebruikt: 2, gratis: "ja" }, model: P });
if (g?.dienst !== "anders") fout("dienst niet op de lijst → moet 'anders' zijn");
if (g?.five_hour?.pct !== 100 || g.five_hour.reset) fout(`percentage niet begrensd of vijandige resettijd bleef: ${JSON.stringify(g?.five_hour)}`);
if (g?.aanvragen) fout("negatief/onzin-getal bleef staan");
if (g?.tokens?.over !== 12 || g.tokens.limiet !== 100 || g.tokens.reset) fout(`tokens: ${JSON.stringify(g?.tokens)}`);
if (g?.run?.in !== 1e12 || "uit" in (g?.run || {})) fout(`run niet begrensd: ${JSON.stringify(g?.run)}`);
if (g?.tegoed?.gratis !== true || g.model) fout(`tegoed/model: ${JSON.stringify(g)}`);
if (JSON.stringify(g).includes("xss")) fout("vijandige tekst in schoonGebruik-uitvoer");
if (W.schoonGebruik({ dienst: "claude" }) !== null || W.schoonGebruik("x") !== null || W.schoonGebruik([1]) !== null) fout("lege/ongeldige gebruik moet null geven");
for (const [inv, ms] of [["6m0s", 360e3], ["1.5s", 1500], ["20ms", 20], ["1h2m", 3720e3], ["30", 30e3]]) {
  const d = Date.parse(W.duurTot(inv)) - Date.now();
  if (!(Math.abs(d - ms) < 1500)) fout(`duurTot("${inv}") = ${d} ms, verwacht ${ms}`);
}
if (W.duurTot(P) !== "") fout("duurTot accepteert onzin");

// ---------- 2. meldingOpslaan ----------
leeg();
let r = await W.meldingOpslaan(SL, { taak: "algemeen", door: "Claude Code", gebruik: { dienst: "claude", five_hour: { pct: 42, reset: over2u } } });
if (r.status !== 200 || r.json.gebruik !== true) fout(`gebruik-melding niet opgeslagen: ${JSON.stringify(r)}`);
const f1 = [...docs.values()][0];
if (!f1?.gebruik?.stringValue || f1.gebruik.stringValue.length > 2000 || Object.keys(f1).some(k => !["taak", "tijd", "door", "gebruik"].includes(k))) fout(`opgeslagen velden: ${JSON.stringify(f1)}`);
if (!W.alleenGebruik(f1)) fout("alleenGebruik herkent een gebruik-melding niet");
r = await W.meldingOpslaan(SL, { taak: "algemeen", door: "Claude Code" });
if (r.status !== 400) fout("melding met alleen 'door' werd opgeslagen");
r = await W.meldingOpslaan(SL, { taak: "algemeen", door: "x", gebruik: { dienst: "claude" } });
if (r.status !== 400) fout("melding met lege gebruik werd opgeslagen");
r = await W.meldingOpslaan(SL, { taak: "t1", status: "bezig", gebruik: { dienst: "openai", run: { in: 5 } } });
if (r.status !== 200 || W.alleenGebruik([...docs.values()].at(-1))) fout("status + gebruik: niet opgeslagen of ten onrechte 'alleen gebruik'");
r = await W.meldingOpslaan(SL, { taak: "t1", status: "bezig" });
if (r.json.gebruik) fout("melding zonder gebruik zegt gebruik: true");

// ---------- 3. GET: gebruik-meldingen niet bij 'wachtend', wel 'kan' ----------
aiDoc = { json: fsVeld(JSON.stringify({ agent: "Claude", taken: [] })), bijgewerkt: fsVeld(new Date().toISOString()) };
let res = await W.geefAi(new Request("https://x/ai/" + SL), SL, undefined, {}, {});
let j = await res.json();
if (!Array.isArray(j.kan) || !j.kan.includes("gebruik") || !j.kan.includes("verbruik")) fout("GET mist kan: ['gebruik', 'verbruik']");
if (j.wachtend.length !== 2) fout(`GET wachtend: ${j.wachtend.length} (verwacht 2: alleen de twee met status)`);
// POST via de route zelf
res = await W.geefAi(new Request("https://x/ai/" + SL, { method: "POST", body: JSON.stringify({ taak: "algemeen", door: "Claude Code", gebruik: { dienst: "claude", seven_day: { pct: 61 } } }) }), SL, undefined, {}, {});
j = await res.json();
if (res.status !== 200 || j.gebruik !== true) fout(`POST gebruik via route: ${res.status} ${JSON.stringify(j)}`);

// ---------- 3b. v232: verbruik van één taak (tokens, minuten) ----------
{
  const voor = docs.size;
  r = await W.meldingOpslaan(SL, { taak: "t9", door: "Claude", verbruik: { tokens: "152345.7", minuten: 12.4, extra: P } });
  const f = [...docs.values()].at(-1), v = f?.verbruik ? JSON.parse(f.verbruik.stringValue) : null;
  if (r.status !== 200 || !v || v.tokens !== 152346 || v.minuten !== 12 || Object.keys(v).length !== 2 || f.verbruik.stringValue.length > 200) fout(`verbruik niet goed opgeslagen: ${JSON.stringify(r)} ${JSON.stringify(f)}`);
  if (!W.alleenGebruik(f)) fout("verbruik alleen telt niet als informatie (zou 'wachtend' worden)");
  for (const b of [{ tokens: -1 }, { minuten: 5 }, "veel", [1], { tokens: "x" }])
    if ((await W.meldingOpslaan(SL, { taak: "t9", verbruik: b })).status !== 400) fout(`ongeldig verbruik geaccepteerd: ${JSON.stringify(b)}`);
  if ((await W.meldingOpslaan(SL, { taak: "algemeen", verbruik: { tokens: 5 } })).status !== 400) fout("verbruik zonder taak geaccepteerd");
  if ((await W.meldingOpslaan(SL, { taak: "t9", verbruik: { tokens: 1e15 } })).status !== 200 || JSON.parse([...docs.values()].at(-1).verbruik.stringValue).tokens !== 1e9) fout("verbruik niet begrensd");
  r = await W.meldingOpslaan(SL, { taak: "t9", status: "beoordelen", tekst: "klaar", verbruik: { tokens: 1000, minuten: 3 } });
  if (r.status !== 200 || W.alleenGebruik([...docs.values()].at(-1))) fout("status + verbruik: niet opgeslagen of ten onrechte 'alleen informatie'");
  for (const id of [...docs.keys()].slice(voor)) docs.delete(id);   // de telling van 'wachtend' hieronder niet veranderen
}

// ---------- 4. automatische AI: limieten en tokens meten ----------
const taak = { id: "t1", titel: "Iets", status: "open" };
const zetAi = (agent) => { aiDoc = { json: fsVeld(JSON.stringify({ agent, aandacht: [{ taak: "t1", titel: "Iets", reden: "nieuw" }], taken: [taak] })) }; };
const sleutelP = (ai) => new URLSearchParams({ ai, sleutel: "k".repeat(30) });
const koppen = { "x-ratelimit-limit-requests": "5000", "x-ratelimit-remaining-requests": "4999", "x-ratelimit-reset-requests": "12ms",
                 "x-ratelimit-limit-tokens": "2000000", "x-ratelimit-remaining-tokens": "1990000", "x-ratelimit-reset-tokens": "6m0s", "Content-Type": "application/json" };
const chatOk = () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ meldingen: [{ taak: "t1", status: "bezig", tekst: "ok" }] }) } }], usage: { prompt_tokens: 1200, completion_tokens: 300 } }), { headers: koppen });

// Grok: koppen + tokens → één gebruik-melding van de agent
leeg(); zetAi("Grok"); aiAntwoord = chatOk;
r = await W.autoAi(SL, aiDoc, sleutelP("grok"), {});
let gb = gebruikVan();
if (r.status !== 200) fout(`grok auto: ${JSON.stringify(r)}`);
if (gb.length !== 1) fout(`grok: ${gb.length} gebruik-meldingen (verwacht 1)`);
else {
  if (gb[0].dienst !== "grok" || gb[0].aanvragen?.over !== 4999 || gb[0].aanvragen?.limiet !== 5000 || gb[0].tokens?.over !== 1990000) fout(`grok limieten: ${JSON.stringify(gb[0])}`);
  if (gb[0].run?.in !== 1200 || gb[0].run?.uit !== 300 || gb[0].run?.aanvragen !== 1) fout(`grok tokens: ${JSON.stringify(gb[0].run)}`);
  if (!gb[0].tokens?.reset || Math.abs(Date.parse(gb[0].tokens.reset) - Date.now() - 360e3) > 5000) fout("grok: reset-tokens niet omgezet naar een tijd");
  if (gb[0].model !== "grok-4.7") fout(`grok model: ${gb[0].model}`);
}
const gbDoc = [...docs.values()].find(f => f.gebruik);
if (gbDoc?.taak?.stringValue !== "algemeen" || gbDoc?.door?.stringValue !== "Grok") fout("gebruik-melding niet als 'algemeen' van de agent");

// een wachtende gebruik-melding telt niet mee voor de daglimiet en houdt een wacht-melding (429) niet tegen
leeg(); zetAi("Grok");
for (let i = 0; i < 35; i++) await W.meldingOpslaan(SL, { taak: "algemeen", door: "Grok", gebruik: { dienst: "grok", run: { in: 1 } } });
aiAntwoord = () => new Response('{"error":"rate"}', { status: 429, headers: { ...koppen, "x-ratelimit-remaining-requests": "0" } });
r = await W.autoAi(SL, aiDoc, sleutelP("grok"), {});
if (r.json?.overgeslagen === "daglimiet") fout("gebruik-meldingen tellen mee voor de daglimiet van 30");
const wacht = [...docs.values()].filter(f => f.wacht);
if (wacht.length !== 1 || !/limiet/.test(wacht[0].wacht.stringValue)) fout(`429: wacht-melding ontbreekt (wachtende gebruik-melding hield hem tegen?): ${wacht.length}`);
gb = gebruikVan();
if (gb.at(-1)?.aanvragen?.over !== 0) fout(`429: limiet-stand (0 over) niet gemeld: ${JSON.stringify(gb.at(-1))}`);

// Gemini: geen gebruik-melding (Google geeft niets door)
leeg(); zetAi("Gemini"); aiAntwoord = chatOk;
r = await W.autoAi(SL, aiDoc, sleutelP("gemini"), {});
if (r.status !== 200) fout(`gemini auto: ${JSON.stringify(r)}`);
if (gebruikVan().length) fout("gemini: er kwam toch een gebruik-melding");

// OpenRouter: tegoed via /api/v1/key, hooguit eens per uur
leeg(); zetAi("Router"); aiAntwoord = chatOk;
r = await W.autoAi(SL, aiDoc, sleutelP("openrouter"), {});
gb = gebruikVan();
if (aanroepen.filter(([u]) => u.endsWith("/api/v1/key")).length !== 1) fout("openrouter: /key niet (precies één keer) opgevraagd");
if (gb[0]?.tegoed?.gebruikt !== 1.23 || gb[0]?.tegoed?.limiet !== 10 || gb[0]?.tegoed?.vandaag !== 0.5) fout(`openrouter tegoed: ${JSON.stringify(gb[0]?.tegoed)}`);
leeg(); zetAi("Router");
await W.autoAi(SL, aiDoc, sleutelP("openrouter"), {});
if (aanroepen.some(([u]) => u.endsWith("/api/v1/key"))) fout("openrouter: /key binnen het uur opnieuw opgevraagd");
if (gebruikVan()[0]?.tegoed) fout("openrouter: tegoed zonder nieuwe opvraag");
if (gebruikVan()[0]?.run?.in !== 1200) fout("openrouter: tokens niet gemeld");

// OpenAI (Responses API): input_/output_tokens over de rondes opgeteld
leeg(); zetAi("OpenAI"); let ronde = 0;
aiAntwoord = () => new Response(JSON.stringify(ronde++ === 0
  ? { id: "r1", output: [{ type: "function_call", name: "melding", call_id: "c1", arguments: JSON.stringify({ taak: "t1", status: "bezig" }) }], usage: { input_tokens: 800, output_tokens: 40 } }
  : { id: "r2", output: [{ type: "message", content: [] }], usage: { input_tokens: 900, output_tokens: 60 } }), { headers: koppen });
r = await W.autoAi(SL, aiDoc, sleutelP("openai"), {});
gb = gebruikVan();
if (r.status !== 200) fout(`openai auto: ${JSON.stringify(r)}`);
if (gb.length !== 1 || gb[0].dienst !== "openai" || gb[0].run?.in !== 1700 || gb[0].run?.uit !== 100 || gb[0].run?.aanvragen !== 2) fout(`openai gebruik: ${JSON.stringify(gb)}`);
if (gb[0]?.aanvragen?.limiet !== 5000) fout("openai: limietkoppen niet gemeten");
// nooit de API-sleutel in een gebruik-melding
if ([...docs.values()].some(f => JSON.stringify(f).includes("k".repeat(30)))) fout("API-sleutel in een opgeslagen melding");

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ worker-gebruik-test geslaagd");
process.exit(fouten.length ? 1 : 0);
