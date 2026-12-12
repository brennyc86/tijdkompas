// Tijdkompas — updatekanaal per omgeving (v210). Een kantoor wil updates beheersen en kunnen terugdraaien.
//   auto           zoals altijd: een nieuwe versie wordt meteen gebruikt (live, test)
//   handmatig      de app blijft op de huidige versie; een balk "Update naar vX beschikbaar" met de wijzigingen (versies.json);
//                  pas na Bijwerken gebruikt dit apparaat de nieuwe versie (testbv als demo)
//   pin:vNNN       de beheerder zette de versie vast: alleen díe versie wordt aangeboden (de server staat via het pinbestand op vNNN)
//   uitgesteld:Nd  als handmatig, maar na N dagen gebruikt het apparaat de nieuwe versie vanzelf bij de volgende start
// Het kiezen van de versie gebeurt in de service worker (sw.js: eigen cache per versie + de keuze); deze module praat ermee.
// Vóór het bijwerken maakt de app (updateHaak.voorBijwerken, in app.js) een herstelpunt op dit apparaat en een kopie in je eigen
// opslag als die aan staat. Terugdraaien: Instellingen → Updates (herstelpunt "vóór update" terugzetten). De code zelf terug naar
// een oudere versie gaat via het pinbestand op de server (zie AGENTS.md, Versie-pin); de schemaversie zorgt dat een oudere versie
// niets overschrijft dat een nieuwere schreef.
import { beleid } from "./omgeving.js";

/** "auto" | "handmatig" | "pin:v210" | "uitgesteld:7d" → { soort, pin, dagen }; onbekend → auto */
export function leesKanaal(s) {
  const x = String(s || "auto").trim().toLowerCase();
  if (x === "handmatig") return { soort: "handmatig" };
  let m = x.match(/^pin:v?(\d{1,5})$/); if (m) return { soort: "pin", pin: +m[1] };
  m = x.match(/^uitgesteld:(\d{1,3})d$/); if (m && +m[1] > 0) return { soort: "uitgesteld", dagen: +m[1] };
  return { soort: "auto" };
}
export const kanaal = leesKanaal(beleid.update);
export const beheerd = kanaal.soort !== "auto";
/** "tijdkompas-v210" / "v210" / 210 → 210 (0 als onleesbaar) */
export const versieNr = (v) => +(String(v ?? "").match(/(\d+)\s*$/) || [0, 0])[1];
export const kortV = (v) => versieNr(v) ? "v" + versieNr(v) : "";

/** Uitleg van het kanaal voor Instellingen */
export function kanaalUitleg(k = kanaal) {
  if (k.soort === "handmatig") return "Handmatig: een nieuwe versie wordt pas gebruikt als je op Bijwerken klikt. Vooraf maakt Tijdkompas een herstelpunt.";
  if (k.soort === "pin") return `Vastgezet op v${k.pin} door de beheerder: andere versies worden niet aangeboden.`;
  if (k.soort === "uitgesteld") return `Uitgesteld: een nieuwe versie kun je meteen nemen met Bijwerken; na ${k.dagen} ${k.dagen === 1 ? "dag" : "dagen"} gebruikt dit apparaat hem vanzelf bij de volgende start.`;
  return "Automatisch: een nieuwe versie wordt meteen gebruikt (herlaad als het je uitkomt).";
}

/**
 * Wat bieden we aan? stand = antwoord van de service worker ({ gekozen, nieuwste, klaar, klaarSinds }).
 * → { aanbieden, naar, vanzelfOp } (vanzelfOp: tijdstip waarop 'uitgesteld' hem bij de volgende start neemt)
 */
export function aanbod(stand, k = kanaal) {
  const niets = { aanbieden: false, naar: "", vanzelfOp: 0 };
  if (!stand || k.soort === "auto" || !stand.klaar) return niets;
  const nu = versieNr(stand.gekozen), nieuw = versieNr(stand.nieuwste);
  if (!nieuw || nieuw === nu) return niets;
  if (k.soort === "pin" && nieuw !== k.pin) return niets;
  return { aanbieden: true, naar: stand.nieuwste, vanzelfOp: k.soort === "uitgesteld" && stand.klaarSinds ? stand.klaarSinds + k.dagen * 864e5 : 0 };
}

/** Wijzigingen tussen de huidige en de nieuwe versie uit versies.json ({ versies: [{ v, datum, wijzigingen: [] }] }); nieuwste eerst */
export function wijzigingenTussen(lijst, van, naar) {
  const a = versieNr(van), b = versieNr(naar), lo = Math.min(a, b), hi = Math.max(a, b);
  return (Array.isArray(lijst?.versies) ? lijst.versies : [])
    .filter(x => Number.isInteger(x?.v) && x.v > lo && x.v <= hi)
    .map(x => ({ v: x.v, datum: typeof x.datum === "string" ? x.datum.slice(0, 10) : "", wijzigingen: (Array.isArray(x.wijzigingen) ? x.wijzigingen : []).filter(w => typeof w === "string").map(w => w.slice(0, 400)).slice(0, 30) }))
    .sort((x, y) => y.v - x.v);
}

