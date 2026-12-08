// Tijdkompas — test v175: 'Vandaag in je agenda' als tijdlijn van alleen vandaag.
//  - privé-inlog op een werkdag: het venster begint bij je thuiskomst (einde werk + reistijd);
//  - werkinlog: het venster is je werkdag (met reistijd);
//  - de nu-lijn staat op de goede plek, wat nu loopt heeft class "nu" (gele rand);
//  - afspraken en planning van je andere inlog staan er als neutraal blok ("Werkafspraak"/"Privéafspraak", incl. reistijd),
//    zonder titel, plaats of klik: geen titels van de andere inlog in de tijdlijn (inlog-scheiding).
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

const ALLE = [0, 1, 2, 3, 4, 5, 6];
const data = {
  versie: 2, demo: false,
  overzichten: [
    { id: "prive", naam: "Privé", icoon: "🏠", kleur: "#3a7", modus: "vrij", tijden: [], eigenaar: "uidIk" },
    { id: "werk", naam: "Werk", icoon: "💼", kleur: "#37a", modus: "vast", locatie: "kantoor", tijden: [{ dagen: ALLE, van: "08:30", tot: "17:00", locatie: "kantoor" }], eigenaar: "uidHoofd" },
  ],
  mappen: [], projecten: [], taken: [], koers: [],
  locaties: [{ id: "thuis", naam: "Thuis", icoon: "🏠", reistijd: 0 }, { id: "kantoor", naam: "Kantoor", icoon: "🏢", reistijd: 40 }, { id: "gans", naam: "Restaurant De Gans", icoon: "🍽", reistijd: 30 }],
  beschikbaar: [{ dagen: ALLE, van: "07:00", tot: "23:00" }],
  agendas: { gPrive: { naam: "Privé-agenda", lijst: "prive" }, oWerk: { naam: "Outlook werk", lijst: "werk" } },
  bezet: [
    { id: "e1", bron: "gPrive", titel: "Tandarts Zebra", start: op(19, 0), eind: op(19, 30) },               // eigen, loopt nu
    { id: "e2", bron: "oWerk", titel: "Geheim Outlookoverleg", start: op(20, 0), eind: op(20, 30) },        // agenda bij de werklijst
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
const geheim = ["Geheim", "Outlookoverleg", "klantoverleg", "werktaak", "De Gans"];
const lekt = (el, wat) => { const h = el.outerHTML; for (const g of geheim) if (h.includes(g)) fout(`${wat}: "${g}" van de andere inlog staat in de tijdlijn`); };

// ---- 1. privé-inlog op een werkdag ----
inlog("uidIk"); C.testFamilieDoc("uidHoofd", famDoc);
{
  const t = vandaag(), k = t?.querySelector(".wdag.focus");
  if (!t || !k) fout("Privé: geen tijdlijn (.dagtijd met .wdag.focus)");
  else {
    if (k.dataset.dag !== vd) fout(`Privé: dag ${k.dataset.dag} i.p.v. ${vd}`);
    const van = +k.dataset.van, tot = +k.dataset.tot;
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
    else if (Math.abs(parseFloat(lijn.getAttribute("style").match(/top:([-\d.]+)px/)[1]) - (19 + 10 / 60 - van) * uh) > 1) fout(`Privé: nu-lijn staat op ${lijn.getAttribute("style")}`);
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
    // werktijden vallen buiten het venster: hooguit het staartje tot je thuis bent, bovenaan
    for (const x of n.filter(x => /07:\d\d/.test(x.textContent))) if (!/top:0px/.test(x.getAttribute("style")) || parseFloat(x.getAttribute("style").match(/height:([\d.]+)px/)[1]) > 20) fout(`Privé: werktijden staan in het privévenster (${x.getAttribute("style")})`);
    lekt(t, "Privé");
    for (const r of k.querySelectorAll(".reisband")) for (const g of geheim) if ((r.getAttribute("title") || "").includes(g)) fout("Privé: reistijd noemt de afspraak van de andere inlog");
  }
}

// ---- 2. werkinlog: je werkdag, privé neutraal ----
C.testFamilieDoc("uidHoofd", null);
inlog("uidHoofd");
{
  const t = vandaag(), k = t?.querySelector(".wdag.focus");
  if (!t || !k) fout("Werk: geen tijdlijn");
  else {
    const van = +k.dataset.van, tot = +k.dataset.tot;
    if (!(van >= 7 && van <= 8)) fout(`Werk: venster begint om ${van} (verwacht vertrek naar je werk, 7:00–8:00)`);
    if (!(tot >= 20.5 && tot <= 21)) fout(`Werk: venster eindigt om ${tot} (werk tot 17:40, plus je eigen afspraak tot 20:30)`);
    if (!/werkdag/.test(main.querySelector(".dagtijduitleg")?.textContent || "")) fout(`Werk: uitleg zegt "${main.querySelector(".dagtijduitleg")?.textContent}"`);
    if (!/Geheim Outlookoverleg/.test(k.querySelector('[data-ev="e2"]')?.textContent || "")) fout("Werk: eigen werkafspraak zonder titel");
    const n = [...k.querySelectorAll(".neutraal")];
    const tandarts = n.find(x => /Privéafspraak/.test(x.textContent));
    if (!tandarts) fout("Werk: privéafspraak niet neutraal");
    else if (!tandarts.classList.contains("nu")) fout("Werk: neutraal blok dat nu loopt heeft geen gele rand");
    if (t.outerHTML.includes("Tandarts") || t.outerHTML.includes("Zebra")) fout("Werk: titel van de privéafspraak staat in de tijdlijn");
    if (!k.querySelector(".vastvak")) fout("Werk: werktijden ontbreken");
  }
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
  }
  if (main.querySelectorAll(".uren div").length !== 17) fout(`Agenda: ${main.querySelectorAll(".uren div").length} uurlabels i.p.v. 17`);
}
console.log(fouten.length ? "FOUT:\n- " + [...new Set(fouten)].join("\n- ") : "✓ vandaag-agenda-test geslaagd");
process.exit(fouten.length ? 1 : 0);
