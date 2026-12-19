// Tijdkompas — test van het aanhaken van een AI-agent (v181): luistert hij mee of kijkt hij op vaste momenten (bijv. Grok
// met een geplande taak)? Het schema lezen en de volgende check uitrekenen (js/aanhaak.js), het veld 'aanhaak' in het
// doorgeefluik (ontsmetten, niet in 'wachtend'), verwerken in de app (bewaren, oudere melding wint niet, wist geen 'wacht'),
// het AI-scherm ('volgende check', 'ligt klaar', 'achter'), de instellingen en wat de agent op zijn link terugziet.
// Draai met:  cd tests && node aanhaak.mjs        (klok vast op wo 9 dec 2026 11:30 Nederlandse tijd; geen internet)
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [];
const fout = (x) => { fouten.push(x); };
const P = `"'><xss-a data-xss="1">`;

// ---------- vaste klok ----------
let KLOK = Date.parse("2026-12-09T10:30:00Z");            // woensdag 11:30 in Nederland
const EchtDate = Date;
globalThis.Date = class extends EchtDate { constructor(...a) { super(...(a.length ? a : [KLOK])); } static now() { return KLOK; } };
const nl = (iso) => EchtDate.parse(iso);                   // hulpje: ISO-tijd → ms

// ---------- 1. het schema (js/aanhaak.js) ----------
const A = await import(ROOT + "/js/aanhaak.js");
const GROK = "ma-vr 08:00, 17:00-23:00 elk uur; za-zo 09:00-23:00 elk uur";
{
  const { regels, fout: f } = A.leesSchema(GROK);
  if (f || regels.length !== 2) fout(`Grok-schema niet gelezen: ${f}`);
  const v = A.volgendeMomenten(regels, KLOK, 3).map(x => new EchtDate(x).toISOString());
  if (v.join() !== ["2026-12-09T16:00:00.000Z", "2026-12-09T17:00:00.000Z", "2026-12-09T18:00:00.000Z"].join()) fout(`volgende momenten (wo): ${v}`);
  // vrijdag 23:30 → zaterdag 09:00 (weekend: geen 08:00)
  const za = A.volgendeCheck(regels, nl("2026-12-11T22:30:00Z"));
  if (new EchtDate(za).toISOString() !== "2026-12-12T08:00:00.000Z") fout(`na vrijdagavond: ${new EchtDate(za).toISOString()}`);
  // zomertijd: 08:00 Nederlandse tijd = 06:00 UTC
  const z = A.volgendeCheck(A.leesSchema("dagelijks 08:00").regels, nl("2026-07-01T00:00:00Z"));
  if (new EchtDate(z).toISOString() !== "2026-07-01T06:00:00.000Z") fout(`zomertijd: ${new EchtDate(z).toISOString()}`);
  // over middernacht: 22:00-02:00 elk uur → ook 00:00, 01:00, 02:00 (de volgende dag)
  const m = A.leesSchema("za 22:00-02:00 elk uur");
  const zo = A.volgendeMomenten(m.regels, nl("2026-12-12T22:30:00Z"), 3).map(x => new EchtDate(x).toISOString());
  if (zo.join() !== ["2026-12-12T23:00:00.000Z", "2026-12-13T00:00:00.000Z", "2026-12-13T01:00:00.000Z"].join()) fout(`over middernacht: ${zo}`);
  // andere schrijfwijzen
  for (const s of ["dagelijks 08:00, 20:00", "werkdagen 9.30", "zaterdag 20u", "ma,wo,vr 07:00-09:00 elk half uur", "08:00-18:00 elke 2 uur", "weekend 10:00"])
    if (A.leesSchema(s).fout) fout(`„${s}” zou goed moeten zijn: ${A.leesSchema(s).fout}`);
  // fouten: duidelijke uitleg, geen momenten
  for (const [s, re] of [["", /Geen momenten/], ["ma-xx 8:00", /onbekende dagen/], ["8:00-9:00", /hoe vaak/], ["08:00-20:00 elke 5 min", /minstens elke 15/],
                         [P, /Alleen dagen/], ["25:00", /niet herkend/], ["x".repeat(400), /te lang/], ["ma 08:00; ".repeat(11), /Hooguit 10/]]) {
    const r = A.leesSchema(s);
    if (!re.test(r.fout) || r.regels.length) fout(`„${s.slice(0, 30)}”: verwacht fout ${re}, kreeg „${r.fout}”`);
  }
  // achterstand: iets wacht sinds 10:00; eerste moment daarna 17:00 (+20 min marge)
  const wo10 = nl("2026-12-09T09:00:00Z");
  let st = A.achterStand(regels, wo10, nl("2026-12-09T16:15:00Z"));
  if (st.achter || new EchtDate(st.verwacht).toISOString() !== "2026-12-09T16:00:00.000Z") fout(`17:15 is nog binnen de marge: ${JSON.stringify(st)}`);
  st = A.achterStand(regels, wo10, nl("2026-12-09T16:25:00Z"));
  if (!st.achter) fout("17:25 (na 17:00 + 20 min) moet 'achter' zijn");
  if (A.achterStand(regels, wo10, nl("2026-12-09T16:25:00Z"), 60).achter) fout("eigen marge van 60 min telt niet");
  // ontsmetten
  const v1 = A.veiligAanhaak({ wijze: "momenten", schema: "ma-vr 08:00\nza 10:00", marge: 999, extra: P });
  if (v1?.schema !== "ma-vr 08:00; za 10:00" || v1.marge !== 240 || "extra" in v1 || v1.fout) fout(`veiligAanhaak: ${JSON.stringify(v1)}`);
  const v2 = A.veiligAanhaak({ wijze: "momenten", schema: P });
  if (!v2?.fout || JSON.stringify(v2).includes("<")) { if (!v2?.fout) fout("vijandig schema zonder fout"); }
  if (A.veiligAanhaak({ wijze: P }) || A.veiligAanhaak([]) || A.veiligAanhaak("momenten")) fout("onbekende wijze niet geweigerd");
  if (A.kortMoment(nl("2026-12-09T16:00:00Z"), KLOK) !== "17:00" || A.kortMoment(nl("2026-12-10T07:00:00Z"), KLOK) !== "morgen 08:00"
      || A.kortMoment(nl("2026-12-12T08:00:00Z"), KLOK) !== "za 09:00") fout("kortMoment");
}