// ---------- praten met de service worker ----------
/** Stuurt een bericht naar de actieve service worker en wacht op het antwoord (of null) */
export function vraagSw(bericht, wacht = 5000) {
  const sw = typeof navigator !== "undefined" && navigator.serviceWorker;
  if (!sw) return Promise.resolve(null);
  return sw.ready.then(reg => new Promise(ok => {
    const doel = sw.controller || reg.active; if (!doel) return ok(null);
    const kanaalMc = new MessageChannel(), t = setTimeout(() => ok(null), wacht);
    kanaalMc.port1.onmessage = (e) => { clearTimeout(t); ok(e.data || null); };
    doel.postMessage(bericht, [kanaalMc.port2]);
  })).catch(() => null);
}
export const swStand = () => beheerd ? vraagSw({ soort: "stand" }) : Promise.resolve(null);
/** Laat de service worker kijken of er een nieuwe versie is (installeert hem in een eigen cache; gebruikt hem nog niet) */
export async function zoekUpdate() {
  try { const reg = await navigator.serviceWorker?.getRegistration?.(); await reg?.update(); } catch {}
}
let versiesMemo = null;
export async function leesVersies() {
  if (versiesMemo && Date.now() - versiesMemo.t < 10 * 60e3) return versiesMemo.x;
  try { const r = await fetch("versies.json", { cache: "no-cache" }); const x = r.ok ? await r.json() : null; versiesMemo = { t: Date.now(), x }; return x; }
  catch { return null; }
}

/** app.js vult dit in: herstelpunt + kopie in eigen opslag. Geeft { ok, uitleg } (ok false = niet bijwerken) */
export const updateHaak = { voorBijwerken: async () => ({ ok: true }), toast: () => {} };
export const updateStaat = { stand: null, aanbod: { aanbieden: false }, bezig: false, later: "" };

/** Bijwerken naar de klaarstaande versie: eerst veiligstellen, dan de service worker laten wisselen, dan herladen (op jouw klik) */
export async function bijwerken() {
  const a = updateStaat.aanbod; if (!a?.aanbieden || updateStaat.bezig) return false;
  updateStaat.bezig = true; toonBalk();
  try {
    const voor = await updateHaak.voorBijwerken(a.naar, updateStaat.stand?.gekozen);
    if (!voor?.ok) { updateHaak.toast(voor?.uitleg || "Bijwerken gestopt"); return false; }
    const r = await vraagSw({ soort: "kies", cache: a.naar });
    if (!r?.ok) { updateHaak.toast("Bijwerken lukte niet: de nieuwe versie staat nog niet compleet op dit apparaat. Probeer het straks opnieuw."); return false; }
    location.reload();   // jouw klik: de pagina opnieuw laden in de nieuwe versie
    return true;
  } finally { updateStaat.bezig = false; toonBalk(); }
}

// ---------- de balk ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function wijzigingenHtml(w) {
  if (!w.length) return `<p class="hint">Geen lijst met wijzigingen gevonden.</p>`;
  return w.map(x => `<div class="updatev"><b>v${x.v}</b>${x.datum ? ` <small>${esc(x.datum)}</small>` : ""}<ul>${x.wijzigingen.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>`).join("");
}
let balkWijz = null;
export function toonBalk(doc = typeof document !== "undefined" ? document : null) {
  if (!doc?.body) return;
  let b = doc.getElementById("updatebalk");
  const a = updateStaat.aanbod;
  if (!a?.aanbieden || updateStaat.later === a.naar) { b?.remove(); return; }
  if (!b) {
    b = doc.createElement("div"); b.id = "updatebalk"; b.className = "updatebalk"; b.setAttribute("role", "region"); b.setAttribute("aria-label", "Update beschikbaar");
    b.addEventListener("click", (e) => {
      const k = e.target.closest("[data-update]")?.dataset.update; if (!k) return;
      if (k === "bij") bijwerken();
      else if (k === "later") { updateStaat.later = updateStaat.aanbod?.naar || ""; toonBalk(); }
      else if (k === "wat") { const d = b.querySelector(".updatewat"); d.hidden = !d.hidden; }
    });
    const na = doc.querySelector(".omgevingsbalk"); na ? na.after(b) : doc.body.prepend(b);
  }
  const vanzelf = a.vanzelfOp ? ` Na ${new Date(a.vanzelfOp).toLocaleDateString("nl-NL", { day: "numeric", month: "long" })} gebruikt dit apparaat hem vanzelf bij de volgende start.` : "";
  b.innerHTML = `<span class="updatetekst">⬆ <b>Update naar ${esc(kortV(a.naar))} beschikbaar</b> <small>(je gebruikt ${esc(kortV(updateStaat.stand?.gekozen))}).${esc(vanzelf)}</small></span>
    <span class="updateknoppen"><button type="button" class="knop klein" data-update="wat">Wat verandert er?</button>
    <button type="button" class="knop klein prim" data-update="bij" ${updateStaat.bezig ? "disabled" : ""} title="Eerst een herstelpunt van je gegevens, dan de nieuwe versie laden">${updateStaat.bezig ? "Bezig…" : "Bijwerken"}</button>
    <button type="button" class="knop klein" data-update="later">Later</button></span>
    <div class="updatewat" hidden><p class="hint">Vóór het bijwerken maakt Tijdkompas een herstelpunt van je gegevens (en een kopie in je eigen opslag als die aan staat). Terugzetten kan in Instellingen → Updates.</p>${balkWijz ?? "<p class=\"hint\">Wijzigingen laden…</p>"}</div>`;
}

/** Kijkt bij de service worker (en de server) of er een update klaarstaat; werkt balk en staat bij. Geeft de stand. */
export async function controleerUpdate({ zoek = false } = {}) {
  if (!beheerd) return null;
  if (zoek) { await zoekUpdate(); await new Promise(r => setTimeout(r, 1500)); }
  const st = await swStand(); if (!st) return null;
  updateStaat.stand = st;
  const nieuw = aanbod(st);
  if (nieuw.naar !== updateStaat.aanbod?.naar) balkWijz = null;
  updateStaat.aanbod = nieuw;
  if (nieuw.aanbieden && balkWijz === null) leesVersies().then(x => { balkWijz = wijzigingenHtml(wijzigingenTussen(x, st.gekozen, nieuw.naar)); toonBalk(); });
  toonBalk();
  return st;
}
