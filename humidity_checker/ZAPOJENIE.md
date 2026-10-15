# Humidity checker — test zapojenia

Test, či fungujú spolu ESP32, malý OLED displej a senzor DHT11. ESP32 je napájané iba cez USB z PC, nič iné netreba.

## Súčiastky

| Súčiastka | Piny | Komunikácia |
|---|---|---|
| ESP32-C6 alebo ESP32-S3 doska | — | USB do PC |
| OLED 0.91" 128x32, čip SSD1306 | GND, VCC, SCL (SCK), SDA | I2C, adresa 0x3C |
| DHT11 (samostatný, modrý) | 1 VCC, 2 DATA, 3 NC, 4 GND | vlastný 1-vodičový protokol |
| rezistor 10 kΩ (stačí aj 4.7 kΩ) | — | pull-up pre DATA |

> Na displeji môže byť namiesto `SCL` napísané `SCK`, je to ten istý pin.

### Piny DHT11

Keď sa na senzor pozeráš **spredu (na mriežku)** a nožičky smerujú dole, pin 1 je úplne vľavo:

```
   ┌───────────────┐
   │ ▓▓  ▓▓  ▓▓  ▓▓│
   │ ▓▓  ▓▓  ▓▓  ▓▓│   DHT11 spredu
   │ ▓▓  ▓▓  ▓▓  ▓▓│
   └─┬───┬───┬───┬─┘
     1   2   3   4
    VCC DATA NC GND
```

Pin 3 (NC) sa nikam nepripája.

## Schéma

```
                 ┌──────────────────────┐
                 │    ESP32-C6 / S3     │
                 │                      │
                 │  3V3  ●──────────────┼──┬─────────────┐       červený (napájanie)
                 │  GND  ●──────────────┼──┼──┬──────────┼──┐    čierny (zem)
                 │  G6   ●──────────────┼──┼──┼──┐       │  │    SDA displeja
                 │  G7   ●──────────────┼──┼──┼──┼──┐    │  │    SCL displeja
                 │  G2   ●──────────────┼──┼──┼──┼──┼────┼──┼──┐ DATA senzora
                 │                      │  │  │  │  │    │  │  │
                 │        [USB]─▶ PC    │  │  │  │  │    │  │  │
                 └──────────────────────┘  │  │  │  │    │  │  │
                                           │  │  │  │    │  │  │
           ┌────────────────────────┐      │  │  │  │    │  │  │
           │   OLED 0.91" SSD1306   │      │  │  │  │    │  │  │
           │  GND  VCC  SCL  SDA    │      │  │  │  │    │  │  │
           └───●────●────●────●─────┘      │  │  │  │    │  │  │
               │    │    │    └────────────┼──┼──┘  │    │  │  │
               │    │    └─────────────────┼──┼─────┘    │  │  │
               │    └──────────────────────┘  │          │  │  │
               └──────────────────────────────┘          │  │  │
                                                         │  │  │
                                                    ┌────┤  │  │
                                                  10 kΩ  │  │  │
                                                    └────┼──┼──┤
                                                         │  │  │
                               ┌────────────────────┐    │  │  │
                               │       DHT11        │    │  │  │
                               │  VCC DATA  NC  GND │    │  │  │
                               └───●───●────●───●───┘    │  │  │
                                   │   │        │        │  │  │
                                   │   │        └────────┼──┘  │
                                   │   └─────────────────┼─────┘
                                   └─────────────────────┘
```

Jednoduchšie ako tabuľka:

| ESP32 pin | OLED | DHT11 | Farba (odporúčaná) |
|---|---|---|---|
| **3V3** | VCC | pin 1 (VCC) | červená |
| **GND** | GND | pin 4 (GND) | čierna |
| **GPIO 6** | SDA | — | modrá |
| **GPIO 7** | SCL | — | žltá |
| **GPIO 2** | — | pin 2 (DATA) | zelená |
| — | — | pin 3 (NC) | nezapojený |

