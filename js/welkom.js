// Tijdkompas — welkomstpagina, balk voor Lokaal/Demo en de cookie-/opslagkeuze (v182).
//
// Welkomstpagina: wie niet is ingelogd (en niet Lokaal of Demo koos) ziet deze pagina: groot "Inloggen met Google" en (v227) even
// groot "Inloggen met Microsoft", daaronder klein naast elkaar Lokaal (leeg beginnen, alles in deze browser) en Demo (voorbeelddata, niets onthouden).
// Ingelogde gebruikers merken er niets van: zolang Firebase nog niet weet of je bent ingelogd en je hier eerder was ingelogd
// (tk_account, of een kopie van je account in tijdkompas_v1), blijft je planning gewoon in beeld.
// De keuze van modus en opslag zelf staat in toestemming.js (geen DOM).
import { modus, kiesModus, GROEPEN, ITEMS, toestemming, mag, pasToe, bewaarKeuze, alles, ruimOp, itemNaam, FUNCTIES, functieNodig, functieMag, functieAan } from "./toestemming.js";
import { beleid } from "./omgeving.js";
import { oudeLokalePlanning } from "./data.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const GOOGLE = `<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

// v227: Microsoft-logo (vier vlakken, gewone SVG in de pagina: geen extern plaatje, past binnen de CSP)
const MICROSOFT = `<svg width="20" height="20" viewBox="0 0 23 23" aria-hidden="true"><path fill="#f35325" d="M1 1h10v10H1z"/><path fill="#81bc06" d="M12 1h10v10H12z"/><path fill="#05a6f0" d="M1 12h10v10H1z"/><path fill="#ffba08" d="M12 12h10v10H12z"/></svg>`;
const NAAM = { google: "Google", microsoft: "Microsoft" };

let app = null;             // { cloud, cloudStart, login, foutTekst, uitloggen, toast, accountVenster, koppelingenWeg, verbindingen, voorbereiden, render }
let open = false, terugKan = false, melding = "";

// ---------- wanneer de welkomstpagina ----------
/** Was je hier ingelogd? (dan je planning tonen tot Firebase het zeker weet) */
function verwachtIngelogd() {
  try { if (localStorage.getItem("tk_account") === "1") return true;
    const d = JSON.parse(localStorage.getItem("tijdkompas_v1") || "null");
    return !!d && !d.demo && (d.overzichten || []).some(o => o?.eigenaar); } catch { return false; }
}
export function welkomNodig() {
  if (modus !== "cloud") return false;
  const c = app?.cloud; if (!c || c.gebruiker) return false;
  if (!mag("inlog.sessie")) return true;                 // inloggen staat uit: alleen Lokaal of Demo
  if (c.authBekend) return true;                         // Firebase weet het: niet ingelogd
  return !verwachtIngelogd();                            // nog onbekend (of Firebase laadt niet, bijv. offline)
}

