// Tijdkompas — takenlijsten afstemmen met Google Taken en Microsoft To Do (Outlook-taken)
// Elke externe takenlijst hangt aan één Tijdkompas-lijst. Alles van een taak staat in Tijdkompas (matrix, duur,
// deadline, streefdatum, project, wie, wacht op…); wat de takenlijst zelf ook kan, gaat er twee kanten op in mee:
//   Google Taken     titel, notitie, deadline (= vervaldatum), afgerond, en projecten als taak met subtaken
//   Microsoft To Do  titel, notitie, deadline (= vervaldatum), afgerond, en ⭐ belangrijk = matrix „Nu doen”
//                    (To Do kent geen subtaken; projecten staan daar als gewone taak)
// Wie het laatst wijzigde wint (bij twijfel Tijdkompas). Weggooien aan de ene kant gooit ook weg aan de andere kant.
// Per externe lijst onthouden we welke taken we al kenden ("bekend"): staat een taak daar wel en hier niet meer,
// dan is hij hier weggegooid; kenden we hem nog niet, dan is hij nieuw en halen we hem binnen.
import { opslag, bewaar, overzicht, project, nieuweTaak, nieuwProject, verwijder, rondAf, mijnId, isMijn, afstemmen } from "./data.js";
import { verbindingen as alleVerbindingen, heeft, VerlopenFout, isNetwerkFout, takenlijsten, haalTaken, zetTaak, verwijderTaak, verplaatsTaak, maakTakenlijst } from "./koppeling.js";
import { vingerafdruk } from "./sync.js";

const d = () => opslag.d;
export const takenVerbindingen = () => alleVerbindingen().filter(v => heeft(v, "taken"));
export const takenSleutel = (v, id) => `${v.id}|${id}`;
export const takenVerbindingVan = (k) => takenVerbindingen().find(v => k.startsWith(v.id + "|"));
const idVan = (k) => k.slice(k.indexOf("|") + 1);
// vingerafdruk van wat beide kanten delen (parent/ster alleen als ze er zijn, zodat oudere afdrukken blijven kloppen)
const staat = (x) => vingerafdruk([x.titel || "", (x.notitie || "").trim(), x.deadline || "", x.klaar ? 1 : 0,
  ...(x.parent ? ["p:" + x.parent] : []), ...(x.ster ? ["*"] : [])].join("\u0001"));
const extVan = (e, soort) => ({ ...e, ster: soort === "ms" ? !!e.ster : undefined, parent: soort === "google" ? e.parent || "" : "" });
function hier(x, k, soort) {
  const o = { titel: x.titel, notitie: x.notitie, deadline: x.deadline, klaar: x.status === "klaar" };
  if (soort === "google" && x.type === "taak" && x.project) { const p = project(x.project); if (p?.ext?.bron === k) o.parent = p.ext.id; }
  if (soort === "ms") o.ster = !!(x.urgent && x.belangrijk);
  return o;
}
const alles = () => [...d().taken, ...d().projecten];

function neemOver(x, e, k) {
  x.titel = e.titel || x.titel; x.notitie = e.notitie; x.deadline = e.deadline;
  if (e.klaar && x.status !== "klaar") rondAf(x, null, e.klaarOp || new Date());
  if (!e.klaar && x.status === "klaar") { x.status = "open"; delete x.klaarOp; delete x.klaarDoor; }
  if (e.ster !== undefined) { if (e.ster) { x.urgent = true; x.belangrijk = true; } else if (x.urgent && x.belangrijk) x.urgent = false; }
  if (x.type === "taak" && e.parent !== undefined) {
    const p = e.parent ? d().projecten.find(p => p.ext?.bron === k && p.ext.id === e.parent) : null;
    if (p) { x.project = p.id; } else if (!e.parent) x.project = null;
  }
}
// Een taak die in Google subtaken kreeg, wordt hier een project
function maakProject(t) {
  const D = d(); D.taken = D.taken.filter(x => x !== t);
  t.type = "project"; delete t.project; delete t.wie; delete t.wachtOp;
  D.projecten.push(t);
}

/** Koppelt externe lijst k aan Tijdkompas-lijst lijstId ("" = loskoppelen). Eén externe lijst per Tijdkompas-lijst. */
export function koppelTakenlijst(k, lijstId) {
  const D = d(); D.takenlijsten ||= {};
  for (const [k2, x] of Object.entries(D.takenlijsten)) if (lijstId && k2 !== k && x.lijst === lijstId) { x.lijst = ""; x.bekend = []; }
  const x = D.takenlijsten[k]; if (!x) return;
  if (x.lijst !== lijstId) { x.lijst = lijstId; x.bekend = []; }
  x.uit = !lijstId;          // bewust losgekoppeld: niet vanzelf opnieuw een lijst maken
  // oude koppelingen loslaten: er wordt niets weggegooid, de taken staan dan gewoon aan beide kanten.
  // Alleen van je eigen koppelingen: taken die een gelinkt account met zíjn takenlijst bijhoudt, blijven van hem.
  const eigen = (bron) => takenVerbindingen().some(v => bron.startsWith(v.id + "|"));
  for (const t of alles()) if (t.ext && eigen(t.ext.bron) && !Object.entries(D.takenlijsten).some(([k2, y]) => k2 === t.ext.bron && y.lijst === t.overzicht)) delete t.ext;
  bewaar();
}
export const takenlijstVan = (lijstId) => Object.entries(d().takenlijsten || {}).find(([, x]) => x.lijst === lijstId)?.[0] || "";

