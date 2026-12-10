// Tijdkompas — test v175: 'Vandaag in je agenda' als tijdlijn van alleen vandaag.
//  - privé-inlog op een werkdag: het venster begint bij je thuiskomst (einde werk + reistijd);
//  - werkinlog: het venster is je werkdag (met reistijd);
//  - de nu-lijn staat op de goede plek, wat nu loopt heeft class "nu" (gele rand);
//  - afspraken en planning van je andere inlog staan er als neutraal blok ("Werkafspraak"/"Privéafspraak", incl. reistijd),
//    zonder titel, plaats of klik: geen titels van de andere inlog in de tijdlijn (inlog-scheiding).
//  - v176: de hele dag (0–24) door te scrollen, het venster is de focus (.dagscroll data-fvan/ftot); ◀ Vandaag ▶ met de
//    datum, op een vrije dag (werkinlog) alleen de datum; overlappende blokken schuiven naar rechts (ook in de week);
//    's ochtends eerst naar de tandarts en door naar kantoor = één blok 'Privéafspraak'; een botsing werk/privé geeft een
//    melding met Kennisgeving/Probleem (onthouden in instellingen.botsKeuzes), zonder titels van de andere inlog.
// De klok staat vast op vandaag 19:10. Draai met:  cd tests && npm install && node vandaag-agenda.mjs
import { parseHTML } from "linkedom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fouten = [];
const fout = (x) => { fouten.push(x); };
const html = fs.readFileSync(ROOT + "/index.html", "utf8");

// vaste klok: vandaag 19:10
const Echt = Date, VAST = new Echt(); VAST.setHours(19, 10, 0, 0);
// (Date.now schuift per stap 3 s op: plan.js onthoudt de afspraken van je andere inlog voor de reistijd 2 s)
let stap = 0;
class NepDate extends Echt { constructor(...a) { super(...(a.length ? a : [VAST.getTime() + stap])); } static now() { return VAST.getTime() + stap; } }
globalThis.Date = NepDate;
const op = (u, m = 0) => { const x = new Echt(VAST); x.setHours(u, m, 0, 0); return x.toISOString(); };
const vd = (() => { const x = new Echt(VAST); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; })();

const ALLE = [0, 1, 2, 3, 4, 5, 6], MORGEN = (VAST.getDay() + 1) % 7, WERKDAGEN = ALLE.filter(x => x !== MORGEN);
const data = {
  versie: 2, demo: false,
  overzichten: [
    { id: "prive", naam: "Privé", icoon: "🏠", kleur: "#3a7", modus: "vrij", tijden: [], eigenaar: "uidIk" },
    { id: "werk", naam: "Werk", icoon: "💼", kleur: "#37a", modus: "vast", locatie: "kantoor", tijden: [{ dagen: WERKDAGEN, van: "08:30", tot: "17:00", locatie: "kantoor" }], eigenaar: "uidHoofd" },
  ],
  mappen: [], projecten: [], taken: [], koers: [],
  locaties: [{ id: "thuis", naam: "Thuis", icoon: "🏠", reistijd: 0 }, { id: "kantoor", naam: "Kantoor", icoon: "🏢", reistijd: 40 }, { id: "gans", naam: "Restaurant De Gans", icoon: "🍽", reistijd: 30 }, { id: "tand", naam: "Tandartspraktijk", icoon: "🦷", reistijd: 15 }],
  beschikbaar: [{ dagen: ALLE, van: "07:00", tot: "23:00" }],
  agendas: { gPrive: { naam: "Privé-agenda", lijst: "prive" }, oWerk: { naam: "Outlook werk", lijst: "werk" } },
  bezet: [
    { id: "e1", bron: "gPrive", titel: "Tandarts Zebra", start: op(19, 0), eind: op(19, 30) },               // eigen, loopt nu
    { id: "e2", bron: "oWerk", titel: "Geheim Outlookoverleg", start: op(20, 0), eind: op(20, 30) },        // agenda bij de werklijst
    { id: "e3", bron: "gPrive", titel: "Bioscoop Zebra", start: op(21, 45), eind: op(23, 0) },              // eigen, botst met het klantoverleg
  ],
  planning: [], afwezig: {}, instellingen: {},
};
const famDoc = {   // het document van je gelinkte werkaccount (zonder e-mail: ook dan herkennen als andere inlog)
  bezet: [{ id: "f1", bron: "x", titel: "Geheim klantoverleg", plaats: "Restaurant De Gans", start: op(21, 30), eind: op(22, 0) }],
  planning: [{ id: "f2", titel: "Geheime werktaak", overzicht: "werk", start: op(22, 45), eind: op(23, 0) }],
  agendas: {},
};