// ---------- de pagina ----------
function welkomHtml() {
  const oud = modus === "cloud" && !!oudeLokalePlanning();
  const inlogUit = !mag("inlog.sessie") && toestemming.gekozen;
  const lokaalTekst = modus === "lokaal" ? "Hier werk je nu. Terug naar je planning in deze browser."
    : oud ? "Je planning van dit apparaat staat klaar. Alles blijft in deze browser." : "Begint leeg en onthoudt alles in deze browser. Om het echt te proberen.";
  return `<div class="welkomvak" role="dialog" aria-modal="true" aria-labelledby="welkomTitel">
    ${terugKan ? `<button type="button" class="knop klein welkomterug" data-welkom="terug">← Terug naar ${modus === "demo" ? "de demo" : "je planning"}</button>` : ""}
    <div class="welkomkop"><span class="kompas groot" aria-hidden="true"></span><h1 id="welkomTitel">Tijdkompas</h1></div>
    <p class="welkomsub">Je planner voor werk, privé en hobby: taken, projecten, je agenda en je AI-agenten op één plek, en automatisch ingepland in je vrije tijd.</p>
    <p class="welkomsub welkomuitleg">Koppel je Google Agenda en Google Taken (of Outlook en To Do): je ziet je afspraken naast je taken, taken worden in je vrije tijd ingepland en je takenlijsten blijven gelijk. <a href="privacy.html" target="_blank" rel="noopener">Wat we met je gegevens doen</a></p>
    <button type="button" class="knop prim welkomgoogle" data-welkom="google">${GOOGLE}<span>Inloggen met Google</span></button>
    <button type="button" class="knop prim welkomgoogle welkomms" data-welkom="microsoft">${MICROSOFT}<span>Inloggen met Microsoft</span></button>
    ${inlogUit ? `<p class="hint welkomhint">Inloggen staat uit in je cookie-instellingen. <button type="button" class="linkknop" data-welkom="inlogcookies">Aanzetten</button> of gebruik Lokaal of Demo.</p>`
      : `<p class="hint welkomhint">Je planning staat veilig in je account en is op al je apparaten hetzelfde. <button type="button" class="linkknop" data-welkom="anders">Andere manier van inloggen</button></p>`}
    ${melding ? `<p class="welkommelding" role="status">${melding}</p>` : ""}
    <div class="welkomkeuzes">
      <button type="button" class="welkomkeuze" data-welkom="lokaal"><b>💻 Lokaal</b><span>${esc(lokaalTekst)}</span></button>
      <button type="button" class="welkomkeuze" data-welkom="demo"><b>👀 Demo</b><span>Kijk rond met voorbeelddata. Wat je verandert, wordt niet onthouden.</span></button>
    </div>
    <p class="welkomvoet"><span class="aiv-badge" aria-hidden="true">AI (KI)</span> Gemaakt met AI · <a href="ai-verklaring.html" target="_blank" rel="noopener">AI-verklaring</a> · <a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <button type="button" class="linkknop" data-welkom="cookies">Cookies en opslag</button> · <a href="ai-koppelen.html" target="_blank" rel="noopener">AI koppelen</a> · <a href="https://github.com/brennyc86/tijdkompas" target="_blank" rel="noopener">Over Tijdkompas</a></p>
  </div>`;
}
function plek() {
  let w = document.getElementById("welkom");
  if (!w) { w = document.createElement("div"); w.id = "welkom"; w.className = "tkwelkom"; w.hidden = true; document.body.appendChild(w); w.addEventListener("click", klik); }
  return w;
}
export function toonWelkom() {
  const w = plek(), nodig = welkomNodig() || open;
  if (nodig && app?.cloud?.welkomMelding) { melding = esc(app.cloud.welkomMelding); app.cloud.welkomMelding = ""; }   // v229: uitleg na "Ik heb er al een"
  if (nodig) { w.innerHTML = welkomHtml(); w.hidden = false; document.body.classList.add("welkomopen"); }
  else if (!w.hidden) { w.hidden = true; w.innerHTML = ""; document.body.classList.remove("welkomopen"); }
  cookieBalk();
}
/** In Lokaal of Demo: de welkomstpagina openen (met een knop terug) */
export function openWelkom() { open = true; terugKan = modus !== "cloud" || !welkomNodig(); melding = ""; toonWelkom(); }

async function klik(e) {
  const b = e.target.closest("[data-welkom]"); if (!b) return;
  const w = b.dataset.welkom;
  if (w === "terug") { open = false; melding = ""; toonWelkom(); return; }
  if (w === "lokaal") { if (modus === "lokaal") { open = false; toonWelkom(); } else kiesModus("lokaal"); return; }
  if (w === "demo") { if (modus === "demo") { open = false; toonWelkom(); } else kiesModus("demo"); return; }
  if (w === "cookies") { cookieVenster(); return; }
  if (w === "inlogcookies") { cookieVenster({ functie: "inlog" }); return; }   // v228: met de knop 'Cookies voor inloggen activeren' bovenaan
  if (w === "anders") { if (modus !== "cloud") { naarInloggen(); return; } if (!inlogToestaan("inlog", anders)) return; anders(); return; }
  if (w === "google" || w === "microsoft") inloggen(b, w);
}
function anders() { if (!app.cloud.geladen) app.cloudStart(); app?.accountVenster?.(); }
/** Nog niets gekozen: op inloggen klikken is je keuze voor inloggen (en wat dat nodig heeft). v228: staat het uit (je koos eerder),
 *  dan geen stille weigering maar het venster "Dit kan nu niet door je cookie-instellingen" (opnieuw = daarna opnieuw proberen). → mag het nu? */
