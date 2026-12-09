// Tijdkompas — lokale gegevens overzetten naar je account (v186). Alleen rekenen, geen opslag of scherm (dat doet app.js).
//
// Wie eerst Lokaal werkte (tijdkompas_lokaal) en daarna inlogt, kan die gegevens naar zijn account halen:
//  - leeg account (geen taken, projecten of koersafspraken): alles komt erin, ook je instellingen, werktijden en boodschappen;
//  - account met gegevens: samenvoegen. Lijsten en mappen met dezelfde naam worden er één (alleen je eigen, niet die van een
//    ander); dezelfde taak/project (zelfde soort en titel) in dezelfde lijst komt er niet dubbel in; koersafspraak met dezelfde
//    titel en begindatum idem. Instellingen van je account gaan voor; wat er alleen lokaal was, komt erbij.
//  - id's blijven, behalve waar ze botsen met je account (dan een nieuw id); nieuwe lijsten en mappen krijgen altijd een nieuw,
//    wereldwijd uniek id (het zijn gedeelde documenten in de cloud), met jou als eigenaar.
//  - niet mee: koppelingen en agenda's (die horen bij de browser/modus), AI (bestaat lokaal niet), voorbeelddata (nooit).
//  - ingeplande blokken: alleen wat je zelf vastzette; de rest plant Tijdkompas opnieuw.

const kopie = (x) => JSON.parse(JSON.stringify(x ?? null));
const naamSleutel = (s) => String(s ?? "").trim().toLowerCase();

/** Staat er lokaal iets dat de moeite van overzetten waard is (en geen voorbeelddata)? */
export function heeftInhoud(l) {
  return !!l && typeof l === "object" && !l.demo && !l.overgezet &&
    !!((l.taken || []).length || (l.projecten || []).length || (l.koers || []).length || (l.overzichten || []).length);
}
/** Een account zonder taken, projecten en koersafspraken telt als leeg */
export const accountLeeg = (a) => !(a?.taken || []).length && !(a?.projecten || []).length && !(a?.koers || []).length;
/** Korte telling voor de vraag: { lijsten, taken, projecten } */
export const telLokaal = (l) => ({ lijsten: (l?.overzichten || []).length, taken: (l?.taken || []).length, projecten: (l?.projecten || []).length });

/**
 * account en lokaal worden niet aangepast. ik = uid; info = { naam, email, foto }; nieuwId() = willekeurig id-stuk.
 * Geeft { data, leeg, telling: { lijsten, lijstenSamen, mappen, taken, projecten, koers, dubbel }, ids: [overgezette item-id's] }.
 */
