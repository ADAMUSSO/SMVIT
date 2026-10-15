# Bus checker — návrh v0.1

Prvá verzia: v aplikácii v telefóne si vyberiem zastávku a linky. Aplikácia pripraví rozpis odchodov a pošle ho do ESP32. ESP32 potom beží samostatne a ukazuje, čo odchádza v najbližších 10 minútach.

**Podmienka: žiadny server ani PC.** Celý systém tvorí telefón a ESP32. Telefón treba iba na nastavenie a občasné obnovenie rozpisu, inak zariadenie funguje samo.

Nadväzuje na [MOZNOSTI.md](MOZNOSTI.md) (kombinácia architektúr A a C bez servera).

## Rozsah v0.1

**Áno:**
- jedna zastávka (aj s viacerými nástupišťami), ľubovoľný výber liniek a smerov
- plánované časy z GTFS Bratislava
- okno 10 minút (nastaviteľné v aplikácii)
- zariadenie funguje aj bez Wi-Fi a bez telefónu nablízku

**Zatiaľ nie:**
- real-time a meškania
- GPS režim, viac zastávok a prepínanie na zariadení

## Prečo GTFS spracúva telefón, nie ESP32

GTFS je zip so všetkými spojmi celého mesta. Hlavne `stop_times.txt` je príliš veľký na to, aby ho ESP32 stiahol, rozbalil a prehľadal (presnú veľkosť treba overiť). Telefón to zvládne bez problémov. Do ESP32 preto ide iba hotový malý rozpis pre jednu zastávku.

## Tok dát

```
opendata.bratislava.sk      aplikácia v telefóne                      ESP32 + displej
  GTFS .zip ──stiahne──▶    1. načíta GTFS
  (mobilné dáta / Wi-Fi)    2. vyberiem zastávku, linky, smery
                            3. vypočíta odchody na 7 dní
                            4. pošle rozpis + čas ──Bluetooth LE──▶  uloží do flash (LittleFS)
                                                                     nastaví si hodiny
                                                                     každých 15 s vyberie odchody
                                                                     v okne [teraz, teraz + 10 min]
                                                                     a vykreslí ich
```

**Hlavné rozhodnutie: telefón posiela rozpis dopredu, nie priebežne.** ESP dostane všetky odchody vybraných liniek na niekoľko dní a 10-minútové okno si vyberá sám podľa hodín.

- Telefón nemusí byť pri zariadení. Stačí sa raz za týždeň alebo pri zmene výberu pripojiť a poslať nový rozpis.
- Všetka zložitá práca s GTFS (kalendár, sviatky, časy po polnoci, letný čas) je v aplikácii. ESP iba porovnáva čísla.
- Bluetooth funguje bez akejkoľvek siete, takže zariadenie nepotrebuje Wi-Fi ani pri nastavovaní.

## Aplikácia v telefóne

**Flutter (Dart):** jeden kód pre Android aj iPhone. Natívna aplikácia je potrebná aj preto, že Web Bluetooth na iPhone nefunguje (pozri MOZNOSTI.md).

Logiku GTFS písať ako samostatný Dart modul bez závislosti na Flutteri. Dá sa tak spúšťať a testovať aj na PC (`dart run`, `dart test`) a do aplikácie sa iba pripojí. PC slúži iba na vývoj, v hotovom systéme nie je.

1. **Stiahnutie GTFS.** Zip z opendata.bratislava.sk uložiť v telefóne a znova sťahovať iba vtedy, keď je starý (napr. viac ako 1 deň).
2. **Výber zastávky.** Vyhľadanie podľa názvu v `stops.txt`. Nástupištia s rovnakým názvom alebo spoločnou `parent_station` zoskupiť.
3. **Výber liniek a smerov.** Z `stop_times` + `trips` + `routes` zostaviť zoznam dvojíc (linka, `trip_headsign`), ktoré na zastávke stoja. Výber zaškrtnutím.
4. **Výpočet odchodov.** Pre dni dnes až dnes+6:
   - zistiť platné `service_id` z `calendar.txt` a výnimiek v `calendar_dates.txt`,
   - pre ich jazdy vziať `departure_time` na vybranej zastávke,
   - čas nad 24:00 patrí k predchádzajúcemu prevádzkovému dňu,
   - vynechať jazdy, ktoré na zastávke končia (posledná `stop_sequence`), lebo tam sa nenastupuje,
   - prepočítať na Unix čas v pásme Europe/Bratislava (balík `timezone`), čím sa vyrieši aj letný čas.
