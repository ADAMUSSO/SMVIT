# web/ – frontend Hlavičky (Custom Ludo)

Čisté HTML + CSS + JavaScript (ES moduly), bez build kroku.

## Spustenie

S backendom (odporúčané, funguje aj sken mobilom): `cd backend && python app.py` → https://localhost:8443

Bez backendu (iba ukážka v prehliadači) – ES moduly nefungujú cez `file://`, treba ich servovať cez HTTP:

```bash
cd web
python3 -m http.server 8080
# → http://localhost:8080
```

Neskôr to môže servovať Caddy v Dockeri (statický frontend, `/api` → backend).

- `?demo` – naplní ukážkové dáta (Mama hotová, Ocko sa generuje, Zuzka chyba, Dedo čaká)
- `?reset` – vymaže uložený návrh

Kamera na `sken.html` funguje iba cez **HTTPS** alebo na `localhost`.

## Štruktúra

```
web/
├── index.html          úvodná stránka / e-shop
├── hraci.html          krok 1 – hráči, farby, QR sken, stav generovania
├── doska.html          krok 2 – farba dosky, tvar polí, mená domčekov
├── nahlad.html         krok 3 – 3D náhľad a schválenie návrhu
├── objednavka.html     krok 4 – testovacia objednávka + potvrdenie
├── sken.html           mobil – sken hlavy kamerou (otvára sa z QR)
├── assets/
│   ├── icons.svg       sprite ikon (<use href="assets/icons.svg#i-arrow">)
│   └── favicon.svg
├── css/
│   ├── tokens.css      farby, písma, rádiusy, tiene
│   ├── base.css        reset, typografia, pomocné triedy
│   ├── components.css  tlačidlá, logo, hlavička, kroky, figúrka, doska, formuláre
│   ├── landing.css     úvodná stránka
│   ├── configurator.css  kroky 1–4
│   └── scan.css        mobilný sken
└── js/
    ├── utils.js        pomocné funkcie, paleta farieb
    ├── store.js        stav návrhu (localStorage, synchronizácia medzi kartami)
    ├── api.js          volania backendu + mock režim (USE_MOCK)
    ├── components/
    │   ├── pawn.js     SVG figúrka (farba + 4 účesy)
    │   ├── board.js    hracia doska 15 × 15
    │   └── qr.js       QR kód (qrcode-generator, inak zástupný vzor)
    └── pages/          jeden skript na stránku
```

## Napojenie na backend

Frontend si sám zistí, či beží s backendom (`GET /api/health`):

- servuje ho **Flask backend** (`backend/app.py`) → skutočné API, sken mobilom cez QR,
- servuje ho `python -m http.server` alebo je otvorený ako súbor → **mock režim** v prehliadači.

Mock sa dá vynútiť pridaním `?mock` do adresy. Zoznam endpointov je v `backend/README.md`.

## Mock režim (bez servera)

- klik na QR kód v kroku 1 nasimuluje dokončený sken,
- generovanie 3D hlavy trvá v ukážke 12 s (reálne cca 1 min),
- sken otvorený v tom istom prehliadači (odkaz „Otvoriť sken tu“) sa prejaví v konfigurátore,
- kontrola záberu overuje iba jas (na serveri bude OpenCV + MediaPipe).

## Zástupné texty

`[CENA]`, `[VÝŠKA]`, `[DOPLNIŤ: …]` a fotky `[Foto: …]` treba nahradiť skutočnými údajmi.