/**
 * Haalt alle takenlijsten op en stemt de gekoppelde af.
 * maakLijst(naam, soort, email) → id: maakt een Tijdkompas-lijst voor een nieuw gevonden takenlijst (die verschijnt dan vanzelf)
 */
export async function syncTaken(opties = {}) {
  afstemmen.tot = Date.now() + 90e3;
  try { return await syncTakenNu(opties); } finally { afstemmen.tot = 0; }
}
/**
 * v204: mag dit venster nu afstemmen? Eén venster tegelijk (slot in je gegevens, over al je apparaten), maar:
 * de knop "Taken synchroniseren" (dwing) gaat altijd door, en een slot dat onmogelijk ver vooruit ligt (klok van een ander
 * apparaat loopt voor) telt niet. Het slot duurt hooguit 150 s.
 */
export const SLOTDUUR = 150e3;
/**
 * v206: herstel na de fout van vóór v204 (de uitkomst van het afstemmen belandde soms in een oude kopie):
 *  A. een open item hier zónder koppeling, met in dezelfde gekoppelde lijst een taak met dezelfde titel:
 *     - die taak hangt nergens aan → opnieuw koppelen;
 *     - die taak hangt aan een nieuwere kopie hier (dubbel binnengekomen) → samenvoegen in het oorspronkelijke item.
 *  B. een open item hier dat aan een kopie in Google hangt, terwijl de oorspronkelijke (eerder gekoppelde) taak in Google is afgevinkt
 *     → hier ook afvinken (de afgevinkte status uit Google wint; de kopie in Google wordt daarna ook afgevinkt).
 *  Afgevinkte taken in Google tellen alleen als ze ná het maken van het item hier zijn afgevinkt (anders zou een nieuwe "Boodschappen"
 *  aan die van vorige week gekoppeld en meteen afgevinkt worden). Er gaat niets verloren: notitie en datum van hier blijven, de
 *  notitie van een kopie komt erbij, de kopie zelf gaat pas weg als zijn koppeling is overgezet.
 */