function inlogToestaan(functie = "inlog", opnieuw = null) {
  if (mag("inlog.sessie")) return true;
  if (toestemming.gekozen) return vraagCookies(functie, opnieuw);
  const r = pasToe(toestemming.aan, ITEMS.filter(i => i.groep === "inlog").map(i => i.id), true); bewaarKeuze(r.aan);
  app?.toast?.("Inloggen en synchronisatie staan nu aan (cookies en opslag)");
  return true;
}
/** Vanuit Lokaal of Demo naar inloggen: een schone pagina in de modus van je account (nooit gegevens meenemen) */
function naarInloggen() { try { sessionStorage.setItem("tk_naInlog", "1"); } catch {} kiesModus("cloud"); }
/** Inloggen met Google of (v227) Microsoft, via Firebase (cloud.js: login) */
async function inloggen(knop, soort) {
  if (!inlogToestaan("inlog-" + soort, () => inloggen(document.querySelector(`#welkom [data-welkom="${soort}"]`) || knop, soort))) return;
  if (modus !== "cloud") { naarInloggen(); return; }
  knop.disabled = true;
  try {
    if (!app.cloud.geladen) await app.cloudStart();
    await app.login(soort);
    open = false; melding = "";
  } catch (e) {
    melding = inlogMelding(e, soort);
  } finally { knop.disabled = false; toonWelkom(); }
}
/** Wat de welkomstpagina zegt als inloggen niet lukt (HTML, alles van buiten ontsmet) */
export function inlogMelding(e, soort) {
  const c = String(e?.code || ""), naam = NAAM[soort] || "Google";
  // v227: dit e-mailadres hoort al bij een Tijdkompas-account met een andere inlogmethode (meestal Google). Firebase maakt dan
  // niets aan: er is niets veranderd. De weg: inloggen zoals je dat altijd deed.
  if (c.includes("account-exists-with-different-credential")) {
    const email = String(e?.customData?.email || "").toLowerCase();
    const ander = soort === "google" ? "Microsoft" : "Google";
    // v229: Tijdkompas onthoudt deze inlog (alleen in dit tabblad) en koppelt hem na de inlog met de andere manier (zelfde, bevestigde adres)
    const w = app?.wachtendBewijs?.();
    if (w && w.doel === "inlog" && w.email === email && w.soort === soort) {
      const knop = `<button type="button" class="linkknop" data-welkom="${ander === "Google" ? "google" : "microsoft"}">Inloggen met ${ander}</button>`;
      return `Met <b>${esc(email)}</b> heb je al een Tijdkompas, met ${ander}. ${knop}: daar staat je planning, en daarna kun je je ${NAAM[soort]}-inlog meteen koppelen, `
        + `zodat je voortaan ook met ${NAAM[soort]} kunt inloggen. Er is niets aangemaakt of veranderd.`;
    }
    return `${email ? `Met <b>${esc(email)}</b> heb je` : "Met dit e-mailadres heb je"} al een Tijdkompas, maar met een andere manier van inloggen (meestal ${ander}). `
      + `Klik op <b>Inloggen met ${ander}</b> (of je andere manier van inloggen): daar staat je planning. Er is niets aangemaakt of veranderd.`;
  }
  const t = app?.foutTekst ? app.foutTekst(e) : (e?.message || String(e));
  if (/blokkeerde|geladen/i.test(t)) return esc(`Klik nog een keer op Inloggen met ${naam} (het inlogvenster mocht nog niet open).`);
  // Werk- of schoolaccount: de IT-beheerder moet Tijdkompas soms eerst toestaan ("Goedkeuring van beheerder vereist");
  // dat venster sluit je zelf, dan komt hier "afgebroken".
  if (soort === "microsoft" && /afgebroken/i.test(t)) return esc("Inloggen afgebroken. Zag je bij een werk- of schoolaccount 'Goedkeuring van beheerder vereist'? "
    + "Dan moet de IT-beheerder van je organisatie Tijdkompas eerst toestaan. Met een privé-Microsoft-account (bijv. outlook.com of hotmail.com) kan het meteen.");
  return esc(t);
}