**Rezistor 10 kΩ** zapoj medzi **DHT11 pin 1 (VCC)** a **pin 2 (DATA)**. Na breadboarde stačí, keď ho zapichneš do tých dvoch riadkov, v ktorých sú tieto nožičky.

### Na čo si dať pozor

- **Napájaj z 3V3, nie z 5V / VIN pinu ESP32.** Displej beží na 3.3 V a DATA pin ESP32 nesmie dostať 5 V.
- **Poradie pinov na displeji sa líši** podľa výrobcu (niekde je VCC prvý, inde GND). Riaď sa nápisom pri pine.
- **Bez rezistora** DHT11 často hlási `TIMEOUT` alebo hodnoty občas vypadávajú. Ak rezistor nemáš, skús to bez neho (ESP32 má slabý vnútorný pull-up), ale nespoliehaj sa na to.
- **DHT11 je hrubý senzor:** teplota ±2 °C, vlhkosť ±5 %, vlhkosť v celých percentách. Na test stačí.
- Pull-up rezistory na I2C netreba, displej ich už má na doske.

## Nahratie programu (Arduino IDE)

### Raz na začiatku

1. **Knižnice** (Sketch → Include Library → Manage Libraries…), nainštaluj:
   - `DHT sensor library for ESPx` (autor beegee_tokyo)
   - `Adafruit SSD1306` (pri otázke na závislosti klikni **Install all**, pridá aj `Adafruit GFX` a `Adafruit BusIO`)
2. **Doska** (Tools → Board → ESP32 Arduino): vyber čip, ktorý je napísaný na tvojej doske:
   - `ESP32C6 Dev Module`, alebo
   - `ESP32S3 Dev Module` a v Tools nastav **USB CDC On Boot: Enabled**, inak sériový monitor nič nevypíše.
3. **Port** (Tools → Port): `/dev/ttyACM0`

### Nahratie

1. Skopíruj obsah `src/main.cpp` do sketchu a klikni **Upload (→)**.
2. Po nahratí otvor **Serial Monitor** (lupa vpravo hore) a nastav **115200 baud**.
3. Ak si nestihol zachytiť výpis zo štartu, stlač na doske **RST**.

Ak upload hlási, že port je obsadený (`busy`), zavri Serial Monitor a skús to znova. Ak visí na `Connecting...`, podrž **BOOT**, krátko stlač **RST** a pusti BOOT.

> `platformio.ini` je nastavený na klasické ESP32 (`esp32dev`). Pre C6/S3 použi Arduino IDE.

## Čo by si mal vidieť

V sériovom monitore:

```
=== humidity_checker test ===
Skenujem I2C zbernicu...
  najdene zariadenie na 0x3C  (OLED displej)
OLED: OK
Teplota: 23.0 C   Vlhkost: 45 %
Teplota: 23.0 C   Vlhkost: 46 %
```

Na displeji dva veľké riadky:

```
23.0 C
45 %
```

Keď na senzor dýchneš, vlhkosť by mala za pár sekúnd vyskočiť nahor.

## Keď niečo nejde

| Príznak | Príčina |
|---|---|
| `nic nenajdene` | SDA/SCL displeja nie sú na GPIO 6/7, sú prehodené, alebo chýba 3V3/GND |
| `DHT11 chyba: TIMEOUT` | DATA nie je na GPIO 2, chýba rezistor, alebo je senzor otočený (pin 1 a 4 prehodené) |
| `DHT11 chyba: CHECKSUM` | rušenie alebo dlhé káble, skús kratšie vodiče a rezistor |
| displej svieti, ale text je roztiahnutý / iba polovica | displej je 128x64, v `src/main.cpp` zmeň `OLED_VYSKA` na `64` |
| žiadny port `/dev/ttyACM0` | zlý USB kábel (iba nabíjací), alebo je doska v inom USB konektore (niektoré majú dva: použi ten s nápisom USB) |

> **Pozor:** ak DHT11 zapojíš naopak (VCC a GND prehodené), rýchlo sa zohreje a môže sa zničiť. Ak je horúci, hneď odpoj USB.
