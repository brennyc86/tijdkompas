// Tijdkompas — v243 rechter kolom op grote schermen (Brendan, 24 dec 2026: "op grote schermen is rechts nog ruimte vrij;
// belangrijke informatie snel inzichtelijk, en wees voorbereid op uitbreiding").
//
// De kolom bestaat uit losse blokken. Een blok erbij = één keer `rechtsBlok({ id, volgorde, maak })` aanroepen:
//   maak(v) krijgt de naam van het scherm ("vandaag", "ai", …) en geeft "" (niets tonen) of { titel, html, klasse? } terug.
//   `titel` is gewone tekst (wordt hier ontsmet), `html` moet al veilig zijn (zelf esc() gebruiken).
// Ingebouwd: blok "sprong" (Op deze pagina): springknoppen naar de kopjes (h2/h3) van het scherm, met het aantal erbij.
//   - Aantal: `data-aantal` (+ `data-eenheid="taak|taken"`) op het kopje, anders `.tel` in het kopje, anders geteld:
//     taakrijen (.item, .mkaart) en AI-rijen (.airij) tussen dit kopje en het volgende.
//   - `data-sprong="Korte naam"` geeft het knopje een eigen naam; `data-sprong="nee"` slaat een kopje over.
// Alleen in beeld op brede schermen (CSS: body.metrechts + min-width); op telefoon en tablet verandert er niets.
// Puur weergave: leest alleen wat al op het scherm staat, schrijft niets in de gegevens.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const BREED = 1360;   // vanaf deze breedte (px) staat de kolom er (gelijk aan de @media in style.css)

const blokken = [];
/** Een blok in de rechter kolom aanmelden (zelfde id = vervangen) */
export function rechtsBlok(b) {
  if (!b?.id || typeof b.maak !== "function") return;
  const i = blokken.findIndex(x => x.id === b.id);
  if (i >= 0) blokken.splice(i, 1);
  blokken.push({ volgorde: 50, ...b });
  blokken.sort((a, c) => a.volgorde - c.volgorde);
}

let gekozen = null;   // knop waar je net op drukte: { i, naam, tot, y }
let koppen = [];   // de kopjes van het scherm bij de laatste keer tekenen (index = data-rsprong)
const RIJEN = ".item, .mkaart, .airij";

/** Leesbare naam van een kopje: zonder knoppen, tellers en hints erin */
export function kopNaam(h) {
  if (h.dataset.sprong && h.dataset.sprong !== "nee") return h.dataset.sprong.slice(0, 48);
  const c = h.cloneNode(true);
  c.querySelectorAll("button, select, input, .knop, .tel, small, .hint, .spraaklees, .tag, .aiv-badge").forEach(x => x.remove());
  const t = c.textContent.replace(/\s+/g, " ").replace(/\s*→\s*$/, "").trim();
  return t.length > 48 ? t.slice(0, 46) + "…" : t;
}
const zichtbaar = (el) => !!(el.offsetParent || el.getClientRects().length);

/** De kopjes van het scherm met hun aantal (in documentvolgorde) */
export function zoekKoppen(main) {
  if (!main) return [];
  const hs = [...main.querySelectorAll("h2, h3")].filter(h => h.dataset.sprong !== "nee" && !h.closest("dialog, .aiv-voet, [data-sprong-nee]") && zichtbaar(h) && kopNaam(h));
  const rijen = [...main.querySelectorAll(RIJEN)].filter(r => !r.parentElement?.closest(RIJEN));   // geen rijen in rijen
  return hs.map((h, i) => {
    let aantal = null, eenheid = "";
    if (h.dataset.aantal != null && h.dataset.aantal !== "") { aantal = +h.dataset.aantal; eenheid = h.dataset.eenheid || ""; }
    else {
      const tel = h.querySelector(".tel");
      if (tel && /^\d+$/.test(tel.textContent.trim())) { aantal = +tel.textContent.trim(); eenheid = "taak|taken"; }
      else {
        const volgende = hs[i + 1];
        const n = rijen.filter(r => (h.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING)
          && (!volgende || (r.compareDocumentPosition(volgende) & Node.DOCUMENT_POSITION_FOLLOWING))).length;
        if (n) { aantal = n; eenheid = "taak|taken"; }
      }
    }
    return { el: h, naam: kopNaam(h), aantal: Number.isFinite(aantal) ? aantal : null, eenheid };
  });
}
/** "4 taken" / "1 taak" (eenheid "enkelvoud|meervoud") */
export function aantalTekst(n, eenheid) {
  if (n == null) return "";
  const [een, meer] = String(eenheid || "").split("|");
  return eenheid ? `${n} ${n === 1 ? een : (meer || een)}` : String(n);
}

