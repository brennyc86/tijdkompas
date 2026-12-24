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
// v244 (Brendan, 24 dec 2026: "binnen het hoofdstuk waar ik in ben, en enkel voor die, ook de onderverdeling naar projecten"):
//   onder de knop van het kopje waar je nu bent een ingesprongen lijstje met de onderdelen (projecten) erin, met aantal; de
//   andere kopjes blijven ingeklapt. Onderdelen: `.aiprojkop` (AI-scherm), `[data-subkop]`, of een h2/h3 met `data-subvan="<id>"`
//   die direct volgt op het kopje met `data-proj="<id>"` (Taken: deelprojecten onder hun hoofdproject). Minstens twee, anders niets.
//   Twee keer hetzelfde project in één hoofdstuk (bijv. 'Mee bezig' en 'Klaar om opgepakt') = één knopje, aantallen opgeteld.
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
const SUBKOP = ".aiprojkop, [data-subkop]";
const voor = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);   // b staat na a

/** Leesbare naam van een kopje: zonder knoppen, tellers en hints erin */
export function kopNaam(h) {
  if (h.dataset.sprong && h.dataset.sprong !== "nee") return h.dataset.sprong.slice(0, 48);
  if (h.dataset.subkop && h.dataset.subkop !== "ja") return h.dataset.subkop.slice(0, 48);
  const c = h.cloneNode(true);
  c.querySelectorAll("button, select, input, .knop, .tel, small, .hint, .spraaklees, .tag, .aiv-badge, [data-subkop-nee]").forEach(x => x.remove());
  const t = c.textContent.replace(/\s+/g, " ").replace(/\s*→\s*$/, "").trim();
  return t.length > 48 ? t.slice(0, 46) + "…" : t;
}
const zichtbaar = (el) => !!(el.offsetParent || el.getClientRects().length);