export const HERSTELV = 1;
function herstelKoppelingen(k, ov, ext, info, soort) {
  const uit = { gekoppeld: 0, samengevoegd: 0 };
  const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  const tijd = (x) => Date.parse(x.gemaakt || "") || 0;
  const bekend = new Set(info.bekend || []), overslaan = new Set(info.overslaan || []);
  const items = alles().filter(x => x.overzicht === ov);
  const perId = new Map(items.filter(x => x.ext?.bron === k).map(x => [x.ext.id, x]));
  const elders = new Set(alles().filter(x => x.ext?.id && x.overzicht !== ov).map(x => x.ext.id));
  const klaarNa = (e, x) => !e.klaar || (tijd(x) ? (Date.parse(e.klaarOp || "") || 0) > tijd(x) : bekend.has(e.id));
  const gebruikt = new Set();
  const neemErbij = (x, bron) => {
    const a = (x.notitie || "").trim(), b = (bron.notitie || "").trim();
    if (b && !a) x.notitie = bron.notitie; else if (b && a !== b && !a.includes(b)) x.notitie = a + "\n\n" + b;
    if (!x.deadline && bron.deadline) x.deadline = bron.deadline;
  };
  // A
  for (const x of items.filter(x => !x.ext && x.status !== "klaar").sort((a, b) => tijd(a) - tijd(b))) {
    const kand = ext.filter(e => norm(e.titel) === norm(x.titel) && !overslaan.has(e.id) && !elders.has(e.id) && !gebruikt.has(e.id) && klaarNa(e, x));
    if (!kand.length) continue;
    const score = (e) => (norm(e.notitie) === norm(x.notitie) ? 4 : 0) + ((e.deadline || "") === (x.deadline || "") ? 2 : 0) + (bekend.has(e.id) ? 1 : 0);
    const e = kand.sort((a, b) => score(b) - score(a))[0];
    const y = perId.get(e.id);
    if (y === x) continue;
    if (y) {
      if (y.type !== x.type || tijd(y) < tijd(x)) continue;          // alleen een nieuwere kopie van dezelfde soort samenvoegen
      gebruikt.add(e.id);
      neemErbij(x, y);
      if ((y.status === "klaar" || e.klaar) && x.status !== "klaar") rondAf(x, null, y.klaarOp || e.klaarOp || new Date());
      if (x.type === "project") for (const t of d().taken) if (t.project === y.id) t.project = x.id;
      // eerst de koppeling over (afdruk = zoals het in Google staat, zodat Google niet teruggezet wordt), dan pas de kopie weg
      x.ext = { ...y.ext, h: staat(e) }; delete y.ext;
      verwijder(y); perId.set(e.id, x); uit.samengevoegd++;
    } else {
      gebruikt.add(e.id);
      neemErbij(x, e);
      if (e.klaar) rondAf(x, null, e.klaarOp || new Date());
      // afdruk = zoals het in Google staat: wat hier anders is (notitie, datum) gaat bij deze ronde naar Google
      x.ext = { bron: k, id: e.id, h: staat(e) }; perId.set(e.id, x); uit.gekoppeld++;
    }
  }
  // B
  for (const x of items.filter(x => x.ext?.bron === k && x.status !== "klaar")) {
    const e1 = ext.find(e => e.klaar && e.id !== x.ext.id && !perId.has(e.id) && !elders.has(e.id) && !gebruikt.has(e.id) && bekend.has(e.id)
      && norm(e.titel) === norm(x.titel) && klaarNa(e, x));
    if (!e1) continue;
    gebruikt.add(e1.id); rondAf(x, null, e1.klaarOp || new Date()); uit.samengevoegd++;
    // de oorspronkelijke (afgevinkte) taak niet meer als 'bekend' tellen, anders gooit de volgende stap hem in Google weg
    info.bekend = (info.bekend || []).filter(id => id !== e1.id);
  }
  if (uit.gekoppeld || uit.samengevoegd) bewaar();
  return uit;
}
export function slotVrij(slot, ik, nu = Date.now(), dwing = false) {
  if (dwing || !slot || slot.id === ik) return true;
  return !(slot.tot > nu && slot.tot <= nu + SLOTDUUR + 5e3);
}
async function syncTakenNu({ maakLijst, herstel = false } = {}) {
  const D = d(); D.takenlijsten ||= {};
  const r = { binnen: 0, bij: 0, weg: 0, naar: 0, gekoppeld: 0, samengevoegd: 0, verlopen: [], fouten: [], twijfel: [], netwerk: [] };   // netwerk: nu niet bereikbaar (geen fout, straks opnieuw)
  for (const v of takenVerbindingen()) {
    try {
      const lijsten = await takenlijsten(v);
      for (const l of lijsten) {
        const k = takenSleutel(v, l.id), nieuw = !D.takenlijsten[k];
        D.takenlijsten[k] = { lijst: "", bekend: [], ...D.takenlijsten[k], naam: l.naam, standaard: !!l.standaard, account: v.email, accountSoort: v.soort };
        // standaardlijst met de standaardnaam ("Mijn taken", "Tasks"…) → naam van het account; een eigen naam nemen we over
        const standaardNaam = l.standaard && /^(my tasks|mijn taken|tasks|taken|to ?do|takenlijst)$/i.test(String(l.naam || "").trim());
        if (nieuw && maakLijst && !l.gemarkeerd) D.takenlijsten[k].lijst = maakLijst(standaardNaam ? v.email.split("@")[0] : l.naam, v.soort, v.email) || "";
      }
      // (v225: een takenlijst waar een lijst naartoe verhuist niet vergeten, ook al ziet de dienst hem nog niet: anders maakt de
      //  volgende ronde er een nieuwe Tijdkompas-lijst bij, met de al gezette taken dubbel)
      for (const k of Object.keys(D.takenlijsten)) if (k.startsWith(v.id + "|") && !lijsten.some(l => takenSleutel(v, l.id) === k) && !D.takenlijsten[k].verhuis) delete D.takenlijsten[k];

      for (const [k, info] of Object.entries(D.takenlijsten)) {
        if (!k.startsWith(v.id + "|") || !info.lijst || !overzicht(info.lijst) || overzicht(info.lijst).slot) continue;
        const lijstId = idVan(k), ov = info.lijst, bekend = new Set(info.bekend || []);
        const gekoppeld = () => alles().filter(x => x.ext?.bron === k);
        // extra slot: kenden we veel taken, maar staat er hier (nog) niets gekoppeld, dan is de lijst waarschijnlijk niet geladen — overslaan
        if (bekend.size > 5 && gekoppeld().length === 0 && !alles().some(x => x.overzicht === ov && !x.ext && x.status !== "klaar")) { r.fouten.push(`„${info.naam}”: de taken van deze lijst zijn hier nog niet geladen; voor de zekerheid niets afgestemd.`); continue; }
        // hier naar een andere lijst verplaatst: daar weghalen (in de nieuwe lijst gaat hij eventueel naar diens koppeling)
        for (const x of gekoppeld().filter(x => x.overzicht !== ov)) { await verwijderTaak(v, lijstId, x.ext.id); delete x.ext; r.weg++; }

        const ext = (await haalTaken(v, lijstId)).map(e => extVan(e, v.soort)), daar = new Map(ext.map(e => [e.id, e]));
        // v206: koppelingen die door de oude fout (vóór v204) verloren gingen eerst herstellen — vóór "hier weggegooid → daar ook",
        // anders zou een taak waarvan alleen de koppeling kwijt is in Google weggegooid worden. Eén keer per lijst, of met de knop.
        if (info.herstelV !== HERSTELV || herstel) {
          const uit = herstelKoppelingen(k, ov, ext, info, v.soort);
          r.gekoppeld += uit.gekoppeld; r.samengevoegd += uit.samengevoegd;
          info.herstelV = HERSTELV;
          const nog = new Set(info.bekend || []); for (const id of [...bekend]) if (!nog.has(id)) bekend.delete(id);
        }
        const hierIds = new Set(gekoppeld().map(x => x.ext.id));
        // Veiligheidsstop: verdwijnt in één keer meer dan de helft van de bekende taken (aan één kant), dan is er
        // waarschijnlijk iets niet goed geladen. Dan niets weggooien en het melden.
        const weghier = ext.filter(e => bekend.has(e.id) && !hierIds.has(e.id));
        const wegdaar = [...hierIds].filter(id => !daar.has(id));
        const teVeel = (n) => n > 3 && n > bekend.size / 2;
        if (teVeel(weghier.length) || teVeel(wegdaar.length)) {
          // niets weggooien, en laten zien wélke taken het zijn, zodat je per taak kunt kiezen (🔔 → Details)
          const tekst = `„${info.naam}”: ${Math.max(weghier.length, wegdaar.length)} taken lijken weg; voor de zekerheid niets weggegooid. Kies per taak wat ermee moet (Details).`;
          r.fouten.push(tekst);
          r.twijfel.push({ tekst, details: { k, naam: info.naam, soort: v.soort,
            weghier: weghier.map(e => ({ id: e.id, titel: e.titel || "(zonder titel)" })).slice(0, 100),
            wegdaar: gekoppeld().filter(x => wegdaar.includes(x.ext.id)).map(x => ({ id: x.id, titel: x.titel })).slice(0, 100) } });
          continue;
        }
        // hier weggegooid → daar ook. Een project dat hier weg is maar waarvan de taken blijven: die taken eerst
        // los hangen, anders gooit Google ze met hun ouder mee weg.
        for (const e of weghier) {
          for (const c of ext.filter(c => c.parent === e.id && hierIds.has(c.id))) { await verplaatsTaak(v, lijstId, c.id, ""); c.parent = ""; }
          await verwijderTaak(v, lijstId, e.id); daar.delete(e.id); r.weg++;
        }
        // taken die daar subtaken kregen, worden hier projecten
        const ouders = new Set(ext.map(e => e.parent).filter(Boolean));
        for (const t of D.taken.filter(t => t.ext?.bron === k && ouders.has(t.ext.id))) maakProject(t);

        // bestaande: vergelijken (projecten eerst, zodat subtaken hun project kunnen vinden)
        const zoekWeg = [];   // daar niet (meer) gevonden: NOOIT vanzelf hier weggooien — de eigenaar kiest (melding met details)
        for (const x of [...D.projecten.filter(p => p.ext?.bron === k), ...D.taken.filter(t => t.ext?.bron === k)]) {
          const e = daar.get(x.ext.id); daar.delete(x.ext.id);
          if (!e) { if (x.status === "klaar") delete x.ext; else zoekWeg.push(x); continue; }
          const h = hier(x, k, v.soort), sDaar = staat(e), sHier = staat(h);
          if (sDaar === sHier) { x.ext.h = sDaar; continue; }
          if (sDaar !== x.ext.h && sHier === x.ext.h) { neemOver(x, e, k); x.ext.h = staat(hier(x, k, v.soort)); r.bij++; }   // alleen daar gewijzigd
          else {                                                                                       // hier gewijzigd (of allebei: Tijdkompas wint)
            x.ext.id = await zetTaak(v, lijstId, h, x.ext.id);
            if (v.soort === "google" && (h.parent || "") !== (e.parent || "")) await verplaatsTaak(v, lijstId, x.ext.id, h.parent || "");
            x.ext.h = sHier; r.naar++;
          }
        }
        if (zoekWeg.length) {
          const tekst = `„${info.naam}”: ${zoekWeg.length} ${zoekWeg.length === 1 ? "taak of project staat" : "taken of projecten staan"} niet meer in ${v.soort === "google" ? "Google Taken" : "To Do"}; hier is niets weggegooid. Kies per taak wat ermee moet (Details).`;
          r.fouten.push(tekst);
          r.twijfel.push({ tekst, details: { k, naam: info.naam, soort: v.soort, weghier: [], wegdaar: zoekWeg.map(x => ({ id: x.id, titel: x.titel })).slice(0, 100) } });
        }
        // nieuw daar → hier (afgeronde taken van vroeger laten we liggen). Eerst het bovenste niveau, dan subtaken.
        // Slot 1: wat al ergens gekoppeld is (ook in een andere lijst), of wat je bewust oversloeg, nooit opnieuw binnenhalen
        const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
        const alGekoppeld = new Set(alles().filter(x => x.ext?.id).map(x => x.ext.id)), daarIds = new Set(ext.map(e => e.id));
        let nieuwDaar = [...daar.values()].filter(e => !e.klaar && !bekend.has(e.id) && !alGekoppeld.has(e.id) && !(info.overslaan || []).includes(e.id));
        // Slot 2: staat er hier al een open item met dezelfde titel dat (nog) nergens daar aan hangt, dan dát koppelen i.p.v. een kopie maken
        nieuwDaar = nieuwDaar.filter(e => {
          const x = alles().find(x => x.overzicht === ov && x.status !== "klaar" && norm(x.titel) === norm(e.titel) && (!x.ext || (x.ext.bron === k && !daarIds.has(x.ext.id))));
          if (!x) return true;
          x.ext = { bron: k, id: e.id, h: staat(hier(x, k, v.soort)) }; r.bij++; return false;
        });
        // Slot 3: een plotselinge stortvloed van nieuwe taken is nooit normaal — dan niets binnenhalen en het jou laten kiezen
        const mag = new Set(info.binnenhalen || []), twijfelNieuw = nieuwDaar.filter(e => !mag.has(e.id));
        if (twijfelNieuw.length > 10) {
          const tekst = `„${info.naam}”: ${twijfelNieuw.length} taken staan in ${v.soort === "google" ? "Google Taken" : "To Do"} maar niet in Tijdkompas; voor de zekerheid niets binnengehaald. Kies per taak (Details).`;
          r.fouten.push(tekst);
          r.twijfel.push({ tekst, details: { k, naam: info.naam, soort: v.soort, weghier: [], wegdaar: [], nieuw: twijfelNieuw.map(e => ({ id: e.id, titel: e.titel || "(zonder titel)" })).slice(0, 150) } });
          nieuwDaar = nieuwDaar.filter(e => mag.has(e.id));
        }
        if (info.binnenhalen) info.binnenhalen = info.binnenhalen.filter(id => !nieuwDaar.some(e => e.id === id));
        for (const e of [...nieuwDaar.filter(e => !e.parent), ...nieuwDaar.filter(e => e.parent)]) {
          const basis = { overzicht: ov, titel: e.titel || "(zonder titel)", notitie: e.notitie, deadline: e.deadline,
                          ...(e.ster ? { urgent: true, belangrijk: true } : {}) };
          let x;
          if (!e.parent && ouders.has(e.id)) x = nieuwProject(basis);
          else {
            const p = e.parent ? D.projecten.find(p => p.ext?.bron === k && p.ext.id === e.parent) : null;
            x = nieuweTaak({ ...basis, project: p?.id || null, wie: [mijnId()] });
          }
          x.ext = { bron: k, id: e.id, h: staat(hier(x, k, v.soort)) }; r.binnen++;
        }
        // nieuw hier → daar: eerst projecten (open), dan taken (open en bij jou), zodat subtaken hun ouder hebben
        for (const x of [...D.projecten.filter(p => p.overzicht === ov && !p.ext && p.status !== "klaar"),
                         ...D.taken.filter(t => t.overzicht === ov && !t.ext && t.status !== "klaar" && isMijn(t))]) {
          const h = hier(x, k, v.soort);
          x.ext = { bron: k, id: await zetTaak(v, lijstId, h), h: staat(h) }; r.naar++;
        }
        info.bekend = gekoppeld().map(x => x.ext.id);
      }
    } catch (e) { e instanceof VerlopenFout ? r.verlopen.push(v) : isNetwerkFout(e) ? r.netwerk.push(v) : r.fouten.push(`${v.email}: ${e.message}`); }
  }
  D.takenSync = new Date().toISOString();
  bewaar();
  return r;
}

