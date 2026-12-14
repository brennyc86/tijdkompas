// Tijdkompas — omgevingen (v192, fase O1 uit het ontwerp 'Omgevingen en beheer'). Eén codebasis, per adres een omgeving:
//   live    tijdkompas.nl, www.tijdkompas.nl, brennyc86.github.io (en elk onbekend adres, zodat er niets verandert)
//   test    test.tijdkompas.nl    — nieuwe versies eerst hier (tak `test`, op Brendans server); na 🚀 naar live
//   testbv  testbv.tijdkompas.nl  — test van de bedrijfsversie; voorlopig dezelfde backend als live, vlag `bedrijf` voor later
// Elke omgeving is een eigen herkomst (origin), dus de opslag in de browser is vanzelf gescheiden.
// Bij test/testbv: een duidelijke balk bovenin ("TEST" / "TEST BV", eigen kleur), de naam in de titel en in het app-manifest.
// Verder verandert er niets aan het gedrag. Wordt als eerste geïmporteerd (na kader.js) door app.js en bekijk.js.

export const OMGEVINGEN = {
  live:   { id: "live",   label: "",        naam: "Tijdkompas",         kleur: "",        bedrijf: false, uitleg: "", beleid: { kluisEigenOpslag: true, koppelenAlleenBeheerder: false, update: "auto", bestandenAlleenMap: false } },
  test:   { id: "test",   label: "TEST",    naam: "Tijdkompas TEST",    kleur: "#c0392b", bedrijf: false,
            uitleg: "Testomgeving: nieuwe versies vóórdat ze live gaan. Je gegevens hier staan los van tijdkompas.nl op dit apparaat.",
            // v224 bestandenAlleenMap: bestanden bij taken alleen uit je eigen map lezen en openen (js/bestanden.js, alleenUitMap);
            // de kopie bij Tijdkompas (Workers KV) alleen nog om naar je map te kopiëren. Live pas aan na Brendans test (zie AGENTS.md).
            beleid: { kluisEigenOpslag: true, koppelenAlleenBeheerder: false, update: "auto", bestandenAlleenMap: true } },
  testbv: { id: "testbv", label: "TEST BV", naam: "Tijdkompas TEST BV", kleur: "#6c3fa0", bedrijf: true,
            uitleg: "Testomgeving van de bedrijfsversie. Je gegevens hier staan los van tijdkompas.nl op dit apparaat.",
            // v201 beleid (beheerde omgeving): geheimen nooit in een privé-Drive; AI-koppelingen kent de beheerder toe (komt met de
            // kantoor-backend, O2/O3). Tot die tijd staan beide hier uit.
            // v210 update: "auto" | "handmatig" | "pin:vNNN" | "uitgesteld:7d" (js/update.js). testbv als demo op handmatig:
            // een nieuwe versie wordt pas gebruikt na Bijwerken in de app (met herstelpunt vooraf). Zelfde waarde in UPDATE in sw.js.
            beleid: { kluisEigenOpslag: false, eigenOpslag: false, koppelenAlleenBeheerder: true, update: "handmatig", bestandenAlleenMap: false } },
};
/** Welke omgeving hoort bij dit adres? (hostname zonder poort) */
export function omgevingVan(host) {
  const h = String(host || "").toLowerCase().replace(/\.$/, "");
  if (h === "test.tijdkompas.nl") return OMGEVINGEN.test;
  if (h === "testbv.tijdkompas.nl") return OMGEVINGEN.testbv;
  return OMGEVINGEN.live;
}
export const omgeving = omgevingVan(typeof location !== "undefined" ? location.hostname : "");
export const isTest = omgeving.id !== "live";
/** v201: beleid van deze omgeving (zie OMGEVINGEN): waar geheimen mogen staan en wie AI-koppelingen maakt */
export const beleid = omgeving.beleid || OMGEVINGEN.live.beleid;
export const BEHEERDER_UITLEG = "In deze beheerde omgeving regelt de beheerder dit (koppelingen, tokens en sleutels). Vraag het aan je beheerder.";
/** Achtervoegsel voor de titel: "" op live, " · TEST" op test */
export const titelSuffix = omgeving.label ? ` · ${omgeving.label}` : "";

/** Balk, titel en manifest voor deze omgeving (doet niets op live) */
export function toonOmgeving(doc = typeof document !== "undefined" ? document : null, o = omgeving) {
  if (!doc || !o.label) return;
  doc.documentElement.dataset.omgeving = o.id;
  if (!doc.title.includes(" · " + o.label)) doc.title = (doc.title || "Tijdkompas") + " · " + o.label;
  if (!doc.querySelector(".omgevingsbalk")) {
    const b = doc.createElement("div");
    b.className = "omgevingsbalk"; b.setAttribute("role", "note"); b.title = o.uitleg;
    b.style.background = o.kleur;
    const k = doc.createElement("b"); k.textContent = o.label;
    b.append(k, " " + o.uitleg);
    doc.body.prepend(b);
  }
  const m = doc.querySelector('link[rel="manifest"]');
  if (m) m.setAttribute("href", `manifest-${o.id}.webmanifest`);
  const t = doc.querySelector('meta[name="theme-color"]');
  if (t) t.setAttribute("content", o.kleur);
}
if (typeof document !== "undefined" && document.body) toonOmgeving();