const { window, document } = parseHTML(html);
const mem = { tijdkompas_v1: JSON.stringify(data) };
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
for (const [k, v] of Object.entries({
  window, document, location: new URL("https://brennyc86.github.io/tijdkompas/#vandaag"),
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
window.HTMLElement.prototype.close = function () { this.open = false; };
window.HTMLElement.prototype.scrollIntoView = function () {};
window.HTMLElement.prototype.focus = function () {};
document.elementsFromPoint = () => [];
process.on("unhandledRejection", e => fout("onverwacht: " + e.message));

await import(ROOT + "/js/app.js");
const { opslag, bewaar, sessie } = await import(ROOT + "/js/data.js");
const C = await import(ROOT + "/js/cloud.js");
const main = document.querySelector("#main");
const inlog = (ik) => { sessie.ik = ik; sessie.familie = ["uidHoofd", "uidIk"]; C.cloud.familie = ["uidHoofd", "uidIk"]; C.cloud.hoofdUid = "uidHoofd"; C.cloud.gebruiker = { uid: ik, naam: "Test Persoon", email: "" }; };
const vandaag = () => { stap += 3000; globalThis.location.hash = "#vandaag"; bewaar(); return main.querySelector(".dagtijd"); };
const venster = () => { const s = main.querySelector(".dagscroll"); return s ? [+s.dataset.fvan, +s.dataset.ftot] : [NaN, NaN]; };
const klik = (el) => el?.dispatchEvent(new window.Event("click", { bubbles: true }));
const baanRechts = (el) => /left:calc\(\d+% \+ 3px\)/.test(el?.getAttribute("style") || "");
const geheim = ["Geheim", "Outlookoverleg", "klantoverleg", "werktaak", "De Gans"];
const lekt = (el, wat) => { const h = el.outerHTML; for (const g of geheim) if (h.includes(g)) fout(`${wat}: "${g}" van de andere inlog staat in de tijdlijn`); };

// ---- 1. privé-inlog op een werkdag ----
inlog("uidIk"); C.testFamilieDoc("uidHoofd", famDoc);
{
  const t = vandaag(), k = t?.querySelector(".wdag.focus");
  if (!t || !k) fout("Privé: geen tijdlijn (.dagtijd met .wdag.focus)");
  else {
    if (k.dataset.dag !== vd) fout(`Privé: dag ${k.dataset.dag} i.p.v. ${vd}`);
    if (k.dataset.van !== "0" || k.dataset.tot !== "24") fout(`Privé: niet de hele dag te scrollen (${k.dataset.van}–${k.dataset.tot})`);
    const [van, tot] = venster();
    // werk tot 17:00 + 40 min reistijd (+ marge): thuis ná 17:40, op een half uur naar beneden
    if (!(van >= 17.5 && van <= 18.5)) fout(`Privé: venster begint om ${van} (verwacht na thuiskomst, 17:30–18:30)`);
    if (!(tot >= 23)) fout(`Privé: venster eindigt om ${tot} (verwacht tot je bedtijd 23:00)`);
    if (!/vanaf/.test(main.querySelector(".dagtijduitleg")?.textContent || "")) fout(`Privé: uitleg zegt "${main.querySelector(".dagtijduitleg")?.textContent}"`);
    // eigen afspraak met titel, en die loopt nu: gele rand
    const eigen = k.querySelector('[data-ev="e1"]');
    if (!eigen || !/Tandarts Zebra/.test(eigen.textContent)) fout("Privé: eigen afspraak ontbreekt of zonder titel");
    else if (!eigen.classList.contains("nu")) fout("Privé: de afspraak die nu loopt heeft geen gele rand (class nu)");
    // nu-lijn op 19:10
    const lijn = k.querySelector(".nulijn"), uh = +k.dataset.uurh;
    if (!lijn || lijn.hasAttribute("hidden")) fout("Privé: nu-lijn ontbreekt of is verborgen");
    else if (Math.abs(parseFloat(lijn.getAttribute("style").match(/top:([-\d.]+)px/)[1]) - (19 + 10 / 60 - 0) * uh) > 1) fout(`Privé: nu-lijn staat op ${lijn.getAttribute("style")}`);
    if (lijn?.dataset.tijd !== "19:10") fout(`Privé: nu-lijn zegt ${lijn?.dataset.tijd}`);
    // de andere inlog: neutraal, met reistijd, zonder titel en zonder klik
    const n = [...k.querySelectorAll(".neutraal")];
    const tekst = n.map(x => x.textContent.replace(/\s+/g, " ").trim());
    if (!tekst.some(x => /Werkafspraak/.test(x))) fout(`Privé: geen neutraal blok 'Werkafspraak' (${tekst.join(" | ")})`);
    const klant = n.find(x => /Werkafspraak/.test(x.textContent) && /incl\. reistijd/.test(x.textContent));
    if (!klant) fout(`Privé: het klantoverleg op kantoor staat er niet met reistijd (${tekst.join(" | ")})`);
    else if (!/^21:00–22:30/.test(klant.querySelector(".btijd")?.textContent || "")) fout(`Privé: klantoverleg incl. reistijd: ${klant.querySelector(".btijd")?.textContent}`);
    if (!n.some(x => /20:00–20:30/.test(x.textContent))) fout(`Privé: afspraak uit de werkagenda (bij de werklijst) niet neutraal (${tekst.join(" | ")})`);
    if (!tekst.some(x => /^💼 Werk(?!afspraak)22:45–23:00/.test(x))) fout(`Privé: ingepland werk van de andere inlog niet als 'Werk' (${tekst.join(" | ")})`);
    for (const x of n) if (x.hasAttribute("data-ev") || x.hasAttribute("data-blok")) fout("Privé: neutraal blok is aan te klikken (zou details tonen)");
    // je werkdag staat er (buiten het venster, te zien door te scrollen) als "Werk" met reistijd
    if (!tekst.some(x => /^💼 Werk07:50–17:40 · incl\. reistijd/.test(x))) fout(`Privé: werkdag niet als 'Werk' met reistijd (${tekst.join(" | ")})`);
    // overlappend: de bioscoop (begint later) schuift naar rechts
    if (!baanRechts(k.querySelector('[data-ev="e3"]'))) fout("Privé: overlappende afspraak schuift niet naar rechts");
    if (!k.querySelector('[data-ev="e3"]')?.classList.contains("botst")) fout("Privé: botsende afspraak niet gemarkeerd");
    lekt(t, "Privé");
    for (const r of k.querySelectorAll(".reisband")) for (const g of geheim) if ((r.getAttribute("title") || "").includes(g)) fout("Privé: reistijd noemt de afspraak van de andere inlog");
  }
}

// ---- 1b. melding bij een botsing werk/privé ----
{
  const p = main.querySelector(".botsapp");
  if (!p) fout("Botsing: geen melding op Vandaag");
  else {
    const t = p.textContent.replace(/\s+/g, " ");
    if (!/Bioscoop Zebra/.test(t) || !/werkafspraak 21:00–22:30 \(met reistijd\)/.test(t)) fout(`Botsing: melding zegt "${t}"`);
    for (const g of geheim) if (p.outerHTML.includes(g)) fout(`Botsing: "${g}" van de andere inlog staat in de melding`);
    klik(p.querySelector('[data-botskeuze$="|probleem"]'));
    const k1 = Object.values(opslag.d.instellingen.botsKeuzes || {});
    if (k1.length !== 1 || k1[0].k !== "probleem") fout(`Botsing: probleem niet onthouden (${JSON.stringify(opslag.d.instellingen.botsKeuzes)})`);
    if (!main.querySelector(".botsapp .botsrij.probleem")) fout("Botsing: probleem blijft niet (gemarkeerd) staan");
    klik(main.querySelector('.botsapp [data-botskeuze$="|kennis"]'));
    if (main.querySelector(".botsapp")) fout("Botsing: na Kennisgeving staat de melding er nog");
    if (main.querySelector('[data-ev="e3"]')?.classList.contains("botst")) fout("Botsing: na Kennisgeving nog gemarkeerd");
    const k2 = Object.values(opslag.d.instellingen.botsKeuzes || {});
    if (k2.length !== 1 || k2[0].k !== "kennis") fout(`Botsing: kennisgeving niet onthouden (${JSON.stringify(opslag.d.instellingen.botsKeuzes)})`);
    if (JSON.stringify(opslag.d.instellingen.botsKeuzes).match(/Geheim|Bioscoop|Zebra/)) fout("Botsing: titel in de opgeslagen keuze");
  }
}

// ---- 2. werkinlog: je werkdag, privé neutraal; 's ochtends eerst naar de tandarts, dan door naar kantoor ----
C.testFamilieDoc("uidHoofd", null);
opslag.d.bezet.push({ id: "e4", bron: "gPrive", titel: "Tandarts Ochtend", plaats: "Tandartspraktijk", start: op(8, 0), eind: op(9, 0) });
inlog("uidHoofd");
{
  const t = vandaag(), k = t?.querySelector(".wdag.focus");
  if (!t || !k) fout("Werk: geen tijdlijn");
  else {
    const [van, tot] = venster();
    // v177: zonder reistijd: aankomst tot vertrek, en de tandarts (8:00) valt erover heen
    if (van !== 8) fout(`Werk: venster begint om ${van} (verwacht 8:00: de tandarts, zonder reistijd)`);
    if (tot !== 20.5) fout(`Werk: venster eindigt om ${tot} (werk tot 17:00, plus je eigen afspraak tot 20:30)`);
    if (!/aankomst tot vertrek/.test(main.querySelector(".dagtijduitleg")?.textContent || "")) fout("Werk: uitleg noemt niet 'aankomst tot vertrek'");
    // de dag past op het scherm (800 px hoog): de kolom is niet hoger dan wat er overblijft, het venster past erin
    const sc = main.querySelector(".dagscroll"), hoog = parseFloat(sc?.getAttribute("style").match(/height:([\d.]+)px/)[1]), uh = +sc?.dataset.uurh;
    if (!(hoog <= 560) || Math.abs(uh * (tot - van) - hoog) > uh) fout(`Werk: kolom ${hoog}px met ${uh}px per uur past niet bij het venster ${van}–${tot}`);
    if (+k.dataset.uurh !== uh) fout("Werk: dagkolom gebruikt een andere uurhoogte dan de kolom");
    const ochtend = [...k.querySelectorAll(".neutraal")].find(x => /07:45–09:40 · incl\. reistijd/.test(x.textContent));
    if (!ochtend || !/Privéafspraak/.test(ochtend.textContent)) fout(`Werk: tandarts + reis naar kantoor niet als één Privéafspraak (${[...k.querySelectorAll(".neutraal")].map(x => x.textContent.replace(/\s+/g, " ").trim()).join(" | ")})`);
    if (!/werkdag/.test(main.querySelector(".dagtijduitleg")?.textContent || "")) fout(`Werk: uitleg zegt "${main.querySelector(".dagtijduitleg")?.textContent}"`);
    if (!/Geheim Outlookoverleg/.test(k.querySelector('[data-ev="e2"]')?.textContent || "")) fout("Werk: eigen werkafspraak zonder titel");
    const n = [...k.querySelectorAll(".neutraal")];
    const tandarts = n.find(x => /Privéafspraak/.test(x.textContent) && /19:00–19:30/.test(x.textContent));
    if (!tandarts) fout("Werk: privéafspraak niet neutraal");
    else if (!tandarts.classList.contains("nu")) fout("Werk: neutraal blok dat nu loopt heeft geen gele rand");
    for (const g of ["Tandarts", "Zebra", "Bioscoop", "Tandartspraktijk"]) if (t.outerHTML.includes(g)) fout(`Werk: "${g}" van de privé-inlog staat in de tijdlijn`);
    if (!k.querySelector(".vastvak")) fout("Werk: werktijden ontbreken");
  }
}

// ---- 2b. ◀ Vandaag ▶: morgen is voor je werk een vrije dag (alleen de datum), voor privé de hele dag ----
{
  const morgen = new Echt(VAST); morgen.setDate(morgen.getDate() + 1);
  const naam = ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"][morgen.getDay()];
  const overmorgen = new Echt(VAST); overmorgen.setDate(overmorgen.getDate() + 2);
  const KORT = ["zo", "ma", "di", "wo", "do", "vr", "za"];
  // morgen is leeg: vandaag al een doorspoelknop naar overmorgen, met de dag erbij
  const sp = main.querySelector(".vdspoel[data-w='2']");
  // v191: zelfde vorm als ◀ ▶ met twee pijlen en alleen "MA 14-12" (dag in hoofdletters, dd-mm)
  const p2 = (n) => String(n).padStart(2, "0"), kortLabel = `${KORT[overmorgen.getDay()].toUpperCase()} ${p2(overmorgen.getDate())}-${p2(overmorgen.getMonth() + 1)}`;
  if (!sp || sp.textContent.replace(/\s+/g, " ").trim() !== `${kortLabel} ▶▶`) fout(`Doorspoelen: niet "${kortLabel} ▶▶" naar overmorgen (${main.querySelector(".vdnav")?.textContent.replace(/\s+/g, " ")})`);
  // vaste plekken: links (doorspoelen, ◀) | Vandaag | rechts (▶, doorspoelen) — Vandaag altijd het middelste vak
  const nav = main.querySelector(".vdnav"), vakken = [...(nav?.children || [])];
  if (vakken.length !== 3 || !vakken[0].matches(".vdnavl") || !vakken[1].matches(".vdnu[data-w='0']") || !vakken[2].matches(".vdnavr")
      || vakken[0].lastElementChild?.dataset.w !== "-1" || vakken[2].firstElementChild?.dataset.w !== "1") fout("Dagknoppen: geen vaste plekken (links | Vandaag | rechts): " + nav?.innerHTML.slice(0, 300));
  if (main.querySelector(".vdspoel[data-w^='-']")) fout("Doorspoelen: ⏪ terwijl gisteren en vandaag iets hebben");
  stap += 3000; klik(main.querySelector('[data-actie="vdDag"][data-w="1"]'));
  if (!main.querySelector(".vdspoel[data-w='-1']") || !main.querySelector(".vdspoel[data-w='1']")) fout("Doorspoelen: op een lege dag geen ◀◀ en ▶▶");
  if (!/^◀◀ [A-Z]{2} \d\d-\d\d$/.test(main.querySelector(".vdspoel[data-w='-1']")?.textContent.replace(/\s+/g, " ").trim() || "") || main.querySelector(".vdnav .vdnavl .vdspoel + [data-w='-1']") === null) fout("Doorspoelen terug: niet '◀◀ MA 14-12' links naast ◀");
  const dt = main.querySelector(".vddatum")?.textContent || "";
  if (!dt.startsWith(naam + " " + morgen.getDate())) fout(`Dagkeuze: datum "${dt}" i.p.v. ${naam} ${morgen.getDate()}`);
  if (main.querySelector(".dagscroll")) fout("Dagkeuze: vrije dag (werkinlog) toont toch een tijdlijn");
  if (!main.querySelector(".vdvrij")) fout("Dagkeuze: geen regel 'vrije dag'");
  inlog("uidIk"); stap += 3000; bewaar();
  if (main.querySelector(".vdspoel")) fout("Doorspoelen: knop bij privé (elke dag heeft iets)");
  if (!main.querySelector(".dagscroll") || !/Vrije dag: je hele dag/.test(main.querySelector(".dagtijduitleg")?.textContent || "")) fout("Dagkeuze: privé op een vrije dag toont niet de hele dag");
  if (main.querySelector(".nulijn:not([hidden])")) fout("Dagkeuze: nu-lijn op een andere dag");
  stap += 3000; klik(main.querySelector('[data-actie="vdDag"][data-w="0"]'));
  if (main.querySelector(".vddatum")?.dataset.vddag !== vd) fout("Dagkeuze: Vandaag-knop gaat niet terug naar vandaag");
  inlog("uidHoofd");
}

// ---- 3. de week in de agenda blijft zoals hij was (6–24 uur, titels van je andere inlog licht zichtbaar) ----
inlog("uidIk"); C.testFamilieDoc("uidHoofd", famDoc);
stap += 3000; globalThis.location.hash = "#agenda"; bewaar();
{
  const kol = main.querySelector(`.wdag[data-dag="${vd}"]`);
  if (!kol) fout("Agenda: kolom van vandaag ontbreekt");
  else {
    if (kol.dataset.van !== "6" || kol.dataset.tot !== "24") fout(`Agenda: venster ${kol.dataset.van}–${kol.dataset.tot} i.p.v. 6–24`);
    if (kol.classList.contains("focus") || kol.querySelector(".neutraal")) fout("Agenda: week gebruikt de Vandaag-weergave");
    if (!/Geheim klantoverleg/.test(kol.innerHTML)) fout("Agenda: afspraak van de andere inlog niet (licht) in de week");
    if (!baanRechts(kol.querySelector('[data-ev="e3"]')) && !baanRechts(kol.querySelector('[data-ev="f1"]'))) fout("Agenda: overlappende afspraken niet naast elkaar");
  }
  if (main.querySelectorAll(".uren div").length !== 17) fout(`Agenda: ${main.querySelectorAll(".uren div").length} uurlabels i.p.v. 17`);
}
console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ vandaag-agenda-test geslaagd");
process.exit(fouten.length ? 1 : 0);