/**
 * Besluit over één taak uit een "taken lijken weg"-melding (de veiligheidsstop hierboven).
 * kant "daar": de taak staat nog in Google/To Do maar niet meer in Tijdkompas (id = extern id) — keuze terug | voltooid | verwijder
 * kant "hier": de taak staat in Tijdkompas maar niet meer daar (id = Tijdkompas-id) — keuze bewaar | voltooid | verwijder
 */
export async function takenBesluit(k, kant, id, keuze) {
  const D = d(), info = D.takenlijsten?.[k];
  if (kant === "hier") {
    const x = alles().find(x => x.id === id); if (!x) return;
    if (x.ext?.bron === k) delete x.ext;                    // los van de verdwenen taak daar
    if (keuze === "voltooid" && x.status !== "klaar") rondAf(x, null);
    else if (keuze === "verwijder") verwijder(x);
    // "bewaar": open en van jou → bij de volgende afstemming komt hij daar opnieuw te staan
    bewaar(); return;
  }
  if (!info) throw new Error("Deze koppeling bestaat niet meer");
  if (kant === "nieuw") {   // nieuw daar: binnenhalen (bij de volgende afstemming), voorgoed overslaan, of daar verwijderen
    if (keuze === "haal") info.binnenhalen = [...new Set([...(info.binnenhalen || []), id])].slice(-300);
    else {
      if (keuze === "verwijder") { const v = takenVerbindingVan(k); if (!v) throw new Error("Log opnieuw in bij je takenlijst (Instellingen → Agenda's & accounts)"); await verwijderTaak(v, idVan(k), id); }
      info.overslaan = [...new Set([...(info.overslaan || []), id])].slice(-1000);
      info.bekend = (info.bekend || []).filter(b => b !== id);
    }
    bewaar(); return;
  }
  if (keuze === "terug") { info.bekend = (info.bekend || []).filter(b => b !== id); bewaar(); return; }   // komt bij de volgende afstemming binnen
  const v = takenVerbindingVan(k); if (!v) throw new Error("Log opnieuw in bij je takenlijst (Instellingen → Agenda's & accounts)");
  const lijstId = idVan(k);
  if (keuze === "verwijder") await verwijderTaak(v, lijstId, id);
  else if (keuze === "voltooid") {
    const e = (await haalTaken(v, lijstId)).map(e => extVan(e, v.soort)).find(e => e.id === id);
    if (e) await zetTaak(v, lijstId, { titel: e.titel, notitie: e.notitie, deadline: e.deadline, klaar: true, ...(e.ster !== undefined ? { ster: e.ster } : {}), ...(e.parent ? { parent: e.parent } : {}) }, id);
  }
  // terug (en na verwijderen/voltooien): niet meer als "bekend" tellen → een open taak komt bij de volgende afstemming binnen
  info.bekend = (info.bekend || []).filter(b => b !== id);
  bewaar();
}

