# Uitrollen: veiligheidsreview (T1–T7) + bestanden bij taken

Voor Brendan, december 2026. Werk de stappen **in deze volgorde** af en vink ze af. Duur: ongeveer 20 minuten.
Loop je vast? Zet een bericht bij de taak in Tijdkompas of typ het in Claude Code, met een schermafbeelding als dat kan.

Wat je nodig hebt: je computer, ingelogd op **Cloudflare** (doorgeefluik), **Firebase** (project *brennycc86-apps*) en **GitHub** is niet nodig.

---

## Stap 1 — Tijdkompas: 🚀 geven (1 minuut)
- [ ] Open in Tijdkompas de taak **Bestandsuitwisseling** en klik op **🚀 Zet het live**.

Claude zet dan de bestanden en de regeltests op `main` (Tijdkompas **v162**). Wacht tot Claude meldt dat het live staat;
pas dan pak je in stap 3 en 5 de goede versie. (T1–T7 staan al op main sinds v160.)

## Stap 2 — Cloudflare: opslag voor bestanden aanmaken (3 minuten, gratis, zonder kaart)
- [ ] Ga naar <https://dash.cloudflare.com> → links **Storage & Databases** → **Workers KV**
      (staat het er niet: **Workers & Pages** → **KV**, of zoek bovenin op „KV”).
- [ ] Klik **Create** → naam: `tijdkompas-bestanden` → **Add**.
- [ ] Ga naar **Workers & Pages** → **tijdkompas-agenda** → **Settings** → **Bindings** → **Add** → **KV namespace**:
  - *Variable name*: `BESTANDEN` (precies zo, met hoofdletters)
  - *KV namespace*: `tijdkompas-bestanden`
  - klik **Deploy** (of **Save**).

> Vraagt Cloudflare hier om betaalgegevens? **Stop** en meld het; dan zoeken we iets anders. De rest kun je wel doorlopen.

## Stap 3 — Cloudflare: doorgeefluik bijwerken (3 minuten)
- [ ] Open <https://raw.githubusercontent.com/brennyc86/tijdkompas/main/worker/agenda-doorgeef.js> → alles selecteren (Ctrl+A) → kopiëren.
- [ ] **Workers & Pages** → **tijdkompas-agenda** → **Edit code** → in de editor alles selecteren → plakken → **Deploy**.
- [ ] Controleer bij **Settings → Variables and Secrets** dat deze drie er staan: `TK_SLEUTEL`, `GOOGLE_CLIENT_SECRET` en de binding `BESTANDEN`.

> Staat er een variabele `OPENAI_VOOR_IEDEREEN`? Zet dan ook `OPENAI_UIDS` (vraag Claude om je uid). Staat hij er niet: niets doen.

## Stap 4 — Tijdkompas op al je accounts openen (5 minuten)
- [ ] Open Tijdkompas op je computer en telefoon, en log ook even in met elk **gelinkt** account (bijv. je werkaccount).
- [ ] Herlaad tot linksboven **v162** staat (telefoon: app helemaal sluiten en opnieuw openen).

Dit is nodig vóór stap 5: Tijdkompas zet dan je seintjes om naar de veilige (versleutelde) vorm en legt de koppeling tussen je accounts
aan beide kanten vast. Sla je een gelinkt account over, dan kan dat account na stap 5 even niet meekijken tot je het opent; er gaat niets verloren.

## Stap 5 — Firebase: beveiligingsregels publiceren (3 minuten)
- [ ] Open <https://github.com/brennyc86/tijdkompas/blob/main/firestore.rules> → rechtsboven het kopieerknopje (*Copy raw file*).
- [ ] Open <https://console.firebase.google.com/project/brennycc86-apps/firestore/rules>.
- [ ] Klik in het tekstvak → Ctrl+A → plakken → **Publish**.

## Stap 6 — Even nalopen (5 minuten)
- [ ] Uitloggen en weer inloggen met Google lukt (en met Microsoft, als je dat gebruikt).
- [ ] Je Google- en Outlook-agenda's laden; bij je Google-account staat „🔒 blijvend verbonden”.
- [ ] Instellingen → AI-agenten → bij elke agent **Seintje testen** → er komt een seintje binnen.
- [ ] Een taak aanmaken, afvinken en naar een andere lijst verplaatsen lukt.
- [ ] Bij een taak **📎 Bestand toevoegen** → kies een foto of pdf → hij verschijnt en opent.
- [ ] Zeg tegen Claude „klaar”: Claude zet dan bij een taak een bestand neer als test van de andere kant op.

## Stap 7 — Oude sleutels vervangen (alleen als je ze gebruikt)
Had je bij een agent **automatisch antwoorden** aan met een eigen sleutel (Gemini, OpenAI, OpenRouter of Grok), of een geheim webhook-adres?
- [ ] Trek die sleutel in bij de dienst en maak een nieuwe aan.
- [ ] Plak de nieuwe bij de agent in Tijdkompas. Die wordt nu versleuteld bewaard.

## Stap 8 — GitHub: main beschermen (optioneel, 5 minuten)
- [ ] <https://github.com/brennyc86/tijdkompas/settings/rules> → **New ruleset** → doel `main` →
      aanvinken: *Require a pull request before merging*, *Require status checks to pass* (kies „Veiligheidstest”),
      *Block force pushes*. **Niet** *Require review from Code Owners* (dan kun je je eigen PR's niet goedkeuren),
      of zet jezelf bij *Bypass list*.

---

### Als er iets misgaat
- **„Missing or insufficient permissions” / „Opslaan mislukt”** na stap 5: stuur een schermafbeelding. Terugzetten kan altijd: in Firebase → Rules → tabblad *History* → vorige versie → *Restore*.
- **Seintje komt niet aan:** herlaad Tijdkompas (v162) en klik opnieuw op *Seintje testen*.
- **Doorgeefluik doet raar:** in Cloudflare → tijdkompas-agenda → *Deployments* → vorige versie → *Rollback*.
