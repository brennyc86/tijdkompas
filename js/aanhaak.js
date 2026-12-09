// Tijdkompas — hoe een AI-agent aanhaakt (v181): luistert hij mee (seintje, altijd aan) of kijkt hij op vaste momenten?
// Bij vaste momenten weet Tijdkompas zo wanneer de volgende check is, en of de agent achterloopt.
//
// Het schema is gewone tekst (Nederlandse tijd, Europe/Amsterdam), zodat de eigenaar en de AI het allebei kunnen schrijven:
//   "ma-vr 08:00, 17:00-23:00 elk uur; za-zo 09:00-23:00 elk uur"
// Regels gescheiden door ';' of een nieuwe regel. Per regel eerst (optioneel) de dagen, dan tijden en/of vensters:
//   dagen:    ma di wo do vr za zo (ook voluit), reeksen 'ma-vr', lijstjes 'za,zo', of 'dagelijks' / 'werkdagen' / 'weekend'
//   tijd:     8:00, 08:00, 8.30 of 20u
//   venster:  17:00-23:00 elk uur | elk half uur | elk kwartier | elke 30 min | elke 2 uur   (over middernacht kan: 22:00-02:00)
// Geen DOM, geen opslag: alleen rekenen (ook gebruikt door veilig.js en de tests).

export const TZ = "Europe/Amsterdam";
export const MARGE = 20;                       // minuten speling na een moment (standaard)
const MAX_TEKST = 300, MAX_REGELS = 10, MAX_PER_DAG = 96, MIN_ELKE = 15;

const DAGEN = ["zo", "ma", "di", "wo", "do", "vr", "za"];            // index = getDay()
const VOLUIT = { zondag: "zo", maandag: "ma", dinsdag: "di", woensdag: "wo", donderdag: "do", vrijdag: "vr", zaterdag: "za" };
const dagIndex = (w) => { w = VOLUIT[w] || w; const i = DAGEN.indexOf(w); return i; };

/** "8", "8:00", "08.30", "20u" → minuten na middernacht, of -1 */
function tijdMin(s) {
  const m = /^(\d{1,2})(?:[:.](\d{2}))?u?$/.exec(s);
  if (!m) return -1;
  const h = +m[1], mi = +(m[2] || 0);
  return h <= 24 && mi < 60 && h * 60 + mi <= 24 * 60 ? (h * 60 + mi) % (24 * 60) : -1;   // 24:00 = 00:00
}
const hhmm = (min) => String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");

/** Dagen-deel lezen ("ma-vr", "za,zo", "dagelijks") → array van getDay-indexen, of null als het geen dagen zijn */
function leesDagen(s) {
  if (/^(dagelijks|elke dag|alle dagen)$/.test(s)) return [0, 1, 2, 3, 4, 5, 6];
  if (s === "werkdagen") return [1, 2, 3, 4, 5];
  if (s === "weekend") return [0, 6];
  const uit = new Set();
  for (const deel of s.split(",").map(x => x.trim()).filter(Boolean)) {
    const r = deel.split("-").map(x => x.trim());
    if (r.length === 1) { const i = dagIndex(r[0]); if (i < 0) return null; uit.add(i); }
    else if (r.length === 2) {
      const a = dagIndex(r[0]), b = dagIndex(r[1]); if (a < 0 || b < 0) return null;
      // ma=1 … zo=0: rekenen in de volgorde ma..zo
      const ma = (i) => (i + 6) % 7, terug = (j) => (j + 1) % 7;
      for (let j = ma(a); ; j = (j + 1) % 7) { uit.add(terug(j)); if (j === ma(b)) break; }
    } else return null;
  }
  return uit.size ? [...uit].sort() : null;
}

/**
 * Tekst → { regels, fout }. regels = [{ dagen: [0..6], momenten: [[dagVerschuiving, minuut], …] }] (alleen rekenwerk; de tekst
 * zelf is wat bewaard wordt). fout = Nederlandse uitleg wat er niet klopt ("" als alles goed is).
 */
