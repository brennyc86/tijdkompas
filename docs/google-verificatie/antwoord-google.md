# Antwoord aan Google (OAuth-verificatie Tijdkompas)

Voor Brendan: de reactie aan Google is in het Engels (dat leest de reviewer). Onder elk Engels stuk staat de **Nederlandse versie**;
die is voor jou en is de tekst waar het om gaat. De Engelse tekst is een vertaling ervan. Vul eerst alles tussen `[[ ]]` in en haal
die haken weg. Bij punt 3 staat alleen nog **variant D** (jouw model, 30 dec 2026); B en C heb je afgewezen, A is opgegaan in D.

Het privacybeleid moet **live** (tijdkompas.nl) de stand van v256 hebben vóór je antwoordt: de reviewer leest de live versie
(`https://tijdkompas.nl/privacy.html#ai-google-en`).

---

## Eerste mail van Google: demovideo, testaccount, AI / Limited Use

### Engels (om te versturen)

Hello,

Thank you for the review. Below are our answers to the three points.

**1. Demo video**

New demo video: [[LINK NAAR DE VIDEO (YouTube, "Unlisted")]]

The video is recorded on our staging environment https://test.tijdkompas.nl (same OAuth client, same code as production
https://tijdkompas.nl). It shows:
- the OAuth consent screen with all requested permissions expanded;
- for every scope, the feature that uses it, with the browser address bar visible;
- for every write and delete action, the result in the user's own Google account (Google Calendar at calendar.google.com,
  Google Tasks at tasks.google.com, Google Drive at drive.google.com).