5. **Odoslanie.** Nájsť zariadenie cez BLE, poslať rozpis a aktuálny čas, zobraziť potvrdenie (počet odchodov, platnosť).

Spracovanie GTFS môže trvať niekoľko sekúnd. Spustiť ho v samostatnom vlákne (`Isolate`), aby nezamrzlo rozhranie. Po prvom spracovaní si uložiť iba údaje potrebné pre vybranú zastávku.

Balíky: `http`, `archive` (zip), `csv`, `flutter_blue_plus` (BLE), `timezone`.

## Formát rozpisu (telefón → ESP32)

```json
{
  "v": 1,
  "cas": 1760544000,
  "zastavka": "Moja zastávka",
  "okno_min": 10,
  "platne_do": 1761148800,
  "linky": [
    {"l": "9",  "s": "Karlova Ves"},
    {"l": "4",  "s": "Dúbravka"},
    {"l": "31", "s": "Jasovská"}
  ],
  "odchody": [
    [1760544120, 0],
    [1760544300, 1],
    [1760544360, 2]
  ]
}
```

- `cas` = aktuálny čas telefónu v okamihu odoslania. ESP si podľa neho nastaví hodiny.
- Časy sú Unix čas v sekundách (UTC). ESP nerieši časové pásma ani letný čas, iba porovnáva s `time()`.
- `odchody` sú zoradené podľa času. Druhé číslo je index do `linky`, aby sa názvy neopakovali.
- `platne_do` = koniec posledného vypočítaného dňa. Po ňom ESP upozorní, že treba obnoviť rozpis.
- Odhad veľkosti: 3 linky × ~6 spojov/h × 19 h × 7 dní ≈ 2 400 odchodov ≈ 40 kB JSON. V RAM ako pole `struct { uint32_t t; uint8_t linka; }` ≈ 20 kB. Prenos cez BLE trvá rádovo sekundy. Keby to bolo pomalé, prejsť na binárny formát (≈ 12 kB).

## Prenos cez Bluetooth LE

ESP32 vystupuje ako BLE periféria s menom `BusChecker` a jednou službou:

| Charakteristika | Smer | Obsah |
|---|---|---|
| `rozpis` | zápis | JSON po kúskoch. Prvý bajt kúska: `0x01` = prvý, `0x02` = posledný, `0x03` = prvý aj posledný, `0x00` = stredný. Zvyšok tvoria dáta. |
| `stav` | čítanie + notify | krátky JSON: `{"ok":true,"odchodov":2400,"platne_do":...,"cas":...}` alebo chyba |

Telefón si vyžiada väčšie MTU (napr. 512) a posiela kúsky so zápisom s potvrdením. Po poslednom kúsku ESP JSON spracuje, uloží ho a cez `stav` pošle výsledok.

V0.1 bez párovania a hesla. Neskôr PIN pri párovaní, aby rozpis nemohol prepísať ktokoľvek v dosahu.

**Alternatíva Wi-Fi:** ESP ako vlastný prístupový bod a telefón posiela `POST /rozpis`. Ľahšie sa ladí, ale telefón sa musí prepínať medzi Wi-Fi sieťami a stratí pritom internet. Pre v0.1 preto BLE.

## Čas na ESP32

Bez servera a bez Wi-Fi je zdrojom času telefón, ktorý ho pošle s každým rozpisom.

- Kým je ESP napájané, hodiny bežia s presnosťou rádovo sekúnd za deň, čo na minútový odpočet stačí.
- **Po výpadku napájania sa čas stratí.** Riešenie: modul **RTC DS3231** s gombíkovou batériou (I²C, 2 vodiče). ESP si pri štarte prečíta čas z RTC a pri každom rozpise ho aktualizuje z telefónu. Pre samostatnú vec odporúčam RTC použiť od začiatku.
- Neskôr voliteľne: ak sa nastaví domáca Wi-Fi, ESP si čas zosynchronizuje aj cez NTP.

