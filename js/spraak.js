// Tijdkompas — inspreken (spraak naar tekst) en voorlezen (tekst naar spraak), v167.
// Alles via de browser zelf (Web Speech API): geen externe scripts of verbindingen vanuit Tijdkompas.
// Inspreken gaat wel via de spraakdienst van de browser (Google bij Chrome, Apple bij Safari); Tijdkompas bewaart niets.
//  - 🎤 bij een tekstvak: spraakVak(html) zet de knop erbij, maar alleen als de browser SpeechRecognition kent.
//    Zonder ondersteuning: niets (het microfoontje op het toetsenbord van de telefoon werkt dan gewoon).
//  - 🔊 voorleesKnop(sleutel): leest de vraag/het bericht in hetzelfde blok voor; "alle" leest alle vragen achter elkaar.

const PRIVACY = "Inspreken gaat via de spraakdienst van je browser (Google of Apple); Tijdkompas bewaart niets.";
const Herkenner = () => (typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;
export const kanInspreken = () => !!Herkenner();
export const kanVoorlezen = () => typeof window !== "undefined" && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Tekstvak-HTML met een 🎤-knop erin (rechtsonder). Zonder ondersteuning: de HTML ongewijzigd. */
export function spraakVak(html) {
  if (!kanInspreken()) return html;
  return `<span class="spraakvak">${html}<button type="button" class="spraakmic" data-inspreek title="Inspreken (Nederlands) — nogmaals tikken = stoppen. ${esc(PRIVACY)}" aria-label="Inspreken">🎤</button></span>`;
}
/** Hetzelfde voor een bestaand tekstvak in de pagina (bekijk-tabblad), met DOM-methodes i.p.v. HTML */
export function spraakKnopBij(vak) {
  if (!kanInspreken() || !vak || vak.closest(".spraakvak")) return;
  const w = document.createElement("span"), b = document.createElement("button");
  w.className = "spraakvak"; b.type = "button"; b.className = "spraakmic"; b.dataset.inspreek = ""; b.textContent = "🎤";
  b.title = "Inspreken (Nederlands) — nogmaals tikken = stoppen. " + PRIVACY; b.setAttribute("aria-label", "Inspreken");
  vak.replaceWith(w); w.append(vak, b);
}
/** 🔊-knop; sleutel "alle" = alle vragen in het blok 'Vragen van je agenten'. leestekst: wat er voorgelezen wordt
 *  (anders: de tekst(en) van de agent in hetzelfde blok). Hangt niet af van geladen stemmen (Chrome laadt die later). */
export function voorleesKnop(sleutel = "", tekst = "", leestekst = "") {
  if (!kanVoorlezen()) return "";
  const alle = sleutel === "alle";
  return `<button type="button" class="${alle ? "knop klein" : "spraaklees"}" data-voorlees="${esc(sleutel)}"${leestekst ? ` data-leestekst="${esc(String(leestekst).slice(0, 4000))}"` : ""} title="${alle ? "Lees alle vragen voor (taak en vraag)" : "Voorlezen"} — nogmaals tikken = stoppen" aria-label="${alle ? "Lees alle vragen voor" : "Voorlezen"}">🔊${tekst ? " " + esc(tekst) : ""}</button>`;
}

// ---------- inspreken ----------
let actief = null;   // { rec, vak, sleutel, pos, gebruikt, tussen, na, vorig, laatst, gehoord, herstart, stop, fout }
let melder = (t) => { try { console.warn(t); } catch {} };
/** Hoe Tijdkompas een korte melding toont (toast); standaard alleen in de console */
export function spraakMelding(f) { if (typeof f === "function") melder = f; }

const FOUTEN = {
  "not-allowed": "Geen toestemming voor de microfoon. Sta de microfoon toe voor deze site (in de adresbalk of de instellingen van je browser).",
  "service-not-allowed": "Inspreken werkt niet in deze browser. Gebruik het microfoontje op het toetsenbord van je telefoon.",
  "audio-capture": "Geen microfoon gevonden.",
  "network": "Geen verbinding met de spraakdienst van je browser. Probeer het later of gebruik het microfoontje op je toetsenbord.",
  "language-not-supported": "Nederlands inspreken wordt door deze browser niet ondersteund.",
};
/** Hoe het tekstvak terug te vinden is na het verversen van de pagina (de app tekent soms opnieuw) */
function sleutelVan(vak) {
  if (vak.dataset.aiantwoord) return `[data-aiantwoord="${CSS.escape(vak.dataset.aiantwoord)}"]`;
  if (vak.id) return "#" + CSS.escape(vak.id);
  if (vak.name && vak.closest("dialog")) return `dialog[open] textarea[name="${CSS.escape(vak.name)}"]`;
  return "";
}
function huidigVak() {
  if (!actief) return null;
  if (actief.vak.isConnected) return actief.vak;
  const n = actief.sleutel ? document.querySelector(actief.sleutel) : null;
  if (n) {
    // nieuw vak (de app tekende opnieuw): staat het tussenresultaat er niet precies zo in, dan is het geen tussenresultaat meer
    const tu = actief.tussen; if (tu && n.value.slice(tu.pos, tu.pos + tu.ins.length) !== tu.ins) actief.tussen = null;
    actief.vak = n; actief.gebruikt = false; actief.pos = Math.min(actief.pos ?? n.value.length, n.value.length); actief.na = n.value; zetStatus(true);
  }
  return n;
}
function zetStatus(aan) {
  const vak = actief?.vak, w = vak?.closest(".spraakvak");
  document.querySelectorAll(".spraakvak.luistert").forEach(x => { if (x !== w || !aan) { x.classList.remove("luistert"); x.querySelector(".spraakstatus")?.remove(); x.querySelector("[data-inspreek]")?.setAttribute("aria-pressed", "false"); } });
  if (!aan || !w) return;
  w.classList.add("luistert");
  w.querySelector("[data-inspreek]")?.setAttribute("aria-pressed", "true");
  if (!w.querySelector(".spraakstatus")) { const st = document.createElement("span"), k = document.createElement("small"); st.className = "spraakstatus"; st.setAttribute("role", "status"); k.textContent = "typen mag; tik 🎤 om te stoppen"; st.append("● luistert… ", k); w.append(st); }
}
// v190: dicteren blijft aan terwijl je typt, op Enter drukt of de cursor verplaatst. De herkende tekst komt op de plek waar je
// cursor staat (of waar je het laatst dicteerde) en wat je zelf typt of verbetert, wordt nooit overschreven:
//  - vaste (definitieve) tekst wordt één keer ingevoegd en is daarna gewoon jouw tekst;
//  - het tussenresultaat (nog niet zeker) staat als één stuk in het vak (a.tussen = { pos, ins }) en wordt alleen
//    vervangen als het nog precies zo in het vak staat; typ je ervoor, dan schuift het mee (zie gebruikerTypt).
//  - stopt de browser zelf (stilte, Android doet dat snel), dan start het opnieuw zolang je in de laatste 45 s iets zei of typte.
const STIL_MS = 45000, MAX_HERSTART = 40;
const ZWAAR = new Set(["not-allowed", "service-not-allowed", "audio-capture", "network", "language-not-supported"]);
function invoegPlek(a, vak) {
  if (a.tussen) return a.tussen.pos;
  if (a.gebruikt && typeof vak.selectionEnd === "number") return Math.min(vak.selectionEnd, vak.value.length);
  return Math.min(a.pos ?? vak.value.length, vak.value.length);
}
/** Tekst in het vak zetten op plek pos (met spatie en hoofdletter waar nodig); geeft de ingevoegde tekst terug */
function voegIn(a, vak, pos, tekst) {
  const v = vak.value, voor = v.slice(0, pos), na = v.slice(pos);
  let t = tekst.replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (!voor.trim() || /[.!?]\s*$/.test(voor) || /\n\s*$/.test(voor)) t = t[0].toLocaleUpperCase("nl-NL") + t.slice(1);
  let ins = (voor && !/\s$/.test(voor) ? " " : "") + t + (na && /^[\p{L}\p{N}]/u.test(na) ? " " : "");
  const max = Number(vak.getAttribute?.("maxlength")) || 0;
  if (max && v.length + ins.length > max) ins = ins.slice(0, Math.max(0, max - v.length));
  if (!ins) return "";
  // cursor van de gebruiker bewaren: stond hij op of na de plek, dan schuift hij mee
  const focus = typeof document !== "undefined" && document.activeElement === vak;
  const s0 = vak.selectionStart, s1 = vak.selectionEnd;
  vak.value = voor + ins + na;
  if (focus && typeof s0 === "number") { try { vak.setSelectionRange(s0 >= pos ? s0 + ins.length : s0, s1 >= pos ? s1 + ins.length : s1); } catch {} }
  return ins;
}
function haalTussenWeg(a, vak) {
  const tu = a.tussen; a.tussen = null;
  if (!tu || vak.value.slice(tu.pos, tu.pos + tu.ins.length) !== tu.ins) return;   // al door jou veranderd: dan is het jouw tekst
  const focus = typeof document !== "undefined" && document.activeElement === vak, s0 = vak.selectionStart, s1 = vak.selectionEnd, n = tu.ins.length;
  vak.value = vak.value.slice(0, tu.pos) + vak.value.slice(tu.pos + n);
  const schuif = (x) => x > tu.pos ? Math.max(tu.pos, x - n) : x;
  if (focus && typeof s0 === "number") { try { vak.setSelectionRange(schuif(s0), schuif(s1)); } catch {} }
  return tu.pos;
}
/** Nieuwe vaste tekst en het huidige tussenresultaat in het vak verwerken */
function schrijf(a, nieuwVast, tussen) {
  const vak = huidigVak();
  if (!vak) { stopInspreken(); return; }
  const was = vak.value;
  const terug = haalTussenWeg(a, vak);
  const caretOpPlek = a.gebruikt && document.activeElement === vak && vak.selectionStart === vak.selectionEnd;
  let pos = terug ?? invoegPlek(a, vak);
  const volgt = caretOpPlek && vak.selectionEnd === pos;   // jouw cursor staat waar gedicteerd wordt: dan schuift hij achter de nieuwe tekst
  if (nieuwVast) { const ins = voegIn(a, vak, pos, nieuwVast); pos += ins.length; a.pos = pos; if (volgt) try { vak.setSelectionRange(pos, pos); } catch {} }
  if (tussen) { const ins = voegIn(a, vak, pos, tussen); if (ins) a.tussen = { pos, ins }; if (volgt) try { vak.setSelectionRange(pos, pos); } catch {} }
  a.na = vak.value;
  if (vak.value !== was) { a.zelf = true; try { vak.dispatchEvent(new window.Event("input", { bubbles: true })); } finally { a.zelf = false; } }
}
/** Jij typt of verbetert iets in het vak terwijl je dicteert: tussenresultaat laten meeschuiven, niets overschrijven */
function gebruikerTypt(vak) {
  const a = actief; if (!a || a.zelf || vak !== huidigVak()) return;
  a.gebruikt = true; a.laatst = Date.now();
  const oud = a.na ?? "", nu = vak.value;
  if (a.tussen && oud !== nu) {
    // welk stuk van de oude tekst is veranderd? (gelijk begin en eind weglaten)
    let b = 0; while (b < oud.length && b < nu.length && oud[b] === nu[b]) b++;
    let e = 0; while (e < oud.length - b && e < nu.length - b && oud[oud.length - 1 - e] === nu[nu.length - 1 - e]) e++;
    const t0 = a.tussen.pos, t1 = t0 + a.tussen.ins.length, eindOud = oud.length - e;
    if (eindOud <= t0) a.tussen.pos += nu.length - oud.length;   // vóór het tussenresultaat getypt (bijv. Enter): schuift mee
    else if (b >= t1) { /* erna: niets te doen */ }
    else { a.tussen = null; a.slik = true; }                      // in het tussenresultaat zelf: dat is nu jouw tekst; de rest van die zin slaan we over
  }
  a.na = nu;
  if (!a.tussen) a.pos = vak.selectionEnd ?? nu.length;
}
export function startInspreken(vak) {
  const R = Herkenner();
  if (!R || !vak) return false;
  if (actief) stopInspreken();
  stopVoorlezen();
  let rec;
  try { rec = new R(); } catch { melder(FOUTEN["service-not-allowed"]); return false; }
  rec.lang = "nl-NL"; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
  const focus = typeof document !== "undefined" && document.activeElement === vak;
  const a = actief = { rec, vak, sleutel: sleutelVan(vak), pos: focus ? vak.selectionEnd : vak.value.length, gebruikt: focus, tussen: null, na: vak.value,
                       vorig: "", laatst: Date.now(), gehoord: false, herstart: 0, stop: false, fout: "" };
  rec.onresult = (e) => {
    if (actief !== a) return;
    // steeds alles van deze ronde opnieuw opbouwen (vanaf 0): dan geen dubbele stukken als de browser eerdere resultaten herhaalt
    let vast = "", tussen = "";
    for (let i = 0; i < e.results.length; i++) { const r = e.results[i], s = String(r[0]?.transcript || "").trim(); if (!s) continue; if (r.isFinal) vast += (vast ? " " : "") + s; else tussen += (tussen ? " " : "") + s; }
    let nieuw = "";
    if (vast.length > a.vorig.length) nieuw = vast.startsWith(a.vorig) ? vast.slice(a.vorig.length) : vast.slice(a.vorig.length);
    if (vast.length >= a.vorig.length) a.vorig = vast;
    if (vast || tussen) { a.gehoord = true; a.laatst = Date.now(); }
    if (a.slik) { tussen = ""; if (nieuw) { nieuw = ""; a.slik = false; } }   // je verbeterde het tussenresultaat: jouw versie wint
    schrijf(a, nieuw, tussen);
  };
  rec.onerror = (e) => {
    if (actief !== a) return;
    const f = e?.error || "";
    if (f === "aborted") return;
    if (f === "no-speech" && a.gehoord && Date.now() - a.laatst < STIL_MS) return;   // even stil terwijl je typt: gewoon doorgaan
    a.fout = f;
    melder(f === "no-speech" ? "Niets gehoord. Tik op 🎤 en spreek dan." : FOUTEN[f] || "Inspreken lukte niet" + (f ? ` (${f})` : "") + ".");
  };
  rec.onend = () => {
    if (actief !== a) return;
    const vak = huidigVak();
    if (vak) { a.tussen = null; a.vorig = ""; a.slik = false; a.na = vak.value; }   // wat er nog als tussenresultaat stond, blijft gewoon staan
    const door = !a.stop && !ZWAAR.has(a.fout) && !(a.fout === "no-speech") && vak && a.gehoord && Date.now() - a.laatst < STIL_MS
      && a.herstart < MAX_HERSTART && !(typeof document !== "undefined" && document.hidden);
    if (door) { a.herstart++; a.fout = ""; try { rec.start(); return; } catch {} }
    if (vak) vak.dispatchEvent(new window.Event("change", { bubbles: true }));
    actief = null; zetStatus(false);
  };
  zetStatus(true);
  try { rec.start(); }
  catch (e) { actief = null; zetStatus(false); melder(FOUTEN[e?.name === "NotAllowedError" ? "not-allowed" : "service-not-allowed"]); return false; }
  return true;
}
export function stopInspreken() {
  if (!actief) return;
  const a = actief; a.stop = true;
  try { a.rec.stop(); } catch {}
  // onend volgt; komt die niet (sommige browsers), dan na een seconde toch netjes afronden
  setTimeout(() => { if (actief === a) { try { a.rec.abort(); } catch {} a.tussen = null; actief = null; zetStatus(false); } }, 1500);
}
export const spraakActief = () => !!actief;

// ---------- voorlezen ----------
let leest = null;   // sleutel van wat er nu voorgelezen wordt
let stemmen = [];
function laadStemmen() { try { stemmen = window.speechSynthesis.getVoices() || []; } catch { stemmen = []; } return stemmen; }
// v172: twee lagen.
//  - Je voorkeur in je account (meeneembaar tussen apparaten): { stem, taal, snelheid } in instellingen.voorlezen (via voorleesBron).
//  - Per apparaat de stem die je daar zelf koos (localStorage tk_voorlezen2), want elk apparaat heeft andere stemmen.
// Snelheid: je voorkeur uit je account, anders die van dit apparaat, anders 1,10. Stem: die van dit apparaat (als hij er is),
// anders je voorkeur (of de meest gelijkende: zelfde taal en man/vrouw), anders Dena (Edge, Belgisch, natuurlijk), anders de prettigste.
export const STANDAARD_SNELHEID = 1.1;
const INST = "tk_voorlezen2", OUD = "tk_voorlezen";   // OUD (v170–v171): alleen de stem nemen we over (de snelheid stond daar altijd op 1)
let bron = null;
/** Waar je voorkeur in je account staat: { lees: () => object|null, zet: (voorkeur) => void } (app.js: instellingen.voorlezen) */
export function voorleesBron(b) { bron = b && typeof b.lees === "function" ? b : null; }
const snelheidOf = (r) => { r = Number(r); return r >= 0.8 && r <= 1.4 ? Math.round(r * 100) / 100 : null; };
const naam200 = (x) => typeof x === "string" ? x.slice(0, 200) : "";
function lokaal() {
  try {
    const x = JSON.parse(localStorage.getItem(INST) || "null");
    if (x && typeof x === "object") return { stem: naam200(x.stem), snelheid: snelheidOf(x.snelheid) };
    const o = JSON.parse(localStorage.getItem(OUD) || "null") || {};
    return { stem: naam200(o.stem), snelheid: null };
  } catch { return { stem: "", snelheid: null }; }
}
function wolk() {
  try { const x = bron?.lees(); return x && typeof x === "object" ? { stem: naam200(x.stem), taal: naam200(x.taal).slice(0, 10), snelheid: snelheidOf(x.snelheid) } : { stem: "", taal: "", snelheid: null }; }
  catch { return { stem: "", taal: "", snelheid: null }; }
}
export function voorleesInst() {
  const l = lokaal(), w = wolk();
  return { stem: l.stem, snelheid: w.snelheid ?? l.snelheid ?? STANDAARD_SNELHEID, voorkeur: w.stem, voorkeurTaal: w.taal };
}
/** Wijzigen vanuit de instellingen: { stem } en/of { snelheid }; gaat naar dit apparaat én naar je voorkeur in je account */
export function zetVoorleesInst(w) {
  const l = lokaal(), n = { stem: l.stem, ...(l.snelheid != null ? { snelheid: l.snelheid } : {}) };
  if ("stem" in w) n.stem = naam200(w.stem);
  if ("snelheid" in w && snelheidOf(w.snelheid) != null) n.snelheid = snelheidOf(w.snelheid);
  try { localStorage.setItem(INST, JSON.stringify(n)); } catch {}
  if (!bron?.zet) return;
  const c = wolk(), v = { stem: c.stem, taal: c.taal, snelheid: c.snelheid ?? n.snelheid ?? STANDAARD_SNELHEID };
  if ("stem" in w && n.stem) { v.stem = n.stem; v.taal = taalVan(laadStemmen().find(x => x.name === n.stem)); }   // 'Automatisch' laat je voorkeur staan
  if ("snelheid" in w && n.snelheid != null) v.snelheid = n.snelheid;
  try { bron.zet(v); } catch {}
}
const taalVan = (v) => String(v?.lang || "").replace("_", "-").toLowerCase();
// Man of vrouw (de browser zegt het niet; op naam van bekende Nederlandse stemmen) — voor de 'meest gelijkende' stem
const VROUW = /\b(dena|colette|fenna|ellen|claire|lotte|hanna|ilse|femke|laura|sanne|google nederlands)\b/i, MAN = /\b(arnaud|maarten|frank|xander|ruben|bart|willem|guus)\b/i;
const geslacht = (n) => VROUW.test(n || "") ? "v" : MAN.test(n || "") ? "m" : "";
/** De stem die het meest lijkt op je voorkeur (die hier niet bestaat): zelfde taal én man/vrouw, dan man/vrouw, dan de prettigste */
function gelijkend(naam, taal, lijst) {
  const g = geslacht(naam), t = String(taal || (/belgi/i.test(naam) ? "nl-be" : "")).toLowerCase();
  const punten = (v) => (g && geslacht(v.name) === g ? (t && taalVan(v) === t ? 1000 : 100) : 0) + stemScore(v);
  return [...lijst].sort((a, b) => punten(b) - punten(a))[0] || null;
}
/** Hoe prettig een stem is (hoger = beter): Google Nederlands (online, natuurlijk) > Premium/Enhanced/Natural > overige nl-NL > nl-BE.
 *  De lokale Windows-stemmen (Microsoft Frank/Colette) klinken robotachtig: die komen pas daarna. */
export function stemScore(v) {
  const t = taalVan(v), n = String(v?.name || "");
  if (!t.startsWith("nl")) return 0;
  let s = t === "nl-nl" ? 60 : t === "nl-be" ? 40 : 30;
  if (/natural|online|neural/i.test(n)) s += 50;                 // Edge: "Microsoft Fenna Online (Natural)" — het natuurlijkst
  else if (/google/i.test(n)) s += 40;                           // Chrome: "Google Nederlands" (online)
  else if (/premium|enhanced|verbeterd/i.test(n)) s += 30;       // Apple: gedownloade betere stemmen
  else if (/microsoft/i.test(n)) s -= 5;                         // Windows: Frank/Colette (lokaal, robotachtig)
  return s;
}
/** Nederlandse stemmen, prettigste eerst */
export const nlStemmen = () => laadStemmen().filter(v => stemScore(v) > 0).sort((a, b) => stemScore(b) - stemScore(a) || String(a.name).localeCompare(String(b.name)));
/** De stem om mee voor te lezen: die je zelf koos (als hij op dit apparaat bestaat), anders de prettigste Nederlandse;
 *  geen (stemmen nog niet geladen) = de browser kiest op lang = nl-NL */
export function nlStem() {
  const l = laadStemmen(), inst = voorleesInst(), beste = nlStemmen();
  const hier = inst.stem && l.find(v => v.name === inst.stem);
  if (hier) return hier;
  if (inst.voorkeur) return l.find(v => v.name === inst.voorkeur) || gelijkend(inst.voorkeur, inst.voorkeurTaal, beste);
  return beste.find(v => /\bdena\b/i.test(v.name)) || beste[0] || null;   // standaard: Dena (Edge), anders de prettigste
}
/** Instellingenblok '🔊 Voorlezen' (HTML zonder gegevens van buiten; de stemmen vult vulStemKeuzes() met DOM-methodes) */
export function voorleesInstelling() {
  if (!kanVoorlezen()) return `<p class="hint">🔊 Voorlezen: deze browser kan niet voorlezen.</p>`;
  const r = voorleesInst().snelheid;
  return `<div class="paneel voorleesinst" style="display:flex;flex-direction:column;gap:10px;font-size:14px">
    <label class="veld">Stem <select data-stemkeuze><option value="">Automatisch (prettigste Nederlandse stem)</option></select></label>
    <label class="hint" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-stemanders> Ook stemmen in andere talen tonen</label>
    <details class="hint stemtip"><summary>Meer of betere Nederlandse stemmen?</summary>
      <p>Je ziet alleen de stemmen die je apparaat en browser hebben. Zo krijg je er meer:</p>
      <ul>
        <li><b>Windows:</b> open Tijdkompas in <b>Microsoft Edge</b>: daar zitten gratis natuurlijke online stemmen in (Fenna, Colette, Maarten, en Belgisch Arnaud en Dena) die veel beter klinken dan Frank. <b>Dena bestaat alleen in Edge</b>: Chrome en Safari kunnen die stem niet laden, daar kiest Tijdkompas de meest gelijkende. Of: Windows-instellingen → Tijd en taal → Spraak → Stemmen toevoegen (niet elke stem verschijnt dan ook in Chrome).</li>
        <li><b>iPhone/iPad:</b> Instellingen → Toegankelijkheid → Gesproken materiaal → Stemmen → Nederlands → download een stem met „Verbeterd” of „Premium”. Daarna Tijdkompas opnieuw openen.</li>
        <li><b>Android:</b> Instellingen → Toegankelijkheid → Tekst-naar-spraak → Spraakservices van Google → Nederlands, en een stem downloaden.</li>
      </ul></details>
    <label class="veld">Snelheid <span data-stemsnelheidtekst>${r.toFixed(2).replace(".", ",")}×</span><input type="range" min="0.8" max="1.4" step="0.05" value="${r}" data-stemsnelheid></label>
    <div><button type="button" class="knop klein" data-stemproef>🔊 Proef</button></div>
    <div class="hint">Je keuze (stem en snelheid) wordt ook in je account bewaard. Elk apparaat heeft andere stemmen: heeft een apparaat jouw stem niet, dan neemt Tijdkompas daar de meest gelijkende (zelfde taal en man/vrouw), met jouw snelheid. Stemmen met „Natural”, „Online”, „Google”, „Premium” of „Enhanced” klinken meestal het natuurlijkst.</div>
  </div>`;
}
/** Keuzelijsten met stemmen vullen (de browser laadt de stemmen pas later: opnieuw bij 'voiceschanged') */
export function vulStemKeuzes(root = typeof document !== "undefined" ? document : null) {
  if (!root || !kanVoorlezen()) return;
  const keuze = voorleesInst().stem, nl = nlStemmen(), alleRest = laadStemmen().filter(v => stemScore(v) === 0);
  for (const sel of root.querySelectorAll("select[data-stemkeuze]")) {
    // andere talen alleen als je dat aanvinkt (of als je er eerder zelf een koos)
    const anders = !!sel.closest(".voorleesinst")?.querySelector("input[data-stemanders]")?.checked || alleRest.some(v => v.name === keuze);
    const rest = anders ? alleRest : [];
    const optie = (v) => { const o = document.createElement("option"); o.value = v.name; o.textContent = `${v.name} (${v.lang}${v.localService === false ? ", online" : ""})`; o.selected = v.name === keuze; return o; };
    const nu = keuze && laadStemmen().some(v => v.name === keuze) ? null : nlStem(), vk = voorleesInst().voorkeur;
    const auto = document.createElement("option"); auto.value = "";
    auto.textContent = "Automatisch" + (vk && nu && nu.name !== vk ? ` — jouw voorkeur ${vk} is er hier niet; nu: ${nu.name}` : nu ? ` — nu: ${nu.name}` : keuze ? "" : " (prettigste Nederlandse stem)");
    const groep = (label, l) => { const g = document.createElement("optgroup"); g.label = label; g.append(...l.map(optie)); return g; };
    sel.replaceChildren(auto, ...(nl.length ? [groep("Nederlands", nl)] : []), ...(rest.length ? [groep("Andere talen", rest)] : []));
  }
}
/** Lange tekst in stukken (Chrome breekt na ±15 s af); op zinnen, hooguit ~220 tekens */
function stukken(t) {
  const zinnen = String(t || "").replace(/https?:\/\/\S+/g, "(link)").replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]*\s*/g) || [];
  const uit = []; let nu = "";
  for (const z of zinnen) {
    if ((nu + z).length > 220 && nu) { uit.push(nu.trim()); nu = ""; }
    if (z.length > 220) { for (let i = 0; i < z.length; i += 200) uit.push(z.slice(i, i + 200)); continue; }
    nu += z;
  }
  if (nu.trim()) uit.push(nu.trim());
  return uit;
}
export function stopVoorlezen() {
  leest = null;
  try { if (kanVoorlezen()) window.speechSynthesis.cancel(); } catch {}
  document.querySelectorAll("[data-voorlees].spreekt").forEach(b => { b.classList.remove("spreekt"); b.setAttribute("aria-pressed", "false"); });
}
/** Lees de teksten voor (in een klik aanroepen: iOS vereist een gebaar). klaar() na het laatste stuk. */
export function leesVoor(teksten, sleutel = "", klaar = null) {
  if (!kanVoorlezen()) return false;
  stopVoorlezen();
  const s = window.speechSynthesis, stem = nlStem(), delen = teksten.flatMap(stukken);
  if (!delen.length) return false;
  leest = sleutel;
  const markeer = (aan) => document.querySelectorAll(`[data-voorlees="${CSS.escape(sleutel)}"]`).forEach(b => { b.classList.toggle("spreekt", aan); b.setAttribute("aria-pressed", String(aan)); });
  markeer(true);
  delen.forEach((d, i) => {
    const u = new window.SpeechSynthesisUtterance(d);
    u.lang = stem?.lang?.replace("_", "-") || "nl-NL"; if (stem) try { u.voice = stem; } catch {} u.rate = voorleesInst().snelheid;
    if (i === delen.length - 1) u.onend = () => { if (leest !== sleutel) return; leest = null; markeer(false); try { klaar?.(); } catch {} };
    u.onerror = () => { if (leest === sleutel && i === delen.length - 1) { leest = null; markeer(false); } };
    s.speak(u);
  });
  try { s.resume(); } catch {}   // Chrome blijft soms in 'pauze' hangen
  return true;
}
export const leestVoor = () => leest;