export function voegSamen(account, lokaal, { ik, info = {}, nieuwId }) {
  const A = kopie(account), L = kopie(lokaal), leeg = accountLeeg(A);
  for (const k of ["overzichten", "mappen", "taken", "projecten", "planning", "koers", "locaties"]) { A[k] ||= []; L[k] ||= []; }
  const telling = { lijsten: 0, lijstenSamen: 0, mappen: 0, taken: 0, projecten: 0, koers: 0, dubbel: 0 };
  const lid = { eigenaar: ik, leden: [ik], ledenInfo: { [ik]: info }, uitgenodigd: [] };
  const eigen = (x) => !x.eigenaar || x.eigenaar === ik;

  // mappen (ouders eerst)
  const mKaart = {}, diepte = (m, n = 0) => { const o = L.mappen.find(y => y.id === m.ouder); return o && n < 20 ? diepte(o, n + 1) : n; };
  for (const m of [...L.mappen].sort((a, b) => diepte(a) - diepte(b))) {
    const ouder = mKaart[m.ouder] || "";
    const zelfde = A.mappen.find(y => eigen(y) && naamSleutel(y.naam) === naamSleutel(m.naam) && (y.ouder || "") === ouder);
    if (zelfde) { mKaart[m.id] = zelfde.id; continue; }
    const id = nieuwId() + nieuwId(); mKaart[m.id] = id;
    A.mappen.push({ ...m, id, ouder, ...kopie(lid) }); telling.mappen++;
  }
  // lijsten
  const lKaart = {};
  for (const o of L.overzichten) {
    const zelfde = A.overzichten.find(y => eigen(y) && !y.slot && naamSleutel(y.naam) === naamSleutel(o.naam));
    if (zelfde) { lKaart[o.id] = zelfde.id; telling.lijstenSamen++; continue; }
    const id = nieuwId() + nieuwId(); lKaart[o.id] = id;
    const n = { ...o, id, map: mKaart[o.map] || "", ...kopie(lid) }; delete n.opslag; delete n.slot; delete n.doelAgenda;
    A.overzichten.push(n); telling.lijsten++;
  }
  // locaties: zelfde id of naam = dezelfde plek
  const locKaart = {};
  for (const loc of L.locaties) {
    const zelfde = A.locaties.find(y => y.id === loc.id) || A.locaties.find(y => naamSleutel(y.naam) === naamSleutel(loc.naam));
    if (zelfde) { locKaart[loc.id] = zelfde.id; continue; }
    locKaart[loc.id] = loc.id; A.locaties.push(loc);
  }
  // taken en projecten (projecten eerst, ouders eerst)
  const bezet = new Set([...A.taken, ...A.projecten].map(x => x.id)), iKaart = {}, nieuw = [], ids = [];
  const pDiepte = (p, n = 0) => { const o = L.projecten.find(y => y.id === p.ouder); return o && n < 20 ? pDiepte(o, n + 1) : n; };
  for (const x of [...[...L.projecten].sort((a, b) => pDiepte(a) - pDiepte(b)), ...L.taken]) {
    const lijst = lKaart[x.overzicht]; if (!lijst) continue;   // hoort bij geen lijst: niet zichtbaar, dus niet mee
    const soort = x.type || (L.projecten.includes(x) ? "project" : "taak");
    const zelfde = (soort === "project" ? A.projecten : A.taken).find(y => y.overzicht === lijst && naamSleutel(y.titel) === naamSleutel(x.titel));
    if (zelfde) { iKaart[x.id] = zelfde.id; telling.dubbel++; continue; }
    let id = x.id; if (!id || bezet.has(id)) id = nieuwId() + nieuwId();
    bezet.add(id); iKaart[x.id] = id;
    nieuw.push({ x, id, lijst, soort });
  }
  for (const { x, id, lijst, soort } of nieuw) {
    const n = { ...x, id, overzicht: lijst };
    if (n.project) n.project = iKaart[n.project] || null;
    if (n.ouder) n.ouder = iKaart[n.ouder] || "";
    if (Array.isArray(n.ookIn)) { n.ookIn = n.ookIn.map(i => lKaart[i]).filter(i => i && i !== lijst); if (!n.ookIn.length) delete n.ookIn; }
    if (n.locatie) n.locatie = locKaart[n.locatie] || "";
    if (Array.isArray(n.wachtOp)) n.wachtOp = n.wachtOp.map(i => iKaart[i]).filter(Boolean);
    if (Array.isArray(n.wie)) n.wie = n.wie.map(w => w === "ik" ? ik : w);
    if (n.klaarDoor === "ik") n.klaarDoor = ik;
    delete n.ai; delete n.ext; delete n.extern;   // AI en externe takenlijsten horen niet bij Lokaal
    (soort === "project" ? A.projecten : A.taken).push(n); ids.push(id);
    telling[soort === "project" ? "projecten" : "taken"]++;
  }
  // zelf vastgezette blokken
  const bIds = new Set(A.planning.map(b => b.id));
  for (const b of L.planning) {
    if (!b?.vast || !b.item || !nieuw.some(y => y.id === iKaart[b.item])) continue;
    const n = { ...b, item: iKaart[b.item], overzicht: lKaart[b.overzicht] || b.overzicht };
    delete n.agenda; delete n.ext;
    if (bIds.has(n.id)) n.id = nieuwId() + nieuwId();
    bIds.add(n.id); A.planning.push(n);
  }
  // koers
  const kIds = new Set(A.koers.map(a => a.id));
  for (const a of L.koers) {
    if (A.koers.some(y => naamSleutel(y.titel) === naamSleutel(a.titel) && (y.van || "") === (a.van || ""))) { telling.dubbel++; continue; }
    const n = { ...a, taken: (a.taken || []).map(i => iKaart[i]).filter(Boolean), nee: (a.nee || []).map(i => iKaart[i]).filter(Boolean) };
    if (n.doel?.id) n.doel = { ...n.doel, id: (n.doel.soort === "map" ? mKaart : lKaart)[n.doel.id] || "" };
    if (kIds.has(n.id)) n.id = nieuwId() + nieuwId();
    kIds.add(n.id); A.koers.push(n); telling.koers++;
  }
  // persoonlijke instellingen
  if (leeg) {
    A.instellingen = { ...(A.instellingen || {}), ...(L.instellingen || {}) };
    for (const k of ["beschikbaar", "afwezig", "afspraakRegels"]) if (L[k] !== undefined) A[k] = L[k];
    if (L.boodschappen && !(A.boodschappen?.items || []).length) A.boodschappen = L.boodschappen;
  } else {
    A.instellingen = { ...(L.instellingen || {}), ...(A.instellingen || {}) };
    A.afwezig = { ...(L.afwezig || {}), ...(A.afwezig || {}) };
    if (L.boodschappen?.items?.length) {
      A.boodschappen ||= { items: [], geleerd: {}, historie: {}, ketens: [], voorkeur: {}, favorieten: [] };
      A.boodschappen.items ||= [];
      const al = new Set(A.boodschappen.items.map(i => naamSleutel(i.tekst ?? i.naam)));
      for (const i of L.boodschappen.items) if (!al.has(naamSleutel(i.tekst ?? i.naam))) A.boodschappen.items.push(i);
    }
  }
  A.demo = false;
  return { data: A, leeg, telling, ids };
}
