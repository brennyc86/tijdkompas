// Tijdkompas — bekijk-tabblad (bekijk.html?taak=<id>, v166).
// Toont de testomgeving van een AI-taak in een frame, met bovenin de knoppen "Afsluiten, goedkeuren en live zetten" en
// "Terug naar <agent>". Deze pagina maakt zelf géén verbinding met de cloud en schrijft niets in de opslag: twee tabbladen
// die allebei synchroniseren kunnen botsen. De knoppen gaan via een BroadcastChannel (alleen binnen deze site) naar één open
// Tijdkompas-tabblad, dat ze uitvoert met precies dezelfde code als de knoppen in de app (zie "Bekijk-tabblad" in app.js).
import "./kader.js";   // eerst: niet in een frame van een andere site (de knoppen keuren goed)
import { titelSuffix } from "./omgeving.js";   // v192: TEST-balk op test-omgevingen
import { testlinkVan, veiligeTestlink, insluitbaar } from "./testlink.js";
import { spraakKnopBij, spraakStart } from "./spraak.js";
import { veiligeMapLink } from "./veilig.js";   // v216: link naar een bestand in je eigen Drive/OneDrive

const $ = (s) => document.querySelector(s);
const id = new URLSearchParams(location.search).get("taak") || "";
const kanaal = (() => { try { return new BroadcastChannel("tijdkompas-bekijk"); } catch { return null; } })();
const nieuweVraag = () => Math.random().toString(36).slice(2, 12);
let info = null, klaar = false, reageren = false;

function meld(tekst, soort = "") {
  const m = $("#melding"); m.hidden = !tekst; m.className = "bmelding" + (soort ? " " + soort : "");
  m.replaceChildren(); if (!tekst) return;
  m.append(tekst);
  return m;
}
const knop = (label, f) => { const b = document.createElement("button"); b.type = "button"; b.className = "knop klein"; b.textContent = label; b.addEventListener("click", f); return b; };
const link = (label, href) => { const a = document.createElement("a"); a.className = "knop klein"; a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = label; return a; };

