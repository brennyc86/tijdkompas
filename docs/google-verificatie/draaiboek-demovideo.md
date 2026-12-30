# Draaiboek demovideo Google-verificatie (Tijdkompas)

Doel: één doorlopende opname (5 tot 8 minuten) die Google laat zien hoe elke scope gebruikt wordt, en dat elke schrijf- en
verwijderactie echt in het Google-account terechtkomt. Met het testaccount **test@tijdkompas.nl**, op
**https://test.tijdkompas.nl** (de staging-omgeving; zelfde OAuth-client en zelfde code als tijdkompas.nl).

## Vooraf (niet opnemen)

1. Controleer in Google Cloud Console → **Google Auth Platform → Data Access** (of APIs & Services → OAuth consent screen →
   Scopes) dat er precies deze scopes staan, niet meer en niet minder:
   `calendar.readonly`, `calendar.events`, `tasks`, `drive.file`, `drive.appdata` (+ `openid`, `email`, `profile`).
   Ontbreken `drive.file` en/of `drive.appdata`: toevoegen (zijn niet-gevoelig, geen extra beoordeling) en opslaan.
   Staat er iets extra's dat de app niet gebruikt: weghalen.
2. Testaccount klaarzetten:
   - Google-account test@tijdkompas.nl: **2-stapsverificatie uit**, geen telefoonnummer verplicht. Log één keer in vanuit een
     privévenster op een andere computer of browser om te zien dat Google geen "Bevestig dat jij het bent" vraagt.
   - Tijdkompas-toegang van dat account eerst intrekken via https://myaccount.google.com/permissions → Tijdkompas →
     Toegang verwijderen, zodat het toestemmingsscherm in de video weer verschijnt.
   - In Google Agenda van het testaccount 2 of 3 afspraken voor vandaag en morgen (bijv. "Tandarts", "Overleg").
   - In Google Taken een lijst **Demo** met 1 taak (bijv. "Boodschappen doen").
3. Browser: Chrome, venster groot, zoom 100%, adresbalk zichtbaar, geen andere tabbladen of bladwijzers met privégegevens.
   Open vier tabbladen: test.tijdkompas.nl, calendar.google.com, tasks.google.com (of Agenda met het Taken-paneel),
   drive.google.com. Alle drie de Google-tabbladen ingelogd als test@tijdkompas.nl.
4. Opnemen met bijv. OBS of de schermopname van je computer; upload naar YouTube als **Niet vermeld** (Unlisted).
   Engelse ondertitels of tekstvakjes helpen de reviewer (de app is Nederlandstalig); zeg het ook hardop in het Engels als je wilt.

## Opname

1. **Begin**: laat de adresbalk zien met https://test.tijdkompas.nl. Tekstvak: "Tijdkompas staging, same OAuth client as
   tijdkompas.nl". Scroll kort naar onderen en klik op **Privacy** zodat het privacybeleid in beeld is; terug.
2. **Inloggen**: klik **Inloggen met Google** → kies test@tijdkompas.nl. Laat het Google-venster in beeld (scopes
   `openid`, `email`, `profile`).
