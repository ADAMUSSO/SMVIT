# SMVIT · Systémové myslenie v IT a digitálna fabrikácia

Zimný semester 2026/2027 · PRJ-007 Hravo · aktualizované 3. 12. 2026

## Termíny a hodnotenie

| Povinnosť                               | Termín                                            | Stav a zdroj                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Priebežný test                          | 6. týždeň semestra                                | Podľa informačného listu 10 %. Riaďte sa evidenciou predmetu.                                                                                                                                                                                                                                                                                                                                                                          |
| Semestrálny projekt Hravo               | Termín a miesto odovzdania treba potvrdiť         | Projekt tvorí 70 % a jeho odovzdanie je podmienkou účasti na obhajobe. Stav odovzdania treba potvrdiť.                                                                                                                                                                                                                                                                                                                                                     |
| Záverečná obhajoba Hravo                | **Pondelok 7. 12. 2026, 14:30–15:00 (blok tímu)** | Blok nahlásil Nikolas; treba potvrdiť, či ide o oficiálny slot obhajoby, a kde bude. 20 %. Cieľ podľa tímu: **15 min prezentácia + 15 min diskusia**. [Aktuálna osnova KNIFE](knife/content/docs/en/sthdf/PRJ-007-Hravo/students/final-presentation/index.md) uvádza 15 + 15 minút ako plán tímu. |
| Skúškový termín v rozvrhu FIIT, riadny  | **21. 1. 2027, 10:30–13:15**                      | 2. beh, U120 (−1.58). Samostatný termín uvedený vo fakultnom rozvrhu, nie potvrdenie obhajoby Hravo. Overiť, či po pondelkovej obhajobe bude pre tím ešte relevantný. [Rozvrh FIIT, stav 25. 11. 2026](https://www.fiit.stuba.sk/dokumenty/docs/organizacia_studia/Rozvrh_skusok_ZS_2026_2027_predmety.pdf)                                                                                                                                                |
| Skúškový termín v rozvrhu FIIT, opravný | **2. 2. 2027, 10:30–13:15**                       | 2. beh, U120 (−1.58). [Rozvrh FIIT, stav 25. 11. 2026](https://www.fiit.stuba.sk/dokumenty/docs/organizacia_studia/Rozvrh_skusok_ZS_2026_2027_predmety.pdf)                                                                                                                                                                                                                                                                                                |

Zdroj hodnotenia je [informačný list predmetu](Systémové%20myslenie%20v%20IT.pdf).

## Projekt a materiály

- **Hravo** je webový konfigurátor personalizovaného Luda s 3D tlačenými figúrkami. Fotografický prototyp berie tri zábery z mobilu a v režime `landmark` vytvára GLB náhľad a skúšobné STL. Na návrat k vývoju slúži [prehľad repozitára](README.md) a [návod pre Flask backend](custom_ludo/backend/README.md).
- Backend podporuje aj lokálne režimy `triposr` (čelný portrét) a `triposr-multiview` (tri zábery, ktoré možno vybrať aj z videa). Nastavenie a digitálna kontrola STL sú v [návode pre backend](custom_ludo/backend/README.md).
- [Projektová dokumentácia KNIFE](knife/content/docs/en/sthdf/PRJ-007-Hravo/index.md) sa sprístupňuje cez `/docs/`. Obsahuje SDLC, Q12, 7Ds a podklady k odovzdaniu. Doplnený je [denník vývoja](knife/content/docs/en/sthdf/PRJ-007-Hravo/projects/7ds/01.D1-Management/05.WorkActivitiesEvidence/index.md#development-journal) podľa commitov a [problémy a riešenia](knife/content/docs/en/sthdf/PRJ-007-Hravo/projects/7ds/07.D7-LessonLearned/07.TroubleShooting/index.md#problems-we-encountered-and-how-we-addressed-them). Pred odovzdaním treba doplniť osobné reflexie a zaznamenať výsledky novej tlače po skúške. Postup demonštrácie je v [checkliste skenovania mobilom](knife/content/docs/en/knifes/K-TASK-HRAVO-004-run-and-scan-with-phone/index.md).
- [Biznis plán](business_plan.docx) opisuje zákazníkov, trh a koncept produktu. Vedľajšie cvičenia a prototypy sú v [bus_checker](bus_checker/), [humidity_checker](humidity_checker/) a [dispenser](dispenser/).
- Pre plánovanú obhajobu 7. 12. overiť, či je blok 14:30–15:00 oficiálny, potvrdiť miesto, doplniť odkazy na materiály a prejsť tok konfigurátor → QR → snímky → 3D náhľad → ukážka vytlačenej figúrky. Stav lokálneho servera zistiť pri spustení podľa návodu.

## Príprava obhajoby 7. 12.

- **Štvrtok 3. 12.** · V repozitári sú [štyri STL figúrky](Vystupy/Hravo-STL-2026-12-03/) a [projektová prezentácia](Vystupy/Hravo%20-%20prezentacia%20projektu.pptx). Overiť priradenie figúrok a dostupnosť príslušných GLB pre náhľad.
- **Piatok** · Overiť celý tok na skutočnom mobile (QR, HTTPS, kamera, náhľad). Otvoriť STL v sliceri: skontrolovať rozmery, základňu, podpery, zmestenie a čas tlače. Nachystať záložný GLB, krátke offline video a prezentáciu v PDF.
- **Víkend** · Najprv vytlačiť jednu figúrku v plánovanej veľkosti; overiť stabilitu a čitateľnosť tváre, až potom tlačiť zvyšok podľa času. Odfotiť výsledok a zapísať čas tlače, materiál a zistené chyby. Ak nebude celá sada, jasne odlíšiť vytlačený prototyp od digitálnych modelov.
- **Nedeľa** · Prejsť prezentáciu nanečisto, rozdeliť rečníkov a otázky. Potvrdiť presný slot obhajoby a stav, miesto a termín povinného odovzdania. Blok 14:30–15:00 sa v rozvrhu prekrýva s prednáškou SMVIT (13:00–14:50). Seminár 17:00–18:50 vo FABLABe je samostatná položka rozvrhu.

- **Záložné video k obhajobe:** [HRAVO – animácia, 26 s](Vystupy/Hravo%20-%20animacia%20na%20obhajobu.mp4). Stiahnuť na prezentačné PC a skúsiť offline. Používa ukážkové 3D predlohy HRAVO; nejde o záznam reálnej tlače.

### Osnova na 15 + 15 minút

[Upravená prezentácia na obhajobu](Vystupy/Hravo%20-%20obhajoba%2015%20min.pptx) má 12 slajdov. Poznámky obsahujú presné časovanie, body pre rečníkov a postup pre prípad výpadku živého dema. Slajd 11 stručne ukazuje, kde AI pomohla s grafikou, dizajnom webu a kódom.

1. **0:00–1:50** · Hravo, zákazník a personalizovaná sada.
2. **1:50–6:00** · Konfigurátor, QR, výber záberov, 3D náhľad a skúšobná objednávka. Pri problémoch prejsť na snímky v prezentácii.
3. **6:00–8:50** · TripoSR, MediaPipe a spoj hlavy s telom.
4. **8:50–11:40** · Štyri STL modely, skorší výtlačok a rozsah testovania.
5. **11:40–14:15** · Návrh ceny, použitie AI, ďalšie kroky a tím. **14:15–15:00** · Rezerva.
6. **15 min diskusia** · Pripraviť si odpovede k podobnosti, času a cene výroby, ochrane fotiek a správaniu pri nepodarenom skene.

### Stav KNIFE pred obhajobou

- [Odovzdávací checklist](knife/content/docs/en/sthdf/PRJ-007-Hravo/students/index.md) porovnáva sedem sekcií šablóny s tým, čo je skutočne pripravené.
- Obsah prezentácie a offline záloha sú pripravené. Pred odovzdaním doplniť potvrdené čísla ST a osobné profily, štyri reflexie, skúšku na mobile a dôkaz o novej tlači. Potvrdiť miesto a spôsob odovzdania.
- Aktuálnu dokumentáciu ukázať cez [lokálny KNIFE](http://localhost:3000/en/sthdf/PRJ-007-Hravo/). V prípade výpadku použiť PowerPoint alebo PDF z priečinka `Vystupy/`.

## Denník zmien


- **3. 12. 2026** · Audit všetkých sekcií KNIFE. Zladené výstupy a checklist s decembrovým demom, odstránené neoverené tvrdenia o hotovej tlači, opravené odkazy na podklady k prezentácii.

- **3. 12. 2026** · Opravený lokálny náhľad KNIFE. Setup a synchronizácia zdrojov sú v [návode](knife/README.md).

- **3. 12. 2026** · Doplnený dokumentačný denník KNIFE podľa histórie repozitára, záznam problémov a riešení a použitie AI v poznámkach a na slajde 11. Nič nebolo odovzdané.

- **3. 12. 2026** · Vyrenderovaná 26-sekundová animácia obhajoby podľa 3D predlôh a farieb HRAVO. Zachováva hlavu modrej figúrky a ukazuje model, tlač a dosku. Nič nebolo odovzdané.

- **3. 12. 2026** · [Prezentácia na obhajobu](Vystupy/Hravo%20-%20obhajoba%2015%20min.pptx) má titulný vizuál NIRA a v úvode rendery štyroch tímových STL. [Web Hravo](custom_ludo/web/index.html) zobrazuje v ukážkach generické figúrky.

- **3. 12. 2026** · Pripravená [upravená prezentácia Hravo na 15 minút](Vystupy/Hravo%20-%20obhajoba%2015%20min.pptx) s časovanými poznámkami, snímkami dema a rendermi štyroch tímových STL. Pred obhajobou prejsť živé demo a prezentáciu nanečisto.

- **3. 12. 2026** · Stiahnutá aktualizácia Hravo s lokálnym generovaním cez TripoSR, prezentáciou a štyrmi STL modelmi. [Zmeny na GitHube](https://github.com/ADAMUSSO/SMVIT/compare/deb9bfd...3f7372c).

- **3. 12. 2026** · Nikolas nahlásil pondelkový blok HRAVO 14:30–15:00. Miesto a potvrdenie oficiálnej obhajoby nie sú uvedené.

- **3. 12. 2026** · Podľa plánu tímu doplnené štyri modely, víkendový prototyp a formát 15 + 15. [Výsledky testov](knife/content/docs/en/sthdf/PRJ-007-Hravo/projects/sdlc/05-Testing/test-results.md) a [fotografický postup](custom_ludo/docs/fotograficky-prototyp.md).

- **3. 12. 2026** · Podľa informácie od Nikolasa tím plánuje obhajobu Hravo na 7. 12.; čas a miesto zatiaľ nepotvrdené.
- **3. 12. 2026** · Doplnený riadny a opravný termín podľa [rozvrhu FIIT z 25. 11. 2026](https://www.fiit.stuba.sk/dokumenty/docs/organizacia_studia/Rozvrh_skusok_ZS_2026_2027_predmety.pdf).
- **3. 12. 2026** · Založený prehľad predmetu.
- **16. 11. 2026** · Do vetvy `main` pribudla integrácia KNIFE s dokumentáciou dostupnou z aplikácie. [PR #2](https://github.com/ADAMUSSO/SMVIT/pull/2)