/** Wat er in een blok voorgelezen wordt: de taaktitel (in een lijst) en de tekst(en) van de agent */
function tekstVan(blok, metTitel) {
  if (!blok) return [];
  const titel = metTitel ? (blok.querySelector(".ititel")?.textContent || "").trim() : "";
  // v185: bij tekst van een AI zeggen dat het van een AI-agent komt (één keer per agent per blok)
  const gezegd = new Set();
  const teksten = [...blok.querySelectorAll(".aitekst")].map(x => {
    const t = x.textContent.trim(), naam = x.dataset?.aiNaam || x.closest?.("[data-ai-naam]")?.dataset?.aiNaam || "";
    if (!t || !naam || gezegd.has(naam)) return t;
    gezegd.add(naam); return `Bericht van AI-agent ${naam}: ${t}`;
  }).filter(Boolean);
  return [titel ? `Taak: ${titel}.` : "", ...teksten].filter(Boolean);
}

// ---------- knoppen (één luisteraar voor de hele pagina) ----------
let gestart = false;
export function spraakStart() {
  if (gestart || typeof document === "undefined") return;
  gestart = true;
  if (kanVoorlezen()) { laadStemmen(); try { window.speechSynthesis.addEventListener?.("voiceschanged", () => { laadStemmen(); vulStemKeuzes(); }); } catch {} }
  document.addEventListener("change", (e) => {
    const sel = e.target.closest?.("select[data-stemkeuze]");
    if (sel) { zetVoorleesInst({ stem: sel.value }); stopVoorlezen(); }
    if (e.target.closest?.("input[data-stemanders]")) vulStemKeuzes(e.target.closest(".voorleesinst") || document);
  });
  document.addEventListener("input", (e) => {
    const r = e.target.closest?.("input[data-stemsnelheid]");
    if (!r) return;
    const w = Math.min(1.4, Math.max(0.8, Number(r.value) || STANDAARD_SNELHEID));
    const t = r.closest(".voorleesinst")?.querySelector("[data-stemsnelheidtekst]"); if (t) t.textContent = w.toFixed(2).replace(".", ",") + "×";
  });
  // pas bij loslaten bewaren (bewaren tekent de pagina opnieuw: tijdens het schuiven zou je de schuif kwijtraken)
  document.addEventListener("change", (e) => {
    const r = e.target.closest?.("input[data-stemsnelheid]");
    if (r) zetVoorleesInst({ snelheid: Math.min(1.4, Math.max(0.8, Number(r.value) || STANDAARD_SNELHEID)) });
  });
  document.addEventListener("click", (e) => {
    const mic = e.target.closest?.("[data-inspreek]");
    if (mic) {
      e.preventDefault();
      const vak = mic.closest(".spraakvak")?.querySelector("textarea,input");
      if (actief && (actief.vak === vak || !vak)) { stopInspreken(); return; }
      startInspreken(vak);
      return;
    }
    if (e.target.closest?.("[data-stemproef]")) {
      e.preventDefault();
      if (leest === "proef") { stopVoorlezen(); return; }
      leesVoor(["Hallo! Zo klink ik als ik de berichten van je agenten voorlees."], "proef");
      return;
    }
    const lb = e.target.closest?.("[data-voorlees]");
    if (!lb) return;
    e.preventDefault();
    const sleutel = lb.dataset.voorlees || "";
    if (leest !== null && leest === sleutel) { stopVoorlezen(); return; }
    if (actief) stopInspreken();
    if (sleutel === "alle") {
      const blok = lb.closest(".aivragen");
      const rijen = blok ? [...blok.querySelectorAll(".airij")] : [];
      const teksten = rijen.flatMap((r, i) => [rijen.length > 1 ? `Vraag ${i + 1}.` : "", ...tekstVan(r, true)]).filter(Boolean);
      leesVoor(teksten, sleutel);
      return;
    }
    const blok = lb.closest(".ailogregel,.aibericht,.airij,.aiactie,.paneel");
    const inLijst = !!lb.closest(".airij");
    const eigen = lb.dataset.leestekst;
    leesVoor(eigen ? [eigen] : tekstVan(blok, inLijst), sleutel, () => {
      // daarna het antwoordvak klaarzetten (alleen met muis/toetsenbord: op een telefoon zou het toetsenbord opspringen)
      try { if (window.matchMedia?.("(pointer: fine)").matches) blok?.querySelector(".aiinvoer textarea")?.focus({ preventScroll: true }); } catch {}
    });
  });
  // v190: typen, Enter en de cursor verplaatsen tijdens het dicteren (het luisteren blijft aan)
  document.addEventListener("input", (e) => { if (actief && e.target === actief.vak) gebruikerTypt(e.target); }, true);
  document.addEventListener("focusin", (e) => { if (actief && e.target === actief.vak) { actief.gebruikt = true; actief.laatst = Date.now(); } }, true);
  // weg van de pagina: stoppen met luisteren en voorlezen
  document.addEventListener("visibilitychange", () => { if (document.hidden) { stopInspreken(); stopVoorlezen(); } });
}