// ---------- balk bovenin bij Lokaal en Demo ----------
export function modusBalk() {
  // v228: korte uitleg over je eigen opslag (de vaste melding daarover is er alleen voor wie is ingelogd)
  if (modus === "lokaal") return `<div class="banner modusbalk lokaal" role="note">💻 <span><b>Je werkt lokaal in deze browser.</b> Alles blijft op dit apparaat en gaat niet naar de cloud.
    <small>Log je in, dan kan Tijdkompas je gegevens bewaren in je eigen Google Drive of OneDrive.</small></span>
    <button type="button" class="knop klein" data-modus="inloggen">Inloggen</button><button type="button" class="knop klein" data-modus="welkom">Welkomstpagina</button></div>`;
  if (modus === "demo") return `<div class="banner modusbalk demo" role="note">👀 <span><b>Je kijkt naar de demo.</b> Je werkt lokaal in deze browser; wat je verandert, wordt niet onthouden.</span>
    <button type="button" class="knop klein prim" data-modus="lokaal">Zelf proberen (Lokaal)</button><button type="button" class="knop klein" data-modus="inloggen">Inloggen</button></div>`;
  return "";
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-modus]"); if (!b) return;
  const w = b.dataset.modus;
  if (w === "lokaal") kiesModus("lokaal");
  else if (w === "inloggen") naarInloggen();
  else if (w === "welkom") openWelkom();
  else if (w === "cookies") cookieVenster();
});

// ---------- cookie-/opslagmelding ----------
function cookieBalk() {
  let c = document.getElementById("cookiebalk");
  if (toestemming.gekozen) { c?.remove(); return; }
  if (!c) { c = document.createElement("div"); c.id = "cookiebalk"; c.className = "cookiebalk"; c.setAttribute("role", "region"); c.setAttribute("aria-label", "Cookies en opslag"); document.body.appendChild(c);
    c.addEventListener("click", (e) => { const b = e.target.closest("[data-ck]"); if (!b) return;
      if (b.dataset.ck === "alles") slaOp(alles()); else if (b.dataset.ck === "nodig") slaOp(new Set()); else cookieVenster(); }); }
  c.innerHTML = `<div><b>🍪 Cookies en opslag</b> — Tijdkompas gebruikt geen advertentie- of volgcookies. Wel bewaart het dingen in je browser om te werken, en Google of Microsoft zetten eigen cookies als je inlogt of iets koppelt.
    ${toestemming.voorlopig ? "<br><small>Tijdkompas vraagt nu om je keuze. Tot je kiest, staat alles aan zoals je gewend was.</small>" : ""}</div>
    <div class="cookieknoppen"><button type="button" class="knop klein" data-ck="nodig">Alleen noodzakelijk</button><button type="button" class="knop klein" data-ck="kies">Zelf kiezen</button><button type="button" class="knop klein prim" data-ck="alles">Alles toestaan</button></div>`;
}
// ---------- v228: "Dit kan nu niet door je cookie-instellingen" ----------
// Eén route voor elke functie die iets nodig heeft dat uit staat (FUNCTIES in toestemming.js): inloggen met Google of Microsoft, je eigen
// opslag, koppelingen, herstelpunten … In plaats van een stille weigering een venster met uitleg en twee knoppen: Naar cookie-instellingen
// (daar bovenaan 'Cookies voor <functie> activeren': zet alleen dat aan en probeert het daarna opnieuw) en Annuleren (doet niets).
let vraag = null;    // { functie, opnieuw } van het open venster
let route = null;    // { functie, opnieuw } als je via dat venster in Cookies en opslag kwam
/** Mag <functie> met je cookie-instellingen? Ja → true (ga gewoon door). Nee → het venster, en false.
 *  opnieuw = wat de app opnieuw moet proberen zodra de cookies voor deze functie aan staan (bijv. het inlogvenster openen). */
