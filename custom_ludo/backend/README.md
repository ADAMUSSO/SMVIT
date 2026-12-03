# backend/ – lokálny server Hravo (Flask)

Aktuálny webový experiment používa `GENERATOR=landmark`: MediaPipe body z troch záberov upravia viditeľnú tvár existujúceho templatu, bez externej AI služby. Výstupom je skutočný GLB náhľad a skúšobné STL. Nejde o hĺbkové meranie a podobnosť ľudí ešte nie je overená. Postup a obmedzenia: [`../docs/fotograficky-prototyp.md`](../docs/fotograficky-prototyp.md).

Jeden proces, ktorý:

- servuje frontend z `../web` (konfigurátor + skenovaciu stránku pre mobil),
- beží cez **HTTPS** s vlastným certifikátom (inak mobil nepovolí kameru),
- vytvára QR odkazy na sken s adresou notebooku v sieti (nie `localhost`),
- prijíma zábery z mobilu, hneď ich kontroluje a pripravuje (`scan_check.py`),
- vo vlákne na pozadí generuje 3D hlavu (`generator.py`) – Hunyuan3D-2mv na Hugging Face alebo testovací režim,
- ukladá metadáta do SQLite a súbory do `../data/`.

## Spustenie

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Vypíše adresy:

```
  Počítač:  https://localhost:8443
  Mobil:    https://192.168.1.23:8443
```

1. Na počítači otvor `https://localhost:8443/hraci.html` a potvrď upozornenie na certifikát.
2. Mobil musí byť v **rovnakej Wi-Fi**. Naskenuj QR kód v konfigurátore a v mobile tiež potvrď certifikát
   (Chrome: *Rozšírené → Pokračovať*, Safari: *Zobraziť podrobnosti → navštíviť webovú stránku*).
3. Po odoslaní záberov sa na počítači stav sám zmení na *Generuje sa* a potom *Hotová*.

Ak mobil server nenájde:

- vo firewalle povoľ port 8443 (Linux: `sudo ufw allow 8443`, Windows: povoľ Python v privátnej sieti),
- školská Wi-Fi často blokuje zariadenia medzi sebou → použi **hotspot z mobilu**,
- záloha: `cloudflared tunnel --url https://localhost:8443 --no-tls-verify` a verejnú adresu daj do `PUBLIC_BASE_URL` v `.env`.

## Nastavenie (`.env`)

Skopíruj `.env.example` → `.env`. Najdôležitejšie:

| Premenná | Význam |
|---|---|
| `GENERATOR` | `landmark` (predvolené lokálne fitovanie), `triposr` (jeden portrét), `triposr-multiview` (tri portréty), `auto` (Hunyuan s tokenom, inak mock), `hunyuan`, `mock` |
| `TRIPOSR_HOME` | priečinok s lokálnym TripoSR, štandardne `.local-3d` v koreňovom priečinku repozitára |
| `TRIPOSR_RESOLUTION` | počet vzoriek mriežky na os: `384`, `448` (predvolené), `512` alebo `576`. Vyššie nastavenia spotrebujú viac pamäte. |
| `HF_TOKEN` | token z huggingface.co/settings/tokens (denná kvóta GPU je na účet) |
| `MOCK_SECONDS` | ako dlho trvá testové „generovanie“ |
| `SCAN_CHECKS` | `full` = aj detekcia tváre a natočenia (OpenCV), `basic` = iba jas a ostrosť |
| `BLUR_MIN`, `BRIGHTNESS_MIN/MAX`, `FACE_MIN_RATIO` | hranice kontroly – doladiť na reálnych fotkách (hodnoty sa logujú pri každom zábere) |
| `SWAP_LEFT_RIGHT` | prehodí ľavý a pravý profil pre Hunyuan (overiť vo fáze 1) |
| `PUBLIC_BASE_URL` | adresa v QR kóde, ak automatická IP nesedí (Docker, tunel) |
| `APP_CLIP_INVOCATION_URL` | registrovaný HTTPS odkaz App Clipu; prázdne = skener je nedostupný a zostávajú fotografie |

