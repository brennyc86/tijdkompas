// Tijdkompas — test v210: updatekanaal per omgeving (js/update.js + sw.js).
//  U1 kanaal lezen: auto / handmatig / pin:vNNN / uitgesteld:Nd, onbekend → auto
//  U2 omgeving.js en sw.js hebben hetzelfde kanaal per adres (live/test auto, testbv handmatig)
//  U3 versies.json: geldig, een regel voor de versie in sw.js, nieuwste eerst; wijzigingen tussen twee versies; ontsmet in de balk
//  U4 service worker nagebootst (Cache Storage, server, klok):
//     - handmatig: de app blijft op de gekozen versie, ook als de server en de service worker al verder zijn; de nieuwe versie
//       staat klaar in een eigen cache; pas na 'kies' wordt hij gebruikt; de vorige versie blijft bewaard, oudere gaan weg
//     - kies een onbekende/halve versie → geweigerd; gekozen cache door de browser opgeruimd → de nieuwste
//     - pin: alleen de vastgezette versie wordt aangeboden
//     - uitgesteld: pas na N dagen, en alleen bij een nieuwe start (geen ander venster open)
//     - auto (live): zoals altijd: netwerk eerst, nieuwe versie meteen
// Draai met:  cd tests && node update.mjs
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + "/";
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);
const U = await import(ROOT + "js/update.js");
const { OMGEVINGEN, omgevingVan } = await import(ROOT + "js/omgeving.js");

// ---------- U1 ----------
const k = (s) => JSON.stringify(U.leesKanaal(s));
const verwacht = { "auto": { soort: "auto" }, "handmatig": { soort: "handmatig" }, "pin:v209": { soort: "pin", pin: 209 }, "pin:212": { soort: "pin", pin: 212 },
  "uitgesteld:7d": { soort: "uitgesteld", dagen: 7 }, "": { soort: "auto" }, "uitgesteld:0d": { soort: "auto" }, "pin:vx": { soort: "auto" }, "raar": { soort: "auto" }, "HANDMATIG": { soort: "handmatig" } };
let u1 = true;
for (const [s, v] of Object.entries(verwacht)) if (k(s) !== JSON.stringify(v)) { u1 = false; fout(`leesKanaal(${JSON.stringify(s)}) = ${k(s)}, verwacht ${JSON.stringify(v)}`); }
if (u1) ok("kanaal lezen: auto, handmatig, pin:vNNN, uitgesteld:Nd; onbekend → auto");
if (U.versieNr("tijdkompas-v210") !== 210 || U.versieNr("v7") !== 7 || U.versieNr("") !== 0 || U.kortV("tijdkompas-v210") !== "v210") fout("versieNr/kortV");

// ---------- U2 ----------
const swBron = fs.readFileSync(ROOT + "sw.js", "utf8");
const UPDATE = Function(`return ${swBron.match(/const UPDATE = (\{[^}]*\});/)[1]}`)();
let u2 = true;
for (const host of ["tijdkompas.nl", "www.tijdkompas.nl", "brennyc86.github.io", "test.tijdkompas.nl", "testbv.tijdkompas.nl", "localhost"]) {
  const inOmg = omgevingVan(host).beleid.update || "auto", inSw = UPDATE[host] || "auto";
  if (inOmg !== inSw) { u2 = false; fout(`${host}: omgeving.js zegt ${inOmg}, sw.js zegt ${inSw}`); }
}
if (OMGEVINGEN.live.beleid.update !== "auto" || OMGEVINGEN.test.beleid.update !== "auto" || OMGEVINGEN.testbv.beleid.update !== "handmatig") { u2 = false; fout("verwacht: live en test auto, testbv handmatig"); }
for (const [h, w] of Object.entries(UPDATE)) if (U.leesKanaal(w).soort === "auto" && w !== "auto") { u2 = false; fout(`sw.js: onleesbaar kanaal ${w} voor ${h}`); }
if (u2) ok("omgeving.js en sw.js: zelfde kanaal per adres (live/test automatisch, testbv handmatig)");
if (!swBron.includes('"js/update.js"')) fout("sw.js: js/update.js niet in de schil");

