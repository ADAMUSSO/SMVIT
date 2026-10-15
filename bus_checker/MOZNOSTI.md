# Bus checker — možnosti riešenia v0.1

Nápad: malé zariadenie s ESP32 a displejom, ktoré ukazuje najbližšie odchody autobusov a električiek. Zastávky a linky sa vyberajú v telefóne. Neskôr by sa dalo prepínať priamo na zariadení, prípadne by sa zastávky vyberali automaticky podľa polohy telefónu (GPS): „kde som, aké linky tu idú, ktorým smerom a kedy“.

Toto je zoznam možností na diskusiu, nie hotový návrh. Nič z toho zatiaľ nie je odskúšané.

## Dve otázky, ktoré rozhodnú o všetkom ostatnom

1. **Odkiaľ zobrať dáta o odchodoch.** Bez spoľahlivého zdroja nemá zvyšok projektu zmysel. Treba vedieť, o ktoré mesto ide (predpoklad nižšie: Bratislava, DPB + IDS BK — treba potvrdiť).
2. **Je to tabuľa na stene, alebo vreckové zariadenie?** Doma pri dverách stačí pár pevných zastávok. Režim „podľa GPS“ dáva zmysel hlavne vtedy, keď je zariadenie pri mne, alebo keď sa údaje zobrazujú aj v telefóne. Tabuľa doma podľa polohy telefónu môže fungovať ako „čo ide tam, kde práve som“, ale pozerať sa na ňu budem len doma.

## 1. Zdroj dát