// ---------- 2. het doorgeefluik (Firestore nagebootst) ----------
{
  const bron = fs.readFileSync(ROOT + "/worker/agenda-doorgeef.js", "utf8") + "\nexport { meldingOpslaan, geefAi, alleenGebruik, schoonAanhaak };";
  const W = await import("data:text/javascript;base64," + Buffer.from(bron).toString("base64"));
  const SL = "s".repeat(40), docs = new Map(), fsBasis = "https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents";
  const oudeFetch = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => {
    url = String(url); const pad = url.slice(fsBasis.length);
    if (o.method === "POST" && pad.startsWith(`/ai/${SL}/meldingen?documentId=`)) { docs.set(pad.split("documentId=")[1], JSON.parse(o.body).fields); return new Response("{}"); }
    if (pad.startsWith(`/ai/${SL}/meldingen`)) return new Response(JSON.stringify({ documents: [...docs].map(([id, fields]) => ({ name: id, fields })) }));
    if (pad === `/ai/${SL}`) return new Response(JSON.stringify({ fields: { json: { stringValue: JSON.stringify({ agent: "Grok", taken: [] }) } } }));
    return new Response("{}", { status: 404 });
  };
  let r = await W.meldingOpslaan(SL, { taak: "algemeen", door: "Grok", aanhaak: { wijze: "momenten", schema: GROK + "\n" + "dagelijks 08:00", marge: "30", extra: P } });
  const opgeslagen = [...docs.values()].at(-1);
  if (r.status !== 200 || !opgeslagen?.aanhaak) fout(`aanhaak niet opgeslagen: ${JSON.stringify(r.json)}`);
  const a = JSON.parse(opgeslagen?.aanhaak?.stringValue || "{}");
  if (a.wijze !== "momenten" || a.schema !== GROK + "; dagelijks 08:00" || a.marge !== 30 || "extra" in a) fout(`aanhaak niet goed ontsmet: ${JSON.stringify(a)}`);
  if (Object.keys(opgeslagen || {}).some(k => !["taak", "tijd", "door", "aanhaak"].includes(k))) fout(`onverwachte velden: ${Object.keys(opgeslagen)}`);
  for (const slecht of [{ wijze: "soms" }, { wijze: "momenten" }, { wijze: "momenten", schema: P }, { wijze: "momenten", schema: "1".repeat(301) }, "momenten", [1]]) {
    r = await W.meldingOpslaan(SL, { taak: "algemeen", aanhaak: slecht });
    if (r.status !== 400 || !/aanhaak/.test(r.json.fout)) fout(`ongeldige aanhaak niet geweigerd: ${JSON.stringify(slecht).slice(0, 40)}`);
  }
  r = await W.meldingOpslaan(SL, { taak: "algemeen", aanhaak: { wijze: "luisteraar", schema: "08:00" } });
  if (r.status !== 200 || JSON.parse([...docs.values()].at(-1).aanhaak.stringValue).schema) fout("luisteraar hoort geen schema te bewaren");
  // alleen aanhaak (of aanhaak + gebruik) → niet in 'wachtend'; met tekst wel
  await W.meldingOpslaan(SL, { taak: "algemeen", aanhaak: { wijze: "luisteraar" }, gebruik: { dienst: "grok" } });
  await W.meldingOpslaan(SL, { taak: "t1", tekst: "bezig", aanhaak: { wijze: "luisteraar" } });
  const get = await (await W.geefAi(new Request("https://x/ai/" + SL), SL, "", {})).json();
  if (get.wachtend?.length !== 1 || get.wachtend[0].taak !== "t1") fout(`wachtend klopt niet: ${JSON.stringify(get.wachtend)}`);
  if (!get.kan?.includes("aanhaak")) fout("'kan' noemt aanhaak niet");
  // de regels (firestore.rules) kennen het veld, met een grens
  const regels = fs.readFileSync(ROOT + "/firestore.rules", "utf8");
  if (!/'bestand', 'aanhaak'(, '[a-z]+')*\]\)/.test(regels) || !/x\.aanhaak is string && x\.aanhaak\.size\(\) <= 1000/.test(regels)) fout("firestore.rules: veld 'aanhaak' ontbreekt of zonder grens");
  globalThis.fetch = oudeFetch;
}

