# Ludomov – Človeče, nehnevaj sa na mieru

Personalizovaná stolová hra: figúrky sa vytlačia na 3D tlačiarni podľa fotiek štyroch hráčov
a každý roh dosky je výrez mapy (topografia, ulice, rieky) okolo adresy hráča, ktorý sa
smerom k hracej ploche stráca.

## Obsah

| Priečinok | Čo obsahuje |
|---|---|
| `dizajn/` | Zdrojové súbory návrhu z plátna Claude Design (`Main`, `Konfigurator`, `Board` + `canvas.json`). |
| `web/` | Funkčná webstránka v štýle web3 s pohyblivým 3D modelom (Three.js). |
| `tools/fetch_terrain.py` | Skript, ktorý stiahne výškové dáta a mapu a uloží `web/data/terrain.json`. |

## Spustenie webu

Stačí otvoriť `web/index.html` dvojklikom v prehliadači (Chrome, Firefox, Edge). Three.js sa
načíta z CDN (jsDelivr), takže je potrebný internet. Funguje to aj cez lokálny server:

```bash
cd web
python3 -m http.server 8000
```

- `index.html` – landing page, 3D model celej dosky a samostatný prehliadač terénu
- `konfigurator.html` – formulár pre 4 hráčov so živým 3D náhľadom (mená a fotky sa hneď prenesú na figúrky)

## Výrezy máp v prototype

| Roh | Farba | Miesto | Súradnice stredu |
|---|---|---|---|
| 1 | červená | Košice – Staré Mesto | 48.7206, 21.2578 |
| 2 | modrá | Dolný Kubín – centrum | 49.2090, 19.2960 |
| 3 | zelená | Dolný Kubín – juh | 49.1985, 19.3120 |
| 4 | žltá | Trebišov – centrum | 48.6286, 21.7186 |

Každý výrez má 3,2 × 3,2 km. Rovinaté miesta majú zvýraznený reliéf (Trebišov má prevýšenie len ~19 m).
Iné miesta nastavíte v zozname `CITIES` v `tools/fetch_terrain.py` a skript spustíte znova
(vygeneruje `terrain.json` aj `terrain.js`):

```bash
python3 tools/fetch_terrain.py
```

Potrebuje iba Python 3 a Pillow.

## Zdroje dát

- Výšky: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (formát Terrarium)
- Ulice a rieky: © prispievatelia [OpenStreetMap](https://www.openstreetmap.org/copyright) (Overpass API), licencia ODbL