## Lokálna figúrka z portrétu

Režim `GENERATOR=triposr-multiview` používa čelný portrét a dva zábery s hlavou otočenou približne o 45–60° do opačných strán. TripoSR z čelného záberu vytvorí základ hlavy. MediaPipe v prehliadači odmeria body tváre na všetkých troch fotkách a backend pomocou ich polôh upraví hĺbku viditeľnej tváre. Zátylok zostáva odhad z TripoSR. Na všetkých záberoch zachovaj rovnaký neutrálny výraz, vzdialenosť a výšku kamery. Fotografie zostávajú v Hravo.

V rovnakom režime možno natočiť krátke video v Hravo alebo vybrať uložené video. Prehliadač vyberá čelnú a dve bočné snímky podľa uhla, polohy, svetla a ostrosti tváre. Po potvrdení odošle len tri snímky a ich body tváre cez rovnaké rozhranie ako pri fotkách.

S `GENERATOR=triposr` vyžaduje QR sken jeden čelný portrét. Po odoslaní TripoSR odhadne hlavu. Backend zmeria prierez tela, šikmý prierez pod sánkou a sklon oboch povrchov pri spojení. Z týchto meraní vypočíta plynulý krk a jeho okraje pripojí priamo k sieti hlavy a tela. V kroku **Náhľad** sa zobrazí celá figúrka a odkaz na STL. Výška je 50,5 mm a základňa leží na Z = 0. Export prejde len vtedy, keď figúrka tvorí jeden uzavretý objem.

Spoločné nastavenia sú v `triposr_figurine.py`. `BODY_CUT` určuje začiatok prechodu nad podstavcom, `HEAD_CUT` a `HEAD_CUT_SLOPE` polohu prierezu pod sánkou, `NECK_SEGMENTS` a `NECK_SAMPLES` hustotu novej siete. Pri jednotlivých fotkách sa prierezy a prechod počítajú automaticky.

Pri troch záberoch generátor odvodí výšku brady z čelných bodov tváre. Prednú časť krku zužuje postupne až pod touto hranicou, aby zmenšil vydutie bez zmeny obrysu brady.

TripoSR extrahuje sieť na mriežke `448³`. Pred exportom sa povrch hlavy vyhladí podľa sklonu susedných plôch. Pri troch fotkách sa v okolí viečok, pier a nozdier vyhladzuje menej. Generátor kontroluje, či výsledné STL po zaokrúhlení súradníc tvorí jeden uzavretý diel a či má spodná časť krku platné prierezy v krokoch po 0,2 mm. Ak prvý spoj kontrolou neprejde, skúsi ďalšie prierezy.

Na pripravenom počítači spusti z koreňa repozitára v PowerShelli:

```powershell
$env:GENERATOR = "triposr"
& .\.local-3d\venv\Scripts\python.exe -X utf8 custom_ludo/backend/app.py
```

Samostatné spracovanie bez webu:

```powershell
& .\.local-3d\venv\Scripts\python.exe custom_ludo/backend/triposr_figurine.py fotka.jpg vystup.glb
```