// ---------- 3. de app ----------
const html = fs.readFileSync(ROOT + "/index.html", "utf8");
const GID = "aGrok0001", CID = "aClaude01", SLG = "g".repeat(40), SLC = "c".repeat(40);
const iso = (ms) => new EchtDate(ms).toISOString();
const data = {
  versie: 2, demo: false,
  overzichten: [{ id: "werk", naam: "Werk", icoon: "💼", kleur: "#8a978e", modus: "vast", tijden: [] }],
  mappen: [], projecten: [],
  taken: [
    // om 10:00 aan Grok gegeven, nog niets gemeld
    { id: "tg1", type: "taak", overzicht: "werk", titel: "Taak voor Grok", status: "open", gemaakt: iso(nl("2026-12-09T09:00:00Z")),
      ai: { aan: true, agent: GID, status: "open", sinds: iso(nl("2026-12-09T09:00:00Z")), deeltaken: [], log: [], chat: [], opmerking: "" } },
  ],
  koers: [], locaties: [], bezet: [], planning: [],
  aiToegang: [{ id: SLG, aid: GID, naam: "Grok", toegang: [] }, { id: SLC, aid: CID, naam: "Claude", toegang: ["GitHub"], reactie: 5 }],
};
const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(data) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://tijdkompas.nl/#ai"),
  history: { replaceState() {} }, navigator: {}, matchMedia: () => ({ matches: false }),
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = String(v), removeItem: k => delete mem[k] },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  scrollY: 0, scrollTo() {}, confirm: () => true, alert() {}, prompt: () => "",
  structuredClone: globalThis.structuredClone, HTMLElement: window.HTMLElement,
  fetch: async () => new Response("nee", { status: 404 }), CSS: { escape: (s) => String(s).replace(/["\\]/g, "\\$&") },
})) zet(k, v);
window.top = window.self = window;
globalThis.addEventListener = () => {}; globalThis.setInterval = () => 0;
window.HTMLElement.prototype.showModal = function () { this.open = true; };
window.HTMLElement.prototype.close = function () { this.open = false; this.onclose?.(); };
window.HTMLElement.prototype.scrollIntoView = function () {};
window.HTMLElement.prototype.focus = function () {};
document.elementsFromPoint = () => [];
process.on("unhandledRejection", e => fout("onverwacht: " + e.message));