## ESP32 firmvér

PlatformIO + Arduino framework. Knižnice: `NimBLE-Arduino` (BLE, menej pamäte ako vstavaná knižnica), `LittleFS`, `ArduinoJson` (v7), `RTClib` (DS3231) a knižnica displeja podľa výberu (`TFT_eSPI`/`LovyanGFX` pre TFT, `U8g2` pre OLED, `GxEPD2` pre e-paper).

### Štart
1. Prečítať čas z RTC. Ak RTC chýba alebo nemá platný čas, čakať na telefón.
2. Načítať `/rozpis.json` z LittleFS, ak existuje.
3. Spustiť BLE (stále viditeľné, telefón sa môže kedykoľvek pripojiť).

### Hlavná slučka (každých 15 s)
```
now    = time()
prvy   = binárne vyhľadanie prvého odchodu s t >= now   (pole je zoradené)
riadky = odchody od prvého, kým t < now + okno_min*60, najviac N podľa displeja
minúty = (t - now) / 60, hodnota 0 sa zobrazí ako "teraz"
```

Vykresľovanie bude v jednej funkcii, napr. `vykresli(stav, riadky)`, aby sa dal displej vymeniť bez zásahu do logiky. Hodiny v hlavičke sa zobrazujú v miestnom čase (`TZ = "CET-1CEST,M3.5.0,M10.5.0/3"`).

### Čo ukazuje displej

| Situácia | Zobrazí |
|---|---|
| nie je platný čas | „Pripoj telefón (nastaví čas)“ |
| nie je rozpis | „Nahraj rozpis z aplikácie“ |
| rozpis vypršal (`now > platne_do`) | „Rozpis vypršal, obnov ho v aplikácii“ |
| v okne nič nejde | „Najbližších 10 min nič“ + najbližší ďalší odchod, napr. „9 Karlova Ves o 18:42“ |
| normálne | zoznam odchodov |

Náčrt pre TFT 320×170 (napr. T-Display S3), linky sú ilustračné:
```
 Moja zastávka                18:31
 ───────────────────────────────────
  9   Karlova Ves             teraz
  4   Dúbravka                3 min
  9   Karlova Ves             7 min
 31   Jasovská                9 min
 ───────────────────────────────────
 plánované časy · platné do 22.10.
```

## Štruktúra repozitára

```
bus_checker/
  MOZNOSTI.md
  NAVRH.md
  gtfs_rozpis/         Dart modul: GTFS → rozpis (testovateľný na PC)
  app/                 Flutter aplikácia (výber, BLE)
  firmware/            PlatformIO projekt pre ESP32
    platformio.ini
    src/main.cpp
```

## Postup

1. **Dart modul:** GTFS → na PC vypíše najbližšie odchody pre zastávku. Porovnať s imhd.sk.
2. **Dart modul:** výber liniek a smerov, export `rozpis.json`.
3. **ESP bez displeja:** rozpis vložený priamo v kóde, čas nastavený ručne cez sériovú linku, výpis 10-minútového okna na sériovú linku.
4. **ESP:** BLE služba + uloženie do LittleFS. Testovať aplikáciou nRF Connect (pošle bajty bez vlastnej aplikácie).
5. **Flutter aplikácia:** obrazovky výberu + BLE odoslanie pomocou modulu z krokov 1–2.
6. **ESP:** displej a RTC.
7. **Odolnosť:** všetky stavy z tabuľky vyššie, výpadok napájania, vypršaný rozpis, prerušený prenos.

Kroky 1–2 a 3–4 sa dajú robiť paralelne, spája ich iba formát rozpisu.

## Treba rozhodnúť pred začatím

- Ktorá zastávka a ktoré linky na testovanie?
- Android, iPhone, alebo oboje? (Flutter pokryje oboje, ale na iPhone treba Mac na zostavenie aplikácie.)
- Doska a displej (ovplyvní iba krok 6).
- Na koľko dní dopredu posielať rozpis (návrh: 7).