| Zdroj | Čo dáva | Real-time? | Poznámky |
|---|---|---|---|
| GTFS cestovné poriadky na [opendata.bratislava.sk](https://opendata.bratislava.sk/) | zastávky so súradnicami, linky, smery, plánované časy | nie, iba plán | Oficiálne, automaticky aktualizované, licencia CC BY-NC 4.0 (na osobný nekomerčný projekt by mala stačiť). Súbor je veľký, ESP32 ho sám nespracuje. |
| GTFS IDS BK — regionálne autobusy ([MobilityDatabase](https://mobilitydatabase.org/feeds/gtfs/mdb-2919)) | to isté pre prímestské linky | nie | Iba ak treba aj regionálne linky. |
| [imhd.sk online tabuľa](https://imhd.sk/ba/doc/sk/14427/Online-zastavkova-tabula) | odchody v reálnom čase na zastávke | áno | Verejné vývojárske API som nenašiel. Neoficiálne čítanie stránky môže porušovať podmienky a kedykoľvek prestať fungovať. Pred použitím overiť alebo ich kontaktovať. |
| [CP API (INPROP)](https://www.inprop.sk/files/products/tt/CP_API.pdf) | vyhľadávanie spojení a odchodov | overiť | Dokumentácia verejného API cp.sk. Treba prečítať podmienky, cenu a registráciu a overiť, či obsahuje meškania MHD. |
| DPB polohy vozidiel (napr. [mrtineu/MHD_API](https://github.com/mrtineu/MHD_API)) | polohy vozidiel | približne, podľa fór obnova raz za 2–3 min | Neoficiálne. Odchody by sa museli dopočítať. |
| [Transitous](https://transitous.org/) (MOTIS) | otvorené API na odchody zo zastávky aj vyhľadanie zastávok podľa súradníc | podľa dostupných dát | Pokrytie Slovenska som neoveril. Stačí skúsiť dopyt na zastávku v Bratislave. |

**Pracovné odporúčanie:** začať s GTFS (plánované časy). Je oficiálne, stabilné a obsahuje všetko pre GPS režim (súradnice zastávok, linky, smery). Real-time pridať neskôr, ak sa nájde legálny zdroj. Plán a real-time sa líšia hlavne pri meškaní, preto má displej vždy ukázať, či ide o plánovaný čas.

## 2. Architektúra — kto čo robí

### A) Samostatné ESP32
ESP32 sa cez Wi-Fi pýta priamo API a výsledok zobrazí. Nastavenie cez webovú stránku, ktorú hostí samotné ESP (v sieti alebo ako vlastný prístupový bod).

- \+ Najmenej súčastí, nič ďalšie nebeží.
- − GTFS sa na ESP32 nezmestí ani nespracuje. Funguje to iba s API, ktoré vracia priamo odchody.
- − HTTPS, veľké JSON odpovede a zmena API znamenajú prepisovanie firmvéru.
- − GPS režim je ťažký, ESP nevie, kde je telefón.

### B) ESP32 + vlastný malý server (odporúčané pre začiatok)
Server (Raspberry Pi doma, notebook alebo bezplatný cloud) stiahne GTFS alebo volá API, vyberie odchody a pošle ESP krátky, už pripravený JSON, napr. `[{"linka":"9","smer":"Karlova Ves","o":"3 min"}]`. Telefón posiela na server výber zastávok aj polohu.

```
telefón (web/PWA) ──výber, GPS──▶ server ──GTFS / API──▶ zdroje dát
                                     │
                                     └──krátky JSON──▶ ESP32 + displej
```

- \+ ESP32 je jednoduchý „hlúpy“ displej, logika sa mení na serveri bez preflashovania.
- \+ GPS režim je prirodzený: server porovná polohu telefónu so súradnicami zastávok.
- \+ Ľahko sa ladí na PC (Python).
- − Musí niekde bežať server.

### C) ESP32 + telefón cez Bluetooth (BLE)
Telefón stiahne dáta cez mobilný internet a pošle ich do ESP cez BLE. ESP iba zobrazuje.

- \+ Funguje vonku bez Wi-Fi, ako vreckový doplnok.
- \+ Telefón má GPS aj internet.
- − Potrebná aplikácia v telefóne. Web Bluetooth funguje v Chrome na Androide, na iPhone v Safari nie. Na iOS by bola nutná natívna aplikácia.
- − Pri vypnutej aplikácii telefónu zariadenie nič nezobrazí.

**Kombinácia B + C** je možná neskôr: doma Wi-Fi zo servera, vonku BLE z telefónu.

## 3. Nastavovanie v telefóne

| Možnosť | Náročnosť | Poznámka |
|---|---|---|
| Webová stránka priamo na ESP32 | nízka | Iba v rovnakej sieti. Bez GPS. Dobré na prvé nastavenie Wi-Fi (napr. knižnica WiFiManager). |
| Webová stránka / PWA na serveri | stredná | Funguje na Androide aj iPhone. Poloha cez prehliadač (Geolocation API) iba pri otvorenej stránke a cez HTTPS. |
| Telegram bot | nízka | Poslanie polohy a výber zastávok tlačidlami v chate. Netreba robiť vlastnú aplikáciu. |
| Natívna aplikácia (Flutter, Kotlin, MIT App Inventor) | vysoká | Jediná cesta k polohe na pozadí a k BLE na iOS. |

Automatické sledovanie polohy na pozadí je zložité a zaťažuje batériu. Jednoduchší variant: v telefóne stlačím „Som tu“ a zariadenie sa prepne na zastávky okolo.

## 4. Logika „zastávky okolo mňa“

1. Z GTFS `stops.txt` nájsť zastávky v okruhu cca 300–500 m od polohy (vzdialenosť podľa haversine vzorca).
2. Zastávky s rovnakým názvom (nástupištia opačných smerov) zoskupiť.
3. Pre každú linku a smer (`trip_headsign`) zobraziť najbližšie 1–2 odchody.
4. Zoradiť podľa vzdialenosti zastávky alebo času odchodu. Na malom displeji vybrať najviac 4–6 riadkov.

Treba myslieť na polnočné spoje (GTFS časy nad 24:00), výluky a sviatky (`calendar_dates.txt`) a časové pásmo / letný čas. ESP32 si čas synchronizuje cez NTP.

## 5. Hardvér

### Doska
- **ESP32 DevKit + samostatný displej:** najlacnejšie a najflexibilnejšie, ale treba kabeláž.
- **Doska s integrovaným displejom:** napr. LilyGO T-Display S3 (1,9" farebný) alebo „Cheap Yellow Display“ ESP32-2432S028 (2,8" dotykový). Menej spájkovania, dotyk môže nahradiť tlačidlá.

### Displej
| Typ | Pre | Proti |
|---|---|---|
| OLED 0,96–1,3" (SSD1306/SH1106, 128×64) | lacný, kontrastný, jednoduchý | malý, 3–4 riadky textu, vypaľovanie pri statickom obraze |
| TFT 1,9–2,8" (ST7789/ILI9341) | farby, viac riadkov, farebné čísla liniek | vyššia spotreba |
| E-paper 2,9–4,2" | čitateľný na slnku, minimálna spotreba, pekný na stenu | pomalé prekreslenie (sekundy). Pri odpočte minút stačí obnova raz za 30–60 s. |
| LED matica HUB75 64×32 | vyzerá ako skutočná tabuľa na zastávke | väčšia, potrebuje 5 V napájanie s vyšším prúdom, menej textu |

### Ovládanie na zariadení (neskorší krok)
2–3 tlačidlá alebo otočný enkóder: prepínanie uložených zastávok, režim „obľúbené“ / „okolo mňa“. Na dotykovej doske stačia ťuknutia.

Ceny a dostupnosť súčiastok zatiaľ neboli overené.

## 6. Návrh postupu

1. **Overiť dáta (bez hardvéru):** Python skript na PC načíta GTFS a pre zvolenú zastávku vypíše najbližšie odchody. Výsledok porovnať s imhd.sk alebo s tabuľou na zastávke.
2. **Server:** malé API (napr. FastAPI/Flask) `GET /odchody?zastavka=...` a `GET /okolo?lat=..&lon=..`.
3. **ESP32 MVP:** pripojenie na Wi-Fi, každých 30 s stiahnuť JSON zo servera a zobraziť riadky „linka – smer – minúty“.
4. **Nastavovanie z telefónu:** jednoduchá webová stránka na výber obľúbených zastávok.
5. **GPS režim:** tlačidlo „Som tu“ na webe pošle polohu na server.
6. **Neskôr:** real-time zdroj, tlačidlá na zariadení, krabička z 3D tlačiarne, prípadne BLE variant.

## Otvorené otázky

- Ktoré mesto (a sú potrebné aj regionálne autobusy či vlaky)?
- Stacionárna tabuľa, vreckové zariadenie, alebo oboje?
- Android, iPhone, alebo oboje?
- Stačia plánované časy, alebo je real-time podmienkou?
- Kde môže bežať server (doma Raspberry Pi, školský server, cloud)?
- Rozpočet a preferovaný typ displeja?

## Zdroje

- [Bratislava open data — cestovné poriadky MHD](https://opendata.bratislava.sk/) · [článok SITA o zverejnení](https://sita.sk/nasadoprava/na-transparentnom-portali-bratislavy-najdu-ludia-uz-aj-aktualne-cestovne-poriadky-mhd/)
- [MobilityDatabase — GTFS IDS BK regionálne autobusy](https://mobilitydatabase.org/feeds/gtfs/mdb-2919)
- [imhd.sk — online zastávková tabuľa](https://imhd.sk/ba/doc/sk/14427/Online-zastavkova-tabula)
- [Verejné API pre www.cp.sk (PDF)](https://www.inprop.sk/files/products/tt/CP_API.pdf)
- [Slovensko.digital — diskusia o API MHD Bratislava](https://platforma.slovensko.digital/t/rychlejsie-updatovanie-api-mhd-bratislava/8717)
- [GitHub mrtineu/MHD_API](https://github.com/mrtineu/MHD_API)
- [Travel::Status::MOTIS — príklad dopytu na odchody cez MOTIS](https://metacpan.org/pod/Travel::Status::MOTIS)
