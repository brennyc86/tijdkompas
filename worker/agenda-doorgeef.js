// Tijdkompas — doorgeefluik voor gepubliceerde agenda-links (.ics), als Cloudflare Worker (gratis, zonder kaart).
// Een browser mag een Outlook-agendalink niet zelf ophalen (CORS); dit doorgeefluik haalt hem op en geeft hem door
// aan Tijdkompas. Het slaat niets op (ook niet tijdelijk in een cache) en geeft alleen agenda-adressen van bekende
// agendadiensten door, en alleen aan Tijdkompas zelf.
// En: /ai/<sleutel> — AI-toegang: een AI leest daar de taken die je met hem deelt (GET) en meldt wat hij deed (POST).
// Daarnaast: /feed/<sleutel>.ics — je abonneer-link (ingeplande blokken, allemaal op "vrij") voor bijv. Outlook of Copilot.
// Die haalt het doorgeefluik uit Firestore (feeds/<sleutel>, alleen te lezen met die sleutel) en geeft hem door als agenda.
const TOEGESTAAN = [/^outlook\.live\.com$/, /^outlook\.office365\.com$/, /^outlook\.office\.com$/, /(^|\.)calendar\.google\.com$/, /(^|\.)icloud\.com$/];
const HERKOMST = ["https://brennyc86.github.io"];
const FIREBASE_PROJECT = "brennycc86-apps";
const FEED = /^\/feed\/([A-Za-z0-9_-]{32,64})\.ics$/;

async function geefFeed(req, sleutel) {
  // Tijdkompas zelf mag de link ook lezen (knop "Link testen"); agenda-apps sturen geen Origin mee
  const origin = req.headers.get("Origin") || "";
  const kop = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Tijdkompas-Feed": "1",
                ...(HERKOMST.includes(origin) ? { "Access-Control-Allow-Origin": origin, "Access-Control-Expose-Headers": "X-Tijdkompas-Feed", "Vary": "Origin" } : {}) };
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Niet toegestaan", { status: 405, headers: kop });
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT}/databases/(default)/documents/feeds/${sleutel}`;
  let r;
  try { r = await fetch(url, { headers: { "User-Agent": "Tijdkompas-feed" }, cache: "no-store" }); }
  catch (e) { if (!/cache/i.test(String(e?.message || e))) throw e; r = await fetch(url, { headers: { "User-Agent": "Tijdkompas-feed" } }); }
  if (!r.ok) return new Response("Onbekende of ingetrokken link", { status: 404, headers: kop });
  const ics = (await r.json())?.fields?.ics?.stringValue || "";
  if (!ics.startsWith("BEGIN:VCALENDAR")) return new Response("Onbekende of ingetrokken link", { status: 404, headers: kop });
  return new Response(req.method === "HEAD" ? null : ics, { headers: { ...kop, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="tijdkompas.ics"' } });
}

// ---------- AI-toegang: /ai/<sleutel> ----------
// GET  → de gedeelde AI-taken (JSON, met uitleg voor de AI) en de meldingen die nog verwerkt moeten worden
// POST → een melding van de AI: { taak, status?: "open"|"bezig"|"beoordelen", tekst?, deeltaken?: [{ titel, klaar }], vraag? | bericht?, door? }
// Het doorgeefluik bewaart niets zelf: alles staat in Firestore, waar de beveiligingsregels het formaat afdwingen.
const AI = /^\/ai\/([A-Za-z0-9_-]{32,64})(?:\.json)?(\/sein|\/auto)?\/?$/;
const FS = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT}/databases/(default)/documents`;
const aiKop = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
                "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const aiJson = (x, status = 200) => new Response(JSON.stringify(x, null, 2), { status, headers: { ...aiKop, "Content-Type": "application/json; charset=utf-8" } });