/** Welke Tijdkompas-tabbladen zijn er open, en wat weten ze van deze taak? → [{ tab, info, zichtbaar }] */
function zoekTabs(wacht = 500) {
  return new Promise((klaarMet) => {
    if (!kanaal) return klaarMet([]);
    const vraag = nieuweVraag(), uit = [];
    const luister = (e) => { const m = e.data; if (m?.soort === "hier" && m.vraag === vraag && typeof m.tab === "string") uit.push(m); };
    kanaal.addEventListener("message", luister);
    kanaal.postMessage({ soort: "wie", id, vraag });
    setTimeout(() => { kanaal.removeEventListener("message", luister); klaarMet(uit); }, wacht);
  });
}
/** Eén tabblad (dat de taak kent) laten uitvoeren; antwoord { ok, tekst } of null (geen Tijdkompas open / geen antwoord) */
async function doe(actie, tekst = "") {
  const tabs = (await zoekTabs()).filter(t => t.info);
  if (!tabs.length) return null;
  const tab = (tabs.find(t => t.zichtbaar) || tabs[0]).tab, vraag = nieuweVraag();
  return new Promise((klaarMet) => {
    const stop = () => { kanaal.removeEventListener("message", luister); klaarMet(null); };
    // v224: "bezig" = het Tijdkompas-tabblad werkt eraan (bijv. een bestand eerst naar je map kopiëren); dan langer wachten
    const luister = (e) => { const m = e.data; if (m?.vraag !== vraag) return;
      if (m.soort === "bezig") { clearTimeout(h); h = setTimeout(stop, 120e3); return; }
      if (m.soort === "gedaan") { kanaal.removeEventListener("message", luister); clearTimeout(h); klaarMet({ ok: !!m.ok, tekst: String(m.tekst || "") }); } };
    let h = setTimeout(stop, 6000);
    kanaal.addEventListener("message", luister);
    kanaal.postMessage({ soort: "doe", aan: tab, id, vraag, actie, tekst });
  });
}
/** v190: bestand openen; dit tabblad heeft geen inlog, dus het open Tijdkompas-tabblad vraagt de (tijdelijke) link op */
async function bestandOpenen(bid, naam, tonen) {
  const w = tonen ? window.open("", "_blank") : null;
  if (w) try { w.document.title = naam; w.document.body.textContent = `„${naam}” openen…`; } catch {}
  const r = await doe("bestand", bid);
  // v216: of de link naar het bestand in je eigen Google Drive / OneDrive (alleen die diensten)
  const url = r?.ok && (/^https:\/\/[^/]+\/bestand\/[A-Za-z0-9_-]+\/b[a-z0-9]+\?/.test(r.tekst) || veiligeMapLink(r.tekst)) ? r.tekst : "";
  if (!url) { w?.close(); if (!r) geenTijdkompas(); else meld(r.tekst || "Het bestand kon niet worden geopend.", "fout"); return; }
  if (w) { w.opener = null; w.location.replace(url); }
  // v224: een link naar je eigen map (Drive/OneDrive) is geen download: niet dit tabblad erheen sturen, maar een knop om hem te openen
  else if (veiligeMapLink(url)) { const m = meld(`„${naam}” staat in je eigen map. `); m.append(link(/\.google\.com$/.test(new URL(url).hostname) ? "Openen in Google Drive ↗" : "Openen in OneDrive ↗", url)); }
  else { const a = document.createElement("a"); a.href = url; a.rel = "noopener"; a.target = tonen ? "_blank" : ""; document.body.append(a); a.click(); a.remove(); }
}
function geenTijdkompas() {
  const m = meld("Tijdkompas staat niet open in deze browser, dus deze knop kan niets doen. Open Tijdkompas (met dezelfde inlog) en probeer het opnieuw, of keur het daar goed. ", "fout");
  m.append(link("Tijdkompas openen ↗", "./#ai"));
}
/** Zonder open Tijdkompas: de taak uit de lokale opslag lezen (alleen lezen) */
function lokaleInfo() {
  try {
    const d = JSON.parse(localStorage.getItem("tijdkompas_v1") || "null");
    const x = [...(d?.taken || []), ...(d?.projecten || [])].find(y => y?.id === id);
    if (!x?.ai?.aan) return null;
    const naam = (d.aiToegang || []).find(t => t.aid === x.ai.agent)?.naam || "AI";
    return { titel: String(x.titel || "").slice(0, 300), agent: String(naam).slice(0, 60), testlink: testlinkVan(x), klaar: x.status === "klaar",
             beoordelen: x.status !== "klaar" && x.ai.status === "beoordelen", live: true, open: 0, lokaal: true };
  } catch { return null; }
}
function toon() {
  $("#titel").textContent = info.titel || "Bekijken en testen";
  document.title = `${info.titel} — bekijken en testen${titelSuffix}`;
  $("#terugNaam").textContent = `Terug naar ${info.agent || "AI"}`;
  $("#sub").textContent = info.klaar ? "✓ al goedgekeurd" : info.beoordelen ? `AI-agent ${info.agent} is klaar — bekijk en test het hieronder` : info.vraag ? `AI-agent ${info.agent} heeft een vraag — bekijk het hieronder en reageer` : info.bericht ? `Nieuw bericht van AI-agent ${info.agent} — bekijk het hieronder en reageer` : `${info.agent} is hier nog mee bezig (niet ter beoordeling)`;
  // v172: bij een vraag of bericht (niet ter beoordeling): 'Reageren' met de tekst van de agent erbij i.p.v. goedkeuren/terugsturen
  reageren = !info.klaar && !info.beoordelen;
  $("#goed").hidden = reageren;
  if (reageren) {
    for (const n of [...$("#terug").childNodes]) if (n.nodeType === 3) n.remove();   // het pijltje ↩ hoort bij terugsturen
    $("#terug").querySelector(".lang").textContent = `💬 Reageren aan ${info.agent || "AI"}`; $("#terug").querySelector(".kort").textContent = "💬 Reageren";
    $("#terugstuur").textContent = "💬 Versturen";
    $("#terugtekst").placeholder = `Je reactie aan ${info.agent || "AI"}…`;
    const c = $("#terugcitaat"), badge = () => { const b = document.createElement("span"); b.className = "aiv-badge"; b.title = "Geschreven door een AI, niet door een mens"; b.textContent = "AI (KI)"; return b; };
    // v187: alles wat de agent stuurde sinds jouw laatste bericht (licht gescheiden), anders zijn laatste bericht
    const sinds = Array.isArray(info.sinds) ? info.sinds.filter(v => v && (v.tekst || v.bestand)) : [];
    c.textContent = ""; c.hidden = !sinds.length && !info.laatste;
    if (sinds.length) { c.dataset.aiGegenereerd = "ja"; c.dataset.aiNaam = info.agent || "AI"; }
    if (sinds.length) for (const v of sinds) {
      const r = document.createElement("div"); r.className = "bsinds"; r.dataset.aiGegenereerd = "ja"; r.dataset.aiNaam = info.agent || "AI";
      const kop = document.createElement("small"); kop.append(badge(), ` ${info.agent || "AI"} · ${v.wanneer || ""}${v.vraag ? " · ❓ vraag" : ""}`);
      const tk = document.createElement("div");
      if (v.bestand && /^b[a-z0-9]{8,40}$/.test(String(v.bestandId || ""))) {   // v190: klikbaar; het Tijdkompas-tabblad haalt de link op
        const kb = document.createElement("button"); kb.type = "button"; kb.className = "linkknop"; kb.textContent = v.bestand; kb.title = v.bekijkbaar ? "Openen in een nieuw tabblad" : "Downloaden";
        kb.addEventListener("click", () => bestandOpenen(v.bestandId, v.bestand, !!v.bekijkbaar));
        tk.append("📎 ", kb, "  ● nieuw");
      } else tk.textContent = v.bestand ? `📎 ${v.bestand}  ● nieuw` : v.tekst;
      r.append(kop, tk); c.append(r);
    } else if (info.laatste) { c.append(badge(), ` ${info.agent || "AI"}: ${info.laatste}`); c.dataset.aiGegenereerd = "ja"; c.dataset.aiNaam = info.agent || "AI"; }
  }
  if (!info.live) { $("#goed").querySelector(".lang").textContent = "Afsluiten en goedkeuren"; $("#goed").querySelector(".kort").textContent = "Goedkeuren"; }
  $("#goed").disabled = klaar || info.klaar || !info.beoordelen;
  $("#terug").disabled = klaar || info.klaar;
  // v184: half getypt antwoord (bewaard in Tijdkompas) terugzetten en het vak openen
  if (info.concept && !$("#terugtekst").value.trim() && !klaar && !info.klaar) { $("#terugtekst").value = info.concept; $("#terugvak").hidden = false; conceptLabel("✓ concept bewaard"); }
  conceptStaat();
  const url = veiligeTestlink(info.testlink);
  if (!url) { meld("Bij deze taak staat (nog) geen testlink. Vraag de agent om in zijn melding 'Testlink: https://…' te zetten.", "fout"); return; }
  const a = $("#apart"); a.href = url; a.hidden = false;
  const f = $("#kader");
  if (!f.src && !apartGetoond) {
    if (insluitbaar(url)) {
      // Of het in het frame lukt, kan deze pagina niet zien (een andere site is niet uit te lezen). Daarom altijd een duidelijke
      // uitweg, en na 10 s zonder 'load' een melding.
      f.src = url; f.hidden = false;
      const hint = () => { const m = meld("Zie je hieronder een foutmelding, een lege pagina of een inlogscherm? Open de testomgeving dan apart: "); m.append(link("↗ Testomgeving openen in een nieuw tabblad", url)); };
      let geladen = false;
      f.addEventListener("load", () => { geladen = true; if (!klaar && !apartGetoond) hint(); }, { once: true });
      setTimeout(() => { if (!geladen && !klaar) toonApart(url, "De testomgeving laadt hier niet (na 10 seconden nog niets)."); }, 10000);
    } else toonApart(url, "Deze testomgeving laat zich niet in dit tabblad tonen (de site weigert dat of heeft een inlog nodig).");
  }
}
/** Testomgeving kan niet in het frame: grote knop om hem apart te openen; dit tabblad blijft de bediening (knoppen bovenin) */
let apartGetoond = false;
function toonApart(url, waarom) {
  apartGetoond = true;
  $("#sub").textContent = $("#sub").textContent.replace(" — bekijk en test het hieronder", " — open de testomgeving hieronder in een nieuw tabblad").replace(" — bekijk het hieronder en reageer", " — open de testomgeving hieronder in een nieuw tabblad en reageer");
  const f = $("#kader"); f.hidden = true; f.removeAttribute("src");
  const m = meld(waarom + " Open hem in een nieuw tabblad — daar ben je ingelogd en zie je echt wat er gebeurd is. Kom daarna hier (of in Tijdkompas) terug voor de knoppen bovenin. ", "fout");
  const a = link("↗ Testomgeving openen in een nieuw tabblad", url); a.classList.add("prim"); a.id = "apartGroot"; m.append(a);
}
async function start() {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) { $("#sub").textContent = ""; meld("Deze link klopt niet (geen taak).", "fout"); return; }
  const tabs = await zoekTabs(700), metInfo = tabs.find(t => t.info);
  info = metInfo?.info || lokaleInfo();
  if (!info) {
    $("#sub").textContent = "";
    if (tabs.length) meld("Deze taak staat niet (meer) in je Tijdkompas.", "fout");
    else geenTijdkompas();
    return;
  }
  toon();
  if (!metInfo) $("#sub").textContent += " · Tijdkompas staat niet open: open het om goed te keuren";
}