const { aiVerwerk } = await import(ROOT + "/js/app.js");
const { opslag, bewaar } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const main = document.querySelector("#main");
const scherm = (h) => { globalThis.location.hash = h; bewaar(); };
const tekst = (sel) => (main.querySelector(sel)?.textContent || "").replace(/\s+/g, " ");
let n = 0;
const mld = (sl, velden, ms = KLOK) => ({ id: "m" + (++n), taak: "algemeen", door: "Grok", tijd: { toDate: () => new EchtDate(ms) }, ...velden, _sl: sl });
const bron = (lijst) => { const gewist = []; return { gewist, lees: async (k) => { const uit = lijst.filter(m => m._sl === k); for (const m of uit) lijst.splice(lijst.indexOf(m), 1); return uit; }, wis: async (k, id) => gewist.push(id) }; };

// 3a. Grok geeft zijn momenten door; een 'wacht' blijft staan, niets in logboek of gesprek
opslag.d.aiWacht = { [GID]: { soort: "toestemming", tekst: "mag ik?", waar: "Grok", t: iso(KLOK), naam: "Grok" } };
let b = bron([mld(SLG, { aanhaak: JSON.stringify({ wijze: "momenten", schema: GROK, marge: 20 }) }, KLOK - 60e3)]);
await aiVerwerk(b);
let ah = opslag.d.aiAanhaak?.[GID];
if (ah?.wijze !== "momenten" || ah.schema !== GROK || ah.marge !== 20 || ah.door !== "ai") fout(`aanhaak niet bewaard: ${JSON.stringify(ah)}`);
if (b.gewist.length !== 1) fout("aanhaak-melding niet opgeruimd");
if (!opslag.d.aiWacht?.[GID]) fout("aanhaak-melding wiste de 'wacht'");
if (opslag.d.taken[0].ai.log.length || opslag.d.taken[0].ai.chat.length) fout("aanhaak-melding kwam in logboek of gesprek");
delete opslag.d.aiWacht[GID];
// een oudere melding wint niet van wat er al staat; een vijandige of kapotte wordt genegeerd
await aiVerwerk(bron([mld(SLG, { aanhaak: JSON.stringify({ wijze: "luisteraar" }) }, KLOK - 3600e3), mld(SLG, { aanhaak: JSON.stringify({ wijze: P }) }), mld(SLG, { aanhaak: "{kapot" })]));
if (opslag.d.aiAanhaak?.[GID]?.wijze !== "momenten") fout(`oudere/kapotte aanhaak-melding overschreef het schema: ${JSON.stringify(opslag.d.aiAanhaak?.[GID])}`);
// wat de agent terugziet op zijn link
const t = opslag.d.aiToegang[0];
let json = JSON.parse(C.aiDocVoor(t, "", "uidIk").doc.json);
if (json.aanhaak?.wijze !== "momenten" || json.aanhaak.schema !== GROK || json.aanhaak.ingesteld_door !== "agent") fout(`AI-link mist aanhaak: ${JSON.stringify(json.aanhaak)}`);
if (!json.uitleg.some(r => /aanhaak/.test(r))) fout("uitleg op de AI-link noemt aanhaak niet");
if ("aanhaak" in JSON.parse(C.aiDocVoor(opslag.d.aiToegang[1], "", "uidIk").doc.json)) fout("Claude kreeg een aanhaak die er niet is");