/**
 * Dubbelingen in Google Taken / To Do opruimen (per gekoppelde lijst). Per titel (+ bovenliggende taak bij Google) blijft
 * één open exemplaar: bij voorkeur dat aan een item in Tijdkompas hangt. Items hier die aan een weggehaald exemplaar
 * hingen, gaan naar het exemplaar dat blijft. Eerst plan() (alleen kijken), dan uitvoeren(plan).
 */
export async function dubbelDaar() {
  const D = d(), plan = [];
  for (const [k, info] of Object.entries(D.takenlijsten || {})) {
    const v = takenVerbindingVan(k); if (!v || !info.lijst) continue;
    const ext = (await haalTaken(v, idVan(k))).map(e => extVan(e, v.soort)).filter(e => !e.klaar);
    const hier = new Set(alles().filter(x => x.ext?.bron === k).map(x => x.ext.id));
    const groepen = new Map(), norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
    for (const e of ext) { const g = norm(e.titel) + "|" + (e.parent || ""); if (!groepen.has(g)) groepen.set(g, []); groepen.get(g).push(e); }
    const weg = [], naar = new Map(), heeftKind = new Set(ext.map(e => e.parent).filter(Boolean));
    for (const g of groepen.values()) {
      if (g.length < 2) continue;
      const houd = g.find(e => hier.has(e.id)) || g[0];
      // alleen kopieën die hier nergens aan hangen en geen subtaken hebben: zo raakt hier nooit iets los
      for (const e of g) if (e !== houd && !hier.has(e.id) && !heeftKind.has(e.id)) { weg.push({ id: e.id, titel: e.titel }); naar.set(e.id, houd.id); }
    }
    if (weg.length) plan.push({ k, naam: info.naam, soort: v.soort, weg, naar });
  }
  return plan;
}
export async function dubbelDaarUitvoeren(plan) {
  let n = 0;
  for (const p of plan) {
    const v = takenVerbindingVan(p.k); if (!v) continue;
    const info = d().takenlijsten?.[p.k];
    // eerst hier omhangen, dan daar weghalen (zo raakt hier niets 'weg')
    for (const x of alles().filter(x => x.ext?.bron === p.k && p.naar.has(x.ext.id))) x.ext.id = p.naar.get(x.ext.id);
    bewaar();
    for (const e of p.weg) {
      // kinderen van een weg te halen ouder eerst los hangen (Google gooit ze anders mee weg)
      await verwijderTaak(v, idVan(p.k), e.id); n++;
      if (info) info.bekend = (info.bekend || []).filter(b => b !== e.id);
    }
    bewaar();
  }
  return n;
}