function sprongBlok() {
  if (koppen.length < 2) return "";
  return { titel: "Op deze pagina", klasse: "rsprong", html: `<div class="rsprongen">${koppen.map((k, i) =>
    `<button type="button" class="rsprongknop" data-rsprong="${i}" title="Naar ${esc(k.naam)}"><span class="rsnaam">${esc(k.naam)}</span>${k.aantal != null
      ? `<span class="rsaantal${k.aantal ? "" : " nul"}">${esc(aantalTekst(k.aantal, k.eenheid))}</span>` : ""}</button>`).join("")}</div>` };
}
rechtsBlok({ id: "sprong", volgorde: 10, maak: sprongBlok });

const isBreed = () => typeof matchMedia === "function" && matchMedia(`(min-width:${BREED}px)`).matches;

/** Kolom opnieuw opbouwen na het tekenen van een scherm (render in app.js). Op smalle schermen: niets doen. */
export function tekenRechts(v, main) {
  const a = document.getElementById("rechts"); if (!a) return;
  if (!isBreed()) { if (!a.hidden) { a.hidden = true; a.innerHTML = ""; } document.body.classList.remove("metrechts"); koppen = []; return; }
  koppen = zoekKoppen(main);
  if (gekozen) { const i = koppen.findIndex(k => k.naam === gekozen.naam); if (i < 0) gekozen = null; else gekozen.i = i; }   // opnieuw getekend: zelfde kopje, anders vergeten
  const delen = [];
  for (const b of blokken) {
    let r = ""; try { r = b.maak(v); } catch (e) { console.error("rechter kolom", b.id, e); }
    if (r && r.html) delen.push(`<section class="rblok ${esc(r.klasse || "")}" data-rblok="${esc(b.id)}">${r.titel ? `<h2 class="rkop">${esc(r.titel)}</h2>` : ""}${r.html}</section>`);
  }
  const s = a.scrollTop;
  a.innerHTML = delen.join("");
  a.hidden = !delen.length;
  document.body.classList.toggle("metrechts", !!delen.length);
  a.scrollTop = s;
  markeer();
}

/** Het kopje waar je nu bent oplichten */
function markeer() {
  const a = document.getElementById("rechts"); if (!a || a.hidden || !koppen.length) return;
  const grens = 130;
  // het kopje dat het laatst boven de grens kwam (hoogste 'top' die nog ≤ grens is); werkt ook bij twee kolommen naast elkaar (Vandaag)
  let actief = -1, beste = -Infinity;
  koppen.forEach((k, i) => { const t = k.el.isConnected ? k.el.getBoundingClientRect().top : Infinity; if (t <= grens && t > beste) { beste = t; actief = i; } });
  // helemaal onderaan: het laatste kopje dat in beeld is
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
    for (let i = koppen.length - 1; i >= 0; i--) { const r = koppen[i].el.getBoundingClientRect(); if (r.top < innerHeight) { actief = Math.max(actief, i); break; } }
  }
  // net op een knop gedrukt: die blijft oplichten tot je zelf verder scrolt (bij twee kolommen naast elkaar staan er soms twee kopjes bovenin)
  if (gekozen && koppen[gekozen.i]) {
    if (Date.now() < gekozen.tot) gekozen.y = scrollY;
    if (Math.abs(scrollY - gekozen.y) < 40) actief = gekozen.i; else gekozen = null;
  }
  a.querySelectorAll("[data-rsprong]").forEach(b => { const aan = +b.dataset.rsprong === actief; b.classList.toggle("actief", aan); if (aan) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
}
let rafM = 0;
function laterMarkeren() { if (!rafM) rafM = requestAnimationFrame(() => { rafM = 0; markeer(); }); }

/** Naar een kopje springen (vloeiend, behalve als je minder beweging wilt) */
export function springNaar(el) {
  if (!el?.isConnected) return;
  const rustig = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: rustig ? "auto" : "smooth", block: "start" });
  try { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); } catch {}
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#rechts [data-rsprong]"); if (!b) return;
    e.preventDefault();
    gekozen = { i: +b.dataset.rsprong, naam: koppen[+b.dataset.rsprong]?.naam, tot: Date.now() + 1500, y: scrollY };
    springNaar(koppen[gekozen.i]?.el);
    markeer();
  });
  addEventListener("scroll", laterMarkeren, { passive: true });
  // breder/smaller dan de grens: kolom erbij of weg (zonder de rest van de app opnieuw te tekenen)
  try { matchMedia(`(min-width:${BREED}px)`).addEventListener("change", () => tekenRechts.opnieuw?.()); } catch {}
}