export function vraagCookies(functie, opnieuw = null) {
  const f = FUNCTIES[functie];
  if (!f || functieMag(functie)) return true;
  let d = document.getElementById("cookievraag");
  if (!d) { d = document.createElement("dialog"); d.id = "cookievraag"; d.className = "cookiedlg cookievraag"; document.body.appendChild(d);
    d.setAttribute("aria-labelledby", "cookievraagTitel");
    d.addEventListener("click", vraagKlik); d.addEventListener("close", () => { vraag = null; }); }
  vraag = { functie, opnieuw };
  const nodig = functieNodig(functie);
  d.innerHTML = `<form method="dialog"><div class="dkop"><h2 id="cookievraagTitel">Dit kan nu niet door je cookie-instellingen</h2><button type="button" class="sluit" data-ckv="annuleer" aria-label="Annuleren">×</button></div>
  <div class="dlijf">
    <p style="margin-top:0">Voor <b>${esc(f.naam)}</b> moet Tijdkompas iets in je browser mogen bewaren dat nu uit staat:</p>
    <ul class="cknodig">${nodig.map(id => `<li>${esc(itemNaam(id))}</li>`).join("")}</ul>
    <p class="hint">${esc(f.waarom)}</p>
    <p class="hint">In de cookie-instellingen zet één knop alleen dit aan. Je kunt het later altijd weer uitzetten.</p>
    <div class="ckknoppen"><button type="button" class="knop" data-ckv="annuleer">Annuleren</button><button type="button" class="knop prim" data-ckv="naar">Naar cookie-instellingen</button></div>
  </div></form>`;
  if (!d.open) d.showModal?.();
  return false;
}
function vraagKlik(e) {
  const b = e.target.closest("[data-ckv]"); if (!b) return;
  const v = vraag; document.getElementById("cookievraag")?.close(); vraag = null;
  if (b.dataset.ckv === "naar" && v) cookieVenster(v);      // Annuleren: niets veranderen, niets zeggen
}
/** De functies met een eigen knop in Cookies en opslag (voor wie zo min mogelijk wil toestaan) */
function knopFuncties() {
  const opslag = modus !== "demo" && beleid.eigenOpslag !== false, koppel = modus !== "demo";
  return ["inlog-google", "inlog-microsoft", ...(opslag ? ["opslag-google", "opslag-microsoft"] : []), ...(koppel ? ["koppel-google", "koppel-microsoft"] : []), "herstelpunten", "gesloten"];
}

let werk = null, meldingen = {};
/** Het venster met alle groepen en wat er precies bewaard wordt. v228: { functie, opnieuw } = je kwam via "Dit kan nu niet …":
 *  dan bovenaan de knop "Cookies voor <functie> activeren". */
