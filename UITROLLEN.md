# Eigen domein: tijdkompas.nl (voorbereid in v178)

> **Stand 13 dec 2026 (±22:38 UTC): tijdkompas.nl draait niet meer op GitHub Pages, maar op Brendans eigen server** (Hetzner, Helsinki,
> 5.222.103.179, HestiaCP). De server werkt zichzelf elke minuut bij uit `main` van brennyc86/tijdkompas, met dezelfde inhoud als de
> spiegel (`tools/spiegel/spiegel.yml`). Terugdraaien: het pinbestand `/etc/tijdkompas/live.pin` op de server (tak of tag `vNNN`).
> GitHub Pages (github.io) en de spiegel brennyc86/tijdkompas-nl blijven draaien als **noodterugval**: github.io blijft werken, en de DNS
> van tijdkompas.nl kan terug naar GitHub Pages. Controle na een nieuwe versie: https://tijdkompas.nl/sw.js = github.io/tijdkompas/sw.js.
> Wat hieronder over Pages en DNS staat, is de geschiedenis van de overstap in december (en het draaiboek voor die noodterugval).

Tijdkompas verhuist van https://brennyc86.github.io/tijdkompas/ naar **https://tijdkompas.nl/** (hosting toen GitHub Pages; sinds 13 dec 2026 de eigen server, zie hierboven).
**Stand 8 dec 2026: omgeschakeld (v179/v180).** `CNAME` staat in de repo, het domein is ingesteld bij Pages, het certificaat
(Let's Encrypt, tijdkompas.nl + www, verloopt 8 mrt 2027 en wordt door GitHub vernieuwd) is er en HTTPS is afgedwongen. Het oude adres en
www sturen door naar https://tijdkompas.nl/. De AI-adressen staan op tijdkompas.nl. Let op: GitHub begon pas aan het certificaat nadat het
domein via de API was weggehaald en opnieuw ingesteld (GitHub haalt daarbij zelf `CNAME` weg en zet het terug).
Nog open voor Brendan: Google OAuth-origins (deel 1), Azure (bewust uitgesteld, zie hieronder), domein verifiëren (deel 2, laatste punt)
en per apparaat opnieuw inloggen/installeren (deel 3, punt 8).

> **Bekend open punt (8 dec 2026):** de Azure-omleidings-URI voor tijdkompas.nl is bewust nog niet toegevoegd. Daardoor werken de
> Microsoft-koppelingen (Outlook-agenda, To Do, OneDrive) op het nieuwe domein niet, tot de stap "Microsoft (Azure)" hieronder gedaan is.
> Dat is geen fout. Inloggen met Microsoft via Firebase loopt via `…firebaseapp.com` en blijft wel werken.

## Deel 1 — Brendan: nu al doen (mag vóór de DNS, ongeveer 15 minuten)
Volgorde maakt niet uit. Het oude adres blijft gewoon werken.

- [ ] **Cloudflare — Worker tijdkompas-agenda bijwerken** (staat nu `tijdkompas.nl` en `www.tijdkompas.nl` toe)
  - Open <https://raw.githubusercontent.com/brennyc86/tijdkompas/main/worker/agenda-doorgeef.js> → Ctrl+A → kopiëren.
  - <https://dash.cloudflare.com> → **Workers & Pages** → **tijdkompas-agenda** → **Edit code** → in de editor Ctrl+A → plakken → **Deploy**.
- [ ] **Firebase — toegestane domeinen**
  - <https://console.firebase.google.com/project/brennycc86-apps/authentication/settings> → links **Authorized domains** → **Add domain** →
    `tijdkompas.nl` → **Add**. Nog een keer **Add domain** → `www.tijdkompas.nl` → **Add**.
- [ ] **Google Cloud — Firebase-sleutel** (alleen als die beperkt is tot websites)
  - <https://console.cloud.google.com/apis/credentials?project=brennycc86-apps> → bij **API Keys** de sleutel die begint met `AIzaSyAaA8n…`
    (*Browser key (auto created by Firebase)*) → staat bij **Application restrictions** **Websites** aan? Dan **Add** → `https://tijdkompas.nl/*`,
    nog een keer **Add** → `https://www.tijdkompas.nl/*` → **Save**. Staat er **None**: niets doen.
- [ ] **Google Cloud — inlog voor agenda/taken/Drive (OAuth-client)**
  - Zelfde pagina → bij **OAuth 2.0 Client IDs** → **Web client (auto created by Google Service)** → onder **Authorized JavaScript origins**
    **Add URI** → `https://tijdkompas.nl`, nog een keer **Add URI** → `https://www.tijdkompas.nl` (zonder `/` aan het eind) → **Save**.
- [ ] **Google Maps/Routes-sleutel** (alleen als je er een gebruikt: Tijdkompas → Instellingen → Locaties → *Reistijd naar afspraken*;
      in `js/config.js` staat er geen)
  - Zelfde pagina → die sleutel → **Websites** → **Add** → `https://tijdkompas.nl/*` en `https://www.tijdkompas.nl/*` → **Save**.
- [ ] **Microsoft (Azure) — omleidings-URI** (alleen als je Outlook/To Do/OneDrive koppelt)
  - <https://portal.azure.com> → zoek bovenin **App registrations** → tabblad **All applications** → **Tijdkompas** → links **Authentication**
    → bij **Single-page application** **Add URI** → `https://tijdkompas.nl/auth.html`, nog een keer **Add URI** → `https://www.tijdkompas.nl/auth.html`
    → onderaan **Save**. (In het nieuwe scherm heet het *Redirect URI configuration* → **Add Redirect URI** → *Single-page application*.)
    Het Web-platform (`…firebaseapp.com/__/auth/handler`) blijft zoals het is.

## Deel 2 — Brendan: DNS bij mijn.host
- [ ] Vier **A**-records voor `tijdkompas.nl` (naam leeg of `@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
- [ ] Optioneel (IPv6) vier **AAAA**-records: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`.
- [ ] **CNAME** `www` → `brennyc86.github.io.`
- [ ] Haal het bestaande A-record van mijn.host weg (op 8 dec 2026 wees `tijdkompas.nl` en `www` naar `149.245.246.93`, de parkeerpagina).
- [ ] Aangeraden, tegen overname van het domein: GitHub → je profielfoto → **Settings** → **Pages** → **Add a domain** → `tijdkompas.nl` →
      zet het TXT-record dat GitHub toont bij mijn.host → **Verify**.

## Deel 3 — Claude: omschakelen (als de DNS klopt)
1. **DNS controleren**: `dig +short tijdkompas.nl` geeft precies de vier `185.199.10x.153`-adressen, `dig +short www.tijdkompas.nl` geeft
   `brennyc86.github.io.` plus die adressen. Niet zo? Stoppen.
2. **Vooraf, Brendan**: open Tijdkompas op elk apparaat op het oude adres en wacht tot alles opgeslagen is. Lokale opslag (localStorage,
   herstelpunten in IndexedDB) hoort bij het adres: na de omschakeling stuurt GitHub het oude adres door, en die lokale kopie is daar dan
   niet meer te openen. Alles in Firebase/Drive/OneDrive blijft gewoon.
3. **CNAME-bestand** op `main`: `printf 'tijdkompas.nl\n' > CNAME`, versie ophogen, commit, push.
4. **Pages instellen** (gh is hier niet geïnstalleerd; token uit `~/.git-credentials`):
   ```
   T=$(sed -n 's|https://[^:]*:\([^@]*\)@github.com.*|\1|p' ~/.git-credentials | head -1)
   curl -s -X PUT -H "Authorization: Bearer $T" https://api.github.com/repos/brennyc86/tijdkompas/pages -d '{"cname":"tijdkompas.nl"}'
   curl -s -H "Authorization: Bearer $T" https://api.github.com/repos/brennyc86/tijdkompas/pages   # cname, https_certificate.state
   ```
   Of met gh: `gh api -X PUT repos/brennyc86/tijdkompas/pages -f cname=tijdkompas.nl`.
5. **HTTPS afdwingen** zodra `https_certificate.state` `approved` is (kan tot een uur duren; eerder geeft de API een fout):
   `curl -s -X PUT -H "Authorization: Bearer $T" https://api.github.com/repos/brennyc86/tijdkompas/pages -d '{"https_enforced":true}'`
6. **Controle**:
   - `curl -sI https://tijdkompas.nl/` → 200; `curl -sI https://tijdkompas.nl/sw.js` → 200 met de nieuwe versie.
   - `curl -sI http://tijdkompas.nl/` → 301 naar https; `curl -sI https://www.tijdkompas.nl/` → 301 naar `https://tijdkompas.nl/`.
   - `curl -sI https://brennyc86.github.io/tijdkompas/ai.md` → 301 naar `https://tijdkompas.nl/ai.md`.
   - Worker: `curl -s -o /dev/null -w '%{http_code}\n' -X OPTIONS -H 'Origin: https://tijdkompas.nl' https://tijdkompas-agenda.brennycc86.workers.dev/google/status` → 200 (403 = Worker niet bijgewerkt).
   - Browser (Brendan): inloggen met Google en Microsoft, agenda's laden, Instellingen → AI-agenten → **Link testen** en **Seintje testen**,
     een bestand bij een taak openen.
7. **TODO's afwerken** (grep op `TODO (eigen domein)` en `brennyc86.github.io/tijdkompas`): ai.md-adressen in `js/cloud.js` (AI_UITLEG),
   `js/app.js` (`aiOpdracht`), `ai-koppelen.html`, `ai.md` (regel "Uitleg voor mensen"), `README.md`, `AGENTS.md`, `SETUP.md`;
   in de Worker `https://tijdkompas.nl` vooraan in `HERKOMST` (Brendan rolt hem dan opnieuw uit); de startpagina
   (`brennyc86.github.io`, `sites.json`) naar het nieuwe adres.
8. **Daarna, Brendan, per apparaat**: Tijdkompas op `tijdkompas.nl` openen en opnieuw inloggen; agenda's/Drive/OneDrive opnieuw koppelen als
   erom gevraagd wordt; de geïnstalleerde app (telefoon/computer) verwijderen en vanaf het nieuwe adres opnieuw installeren. De bladwijzer
   *Mails koppelen* (Instellingen → Overig) blijft via het doorsturen werken; opnieuw slepen mag.

**Terug als het misgaat**: `CNAME` van `main` halen en
`curl -s -X PUT -H "Authorization: Bearer $T" https://api.github.com/repos/brennyc86/tijdkompas/pages -d '{"cname":null}'`;
dan werkt https://brennyc86.github.io/tijdkompas/ weer zoals vroeger.

---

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