const waarde = (v) => v == null ? null : v.stringValue ?? v.timestampValue ?? v.booleanValue ?? v.integerValue ?? null;
async function fsGet(pad) {
  let r;
  try { r = await fetch(`${FS}/${pad}`, { headers: { "User-Agent": "Tijdkompas-ai" }, cache: "no-store" }); }
  catch (e) { if (!/cache/i.test(String(e?.message || e))) throw e; r = await fetch(`${FS}/${pad}`, { headers: { "User-Agent": "Tijdkompas-ai" } }); }
  return r;
}
async function geefAi(req, sleutel, extra, env, ctx) {
  if (req.method === "OPTIONS") return new Response(null, { headers: aiKop });
  const doc = await fsGet(`ai/${sleutel}`);
  if (!doc.ok) return aiJson({ fout: "Onbekende of ingetrokken AI-link" }, 404);
  const f = (await doc.json())?.fields || {};
  if (extra === "/sein") return stuurSein(req, sleutel, f, env, ctx);
  if (extra === "/auto") {   // handmatig aanroepen (bijv. om te testen): POST /ai/<sleutel>/auto?ai=gemini
    if (req.method !== "POST") return aiJson({ fout: "Alleen POST" }, 405);
    const r = await autoAi(sleutel, f, new URL(req.url).searchParams, env); return aiJson(r.json, r.status);
  }
  if (req.method === "GET" || req.method === "HEAD") {
    let inhoud = {};
    try { inhoud = JSON.parse(waarde(f.json) || "{}"); } catch {}
    let wachtend = [];
    const m = await fsGet(`ai/${sleutel}/meldingen?pageSize=100`);
    if (m.ok) wachtend = ((await m.json()).documents || []).map(x => {
      const v = x.fields || {}; let deel = null;
      try { deel = v.deeltaken ? JSON.parse(waarde(v.deeltaken)) : null; } catch {}
      return { taak: waarde(v.taak), status: waarde(v.status), tekst: waarde(v.tekst), deeltaken: deel, ...(v.bericht ? { [waarde(v.vraag) ? "vraag" : "bericht"]: waarde(v.bericht) } : {}), door: waarde(v.door), tijd: waarde(v.tijd) };
    });
    return aiJson({ ...inhoud, bijgewerkt: waarde(f.bijgewerkt), wachtend });
  }
  if (req.method !== "POST") return aiJson({ fout: "Alleen GET en POST" }, 405);
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 60000)); } catch { return aiJson({ fout: "Body is geen geldige JSON" }, 400); }
  const r = await meldingOpslaan(sleutel, b);
  return aiJson(r.json, r.status);
}