3. **Toestemming voor alles in één keer**: in de balk bovenin klik **Toestemming geven** (welkomstbalk "geef één keer
   toestemming voor je agenda, taken en Drive-map"). Het toestemmingsscherm van Google opent.
   - Klik op het pijltje of **Alles tonen / Show all** bij elke toestemming zodat elke scope uitgeklapt en leesbaar is;
     klik ook op de naam van de app (Tijdkompas) om de ontwikkelaarsgegevens te tonen. Houd elke uitleg 2 tot 3 seconden in beeld.
   - Je hoort te zien: Google Agenda bekijken (`calendar.readonly`), afspraken bekijken en bewerken (`calendar.events`),
     Google Taken maken/bewerken/verwijderen (`tasks`), alleen bestanden die Tijdkompas maakt in Drive (`drive.file`),
     eigen configuratiegegevens in Drive (`drive.appdata`).
   - Vink alles aan → **Doorgaan / Continue**.
   - Verschijnt er in plaats daarvan geen toestemmingsscherm (toegang stond nog): stop, trek de toegang in (Vooraf punt 2) en begin opnieuw.
4. **`calendar.readonly` (lezen)**: ga naar **Agenda** in het menu. Tekstvak: "calendar.readonly: events from Google Calendar
   shown next to tasks". Laat de afspraken uit Vooraf zien, wissel naar het tabblad calendar.google.com en laat dezelfde
   afspraken zien.
5. **`calendar.events` (maken)**: terug in Tijdkompas, **Agenda** → **＋ Afspraak**. Titel "Demo Google review", tijd vandaag
   over een uur, agenda = de Google-agenda van test@tijdkompas.nl → **Opslaan**. Wissel naar calendar.google.com, ververs (F5):
   "Demo Google review" staat er. Tekstvak: "calendar.events: created in Google Calendar".
6. **`calendar.events` (wijzigen)**: in Tijdkompas de afspraak aanklikken, tijd een uur later zetten (of titel aanpassen) →
   opslaan. In Google Agenda verversen: gewijzigd.
7. **`calendar.events` (verwijderen)**: in Tijdkompas de afspraak aanklikken → **🗑 Afspraak verwijderen**. In Google Agenda
   verversen: weg. Tekstvak: "calendar.events: deleted in Google Calendar".
8. **`tasks` (koppelen en lezen)**: **Instellingen** (tandwiel) → **Agenda's & accounts** → kopje **Takenlijsten: welke hoort
   waarbij?** → bij Google-lijst **Demo** kies **＋ nieuwe lijst „Demo”** → **🔄 Taken synchroniseren**. Ga naar **Taken**:
   "Boodschappen doen" uit Google Taken staat er. Tekstvak: "tasks: Google Tasks list synced".
9. **`tasks` (maken)**: in Tijdkompas met **＋** een taak "Demo task from Tijdkompas" in lijst Demo zetten →
   **Instellingen → Agenda's & accounts → 🔄 Taken synchroniseren**. Wissel naar tasks.google.com, ververs: de taak staat in Demo.
10. **`tasks` (afvinken / wijzigen)**: vink de taak af in Tijdkompas → synchroniseren → in Google Taken staat hij bij Voltooid.
11. **`tasks` (verwijderen)**: open de taak in Tijdkompas en verwijder hem → synchroniseren → in Google Taken verversen: weg.
    Tekstvak: "tasks: deleted in Google Tasks".
12. **`drive.file`**: wissel naar drive.google.com → **Mijn Drive** → map **Tijdkompas** openen: laat de bestanden zien
    (o.a. `tijdkompas-kopie.json`, LEESMIJ). Tekstvak: "drive.file: only files created by Tijdkompas, in its own folder".
13. **`drive.appdata`**: in Drive tandwiel → **Instellingen** → **Apps beheren** → bij Tijdkompas "Verborgen app-gegevens"
    (hidden app data) laten zien. Tekstvak: "drive.appdata: hidden app folder, key of the user's encrypted vault".
14. **Toegang intrekken**: in Tijdkompas **Instellingen → Agenda's & accounts → Ontkoppelen** bij test@tijdkompas.nl laten zien
    (hoeft niet echt te klikken), en https://myaccount.google.com/permissions met Tijdkompas erin.
15. **Einde** (variant D, zie antwoord-google.md): tekstvak "Tijdkompas never uses Google user data to train AI models and never
    sells or shares it. Google Calendar data is never sent to an AI. Only a task the user assigns to their own AI agent is sent, to the
    AI service the user connected. See privacy policy section 'AI and data from your Google account'."

Niet in beeld: de AI-pagina, je eigen account, wachtwoorden, mails.

## Scope-gelijkheid en "geen niet-geverifieerde scopes in productie"

- **Wat de app vraagt** (js/koppeling.js, `G_SCOPES`): `openid email profile`, `calendar.readonly`, `calendar.events`,
  `tasks`, `drive.appdata`, `drive.file`. Dus vijf API-scopes, niet drie. De drie gevoelige zijn `calendar.readonly`,
  `calendar.events` en `tasks`; de twee Drive-scopes zijn niet-gevoelig, maar moeten wél in de lijst in de Cloud Console staan,
  anders klopt "precies gelijk" niet. Dat is mogelijk de reden van de opmerking. Controle: Vooraf punt 1.
- **Niet-geverifieerde scopes in productie.** tijdkompas.nl vraagt deze gevoelige scopes al, terwijl ze nog niet geverifieerd zijn
  (gebruikers zien daardoor de waarschuwing "Google heeft deze app niet geverifieerd", en er geldt een limiet van 100 gebruikers).
  Google bedoelt in deze standaardtekst vooral: zet geen **nieuwe** scopes live terwijl ze in beoordeling zijn, en maak de video
  op staging. Advies: tijdens de beoordeling niets aan de scopes veranderen, de video op test.tijdkompas.nl opnemen, en de status
  op "In Production" laten staan (niet terug naar "Testing"). Ik zie geen reden om de Google-koppeling op live tijdelijk uit te zetten,
  tenzij Google daar expliciet om vraagt.
- test.tijdkompas.nl moet in de Cloud Console bij **Authorized JavaScript origins** van de webclient staan (volgens AGENTS.md is dat
  zo); anders werkt de toestemming op staging niet. Even controleren vóór de opname.
