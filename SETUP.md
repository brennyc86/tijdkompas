# Eenmalige setup: inloggen met Google en Microsoft

Dit doet alleen de **sitebeheerder**, en maar één keer, met het account waarmee het Firebase-project is gemaakt (`brennycc86`).
Gebruikers merken er niets van. Zij klikken alleen in de app op „Inloggen met Google / Microsoft” en, als ze willen, in **⚙️ Instellingen → Koppelingen** op
„Google Agenda koppelen”, „Google Taken koppelen” enzovoort. Google en Microsoft openen dan zelf een venster om toestemming te vragen.

### Overzicht voor de beheerder

| Stap | Waarvoor | Status |
|---|---|---|
| **A** Firebase | inloggen met Google of met een link per e-mail (2b), online opslag, delen | ⚠️ **plak de nieuwste `firestore.rules` opnieuw** (07-12-2026, v153–v159: seintje alleen versleuteld, AI alleen voor je eigen Tijdkompas, loskoppelen aan beide kanten, grenzen; v161: bestanden bij taken; zie de volgorde per pull request) |
| **B** Microsoft-omgeving + app | inloggen met Microsoft (B0: eenmalig een gratis eigen omgeving) | ✅ gedaan — maak het geheim (B2) opnieuw aan als het ooit in een chat of mail heeft gestaan |
| **C-Google** | Google Agenda, Google Taken en Google Drive koppelen | Client ID ✅ ingevuld; controleer de rest van stap C-Google |
| **C-Microsoft** | Outlook-agenda, Microsoft To Do (Outlook-taken) en OneDrive koppelen | ✅ client-ID ingevuld, redirect-URI (SPA) staat |
| **E** Extra afschermen (aanbevolen) | API-sleutel beperken tot deze site; controleren wie bij het Firebase-project kan | zie [E. Extra afschermen](#e-extra-afschermen-aanbevolen-10-minuten) |
| **D** Doorgeefluik (Cloudflare) | Outlook-agenda via een link lezen, én de **abonneer-link** waarmee je je blokken in je werkagenda krijgt (D4) | ⚠️ **plak de nieuwe code in het doorgeefluik** (D1 → Bijwerken; 07-12-2026, v153: seintjes versleuteld, `TK_SLEUTEL` nodig, D6 stap 3; v157: grenzen en `OPENAI_UIDS`, D5; v161: **bestanden bij taken** — KV-namespace met binding `BESTANDEN`, D7) |

**Volgorde bij het uitrollen van v153–v160:** de app mag al live staan; seintjes blijven werken zoals vroeger zolang het
doorgeefluik en de regels nog oud zijn (v160, overgang). Rol daarna **eerst het doorgeefluik** uit (D, met `TK_SLEUTEL`) en
**pas daarna `firestore.rules`** (A). Andersom gaat er niets kapot, maar dan staan seintjes even stil tot ook het doorgeefluik bij is.

**Over de knoppen in deze handleiding:** de Firebase-console is altijd Engels. Google Cloud en Microsoft tonen soms Nederlands, afhankelijk van je instellingen.
Daarom staat elke knop er zo: **English label** (Nederlandse vertaling). Kijk dus naar wat jouw scherm toont.

---

## A. Firebase: inloggen met Google, online opslag en delen (± 10 minuten)

De Firebase-console is in 2025/2026 vernieuwd. Er is geen kopje **Build** meer.
Negeer **Build a backend** en **Firebase Studio**: dat is de AI-bouwer, die heb je niet nodig.
Producten staan links onder **Product categories**: Authentication bij *Security*, Firestore bij *Databases & Storage*. Je kunt ze ook bovenin opzoeken via het zoekveld.

Het makkelijkst zijn de directe links hieronder. Ze zijn gemaakt voor project-ID `brennycc86-apps`.
Zie je na het openen van je project in de adresbalk na `/project/` iets anders staan, bijvoorbeeld `brennycc86-apps-1a2b3`? Dan heeft Firebase er iets achter gezet. Pas het in de links dan even aan.

1. **Project maken**
   - Ga naar https://console.firebase.google.com en klik op **Create a project** (Project maken).
     Heb je het project al gemaakt, zoals `brennycc86-apps`? Open het dan gewoon.
   - Google Analytics mag uit.
2. **Inloggen met Google aanzetten**
   - Ga naar https://console.firebase.google.com/project/brennycc86-apps/authentication en klik op **Get started** (Aan de slag).
   - Open het tabblad **Sign-in method** (Inlogmethode), kies **Google** en zet **Enable** (Inschakelen) aan.
   - Kies bij **Project support email** (Ondersteunings-e-mail) je eigen adres en klik op **Save** (Opslaan).
2b. **Inloggen met een link per e-mail aanzetten** (voor wie geen Google-account heeft; geen Microsoft-registratie nodig)
   - Ga naar https://console.firebase.google.com/project/brennycc86-apps/authentication/providers en klik op **Add new provider** (Nieuwe aanbieder toevoegen) → **Email/Password** (E-mail/wachtwoord).
   - Zet **Email/Password** aan én daaronder **Email link (passwordless sign-in)** (E-maillink, inloggen zonder wachtwoord). Klik op **Save**.
   - Optioneel, mails in het Nederlands: tabblad **Templates** (Sjablonen) → potloodje bij **Template language** (Sjabloontaal) → **Dutch** → **Save**.
   - De mail komt van `noreply@brennycc86-apps.firebaseapp.com` en kan in de spam belanden.
3. **De website toestaan**
   - Blijf op dezelfde pagina en ga naar het tabblad **Settings** (Instellingen), onderdeel **Authorized domains** (Geautoriseerde domeinen).
   - Klik op **Add domain** (Domein toevoegen) en vul `brennyc86.github.io` in.
     Let op: dit is je GitHub-naam, met één c.
   - Voeg op dezelfde manier ook het eigen domein toe: `tijdkompas.nl` en `www.tijdkompas.nl`.
4. **Database maken**
   - Ga naar https://console.firebase.google.com/project/brennycc86-apps/firestore en klik op **Create database** (Database maken).
   - Vraagt hij om een editie, kies dan **Standard edition**.
   - Kies als **Location** (Locatie) `europe-west4 (Netherlands)`.
   - Kies **Start in production mode** (Starten in productiemodus) en klik op **Create** (Maken).
   - Open daarna het tabblad **Rules** (Regels). Vervang alles door de inhoud van [`firestore.rules`](firestore.rules) en klik op **Publish** (Publiceren).
5. **De app registreren**
   - Ga naar https://console.firebase.google.com/project/brennycc86-apps/settings/general.
     Je komt hier ook via het tandwiel naast **Project Overview** (Projectoverzicht) → **Project settings** (Projectinstellingen).
   - Klik onderaan bij **Your apps** (Je apps) op het web-icoon `</>`.
   - Vul bij **App nickname** (Bijnaam) `Tijdkompas` in. Vink **Firebase Hosting** níet aan. Klik op **Register app** (App registreren).
   - Je ziet nu een blok `const firebaseConfig = { apiKey: …, authDomain: …, projectId: …, … }`.
     **Kopieer dat en stuur het naar Claude**, of zet het zelf in `js/config.js` bij `firebase:`.

Klaar: vanaf nu kan iedereen inloggen met Google. Google hoeft daar niets voor goed te keuren, want de site vraagt alleen naam en e-mailadres.

---

## B. Microsoft: eigen omgeving, app-registratie en inloggen (± 25 minuten)

Firebase doet het inloggen, maar Microsoft wil dat de app ook bij Microsoft geregistreerd is. Dat is één registratie die je
voor alles gebruikt: inloggen (deze stap B) én Outlook-agenda, To Do en OneDrive (stap C-Microsoft). Je doet B en C-Microsoft
dus achter elkaar, in dezelfde registratie.

### B0. Een eigen Microsoft-omgeving (eenmalig)

> ⚠️ **Let op: route 2 hieronder vraagt een creditcard** (ter controle; een gratis account schrijft niets af, maar je moet de gegevens wel invullen).
> Wil je dat niet, dan zijn er twee andere routes:
> - **Zonder kaart, via je werk:** log met je zakelijke Microsoft-account in op https://portal.azure.com → **App registrations** → **New registration**.
>   Zie je het formulier, dan mag je daar registreren (standaard mag dat, tenzij IT het heeft uitgezet). Sla dan B0 over en ga verder bij B1.
>   Nadeel: de registratie staat in de omgeving van je werkgever; vraag het eventueel na bij IT.
> - **Microsoft voorlopig overslaan:** Google werkt volledig. Een Outlook-agenda kan Tijdkompas dan alleen *lezen* via een gepubliceerde agendalink (vraag Claude).

Een app registreren kan alleen in een eigen Microsoft-omgeving (een *tenant*). Met een gewoon persoonlijk Microsoft-account
heb je die nog niet; je krijgt hem gratis door een gratis Azure-account aan te maken. App-registraties kosten niets.

1. **Microsoft-account.** Heb je er nog geen met het adres dat je wilt gebruiken (bijv. `brennycc86@gmail.com`)?
   Ga naar https://signup.live.com, kies **Use your email instead**/vul je e-mailadres in en volg de stappen (je krijgt een code per mail).
   Zo wordt je Gmail-adres ook een Microsoft-account; je mail blijft gewoon bij Gmail.
2. **Gratis Azure-account.** Ga naar https://azure.microsoft.com/free en klik op **Try Azure for free** / **Start free** (Gratis beginnen).
   - Log in met het Microsoft-account van stap 1.
   - Vul je gegevens in. Microsoft vraagt een telefoonnummer en een **creditcard ter controle**. Er wordt niets afgeschreven:
     een gratis account heeft een uitgavenlimiet en wordt nooit vanzelf betaald. Kies later dus níet voor „Upgrade”.
   - Rond af met **Sign up** (Aanmelden). Je komt in https://portal.azure.com.
3. **Controleer de omgeving.** Rechtsboven in de portal staat onder je naam de omgeving, meestal **Default Directory** (Standaardmap).
   Staat er **Microsoft Services** of zie je straks „geen toegang”? Klik dan rechtsboven op je naam → **Switch directory** (Map wisselen)
   en kies **Default Directory**.

### B1. De app registreren

1. Ga naar https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade
   (of zoek bovenin **App registrations** (App-registraties)) en klik op **New registration** (Nieuwe registratie).
   - **Name** (Naam): `Tijdkompas` (of algemener, bijv. `Brendans apps`: deze naam zien gebruikers in het toestemmingsvenster).
   - **Supported account types** (Ondersteunde accounttypen): kies **Accounts in any organizational directory and personal Microsoft accounts**
     (Accounts in een organisatiemap en persoonlijke Microsoft-accounts). Zo kan iedereen inloggen: privé én werk.
   - **Redirect URI** (Omleidings-URI): kies platform **Web** en vul `https://brennycc86-apps.firebaseapp.com/__/auth/handler` in.
   - Klik op **Register** (Registreren).
2. Je staat nu op **Overview** (Overzicht). Kopieer de **Application (client) ID** (Toepassings-id (client)) en bewaar hem even.

### B2. Een geheim maken voor Firebase

1. Ga links naar **Certificates & secrets** (Certificaten en geheimen) → tabblad **Client secrets** (Clientgeheimen) → **New client secret** (Nieuw clientgeheim).
2. **Description** (Beschrijving): `Firebase`. **Expires** (Verloopt): kies de langste termijn (24 maanden). Klik op **Add** (Toevoegen).
3. Kopieer meteen de **Value** (Waarde) — níet de *Secret ID*. De waarde is later niet meer te zien.
   Zet in je agenda een herinnering een paar weken vóór het verloopt: dan maak je een nieuw geheim en plak je dat in Firebase.

### B3. Microsoft aanzetten in Firebase

1. Ga naar https://console.firebase.google.com/project/brennycc86-apps/authentication/providers
   (of: linkermenu → **Authentication** → tabblad **Sign-in method**).
2. Klik op **Add new provider** (Nieuwe aanbieder toevoegen) en kies **Microsoft**.
3. Zet **Enable** aan. Plak de Application (client) ID bij **Application ID** en de Value van B2 bij **Application secret**. Klik op **Save**.

Klaar met inloggen. Ga meteen door met **C-Microsoft** hieronder (zelfde registratie), en stuur daarna de Application (client) ID naar Claude.

---

## C. Agenda's, takenlijsten, Drive en OneDrive koppelen (± 15 minuten)

Hiermee kan iedere gebruiker zelf koppelen:
- **agenda's**: Tijdkompas plant om je afspraken heen en zet ingeplande blokken in je agenda;
- **takenlijsten**: Google Taken (ook de taken uit Gmail en Google Agenda) en Microsoft To Do (de taken uit Outlook) gaan twee kanten op met een lijst in Tijdkompas;
- **opslag**: per lijst kiezen of hij in de eigen Google Drive of OneDrive staat.

Je gebruikt dezelfde projecten als bij A en B; er komen alleen een paar instellingen bij.
Stuur daarna de twee **client-ID's** naar Claude, of zet ze zelf in `js/config.js` bij `googleClientId` en `microsoftClientId`. Geheime sleutels zijn hiervoor níet nodig.

### Google

Ga naar https://console.cloud.google.com en kies bovenin het Firebase-project uit stap A.

1. **API's aanzetten.** Open deze drie links en klik telkens op **Enable** (Inschakelen):
   - Google Calendar API: https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=brennycc86-apps
   - Google Tasks API: https://console.cloud.google.com/apis/library/tasks.googleapis.com?project=brennycc86-apps
   - Google Drive API: https://console.cloud.google.com/apis/library/drive.googleapis.com?project=brennycc86-apps
2. **De website toestaan**
   - Ga naar https://console.cloud.google.com/apis/credentials?project=brennycc86-apps en open **Web client (auto created by Google Service)**.
   - Voeg bij **Authorized JavaScript origins** (Geautoriseerde JavaScript-bronnen) `https://brennyc86.github.io`, `https://tijdkompas.nl` en `https://www.tijdkompas.nl` toe en klik op **Save** (Opslaan).
   - Kopieer de **Client ID** (Client-ID). Die eindigt op `.apps.googleusercontent.com`. **Stuur die naar Claude**: die zet hem in de app.
3. **Toestemmingen kiezen**
   - Ga naar https://console.cloud.google.com/auth/scopes?project=brennycc86-apps (**Google Auth Platform** → **Data Access** (Gegevenstoegang))
     en klik op **Add or remove scopes** (Bereiken toevoegen of verwijderen).
   - Vink deze vier aan (typ in het filterveld bijvoorbeeld `calendar` of `tasks` om ze te vinden):
     - `.../auth/calendar.readonly`: agenda's lezen
     - `.../auth/calendar.events`: ingeplande blokken in je agenda zetten
     - `.../auth/tasks`: takenlijsten lezen en bijwerken
     - `.../auth/drive.appdata`: een eigen verborgen map in Drive
   - Klik op **Update** (Bijwerken) en daarna op **Save** (Opslaan).
4. **App publiceren**
   - Ga naar https://console.cloud.google.com/auth/audience?project=brennycc86-apps (**Google Auth Platform** → **Audience** (Doelgroep))
     en klik op **Publish app** (App publiceren), zodat de status **In production** (In productie) wordt.
     Doe je dit niet, dan kunnen alleen testgebruikers koppelen en vervalt de koppeling elke 7 dagen.
     Staat bij **Publishing status** (Publicatiestatus) al **In production** met een knop **Back to testing**? Dan is dit al gebeurd (meestal vanzelf via Firebase): niets doen en níet op die knop klikken.
   - Voor Drive-opslag (`drive.appdata`) is geen verificatie nodig: het is een *niet-gevoelige* toestemming.
   - Agenda- en takenrechten zijn wel *gevoelig*. Tot Google de app heeft geverifieerd, zien gebruikers een waarschuwing („niet geverifieerd”) en kunnen er maximaal 100 gebruikers koppelen.
     Jij kunt het wel meteen gebruiken.

### Microsoft

Open in https://portal.azure.com dezelfde app-registratie `Tijdkompas` uit stap B (**App registrations** → `Tijdkompas`).

1. **Platform toevoegen**
   - Ga links naar **Authentication** (Verificatie) → **Add a platform** (Een platform toevoegen) → **Single-page application** (Toepassing met één pagina).
   - Vul als omleidings-URI `https://brennyc86.github.io/tijdkompas/auth.html` in (GitHub-naam, met één c) en klik op **Configure** (Configureren).
   - Klik daarna bij **Single-page application** op **Add URI** (URI toevoegen) en voeg ook `https://tijdkompas.nl/auth.html` en
     `https://www.tijdkompas.nl/auth.html` toe (het eigen domein). Klik op **Save** (Opslaan).
   - Het Web-platform uit stap B blijft gewoon staan; je hebt er nu twee.
2. **Machtigingen toevoegen**
   - Ga links naar **API permissions** (API-machtigingen) → **Add a permission** (Een machtiging toevoegen) → **Microsoft Graph** → **Delegated permissions** (Gedelegeerde machtigingen).
   - Typ in het zoekveld de namen en vink ze aan: `Calendars.ReadWrite`, `Tasks.ReadWrite` en `Files.ReadWrite.AppFolder`.
     `User.Read` staat er meestal al. De volledige lijst is dus: `User.Read`, `Calendars.ReadWrite`, `Files.ReadWrite.AppFolder`, `Tasks.ReadWrite`.
   - `MailboxSettings.Read` hoeft **niet** in de lijst: sinds v226 vraagt Tijdkompas niets meer wat met mail te maken heeft (dat recht was
     alleen voor de kleuren van Outlook-categorieën). Staat hij er nog (van een eerdere keer)? Klik op de drie puntjes (**...**) aan het
     eind van die regel → **Remove permission** (Machtiging verwijderen) → **Yes, remove** (Ja, verwijderen). Wie al gekoppeld is, merkt
     daar niets van.
   - Klik op **Add permissions** (Machtigingen toevoegen). Op **Grant admin consent** (Beheerderstoestemming verlenen) hoef je niet te klikken:
     elke gebruiker geeft zelf toestemming bij het koppelen.
3. **ID sturen:** stuur de **Application (client) ID** van **Overview** (Overzicht) naar Claude (dezelfde als in stap B). Die komt in `js/config.js`.

### Zakelijke Microsoft-accounts

Veel bedrijven laten medewerkers zelf geen toestemming geven aan apps van buiten.
Krijg je bij het koppelen van je werk-OneDrive de melding **Need admin approval** (Goedkeuring van beheerder vereist)? Dan moet de IT-afdeling Tijdkompas één keer goedkeuren.
Ze zien precies welke rechten de app vraagt: je naam en e-mailadres (`User.Read`), je agenda (`Calendars.ReadWrite`), je takenlijsten
(`Tasks.ReadWrite`) en een eigen app-map in OneDrive (`Files.ReadWrite.AppFolder`). Niets met mail of postvakinstellingen.
Een **verified publisher** (geverifieerde uitgever) in Microsoft maakt dat makkelijker, maar daarvoor heb je een Microsoft-partneraccount nodig. Dat kan later nog.

### Goed om te weten

- **Takenlijsten koppelen (als gebruiker).** Na het koppelen zie je in **⚙️ Instellingen → Koppelingen** al je takenlijsten. Kies per takenlijst bij welke
  Tijdkompas-lijst hij hoort. Nieuwe takenlijsten verschijnen vanzelf als eigen lijst (met dezelfde naam, die je daarna vrij kunt wijzigen). Dat kan ook vanuit de lijst zelf (⚙️ → „Taken synchroniseren met”).
  - Wat je daar toevoegt komt hier binnen en wordt ingepland. Wat je hier toevoegt (en bij jou hoort) komt daar te staan.
  - Titel, notitie, deadline en afvinken gaan heen en weer. Weggooien ook.
  - Al afgeronde taken van vroeger worden niet binnengehaald.
  - Verdwijnt in één keer meer dan de helft van de taken, dan gooit Tijdkompas voor de zekerheid niets weg en meldt het dat.
  - Bijwerken gebeurt vanzelf elke 10 minuten zolang de app openstaat, of direct met „🔄 Taken synchroniseren”.

- **Google Drive vraagt elk uur even opnieuw te verbinden.** Zonder eigen server geeft Google een browser maar een uur toegang.
  Daarna verschijnt een balk „Opnieuw verbinden”; dat is één klik. Je wijzigingen blijven intussen veilig op het apparaat staan.
  OneDrive heeft dit niet: dat vernieuwt zichzelf op de achtergrond.
- Lijsten in je eigen schijf zijn **persoonlijk**. Delen kan alleen met lijsten in de Tijdkompas-cloud.
- Ben je ingelogd, dan kent de cloud van zo'n lijst alleen de naam, het icoon en de kleur; de taken staan er niet in.
- Agenda-afspraken (met titel) en welke koppelingen je hebt, staan wél in je Tijdkompas in de cloud. Zo zie je met elk van je
  gekoppelde accounts en op elk apparaat dezelfde agenda's en takenlijsten. De toegangssleutels zelf blijven op het apparaat.

## D. Outlook-agenda via een link (alleen lezen)

Zonder Microsoft-registratie (stap B/C) kan Tijdkompas een Outlook-agenda toch **lezen**: Outlook kan een agenda publiceren als link,
en Tijdkompas haalt die elk kwartier op. Je ziet de afspraken in Tijdkompas en de planner plant eromheen.
Wat níet kan: blokken in Outlook zetten en Microsoft To Do synchroniseren (daarvoor is stap B/C nodig).

Een browser mag zo'n link niet zelf ophalen; daarom zet je één keer een klein **doorgeefluik** neer op Cloudflare (gratis, zonder kaart).
Het slaat niets op en geeft alleen links van Outlook, Google en iCloud door.

### D1. Het doorgeefluik (eenmalig, ± 5 minuten)

1. Ga naar https://dash.cloudflare.com en log in met je bestaande Cloudflare-account.
2. Ga links naar **Compute (Workers)** → **Workers & Pages** en klik op **Create** (Maken) → **Create Worker** / **Start with Hello World!**.
3. **Worker name**: `tijdkompas-agenda` → **Deploy** (Implementeren).
4. Klik op **Edit code** (Code bewerken). Selecteer links alle code (Ctrl+A) en vervang die door de inhoud van
   [`worker/agenda-doorgeef.js`](worker/agenda-doorgeef.js) (open het bestand, klik op **Raw**, Ctrl+A, Ctrl+C).
5. Klik rechtsboven op **Deploy** (Implementeren).
6. Bovenaan staat het adres, iets als `https://tijdkompas-agenda.<jouwnaam>.workers.dev`. **Stuur dat adres naar Claude**
   (of zet het zelf in `js/config.js` bij `icsProxy`).

**Bijwerken** (als Claude `worker/agenda-doorgeef.js` heeft aangepast, zoals op 17-11-2026: de abonneer-link, D4):
https://dash.cloudflare.com → **Workers & Pages** → **tijdkompas-agenda** → **Edit code** (Code bewerken) → Ctrl+A, plak de nieuwe inhoud → **Deploy**.
Controle: open https://tijdkompas-agenda.brennycc86.workers.dev/?url=x in je browser. Je hoort **Niet toegestaan** te zien (de site zelf mag hem wel gebruiken).

### D2. Je Outlook-agenda publiceren (per agenda, ± 2 minuten)

1. Open Outlook op het web: **outlook.live.com** (privé/Outlook.com) of **outlook.office.com** (werk).
2. Klik rechtsboven op het tandwiel **Settings** (Instellingen) → **Calendar** (Agenda) → **Shared calendars** (Gedeelde agenda's).
3. Bij **Publish a calendar** (Een agenda publiceren): kies de agenda, kies **Can view all details** (Kan alle details weergeven) en klik op **Publish** (Publiceren).
4. Je krijgt twee links. Kopieer de **ICS**-link (eindigt op `.ics`), niet de HTML-link.

Let op: iedereen die deze link heeft, kan je agenda zien. Bewaar hem dus alleen in Tijdkompas. Bij een zakelijk account kan IT het publiceren
hebben uitgezet; dan zie je de optie niet. Spijt? Klik daar op **Unpublish** (Publicatie ongedaan maken) of **Reset links**: de oude link werkt dan niet meer.

### D3. In Tijdkompas

1. **⚙️ Instellingen → Koppelingen → Agenda via een link (alleen lezen)**.
2. Vul een naam in (bv. *Outlook werk*), plak de ICS-link en klik op **＋ Toevoegen**.
3. De afspraken verschijnen in de agenda en op Vandaag, en worden elk kwartier bijgewerkt. Kies eventueel een kleur bij de link,
   en bij **Agenda's — wat staat erin?** of hij „bezet” is, een rooster, of alleen ter info.

### D4. Abonneer-link: je blokken in je werkagenda (via Copilot of Outlook)

Lukt het niet om Tijdkompas rechtstreeks in je werkagenda te laten schrijven (bijvoorbeeld omdat IT dat niet toestaat), dan maakt Tijdkompas
een **alleen-lezen agendalink (.ics)** met je ingeplande blokken. Alle blokken staan daarin op **vrij**, zodat ze collega's niet blokkeren
en Tijdkompas ze bij het ophalen niet als bezet terugleest.

Eenmalig: plak de nieuwste [`firestore.rules`](#beveiligingsregels-bijwerken) en werk het doorgeefluik bij (D1 → Bijwerken).
Controleer daarna allebei door deze twee adressen in je browser te openen:

| Controle | Goed | Nog niet bijgewerkt |
|---|---|---|
| Doorgeefluik: https://tijdkompas-agenda.brennycc86.workers.dev/feed/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.ics | **Onbekende of ingetrokken link** | „Geen geldige agendalink” of „Niet toegestaan” |
| Regels: https://firestore.googleapis.com/v1/projects/brennycc86-apps/databases/(default)/documents/feeds/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA | `"code": 404` (NOT_FOUND) | `"code": 403` (PERMISSION_DENIED) |

Makkelijker: in Tijdkompas staat bij je link de knop **🔍 Link testen**. Die doet deze controles voor je en zegt welke stap nog ontbreekt.

Pas als beide goed zijn, werkt de link. Links die je eerder maakte toen het nog niet werkte, kun je gewoon intrekken.

1. Tijdkompas → **⚙️ Instellingen → Agenda's & accounts → 📡 Abonneer-link voor je werkagenda** → **＋ Link maken** (je moet ingelogd zijn).
2. Vink aan welke lijsten erin moeten (standaard je lijst(en) met vaste tijden, zoals Werk), en of de namen van taken en de reistijd mee moeten.
3. Klik op **📋 Kopiëren** en gebruik de link:
   - **Copilot**: geef hem de link en vraag bijvoorbeeld: *„Zet de afspraken uit deze agenda in mijn agenda, als vrij (beschikbaar), met dezelfde titel en tijden.”*
     (Of Copilot een link mag openen hangt af van hoe je werk Copilot heeft ingesteld; anders: zie hieronder.)
   - **Outlook (web)**: Agenda → **Agenda toevoegen** → **Abonneren vanaf het web** → link plakken → naam → **Importeren**.
     Outlook haalt hem dan zelf regelmatig op (meestal een paar keer per dag); de blokken staan als aparte agenda naast je werkagenda.
4. De link wordt bijgewerkt zodra je in Tijdkompas iets wijzigt, op een apparaat waar je bent ingelogd.

Wie de link heeft, kan je blokken zien (zoals bij het „geheime adres” van Google Agenda). Uitgelekt of niet meer nodig?
**🔄 Nieuwe link** (de oude werkt meteen niet meer) of **Link intrekken**. Lijsten die in je eigen Drive/OneDrive staan komen er nooit in.

### D5. AI-agenten: taken aan een AI geven (Claude, ChatGPT, Copilot…)

Eenmalig: plak de nieuwste `firestore.rules` (zie hieronder) en werk het doorgeefluik bij (D1 → Bijwerken), net als bij D4.

1. Tijdkompas → **⚙️ Instellingen → Agenda's & accounts → 🤖 AI-agenten** → **＋ Agent maken** → geef hem een naam (bv. *Claude*).
   Maak er gerust meer: elke AI-dienst een eigen agent met een eigen geheime link.
2. Klik op **🔍 Link testen**. Staat er ✓, dan klik je op **📋 Opdracht voor je AI** en plak je dat in de chat met die AI.
3. Open een taak of project → **🤖 Aan een AI-agent geven** → kies de agent → **Opslaan**. Die taak wordt dan niet meer in jouw agenda ingepland.
4. De agent leest zijn taken op de link (GET), maakt zelf deeltaken en meldt voortgang (POST). Klaar? Dan zet hij de taak **ter beoordeling**.
   Schrijf in **📝 Omschrijving** (bij taak of project) de opdracht zo uitgebreid als nodig: dat leest de agent als eerste.
   Heeft de agent een vraag, dan staat die op **Vandaag** onder **❓ Vragen van je agenten**; je antwoordt daar of in het **💬 Gesprek** in de taak.
5. Op **Vandaag** (en in de taak) staat dan **🤖 Ter beoordeling**: **✓ Goedkeuren** vinkt hem af, **↩ Terug naar …** stuurt hem terug met een opmerking.

**Seintje voor de agent (optioneel).** Een agent weet niet vanzelf dat er iets is. Twee manieren:
- De link bevat bovenaan **aandacht**: wat nieuw is, waar jij op antwoordde of wat je terugstuurde. Een agent die op vaste tijden kijkt
  (bijv. een Claude-routine die elke paar uur draait), ziet zo meteen of er werk is en doet anders niets.
- Vul bij de agent een **webhook** in (🔔 Seintje). Tijdkompas laat het doorgeefluik die aanroepen bij een nieuwe taak, jouw antwoord of een
  teruggestuurde taak (alleen als er echt iets nieuws bij kwam). Het bericht heeft `text`/`content`/`message`, dus het werkt direct met Slack, Teams, Discord
  en ntfy.sh, en met n8n/Make/Zapier om er een AI mee te starten. De geheime link gaat niet mee. Het webhook-adres (en een
  API-sleutel van een automatische agent) staat bij de AI-link alleen versleuteld; daarvoor moet `TK_SLEUTEL` in het doorgeefluik staan (zie D6, stap 3).

Wat de agent kan: alleen de taken zien die aan hém zijn gegeven, status (open / bezig / beoordelen), eigen deeltaken en een toelichting melden.
Wat hij niet kan: afvinken, wissen, wijzigen of andere taken zien. Meldingen verwerkt Tijdkompas zodra je de app open hebt (ingelogd).
Link uitgelekt? **🔄 Nieuwe link** (de agent en zijn taken blijven, alleen de sleutel verandert).

**Centrale OpenAI-sleutel (optioneel, standaard uit).** Normaal plakt iedereen zijn eigen API-sleutel bij de agent. Wil je voor
bepaalde accounts je eigen OpenAI-sleutel laten gebruiken (op jouw kosten), zet dan in Cloudflare → Workers & Pages →
*tijdkompas-agenda* → *Settings → Variables and Secrets*:
- secret `OPENAI_API_KEY` = je OpenAI-sleutel;
- variabele `OPENAI_VOOR_IEDEREEN` = `ja`;
- variabele `OPENAI_UIDS` = de Firebase-uid's (kommagescheiden) van de accounts die hem mogen gebruiken. **Leeg = voor niemand.**
  De uid van een account vind je in Firebase → Authentication → Users (kolom *User UID*). Het telt voor de agenten die bij dat account horen;
- optioneel `OPENAI_MODELLEN` = toegestane modellen (kommagescheiden, bijv. `gpt-4.1-mini,gpt-4o-mini`); standaard `gpt-4.1-mini`
  met reserve `gpt-4o-mini`. Met de centrale sleutel telt `&model=` niet; `OPENAI_MODEL` alleen als dat in deze lijst staat.
Zet je `OPENAI_VOOR_IEDEREEN` uit of laat je `OPENAI_UIDS` leeg, dan gebruikt niemand je sleutel.

**Grenzen in het doorgeefluik.** Per AI-link staan er hooguit 100 onverwerkte meldingen; daarna krijgt de agent "Te veel onverwerkte
meldingen" tot jij Tijdkompas opent. Agendalinks: hooguit 3 doorverwijzingen (elke stap alleen naar Outlook/Google/iCloud via https)
en hooguit 5 MB.

### D6. Blijvende Google-koppeling (geen 'opnieuw verbinden' meer)

Google geeft een browser-app alleen sleutels die 1 uur geldig zijn. Met deze stap bewaart Tijdkompas een **vernieuwsleutel**,
versleuteld, zodat de verbinding ook na dagen actief blijft. Het doorgeefluik bewaart zelf niets: de versleutelde sleutel staat
bij de koppeling, en alleen het doorgeefluik kan hem openen, en alleen voor dezelfde Tijdkompas-inlog.

1. **Client secret kopiëren.** [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (project *brennycc86-apps*)
   → *APIs & Services → Credentials* → de OAuth-client *Web client* (die van Tijdkompas) → kopieer het **Client secret**.
   Een redirect-adres toevoegen is niet nodig (Tijdkompas gebruikt het pop-upvenster).
2. **Publicatiestatus.** *OAuth consent screen* (Google Auth Platform → Audience): staat die op **Testing**, dan vervallen
   vernieuwsleutels na 7 dagen. Zet hem op **In production** (je krijgt dan bij het verbinden een melding dat de app niet
   geverifieerd is; klik *Geavanceerd → Doorgaan*). Dat is voor eigen gebruik prima.
3. **Cloudflare.** Workers & Pages → *tijdkompas-agenda* → *Settings → Variables and Secrets* → **Add** (type *Secret*):
   - `GOOGLE_CLIENT_SECRET` = het secret uit stap 1
   - `TK_SLEUTEL` = een lange willekeurige tekst die je zelf verzint (minstens 30 tekens; bijv. een rare zin). Niet meer veranderen:
     dan moeten alle blijvende koppelingen opnieuw, en moet je de seintjes van je AI-agenten opnieuw instellen.
     Sinds v153 is `TK_SLEUTEL` ook nodig voor **seintjes van AI-agenten**: het seintje-adres (met een eventuele API-sleutel of
     geheim webhook-adres) staat bij de AI-link alleen versleuteld met deze sleutel. Zonder `TK_SLEUTEL` kun je geen seintje instellen.
4. **Doorgeefluik bijwerken** met de nieuwste `worker/agenda-doorgeef.js` (zoals bij eerdere updates: *Edit code*, alles vervangen, *Deploy*).
5. **In Tijdkompas:** Instellingen → *Agenda's & accounts* → bij je Google-account op **🔒 Blijvend verbinden**, toestemming geven.
   Daarna staat er *🔒 blijvend verbonden*. Doe dit per Tijdkompas-inlog (privé/werk) waarmee je de koppeling gebruikt.

### D7. Bestanden bij taken (Cloudflare Workers KV, ± 5 minuten)

Sinds v161 kun je bij een taak bestanden zetten (schets, PowerPoint-sjabloon, foto) en kan een AI-agent er bestanden terugzetten.
De bestanden staan in **Workers KV** (opslag die bij het gratis Workers-plan hoort) achter het doorgeefluik; in de taak staan alleen
naam en grootte. Zonder deze stap werkt alles gewoon, alleen zonder bestanden (Tijdkompas zegt dan „Bestanden staan nog niet aan”).

**Kosten:** KV zit in het gratis Workers-plan dat je al gebruikt voor het doorgeefluik; voor zover ik weet is daar **geen betaalmethode**
voor nodig (anders dan R2). Zie je bij het aanmaken toch een vraag om betaalgegevens, stop dan en meld het: dan is er iets veranderd.
De gratis grenzen: 1 GB opslag in totaal, hooguit 25 MiB per bestand (Tijdkompas: 20 MB), 100.000 keer lezen en **1000 keer
schrijven of verwijderen per dag**. Is die daglimiet op, dan zegt Tijdkompas dat netjes en kan het de volgende dag weer; er gaat
niets mis en er komen geen kosten (op het gratis plan wordt het gewoon geweigerd, niet doorberekend).

1. https://dash.cloudflare.com → links **Storage & Databases** → **Workers KV** (of: **Workers & Pages** → **KV**; of zoek bovenin op „KV”).
2. **Create** (Create a namespace) → naam `tijdkompas-bestanden` → **Add** / **Create**.
3. **Workers & Pages** → **tijdkompas-agenda** → **Settings** → **Bindings** → **Add** → **KV namespace** →
   *Variable name*: `BESTANDEN` (precies zo, hoofdletters) → *KV namespace*: `tijdkompas-bestanden` → **Deploy** / **Save**.
4. Controleer bij *Variables and Secrets* dat `TK_SLEUTEL` er is (D6 stap 3); die ondertekent de downloadlinks.
5. Werk het doorgeefluik bij met de nieuwste `worker/agenda-doorgeef.js` (D1 → Bijwerken).
6. **Controle:** open in Tijdkompas een bestaande taak in een lijst in de Tijdkompas-cloud → **📎 Bestand toevoegen** → kies een pdf of foto.
   Hij verschijnt in de lijst; tik erop om hem te openen. Een AI-link met taken toont nu `"kan": ["gebruik", "bestand"]`.

### Beveiligingsregels bijwerken

**Doe dit vóórdat je de nieuwe functies gebruikt** (koppelcode, gedeelde Koers). Met de oude regels weigert Firebase die.
Sinds 16-11-2026 (tweede ronde) eisen de regels ook een **bevestigd e-mailadres** voor uitnodigingen en koppelcodes. Google en de e-maillink
bevestigen dat zelf. Log je in met Microsoft en zie je in Tijdkompas „E-mailadres bevestigen”, klik dan op **Bevestigingsmail sturen**.

Als Claude `firestore.rules` heeft aangepast (staat in de tabel bovenaan), plak je ze opnieuw:
https://console.firebase.google.com/project/brennycc86-apps/firestore/databases/-default-/rules (of: linkermenu → Firestore Database → tabblad **Rules**) → in het tekstvak Ctrl+A, Delete, alles vervangen door de inhoud van
[`firestore.rules`](firestore.rules) → **Publish** (Publiceren).

Gaat het daarna mis (bijv. „Opslaan mislukt” of „Missing or insufficient permissions” rechtsboven bij je account)? Stuur dan een schermafbeelding.
Je kunt ook zelf testen in de **Rules Playground** (Regels-speeltuin) op dezelfde pagina.

---

## E. Extra afschermen (aanbevolen, ± 10 minuten)

Wat er nu al geregeld is (in de app en in `firestore.rules`):

- **Je agenda, planning, koppelingen en persoonlijke Koers** staan in je eigen gebruikersdocument. Alleen jij en de accounts die je zelf hebt gelinkt kunnen dat lezen.
- **Toegangssleutels** voor Google en Microsoft staan alleen in de browser van je eigen apparaat. Bij uitloggen worden ze gewist.
- **Gedeelde lijsten**: alleen leden zien de taken. Niemand komt in een lijst zonder zelf een uitnodiging te accepteren. Alleen de eigenaar wijzigt naam, kleur en wie er is uitgenodigd.
- **Linken van accounts** kan alleen als beide kanten instemmen (koppelcode én bevestiging). Een verzoek toont alleen het door Google/Microsoft gecontroleerde e-mailadres, geen zelfgekozen naam.
- **Uitnodigingen** (op e-mailadres) zie je alleen met een bevestigd e-mailadres: niemand kan een account met jouw adres maken en zo meekijken.
- **Een lijst verwijderen** haalt in de cloud ook alle taken en gedeelde koersafspraken erin weg (of verhuist ze eerst, als je dat kiest).
- **Het doorgeefluik** bewaart niets (ook niet tijdelijk) en werkt alleen voor Tijdkompas zelf. De app bewaart nooit foutpagina's in de offline-cache.
- **Geen code van anderen in je scherm**: alles wordt gefilterd en ontsmet. Een beveiligingsbeleid (Content-Security-Policy) laat alleen scripts van de app zelf en van Google/Firebase toe. Microsoft-inloggen (MSAL) staat in de app zelf, met een vaste controle-hash.

Wat je zelf nog kunt doen:

### E1. De Firebase-sleutel beperken tot deze site

De sleutel in `js/config.js` is openbaar; dat hoort zo bij Firebase. Je gegevens worden beschermd door de regels, niet door de sleutel.
Beperk hem toch, dan kan geen andere website hem gebruiken.

1. Ga naar https://console.cloud.google.com/apis/credentials?project=brennycc86-apps
2. Klik bij **API Keys** (API-sleutels) op de sleutel die begint met `AIzaSyAaA8n…` (meestal „Browser key (auto created by Firebase)”).
3. Kies bij **Application restrictions** (Toepassingsbeperkingen) **Websites** en voeg toe:
   - `https://brennyc86.github.io/*`
   - `https://tijdkompas.nl/*`
   - `https://www.tijdkompas.nl/*`
   - `https://brennycc86-apps.firebaseapp.com/*`
4. Klik op **Save** (Opslaan). Werkt inloggen daarna nog? Dan is het goed. Werkt het niet, stuur een schermafbeelding.

### E2. Controleren wie bij het project kan

1. Ga naar https://console.cloud.google.com/iam-admin/iam?project=brennycc86-apps
2. Er hoort alleen **brennycc86@gmail.com** (Owner) te staan, plus serviceaccounts van Google zelf (eindigen op `gserviceaccount.com`).
   Staat er iemand anders, haal die dan weg.
3. Zet tweestapsverificatie aan op alle accounts die je in Tijdkompas linkt. Wie in één gelinkt account inbreekt, ziet ook de agenda van de andere.

### E3. Outlook-agenda niet meer publiceren (als de Microsoft-koppeling werkt)

Een gepubliceerde agenda (stap D) kan iedereen lezen die de geheime link heeft. Nu de echte Microsoft-koppeling werkt, is die link niet meer nodig:

1. Haal hem in Tijdkompas weg: Instellingen → Agenda's & accounts → bij de agendalink op **Weghalen**.
2. Ga in Outlook naar **Instellingen → Agenda → Gedeelde agenda's** en klik bij **Een agenda publiceren** op **Publicatie ongedaan maken** (Unpublish).

### Goed om te weten voor werk

- Tijdkompas bewaart je gegevens bij Google (Firebase, Nederland als je bij A de locatie `europe-west4` koos). Niet versleuteld met een eigen sleutel:
  jij als eigenaar van het project en Google (als verwerker) kunnen er technisch bij, net als bij Google Drive.
- Afspraaktitels uit je agenda staan in je eigen gebruikersdocument, zodat je gelinkte accounts ze ook zien.
- Koppel een werk-takenlijst niet aan een lijst die je met mensen buiten je werk deelt: die zien dan ook die taken.
- Check bij twijfel het beleid van je werkgever over agenda's en taken in externe apps.

## F. Reistijden met Google Maps (optioneel)

Zonder sleutel rekent Tijdkompas reistijden naar afspraken uit met OpenStreetMap (gratis, zonder verkeer en zonder ov).
Voor reistijden mét verkeer (en openbaar vervoer):

1. Google Cloud-console → hetzelfde project als Firebase (`brennycc86-apps`) → *API's en services* → *Bibliotheek* → **Routes API** inschakelen
   (vraagt om een factureringsaccount; er is een maandelijks gratis tegoed, en Tijdkompas vraagt elke route maar één keer per maand op).
2. *Inloggegevens* → *Inloggegevens maken* → *API-sleutel*.
3. Sleutel beperken: *Applicatiebeperkingen* → **Websites** → `https://brennyc86.github.io/*`, `https://tijdkompas.nl/*` en `https://www.tijdkompas.nl/*`; *API-beperkingen* → alleen **Routes API**.
   Zet onder *Quota's* eventueel een dagelijkse limiet.
4. Zet de sleutel in `js/config.js` bij `mapsSleutel` (dan werkt het voor iedereen), of per persoon in de app: Instellingen → Locaties → *Reistijd naar afspraken*.