/** Een melding van de AI controleren en opslaan (POST /ai/<sleutel>, en de automatische AI) → { status, json } */
async function meldingOpslaan(sleutel, b) {
  if (!b || typeof b.taak !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(b.taak)) return { json: { fout: "Veld 'taak' (id van de taak) ontbreekt of is ongeldig" }, status: 400 };
  const velden = { taak: { stringValue: b.taak }, tijd: { timestampValue: new Date().toISOString() } };
  if (b.status != null) { if (!["open", "bezig", "beoordelen"].includes(b.status)) return { json: { fout: "status moet open, bezig of beoordelen zijn (afvinken doet de eigenaar)" }, status: 400 }; velden.status = { stringValue: b.status }; }
  const tekst = b.tekst ?? b.notitie ?? b.toelichting;
  if (tekst != null) velden.tekst = { stringValue: String(tekst).slice(0, 4000) };
  if (b.door != null) velden.door = { stringValue: String(b.door).slice(0, 60) };
  const vraag = b.vraag != null && b.vraag !== false && b.vraag !== true ? b.vraag : null, bericht = vraag ?? b.bericht;
  if (bericht != null && String(bericht).trim()) { velden.bericht = { stringValue: String(bericht).slice(0, 4000) }; velden.vraag = { booleanValue: vraag != null }; }
  if (b.deeltaken != null) {
    if (!Array.isArray(b.deeltaken)) return { json: { fout: "deeltaken moet een lijst zijn: [{ titel, klaar }]" }, status: 400 };
    const d = b.deeltaken.slice(0, 50).map(x => typeof x === "string" ? { titel: x, klaar: false } : { titel: String(x?.titel || "").slice(0, 200), klaar: !!x?.klaar }).filter(x => x.titel.trim());
    velden.deeltaken = { stringValue: JSON.stringify(d) };
  }
  // nieuw: taken (of, na toestemming, deelprojecten) die de agent zelf aanmaakt in zijn project
  if (b.nieuw != null) {
    const l = (Array.isArray(b.nieuw) ? b.nieuw : [b.nieuw]).slice(0, 20).map(x => typeof x === "string" ? { soort: "taak", titel: x } : {
      soort: x?.soort === "deelproject" ? "deelproject" : "taak", titel: String(x?.titel || "").slice(0, 200), omschrijving: String(x?.omschrijving || "").slice(0, 4000),
      ...(Number.isFinite(+x?.geschat_minuten) && +x.geschat_minuten > 0 ? { geschat_minuten: Math.min(10000, Math.round(+x.geschat_minuten)) } : {}) }).filter(x => x.titel.trim());
    if (!l.length) return { json: { fout: "nieuw: geef minstens één { titel } mee" }, status: 400 };
    velden.nieuw = { stringValue: JSON.stringify(l).slice(0, 20000) };
  }
  // wacht: de agent kan niet verder (toestemming nodig, limiet bereikt) — of weer wel (null)
  if (b.wacht !== undefined) {
    if (!b.wacht) velden.wacht = { stringValue: "" };
    else {
      const w = typeof b.wacht === "string" ? { soort: "anders", tekst: b.wacht } : b.wacht;
      const tot = w.tot && !isNaN(Date.parse(w.tot)) ? new Date(w.tot).toISOString() : "";
      velden.wacht = { stringValue: JSON.stringify({ soort: ["toestemming", "limiet", "anders"].includes(w.soort) ? w.soort : "anders", tekst: String(w.tekst || "").slice(0, 600), ...(tot ? { tot } : {}), ...(w.waar ? { waar: String(w.waar).slice(0, 100) } : {}) }) };
    }
  }
  if (Object.keys(velden).length <= 2) return { json: { fout: "Geef minstens status, tekst, deeltaken, vraag, bericht, nieuw of wacht mee" }, status: 400 };
  const id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const r = await fetch(`${FS}/ai/${sleutel}/meldingen?documentId=${id}`, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Tijdkompas-ai" }, body: JSON.stringify({ fields: velden }) });
  if (!r.ok) return { json: { fout: `Melding niet opgeslagen (${r.status})` }, status: 502 };
  return { json: { ok: true, id, uitleg: "Ontvangen. Wordt verwerkt zodra de eigenaar Tijdkompas open heeft; tot die tijd staat hij bij 'wachtend'." }, status: 200 };
}

// ---------- Automatische AI: /ai/<sleutel>/auto?ai=gemini ----------
// Zet bij de agent als seintje dit adres. Bij elk seintje leest het doorgeefluik de taken, vraagt het de AI (via de
// OpenAI-compatibele chat-API) om meldingen, en slaat die op alsof de agent ze zelf stuurde. De API-sleutel staat als
// eigen sleutel van de gebruiker (zie hieronder); er staan geen sleutels in Cloudflare.
// Grenzen: alleen als er iets in 'aandacht' staat, niet nog eens als er al een antwoord wacht, en max. AUTO_MAX per dag.
const AUTO_MAX = 30;
// Iedereen gebruikt zijn eigen API-sleutel: die plak je bij de agent in Tijdkompas en staat in het seintje-adres
// (…/auto?ai=gemini&sleutel=…). Het doorgeefluik leest hem alleen intern en stuurt hem nergens anders heen dan naar de AI.
const AANBIEDERS = {
  // "gemini-flash-latest" wijst altijd naar het nieuwste Flash-model (oudere vaste versies worden voor nieuwe sleutels afgebouwd);
  // lukt die niet, dan de reserves hieronder
  gemini:     { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-flash-latest", reserve: ["gemini-2.5-flash", "gemini-2.0-flash"] },
  openai:     { url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini" },
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", model: "openrouter/auto" },
};
const AUTO_REGELS = (agent) => `Je bent "${agent}", een AI-agent die taken uitvoert voor de eigenaar van Tijdkompas (een planner).
Je krijgt JSON met 'aandacht' (waar je nu iets moet doen) en 'taken' (wat aan jou gegeven is; taken binnen een project staan genest in 'taken').
Je kunt ALLEEN tekst maken: meedenken, plannen, teksten schrijven, uitzoeken wat je al weet, vragen stellen. Je kunt geen code draaien,
geen websites of bestanden aanpassen en niet op internet zoeken. Vraagt een taak dat wel, zeg dat dan eerlijk in een vraag of bericht.

Per item in 'aandacht':
- reden "nieuw": lees titel, omschrijving en gesprek. Is het groot (meerdere onderdelen of meer dan een paar uur)? Knip het EERST op:
  bij een project met "nieuw" (nieuwe taken in dat project), bij een losse taak met "deeltaken"; zet status "bezig".
  Kun je het nu als tekst afmaken, doe dat dan: zet het resultaat in "tekst" en status "beoordelen".
  Ontbreekt informatie, stel dan één duidelijke "vraag" (en zet status "bezig").
- reden "antwoord": lees het laatste bericht van de eigenaar in 'gesprek' en ga daarmee verder (antwoord, of werk af en zet "beoordelen").
- reden "teruggestuurd": lees opmerking_van_eigenaar, verbeter je werk en zet weer "beoordelen" met de verbeterde tekst.
Regels: afvinken kan niet (dat doet de eigenaar); status is alleen "open", "bezig" of "beoordelen". Rond een project nooit zelf af.
Schrijf in het Nederlands, helder en zonder opvulling. "tekst" max. 3500 tekens.

Antwoord UITSLUITEND met JSON in deze vorm (geen uitleg eromheen):
{"meldingen":[{"taak":"<id uit de taken>","status":"bezig|beoordelen","tekst":"…","deeltaken":[{"titel":"…","klaar":false}],"vraag":"…","bericht":"…","nieuw":[{"titel":"…","omschrijving":"…","geschat_minuten":30}]}]}
Laat velden weg die je niet nodig hebt. Gebruik alleen taak-id's die in de taken staan.`;
function autoAlle(ts, ouder = null, uit = []) { for (const t of ts || []) { uit.push({ ...t, _ouder: ouder }); autoAlle(t.taken, t, uit); } return uit; }
const vandaagStr = () => new Date(Date.now() + 36e5).toISOString().slice(0, 10);   // ± Nederlandse dag
async function autoAi(sleutel, f, params, env) {
  const naam = (params.get("ai") || "gemini").toLowerCase(), a = AANBIEDERS[naam];
  if (!a) return { status: 400, json: { fout: "Onbekende AI; kies gemini, openai of openrouter" } };
  const eigen = params.get("sleutel") || "", eigenOk = /^[A-Za-z0-9_.-]{20,200}$/.test(eigen);
  const apisleutel = eigenOk ? eigen : "";
  const model = /^[A-Za-z0-9._:\/-]{1,80}$/.test(params.get("model") || "") ? params.get("model") : a.model;
  let inhoud = {}; try { inhoud = JSON.parse(waarde(f.json) || "{}"); } catch {}
  const agent = String(inhoud.agent || waarde(f.naam) || "AI").slice(0, 60);
  const aandacht = Array.isArray(inhoud.aandacht) ? inhoud.aandacht : [];
  if (!aandacht.length) return { status: 200, json: { ok: true, overgeslagen: "niets in aandacht" } };
  // wat al wacht (nog niet verwerkt) en wat vandaag al gedaan is
  const m = await fsGet(`ai/${sleutel}/meldingen?pageSize=100`);
  const wachtend = m.ok ? ((await m.json()).documents || []).map(x => ({ taak: waarde(x.fields?.taak), door: waarde(x.fields?.door), tijd: waarde(x.fields?.tijd) || "" })) : [];
  const vanMij = (door) => door === agent || String(door || "").startsWith(agent + " (");
  if (!apisleutel) {   // zeg het in Tijdkompas (bovenaan Vandaag), anders lijkt de agent gewoon niet te reageren
    if (!wachtend.some(w => w.taak === "algemeen" && vanMij(w.door))) await meldingOpslaan(sleutel, { taak: "algemeen", door: agent,
      wacht: { soort: "anders", tekst: `Geen API-sleutel voor ${naam}: plak je eigen sleutel bij de agent (Instellingen → Agenda's & accounts → AI-agenten)`, waar: "Tijdkompas" } });
    return { status: 400, json: { fout: "Geen API-sleutel: plak je eigen sleutel bij de agent in Tijdkompas" } };
  }
  const alle = autoAlle(inhoud.taken), dag = vandaagStr();
  const gedaan = wachtend.filter(w => vanMij(w.door) && w.tijd.slice(0, 10) === dag).length
    + alle.reduce((n, t) => n + (t.logboek || []).filter(l => vanMij(l.door) && String(l.tijd || "").slice(0, 10) === dag).length, 0);
  if (gedaan >= AUTO_MAX) {
    if (!wachtend.some(w => w.taak === "algemeen" && vanMij(w.door))) await meldingOpslaan(sleutel, { taak: "algemeen", door: agent,
      wacht: { soort: "limiet", tekst: `Daglimiet van ${AUTO_MAX} automatische antwoorden bereikt`, waar: naam, tot: new Date(Date.parse(dag + "T23:00:00Z")).toISOString() } });
    return { status: 200, json: { ok: true, overgeslagen: "daglimiet" } };
  }
  const open = aandacht.filter(x => !wachtend.some(w => w.taak === x.taak && vanMij(w.door)));   // al beantwoord, wacht op verwerking
  if (!open.length) return { status: 200, json: { ok: true, overgeslagen: "antwoord wacht al op verwerking" } };
  const ids = new Set(alle.map(t => t.id));
  const nodig = new Set(open.map(x => x.taak));
  const relevant = (inhoud.taken || []).filter(t => nodig.has(t.id) || (t.taken || []).some(c => nodig.has(c.id) || (c.taken || []).some(g => nodig.has(g.id))));
  const invoer = JSON.stringify({ agent, aandacht: open, taken: relevant.length ? relevant : (inhoud.taken || []) }).slice(0, 60000);
  let gebruikt = model;
  const vraag = async (extra, mdl = gebruikt) => {
    const ac = new AbortController(), klok = setTimeout(() => ac.abort(), 55000);
    try {
      return await fetch(a.url, { method: "POST", signal: ac.signal, headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apisleutel}`, "User-Agent": "Tijdkompas-auto" },
        body: JSON.stringify({ model: mdl, temperature: 0.4, max_tokens: 4000, ...extra,
          messages: [{ role: "system", content: AUTO_REGELS(agent) }, { role: "user", content: invoer }] }) });
    } catch (e) { return { ok: false, status: ac.signal.aborted ? "tijdslimiet (55 s)" : String(e?.message || e), text: async () => "" }; }
    finally { clearTimeout(klok); }
  };
  let r = await vraag({ response_format: { type: "json_object" }, ...(naam === "gemini" ? { reasoning_effort: "none" } : {}) });
  if (r.status === 400) r = await vraag({});   // oudere/andere modellen kennen die opties niet
  // model bestaat niet (meer) of is niet beschikbaar voor deze sleutel: de reservemodellen proberen
  for (const res of (params.get("model") ? [] : (a.reserve || []))) {
    if (r.ok || ![400, 403, 404].includes(r.status)) break;
    gebruikt = res; r = await vraag({ response_format: { type: "json_object" } }, res);
    if (r.status === 400) r = await vraag({}, res);
  }
  if (!r.ok) {
    const detail = (await r.text().catch(() => "")).slice(0, 300);
    const uitleg = r.status === 429 ? "het gratis tegoed van de AI is (even) op; later gaat het vanzelf verder"
      : r.status === 400 || r.status === 401 || r.status === 403 ? `de AI weigerde (${r.status}); klopt je API-sleutel?` : `de AI gaf fout ${r.status}`;
    if (!wachtend.some(w => w.taak === "algemeen" && vanMij(w.door))) await meldingOpslaan(sleutel, { taak: "algemeen", door: agent, wacht: { soort: r.status === 429 ? "limiet" : "anders", tekst: `Automatisch antwoorden lukte niet: ${uitleg}`, waar: naam } });
    return { status: 502, json: { fout: `AI-aanroep mislukt (${r.status})`, uitleg, detail } };
  }
  let tekst = "";
  try { tekst = (await r.json())?.choices?.[0]?.message?.content || ""; } catch {}
  let uit = null;
  try { uit = JSON.parse(String(tekst).replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "")); } catch {}
  const lijst = Array.isArray(uit?.meldingen) ? uit.meldingen.slice(0, 10) : [];
  const resultaat = [];
  for (const x of lijst) {
    if (!x || !ids.has(x.taak)) { resultaat.push({ taak: x?.taak, fout: "onbekende taak" }); continue; }
    const b = { taak: x.taak, door: agent };
    for (const k of ["status", "tekst", "deeltaken", "vraag", "bericht", "nieuw"]) if (x[k] != null && x[k] !== "") b[k] = x[k];
    if (b.status && !["open", "bezig", "beoordelen"].includes(b.status)) delete b.status;
    const o = await meldingOpslaan(sleutel, b);
    resultaat.push({ taak: x.taak, status: o.status, ...(o.json.fout ? { fout: o.json.fout } : {}) });
  }
  if (!lijst.length) {   // de AI gaf geen bruikbaar antwoord: zeg het, anders lijkt het alsof hij niet reageert
    await meldingOpslaan(sleutel, { taak: open[0].taak, door: agent, bericht: "Ik kon hier geen goed antwoord op geven (het antwoord van de AI was onleesbaar). Probeer het nog eens of geef de taak aan een andere agent." });
  }
  return { status: 200, json: { ok: true, ai: naam, model: gebruikt, meldingen: resultaat } };
}

// Seintje: de webhook die de eigenaar bij de agent heeft ingesteld (alleen https) krijgt te horen dat er iets is.
// Werkt met o.a. Slack/Teams ("text"), Discord ("content"), ntfy, n8n, Make en Zapier. De geheime link gaat niet mee.
async function stuurSein(req, sleutel, f, env, ctx) {
  if (req.method !== "POST") return aiJson({ fout: "Alleen POST" }, 405);
  const url = waarde(f.sein) || "";
  if (!/^https:\/\/[^\s]+$/.test(url)) return aiJson({ fout: "Geen seintje (webhook) ingesteld voor deze agent" }, 400);
  // Seintje naar de automatische AI van dit doorgeefluik zelf: hier afhandelen (een Worker kan zichzelf niet via internet aanroepen)
  try {
    const u = new URL(url);
    if (u.host === new URL(req.url).host && u.pathname.replace(/\/$/, "") === `/ai/${sleutel}/auto`) {
      const klus = autoAi(sleutel, f, u.searchParams, env).catch(e => ({ status: 502, json: { fout: String(e?.message || e) } }));
      if (ctx?.waitUntil) ctx.waitUntil(klus);   // loopt door als de app de verbinding sluit…
      const r = await klus;                       // …maar normaal wachten we gewoon op het antwoord
      return aiJson({ ok: r.status < 400, auto: true, ...r.json }, r.status < 400 ? 200 : r.status);
    }
  } catch {}
  let inhoud = {}; try { inhoud = JSON.parse(waarde(f.json) || "{}"); } catch {}
  const a = Array.isArray(inhoud.aandacht) ? inhoud.aandacht : [], agent = inhoud.agent || waarde(f.naam) || "AI";
  const REDEN = { nieuw: "nieuw", antwoord: "antwoord van de eigenaar", teruggestuurd: "teruggestuurd" };
  const tekst = a.length ? `🤖 ${agent}: er ${a.length === 1 ? "is 1 taak" : `zijn ${a.length} taken`} in Tijdkompas die je aandacht ${a.length === 1 ? "vraagt" : "vragen"} — ` + a.slice(0, 10).map(x => `${x.titel} (${REDEN[x.reden] || x.reden})`).join("; ")
                         : `🤖 ${agent}: er is iets bijgewerkt in Tijdkompas.`;
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Tijdkompas-sein" },
    body: JSON.stringify({ text: tekst, content: tekst, message: tekst, agent, aandacht: a, tijd: new Date().toISOString() }) }).catch(e => ({ ok: false, status: String(e?.message || e) }));
  return r.ok ? aiJson({ ok: true }) : aiJson({ fout: `Webhook gaf ${r.status}` }, 502);
}

export default {
  async fetch(req, env, ctx) {
    const ai = new URL(req.url).pathname.match(AI);
    if (ai) { try { return await geefAi(req, ai[1], ai[2] || "", env, ctx); } catch (e) { return aiJson({ fout: "Doorgeefluik: " + String(e?.message || e).slice(0, 200) }, 502); } }
    // Abonneer-link: agenda-apps sturen geen Origin mee; de lange sleutel is de toegang
    const feed = new URL(req.url).pathname.match(FEED);
    if (feed) return geefFeed(req, feed[1]);
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": HERKOMST.includes(origin) ? origin : HERKOMST[0], "Vary": "Origin",
                   "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
    // Alleen vragen vanuit Tijdkompas zelf (een browser stuurt altijd Origin mee bij zo'n verzoek)
    if (!HERKOMST.includes(origin)) return new Response("Niet toegestaan", { status: 403, headers: cors });
    if (req.method === "OPTIONS") return new Response(null, { headers: { ...cors, "Access-Control-Allow-Methods": "GET" } });
    if (req.method !== "GET") return new Response("Niet toegestaan", { status: 405, headers: cors });
    const ruw = (new URL(req.url).searchParams.get("url") || "").replace(/^webcals?:\/\//i, "https://");
    let doel;
    try { doel = new URL(ruw); } catch { return new Response("Geen geldige agendalink", { status: 400, headers: cors }); }
    if (doel.protocol !== "https:" || !TOEGESTAAN.some(r => r.test(doel.hostname)))
      return new Response("Alleen agendalinks van Outlook, Google of iCloud worden doorgegeven", { status: 403, headers: cors });
    // Geen cache bij Cloudflare: de agenda gaat alleen door, wordt nergens bewaard
    // (cache: "no-store" werkt bij Workers met een compatibiliteitsdatum vanaf 11-11-2024; anders zonder cache-opties:
    //  .ics-bestanden komen dan standaard ook niet in de Cloudflare-cache. Nooit cacheTtl gebruiken: dat zet de cache juist aan.)
    const opties = { headers: { "User-Agent": "Tijdkompas-agenda" }, redirect: "follow" };
    let r;
    try { r = await fetch(doel.toString(), { ...opties, cache: "no-store" }); }
    catch (e) { if (!/cache/i.test(String(e?.message || e))) throw e; r = await fetch(doel.toString(), opties); }
    const tekst = await r.text();
    if (!r.ok || !tekst.includes("BEGIN:VCALENDAR"))
      return new Response(`Geen agenda gevonden op die link (${r.status})`, { status: 502, headers: cors });
    return new Response(tekst, { headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8" } });
  },
};