// ---------- v225: een lijst verhuizen naar een andere takenlijst (Google Taken ↔ Microsoft To Do, of een ander account) ----------
/**
 * Brendan (14 dec 2026): een lijst moet van Google Taken naar To Do (of andersom) kunnen zonder dat er iets verloren gaat.
 * Alles wat Tijdkompas extra bewaart (matrix, duur, streefdatum, wie, wacht op, AI, bestanden…) staat bij de taak in Tijdkompas,
 * en bij een schil-lijst ook in tijdkompas-lijsten.json in je map (sinds v225 los van de dienst): dat gaat dus vanzelf mee.
 * Deze stap verhuist de koppeling, veilig:
 *  1. eerst elke open taak (van jou) en elk open project bij de nieuwe dienst aanmaken (Google Taken: taken onder hun project;
 *     To Do: ⭐ belangrijk = matrix „Nu doen”, geen subtaken);
 *  2. dan teruglezen: elke taak moet daar staan zoals Tijdkompas hem schreef;
 *  3. pas dan de koppeling omzetten: de lijst hangt aan de nieuwe takenlijst; de oude takenlijst los (bekend leeg, zodat afstemmen
 *     daar nooit iets weghaalt). Hing de lijst aan een agenda van het oude account, dan voortaan aan de hoofdagenda van het nieuwe.
 * Bij de oude dienst wordt NIETS weggehaald; dat kan daarna alleen met jouw akkoord (oudeTakenWeghalen). Mislukt stap 1 of 2, dan
 * verandert er niets aan de koppeling; wat al aangemaakt was, wordt bij de volgende poging hergebruikt (verhuis.ids bij de takenlijst).
 * naar = sleutel "account|lijst" van een bestaande takenlijst, of { nieuw: verbinding-id, naam } voor een nieuwe takenlijst.
 * → { naarK, n, oud: { k, naam, soort, n } | null, agenda }
 */