export function cookieVenster({ functie = "", opnieuw = null } = {}) {
  let d = document.getElementById("cookiedlg");
  if (!d) { d = document.createElement("dialog"); d.id = "cookiedlg"; d.className = "cookiedlg"; document.body.appendChild(d);
    d.addEventListener("change", wijzig); d.addEventListener("click", dlgKlik); d.addEventListener("close", () => { route = null; }); }
  route = FUNCTIES[functie] ? { functie, opnieuw } : null;
  werk = new Set(toestemming.aan); meldingen = {};
  tekenVenster();
  if (!d.open) d.showModal?.();
  d.scrollTop = 0; d.querySelector(".dlijf")?.scrollTo?.(0, 0);
}
function tekenVenster() {
  const d = document.getElementById("cookiedlg"); if (!d) return;
  const aanGr = (g) => ITEMS.filter(i => i.groep === g.id).every(i => g.vast || werk.has(i.id));
  const deels = (g) => !aanGr(g) && ITEMS.some(i => i.groep === g.id && werk.has(i.id));
  const r = route && !functieMag(route.functie) ? route : null, rf = r && FUNCTIES[r.functie];
  const functieKnop = (f) => functieMag(f) ? `<span class="tag ckfaan">✓ ${esc(FUNCTIES[f].naam)}</span>`
    : `<button type="button" class="knop klein" data-ckd="functie" data-f="${esc(f)}">Cookies voor ${esc(FUNCTIES[f].naam)} activeren</button>`;
  d.innerHTML = `<form method="dialog"><div class="dkop"><h2>🍪 Cookies en opslag</h2><button type="button" class="sluit" data-ckd="sluit" aria-label="Sluiten">×</button></div>
  <div class="dlijf">
    ${r ? `<div class="ckroute" role="note"><p style="margin:0">Voor <b>${esc(rf.naam)}</b> is nodig: ${functieNodig(r.functie).map(id => esc(itemNaam(id))).join(", ")}.</p>
      <div class="ckknoppen"><button type="button" class="knop prim ckactiveer" data-ckd="functie" data-f="${esc(r.functie)}">Cookies voor ${esc(rf.naam)} activeren</button><button type="button" class="knop" data-ckd="sluit">Annuleren</button></div>
      <p class="hint" style="margin:6px 0 0">Alleen dit gaat aan; de rest blijft zoals je het had. Of kies hieronder zelf.</p></div>` : ""}
    <p class="hint" style="margin-top:0">Tijdkompas heeft geen advertenties en volgt je niet. Hieronder staat alles wat het in je browser bewaart (of wat Google en Microsoft zetten als je inlogt of koppelt), met wat het doet. Zet per groep aan of uit, of klap een groep open voor de losse onderdelen. Heeft iets een ander onderdeel nodig, dan gaat dat mee aan; zet je iets uit waar andere onderdelen van afhangen, dan gaan die mee uit.</p>
    <section class="ckgroep ckfuncties"><b>Alleen wat je nodig hebt</b>
      <p class="hint">Wil je zo min mogelijk toestaan? Zet per functie alleen aan wat daarvoor nodig is.</p>
      <div class="ckfknoppen">${knopFuncties().map(functieKnop).join("")}</div></section>
    ${GROEPEN.map(g => { const items = ITEMS.filter(i => i.groep === g.id);
      return `<section class="ckgroep" data-groep="${g.id}">
      <label class="ckkop"><input type="checkbox" data-ckgroep="${g.id}"${aanGr(g) ? " checked" : ""}${g.vast ? " disabled" : ""}${deels(g) ? " data-deels" : ""}> <b>${esc(g.naam)}</b>${g.vast ? ' <span class="tag">altijd aan</span>' : deels(g) ? ' <span class="tag">deels aan</span>' : ""}</label>
      <p class="hint">${esc(g.uitleg)}</p>
      ${(meldingen[g.id] || []).map(m => `<p class="ckmelding" role="status">${esc(m)}</p>`).join("")}
      <details${meldingen[g.id]?.length ? " open" : ""}><summary>Wat precies (${items.length})</summary>
        ${items.map(i => `<label class="ckitem"><input type="checkbox" data-ckitem="${i.id}"${g.vast || werk.has(i.id) ? " checked" : ""}${g.vast ? " disabled" : ""}>
          <span><b>${esc(i.naam)}</b> <small class="hint">${esc(i.waar)}</small><br>${esc(i.wat)}${i.vereist?.length ? `<br><small class="hint">Heeft nodig: ${i.vereist.map(v => esc(itemNaam(v))).join(", ")}</small>` : ""}</span></label>`).join("")}
      </details></section>`; }).join("")}
    ${modus !== "cloud" ? `<p class="hint">Je werkt nu ${modus === "demo" ? "in de Demo" : "Lokaal"}: Tijdkompas laadt dan geen inlogdienst en maakt niets in je account.</p>` : ""}
    <div class="ckknoppen"><button type="button" class="knop" data-ckd="nodig">Alleen noodzakelijk</button><button type="button" class="knop" data-ckd="op">Keuze opslaan</button><button type="button" class="knop prim" data-ckd="alles">Alles toestaan</button></div>
  </div></form>`;
  for (const x of d.querySelectorAll("[data-deels]")) x.indeterminate = true;
}
function wijzig(e) {
  const t = e.target; const g = t.dataset.ckgroep, i = t.dataset.ckitem; if (!g && !i) return;
  const ids = g ? ITEMS.filter(x => x.groep === g).map(x => x.id) : [i];
  const r = pasToe(werk, ids, t.checked); werk = r.aan;
  // kleine melding bij de groep van wat er extra mee veranderde (alleen van deze klik)
  meldingen = {};
  for (const m of r.mee) {
    const it = ITEMS.find(x => x.id === m.id), door = m.door ? itemNaam(m.door) : "";
    const tekst = m.aan ? `Ook aangezet: ${it.naam}${door ? ` (nodig voor ${door})` : ""}.` : `Ook uitgezet: ${it.naam}${door ? ` (werkt niet zonder ${door})` : ""}.`;
    (meldingen[it.groep] ||= []).push(tekst);
  }
  tekenVenster();
}
function dlgKlik(e) {
  const b = e.target.closest("[data-ckd]"); if (!b) return;
  const w = b.dataset.ckd, d = document.getElementById("cookiedlg");
  if (w === "sluit") { d.close(); return; }
  if (w === "functie") { activeer(b.dataset.f); return; }
  const r = route, nieuw = w === "alles" ? alles() : w === "nodig" ? new Set() : werk;
  slaOp(nieuw).then(ok => { if (!ok) return; d.close(); if (r && functieMag(r.functie)) r.opnieuw?.(); });   // via de route: daarna opnieuw proberen
}
/** v228: "Cookies voor <functie> activeren": alleen wat die functie nodig heeft erbij (met wat dat weer nodig heeft), meteen opslaan.
 *  Kwam je via "Dit kan nu niet …", dan gaat het venster dicht en probeert de app opnieuw wat je wilde doen. */
