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
let actief = null;   // { rec, vak, sleutel, basis, tekst, knop }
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
  if (n) { actief.vak = n; zetStatus(true); }
  return n;
}
function zetStatus(aan) {
  const vak = actief?.vak, w = vak?.closest(".spraakvak");
  document.querySelectorAll(".spraakvak.luistert").forEach(x => { if (x !== w || !aan) { x.classList.remove("luistert"); x.querySelector(".spraakstatus")?.remove(); x.querySelector("[data-inspreek]")?.setAttribute("aria-pressed", "false"); } });
  if (!aan || !w) return;
  w.classList.add("luistert");
  w.querySelector("[data-inspreek]")?.setAttribute("aria-pressed", "true");
  if (!w.querySelector(".spraakstatus")) { const st = document.createElement("span"), k = document.createElement("small"); st.className = "spraakstatus"; st.setAttribute("role", "status"); k.textContent = "tik 🎤 om te stoppen"; st.append("● luistert… ", k); w.append(st); }
}
function schrijf(tussen) {
  const vak = huidigVak();
  if (!vak) { stopInspreken(); return; }
  let t = (actief.tekst + (actief.tekst && tussen ? " " : "") + tussen).replace(/\s+/g, " ").trim();
  if (!t) return;
  if (!actief.basis.trim() || /[.!?]\s*$/.test(actief.basis)) t = t[0].toLocaleUpperCase("nl-NL") + t.slice(1);
  const sep = actief.basis && !/\s$/.test(actief.basis) ? " " : "";
  let w = actief.basis + sep + t;
  const max = Number(vak.getAttribute("maxlength")) || 0;
  if (max && w.length > max) w = w.slice(0, max);
  vak.value = w;
  vak.dispatchEvent(new window.Event("input", { bubbles: true }));
}
export function startInspreken(vak) {
  const R = Herkenner();
  if (!R || !vak) return false;
  if (actief) stopInspreken();
  stopVoorlezen();
  let rec;
  try { rec = new R(); } catch { melder(FOUTEN["service-not-allowed"]); return false; }
  rec.lang = "nl-NL"; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
  const a = actief = { rec, vak, sleutel: sleutelVan(vak), basis: vak.value || "", tekst: "" };
  rec.onresult = (e) => {
    if (actief !== a) return;
    // steeds alles opnieuw opbouwen (vanaf 0): dan geen dubbele stukken als de browser eerdere resultaten herhaalt
    let vast = "", tussen = "";
    for (let i = 0; i < e.results.length; i++) { const r = e.results[i], s = String(r[0]?.transcript || "").trim(); if (!s) continue; if (r.isFinal) vast += (vast ? " " : "") + s; else tussen += (tussen ? " " : "") + s; }
    a.tekst = vast;
    schrijf(tussen);
  };
  rec.onerror = (e) => {
    if (actief !== a) return;
    const f = e?.error || "";
    if (f === "aborted") return;
    melder(f === "no-speech" ? "Niets gehoord. Tik op 🎤 en spreek dan." : FOUTEN[f] || "Inspreken lukte niet" + (f ? ` (${f})` : "") + ".");
  };
  rec.onend = () => { if (actief !== a) return; schrijf(""); const vak = huidigVak(); if (vak) vak.dispatchEvent(new window.Event("change", { bubbles: true })); actief = null; zetStatus(false); };
  zetStatus(true);
  try { rec.start(); }
  catch (e) { actief = null; zetStatus(false); melder(FOUTEN[e?.name === "NotAllowedError" ? "not-allowed" : "service-not-allowed"]); return false; }
  return true;
}
export function stopInspreken() {
  if (!actief) return;
  const a = actief;
  try { a.rec.stop(); } catch {}
  // onend volgt; komt die niet (sommige browsers), dan na een seconde toch netjes afronden
  setTimeout(() => { if (actief === a) { try { a.rec.abort(); } catch {} schrijf(""); actief = null; zetStatus(false); } }, 1500);
}
export const spraakActief = () => !!actief;

// ---------- voorlezen ----------
let leest = null;   // sleutel van wat er nu voorgelezen wordt
let stemmen = [];
function laadStemmen() { try { stemmen = window.speechSynthesis.getVoices() || []; } catch { stemmen = []; } return stemmen; }
// Instelling per apparaat (de stemmen verschillen per apparaat): { stem: naam, snelheid: 0.8–1.4 }
const INST = "tk_voorlezen";
export function voorleesInst() {
  try { const x = JSON.parse(localStorage.getItem(INST) || "{}") || {}; const r = Number(x.snelheid);
    return { stem: typeof x.stem === "string" ? x.stem.slice(0, 200) : "", snelheid: r >= 0.8 && r <= 1.4 ? r : 1 }; }
  catch { return { stem: "", snelheid: 1 }; }
}
export function zetVoorleesInst(w) { try { localStorage.setItem(INST, JSON.stringify({ ...voorleesInst(), ...w })); } catch {} }
const taalVan = (v) => String(v?.lang || "").replace("_", "-").toLowerCase();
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
  const l = laadStemmen(), keuze = voorleesInst().stem;
  return (keuze && l.find(v => v.name === keuze)) || nlStemmen()[0] || null;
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
        <li><b>Windows:</b> open Tijdkompas in <b>Microsoft Edge</b>: daar zitten gratis natuurlijke online stemmen in (Fenna, Colette, Maarten, en Belgisch Arnaud en Dena) die veel beter klinken dan Frank. Of: Windows-instellingen → Tijd en taal → Spraak → Stemmen toevoegen (niet elke stem verschijnt dan ook in Chrome).</li>
        <li><b>iPhone/iPad:</b> Instellingen → Toegankelijkheid → Gesproken materiaal → Stemmen → Nederlands → download een stem met „Verbeterd” of „Premium”. Daarna Tijdkompas opnieuw openen.</li>
        <li><b>Android:</b> Instellingen → Toegankelijkheid → Tekst-naar-spraak → Spraakservices van Google → Nederlands, en een stem downloaden.</li>
      </ul></details>
    <label class="veld">Snelheid <span data-stemsnelheidtekst>${r.toFixed(2).replace(".", ",")}×</span><input type="range" min="0.8" max="1.4" step="0.05" value="${r}" data-stemsnelheid></label>
    <div><button type="button" class="knop klein" data-stemproef>🔊 Proef</button></div>
    <div class="hint">Geldt alleen voor dit apparaat: elk apparaat heeft andere stemmen. Stemmen met „Google”, „Premium”, „Enhanced” of „Natural” klinken meestal het natuurlijkst.</div>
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
    const auto = document.createElement("option"); auto.value = ""; auto.textContent = "Automatisch" + (nl[0] ? ` — nu: ${nl[0].name}` : " (prettigste Nederlandse stem)");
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
  const teksten = [...blok.querySelectorAll(".aitekst")].map(x => x.textContent.trim()).filter(Boolean);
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
    const w = Math.min(1.4, Math.max(0.8, Number(r.value) || 1));
    zetVoorleesInst({ snelheid: w });
    const t = r.closest(".voorleesinst")?.querySelector("[data-stemsnelheidtekst]"); if (t) t.textContent = w.toFixed(2).replace(".", ",") + "×";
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
  // weg van de pagina: stoppen met luisteren en voorlezen
  document.addEventListener("visibilitychange", () => { if (document.hidden) { stopInspreken(); stopVoorlezen(); } });
}
