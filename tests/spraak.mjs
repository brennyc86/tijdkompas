// Tijdkompas — test van 🎤 inspreken en 🔊 voorlezen (js/spraak.js, v167), met nagebootste Web Speech API.
// Draai met:  cd tests && node spraak.mjs
// - zonder ondersteuning in de browser: geen knoppen (dan werkt het microfoontje van het toetsenbord)
// - inspreken: tekst komt áchter wat er al stond, tussenresultaten zichtbaar, nogmaals tikken = stoppen, nette foutmeldingen
// - voorlezen: Nederlandse stem (nl-NL, dan nl-BE), nogmaals tikken = stoppen, 'Lees alle vragen voor' leest taak + vraag per vraag
import { parseHTML } from "linkedom";
const ROOT = new URL("..", import.meta.url).pathname;
const fouten = [];
const fout = (t) => fouten.push(t);
const ok = (v, t) => { if (!v) fout(t); };

const { window, document } = parseHTML(`<!doctype html><html><body><main id="main"></main></body></html>`);
const zet = (naam, waarde) => Object.defineProperty(globalThis, naam, { value: waarde, writable: true, configurable: true });
zet("window", window); zet("document", document);
const mem = {}; zet("localStorage", { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }); zet("CSS", { escape: (s) => String(s).replace(/["\\]/g, "\\$&") });
window.matchMedia = () => ({ matches: false });
const echteTimeout = setTimeout;
const main = document.querySelector("#main");
const klik = (el) => el.dispatchEvent(new window.Event("click", { bubbles: true, cancelable: true }));

const S = await import(ROOT + "/js/spraak.js");

// 1. zonder ondersteuning: niets
ok(!S.kanInspreken() && !S.kanVoorlezen(), "zonder Web Speech meldt spraak.js toch ondersteuning");
ok(S.spraakVak("<textarea></textarea>") === "<textarea></textarea>", "zonder SpeechRecognition toch een 🎤-knop");
ok(S.voorleesKnop("v:1") === "", "zonder speechSynthesis toch een 🔊-knop");

// 2. nagebootste herkenning (webkit-variant, zoals Safari/Chrome)
let laatste = null;
class NepHerkenner {
  constructor() { laatste = this; this.gestart = false; this.gestopt = false; }
  start() { this.gestart = true; }
  stop() { this.gestopt = true; echteTimeout(() => this.onend?.(), 0); }
  abort() { this.gestopt = true; }
  zeg(delen) {   // delen: [[tekst, isFinal], …] = alle resultaten tot nu toe
    const results = delen.map(([t, f]) => Object.assign([{ transcript: t }], { isFinal: f }));
    this.onresult?.({ results, resultIndex: 0 });
  }
}
window.webkitSpeechRecognition = NepHerkenner;
const meldingen = [];
S.spraakMelding((t) => meldingen.push(t));
S.spraakStart();
ok(S.kanInspreken(), "webkitSpeechRecognition niet herkend");
main.innerHTML = S.spraakVak(`<textarea data-aiantwoord="t1" maxlength="60">Eerst getypt.</textarea>`);
const vak = main.querySelector("textarea"), mic = main.querySelector("[data-inspreek]");
ok(mic && mic.closest(".spraakvak") === vak.closest(".spraakvak"), "🎤-knop staat niet bij het tekstvak");
ok(/Google of Apple/.test(mic?.getAttribute("title") || ""), "uitleg over de spraakdienst (privacy) ontbreekt in de tooltip");
let inputs = 0; vak.addEventListener("input", () => inputs++);
klik(mic);
ok(laatste?.gestart, "tikken op 🎤 start de herkenning niet");
ok(laatste?.lang === "nl-NL" && laatste.interimResults === true, `herkenning niet in nl-NL met tussenresultaten (${laatste?.lang})`);
ok(main.querySelector(".spraakvak.luistert .spraakstatus"), "geen 'luistert…'-status zichtbaar");
laatste.zeg([["hallo", false]]);
ok(vak.value === "Eerst getypt. Hallo", `tussenresultaat niet achteraan zichtbaar: "${vak.value}"`);
laatste.zeg([["hallo wereld", true], ["nog", false]]);
ok(vak.value === "Eerst getypt. Hallo wereld nog", `vast + tussenresultaat fout: "${vak.value}"`);
laatste.zeg([["hallo wereld", true], ["nog iets heel lang dat niet meer past in het vak", true]]);
ok(vak.value.length <= 60 && vak.value.startsWith("Eerst getypt. Hallo wereld nog"), `maxlength niet gerespecteerd: "${vak.value}" (${vak.value.length})`);
ok(inputs >= 3, "geen input-event (opslaan/autogrootte merkt de tekst niet op)");
const h1 = laatste;
klik(mic);   // nogmaals tikken = stoppen
ok(h1.gestopt, "nogmaals tikken stopt de herkenning niet");
await new Promise(r => echteTimeout(r, 10));
ok(!S.spraakActief() && !main.querySelector(".luistert,.spraakstatus"), "na stoppen blijft 'luistert…' staan");
ok(vak.value.startsWith("Eerst getypt. Hallo wereld"), "tekst weg na stoppen");

// leeg vak: hoofdletter aan het begin, niets overschreven
main.innerHTML = S.spraakVak(`<textarea name="notitie"></textarea>`);
klik(main.querySelector("[data-inspreek]"));
laatste.zeg([["boodschappen doen", true]]);
ok(main.querySelector("textarea").value === "Boodschappen doen", `leeg vak: "${main.querySelector("textarea").value}"`);
laatste.onend();
ok(!S.spraakActief(), "onend van de browser zet het luisteren niet uit");

// foutmeldingen
for (const [code, verwacht] of [["not-allowed", /toestemming/i], ["audio-capture", /microfoon/i], ["service-not-allowed", /toetsenbord/i], ["no-speech", /Niets gehoord/]]) {
  meldingen.length = 0;
  klik(main.querySelector("[data-inspreek]"));
  laatste.onerror({ error: code }); laatste.onend();
  ok(meldingen.some(m => verwacht.test(m)), `fout ${code}: melding ontbreekt of onduidelijk (${meldingen.join(" | ")})`);
  ok(!main.querySelector(".luistert"), `fout ${code}: blijft op 'luistert…' staan`);
}
meldingen.length = 0;
klik(main.querySelector("[data-inspreek]")); laatste.onerror({ error: "aborted" }); laatste.onend();
ok(!meldingen.length, "afbreken door jezelf geeft toch een foutmelding");
// start() gooit (bijv. geen toestemming): netjes melden
window.webkitSpeechRecognition = class extends NepHerkenner { start() { const e = new Error("nee"); e.name = "NotAllowedError"; throw e; } };
meldingen.length = 0;
klik(main.querySelector("[data-inspreek]"));
ok(meldingen.some(m => /toestemming/i.test(m)) && !S.spraakActief() && !main.querySelector(".luistert"), "start() die faalt: geen nette melding of blijft hangen");
window.webkitSpeechRecognition = NepHerkenner;

// tekstvak dat opnieuw getekend wordt tijdens het inspreken (de app ververst): verder in het nieuwe vak
main.innerHTML = S.spraakVak(`<textarea data-aiantwoord="t9"></textarea>`);
klik(main.querySelector("[data-inspreek]"));
laatste.zeg([["eerste deel", true]]);
main.innerHTML = S.spraakVak(`<textarea data-aiantwoord="t9">Eerste deel</textarea>`);
laatste.zeg([["eerste deel", true], ["tweede", false]]);
ok(main.querySelector("textarea").value === "Eerste deel tweede", `na hertekenen niet verder in het nieuwe vak: "${main.querySelector("textarea").value}"`);
ok(main.querySelector(".spraakvak.luistert"), "na hertekenen geen 'luistert…' bij het nieuwe vak");
klik(main.querySelector("[data-inspreek]"));
await new Promise(r => echteTimeout(r, 10));

// bekijk-tabblad: knop bij een bestaand vak (DOM, geen HTML)
main.innerHTML = `<form><textarea id="terugtekst"></textarea></form>`;
S.spraakKnopBij(main.querySelector("#terugtekst"));
ok(main.querySelector(".spraakvak #terugtekst") && main.querySelector(".spraakvak [data-inspreek]"), "spraakKnopBij zet geen 🎤 bij het vak");
S.spraakKnopBij(main.querySelector("#terugtekst"));
ok(main.querySelectorAll("[data-inspreek]").length === 1, "spraakKnopBij twee keer = twee knoppen");

// 3. voorlezen
const gesproken = []; let geannuleerd = 0;
window.SpeechSynthesisUtterance = function (t) { this.text = t; };
window.speechSynthesis = {
  stemmen: [{ name: "Samantha", lang: "en-US" }, { name: "Ellen", lang: "nl-BE" }, { name: "Xander", lang: "nl-NL" }],
  getVoices() { return this.stemmen; }, speak(u) { gesproken.push(u); }, cancel() { geannuleerd++; gesproken.length = 0; }, resume() {}, addEventListener() {},
};
ok(S.kanVoorlezen(), "speechSynthesis niet herkend");
ok(S.nlStem()?.name === "Xander", `geen nl-NL-stem gekozen (${S.nlStem()?.name})`);
window.speechSynthesis.stemmen = [{ name: "Samantha", lang: "en-US" }, { name: "Ellen", lang: "nl_BE" }];
// stemmen worden pas na 'voiceschanged' bekend: nlStem kijkt opnieuw als de lijst nog leeg was
ok(S.nlStem()?.name === "Xander" || S.nlStem()?.name === "Ellen", "stemkeuze faalt na wisselen");
main.innerHTML = `<div class="paneel aibeoordeel aivragen"><h3>❓ Vragen ${S.voorleesKnop("alle", "Lees alle vragen voor")}</h3>
  <div class="airij"><div class="ibody"><a class="ititel">Taak één</a> ${S.voorleesKnop("v:a")}<div class="aitekst">Welke kleur wil je?</div>
    <div class="aiinvoer">${S.spraakVak(`<textarea data-aiantwoord="a"></textarea>`)}</div></div></div>
  <div class="airij"><div class="ibody"><a class="ititel">Taak twee</a> ${S.voorleesKnop("v:b")}<div class="aitekst">Mag het morgen? Zie https://example.com/x voor info.</div></div></div></div>`;
const lb = main.querySelector('[data-voorlees="v:b"]');
klik(lb);
ok(gesproken.length >= 1 && gesproken.every(u => u.lang?.toLowerCase().startsWith("nl")), "voorlezen niet in het Nederlands");
const tekstB = gesproken.map(u => u.text).join(" ");
ok(/Taak twee/.test(tekstB) && /Mag het morgen/.test(tekstB) && !/Welke kleur/.test(tekstB), `🔊 bij één vraag leest verkeerde tekst: "${tekstB}"`);
ok(!/https?:/.test(tekstB), "een link wordt letterlijk voorgelezen");
ok(lb.classList.contains("spreekt") && S.leestVoor() === "v:b", "🔊 toont niet dat er voorgelezen wordt");
const voor = geannuleerd;
klik(lb);   // nogmaals tikken = stoppen
ok(geannuleerd > voor && !S.leestVoor() && !lb.classList.contains("spreekt"), "nogmaals tikken stopt het voorlezen niet");
klik(main.querySelector('[data-voorlees="alle"]'));
const alles = gesproken.map(u => u.text).join(" ");
ok(/Vraag 1\..*Taak één.*Welke kleur.*Vraag 2\..*Taak twee.*Mag het morgen/.test(alles), `'Lees alle vragen voor' leest niet taak + vraag in volgorde: "${alles}"`);
// einde van het laatste stuk: knop weer uit
gesproken.at(-1).onend?.();
ok(!S.leestVoor() && !main.querySelector(".spreekt"), "na het voorlezen blijft 🔊 'aan' staan");
// inspreken stopt het voorlezen (anders hoort de microfoon de stem)
klik(lb); const v2 = geannuleerd;
klik(main.querySelector("[data-inspreek]"));
ok(geannuleerd > v2 && !S.leestVoor(), "inspreken starten stopt het voorlezen niet");
klik(main.querySelector("[data-inspreek]"));
await new Promise(r => echteTimeout(r, 10));
// eigen leestekst (status/laatste melding, kaart zonder toelichting)
main.innerHTML = `<div class="aistatus">Status ${S.voorleesKnop("s:x", "", 'Status: bezig. Laatste melding: "klaar" <b>')}</div>`;
klik(main.querySelector('[data-voorlees="s:x"]'));
ok(gesproken.map(u => u.text).join(" ") === 'Status: bezig. Laatste melding: "klaar" <b>', `leestekst niet letterlijk voorgelezen: "${gesproken.map(u => u.text).join(" ")}"`);
ok(!main.querySelector("b"), "leestekst komt als HTML in de pagina");
S.stopVoorlezen();
// v170: prettigste stem: Google Nederlands > Premium/Enhanced/Natural > overige nl-NL > nl-BE; eigen keuze per apparaat
window.speechSynthesis.stemmen = [{ name: "Microsoft Frank - Dutch", lang: "nl-NL", localService: true }, { name: "Ellen", lang: "nl-BE" }, { name: "Google Nederlands", lang: "nl-NL", localService: false }, { name: "Xander", lang: "nl-NL" }];
ok(S.nlStem()?.name === "Google Nederlands", `niet Google Nederlands gekozen (${S.nlStem()?.name})`);
// Edge: natuurlijke online stemmen gaan boven Google Nederlands (nl-NL voor nl-BE), en alles boven de lokale Microsoft-stemmen
window.speechSynthesis.stemmen = [{ name: "Microsoft Frank - Dutch (Netherlands)", lang: "nl-NL", localService: true }, { name: "Google Nederlands", lang: "nl-NL", localService: false },
  { name: "Microsoft Fenna Online (Natural) - Dutch (Netherlands)", lang: "nl-NL", localService: false }, { name: "Microsoft Arnaud Online (Natural) - Dutch (Belgium)", lang: "nl-BE", localService: false }];
ok(S.nlStem()?.name.startsWith("Microsoft Fenna Online (Natural)"), `Edge: niet de natuurlijke online stem gekozen (${S.nlStem()?.name})`);
{ const volg = S.nlStemmen().map(v => v.name.split(" ")[1]); ok(volg.join() === "Fenna,Nederlands,Arnaud,Frank", "volgorde Edge-stemmen: " + volg.join()); }
window.speechSynthesis.stemmen = [{ name: "Microsoft Frank - Dutch", lang: "nl-NL", localService: true }, { name: "Ellen", lang: "nl-BE" }, { name: "Xander (Enhanced)", lang: "nl-NL" }, { name: "Xander", lang: "nl-NL" }];
ok(S.nlStem()?.name === "Xander (Enhanced)", `niet de Enhanced-stem gekozen (${S.nlStem()?.name})`);
window.speechSynthesis.stemmen = [{ name: "Microsoft Frank - Dutch", lang: "nl-NL", localService: true }, { name: "Ellen", lang: "nl-BE" }, { name: "Claire", lang: "nl-NL" }];
ok(S.nlStem()?.name === "Claire", `nl-NL gaat niet voor Microsoft/nl-BE (${S.nlStem()?.name})`);
window.speechSynthesis.stemmen = [{ name: "Ellen", lang: "nl-BE" }, { name: "Samantha", lang: "en-US" }];
ok(S.nlStem()?.name === "Ellen", "zonder nl-NL geen nl-BE gekozen");
window.speechSynthesis.stemmen = [{ name: "Google Nederlands", lang: "nl-NL" }, { name: "Ellen", lang: "nl-BE" }, { name: "Samantha", lang: "en-US" }];
S.zetVoorleesInst({ stem: "Ellen", snelheid: 1.25 });
ok(S.nlStem()?.name === "Ellen", "eigen stemkeuze wordt niet gebruikt");
S.leesVoor(["Proef."], "p");
ok(gesproken[0]?.voice?.name === "Ellen" && gesproken[0]?.rate === 1.25, `gekozen stem/snelheid niet gebruikt: ${JSON.stringify({ v: gesproken[0]?.voice?.name, r: gesproken[0]?.rate })}`);
S.stopVoorlezen();
S.zetVoorleesInst({ stem: "Bestaat niet op dit apparaat" });
ok(S.nlStem()?.name === "Google Nederlands", "gekozen stem die hier niet bestaat: geen terugval op de beste");
mem.tk_voorlezen = '{"snelheid": 9, "stem": 5}';
ok(S.voorleesInst().snelheid === 1 && S.voorleesInst().stem === "", "ongeldige instelling niet genegeerd");
mem.tk_voorlezen = "kapot{";
ok(S.voorleesInst().snelheid === 1, "kapotte instelling geeft een fout");
delete mem.tk_voorlezen;
// keuzelijst: automatisch, dan Nederlands (beste eerst), dan andere talen; namen als tekst (geen HTML)
window.speechSynthesis.stemmen = [{ name: "Samantha", lang: "en-US" }, { name: "<b>Ellen</b>", lang: "nl-BE" }, { name: "Google Nederlands", lang: "nl-NL", localService: false }];
main.innerHTML = S.voorleesInstelling();
S.vulStemKeuzes(main);
const opts = [...main.querySelectorAll("select[data-stemkeuze] option")].map(o => o.textContent);
ok(/^Automatisch — nu: Google Nederlands/.test(opts[0]) && /Google Nederlands/.test(opts[1]) && /Ellen/.test(opts[2]) && opts.length === 3, "volgorde keuzelijst (alleen Nederlands): " + opts.join(" | "));
// v171: andere talen pas na aanvinken
const andersVak = main.querySelector("input[data-stemanders]");
ok(andersVak, "vinkje 'andere talen tonen' ontbreekt");
andersVak.checked = true; andersVak.dispatchEvent(new window.Event("change", { bubbles: true }));
const opts2 = [...main.querySelectorAll("select[data-stemkeuze] option")].map(o => o.textContent);
ok(/Samantha/.test(opts2[3] || ""), "na aanvinken geen andere talen: " + opts2.join(" | "));
andersVak.checked = false; andersVak.dispatchEvent(new window.Event("change", { bubbles: true }));
ok(![...main.querySelectorAll("select[data-stemkeuze] option")].some(o => /Samantha/.test(o.textContent)), "na uitvinken nog andere talen");
ok(/Microsoft Edge/.test(main.textContent) && /Gesproken materiaal/.test(main.textContent), "tip voor meer Nederlandse stemmen (Edge, iPhone) ontbreekt");
ok(!main.querySelector("select b"), "stemnaam als HTML in de keuzelijst");
const keuze = main.querySelector("select[data-stemkeuze]");
keuze.querySelectorAll("option").forEach(o => o.toggleAttribute("selected", o.getAttribute("value") === "<b>Ellen</b>"));
if (keuze.value !== "<b>Ellen</b>") Object.defineProperty(keuze, "value", { value: "<b>Ellen</b>", configurable: true });
keuze.dispatchEvent(new window.Event("change", { bubbles: true }));
ok(S.voorleesInst().stem === "<b>Ellen</b>", "keuze in de lijst niet bewaard");
const sn = main.querySelector("input[data-stemsnelheid]"); sn.value = "1.1"; sn.dispatchEvent(new window.Event("input", { bubbles: true }));
ok(S.voorleesInst().snelheid === 1.1 && /1,10/.test(main.querySelector("[data-stemsnelheidtekst]").textContent), "snelheid niet bewaard/getoond");
klik(main.querySelector("[data-stemproef]"));
ok(gesproken.length === 1 && gesproken[0].voice?.name === "<b>Ellen</b>" && gesproken[0].rate === 1.1, "proef gebruikt de keuze niet");
S.stopVoorlezen(); delete mem.tk_voorlezen;
// de knop hangt niet af van al geladen stemmen (Chrome laadt ze later)
window.speechSynthesis.stemmen = [];
ok(S.voorleesKnop("v:z").includes("data-voorlees"), "zonder geladen stemmen geen 🔊");
// lange tekst in stukken (Chrome breekt lange stukken af)
S.leesVoor(["Zin. ".repeat(120)], "lang");
ok(gesproken.length > 1 && gesproken.every(u => u.text.length <= 220), "lange tekst niet in stukken");
S.stopVoorlezen();

console.log(fouten.length ? "✗ spraak-test MISLUKT:\n- " + fouten.join("\n- ") : "✓ spraak-test geslaagd");
process.exit(fouten.length ? 1 : 0);