/** De kopjes van het scherm met hun aantal (in documentvolgorde) */
export function zoekKoppen(main) {
  if (!main) return [];
  const hs = [...main.querySelectorAll("h2, h3")].filter(h => h.dataset.sprong !== "nee" && !h.closest("dialog, .aiv-voet, [data-sprong-nee]") && zichtbaar(h) && kopNaam(h));
  const rijen = [...main.querySelectorAll(RIJEN)].filter(r => !r.parentElement?.closest(RIJEN));   // geen rijen in rijen
  const alle = hs.map((h, i) => {
    let aantal = null, eenheid = "";
    if (h.dataset.aantal != null && h.dataset.aantal !== "") { aantal = +h.dataset.aantal; eenheid = h.dataset.eenheid || ""; }
    else {
      const tel = h.querySelector(".tel") || h.parentElement?.closest(".groepkop")?.querySelector(":scope > .tel");   // v244: ook het getal naast het kopje (Taken)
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
  // v244: deelprojecten (data-subvan) die direct onder hun hoofdproject staan, worden een onderdeel van dat kopje
  const top = [];
  for (const k of alle) {
    const van = k.el.dataset.subvan, ouder = top.at(-1);
    if (van && ouder && (ouder.el.dataset.proj === van)) (ouder.subs ||= []).push({ el: k.el, naam: k.naam, aantal: k.aantal });
    else top.push(k);
  }
  // onderdelen (projectkopjes) tussen elk kopje en het volgende
  const subkoppen = [...main.querySelectorAll(SUBKOP)].filter(s => !s.closest("dialog, [data-sprong-nee]") && zichtbaar(s));
  top.forEach((k, i) => {
    const volgende = top[i + 1]?.el;
    const binnen = subkoppen.filter(s => voor(k.el, s) && (!volgende || voor(s, volgende)));
    const lijst = [...(k.subs || [])];
    binnen.forEach((s, j) => {
      const naam = kopNaam(s); if (!naam) return;
      const tot = binnen[j + 1] || volgende;
      // het getal dat er op de pagina bij staat (data-aantal, of <small class="hint">/.tel in het kopje); anders de rijen tellen
      const h = s.dataset.aantal ?? s.querySelector(":scope > small.hint, :scope > .tel")?.textContent.trim();
      let n = /^\d+$/.test(String(h ?? "")) ? +h : rijen.filter(r => voor(s, r) && (!tot || voor(r, tot))).length;
      const zelfde = lijst.find(x => x.naam === naam);
      if (zelfde) { if (n != null) zelfde.aantal = (zelfde.aantal || 0) + n; }
      else lijst.push({ el: s, naam, aantal: Number.isFinite(n) ? n : null });
    });
    k.subs = lijst.length >= 2 ? lijst : [];
  });
  return top;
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
    `<button type="button" class="rsprongknop" data-rsprong="${i}" title="Naar ${esc(k.naam)}"${k.subs.length ? ` aria-expanded="false" aria-controls="rsubs${i}"` : ""}><span class="rsnaam">${esc(k.naam)}</span>${k.aantal != null
      ? `<span class="rsaantal${k.aantal ? "" : " nul"}">${esc(aantalTekst(k.aantal, k.eenheid))}</span>` : ""}</button>${k.subs.length
      ? `<div class="rsubs" id="rsubs${i}" data-rsubsvan="${i}" role="group" aria-label="Projecten in ${esc(k.naam)}" hidden>${k.subs.map((s, j) =>
        `<button type="button" class="rsubknop" data-rsub="${i}.${j}" title="Naar ${esc(s.naam)}"><span class="rsnaam">${esc(s.naam)}</span>${s.aantal != null
          ? `<span class="rsaantal klein${s.aantal ? "" : " nul"}">${esc(String(s.aantal))}</span>` : ""}</button>`).join("")}</div>` : ""}`).join("")}</div>` };
}
rechtsBlok({ id: "sprong", volgorde: 10, maak: sprongBlok });

const isBreed = () => typeof matchMedia === "function" && matchMedia(`(min-width:${BREED}px)`).matches;

/** Kolom opnieuw opbouwen na het tekenen van een scherm (render in app.js). Op smalle schermen: niets doen. */
export function tekenRechts(v, main) {
  const a = document.getElementById("rechts"); if (!a) return;
  if (!isBreed()) { if (!a.hidden) { a.hidden = true; a.innerHTML = ""; } document.body.classList.remove("metrechts"); koppen = []; return; }
  koppen = zoekKoppen(main);
  if (gekozen) { const i = koppen.findIndex(k => k.naam === gekozen.naam); if (i < 0) gekozen = null; else { gekozen.i = i;
    if (gekozen.subNaam != null) { const j = koppen[i].subs.findIndex(s => s.naam === gekozen.subNaam); gekozen.sub = j < 0 ? null : j; } } }   // opnieuw getekend: zelfde kopje, anders vergeten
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

/** v245: één blok opnieuw opbouwen (bijv. de voortgangsbalkjes elke 15 s), zonder de rest van de kolom; alleen als er iets veranderde */
export function verversRechts(id, v) {
  const a = document.getElementById("rechts"); if (!a || a.hidden || !isBreed()) return;
  const b = blokken.find(x => x.id === id), sec = a.querySelector(`[data-rblok="${CSS.escape(id)}"]`); if (!b || !sec) return;
  let r = ""; try { r = b.maak(v); } catch (e) { console.error("rechter kolom", id, e); return; }
  if (!r || !r.html) return;
  const html = `${r.titel ? `<h2 class="rkop">${esc(r.titel)}</h2>` : ""}${r.html}`;
  if (sec.dataset.h === html) return;
  if (sec.dataset.h == null) { const t = document.createElement("section"); t.innerHTML = html; if (t.innerHTML === sec.innerHTML) { sec.dataset.h = html; return; } }
  sec.innerHTML = html; sec.dataset.h = html;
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
  // v244: het onderdeel (project) binnen dat kopje waar je bent (hetzelfde: het laatst boven de grens; helemaal onderaan: het laatste in beeld)
  const subs = koppen[actief]?.subs || [];
  let sub = -1; beste = -Infinity;
  subs.forEach((s, j) => { const t = s.el.isConnected ? s.el.getBoundingClientRect().top : Infinity; if (t <= grens && t > beste) { beste = t; sub = j; } });
  if (subs.length && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
    for (let j = subs.length - 1; j >= 0; j--) { if (subs[j].el.getBoundingClientRect().top < innerHeight) { sub = Math.max(sub, j); break; } }
  }
  // net op een knop gedrukt: die blijft oplichten tot je zelf verder scrolt (bij twee kolommen naast elkaar staan er soms twee kopjes bovenin)
  if (gekozen && koppen[gekozen.i]) {
    if (Date.now() < gekozen.tot) gekozen.y = scrollY;
    if (Math.abs(scrollY - gekozen.y) < 40) { if (actief !== gekozen.i) sub = -1; actief = gekozen.i; if (gekozen.sub != null) sub = gekozen.sub; } else gekozen = null;
  }
  const zet = (b, aan) => { b.classList.toggle("actief", aan); if (aan) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); };
  a.querySelectorAll("[data-rsprong]").forEach(b => { const aan = +b.dataset.rsprong === actief; zet(b, aan); if (b.hasAttribute("aria-expanded")) b.setAttribute("aria-expanded", String(aan)); });
  // alleen het lijstje van het kopje waar je bent staat open; de rest blijft ingeklapt
  a.querySelectorAll("[data-rsubsvan]").forEach(l => { l.hidden = +l.dataset.rsubsvan !== actief; });
  a.querySelectorAll("[data-rsub]").forEach(b => { const [i, j] = b.dataset.rsub.split(".").map(Number); zet(b, i === actief && j === sub); });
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
    const s = e.target.closest?.("#rechts [data-rsub]");
    if (s) {
      e.preventDefault();
      const [i, j] = s.dataset.rsub.split(".").map(Number), k = koppen[i];
      if (!k?.subs[j]) return;
      gekozen = { i, naam: k.naam, sub: j, subNaam: k.subs[j].naam, tot: Date.now() + 1500, y: scrollY };
      springNaar(k.subs[j].el);
      markeer();
      return;
    }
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
