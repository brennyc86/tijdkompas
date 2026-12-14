// Tijdkompas — v225: je hoofdopslag verhuizen (Google Drive ↔ OneDrive) met ALLES erin.
//
// Brendan (14 dec 2026): "het doel is dit [Microsoft/OneDrive] net zo goed te laten werken als Google en daarbij dus zorgen dat de
// data om van google naar microsoft te komen of andersom opgeslagen staat op de drive". Wisselt je hoofdopslag van plek
// (kiesHoofdopslag in profiel.js), dan gaat mee, in deze volgorde, en elk stuk teruggelezen en vergeleken:
//   1. de kopie van je gegevens, LEESMIJ, het overzicht en de kopie van gedeelde lijsten (schil.js kopieer)
//   2. je sleutelkluis, samengevoegd met een kluis die daar al stond (kluis.js kluisNaar; deze kluis blijft nog waar hij is)
//   3. tijdkompas-lijsten.json (schil-lijsten), samengevoegd uit al je mappen (schillijst.js lijstbestandNaar)
//   4. tijdkompas-bron.json (testversie 'Firestore niet meer gebruiken'), als die op dit apparaat aan staat
//   5. de andere bestanden in de map: herstelpunt-kopieën (tijdkompas-herstelpunt-voor-vNNN.json), het archief van Firestore,
//      kopieën van je gelinkte accounts, oude kluizen … (alleen .json/.txt; wat er al gelijk staat wordt overgeslagen)
//   6. de submap Bestanden: elk bestand bij je taken (ook uit gedeelde lijsten), per bestand teruggelezen en vergeleken (SHA-256)
//   7. de volledigheidscontrole van v221 op de NIEUWE plek (kopie, gedeelde lijsten en alle bestanden)
// Pas als dat allemaal klopt, geeft verhuisNaar een 'wissel' terug; profiel.js zet dan eerst de wijzer om (één schrijfactie in je
// gebruikersdocument) en daarna de rest op dit apparaat (kluis, plek van je bestanden, de map-bron). Gaat er onderweg iets mis,
// dan gooit verhuisNaar een fout en is er NIETS omgezet. Wat al op de nieuwe plek stond blijft daar: de volgende poging slaat dat
// over (verder waar het bleef). Op de oude plek wordt nooit iets gewist of veranderd; daar komt alleen Tijdkompas-verhuisd.txt.
import { opslag } from "./data.js";
import { kopieer, schrijfInMap, leesUitMap, lijstMap, schilVerbindingen, KOPIE, OVERZICHT, LEESMIJ, GEDEELD, WIJZER, dienstNaam } from "./schil.js";
import { kluis, kluisNaar, kluisWissel, KLUISBESTAND, SLEUTELBESTAND } from "./kluis.js";
import { LIJSTBESTAND, lijstbestandNaar } from "./schillijst.js";
import { BRON, bronStand, bronKeuze, zetBronKeuze, bronBijwerken, bronHaak, stabiel } from "./mapbron.js";
import { bestandenNaarMap, bestandenPlanToepassen } from "./bestanden.js";
import { controleer, samenvatting } from "./volledig.js";
import { VerlopenFout, isNetwerkFout } from "./koppeling.js";