// 3b. AI-scherm om 11:30: volgende check 17:00, taak ligt klaar (nog niet achter)
scherm("#ai");
let rij = [...main.querySelectorAll(".aitabel tbody tr")].find(r => /Grok/.test(r.textContent))?.textContent.replace(/\s+/g, " ") || "";
if (!/vaste momenten · volgende check 17:00/.test(rij)) fout(`tabel mist 'volgende check 17:00': ${rij}`);
if (!/ligt klaar voor de check van 17:00/.test(rij) || /achter|reageert niet/.test(rij)) fout(`tabel: hoort 'ligt klaar' te zijn: ${rij}`);
if (!/volgende check 17:00/.test(tekst(".aigebruik"))) fout("gebruik-blok mist de volgende check");
const claudeRij = [...main.querySelectorAll(".aitabel tbody tr")].find(r => /Claude/.test(r.textContent))?.textContent || "";
if (/volgende check/.test(claudeRij)) fout("Claude (zonder momenten) toont een volgende check");
if (/achter/.test(tekst(".aiwacht"))) fout("om 11:30 al 'achter' op Vandaag/AI");

// 3c. 17:25: check van 17:00 + 20 min marge voorbij, niets gemeld → achter (tabel, gebruik-blok en wacht-blok)
KLOK = nl("2026-12-09T16:25:00Z");
scherm("#ai");
rij = [...main.querySelectorAll(".aitabel tbody tr")].find(r => /Grok/.test(r.textContent))?.textContent.replace(/\s+/g, " ") || "";
if (!/achter \(check 17:00 gemist\)/.test(rij)) fout(`tabel: hoort 'achter' te zijn: ${rij}`);
if (!/volgende check 18:00/.test(rij)) fout(`tabel: volgende check hoort 18:00 te zijn: ${rij}`);
scherm("#vandaag");
const vd = main.textContent.replace(/\s+/g, " ");
if (!/agent wacht of reageert niet/.test(vd)) fout("Vandaag telt de achterlopende agent niet");
scherm("#ai");
// 17:10 nog binnen de marge; Grok meldt om 17:05 → niet meer achter
KLOK = nl("2026-12-09T16:10:00Z"); scherm("#ai");
if (/achter/.test([...main.querySelectorAll(".aitabel tbody tr")].find(r => /Grok/.test(r.textContent))?.textContent || "")) fout("17:10 (binnen de marge) al 'achter'");
KLOK = nl("2026-12-09T16:30:00Z");
await aiVerwerk(bron([mld(SLG, { taak: "tg1", status: "bezig", tekst: "Opgepakt" }, nl("2026-12-09T16:05:00Z"))]));
scherm("#ai");
rij = [...main.querySelectorAll(".aitabel tbody tr")].find(r => /Grok/.test(r.textContent))?.textContent.replace(/\s+/g, " ") || "";
if (/achter|ligt klaar/.test(rij) || !/actief/.test(rij)) fout(`na een melding hoort Grok 'actief' te zijn: ${rij}`);

// 3d. een agent die meeluistert: oude reactietijd blijft gelden (5 min)
opslag.d.taken.push({ id: "tc1", type: "taak", overzicht: "werk", titel: "Taak voor Claude", status: "open", gemaakt: iso(KLOK - 10 * 60e3),
  ai: { aan: true, agent: CID, status: "open", sinds: iso(KLOK - 10 * 60e3), deeltaken: [], log: [], chat: [], opmerking: "" } });
scherm("#ai");
if (!/reageert niet/.test([...main.querySelectorAll(".aitabel tbody tr")].find(r => /Claude/.test(r.textContent))?.textContent || "")) fout("meeluisterende agent: 'reageert niet' na 10 min ontbreekt (regressie)");

// 3e. schema met een fout (van de agent): bewaard mét fout, op de link terug te zien, geen rekenwerk
await aiVerwerk(bron([mld(SLG, { aanhaak: JSON.stringify({ wijze: "momenten", schema: "ma-zz 08:00" }) })]));
ah = opslag.d.aiAanhaak?.[GID];
if (!ah?.fout || !/onbekende dagen/.test(ah.fout)) fout(`fout in schema niet bewaard: ${JSON.stringify(ah)}`);
json = JSON.parse(C.aiDocVoor(t, "", "uidIk").doc.json);
if (!/onbekende dagen/.test(json.aanhaak?.fout || "")) fout("agent ziet de fout in zijn schema niet op de link");
scherm("#ai");
if (!/schema klopt niet/.test([...main.querySelectorAll(".aitabel tbody tr")].find(r => /Grok/.test(r.textContent))?.textContent || "")) fout("tabel meldt het kapotte schema niet");

