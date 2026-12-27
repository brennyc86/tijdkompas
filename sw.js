// Tijdkompas service worker: netwerk eerst, cache als terugval (offline bruikbaar)
const CACHE = "tijdkompas-v253";
const SCHIL = ["./", "index.html", "style.css", "js/app.js", "js/data.js", "js/plan.js", "js/koppeling.js", "js/sync.js", "js/takensync.js", "js/cloud.js", "js/schijf.js", "js/emoji.js", "js/ailogo.js", "js/config.js", "js/veilig.js", "js/boodschappen.js", "js/prijzen.js", "js/route.js", "js/adres.js", "js/kader.js", "js/bestanden.js", "js/testlink.js", "js/promoten.js", "js/bekijk.js", "js/spraak.js", "js/aanhaak.js", "js/aiplan.js", "js/voortgang.js", "js/rechts.js", "js/toestemming.js", "js/welkom.js", "js/overzetten.js", "js/omgeving.js", "js/schil.js", "js/schillijst.js", "js/bus.js", "js/kluis.js", "js/update.js", "js/geheimen.js", "js/profiel.js", "js/mapbron.js", "js/volledig.js", "js/verhuis.js", "bekijk.html", "ai-verklaring.html", "js/vendor/msal-browser-3.28.1.min.js", "auth.html", "icon.svg", "manifest.webmanifest", "manifest-test.webmanifest", "manifest-testbv.webmanifest"];
// v210 updatekanaal per omgeving: moet gelijk zijn aan beleid.update in js/omgeving.js (tests/update.mjs controleert dat).
// auto = zoals altijd (netwerk eerst, nieuwe versie meteen); handmatig / pin:vNNN / uitgesteld:Nd = de app blijft op de gekozen
// versie (uit de cache van die versie) tot je in de app op Bijwerken klikt (uitgesteld: of na N dagen, bij de volgende start).
const UPDATE = { "testbv.tijdkompas.nl": "handmatig" };
const KANAAL = UPDATE[self.location.hostname] || "auto";
const BEHEERD = KANAAL !== "auto";
const KEUZE = "tijdkompas-kanaal", KEUZE_URL = "/__tijdkompas-kanaal.json";   // eigen cache met de keuze (alleen deze service worker schrijft hem)
const leesKeuze = () => caches.open(KEUZE).then(c => c.match(KEUZE_URL)).then(r => r ? r.json() : null).catch(() => null);
const zetKeuze = (k) => caches.open(KEUZE).then(c => c.put(KEUZE_URL, new Response(JSON.stringify(k), { headers: { "content-type": "application/json" } })));
const isVersie = (n) => /^tijdkompas-v\d+$/.test(n);
const nr = (n) => +(String(n).match(/v(\d+)$/) || [0, 0])[1];
// Is de cache van een versie compleet genoeg om de app uit te draaien?
const compleet = (naam) => caches.has(naam).then(h => h && caches.open(naam).then(c => Promise.all(["index.html", "js/app.js", "js/data.js"].map(u => c.match(u, { ignoreSearch: true }))).then(x => x.every(Boolean))));
async function keuze() {
  let k = await leesKeuze();
  if (!k || !k.gekozen) { k = { gekozen: CACHE, vorige: "", klaar: {} }; }   // eerste beheerde service worker: deze versie
  k.klaar ||= {};
  if (k.gekozen !== CACHE && !(await compleet(k.gekozen))) { k.vorige = k.gekozen; k.gekozen = CACHE; k.weg = true; }   // gekozen versie kwijt (cache opgeruimd door de browser)
  return k;
}
self.addEventListener("install", e => {
  // beheerd: rechtstreeks van de server (niet uit de browsercache), zodat de versie niet half oud, half nieuw wordt
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BEHEERD ? SCHIL.map(u => new Request(u, { cache: "reload" })) : SCHIL)).then(async () => {
    if (!BEHEERD) return;
    const k = await keuze(); k.klaar[CACHE] ||= Date.now(); await zetKeuze(k);
  }));
  // Altijd meteen actief: de service worker zelf is klein en achterwaarts verenigbaar. Wélke versie van de app je krijgt,
  // bepaalt bij een beheerd kanaal de keuze hierboven, niet de levenscyclus van de service worker.
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    let houd = [CACHE];
    if (BEHEERD) { const k = await keuze(); await zetKeuze(k); houd = [CACHE, k.gekozen, k.vorige]; }
    const namen = await caches.keys();
    await Promise.all(namen.filter(x => x !== KEUZE && !houd.includes(x)).map(x => caches.delete(x)));
  })());
  self.clients.claim();
});
// Berichten van de app: stand opvragen en (na Bijwerken) een andere versie kiezen
self.addEventListener("message", e => {
  const m = e.data || {}, poort = e.ports && e.ports[0], antw = (x) => poort ? poort.postMessage(x) : e.source?.postMessage?.(x);
  if (m.soort === "stand") e.waitUntil((async () => {
    const k = BEHEERD ? await keuze() : { gekozen: CACHE, klaar: {} };
    antw({ soort: "stand", kanaal: KANAAL, gekozen: k.gekozen, vorige: k.vorige || "", nieuwste: CACHE, klaar: !BEHEERD || !!k.klaar[CACHE], klaarSinds: k.klaar[CACHE] || 0, weg: !!k.weg });
  })());
  else if (m.soort === "kies") e.waitUntil((async () => {
    if (!BEHEERD || !isVersie(m.cache) || !(await compleet(m.cache))) return antw({ soort: "kies", ok: false });
    const k = await keuze();
    if (k.gekozen !== m.cache) { k.vorige = k.gekozen; k.gekozen = m.cache; }
    delete k.weg; await zetKeuze(k);
    antw({ soort: "kies", ok: true, gekozen: k.gekozen });
  })());
});
// Hoort dit verzoek bij de app zelf (de bestanden van de versie)?
const SCHILPADEN = new Set(SCHIL.map(p => new URL(p, self.registration.scope).pathname));
const vanDeApp = (req) => req.mode === "navigate" || SCHILPADEN.has(new URL(req.url).pathname);
// Uitgesteld: een versie die al N dagen klaarstaat wordt de gekozen versie bij de volgende start (geen ander venster open)
async function uitgesteldBijwerken(k) {
  const m = KANAAL.match(/^uitgesteld:(\d+)d$/); if (!m || k.gekozen === CACHE || !k.klaar[CACHE]) return k;
  if (Date.now() - k.klaar[CACHE] < +m[1] * 864e5) return k;
  if ((await self.clients.matchAll({ type: "window" })).length) return k;
  k.vorige = k.gekozen; k.gekozen = CACHE; await zetKeuze(k); return k;
}
async function uitGekozen(e) {
  let k = await keuze();
  if (e.request.mode === "navigate") k = await uitgesteldBijwerken(k);
  const c = await caches.open(k.gekozen);
  const r = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === "navigate" ? await c.match("index.html") : null);
  // Niet in de cache van de gekozen versie: van de server, maar niet bewaren (anders raken versies door elkaar)
  return r || fetch(e.request);
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (BEHEERD && vanDeApp(e.request)) { e.respondWith(uitGekozen(e).catch(() => caches.match(e.request, { ignoreSearch: true }))); return; }
  // altijd bij de server navragen (niet de 10 minuten browsercache van GitHub Pages), zodat een update meteen zichtbaar is
  const vers = e.request.mode === "navigate" ? fetch(e.request.url, { cache: "no-cache" }) : fetch(new Request(e.request, { cache: "no-cache" }));
  // Alleen geslaagde antwoorden van de eigen site bewaren: nooit een foutpagina (404/500) of doorverwijzing in de cache,
  // en bij een fout van de server liever de laatst goede versie tonen.
  e.respondWith(vers.then(r => {
    if (r.ok && r.type === "basic" && !r.redirected) { const kopie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, kopie)); return r; }
    return caches.match(e.request, { ignoreSearch: true }).then(oud => oud || r);
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
