# backend/ – lokálny server Hlavičky (Flask)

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
3. Po troch záberoch a „Odoslať“ sa na počítači stav sám zmení na *Generuje sa* a potom *Hotová*.

Ak mobil server nenájde:

- vo firewalle povoľ port 8443 (Linux: `sudo ufw allow 8443`, Windows: povoľ Python v privátnej sieti),
- školská Wi-Fi často blokuje zariadenia medzi sebou → použi **hotspot z mobilu**,
- záloha: `cloudflared tunnel --url https://localhost:8443 --no-tls-verify` a verejnú adresu daj do `PUBLIC_BASE_URL` v `.env`.

## Nastavenie (`.env`)

Skopíruj `.env.example` → `.env`. Najdôležitejšie:

| Premenná | Význam |
|---|---|
| `GENERATOR` | `auto` (Hunyuan, ak je `HF_TOKEN`, inak mock), `hunyuan`, `mock` |
| `HF_TOKEN` | token z huggingface.co/settings/tokens (denná kvóta GPU je na účet) |
| `MOCK_SECONDS` | ako dlho trvá testové „generovanie“ |
| `SCAN_CHECKS` | `full` = aj detekcia tváre a natočenia (OpenCV), `basic` = iba jas a ostrosť |
| `BLUR_MIN`, `BRIGHTNESS_MIN/MAX`, `FACE_MIN_RATIO` | hranice kontroly – doladiť na reálnych fotkách (hodnoty sa logujú pri každom zábere) |
| `SWAP_LEFT_RIGHT` | prehodí ľavý a pravý profil pre Hunyuan (overiť vo fáze 1) |
| `PUBLIC_BASE_URL` | adresa v QR kóde, ak automatická IP nesedí (Docker, tunel) |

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
| POST | `/api/scan/{token}/shot/{front\|left\|right}` | mobil – záber (multipart `image`) → `{ ok, reason }` |
| POST | `/api/scan/{token}/finish` | mobil – všetky zábery OK → spustí generovanie |
| POST | `/api/orders` | počítač – testovacia objednávka |

## Čo ešte chýba (podľa postupu)

- úprava modelu: odrezanie pri krku, podstavec, export STL (`postprocess()` v `generator.py`),
- zjednotenie mierky hlavy vo všetkých záberoch (`prepare_shot()`),
- administrácia objednávok a e-maily cez Mailpit,
- 3D náhľad skutočného GLB cez `<model-viewer>` v `nahlad.html` (URL modelu už vracia `/status`).