export function leesSchema(invoer) {
  const tekst = String(invoer ?? "").trim().toLowerCase();
  if (!tekst) return { regels: [], fout: "Geen momenten opgegeven" };
  if (tekst.length > MAX_TEKST) return { regels: [], fout: `Schema te lang (max. ${MAX_TEKST} tekens)` };
  if (/[^a-z0-9:.,;\- \n]/.test(tekst)) return { regels: [], fout: "Alleen dagen, tijden, '-', ',', ';' en woorden als 'elk uur' zijn toegestaan" };
  const stukken = tekst.split(/[;\n]+/).map(x => x.trim()).filter(Boolean);
  if (stukken.length > MAX_REGELS) return { regels: [], fout: `Hooguit ${MAX_REGELS} regels` };
  const regels = [];
  for (const stuk of stukken) {
    // dagen vooraan: alles tot de eerste tijd
    const m = /^([a-z][a-z ,-]*?)\s+(?=\d)/.exec(stuk + " ");
    let dagen = [0, 1, 2, 3, 4, 5, 6], rest = stuk;
    if (/^[a-z]/.test(stuk)) {
      if (!m) return { regels: [], fout: `„${stuk}”: geen tijd gevonden` };
      dagen = leesDagen(m[1].replace(/\s+/g, "").replace(/elkedag|alledagen/, "dagelijks"));
      if (!dagen) return { regels: [], fout: `„${m[1].trim()}”: onbekende dagen (gebruik ma, di, wo, do, vr, za, zo, 'ma-vr' of 'dagelijks')` };
      rest = stuk.slice(m[0].length);
    }
    const momenten = [];
    for (const item of rest.split(",").map(x => x.trim()).filter(Boolean)) {
      const v = /^(\S+?)\s*-\s*(\S+)\s+(.+)$/.exec(item);
      if (v) {
        const van = tijdMin(v[1]), tot = tijdMin(v[2]);
        if (van < 0 || tot < 0) return { regels: [], fout: `„${item}”: tijd niet herkend (schrijf bijv. 17:00-23:00 elk uur)` };
        const e = v[3].trim(), n = /^elke?\s+(\d+)\s*(min|minuten|minuut|u|uur)$/.exec(e);
        const elke = /^elk(e)? uur$/.test(e) ? 60 : /^elk(e)? half uur$/.test(e) ? 30 : /^elk(e)? kwartier$/.test(e) ? 15
          : n ? +n[1] * (n[2].startsWith("u") ? 60 : 1) : 0;
        if (!elke) return { regels: [], fout: `„${item}”: hoe vaak? (bijv. 'elk uur', 'elk half uur', 'elke 2 uur')` };
        if (elke < MIN_ELKE || elke > 24 * 60) return { regels: [], fout: `„${item}”: minstens elke ${MIN_ELKE} minuten, hooguit eens per dag` };
        const eind = tot > van ? tot : tot + 24 * 60;          // over middernacht
        for (let x = van; x <= eind; x += elke) momenten.push([Math.floor(x / 1440), x % 1440]);
      } else if (/\d\s*-\s*\d/.test(item)) return { regels: [], fout: `„${item}”: hoe vaak? (bijv. '${item} elk uur')` };
      else {
        const t = tijdMin(item);
        if (t < 0) return { regels: [], fout: `„${item}”: tijd niet herkend (schrijf bijv. 08:00)` };
        momenten.push([0, t]);
      }
      if (momenten.length > MAX_PER_DAG) return { regels: [], fout: `Te veel momenten (max. ${MAX_PER_DAG} per dag)` };
    }
    if (!momenten.length) return { regels: [], fout: `„${stuk}”: geen tijd gevonden` };
    regels.push({ dagen, momenten });
  }
  return { regels, fout: "" };
}