The scopes requested by the app are exactly the scopes listed in the Cloud Console (Data Access):
- `openid`, `email`, `profile` (sign-in)
- `https://www.googleapis.com/auth/calendar.readonly` (show the user's calendars and events next to their tasks)
- `https://www.googleapis.com/auth/calendar.events` (write, update and delete only events related to Tijdkompas: planned task blocks and events the user creates, edits or deletes in Tijdkompas)
- `https://www.googleapis.com/auth/tasks` (two-way sync with the user's own Google Tasks lists)
- `https://www.googleapis.com/auth/drive.file` (the visible "Tijdkompas" folder created by the app)
- `https://www.googleapis.com/auth/drive.appdata` (the hidden app data folder: the key of the user's encrypted vault)

We will not add or change any scope in production while the verification is in progress. The app keeps the publishing
status "In Production".

**2. Test account and navigation**

- Test account: test@tijdkompas.nl
- Password: [[WACHTWOORD]]
- The account has no 2-Step Verification and no phone verification.
- Step-by-step navigation instructions: [[PLAK HIER DE TEKST UIT reviewer-instructies.md, of de link
  https://github.com/brennyc86/tijdkompas/blob/main/docs/google-verificatie/reviewer-instructies.md]]

**3. AI / Limited Use**

We confirm that Tijdkompas does not use Google user data (raw, aggregated, anonymized or derived) to create, train or improve any
AI or machine-learning model, does not run self-hosted AI models, and does not sell or share Google user data. Tijdkompas has no AI
of its own.

How the optional AI feature works:
- **User's own AI, directed by the user.** The optional "AI agent" feature lets a user connect their own AI service, with their
  own secret connection link or their own API key or token, and direct it from within Tijdkompas. It is off until the user sets
  it up, and the user can revoke it at any time.
- **Google Calendar data is never sent to any AI.**
- **User-initiated, user-directed transfer only.** Google Tasks data (title, notes, due date) and attachments the user added from
  the app's own Drive folder are only transferred when the user themselves assigns a specific task or project to their own AI
  agent, and then only that task or project. The transfer goes only to the AI service the user connected, and only to provide the
  user-facing feature the user requested: the user's AI carrying out that task and reporting the result back in Tijdkompas. This
  feature is visible and prominent in the app's user interface (a task's "Aan een AI-agent geven" / "Give to an AI agent" control
  and the AI screen), and the act of assigning is the user's explicit choice.
- **Disclosure to the user.** In the AI agent settings and in our privacy policy we tell users that their chosen AI provider's own
  terms apply, that some free plans (for example the free Gemini API tier) use inputs to improve models, and that they should choose
  a plan that does not use their input for training if they do not want that.
- **AI providers that can receive this data** (only when the user connects them, with the user's own account or own API key; the
  developer has no account or contract with these providers for the user's data): Anthropic (Claude), OpenAI, Google (Gemini API),
  xAI (Grok API) and OpenRouter (aggregator, endpoint https://openrouter.ai/api/v1/chat/completions, only with the user's own
  OpenRouter key).
- **Developer-held key:** [[KIES: "None. Tijdkompas does not provide any AI key of its own to users." (als je
  OPENAI_VOOR_IEDEREEN uit zet, aanbevolen) OF: "Optional and off by default: an OpenAI API key (endpoint
  https://api.openai.com/v1/responses), enabled only for accounts the administrator explicitly lists; plan: Pay-as-you-go API;
  OpenAI does not use API data for training by default; Zero Data Retention: not applied."]]
- Our privacy policy describes this: https://tijdkompas.nl/privacy.html#ai-google-en

Kind regards,
Brendan Koster
Tijdkompas — https://tijdkompas.nl — privacy@tijdkompas.nl

### Nederlandse versie (leidend; niet meesturen)

Hallo,

Dank voor de beoordeling. Hieronder onze antwoorden op de drie punten.

**1. Demovideo**

Nieuwe demovideo: [[LINK]]. Opgenomen op onze testomgeving https://test.tijdkompas.nl (zelfde OAuth-client, zelfde code als
https://tijdkompas.nl). De video laat zien: het toestemmingsscherm van Google met alle gevraagde rechten uitgeklapt; per recht de
functie die het gebruikt, met de adresbalk in beeld; en bij elke schrijf- en verwijderactie het resultaat in het eigen
Google-account van de gebruiker (Google Agenda, Google Taken, Google Drive).

De rechten die de app vraagt zijn precies de rechten in de Cloud Console (Data Access): `openid`, `email`, `profile` (inloggen);
`calendar.readonly` (agenda's en afspraken naast de taken tonen); `calendar.events` (alleen afspraken van Tijdkompas schrijven,
bijwerken en verwijderen: ingeplande taakblokken en afspraken die de gebruiker in Tijdkompas maakt, wijzigt of verwijdert);
`tasks` (synchroniseren in twee richtingen met de eigen Google Taken-lijsten); `drive.file` (de zichtbare map "Tijdkompas" die de
app maakt); `drive.appdata` (de verborgen app-map: de sleutel van de versleutelde kluis van de gebruiker).

Tijdens de verificatie voegen we geen rechten toe en veranderen we er geen. De app blijft op "In Production".

**2. Testaccount en navigatie**

Testaccount test@tijdkompas.nl, wachtwoord [[WACHTWOORD]], zonder tweestapsverificatie en zonder telefooncontrole. Stap-voor-stap:
zie reviewer-instructies.md.

**3. AI / beperkt gebruik (Limited Use)**

We bevestigen dat Tijdkompas gegevens uit Google (ruw, samengevoegd, geanonimiseerd of afgeleid) niet gebruikt om een AI- of
machine-learningmodel te maken, te trainen of te verbeteren, geen zelf gehoste AI-modellen draait, en gegevens uit Google niet
verkoopt of deelt. Tijdkompas heeft zelf geen AI.

Zo werkt de AI-functie (optioneel):
- **De eigen AI van de gebruiker, door de gebruiker aangestuurd.** De gebruiker koppelt zelf zijn eigen AI-dienst, met een eigen
  geheime koppellink of een eigen API-sleutel of token, en stuurt die vanuit Tijdkompas aan. Uit tot de gebruiker het instelt, altijd
  in te trekken.
- **Gegevens uit Google Agenda gaan nooit naar een AI.**
- **Alleen doorgifte die de gebruiker zelf start en richt.** Gegevens uit Google Taken (titel, notitie, vervaldatum) en bijlagen uit de
  eigen Drive-map van de app gaan alleen mee als de gebruiker zelf een bepaalde taak of een bepaald project aan zijn eigen AI-agent
  geeft, en dan alleen die taak of dat project. Alleen naar de AI-dienst die de gebruiker koppelde, en alleen om de functie te
  leveren waar de gebruiker om vroeg: dat zijn AI die taak uitvoert en het resultaat in Tijdkompas terugmeldt. Die functie is
  zichtbaar en prominent in de app ("Aan een AI-agent geven" bij een taak, het AI-scherm); het toewijzen is de uitdrukkelijke keuze
  van de gebruiker.
- **Uitleg aan de gebruiker.** Bij de AI-agenten in de app en in het privacybeleid staat dat de voorwaarden van de gekozen AI-dienst
  gelden, dat sommige gratis abonnementen (zoals de gratis Gemini-API) invoer gebruiken om modellen te verbeteren, en dat de gebruiker
  dan beter een abonnement kiest dat dat niet doet.
- **AI-diensten die dit kunnen ontvangen** (alleen als de gebruiker ze koppelt, met zijn eigen account of eigen sleutel; de ontwikkelaar
  heeft met die diensten geen account of contract voor de gegevens van de gebruiker): Anthropic (Claude), OpenAI, Google (Gemini-API),
  xAI (Grok-API) en OpenRouter (doorgeefdienst, alleen met de eigen OpenRouter-sleutel van de gebruiker).
- **Sleutel van de ontwikkelaar:** [[zelfde keuze als in het Engels]].
- Privacybeleid: https://tijdkompas.nl/privacy.html#ai-google

Met vriendelijke groet,
Brendan Koster

---

## Toelichting voor Brendan bij variant D (niet meesturen)

**Wat Google zegt (opgehaald 30 dec 2026).** Voor Google Agenda, Taken en Drive geldt de *Google Workspace API User Data and
Developer Policy* (bijgewerkt 3 sep 2026) naast de algemene *API Services User Data Policy*. De zinnen die ertoe doen:

- "Limit your use of data to providing or improving your appropriate use case or features that are visible and prominent in the
  requesting application's user interface."
- "Transfers of data are not allowed, except: To provide or improve your appropriate use case or user-facing features that are
  visible and prominent in the requesting application's user interface and only with the user's consent; …"
- "All other transfers, uses, or sale of user data is completely prohibited, including: … Transferring, selling, or using user data
  to create, train, or improve a machine learning or artificial intelligence model beyond that specific user's personalized model
  for the appropriate use case or user-facing feature."
- Uit de algemene policy: "Your access to Google API Services may also be revoked if your application enables end-users or other
  parties to violate the Google APIs Terms of Service and/or Google policies."

**Het eerlijke risico.** Variant D valt onder de uitzondering "user-facing feature … with the user's consent": de gebruiker start de
doorgifte zelf, kiest zelf de dienst, en het dient alleen de functie die hij vraagt. Dat is de sterkste formulering die klopt met de
code. Maar het verbod gaat over wat er met de gegevens *gebeurt*, en Google houdt de ontwikkelaar verantwoordelijk voor wat zijn app
mogelijk maakt. "De gebruiker kiest zelf" heft dat niet helemaal op. Concreet: koppelt iemand de gratis Gemini-API, dan zeggen de
voorwaarden van Google zelf: "When you use Unpaid Services, including, for example, Google AI Studio and the unpaid quota on Gemini
API, Google uses the content you submit to the Services … to provide, improve, and develop Google products and services and machine
learning technologies". Dan gaan gegevens uit Google Taken via Tijdkompas naar een dienst die er algemene modellen mee verbetert.
Precies dat kan de reviewer aanwijzen.

**Wat Google nog kan weigeren of vragen:**
1. Dat Tijdkompas *garandeert* dat geen enkele gekoppelde AI-dienst traint. Dat kan D niet: het hangt af van het abonnement van de
   gebruiker. Mogelijk antwoord van Google: Google Taken-gegevens uitsluiten (variant B), of alleen naar diensten die niet trainen
   (variant C). Die twee heb je afgewezen; dan blijft verificatie zonder AI voor Google-gegevens, of zonder het recht `tasks`.
2. Een aparte, uitdrukkelijke toestemming (vinkje of knop "Akkoord") vóórdat de eerste taak uit Google Taken naar een AI gaat. Nu is
   het toewijzen zelf de keuze, met een uitleg bij de AI-agenten (sinds v256). Dat is te bouwen (zie hieronder).
3. Een lijst van AI-diensten met per dienst het abonnement en de trainingsinstelling. Voor de diensten van de gebruiker kun jij die niet
   geven; de tekst zegt dat eerlijk.
4. De centrale OpenAI-sleutel: daarmee gaat de inhoud naar het OpenAI-account van Tijdkompas (jouw account), en de Responses-API bewaart
   antwoorden standaard (de Worker gebruikt `previous_response_id`, dat werkt alleen met bewaren). Dat botst met jouw eigen principe
   (beheerder kan nergens bij inhoud) en maakt het antwoord aan Google lastiger. Advies: uitzetten.

**Wat D sterker maakt zonder je model los te laten (niet gebouwd, jouw keuze):**
- Eenmalig toestemmingsvenster per agent: "Taken uit Google Taken die je aan deze agent geeft, gaan naar <dienst>. Daar gelden de
  voorwaarden van <dienst>. [Akkoord]".
- Bij automatisch werken via OpenRouter standaard alleen aanbieders die niet trainen (OpenRouter kent daar een instelling per aanvraag
  voor), met een knop voor de gebruiker om dat zelf om te zetten.
- Bij de gratis Gemini-API een duidelijke waarschuwing vóór het koppelen (staat er sinds v256 als korte regel bij de sleutel).

---

## Tweede mail van Google (30 dec 2026, Third Party Data Safety): gegevensbescherming

Google schreef: *"Your privacy policy does not specify any data protection mechanisms for sensitive data."* Het privacybeleid heeft
daarvoor sinds v255 een eigen kopje: NL `#gegevensbescherming`, EN `#data-protection`.

**Volgorde voor Brendan:**
1. Zorg dat v256 live staat (tijdkompas.nl/privacy.html#data-protection moet het kopje tonen; de reviewer leest de live versie).
2. Google Cloud Console → project *brennycc86-apps* → **Google Auth Platform → Branding** (oude naam: APIs &amp; Services → OAuth
   consent screen) → bij **Privacy policy link** staat `https://tijdkompas.nl/privacy.html` → **Save**. Daarna
   **Google Auth Platform → Verification Center** → **Prepare for verification** / **Submit for verification** (opnieuw indienen).
3. Beantwoord de mail van Google direct met de tekst hieronder.

**Tekst om te sturen (Engels):**

> Hello,
>
> Thank you for the review. We have updated our privacy policy with a dedicated data protection section:
> https://tijdkompas.nl/privacy.html#data-protection
>
> In short, it describes: HTTPS/TLS for all traffic (with HSTS and a strict Content Security Policy); encryption at rest by
> Google (Firebase/Firestore) and Cloudflare; Firestore Security Rules that restrict each user's data to that user (and accounts
> they link or invite themselves); Google access tokens kept only in the user's browser; refresh tokens (only when the user
> chooses a persistent connection) encrypted with AES-GCM-256 and only decryptable by our Cloudflare Worker after verifying the
> user's sign-in, without being stored there; client-side AES-GCM-256 encryption of AI-agent links and the key vault; minimal
> scopes (drive.file and drive.appdata only); restricted administrative access; retention and deletion; and our data breach
> procedure.
>
> The privacy policy is written in Dutch, which is the prevailing version; the English section is a translation for
> understanding.
>
> We have resubmitted the app in the Cloud Console with the updated privacy policy link.
>
> Kind regards,
> Brendan Koster
> Tijdkompas — https://tijdkompas.nl — privacy@tijdkompas.nl

**Nederlandse versie (leidend; niet meesturen):**

> Hallo,
>
> Dank voor de beoordeling. We hebben ons privacybeleid aangevuld met een eigen kopje over gegevensbescherming:
> https://tijdkompas.nl/privacy.html#gegevensbescherming
>
> Kort gezegd staat erin: HTTPS/TLS voor al het verkeer (met HSTS en een strikte Content Security Policy); versleuteling van opgeslagen
> gegevens door Google (Firebase/Firestore) en Cloudflare; Firestore-beveiligingsregels die de gegevens van elke gebruiker alleen voor
> die gebruiker openstellen (en voor accounts die hij zelf koppelt of uitnodigt); toegangssleutels van Google alleen in de browser van
> de gebruiker; vernieuwsleutels (alleen als de gebruiker blijvend verbinden kiest) versleuteld met AES-GCM-256, alleen te openen door
> onze Cloudflare Worker na controle van de inlog, zonder dat ze daar bewaard worden; versleuteling in de browser (AES-GCM-256) van
> AI-agentlinks en de sleutelkluis; zo min mogelijk rechten (alleen drive.file en drive.appdata); beperkte beheertoegang; bewaren en
> verwijderen; en onze procedure bij een datalek.
>
> Het privacybeleid is in het Nederlands geschreven; die tekst is leidend, het Engelse deel is een vertaling voor begrip.
>
> We hebben de app in de Cloud Console opnieuw ingediend met de bijgewerkte link naar het privacybeleid.
>
> Met vriendelijke groet,
> Brendan Koster

*Toelichting (niet meesturen):* de 72-uursmelding bij een datalek is een toezegging (AVG art. 33/34), geen techniek; die moet je
dan ook echt nakomen. Weggelaten omdat het niet te bevestigen is: tweestapsverificatie op de beheeraccounts, en "SSH alleen met
sleutel" (op Neurenberg staat inloggen met wachtwoord nog aan voor gewone gebruikers; alleen root zonder wachtwoord is uit).