export const VERHUISD = "Tijdkompas-verhuisd.txt";
/** Bestanden die niet als los bestand meegaan: ze worden op de nieuwe plek opnieuw gemaakt of apart (samengevoegd) verhuisd */
const APART = new Set([KOPIE, OVERZICHT, LEESMIJ, GEDEELD, KLUISBESTAND, SLEUTELBESTAND, LIJSTBESTAND, BRON, VERHUISD, WIJZER]);
const MEE = /\.(json|txt)$/i;
const slug = (e) => String(e || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "elders";

/** Staat op dit apparaat voor dit account 'Firestore niet meer gebruiken' (je map als enige bron) aan? */
export const bronHier = (uid) => bronKeuze(uid)?.bron === "map" && bronStand.actief && bronStand.uid === uid;

/**
 * Losse bestanden (herstelpunten, archief, kopieën van gelinkte accounts, oude kluizen …) van de bronnen naar naar.
 * Staat er al een bestand met die naam en dezelfde inhoud: overslaan. Met een andere inhoud: dat op de nieuwe plek blijft staan,
 * de versie van elders komt ernaast als <naam>-van-<account>.<ext>. → { gekopieerd, al }
 */
async function overigeNaar(naar, bronnen, voortgang) {
  let gekopieerd = 0, al = 0;
  const gedaan = new Set();
  for (const v of bronnen) {
    const lijst = (await lijstMap(v)).filter(f => !APART.has(f.naam) && MEE.test(f.naam) && !/^tijdkompas-kopie\.json$|^Tijdkompas-overzicht\.txt$/.test(f.naam));
    for (const f of lijst) {
      if (gedaan.has(v.id + "|" + f.naam)) continue;
      gedaan.add(v.id + "|" + f.naam);
      voortgang({ stap: "overige", naam: f.naam });
      const t = await leesUitMap(v, f.naam);
      if (t == null) continue;
      const daar = await leesUitMap(naar, f.naam);
      if (daar === t) { al++; continue; }
      const p = f.naam.lastIndexOf("."), naam = daar == null ? f.naam : `${f.naam.slice(0, p)}-van-${slug(v.email)}${f.naam.slice(p)}`;
      if (daar != null && (await leesUitMap(naar, naam)) === t) { al++; continue; }
      await schrijfInMap(naar, naam, t, /\.json$/i.test(naam) ? "application/json" : "text/plain; charset=UTF-8");
      if ((await leesUitMap(naar, naam)) !== t) throw new Error(`${naam} op de nieuwe plek komt niet overeen met het origineel`);
      gekopieerd++;
    }
  }
  return { gekopieerd, al };
}

/**
 * Alles naar de map naar kopiëren en controleren, zonder iets om te zetten.
 *  bronnen = de mappen waar je gegevens nu staan (de oude hoofdopslag en je andere mappen op dit apparaat), uid = je account.
 *  voortgang({ stap, i, n, naam }) bij elke stap.
 * → { verslag: [regels], wissel: async () => [regels] } of een fout (dan is er niets veranderd).
 */
export async function verhuisNaar(naar, { bronnen = [], uid = "", voortgang = () => {} } = {}) {
  bronnen = bronnen.filter((v, i, l) => v && v.id !== naar.id && l.findIndex(w => w?.id === v.id) === i);
  const verslag = [], waar = `${naar.email} (${dienstNaam(naar)})`;
  try {
    // 4 vooraf: met de map als enige bron moet de nieuwe plek een eigen map op dit apparaat zijn (niet alleen via losse toegang)
    const bron = bronHier(uid);
    if (bron && !schilVerbindingen().some(v => v.id === naar.id)) throw new Error(`zet eerst bij ${naar.email} 'Je eigen opslag' (map) aan op dit apparaat: je testversie 'Firestore niet meer gebruiken' gaat dan mee`);
    // 1. kopie, LEESMIJ, overzicht, gedeelde lijsten
    voortgang({ stap: "kopie" });
    await kopieer(naar, opslag.d, { altijd: true });
    verslag.push(`Kopie van je gegevens, overzicht, LEESMIJ en gedeelde lijsten staan in ${waar} (gecontroleerd)`);
    // 2. kluis (kopiëren en controleren; omzetten pas bij de wissel)
    let kluisR = null;
    if (kluis.status === "open" && kluis.v?.id !== naar.id) {
      voortgang({ stap: "kluis" });
      kluisR = await kluisNaar(naar);
      if (kluisR) verslag.push(`Je kluis staat in ${naar.email} (${kluisR.items} ${kluisR.items === 1 ? "item" : "items"}, gecontroleerd); de oude kluis${kluisR.van?.email ? ` in ${kluisR.van.email}` : ""} blijft als reserve staan`);
    }
    // 3. schil-lijsten
    voortgang({ stap: "lijsten" });
    const lr = await lijstbestandNaar(naar, bronnen);
    if (lr) verslag.push(`Je schil-lijsten (${lr.lijsten} ${lr.lijsten === 1 ? "lijst" : "lijsten"}, ${lr.items} taken/projecten met matrix, duur, streefdatum, wie en AI) staan in ${LIJSTBESTAND} (gecontroleerd)`);
    // 4. map als enige bron (testversie)
    if (bron) {
      voortgang({ stap: "bron" });
      await bronBijwerken();
      const oud = bronHaak.verbinding();
      const t = oud ? await bronHaak.lees(oud, BRON) : null;
      if (!t) throw new Error(`${BRON} is op de oude plek niet te lezen; er is niets veranderd`);
      await bronHaak.schrijf(naar, BRON, t);
      const terug = await bronHaak.lees(naar, BRON);
      let goed = false; try { goed = stabiel(JSON.parse(terug)) === stabiel(JSON.parse(t)); } catch {}
      if (!goed) throw new Error(`${BRON} op de nieuwe plek komt niet overeen met het origineel; er is niets veranderd`);
      verslag.push(`${BRON} (je map als enige bron) staat in ${naar.email} (gecontroleerd)`);
    }
    // 5. herstelpunten en andere losse bestanden
    voortgang({ stap: "overige" });
    const ov = await overigeNaar(naar, bronnen, voortgang);
    if (ov.gekopieerd || ov.al) verslag.push(`${ov.gekopieerd + ov.al} andere bestanden (herstelpunten, archief, kopieën van je gelinkte accounts…) staan er ook (gecontroleerd)`);
    // 6. bestanden bij taken
    voortgang({ stap: "bestanden" });
    const bp = await bestandenNaarMap(naar, { voortgang });
    if (bp.n) verslag.push(`${bp.n} ${bp.n === 1 ? "bestand" : "bestanden"} bij je taken staan in ${naar.email} › Bestanden (${bp.gekopieerd} gekopieerd, ${bp.al} stonden er al; elk teruggelezen en vergeleken)`);
    // 7. volledigheidscontrole op de nieuwe plek (wijzigde je intussen iets, dan de kopie nog één keer)
    voortgang({ stap: "controle" });
    let st = await controleer(naar, opslag.d, { bestanden: true });
    if (!st.goed && !st.fout && !st.ontbreekt.some(o => o.wat === "bestanden")) { await kopieer(naar, opslag.d, { altijd: true }); st = await controleer(naar, opslag.d, { bestanden: true }); }
    if (st.fout) throw new Error(`controle op de nieuwe plek lukte niet: ${st.fout}`);
    if (!st.goed) throw new Error(`de controle op de nieuwe plek vond nog verschillen (${samenvatting(st).replace(/^⚠️\s*/, "")})`);
    verslag.push("Volledigheidscontrole op de nieuwe plek: " + samenvatting(st));
    const kopie = await leesUitMap(naar, KOPIE);   // laatste zekerheid: de kopie staat er echt
    if (!kopie) throw new Error("de kopie staat niet op de nieuwe plek");
    return {
      verslag,
      /** Pas NA het omzetten van de wijzer: dit apparaat gebruikt voortaan de nieuwe plek */
      wissel: async () => {
        const r = [];
        if (kluisR) { await kluisWissel(kluisR); r.push("Je kluis werkt voortaan vanaf de nieuwe plek"); }
        const n = bestandenPlanToepassen(bp.plan);
        if (n) {
          r.push(`${n} ${n === 1 ? "bestand wijst" : "bestanden wijzen"} voortaan naar de nieuwe plek`);
          await kopieer(naar, opslag.d, { altijd: true }).catch(() => {});   // de kopie met de nieuwe plek van die bestanden
        }
        if (bron) {
          const k = bronKeuze(uid); zetBronKeuze(uid, { ...k, v: naar.id }); bronStand.vId = naar.id;
          await bronBijwerken();   // nu meteen (met de nieuwe wijzer erin) op de nieuwe plek; de oude plek blijft zoals hij was
          r.push(bronStand.fout ? `Let op: ${BRON} op de nieuwe plek bijwerken lukte nog niet (${bronStand.fout}); Tijdkompas probeert het vanzelf opnieuw` : `${BRON} wordt voortaan op de nieuwe plek bijgewerkt`);
          r.push("Gebruik je de testversie 'Firestore niet meer gebruiken' ook op een ander apparaat? Daar blijft hij de oude plek gebruiken tot je hem daar opnieuw instelt");
        }
        return r;
      },
    };
  } catch (e) {
    if (e instanceof VerlopenFout) throw new Error(`de koppeling met ${e.verbinding?.email || "een van je mappen"} is verlopen; verbind opnieuw en probeer het nog eens (er is niets omgezet)`);
    if (isNetwerkFout(e)) throw new Error("even geen verbinding; probeer het straks opnieuw (er is niets omgezet, wat al op de nieuwe plek staat wordt dan overgeslagen)");
    throw e;
  }
}

/** Het briefje op de oude plek (verder wordt daar niets veranderd) */
export const briefje = (naar, nu = new Date()) => `Tijdkompas — verhuisd

Sinds ${nu.toLocaleString("nl-NL")} is de hoofdopslag van je Tijdkompas: ${naar.email} (${naar.soort === "ms" ? "OneDrive, Apps › Tijdkompas" : "Google Drive, map Tijdkompas"}).
Alles is daarheen gekopieerd en gecontroleerd: je gegevens, je sleutelkluis, je schil-lijsten, je bestanden, je herstelpunten
en de andere bestanden uit deze map.

Deze map is niet gewist en wordt niet meer bijgewerkt. Je kunt hem bewaren als reserve of zelf weggooien.
Wil je toch weer deze plek? Kies hem in Tijdkompas opnieuw als hoofdopslag (Instellingen → Agenda's & accounts → Hoofdopslag
van je profiel); Tijdkompas voegt dan samen wat hier staat met wat er sindsdien bijkwam.
`;