const hoofdAgendaVan = (accId) => {
  const al = Object.entries(d().agendas || {}).filter(([k, a]) => k.startsWith(accId + "|") && a.schrijf);
  return (al.find(([, a]) => a.primair) || al[0])?.[0] || "";
};
const dienstVan = (soort) => soort === "ms" ? "To Do" : "Google Taken";
export async function lijstVerhuizen(lijstId, naar) {
  afstemmen.tot = Date.now() + 90e3;
  try { return await lijstVerhuizenNu(lijstId, naar); } finally { afstemmen.tot = 0; }
}
async function lijstVerhuizenNu(lijstId, naar) {
  const D = d(); D.takenlijsten ||= {};
  const o = overzicht(lijstId); if (!o) throw new Error("deze lijst bestaat niet");
  if (o.opslag) throw new Error("deze lijst staat in je Drive/OneDrive (oude manier); verhuizen kan alleen bij lijsten in Tijdkompas");
  const oudK = takenlijstVan(lijstId);
  let naarK = typeof naar === "string" ? naar : "";
  const v = naarK ? takenVerbindingVan(naarK) : takenVerbindingen().find(x => x.id === naar?.nieuw);
  if (!v) throw new Error("die takenlijst hoort bij een account dat hier niet (meer) gekoppeld is");
  if (naarK && naarK === oudK) throw new Error("de lijst hangt al aan die takenlijst");
  // een vorige poging naar een nieuwe takenlijst: die hergebruiken (geen tweede lijst maken), als hij er bij de dienst nog is
  if (!naarK) {
    const vorige = Object.entries(D.takenlijsten).filter(([k, x]) => k.startsWith(v.id + "|") && x.verhuis?.lijst === lijstId && x.verhuis?.nieuw && !x.lijst).map(([k]) => k);
    if (vorige.length) {
      const er = new Set((await takenlijsten(v)).map(l => takenSleutel(v, l.id)));
      naarK = vorige.find(k => er.has(k)) || "";
      for (const k of vorige) if (!er.has(k)) delete D.takenlijsten[k];   // bij de dienst weggehaald: vergeten (er hing nog niets aan)
    }
  }
  if (!naarK) {
    const naam = String(naar?.naam || o.naam || "Tijdkompas");
    naarK = takenSleutel(v, await maakTakenlijst(v, naam));
    D.takenlijsten[naarK] = { lijst: "", bekend: [], naam, standaard: false, account: v.email, accountSoort: v.soort, verhuis: { lijst: lijstId, nieuw: true, ids: {} } };
    bewaar();
  }
  const info = D.takenlijsten[naarK]; if (!info) throw new Error("die takenlijst is (nog) niet bekend; synchroniseer eerst je taken");
  if (info.lijst && info.lijst !== lijstId) throw new Error(`die takenlijst hoort al bij „${overzicht(info.lijst)?.naam || "een andere lijst"}”`);
  const tlId = idVan(naarK), soort = v.soort;
  info.verhuis = { ...(info.verhuis || {}), lijst: lijstId, ids: { ...(info.verhuis?.lijst === lijstId ? info.verhuis.ids || {} : {}) }, t: new Date().toISOString() };
  const ids = info.verhuis.ids, verwacht = new Map();
  try {
    // 1. aanmaken (of, na een vorige poging, bijwerken wat er al staat)
    const daar = new Map((await haalTaken(v, tlId)).map(e => [e.id, extVan(e, soort)]));
    for (const x of Object.keys(ids)) if (!daar.has(ids[x])) delete ids[x];
    // (een taak die een gelinkt account met zíjn takenlijst bijhoudt, blijft van hem)
    const vanAnder = (x) => x.ext && x.ext.bron !== oudK && x.ext.bron !== naarK && !takenVerbindingen().some(w => x.ext.bron.startsWith(w.id + "|"));
    const projecten = D.projecten.filter(p => p.overzicht === lijstId && p.status !== "klaar" && !vanAnder(p));
    // wat nu in de oude takenlijst staat (ook een taak voor de AI die daar al stond), plus je eigen open taken
    const taken = D.taken.filter(t => t.overzicht === lijstId && t.status !== "klaar" && !vanAnder(t) && (isMijn(t) || (oudK && t.ext?.bron === oudK)));
    for (const x of [...projecten, ...taken]) {
      const h = { titel: x.titel || "(zonder titel)", notitie: x.notitie || "", deadline: x.deadline || "", klaar: false };
      if (soort === "google" && x.type === "taak" && x.project && ids[x.project]) h.parent = ids[x.project];
      if (soort === "ms") h.ster = !!(x.urgent && x.belangrijk);
      verwacht.set(x.id, h);
      const e = ids[x.id] ? daar.get(ids[x.id]) : null;
      if (e && staat(e) === staat(h)) continue;
      ids[x.id] = await zetTaak(v, tlId, h, ids[x.id]);
      if (soort === "google" && e && (h.parent || "") !== (e.parent || "")) await verplaatsTaak(v, tlId, ids[x.id], h.parent || "");
    }
    // 2. teruglezen: alles moet er staan zoals Tijdkompas het schreef
    const terug = new Map((await haalTaken(v, tlId)).map(e => [e.id, extVan(e, soort)]));
    const mis = [...verwacht].filter(([x, h]) => { const e = terug.get(ids[x]); return !e || staat(e) !== staat(h); });
    if (mis.length) {
      for (const [x] of mis) if (!terug.has(ids[x])) delete ids[x];
      const namen = mis.slice(0, 3).map(([x]) => `„${alles().find(y => y.id === x)?.titel || x}”`).join(", ");
      throw new Error(`${mis.length} ${mis.length === 1 ? "taak staat" : "taken staan"} (nog) niet goed in ${dienstVan(soort)} (${namen}${mis.length > 3 ? ", …" : ""}); er is niets omgezet. Probeer het opnieuw`);
    }
  } catch (e) {
    if (/er is niets omgezet/.test(e?.message || "")) throw e;
    const f = new Error(`${e instanceof VerlopenFout ? `de verbinding met ${v.email} is verlopen (opnieuw verbinden in Instellingen)` : isNetwerkFout(e) ? "geen verbinding" : e?.message || e}; er is niets omgezet. Wat al in ${dienstVan(soort)} staat, gebruikt Tijdkompas bij de volgende poging opnieuw`);
    f.cause = e; throw f;
  } finally { bewaar(); }
  // 3. omzetten
  const nu = new Date().toISOString(), oud = oudK ? D.takenlijsten[oudK] : null;
  const oudIds = alles().filter(x => x.overzicht === lijstId && x.ext?.bron === oudK).map(x => x.ext.id);
  if (oud) { oud.lijst = ""; oud.uit = true; oud.bekend = []; oud.verhuisd = { naar: naarK, lijst: lijstId, ids: oudIds, t: nu }; }
  for (const x of alles().filter(x => x.overzicht === lijstId)) {
    if (verwacht.has(x.id)) x.ext = { bron: naarK, id: ids[x.id], h: staat(verwacht.get(x.id)) };
    else if (x.ext && oudK && x.ext.bron === oudK) delete x.ext;   // afgerond of niet van jou: niet bij de nieuwe dienst (zoals bij afstemmen);
  }                                                                // een koppeling van een gelinkt account (zijn takenlijst) blijft van hem
  Object.assign(info, { lijst: lijstId, uit: false, bekend: [...verwacht.keys()].map(x => ids[x]), herstelV: HERSTELV });
  delete info.verhuis;
  let agenda = "";
  const oudAcc = oudK ? oudK.slice(0, oudK.indexOf("|")) : "";
  if (oudAcc && oudAcc !== v.id && String(o.doelAgenda || "").startsWith(oudAcc + "|")) { agenda = hoofdAgendaVan(v.id); if (agenda) o.doelAgenda = agenda; }
  bewaar();
  return { naarK, n: verwacht.size, oud: oud ? { k: oudK, naam: oud.naam || "", soort: oud.accountSoort || "", n: oudIds.length } : null, agenda };
}
/** Takenlijsten waar na een verhuizing nog de oude taken staan (niets weggehaald): [{ k, naam, soort, account, n, naar, t }] */
export const verhuisdeLijsten = (lijstId) => Object.entries(d().takenlijsten || {}).filter(([, x]) => x?.verhuisd && (!lijstId || x.verhuisd.lijst === lijstId))
  .map(([k, x]) => ({ k, naam: x.naam || "", soort: x.accountSoort || "", account: x.account || "", n: (x.verhuisd.ids || []).length, naar: x.verhuisd.naar, t: x.verhuisd.t }));