async function activeer(f) {
  if (!FUNCTIES[f]) return;
  const r = route?.functie === f ? route : null, d = document.getElementById("cookiedlg");
  if (!await slaOp(functieAan(f), { melding: `Cookies voor ${FUNCTIES[f].naam} staan aan` })) return;
  werk = functieAan(f, werk); meldingen = {};
  if (r) { route = null; d?.close(); r.opnieuw?.(); }
  else tekenVenster();
}
/**
 * Je keuze opslaan en uitvoeren. Wat uitgaat wordt echt opgeruimd; wat gevolgen heeft (uitloggen, koppelingen los,
 * herstelpunten weg) vraagt eerst. → false als je annuleerde
 */
export async function slaOp(nieuw, { melding: klaarMelding = "" } = {}) {
  const voor = toestemming.aan, uit = [...voor].filter(id => !nieuw.has(id)), aan = [...nieuw].filter(id => !voor.has(id));
  const houd = new Set();
  const c = app?.cloud;
  if (uit.includes("inlog.sessie") && c?.gebruiker && !confirm("Inloggen uitzetten betekent: uitloggen op dit apparaat.\nJe planning blijft veilig in je account staan; op dit apparaat worden je gegevens en de toegang tot je agenda's gewist.\n\nDoorgaan?")) return false;
  const koppelingen = app?.verbindingen?.() || [];
  if (uit.includes("koppel.verbindingen") && koppelingen.length && !confirm(`Koppelingen uitzetten maakt op dit apparaat ${koppelingen.length === 1 ? "je koppeling" : `je ${koppelingen.length} koppelingen`} met ${[...new Set(koppelingen.map(v => v.email))].join(", ")} los (in Google of Outlook zelf blijft alles staan).\n\nDoorgaan?`)) return false;
  if (uit.includes("herstel.punten") && !confirm("Herstelpunten uitzetten: er komen geen nieuwe meer bij.\n\nOK = ook de bestaande herstelpunten op dit apparaat weggooien\nAnnuleren = de bestaande laten staan")) houd.add("herstel.punten");
  bewaarKeuze(nieuw);
  if (uit.includes("inlog.sessie") && c?.gebruiker) { try { await app.uitloggen(); } catch {} }
  if (uit.includes("koppel.verbindingen")) { try { app?.koppelingenWeg?.(); } catch {} }
  await ruimOp(uit.filter(id => !houd.has(id)));
  if (aan.includes("inlog.sessie") && modus === "cloud" && !c?.geladen) app?.cloudStart?.();
  if (aan.some(id => id === "koppel.google" || id === "koppel.microsoft")) { try { app?.voorbereiden?.(); } catch {} }
  app?.toast?.(klaarMelding || (uit.length || aan.length ? "Je keuze voor cookies en opslag is opgeslagen" : "Opgeslagen"));
  if (uit.includes("inlog.sessie") && c?.gebruiker) { setTimeout(() => location.reload(), 700); return true; }
  toonWelkom(); app?.render?.();
  return true;
}

