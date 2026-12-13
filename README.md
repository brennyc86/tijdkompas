# 🧭 Tijdkompas

Planner voor werk, privé en hobby's: projecten en taken, de Eisenhower-matrix (urgent/belangrijk), schatten en meten, en automatisch inroosteren in je agenda.

**Live:** https://tijdkompas.nl/ (sinds 13 dec 2026 op een eigen server in Helsinki; zelfde versie ook op https://brennyc86.github.io/tijdkompas/, daar werkt de werk-inlog met Microsoft)

## Wat er werkt

| Wens | Status |
|---|---|
| Projecten opdelen in taken (ook in één keer: één taak per regel) | ✅ |
| Losse taken; later aan een project koppelen en er weer uithalen | ✅ |
| Taken toewijzen (mij, collega's, hele groep) en afhankelijkheden („wacht op”) | ✅ |
| Mappen met lijsten (onbeperkt diep), map of lijst delen | ✅ |
| Koers: periode-afspraken (POP/PAP) met gekoppelde taken en gespreksoverzicht | ✅ |
| Deadline én eigen streefdatum op taken en projecten | ✅ |
| Geschatte tijd vooraf, werkelijke tijd achteraf (gevraagd bij afronden) | ✅ |
| Urgent/belangrijk-matrix op projecten én taken, verslepen tussen kwadranten | ✅ |
| Mails/links koppelen (Gmail, Outlook, Drive, SharePoint…) | ✅ plakken, bladwijzer-knop, „Delen” op Android |
| Meerdere overzichten (werk/privé/hobby), los of gecombineerd tonen | ✅ |
| Automatisch inroosteren in vrije tijd, per overzicht eigen werktijden | ✅ |
| Zien wat wel en niet ingepland is; één taak zelf inplannen met voorstellen | ✅ |
| Weekrooster per dag (hoe lang, waar) en afwijkende weken (vakantie, cursus, ruildag, dagdeel vrij) | ✅ |
| Bestaande afspraken ontwijken | ✅ rechtstreeks uit Google/Outlook, of via .ics |
| Planning naar Google Agenda / Outlook | ✅ automatisch per lijst, of .ics / per blok |
| Inzicht: schatfactor, tijd per kwadrant | ✅ |
| Back-up downloaden/terugzetten | ✅ |

## Mappen en lijsten

- **Een lijst verwijderen**: je kiest wat er met de inhoud gebeurt: verplaatsen naar een andere lijst, naar een nieuwe lijst, of alles definitief verwijderen (taken én gedeelde koersafspraken; je eigen koersafspraken blijven bestaan, zonder lijst).

- **Ook tonen in**: een taak of project staat in één lijst (daar wordt het ingepland en gesynchroniseerd), maar je kunt het bij *Ook tonen in* ook in andere lijsten laten zien, bijv. Tijdkompas in Werk én Privé. Taken in een project doen mee met hun project. Wie alleen die andere lijst met je deelt, ziet het niet: delen loopt via de eigen lijst.
- Lijsten staan in **mappen**, zo diep als je wilt (📁 Werk → 💼 Team, 🌱 Werkgroep, 📁 Projecten 2027 → …). Een lijst bevat nooit een lijst.
- Verplaatsen met „In map”, hernoemen in het naamveld (Instellingen → Mappen & lijsten). Map verwijderen = de inhoud schuift een niveau omhoog.
- **⚙️ overal**: kijk je naar één lijst of map, dan staat bovenin „⚙️ naam” — daar wijzig je alles (soort, tijden, verdeling, map, delen, koersafspraken), ook later bij op- of afschalen. Ook via ⚙️ in het ▾-mapmenu.
- **Icoon kiezen** uit een emoji-kiezer: voorstellen die bij de naam passen bovenaan, dan groepen, zoeken, en „Alle emoji's”.
- Bovenin: **klik** = alleen die lijst of map, nog eens = weer alles. **Ctrl/⌘+klik** (telefoon: lang indrukken) = erbij of eraf. **▾** naast een map = de lijsten erin los aan/uit vinken. **＋** = nieuwe lijst of map.
- **Delen**: een hele map (met alles erin, ook wat er later bij komt) of één lijst. Waar je een gedeelde lijst of map bij jezelf neerzet is persoonlijk; zonder eigen keuze zie je de indeling van de eigenaar.
- **Verdeling** per lijst: 🙌 *Samen* — alles wordt bij iedereen ingepland (privé, of in het begin); 🧩 *Verdelen* — pas ingepland bij wie het is toegewezen, „hele groep” blijft liggen tot iemand het oppakt.

## Koers (POP/PAP)

- Leg aan het begin van een periode (bv. een jaar) **koersafspraken** vast: wat je wilt bereiken, waaraan je merkt dat het gelukt is, trefwoorden, en bij welke lijst of map het hoort (of algemeen).
- Taken die erop lijken worden **voorgesteld** (bij snelinvoer, in de taak, bij afronden en op de Koers-pagina); koppelen kan ook met de hand.
- Verhuist een lijst naar een map, dan kun je de afspraken meenemen naar de hele map.
- **Overzicht voor het gesprek**: per afspraak de afgeronde taken met datum en tijd, wat nog open staat en je terugblik — af te drukken als PDF of te kopiëren als tekst.
- Een afspraak is **persoonlijk** (alleen jij ziet hem) of **voor iedereen in de lijst of map** waar hij bij hoort.
  Een gedeelde afspraak wijs je toe aan de **hele groep**, aan **één of meer personen**, of aan de groep mét een paar trekkers.
  Met „Voor mij” zie je alleen wat voor jou is; het overzicht voor het gesprek volgt die keuze.
- Of een afspraak **🔒 privé** of **👥 gedeeld** is, staat altijd zichtbaar: bovenaan elke kaart (met wie hem kunnen zien), in het venster, op Vandaag, in de keuzelijst bij een taak en in het overzicht voor het gesprek. Iets privés delen vraagt altijd om bevestiging.

## Samenwerken: wie doet wat, en wie wacht op wie

- Per taak **wie het doet**: ik, een of meer leden, iemand zonder Tijdkompas (alleen een naam), of **de hele groep** (nog niet verdeeld). Snelinvoer: `@sanne`, `@team`.
- De groep blijft verantwoordelijk: iedereen kan meedoen („🙋 Ik” erbij) of andermans taak afvinken. De planner plant alleen wat (ook) van jou is.
- **Wacht op**: een taak kan wachten op andere taken (ook uit een andere lijst). Je ziet ⛓ *wacht op…* en ⏳ *Sanne wacht hierop*, plus 📅 wanneer het is ingepland.
  - De planner zet een wachtende taak pas ná de taak waar hij op wacht, en geeft een blokkerende taak minstens de prioriteit van wie erop wacht.
  - Filter *Waar anderen op mij wachten* / *Waar Sanne op wacht* / *Mijn taken* / *Nog niet verdeeld* in Taken en Matrix; Vandaag toont „Anderen wachten op jou”.
- **Afronden**: tijdstip (standaard nu) en, als je wilt, de gewerkte tijd (`1,5` = anderhalf uur). Dat helpt de schatfactor.

## Lijsten, locaties en reistijd

- **Lijsten** (werk, privé, boot, vereniging…) hebben een naam, kleur, standaardlocatie en een soort:
  - **Vaste tijden** — een weekrooster: per dag hoe laat en waar (bijv. ma/di/do 9–17 op kantoor, wo 9–13 thuis, vr vrij), met het totaal per dag en per week. Twee tijdvakken op één dag (gesplitste dienst) kan ook. Taken alleen binnen die tijden; reistijd ervoor en erna gaat af van je vrije tijd.
  - **Vrije tijd** — wordt gevuld met wat overblijft binnen je *beschikbaarheid*, na aftrek van vaste tijden, reistijd en afspraken. Op een locatie met reistijd krijgt elke sessie reis heen en terug, en taken op dezelfde plek worden achter elkaar gezet.
- **Afwijkende weken** (🗓️ *Week aanpassen* in de agenda, of bij de lijst): per datum
  - 🏖️ **Vrij** — die dag geen werk (vrije dag, geruilde dag, vakantie thuis); de tijd wordt gewone vrije tijd;
  - 🕘 **Andere tijden of plek** — bijv. de dag waarmee je geruild hebt, thuis i.p.v. op kantoor; met snelknoppen 🌅 *Ochtend vrij* en 🌇 *Middag vrij*;
  - 🎓 **Cursus of elders** — die tijd is bezet, er wordt niets in ingepland (reistijd telt mee);
  - ✈️ **Hele dag weg** — niets inplannen, ook niet uit andere lijsten.
  Een langere vakantie zet je in één keer (van–tot). Je gewone weekrooster blijft ongewijzigd; in de agenda zie je de afwijking boven de dag.
- **Ingepland of niet** — elke taak laat op dezelfde plek zien hoe het ervoor staat: groen 📅 met datum en tijd (ingepland), oranje ◐ (deels, met wat er nog over is) of een gestippelde rand met ○ *Nog niet ingepland*. Bij Taken kun je groeperen op *Ingepland of niet*; onder de agenda staat wat nog niet (helemaal) ingepland is.
- **Zelf inplannen** — klik op dat label (of 📅 *Inplannen* in een taak): je ziet de vrije gaten binnen je beschikbaarheid (bij vaste tijden: binnen de werktijden van die lijst), om afspraken, reistijd, cursussen en vrije dagen heen. Stel in hoe lang een gat minstens moet zijn (bijv. 1u30); elk voorstel loopt van het eerste hele of halve uur tot het volgende item. Klik = het hele gat plannen; **rechtsklik of lang drukken** = begin- en eindtijd aanpassen. Of kies zelf dag en tijden (met een waarschuwing als het botst). Bovenaan blijft staan hoeveel er al is ingepland van de geschatte tijd, met **⚡ Vul automatisch**: de eerstvolgende vrije gaten worden gevuld tot de geschatte tijd erin staat. Bij **Of kies zelf** zie je een **dagbeeld** van de gekozen dag (afspraken, je blokken, het nieuwe blok gestippeld); tik op een tijd om daar te plannen, of kies via 👁 bij een voorstel een andere dag. Staan er andere taken in de weg, dan schuiven die automatisch door naar het volgende lege moment (uit te vinken). Het venster springt niet meer naar boven als je iets plaatst of weghaalt. Wat je zo plaatst wordt 📌 vastgezet; ⚡ *Automatisch inplannen* laat het staan en plant alleen de rest.
- **Naam in je agenda** — een ingepland blok van een taak in een project heet „Project: taak” (bijv. *Auto ombouwen naar camper: Tafel plaatsen*). Hernoem je de taak of het project, dan gaan de blokken mee (ook in Google/Outlook bij de volgende keer „📤 In mijn agenda zetten”).
- **Werk en privé (meerdere inlogs)** — de agenda en planning van je andere inlogs staan er licht bij; per inlog zet je die laag aan of uit (👁 in de legenda onder de agenda), en hun blokken volgen ook de lijsten die je aan of uit zet. De vaste tijden van een lijst (bijv. de kantooruren van je werk-inlog) zijn altijd te zien, ook in je privé-inlog, en er wordt omheen gepland.
- **Buiten je beschikbaarheid** — afspraken en ingeplande blokken die (deels) buiten je beschikbare uren of werktijden vallen, krijg je te zien op Vandaag en in de Agenda (*🌙 Buiten je beschikbaarheid*). Kies: **🔔 het is een herinnering** (blijft als belletje staan, telt niet als bezet; deze keer of alle met die naam), **🕘 verplaatsen** (een afspraak in Google/Outlook zelf — alleen de tijd, alleen deze keer bij een herhaling; een blok via het inplanvenster), of **✓ klopt zo**. Ook bij het aanklikken van een afspraak kun je hem een herinnering noemen.
- **Geen dubbele afspraken** — komt dezelfde agenda via twee wegen binnen (bijv. Outlook gekoppeld én als link, of via je werk-inlog én hier), dan telt elke afspraak één keer: zelfde begin, eind en naam (of één van beide heet alleen „Bezet”). De directe koppeling en je eigen inlog gaan voor; wat maar via één weg binnenkomt, telt gewoon.
- **Reserveringen zoals lunch** — klik op een afspraak in de agenda (of op Vandaag): **alleen meetellen op werkdagen** (voor alle afspraken met die naam uit die agenda; op een vrije dag, ruildag of in het weekend staan ze er dan niet en zitten ze niet in de weg) of **deze keer niet meetellen**. Kan ook direct vanuit een botsingmelding. Terugdraaien bij Instellingen → Agenda's & accounts. Geldt voor al je inlogs; in Google/Outlook zelf verandert niets.
- **Botsingen tussen rollen** — een privé-afspraak in je werktijd, of een werkafspraak in je eigen tijd, krijg je te zien op Vandaag en in de Agenda (*⚖️ Werk en privé lopen door elkaar*). Per afspraak kies je: werktijd die dag inkorten (extra vrij), inkorten en inhalen op een ander moment, de hele dag ruilen (bijv. vrijdag werken, woensdag vrij), bij werk in eigen tijd elders minder werken of een dag vrij in ruil, of het **zo laten**: dan wordt de werktijd van die dag er precies omheen gelegd (werkafspraken erbinnen, privé-afspraken erbuiten, zonder compensatie elders), zodat duidelijk is wat werk en wat privé was. Dat wordt een afwijking op je werkrooster die al je inlogs zien. Welke afspraak bij welke rol hoort: bij gelinkte inlogs het account; met één inlog de agenda's die je bij Instellingen aan de lijst koppelt. Staat er een privé-afspraak in je werkagenda (of andersom), dan geef je dat aan bij de melding of door op de afspraak te klikken — voor die ene keer of voor alle afspraken met die naam uit die agenda.
- **Eigen icoon per project** — in een project klik je op het icoon naast de naam (standaard ◆) en kies je een emoji. Die staat overal waar het project staat, en vooraan in de agenda-afspraken: „🚐 Auto ombouwen naar camper: Tafel plaatsen”. Geef je het project ook een **korte naam** (bijv. „Camper”), dan staat alleen die in de agenda: „🚐 Camper: Tafel plaatsen”.
- **Noteren en meteen inplannen** — in een nieuwe taak staat **📅 Toevoegen en inplannen**; in een project zet je een nieuwe taak er met **📅** meteen in; na snelinvoer staat **📅 Inplannen** in de melding. Dat kan ook voor lijsten van je andere (gelinkte) accounts — dat ben jij in een andere rol; dat account plant het dan niet nog eens. Standaard komt het blok in de agenda van het account waar de taak/lijst bij hoort: plan je vanuit werk iets uit je privélijst, dan zet je privé-account het in je privé-agenda (zodra Tijdkompas daar open is) — en andersom. In de agenda van het account waarmee je inplant staat het licht en onopvallend, zoals de rest van je andere account. Per keer kun je een andere agenda kiezen. Bij een lijst kun je ook uitdrukkelijk „Niet in een agenda zetten” kiezen.
- **Alleen wat speelt** — *Vandaag* toont wat vandaag gepland staat, Doen-taken die nog niet zijn ingepland, en andere taken alleen als er vandaag nog een echt vrij gat voor is (minstens een uur, of — als de taak een geschatte tijd heeft — minstens zo lang als die schatting). Wat op een andere dag gepland staat, staat er niet. Onder de *Agenda* geldt hetzelfde voor de getoonde week. De agenda toont ook op een telefoon de hele week.
- **Deadline gaat voor** — bij het inplannen van een taak met een deadline mogen taken zonder deadline (of met een latere) wijken: ze schuiven naar het volgende lege moment. Zou een van die taken daardoor zijn eigen deadline missen, dan krijg je dat te zien en kies je: toch zo, of niet doen. Uit te zetten in het inplanvenster. Het dagbeeld van een dag zie je ook bij het verplaatsen van een afspraak buiten je beschikbaarheid en bij inhalen/ruilen na een botsing.
- **Kort- en langlopende projecten** — een *🏁 kortlopend* project heeft een duidelijk eind: iets wat je oplevert („Wat lever je op?”), vaak met een deadline. Een *♾️ langlopend* project loopt door: het einddoel is er niet, niet in zicht of nog niet geformuleerd (de „stip op de horizon” mag leeg blijven). Je knipt het op in **tussendoelen**: kortlopende deelprojecten met een concreet resultaat en eventueel een deadline (bijv. *Camper* → *Spanje-klaar*: „deze zomer als camper naar Spanje”). Taken zet je in het tussendoel, of als doorlopend werk direct in het grote project. Een langlopend project heeft geen deadline, staat niet in de matrix en wordt zelf niet ingepland; zijn tussendoelen wel. Op *Projecten* staan de tussendoelen in de kaart van het grote project (het eerstvolgende als „nu”), met wat je al gehaald hebt. In de agenda krijgt een taak uit een tussendoel het icoon van het grote project: *🚐 Spanje-klaar: Bed bouwen*.
- **Doen gaat voor** — komt een taak in *Doen* (nieuw, via snelinvoer met `!u`, door slepen in de matrix of in de taak), dan komt hij vooraan: alle werktijd zonder afspraken telt als één geheel, en de taak krijgt de eerste lege werktijd (zo nodig over meerdere gaten en dagen) tot hij genoeg tijd heeft. Stond hij al later ingepland, dan wordt hij naar voren gehaald. Wat geen Doen is wijkt: met **vooraan, rest schuift door** schuiven de andere taken in dezelfde volgorde door naar de volgende lege werktijd (een lange taak mag daarbij over twee gaten verdeeld worden; wat nergens meer past komt bij *🔁 Opnieuw in te plannen*), met **anderen eruit** gaat alleen wat in de weg zat eruit en komt het op die lijst. Vooraf zie je wat er gebeurt, ook als een doorgeschoven taak daardoor zijn deadline mist; achteraf kan *Ongedaan maken*. Andere Doen-taken en taken van andere werktijd (privé ↔ werk) blijven staan. Moet de taak op een plek waar je pas later bent, dan kun je zeggen *📍 Ik ben vandaag (toch) op …*. In Instellingen → Locaties & tijden kies je of Tijdkompas dit vraagt of meteen doet.
- **Eerder klaar** — rond je een taak af terwijl er nog tijd voor gepland staat, dan kies je wat er met die tijd gebeurt: **alles naar voren halen** (al het werk erna in dezelfde werktijd schuift in dezelfde volgorde op, ook van latere dagen, zodat de hele planning oploopt; desgewenst met de vrijgekomen tijd als *uitloop* direct na het werk van dat werkmoment), reserveren als uitloop, vrijlaten, of meteen een andere taak in die tijd zetten. In Instellingen → Locaties & tijden kun je kiezen dat het naar voren halen meteen gebeurt, zonder vragen. Na afloop kan *Ongedaan maken*. Is er om een andere reden tijd vrijgekomen (afspraak afgezegd, taak geschrapt), dan haalt *Agenda → ⋯ → ⏪ Werk naar voren halen* al het werk in je vaste werktijden naar voren. Samen met *Doen gaat voor* (dat werk juist naar achteren schuift) blijft de planning zo steeds aansluiten.
- **In welke agenda** — Instellingen → Agenda's & accounts → *Ingeplande blokken in je agenda*: standaard in de agenda van het account waar de taak in staat (Google Taken → die Google Agenda, Microsoft To Do → die Outlook-agenda; andere taken: de agenda van de lijst), of per lijst, of altijd in één agenda die je kiest. Bij 📅 zelf inplannen en bij een blok in de agenda kies je per keer een andere agenda (of geen); zo'n blok gaat er meteen in.
- **Abonneer-link voor je werkagenda** — Instellingen → Agenda's & accounts → 📡: een alleen-lezen .ics-link met de blokken van de lijsten die je kiest (bijv. Werk), allemaal op „vrij”. Geef hem aan Copilot om ze in je werkagenda te zetten, of abonneer je erop in Outlook. Bijgewerkt bij elke wijziging; intrekken of vernieuwen kan altijd (SETUP.md D4).
- **Per half uur** — blokken beginnen op een heel of half uur (instelbaar: kwartier/half uur/heel uur). Eindigt een afspraak om 10:15, 10:20 of 10:30, dan begin je om 10:30; bij 10:40 of 10:45 om 11:00. Wat er tot dan overblijft is je pauze. Afspraken die in Google/Outlook op **„vrij”** staan tellen niet mee (ook niet via een Outlook-agendalink).
- **Locaties** met reistijd (enkele reis vanaf huis) en optioneel adres; afspraken met een herkenbare plaats krijgen automatisch reistijd.
- Een taak of project kan een eigen locatie hebben (bijv. „printen op kantoor” → alleen op kantoordagen).

## Inloggen en delen
- Inloggen met Google, of met elk e-mailadres via een inloglink per mail (zonder wachtwoord). Ook als gelinkt account toe te voegen.

- **Inloggen met Google of Microsoft** (Firebase Authentication). Je planning staat online (Firestore) en is op elk apparaat hetzelfde, ook offline bruikbaar.
- **Zakelijk + privé**: log in met het ene account en koppel het andere erbij; daarna kom je met beide in hetzelfde Tijdkompas.
- **Lijsten delen**: nodig iemand uit op e-mailadres; die ziet de uitnodiging zodra hij inlogt. Alle leden zien en bewerken de taken en projecten van die lijst live.
- In een gedeelde lijst kies je per taak **wie het doet**; de planner plant alleen jouw eigen taken in. Je werktijden en locaties blijven persoonlijk.
- Niet ingelogd? Dan opent Tijdkompas met een welkomstpagina: **Inloggen met Google**, of klein daaronder **Lokaal** (begint leeg, alles alleen in deze browser, nooit naar de cloud) en **Demo** (voorbeelddata; wat je verandert, wordt niet onthouden). Bij Lokaal en Demo staat bovenin een balk die dat zegt.
- **Cookies en opslag**: alles wat Tijdkompas in je browser bewaart (en wat Google of Microsoft zetten bij inloggen of koppelen) staat per groep met uitleg; per groep of onderdeel aan of uit, onderdelen die elkaar nodig hebben gaan mee aan of uit. Te wijzigen via Instellingen → Overig of de link op de welkomstpagina.
- **Opslag per lijst in je eigen Google Drive of OneDrive** (verborgen app-map): bijvoorbeeld je werklijst in je zakelijke OneDrive. Zo'n lijst is persoonlijk; de cloud kent dan alleen naam, icoon en kleur. Wijzigingen van meerdere apparaten worden per taak samengevoegd.
- Titels en plaatsen van agenda-afspraken gaan nooit naar de cloud, alleen tijden.

Eenmalige setup door de eigenaar: zie [SETUP.md](SETUP.md).

## Agenda's
- Outlook zonder Microsoft-koppeling: publiceer je Outlook-agenda als link en voeg die toe (alleen lezen; SETUP.md stap D).

- Bestaande afspraken komen uit Google/Outlook (rechtstreeks, zodra ingesteld) of uit een .ics-bestand.
- Per agenda: *Bezet* (er wordt omheen gepland), *Rooster van lijst* (de afspraken zijn de vaste tijden van bijv. werk) of *Niet meetellen*.
- Per lijst een doelagenda; „In mijn agenda zetten” maakt, verschuift en verwijdert de blokken daar.

## Takenlijsten (Google Taken / Microsoft To Do)
- Koppel in ⚙️ Instellingen → Koppelingen je Google Taken (ook de taken uit Gmail en Google Agenda) of Microsoft To Do (de taken uit Outlook).
- Elke takenlijst verschijnt na het koppelen vanzelf als eigen lijst; geef hem gerust een andere naam. Of kies zelf bij welke Tijdkompas-lijst hij hoort. Dat kan ook vanuit de lijst zelf (⚙️ → „Taken synchroniseren met”).
- Zo'n lijst is een gewone Tijdkompas-lijst: projecten, losse taken, matrix, duur, deadline (moet echt af) en streefdatum (wanneer jij het af wilt).
- Wat Google/Microsoft zelf kunnen, gaat twee kanten op mee: titel, notitie, deadline (als vervaldatum), afvinken en weggooien.
  Google: projecten worden taken met subtaken (en een taak die in Google subtaken krijgt, wordt hier een project).
  Microsoft To Do: ⭐ belangrijk = matrix „Nu doen”; projecten staan daar als gewone taak (To Do kent geen subtaken).
  De rest (matrix, duur, streefdatum, wie, wacht op…) staat in Tijdkompas zelf. Elke 10 minuten, of direct met 🔄.
- Een veiligheidsstop voorkomt dat er massaal taken verdwijnen als er iets niet goed geladen is.

- Synchroniseert **automatisch, twee kanten op**: wat je hier toevoegt, wijzigt of afvinkt staat binnen een paar seconden in Google Taken / To Do; wijzigingen daar komen binnen zodra je terug in het tabblad komt, en anders binnen 1,5 minuut.
  Een lijst wordt gesynchroniseerd door het account dat hem gekoppeld heeft (op een apparaat waar dat account verbonden is).

## Starten
- Je begint zonder lijsten: maak er zelf een (Werk, Thuis, je hobby…) of koppel een takenlijst van Google of Microsoft.

## Gelinkte accounts (bijv. privé en werk)
- Elk account is zelfstandig: eigen koppelingen (agenda, takenlijsten, Drive), eigen planning en eigen kleuren.
- Link ze vanuit het hoofdaccount: Account → „Gelinkte accounts” → ＋ Google-/Microsoft-account toevoegen (als je beide op dit apparaat kunt inloggen).
- Of met een **koppelcode** (ook op twee verschillende apparaten): vraag op het andere account een code aan (6 tekens, 10 minuten geldig),
  vul op het hoofdaccount het e-mailadres van dat account en de code in, en bevestig daarna op het andere account. Weigeren kan ook.
- Daarna zie je met elk account ook de lijsten (en taken) van de ander, en hun agenda en planning gedimd op de achtergrond.
  De planner plant om alles heen; lijsten van het andere account plant dat account zelf in, in zijn eigen agenda.
- Loskoppelen kan altijd, vanaf het hoofdaccount én vanaf het gelinkte account („Loskoppelen van …”): ieder houdt zijn eigen lijsten.
  Linken is wederzijds; is één kant losgekoppeld, dan kan geen van beide nog bij de gegevens van de ander.

## Boodschappen 🛒

Een boodschappenlijstje waar je alles op kunt zetten, van heel algemeen (`drinken`) tot heel precies (`Arla biologische halfvolle melk 1,5 l`).

- **Invoer**: `2x melk`, `melk x2`, `3 bananen`; meerdere tegelijk met komma's; `lamp #bouwmarkt` kiest het soort winkel, `cola @jumbo` zet de supermarkt vast.
- **Per soort winkel**: Tijdkompas deelt alles zelf in (supermarkt, bouwmarkt, drogist, tuincentrum, dierenwinkel, watersport, …). Klopt het niet, tik dan op het icoon rechts en kies; dat wordt onthouden, ook voor varianten (`brood` → bakker geldt dan ook voor `volkoren brood`).
- **Keuzeruimte**: de vier streepjes naast een boodschap laten zien hoeveel keuze je nog openlaat. Tik op een boodschap voor *Specifieker maken*: woorden en merken die in de passende producten voorkomen (`melk` → halfvolle, volle, bio, Campina…). Bij een soort (`drinken`, `fruit`, `gereedschap`) krijg je voorstellen.
- **Prijzen**: per supermarkt het goedkoopste passende product, vergeleken per liter/kilo/stuk (geen grootverpakking als je gewoon "melk" schrijft), plus *Alles bij één supermarkt* (totaal per winkel) en *Per product de goedkoopste*. 📌 = hier halen, 🎯 = precies dit product.
- **Favorieten ⭐**: je vaste producten, zo precies als je wilt (`Calvé pindakaas`, `Campina halfvolle melk`). Maak ze met ☆ in de prijstabel, met *Favoriet maken* in het venster of onderaan bij *Favorieten*. Zet je daarna iets algemeens op je lijstje (`melk`, `pindakaas`, of een soort als `drinken`), dan tellen de prijzen en aanbiedingen van je favoriet(en), niet die van alle melk. Per boodschap uit te zetten (*Toch alle … vergelijken*). Is een favoriet in de aanbieding terwijl hij niet op je lijst staat, dan zie je dat bovenaan (*misschien inslaan?*).
- **Aanbiedingen**: 📉 betekent nu minstens 10% onder de gewone prijs van de afgelopen weken. Bonus-acties als "2e halve prijs" en de folder van volgende week zitten er (nog) niet in.
- **Weergaven**: per soort winkel, per supermarkt (waar het het goedkoopst is) of op volgorde; *In de winkel* geeft grote regels zonder prijzen. Afgevinkt gaat naar *In je mandje*; *Lijst opschonen* haalt dat weg en onthoudt het voor *Vaak gekocht*.
- **Bron**: de open dataset van [Checkjebon.nl](https://github.com/supermarkt/checkjebon) (MIT-licentie), ± 100.000 producten van AH, Jumbo, Lidl, Plus, Dirk, Hoogvliet, SPAR, DekaMarkt, Poiesz en Vomar.
  De workflow `.github/workflows/prijzen.yml` (`tools/prijzen.mjs`) haalt die elke ochtend op, houdt 35 dagen prijsgeschiedenis bij en zet `prijzen.json.gz` op de tak `data` (altijd één commit). Lukt dat niet, dan haalt de app de dataset rechtstreeks bij Checkjebon (dan zonder aanbiedingen).
- **Je eigen winkels**: maak bij ⚙️ Instellingen → Locaties een locatie aan en vink *Winkel of winkelcentrum* aan. Geef aan welke supermarkten en andere winkels er zitten, en hoe je er komt: *even langs vanaf huis* (reistijd) of *op de terugweg van* een andere locatie (bv. Kantoor, met omweg in minuten), en hoe laat hij dichtgaat.
  De lijst geeft dan advies *Waar en wanneer*: welke winkel het meeste van je lijstje heeft, wat het daar kost, wat er in de aanbieding is, en wanneer je er langskomt (de eerstvolgende werkdag op die locatie, als de winkel dan nog open is).
  *Na je werk inplannen* zet het lijstje als taak met een blok direct na je werk (zonder extra reistijd vanaf huis); *Inplannen…* maakt een taak bij die winkel en opent het inplanvenster (met reistijd). Op Vandaag verschijnt een seintje als je vandaag langs zo'n winkel komt.
  Zonder eigen keuze vergelijkt de prijslijst alleen de supermarkten van je eigen winkels.
- De lijst is persoonlijk en gaat via je gebruikersdocument mee naar je andere apparaten (geen nieuwe Firestore-regels nodig).

## Kleuren
- Kies per account de kleuren bij ⚙️ Instellingen → Overig (Bos, Perkament, Aubergine & cyaan, Aubergine licht, Nachtzee, Herfst, Grafiet, Lente).
  Een gelinkt account zonder eigen keuze krijgt aubergine & cyaan, zodat je meteen ziet met welk account je kijkt.

## Snelinvoer

`Offerte sturen ~45m !u ^vr #presentatie +werk`

- `~1u30` geschatte duur · `!u` urgent · `!b` belangrijk · `!nb` niet belangrijk
- `^vr`, `^morgen`, `^15-11` deadline · `#woord` project · `+werk` overzicht
- Toetsen: `n` nieuwe taak, `p` nieuw project

## Techniek

**Veiligheid**: alles van buiten (gedeelde lijsten, agenda's, bestanden) gaat door `js/veilig.js`, en alles wordt bij het tonen ontsmet.
Een Content-Security-Policy in `index.html` laat alleen scripts van de app zelf en van Google/Firebase toe (van `accounts.google.com` alleen `/gsi/client`). In een frame van een andere site start de app niet (`js/kader.js`, tegen clickjacking); je krijgt dan alleen een link om Tijdkompas in een eigen venster te openen. Bij uitloggen worden ook de herstelpunten en een lopende koppelcode op dat apparaat gewist. MSAL staat vast in `js/vendor/`, met een SRI-hash.
`tests/veiligheid.mjs` controleert dit (`cd tests && npm install && node veiligheid.mjs`); dat gebeurt ook bij elke push en pull request (GitHub Actions).

**Wijzigingen** (ook door AI-agenten) komen via een pull request naar `main`; de eigenaar bekijkt en merget, want `main` staat meteen live.
`.github/CODEOWNERS` vraagt bij elke wijziging (en in het bijzonder `firestore.rules`, `worker/` en `.github/`) om de goedkeuring van de eigenaar.
De afspraken voor wie aan de code werkt staan in [`AGENTS.md`](AGENTS.md).

Statische site zonder build-stap: `js/data.js` (model + opslag), `js/plan.js` (dagindeling, inroosteren, .ics), `js/cloud.js` (Firebase: inloggen, Firestore-opslag als verschil-synchronisatie, delen), `js/koppeling.js` + `js/sync.js` (Google Agenda / Outlook), `js/schijf.js` (lijsten in eigen Drive/OneDrive, 3-wegs samenvoegen), `js/app.js` (UI), `js/toestemming.js` + `js/welkom.js` (Lokaal/Demo/inloggen, welkomstpagina, cookies en opslag), `js/boodschappen.js` + `js/prijzen.js` (boodschappenlijst en prijsvergelijking). Beveiligingsregels: `firestore.rules`.