// ---------- v184: concept — wat je typt, bewaart het open Tijdkompas-tabblad (dit tabblad schrijft zelf niets) ----------
// Zolang er tekst staat, kan goedkeuren niet: dan ben je een bericht aan het schrijven en zou je het kwijtraken.
let conceptTimer = null, conceptKlaar = true;
function conceptLabel(tekst) {
  let l = $("#conceptlabel");
  if (!l) { l = document.createElement("small"); l.id = "conceptlabel"; l.className = "hint conceptlabel"; l.setAttribute("aria-live", "polite"); $("#terugtekst").after(l); }
  l.textContent = tekst; l.hidden = !tekst;
}
function conceptStaat() {
  const vol = !!$("#terugtekst").value.trim(), g = $("#goed");
  g.classList.toggle("conceptblok", vol);
  if (vol) g.disabled = true; else if (info) g.disabled = klaar || info.klaar || !info.beoordelen;
  g.title = vol ? "Je bent een bericht aan het schrijven — verstuur het, of maak het vak leeg" : "";
  if (!vol) conceptLabel("");
}
function conceptStuur() {
  clearTimeout(conceptTimer); conceptTimer = null;
  if (conceptKlaar || !kanaal || !info || klaar) return;
  conceptKlaar = true;
  const vraag = nieuweVraag(), tekst = $("#terugtekst").value.slice(0, 4000);
  let ok = false;
  const luister = (e) => { if (e.data?.soort === "conceptok" && e.data.vraag === vraag) { ok = true; if (tekst.trim()) conceptLabel("✓ concept bewaard"); } };
  kanaal.addEventListener("message", luister);
  kanaal.postMessage({ soort: "concept", id, vraag, tekst });
  setTimeout(() => { kanaal.removeEventListener("message", luister); if (!ok && tekst.trim()) conceptLabel("concept niet bewaard: Tijdkompas staat niet open"); }, 1500);
}
$("#terugtekst").addEventListener("input", () => {
  conceptStaat(); conceptKlaar = false;
  if ($("#terugtekst").value.trim()) conceptLabel("concept…");
  clearTimeout(conceptTimer); conceptTimer = setTimeout(conceptStuur, 700);
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") conceptStuur(); });
window.addEventListener("pagehide", conceptStuur);

$("#goed").addEventListener("click", async () => {
  if (!info || klaar) return;
  if ($("#terugtekst").value.trim()) { conceptStaat(); return; }
  if (info.open && !confirm(`Ook de ${info.open} open ${info.open === 1 ? "taak" : "taken"} in dit project ${info.open === 1 ? "wordt" : "worden"} afgevinkt. Doorgaan?`)) return;
  $("#goed").disabled = $("#terug").disabled = true;
  const r = await doe(info.live ? "goedlive" : "goed");
  if (!r) { $("#goed").disabled = $("#terug").disabled = false; geenTijdkompas(); return; }
  if (!r.ok) { $("#goed").disabled = $("#terug").disabled = false; meld(r.tekst || "Dat lukte niet.", "fout"); return; }
  klaar = true; $("#terugvak").hidden = true;
  meld("✓ " + r.tekst + " Dit tabblad gaat dicht…", "goed");
  setTimeout(() => {
    window.close();   // lukt alleen als de browser het toestaat (meestal wel: geopend vanuit Tijdkompas)
    setTimeout(() => { const m = meld("✓ " + r.tekst + " Je kunt dit tabblad sluiten.", "goed"); m.append(" ", knop("Sluiten", () => window.close())); }, 400);
  }, 1200);
});
$("#terug").addEventListener("click", () => {
  if (!info || klaar) return;
  const v = $("#terugvak"); v.hidden = !v.hidden;
  if (!v.hidden) $("#terugtekst").focus();
});
$("#terugweg").addEventListener("click", () => { $("#terugvak").hidden = true; });
$("#terugvak").addEventListener("submit", async (e) => {
  e.preventDefault();
  const tekst = $("#terugtekst").value.trim();
  if (!tekst) { $("#terugtekst").focus(); return; }
  const sb = e.submitter || $("#terugvak button[type=submit]"); sb.disabled = true;
  const r = await doe(reageren ? "reageer" : "terug", tekst);
  sb.disabled = false;
  if (!r) { geenTijdkompas(); return; }
  if (!r.ok) { meld(r.tekst || "Dat lukte niet.", "fout"); return; }
  klaar = true; $("#terugvak").hidden = true; $("#goed").disabled = $("#terug").disabled = true;
  const m = meld((reageren ? "💬 " : "↩ ") + r.tekst + " ", "goed"); m.append(knop("Tabblad sluiten", () => window.close()));
});
spraakKnopBij($("#terugtekst")); spraakStart();   // 🎤 inspreken bij het terugstuurbericht (v167)
start();