// ---------- v229: nieuw Microsoft-account ----------
/** "Nieuw Tijdkompas, of heb je er al een?" (cloud.js: inlogHaak.nieuwAccount) -> "nieuw" | "bestaand". Sluiten (Esc, ×) = niets aanmaken. */
export function nieuwAccountVraag({ email = "" } = {}) {
  return keuzeVenster("nieuwvraag", "Nieuw Tijdkompas, of heb je er al een?", `
      <p style="margin-top:0">Je logt voor het eerst in met dit Microsoft-account${email ? ` (<b>${esc(email)}</b>)` : ""}.</p>
      <p><b>Gebruik je Tijdkompas al met een ander account</b> (bijvoorbeeld Google)? Kies dan <b>Ik heb er al een</b>: je wordt weer uitgelogd en er wordt niets aangemaakt.
        Log daarna in met dat account en koppel dit Microsoft-account via Je account → Gelinkte accounts → ＋ Microsoft-account toevoegen. Dan kom je met allebei in hetzelfde Tijdkompas.</p>
      <p class="hint">Nieuw hier? Kies <b>Nieuw Tijdkompas beginnen</b>.</p>`,
    [["bestaand", "Ik heb er al een"], ["nieuw", "Nieuw Tijdkompas beginnen"]], "bestaand");
}
/** Na inloggen: een inlog van zonet (andere manier, zelfde adres) koppelen? (cloud.js: inlogHaak.koppelInlog) → true | false.
 *  Nooit stil: wie het niet zelf was (bijv. een gedeelde computer), kiest Niet koppelen. */
export async function koppelInlogVraag({ email = "", soort = "microsoft" } = {}) {
  const naam = NAAM[soort] || "Microsoft";
  return await keuzeVenster("koppelinlog", `Ook met ${naam} inloggen?`, `
      <p style="margin-top:0">Net probeerde iemand in dit tabblad in te loggen met ${naam} (<b>${esc(email)}</b>). Dat adres hoort bij dit Tijdkompas.</p>
      <p>Koppel je die ${naam}-inlog, dan kom je voortaan ook met ${naam} in dit Tijdkompas. <b>Was jij dat niet</b>, kies dan Niet koppelen.</p>`,
    [["nee", "Niet koppelen"], ["ja", `${naam} koppelen`]], "nee") === "ja";
}
/** Een klein venster met een vraag en knoppen ([[antwoord, tekst], …]; de laatste is de hoofdknop). Sluiten (Esc, ×) = standaard. */
function keuzeVenster(id, titel, inhoud, knoppen, standaard) {
  return new Promise((klaar) => {
    let d = document.getElementById(id);
    if (!d) { d = document.createElement("dialog"); d.id = id; d.className = "cookiedlg cookievraag"; d.setAttribute("aria-labelledby", id + "Titel"); document.body.appendChild(d); }
    let antwoord = standaard;
    d.innerHTML = `<form method="dialog"><div class="dkop"><h2 id="${id}Titel">${esc(titel)}</h2><button type="button" class="sluit" data-keuze="${esc(standaard)}" aria-label="Sluiten">×</button></div>
    <div class="dlijf">${inhoud}
      <div class="ckknoppen">${knoppen.map(([a, t], i) => `<button type="button" class="knop${i === knoppen.length - 1 ? " prim" : ""}" data-keuze="${esc(a)}">${esc(t)}</button>`).join("")}</div>
    </div></form>`;
    const klik = (e) => { const b = e.target.closest("[data-keuze]"); if (!b) return; e.preventDefault(); antwoord = b.dataset.keuze; d.close(); };
    const dicht = () => { d.removeEventListener("click", klik); d.removeEventListener("close", dicht); klaar(antwoord); };
    d.addEventListener("click", klik); d.addEventListener("close", dicht);
    if (!d.open) d.showModal?.();
  });
}

// ---------- starten ----------
/** app.js geeft door wat nodig is; daarna volgt de welkomstpagina de inlogstatus vanzelf */
export function startWelkom(a) {
  app = a;
  a.opCloud?.(() => {
    const c = a.cloud;
    try { if (c.gebruiker) localStorage.setItem("tk_account", "1"); else if (c.authBekend) localStorage.removeItem("tk_account"); } catch {}
    if (c.gebruiker) { open = false; melding = ""; }
    toonWelkom();
  });
  try { if (sessionStorage.getItem("tk_naInlog")) { sessionStorage.removeItem("tk_naInlog"); melding = "Klik op Inloggen met Google of Inloggen met Microsoft om in te loggen."; } } catch {}
  toonWelkom();
}