Príkaz vytvorí aj `vystup.stl`. Na ďalšom počítači nainštaluj backendové závislosti z `requirements-triposr.txt` a priprav lokálne [TripoSR](https://github.com/VAST-AI-Research/TripoSR) podľa jeho pokynov. V `TRIPOSR_HOME` skript očakáva zdroj v `TripoSR/`, virtuálne prostredie s PyTorch v `venv/`, [`config.yaml` a `model.ckpt`](https://huggingface.co/stabilityai/TripoSR/tree/main) vo `weights/`, cache konfigurácie DINO v `hf/` a model odstraňovania pozadia v `rembg/u2net.onnx`. Prvý beh TripoSR s premennými `HF_HOME` a `U2NET_HOME` smerujúcimi na tieto podpriečinky doplní cache. Použi fotku s celou hlavou a voľným priestorom okolo nej. Boky a zátylok sú odhad a previsy pod bradou môžu v sliceri potrebovať podpery.

Digitálna kontrola v PrusaSlicer z koreňa repozitára:

```powershell
& .\.local-3d\venv\Scripts\python.exe custom_ludo/scripts/verify_figurine_print.py --slicer "C:\cesta\prusa-slicer-console.exe" vystup.stl
```

Príkaz overí, že slicer neopravil sieť a vytvoril tlačové dráhy. Predvolený test používa FDM trysku 0,4 mm, vrstvu 0,12 mm a podpery. Cez `--profile` možno overiť model aj s konkrétnym profilom tlačiarne.

## QR a App Clip

QR otvára `sken.html?token=…`. Fotografie možno odfotiť alebo vybrať zo súboru. Fotografický tok funguje bez natívnej iOS aplikácie aj bez StandardCyborg SDK.

Po sprístupnení a napojení App Clipu nastav `APP_CLIP_INVOCATION_URL` na jeho registrovaný invocation odkaz podporujúci parametre, napr. default App Clip link z App Store Connect. Demo link bez podpory parametrov nie je vhodný. Backend zachová existujúce parametre odkazu a pridá `token`, `apiBaseUrl` a `returnUrl`. App Clip musí prevziať token hráča a používať dôveryhodný backend; návrat na `returnUrl` sám osebe nepotvrdzuje úspešný sken.

Natívny iOS/App Clip kód je experimentálny a momentálne sa nepoužíva. Integrácia StandardCyborg SDK nefungovala spoľahlivo; SDK nie je súčasťou repozitára a iOS projekt preto nie je zostaviteľný z čistého checkoutu. App Clip nie je podpísaný, publikovaný ani overený na zariadení. Nechaj `APP_CLIP_INVOCATION_URL` prázdne. Informácie a odkaz na použitý SDK sú v `../ios/README.md`. Fotografický tok zostáva nezávislý a použiteľný.

Pre vlastnú doménu nastav aj `APPLE_APP_ID_PREFIX`, `IOS_APP_BUNDLE_ID` a `IOS_APP_STORE_ID`. Prefix musí zodpovedať podpísanému App ID; nie je vždy rovnaký ako Team ID. Backend potom poskytuje AASA na `/.well-known/apple-app-site-association` aj `/apple-app-site-association` bez redirectu. Pri `APP_CLIP_INVOCATION_URL=https://TVOJ_HOST/app-clip` a zhodnom HTTPS `PUBLIC_BASE_URL` poskytuje `/app-clip?token=…` stránku so Smart App Banner meta tagom a systémovou kartou. Neplatný/vypršaný token je odmietnutý, odoslaný sken sa vracia na web. Kartu vykreslí až Safari pri splnení podmienok Apple; lokálne HTML jej aktiváciu nedokazuje. Bez konfigurácie oba mechanizmy vracajú 404.

Pre reálny App Clip musí byť backend dostupný cez dôveryhodné HTTPS; lokálny certifikát z fotografického dema nestačí. Verejné spustenie vyžaduje distribúciu cez Apple. Lokálny prototyp a výsledky overenia sú v `../Scanner-testing/AppClip-probe/README.md`.

### Natívny upload (lokálny prototyp)

`POST /api/scan/{token}/model` prijíma priamo binárne PLY telo s `Content-Type: application/octet-stream`, do existujúceho limitu `MAX_UPLOAD_MB` (10 MB). Podporuje `binary_little_endian 1.0`, 100–350 000 bodov a properties `float x y z nx ny nz`, voliteľne nasledované `uchar red green blue`. Súradnice sú v metroch. Kontroluje štruktúru, veľkosť a konečné číselné hodnoty; nekontroluje úplnosť tváre. Textúra ani trojuholníková sieť sa týmto endpointom neposielajú.

Prvý úspech vráti `201 {"status":"scan_received","vertices":…}`. Token sa spotrebuje; opakovanie rovnakého obsahu počas platnosti tokenu vráti `200` bez ďalšej verzie. Iný obsah alebo dokončenie fotiek na spotrebovanom tokene vracia `409`. Platnosť tokenu sa kontroluje aj pri opakovaní. Súbežné zápisy chráni SQLite transakcia. `scan_uploads` ukladá metadáta, súbory ostávajú v `data/scans/player_…/{token}/pointcloud.ply`.

Konfigurátor cez existujúci polling zobrazí **3D sken prijatý** a dovolí stiahnuť aktuálny PLY cez `GET /api/designs/{d}/players/{id}/scan`. Tento stav nespúšťa fotografický generátor ani neoznačuje figúrku ako hotovú. Rekonštrukcia povrchu, doplnenie zátylku a napasovanie na template zostávajú ďalším krokom. Podrobný postup v telefóne: `../Scanner-testing/NATIVE-UPLOAD.md`.

## Skutočné generovanie 3D a odstránenie pozadia

```bash
pip install -r requirements-ai.txt     # gradio_client, rembg, trimesh
```

a do `.env` daj `HF_TOKEN=hf_…`. Parametre Space over raz cez:

```python
from gradio_client import Client
Client("tencent/Hunyuan3D-2mv", hf_token="hf_…").view_api()
```

a ak sa líšia, uprav `generate_hunyuan()` v `generator.py`.

## Ladenie kontroly záberov bez webu

```bash
python scan_check.py fotka.jpg --pose front      # vypíše výsledok a uloží fotka_front.png
python scan_check.py profil.jpg --pose left --no-rembg
```

## Testy

```bash
pip install -r requirements-dev.txt
python -m pytest -q
```

## API

| Metóda | Cesta | Kto volá |
|---|---|---|
| GET | `/api/health` | frontend (zistí, či beží backend) |
| POST | `/api/designs` | počítač – nový návrh |
| PUT | `/api/designs/{d}/players/{id}` | počítač – meno a farba hráča |
| POST | `/api/designs/{d}/players/{id}/scan-token` | počítač – QR kód (platí 30 min) |
| GET | `/api/designs/{d}/players/{id}/status` | počítač – každé 2 s |
| POST | `/api/designs/{d}/players/{id}/retry` | počítač – zopakovať generovanie bez nového skenu |
| GET | `/api/designs/{d}/players/{id}/model` | počítač – GLB model |
| GET | `/api/scan/{token}` | mobil – meno a farba hráča |
| POST | `/api/scan/{token}/model` | natívny skener – binárne PLY → `scan_received` |
| GET | `/api/designs/{d}/players/{id}/scan` | počítač – aktuálny prijatý PLY na stiahnutie |
| POST | `/api/scan/{token}/shot/{front\|left\|right}` | mobil – záber (multipart `image`) → `{ ok, reason }` |
| POST | `/api/scan/{token}/finish` | mobil – všetky zábery OK → spustí generovanie |
| POST | `/api/orders` | počítač – testovacia objednávka |
| GET | `/docs/…` | ktokoľvek – dokumentácia projektu (KNIFE, `cd knife && make build-hravo`; `DOCS_DIR` v `.env`) |

## Čo ešte chýba (podľa postupu)

- úprava modelu: odrezanie pri krku, podstavec, export STL (`postprocess()` v `generator.py`),
- zjednotenie mierky hlavy vo všetkých záberoch (`prepare_shot()`),
- administrácia objednávok a e-maily cez Mailpit,
- 3D náhľad skutočného GLB cez `<model-viewer>` v `nahlad.html` (URL modelu už vracia `/status`).
