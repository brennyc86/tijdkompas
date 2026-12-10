// Tijdkompas — test v192: omgeving per adres (js/omgeving.js). Draait in Actions (linkedom, geen browser).
//  - tijdkompas.nl, www, brennyc86.github.io en onbekende adressen = live: geen balk, titel en manifest ongewijzigd
//  - test.tijdkompas.nl = TEST, testbv.tijdkompas.nl = TEST BV (bedrijf: true): balk bovenin, titel, manifest, themakleur
//  - lijkende adressen (test.tijdkompas.nl.boos.example, nep-test.tijdkompas.nl) zijn géén testomgeving
//  - de manifesten bestaan en zijn geldige JSON met de juiste naam
import { parseHTML } from "linkedom";
import fs from "fs";
const ROOT = new URL("..", import.meta.url).pathname;
const fouten = [], fout = (t) => fouten.push(t);
const O = await import(ROOT + "js/omgeving.js");   // zonder document/location: doet niets (live)

if (O.omgeving.id !== "live" || O.isTest || O.titelSuffix !== "") fout("zonder adres niet 'live'");
const verwacht = {
  "tijdkompas.nl": "live", "www.tijdkompas.nl": "live", "brennyc86.github.io": "live", "localhost": "live", "tk.test": "live", "": "live",
  "test.tijdkompas.nl": "test", "TEST.Tijdkompas.NL": "test", "test.tijdkompas.nl.": "test", "testbv.tijdkompas.nl": "testbv",
  "test.tijdkompas.nl.boos.example": "live", "nep-test.tijdkompas.nl": "live", "testbv.tijdkompas.nl.example.com": "live", "xtest.tijdkompas.nl": "live",
};
for (const [h, id] of Object.entries(verwacht)) if (O.omgevingVan(h).id !== id) fout(`${h || "(leeg)"}: ${O.omgevingVan(h).id} i.p.v. ${id}`);
if (!O.omgevingVan("testbv.tijdkompas.nl").bedrijf || O.omgevingVan("test.tijdkompas.nl").bedrijf || O.omgevingVan("tijdkompas.nl").bedrijf) fout("vlag bedrijf klopt niet");

const html = fs.readFileSync(ROOT + "index.html", "utf8");
for (const [id, label] of [["live", ""], ["test", "TEST"], ["testbv", "TEST BV"]]) {
  const { document } = parseHTML(html);
  O.toonOmgeving(document, O.OMGEVINGEN[id]);
  O.toonOmgeving(document, O.OMGEVINGEN[id]);   // twee keer: niet dubbel
  const balk = document.querySelectorAll(".omgevingsbalk"), man = document.querySelector('link[rel="manifest"]').getAttribute("href");
  if (id === "live") {
    if (balk.length || document.title !== "Tijdkompas" || man !== "manifest.webmanifest" || document.documentElement.dataset.omgeving) fout("live: toch een balk, andere titel of ander manifest");
    continue;
  }
  if (balk.length !== 1 || balk[0].querySelector("b")?.textContent !== label || document.body.firstElementChild !== balk[0]) fout(`${id}: geen (enkele) balk '${label}' bovenaan`);
  if (document.title !== `Tijdkompas · ${label}`) fout(`${id}: titel "${document.title}"`);
  if (man !== `manifest-${id}.webmanifest`) fout(`${id}: manifest ${man}`);
  if (document.querySelector('meta[name="theme-color"]').getAttribute("content") !== O.OMGEVINGEN[id].kleur) fout(`${id}: themakleur niet aangepast`);
  if (document.documentElement.dataset.omgeving !== id) fout(`${id}: data-omgeving ontbreekt`);
  const m = JSON.parse(fs.readFileSync(ROOT + `manifest-${id}.webmanifest`, "utf8"));
  if (m.name !== O.OMGEVINGEN[id].naam || m.start_url !== "./" || m.theme_color !== O.OMGEVINGEN[id].kleur) fout(`${id}: manifest-inhoud klopt niet`);
}
// de service worker bewaart de nieuwe bestanden voor offline gebruik
const sw = fs.readFileSync(ROOT + "sw.js", "utf8");
for (const b of ["js/omgeving.js", "manifest-test.webmanifest", "manifest-testbv.webmanifest"]) if (!sw.includes(`"${b}"`)) fout(`sw.js: ${b} niet in de cache`);
// app.js en bekijk.js laden de omgeving direct na kader.js
for (const f of ["app.js", "bekijk.js"]) if (!/import "\.\/kader\.js";[^\n]*\nimport [^\n]*"\.\/omgeving\.js";/.test(fs.readFileSync(ROOT + "js/" + f, "utf8"))) fout(`${f}: omgeving.js niet direct na kader.js`);

if (fouten.length) { console.log("✗ omgeving-test MISLUKT:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("✓ omgeving-test geslaagd");
