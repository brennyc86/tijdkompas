# Antwoord aan Google (OAuth-verificatie Tijdkompas)

Voor Brendan: kopieer het Engelse deel hieronder als reply op de mail van Google. Vul eerst alles tussen `[[ ]]` in en
haal die haken weg. Kies bij punt 3 één van de twee varianten (A of B) en gooi de andere weg; zie de toelichting onderaan.

---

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

[[KIES VARIANT A OF B]]

*Variant B (alleen sturen als versie v254 "geen Google-gegevens naar AI" live staat):*

We confirm that no Google user data obtained through Google APIs (Google Calendar, Google Tasks, Google Drive) is transferred
to any AI or machine-learning service, and that it is never used to develop, improve or train any AI model, generalized or
otherwise.
- Tijdkompas does not use any external AI provider to process Google user data, and does not run self-hosted AI models.
- Calendar data is never sent to an AI.
- The app has an optional, user-enabled "AI agent" feature: a user can give an AI of their own choice a private link to tasks
  they assign to it. Tasks that are synced with Google Tasks are technically excluded from this feature (they cannot be sent to
  an AI agent), so this feature only ever contains content the user typed into Tijdkompas itself, never data from Google APIs.
- Because no Google user data reaches an AI, no AI provider, gateway or aggregator receives Google user data. For completeness,
  the providers a user can choose for the AI agent feature are: Anthropic (Claude), OpenAI, Google (Gemini), xAI (Grok) and
  OpenRouter (an aggregator), each with the user's own account or own API key.
- Our privacy policy describes this: https://tijdkompas.nl/privacy.html#ai-google-en

*Variant A (de huidige stand, als je de AI-functie voor Google Taken wilt houden):*

We confirm that Tijdkompas does not use Google user data to develop, improve or train any AI model, and does not run
self-hosted AI models. Details:
- Google Calendar data is never sent to an AI.
- The app has an optional "AI agent" feature that is off until the user enables it. A user can give an AI of their own choice a
  private link to tasks they explicitly assign to it. Only if the user themselves assigns a specific task that is synced with
  Google Tasks, that task's title, notes and due date are included. This is a user-initiated, user-facing feature.
- Complete list of external AI providers that can receive this data:
  - Chosen and paid for by the user, with the user's own account or own API key (the developer has no account or contract for
    these): Anthropic (Claude), OpenAI, Google (Gemini API), xAI (Grok API) and OpenRouter (aggregator,
    endpoint https://openrouter.ai/api/v1/chat/completions). The developer does not control the user's plan with these providers.
  - Developer-held key (optional, off by default): OpenAI API (endpoint https://api.openai.com/v1/responses), plan:
    [[Free / Pay-as-you-go API / Enterprise; of: "not enabled for any user"]]. OpenAI does not use API data for training by
    default. Zero Data Retention: [[applied / not applied]].
  - The developer's own use for his own account only: Anthropic Claude, plan [[Free / Pro / Max / Team / Enterprise]], setting
    "Help improve Claude" (model training): [[off]].
- Gateways/aggregators: OpenRouter, only when a user chooses it with their own OpenRouter key; the developer has no
  OpenRouter account and no settings there. [[Of, als je zelf OpenRouter gebruikt: welke instelling, bijv. "Allow providers that may train on inputs" off / ZDR only.]]
- Our privacy policy describes this: https://tijdkompas.nl/privacy.html#ai-google-en

Kind regards,
Brendan Koster
Tijdkompas — https://tijdkompas.nl — privacy@tijdkompas.nl

---

## Toelichting voor Brendan (niet meesturen)

- **Waarom ik variant B aanraad.** Bij variant A kan Tijdkompas niet garanderen dat de AI-dienst niet traint: dat hangt af van
  het abonnement van de gebruiker (bijv. de gratis Gemini-API en sommige gratis modellen via OpenRouter mogen invoer wel
  gebruiken om te verbeteren). Google vraagt precies daar naar, dus de kans op afwijzing of nieuwe vragen is groot. Bij variant B
  gaat er aantoonbaar niets uit Google naar een AI; dat is ook kort en controleerbaar. Prijs: een taak die met Google Taken
  gesynchroniseerd is, kun je dan niet meer aan een AI-agent geven (wel een taak in een lijst die niet aan Google Taken hangt).
- Variant B vraagt een kleine aanpassing in de app (v254). Die is nog **niet** gemaakt: eerst jouw akkoord.
- De twee placeholders bij variant A die je moet weten: je Claude-abonnement en of de centrale OpenAI-sleutel in de Worker
  `tijdkompas-agenda` aan staat (Cloudflare → Workers & Pages → tijdkompas-agenda → Settings → Variables and Secrets: staat er
  `OPENAI_VOOR_IEDEREEN` = `ja` en een `OPENAI_API_KEY`?).
- Het privacybeleid op test.tijdkompas.nl beschrijft de huidige stand (variant A). Kies je B, dan pas ik die tekst aan.
- Het privacybeleid moet live (tijdkompas.nl) staan vóór je antwoordt, want de reviewer leest de live versie.

---

## Tweede mail van Google (30 dec 2026, Third Party Data Safety): gegevensbescherming

Google schreef: *"Your privacy policy does not specify any data protection mechanisms for sensitive data."* Het privacybeleid heeft
daarvoor sinds v255 een eigen kopje: NL `#gegevensbescherming`, EN `#data-protection`.

**Volgorde voor Brendan:**
1. Zorg dat v255 live staat (tijdkompas.nl/privacy.html#data-protection moet het kopje tonen; de reviewer leest de live versie).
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
> We have resubmitted the app in the Cloud Console with the updated privacy policy link.
>
> Kind regards,
> Brendan Koster
> Tijdkompas — https://tijdkompas.nl — privacy@tijdkompas.nl

*Toelichting (niet meesturen):* de 72-uursmelding bij een datalek is een toezegging (AVG art. 33/34), geen techniek; die moet je
dan ook echt nakomen. Weggelaten omdat het niet te bevestigen is: tweestapsverificatie op de beheeraccounts, en "SSH alleen met
sleutel" (op Neurenberg staat inloggen met wachtwoord nog aan voor gewone gebruikers; alleen root zonder wachtwoord is uit).