// ---------- U3 ----------
const CACHE = swBron.match(/const CACHE = "(tijdkompas-v\d+)"/)[1], NU = U.versieNr(CACHE);
let versies;
try { versies = JSON.parse(fs.readFileSync(ROOT + "versies.json", "utf8")); } catch (e) { fout("versies.json onleesbaar: " + e.message); }
if (versies) {
  const l = versies.versies || [];
  if (!l.some(x => x.v === NU)) fout(`versies.json: geen regel voor v${NU} (de versie in sw.js); zet bij elke nieuwe versie de wijzigingen erin`);
  else if (l[0].v !== NU) fout("versies.json: de nieuwste versie staat niet bovenaan");
  else if (l.some((x, i) => i && x.v >= l[i - 1].v)) fout("versies.json: niet aflopend of dubbel");
  else if (l.some(x => !Array.isArray(x.wijzigingen) || !x.wijzigingen.length || x.wijzigingen.some(w => typeof w !== "string" || !w.trim()) || !/^\d{4}-\d{2}-\d{2}$/.test(x.datum || ""))) fout("versies.json: elke versie een datum en minstens één wijziging (tekst)");
  else ok(`versies.json: v${NU} bovenaan, aflopend, met datum en wijzigingen`);
}
const w = U.wijzigingenTussen({ versies: [{ v: 212, datum: "2026-12-20", wijzigingen: ["c"] }, { v: 211, wijzigingen: ["b", 5] }, { v: 210, wijzigingen: ["a"] }, { v: "x" }] }, "tijdkompas-v210", "tijdkompas-v212");
if (JSON.stringify(w.map(x => [x.v, x.wijzigingen])) !== '[[212,["c"]],[211,["b"]]]') fout("wijzigingenTussen: " + JSON.stringify(w));
else ok("wijzigingen tussen twee versies (nieuwste eerst, alleen tekst)");
const html = U.wijzigingenHtml([{ v: 211, datum: "<b>", wijzigingen: ['<img src=x onerror=alert(1)>'] }]);
if (/<img|<small><b>/.test(html) || !html.includes("&lt;b&gt;")) fout("wijzigingenHtml ontsmet niet: " + html); else ok("wijzigingen in de balk ontsmet");