// 3f. ontsmetten bij laden (gegevens uit de cloud/localStorage): vijandig spul valt weg
const { ontsmet } = await import(ROOT + "/js/veilig.js");
const o = ontsmet({ overzichten: [], aiAanhaak: { [GID]: { wijze: "momenten", schema: GROK, door: P, t: P + P + P, x: P }, [P]: { wijze: "luisteraar" }, aX: { wijze: P } } });
if (Object.keys(o.aiAanhaak).join() !== GID || o.aiAanhaak[GID].door !== "jij" || "x" in o.aiAanhaak[GID] || o.aiAanhaak[GID].t.length > 40) fout(`ontsmet aiAanhaak: ${JSON.stringify(o.aiAanhaak)}`);

// 3g. instellingen (ingelogd nagebootst): keuze, schema invullen, voorbeeld van de volgende checks
await C.cloudStart({ A: { onAuthStateChanged() {} }, F: {}, db: {}, auth: { currentUser: { getIdToken: async () => "nep-token" } } });
C.cloud.gebruiker = { uid: "uidIk", email: "ik@example.com", naam: "Ik" };
KLOK = nl("2026-12-09T10:30:00Z");
opslag.d.aiAanhaak = {};
mem.tk_instTab = JSON.stringify("koppelingen");
scherm("#instellingen");
const blok = () => main.querySelector(`[data-aitoegang="${SLG}"]`);
const radio = blok()?.querySelector('input[data-aiveld="wijze"][value="momenten"]');
if (!radio) fout("instellingen: keuze 'vaste momenten' ontbreekt");
else {
  radio.checked = true; radio.dispatchEvent(new window.Event("change", { bubbles: true }));
  if (opslag.d.aiAanhaak?.[GID]?.wijze !== "momenten" || opslag.d.aiAanhaak[GID].door !== "jij") fout(`keuze momenten niet bewaard: ${JSON.stringify(opslag.d.aiAanhaak)}`);
  const vak = blok()?.querySelector('input[data-aiveld="schema"]');
  if (!vak) fout("instellingen: vak voor de momenten ontbreekt");
  else {
    vak.value = "dagelijks 08:00, 20:00"; vak.dispatchEvent(new window.Event("change", { bubbles: true }));
    if (opslag.d.aiAanhaak?.[GID]?.schema !== "dagelijks 08:00, 20:00") fout("schema niet bewaard");
    if (!/Volgende checks: 20:00, morgen 08:00, morgen 20:00/.test((blok()?.textContent || "").replace(/\s+/g, " "))) fout(`voorbeeld volgende checks: ${(blok()?.textContent || "").replace(/\s+/g, " ").slice(0, 400)}`);
    const marge = blok()?.querySelector('input[data-aiveld="marge"]');
    marge.value = "45"; marge.dispatchEvent(new window.Event("change", { bubbles: true }));
    if (opslag.d.aiAanhaak?.[GID]?.marge !== 45 || opslag.d.aiAanhaak[GID].schema !== "dagelijks 08:00, 20:00") fout(`marge: ${JSON.stringify(opslag.d.aiAanhaak?.[GID])}`);
    if (blok()?.querySelector('input[data-aiveld="reactie"]')) fout("bij vaste momenten hoort 'reageert normaal binnen' weg te zijn");
  }
  // naam van de keuze (radio) bevat nooit de geheime link
  if (blok()?.innerHTML.includes(`name="ah-${SLG}`)) fout("radio-naam bevat de geheime sleutel");
}
if (document.body.innerHTML.includes("xss-a")) fout("vijandige tekst kwam in de pagina");

console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ aanhaak-test geslaagd");
process.exit(fouten.length ? 1 : 0);
