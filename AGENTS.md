# AGENTS.md — werken aan Tijdkompas (voor elke AI)

Dit bestand is voor iedere AI die onderhoud doet aan deze repo (Claude, Grok, Gemini, ChatGPT, …).
Lees het helemaal voordat je iets wijzigt. Mensen-uitleg staat in `README.md`; de koppeling waarmee een
AI taken krijgt staat in `ai.md`.

## Wat het is
Tijdkompas is een planner (taken, projecten, agenda, boodschappen, AI-agenten) als **statische web-app
zonder build-stap**, live op https://brennyc86.github.io/tijdkompas/ (GitHub Pages vanaf `main`).
Taal in code, commentaar, commits en UI: **Nederlands**.

## Bestanden
| Bestand | Wat |
|---|---|
| `index.html` | schil, navigatie (`#nav`), Content-Security-Policy |
| `js/app.js` | alle schermen (`weergaves = { vandaag, taken, …, ai, instellingen }`), knoppen via `data-actie` |
| `js/data.js` | datamodel en lokale opslag (`opslag`, `bewaar()`) |
| `js/cloud.js` | Firebase: inloggen, Firestore-opslag per lijst (`lijsten/<id>/items`), delen, AI-link |
| `js/takensync.js` | synchronisatie met Google Taken / Microsoft To Do |
| `js/koppeling.js`, `js/sync.js` | Google Agenda / Outlook-koppeling |
| `js/schijf.js` | lijsten in eigen Drive/OneDrive |
| `js/veilig.js` | ontsmetten van alles wat van buiten komt |
| `style.css` | alle opmaak |
| `sw.js` | service worker; `CACHE`-naam `tijdkompas-vNNN` = het versienummer dat de gebruiker ziet |
| `worker/agenda-doorgeef.js` | Cloudflare Worker ("doorgeefluik"); wordt **door de eigenaar** handmatig uitgerold |
| `firestore.rules` | beveiligingsregels; worden **door de eigenaar** uitgerold |
| `tests/veiligheid.mjs` | veiligheidstest (draait ook in GitHub Actions) |
| `tests/ai-terug.mjs` | test terugsturen/antwoorden/goedkeuren van AI-taken en de 'aandacht' (seintje) op de AI-link, het versleuteld vastleggen van het seintje, en dat alleen je eigen Tijdkompas een agent aanstuurt (gedeelde lijsten, `ai.door`, berichten van een medelid) (ook in Actions) |
| `tests/worker-gebruik.mjs` | test van het doorgeefluik zonder uitrollen (Firestore en AI nagebootst): het veld `gebruik` in meldingen (ontsmetten, niet bij `wachtend`, telt niet voor de daglimiet) en het meten van limieten/tokens/tegoed in de automatische routes (ook in Actions) |
| `tests/worker-sein.mjs` | test van het doorgeefluik zonder uitrollen: het seintje van een agent staat bij de AI-link alleen versleuteld (`/sein/versleutel` alleen met geldig ID-token, blob alleen voor die ene AI-link, nooit een API-sleutel of webhook-adres in antwoorden of meldingen) (ook in Actions) |
| `tests/netwerk.mjs` | test dat een netwerkstoring (offline, net wakker: "Failed to fetch") geen foutmelding geeft maar als `NetwerkFout` terugkomt (ook in Actions) |
| `tests/mobiel-nav.mjs` | browsertest (Playwright, lokaal; niet in Actions): op telefoonformaat elk menu-item onderin aantikken met rijke data, controleren dat niets over de onderbalk ligt (ook geen weggegane melding), tikvlakken ≥ 44 px en dat de juiste pagina opent |

## Vaste regels bij elke wijziging
1. Syntax checken: `node --check js/<bestand>.js`.
2. Versie ophogen: in `sw.js` `tijdkompas-vNNN` → `vNNN+1`. Noem dat nummer in je oplevering.
3. Veiligheidstest: `cd tests && npm install && node veiligheid.mjs > log.txt 2>&1`, en lees het log:
   de laatste regel moet `✓ veiligheidstest geslaagd` zijn en er mag geen `ONVEILIG` of `Error` in staan.
   Gebruik géén `| tail` in een `&&`-keten (dan lijkt een falende test geslaagd).
4. Commit en push naar `main` met een duidelijke Nederlandse omschrijving en je eigen naam als co-auteur.
5. Wijzig je de Worker of `firestore.rules`: zeg dat de eigenaar die opnieuw moet uitrollen.

## Nooit doen
- **Nooit gegevens van de gebruiker automatisch weggooien.** Synchronisatie meldt verschillen (🔔) en
  laat de gebruiker kiezen. Er zijn herstelpunten (IndexedDB), maar ga er niet op leunen.
- Niets synchroniseren, opruimen of AI-meldingen verwerken voordat alle lijsten echt geladen zijn
  (`magAfstemmen()` / `allesEchtGeladen()` in `js/cloud.js`).
- Geen API-sleutels, wachtwoorden, de geheime AI-link of ntfy-onderwerpen in code of commits.
- Geen externe scripts toevoegen zonder ze in de CSP en de veiligheidstest op te nemen.
- Geen automatische herlaad van de pagina bij een nieuwe versie (dat veroorzaakte eerder dataverlies).

## Werkwijze met de eigenaar
- Taken komen via Tijdkompas zelf (zie `ai.md`): knip grotere opdrachten eerst op in taken, communiceer
  per taak, zet af werk op "beoordelen" en rond nooit zelf een project af.
- Staat iets in een test-/schaduwomgeving: deeltaak "Live zetten …" toevoegen; pas live na de knop 🚀.
- Twijfel je of een andere AI iets beter kan: stel voor om er een aparte taak voor die AI van te maken,
  en wacht op toestemming van de eigenaar.