// ---------- U4: service worker nagebootst ----------
const server = new Map(), caches = new Map();
let klok = Date.parse("2026-12-12T10:00:00Z"), vensters = [];
const zetServer = (v) => { for (const p of ["/", "/index.html", "/js/app.js", "/js/data.js"]) server.set(p, `${p} ${v}`); };
const sleutel = (u, ignoreSearch) => { const x = new URL(typeof u === "string" ? u : u.url, "https://x/"); return x.pathname + (ignoreSearch ? "" : x.search); };
function maakCache() {
  const m = new Map();
  return { m,
    match: async (req, o = {}) => { const k = sleutel(req, o.ignoreSearch); for (const [kk, v] of m) if ((o.ignoreSearch ? kk.split("?")[0] : kk) === k) return new Response(v.body, { headers: v.headers }); return undefined; },
    put: async (req, r) => { m.set(sleutel(req), { body: await r.text(), headers: Object.fromEntries(r.headers) }); },
    addAll: async (lijst) => { for (const u of lijst) { const r = await netwerk(u); if (!r.ok) throw new TypeError("addAll: " + r.status); m.set(sleutel(u), { body: await r.text(), headers: {} }); } },
  };
}
const CS = {
  open: async (n) => { if (!caches.has(n)) caches.set(n, maakCache()); return caches.get(n); },
  has: async (n) => caches.has(n), keys: async () => [...caches.keys()], delete: async (n) => caches.delete(n),
  match: async (req, o) => { for (const c of caches.values()) { const r = await c.match(req, o); if (r) return r; } },
};
let netTeller = 0;
async function netwerk(u) {
  netTeller++;
  const p = new URL(typeof u === "string" ? u : u.url, "https://x/").pathname;
  const r = server.has(p) ? new Response(server.get(p), { status: 200 }) : new Response("", { status: 404 });
  return Object.defineProperty(r, "type", { value: "basic" });   // zoals een antwoord van de eigen site
}
function laadSw(host, versie, extraKanaal = "") {
  let bron = swBron.replace(/const CACHE = "tijdkompas-v\d+"/, `const CACHE = "tijdkompas-v${versie}"`);
  if (extraKanaal) bron = bron.replace("const UPDATE = {", `const UPDATE = { ${JSON.stringify(host)}: ${JSON.stringify(extraKanaal)},`);
  const luister = {}, st = { skip: 0 };
  const base = `https://${host}/`;
  class R extends Request { constructor(u, o) { super(typeof u === "string" ? new URL(u, base).href : u, o); } }
  const self = { location: new URL(base + "sw.js"), registration: { scope: base }, skipWaiting() { st.skip++; },
    clients: { claim() {}, matchAll: async () => vensters }, addEventListener: (t, f) => { luister[t] = f; } };
  const ctx = { self, caches: CS, fetch: (r) => netwerk(r), Request: R, Response, URL, location: self.location, Promise, Set, Map, JSON, Object, Array, String, Number, setTimeout, console,
    Date: class extends Date { static now() { return klok; } } };
  vm.runInNewContext(bron, ctx);
  const event = async (soort, extra = {}) => {
    const wachten = []; let antwoord;
    const e = { ...extra, waitUntil: (p) => wachten.push(p), respondWith: (p) => { antwoord = p; } };
    luister[soort](e); await Promise.all(wachten); return antwoord ? await antwoord : undefined;
  };
  return {
    st, installeer: async () => { await event("install"); await event("activate"); },
    haal: async (pad, navigate = false) => { const r = await event("fetch", { request: navigate ? { url: base + pad.replace(/^\//, ""), method: "GET", mode: "navigate" } : new R(pad) }); return r ? r.text() : "(niet onderschept)"; },
    bericht: (m) => new Promise(okk => { event("message", { data: m, ports: [{ postMessage: okk }] }); }),
  };
}
const SCHIL = JSON.parse(swBron.match(/const SCHIL = (\[[^\]]*\]);/)[1]);
const serverVersie = (v) => { server.clear(); server.set("*", "v" + v); zetServer("v" + v); for (const p of SCHIL) { const pad = "/" + p.replace(/^\.\//, ""); if (!server.has(pad)) server.set(pad, `${pad} v${v}`); } };

// handmatig (testbv)
const BV = "testbv.tijdkompas.nl";
serverVersie(210); caches.clear();
const A = laadSw(BV, 210); await A.installeer();
let s = await A.bericht({ soort: "stand" });
if (s.kanaal !== "handmatig" || s.gekozen !== "tijdkompas-v210" || s.nieuwste !== "tijdkompas-v210") fout("eerste beheerde service worker kiest zichzelf niet: " + JSON.stringify(s));
if (!A.st.skip) fout("service worker wacht (geen skipWaiting): dan krijgt het oude tabblad hem nooit");
if (await A.haal("/", true) !== "/ v210" || await A.haal("js/app.js") !== "/js/app.js v210") fout("handmatig: v210 niet uit de cache");
serverVersie(211);
netTeller = 0;
if (await A.haal("js/app.js?x=1") !== "/js/app.js v210" || await A.haal("/", true) !== "/ v210") fout("handmatig: nieuwe versie op de server wordt al gebruikt zonder Bijwerken");
else if (netTeller) fout("handmatig: app-bestanden toch van het netwerk gehaald");
else ok("handmatig: server staat op v211, de app blijft v210 (uit de cache, zonder netwerk)");
const B = laadSw(BV, 211); await B.installeer();
s = await B.bericht({ soort: "stand" });
if (s.gekozen !== "tijdkompas-v210" || s.nieuwste !== "tijdkompas-v211" || !s.klaar) fout("na installeren v211: verkeerde stand " + JSON.stringify(s));
else if (await B.haal("js/app.js") !== "/js/app.js v210" || await B.haal("index.html") !== "/index.html v210") fout("nieuwe service worker gebruikt v211 al zonder Bijwerken");
else ok("nieuwe service worker v211 actief en klaar, de app blijft v210 tot Bijwerken");
const a = U.aanbod(s, U.leesKanaal("handmatig"));
if (!a.aanbieden || a.naar !== "tijdkompas-v211") fout("handmatig: v211 niet aangeboden " + JSON.stringify(a)); else ok("handmatig: 'Update naar v211 beschikbaar'");
if (U.aanbod(s, U.leesKanaal("auto")).aanbieden) fout("auto: aanbod (hoort niet: auto neemt hem meteen)");
if (!U.aanbod(s, U.leesKanaal("pin:v211")).aanbieden || U.aanbod(s, U.leesKanaal("pin:v212")).aanbieden || U.aanbod(s, U.leesKanaal("pin:v210")).aanbieden) fout("pin: verkeerd aanbod");
else ok("pin:vNNN: alleen de vastgezette versie wordt aangeboden");
if (U.aanbod({ ...s, klaar: false }, U.leesKanaal("handmatig")).aanbieden) fout("aanbod terwijl de nieuwe versie nog niet compleet klaarstaat");
// kiezen
if ((await B.bericht({ soort: "kies", cache: "tijdkompas-v999" })).ok) fout("kies onbekende versie niet geweigerd");
caches.set("tijdkompas-v300", maakCache());
if ((await B.bericht({ soort: "kies", cache: "tijdkompas-v300" })).ok) fout("kies halve versie (lege cache) niet geweigerd");
caches.delete("tijdkompas-v300");
if ((await B.bericht({ soort: "kies", cache: "../iets" })).ok) fout("kies vreemde naam niet geweigerd");
const r = await B.bericht({ soort: "kies", cache: "tijdkompas-v211" });
if (!r.ok || await B.haal("js/app.js") !== "/js/app.js v211" || await B.haal("/", true) !== "/ v211") fout("na Bijwerken niet op v211: " + JSON.stringify(r));
else ok("Bijwerken: daarna v211; onbekende of halve versie geweigerd");
s = await B.bericht({ soort: "stand" });
if (s.vorige !== "tijdkompas-v210" || !caches.has("tijdkompas-v210")) fout("vorige versie niet bewaard");
serverVersie(212); const C = laadSw(BV, 212); await C.installeer();
if (!caches.has("tijdkompas-v210") || !caches.has("tijdkompas-v211") || !caches.has("tijdkompas-v212")) fout("v212 installeren: gekozen/vorige cache weg " + [...caches.keys()]);
await C.bericht({ soort: "kies", cache: "tijdkompas-v212" });
serverVersie(213); const D = laadSw(BV, 213); await D.installeer();
if (caches.has("tijdkompas-v210") || !caches.has("tijdkompas-v211") || !caches.has("tijdkompas-v212") || !caches.has("tijdkompas-v213")) fout("opruimen: verwacht v211 (vorige), v212 (gekozen), v213 (nieuwste): " + [...caches.keys()]);
else ok("caches: gekozen, vorige en nieuwste blijven; oudere gaan weg");
if (await D.haal("js/app.js") !== "/js/app.js v212") fout("v213 actief: app niet meer op gekozen v212");
caches.delete("tijdkompas-v212");   // de browser ruimde de gekozen versie op
s = await D.bericht({ soort: "stand" });
if (s.gekozen !== "tijdkompas-v213" || !s.weg) fout("gekozen cache weg: niet naar de nieuwste " + JSON.stringify(s));
else ok("gekozen versie door de browser opgeruimd: de nieuwste (met melding)");

// uitgesteld
const UG = "uitgesteld.test";
caches.clear(); serverVersie(220); klok = Date.parse("2026-12-12T10:00:00Z");
const E = laadSw(UG, 220, "uitgesteld:7d"); await E.installeer();
serverVersie(221); const F = laadSw(UG, 221, "uitgesteld:7d"); await F.installeer();
s = await F.bericht({ soort: "stand" });
const au = U.aanbod(s, U.leesKanaal("uitgesteld:7d"));
if (!au.aanbieden || au.vanzelfOp !== klok + 7 * 864e5) fout("uitgesteld: aanbod/datum " + JSON.stringify(au));
vensters = [];
if (await F.haal("/", true) !== "/ v220") fout("uitgesteld: v221 al vóór 7 dagen");
klok += 8 * 864e5; vensters = [{ id: "ander" }];
if (await F.haal("/", true) !== "/ v220") fout("uitgesteld: gewisseld terwijl er nog een venster open is");
vensters = [];
if (await F.haal("js/app.js") !== "/js/app.js v220") fout("uitgesteld: gewisseld bij een los bestand (alleen bij een nieuwe start)");
if (await F.haal("/", true) !== "/ v221" || await F.haal("js/app.js") !== "/js/app.js v221") fout("uitgesteld: na 8 dagen bij een nieuwe start niet op v221");
else ok("uitgesteld:7d: pas na 7 dagen, bij een nieuwe start zonder ander venster");

// auto (live)
caches.clear(); serverVersie(230);
const G = laadSw("tijdkompas.nl", 230); await G.installeer();
serverVersie(231);
const st = await G.bericht({ soort: "stand" });
const gh = await G.haal("js/app.js");
if (gh !== "/js/app.js v231" || !G.st.skip || st.kanaal !== "auto") fout("auto: niet netwerk eerst / geen skipWaiting: " + JSON.stringify([gh, G.st, st]));
else if (caches.has("tijdkompas-kanaal")) fout("auto: keuze-cache aangemaakt (hoort alleen bij een beheerd kanaal)");
else ok("auto (live): zoals altijd netwerk eerst, nieuwe versie meteen, geen keuze-cache");

// Elke module die de app importeert hoort in de schil (anders komt hij bij een beheerd kanaal van de server: versies door elkaar)
const mist = new Set();
for (const f of SCHIL.filter(x => x.startsWith("js/") && x.endsWith(".js") && !x.includes("vendor"))) {
  const bron = fs.readFileSync(ROOT + f, "utf8");
  for (const m of bron.matchAll(/(?:import\s[^"';]*?from\s*|import\s*\(\s*|import\s+)["'](\.\/[^"']+\.js)["']/g)) { const doel = "js/" + m[1].slice(2); if (!SCHIL.includes(doel)) mist.add(`${doel} (in ${f})`); }
}
if (mist.size) fout("sw.js: geïmporteerde modules niet in de schil: " + [...mist].join(", ")); else ok("alle geïmporteerde modules staan in de schil van sw.js (één versie, niets door elkaar)");

// app.js: in het beheerde kanaal nooit herladen zonder klik, en niet 'verouderd'
const app = fs.readFileSync(ROOT + "js/app.js", "utf8");
const blok = app.slice(app.indexOf("if (beheerd) {   // v210: niet herladen"), app.indexOf("toonVersie(); return;\n  }", app.indexOf("if (beheerd) {   // v210: niet herladen")));
if (!blok || /location\.reload|verouderd\s*=/.test(blok)) fout("app.js: versiewacht in het beheerde kanaal herlaadt of zet 'verouderd'");
else ok("app.js: versiewacht in het beheerde kanaal herlaadt niet en zet niets op 'verouderd'");
const upd = fs.readFileSync(ROOT + "js/update.js", "utf8");
if ((upd.match(/location\.reload/g) || []).length !== 1 || !/voorBijwerken[\s\S]{0,400}soort: "kies"[\s\S]{0,300}location\.reload/.test(upd)) fout("update.js: herladen alleen in bijwerken(), ná het veiligstellen en kiezen");
else ok("update.js: herladen alleen na Bijwerken, ná herstelpunt en kiezen");

console.log(fouten.length ? `\n✗ ${fouten.length} fout(en)` : "\n✓ updatekanaal-test geslaagd");
process.exit(fouten.length ? 1 : 0);