// ---------- tijdzone (Europe/Amsterdam) ----------
const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" });
function delen(ms) {
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { j: +p.year, m: +p.month, d: +p.day, u: +p.hour, mi: +p.minute, w: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) };
}
/** Tijdstip (ms) van datum j-m-d om <min> minuten na middernacht, Nederlandse tijd */
function opTijd(j, m, d, min) {
  let g = Date.UTC(j, m - 1, d, 0, min);
  for (let i = 0; i < 2; i++) { const p = delen(g); const verschil = Date.UTC(p.j, p.m - 1, p.d, p.u, p.mi) - Date.UTC(j, m - 1, d, 0, min); if (!verschil) break; g -= verschil; }
  return g;
}

/** De eerstvolgende <n> momenten strikt ná <vanaf> (ms) → [ms, …] (oplopend) */
export function volgendeMomenten(regels, vanaf = Date.now(), n = 1) {
  if (!regels?.length) return [];
  const uit = new Set(), start = delen(vanaf);
  // vanaf gisteren (vensters over middernacht) t/m 8 dagen vooruit
  for (let dd = -1; dd <= 8; dd++) {
    const dag = delen(Date.UTC(start.j, start.m - 1, start.d, 12) + dd * 864e5);
    for (const r of regels) {
      if (!r.dagen.includes(dag.w)) continue;
      for (const [plus, min] of r.momenten) {
        const ms = opTijd(dag.j, dag.m, dag.d, min) + plus * 864e5;
        if (ms > vanaf) uit.add(ms);
      }
    }
  }
  return [...uit].sort((a, b) => a - b).slice(0, n);
}
export const volgendeCheck = (regels, vanaf = Date.now()) => volgendeMomenten(regels, vanaf, 1)[0] || null;

/**
 * Loopt een agent met vaste momenten achter? Er wacht sinds <sinds> iets op hem; hij had moeten kijken bij het eerste moment
 * daarna, plus <marge> minuten. → { achter, verwacht (ms), grens (ms) }
 */
export function achterStand(regels, sinds, nu = Date.now(), marge = MARGE) {
  const verwacht = volgendeCheck(regels, sinds);
  if (!verwacht) return { achter: false, verwacht: null, grens: null };
  const grens = verwacht + Math.max(0, marge) * 60000;
  return { achter: nu > grens, verwacht, grens };
}

/** Aanhaakwijze ontsmetten (uit een melding van de AI, of je eigen instelling) → { wijze, schema?, marge?, fout? } of null */
export function veiligAanhaak(a) {
  if (!a || typeof a !== "object" || Array.isArray(a)) return null;
  const wijze = a.wijze === "momenten" ? "momenten" : a.wijze === "luisteraar" ? "luisteraar" : null;
  if (!wijze) return null;
  const uit = { wijze };
  if (wijze === "momenten") {
    const schema = String(a.schema ?? "").replace(/\s*[\r\n]+\s*/g, "; ").replace(/\s+/g, " ").trim().slice(0, MAX_TEKST);
    const { fout } = leesSchema(schema);
    uit.schema = schema; if (fout) uit.fout = fout.slice(0, 200);
  }
  const marge = Math.round(+a.marge);
  if (a.marge != null && Number.isFinite(marge)) uit.marge = Math.max(0, Math.min(240, marge));
  return uit;
}

/** Leesbare korte tijd: "14:00" vandaag, anders "ma 08:00" */
export function kortMoment(ms, nu = Date.now()) {
  if (!ms) return "";
  const a = delen(ms), b = delen(nu);
  const tijd = hhmm(a.u * 60 + a.mi);
  if (a.j === b.j && a.m === b.m && a.d === b.d) return tijd;
  const morgen = delen(nu + 864e5);
  if (a.j === morgen.j && a.m === morgen.m && a.d === morgen.d) return "morgen " + tijd;
  return DAGEN[a.w] + " " + tijd;
}