/** Na akkoord van de gebruiker: de verhuisde taken bij de oude dienst weghalen (alleen díe taken, alleen als de oude lijst los is) */
export async function oudeTakenWeghalen(oudK) {
  const info = d().takenlijsten?.[oudK];
  if (!info?.verhuisd) throw new Error("er is daar niets meer om weg te halen");
  if (info.lijst) throw new Error("die takenlijst hangt weer aan een lijst; weghalen kan dan niet");
  const v = takenVerbindingVan(oudK); if (!v) throw new Error("dat account is hier niet gekoppeld (Instellingen → Agenda's & accounts)");
  let n = 0; const rest = [];
  for (const id of info.verhuisd.ids || []) {
    try { await verwijderTaak(v, idVan(oudK), id); n++; }
    catch (e) { rest.push(id); if (e instanceof VerlopenFout || isNetwerkFout(e)) { rest.push(...info.verhuisd.ids.slice(info.verhuisd.ids.indexOf(id) + 1)); break; } }
  }
  if (rest.length) info.verhuisd.ids = rest; else delete info.verhuisd;
  bewaar();
  return { n, rest: rest.length };
}
/** De oude taken laten staan en de melding weghalen */
export function oudeTakenLaten(oudK) { const info = d().takenlijsten?.[oudK]; if (info?.verhuisd) { delete info.verhuisd; bewaar(); } }
