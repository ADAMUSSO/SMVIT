# Webové fotografie → experimentálny 3D odhad

Tok funguje v prehliadači: **QR → súhlas → kamera alebo súbory → spredu a dva bočné pohľady → server → skutočný GLB náhľad**. Nevyžaduje nainštalovanú aplikáciu, Apple účet ani Hugging Face token. Na mobile potrebuje HTTPS a pri lokálnom skúšaní rovnakú Wi-Fi ako Mac.

## Vyskúšanie

1. Otvor `https://localhost:8444/hraci.html`, vyber hráča a vytvor QR. Pri staršom ukážkovom výsledku stlač **Nový sken**.
2. Otvor QR na mobile, vyber **Použiť 3 fotografie** a potvrď súhlas.
3. Nasnímaj tvár spredu a potom na jednu a druhú stranu približne o 45–60°. Nedávaj úplný 90° profil. Drž neutrálny výraz, rovnaké svetlo a celú hlavu v zábere. Pri bočných záberoch pomôže odpočítavanie so zvukom.
4. Skontroluj tri zábery a odošli ich. Ak kamera nie je dostupná, môžeš vyberať pripravené fotografie; aj tie sa overujú pomocou MediaPipe.
5. Na počítači sa objaví **3D odhad je pripravený**. V kroku **Náhľad** klikni na **Zväčšiť 3D náhľad**, otoč model a skontroluj tvár. Môžeš stiahnuť skúšobné STL; nie je to certifikát pripravenosti na tlač.

## Čo tento prototyp odhaduje

MediaPipe Face Landmarker odhaduje body tváre a natočenie hlavy z každého obrázka priamo v prehliadači. Hĺbka jeho bodov je naučený odhad z RGB obrazu, nie meranie TrueDepth ani triangulácia kalibrovaných kamier. Zábery a body sa posielajú iba nášmu backendu; knižnica, WASM aj model sú obsluhované lokálne.

Server zarovná body podľa očí, čela a brady, normalizuje mierku a spojí tri pohľady. Spredu preberá väčšinu informácie o proporciách, bočné pohľady dopĺňajú odhad hĺbky. Rozdiel oproti kalibračnému renderu templatu prenesie hladkou interpoláciou na prednú časť jeho tváre. Posuny sú obmedzené na 1,2 mm a pri obracaní trojuholníkov sa zmenšujú.

Použitý základ je odvodený od vášho `model/template_1.stl` (originál ostáva zachovaný). Kópia je zjednotená voxelovým remeshom 0,12 mm a zjednodušená pre web. Má približne 60 tisíc vrcholov a 120 tisíc trojuholníkov. Telo a zadná časť sa pri fitovaní nemenia; uši a nezachytené časti hlavy pochádzajú z predlohy. Vlasy, brada, individuálny zátylok a presné rozmery osoby sa nereprodukujú.

**Výsledok je prvý experiment s proporciami tváre. Verná identita osoby ešte nie je overená.** Môže zostať veľmi podobný pôvodnému templatu. Testuj ho na viacerých ľuďoch bez textúry a pred rozhodnutím o technológii porovnaj podobnosť. Nie sú overené samopriečne plochy ani fyzická tlač.

## Backend

- `GENERATOR=landmark` zapne lokálny výpočet; nevyžaduje voliteľné `requirements-ai.txt` ani Blender počas každého generovania. Stačí existujúci Flask, Pillow, NumPy a OpenCV.
- `GET /api/scan/{token}` vracia aj `reconstruction`. Pri `landmark` musí každý upload obsahovať zodpovedajúce body tváre v poli `face` multipart formulára. Overuje sa počet/rozsah bodov, veľkosť obrázka a natočenie.
- Dva bočné zábery musia mať opačné znamienko natočenia. Worker používa iba zábery z tokenu dokončeného cez `/finish`, nie novšie zábery iného QR toho istého hráča.
- Výsledok má `modelKind=landmark`. Binárny GLB je v metroch, STL v milimetroch. JSON pri modeli popisuje metódu a maximálnu deformáciu.
- `GENERATOR=mock` vracia označený ukážkový template, nie osobnú podobu. `hunyuan` ostáva voliteľná staršia cesta; pre tento experiment sa nepoužíva.
- Model je označený ako hotový až po vytvorení skutočného súboru. Staré databázy dostanú iba nové nullable stĺpce `model_kind` a `input_token`.

## Obnovenie templatu po jeho úprave

Pripravené podklady sú v `backend/assets/photo_template*`. Obsahujú SHA-256 väzbu kalibrácie na konkrétnu geometriu. Ak geometriu vymeníš bez kalibrácie, fitovanie ju odmietne.

Z priečinka `custom_ludo`:

```bash
/Applications/Blender.app/Contents/MacOS/Blender \
  --background --factory-startup --disable-autoexec \
  --python scripts/prepare_photo_template.py
```

Potom so spusteným backendom a existujúcou vývojovou inštaláciou Playwright:

```bash
PLAYWRIGHT_MODULE=/CESTA/K/playwright/index.mjs \
CHROMIUM_EXECUTABLE=/CESTA/K/chromium \
node scripts/calibrate_photo_template.mjs https://localhost:8444
```

Kalibrácia spracuje iba render našej predlohy, nie osobné fotografie. Blender ani Playwright nie sú závislosťou bežiaceho backendu.

## Závislosti a overenie

Schválené frontendové závislosti sú uložené v `web/vendor`: `@mediapipe/tasks-vision` 1.1.1 a `@google/model-viewer` 4.4.0. Verzie, integrita npm balíkov a SHA-256 modelu sú v `manifest.json`; licencie sú pri knižniciach. Celý vendor priečinok má približne 32 MB, prehliadač sťahuje iba potrebnú WASM variantu.

Testy: `cd backend && python -m pytest -q`. Zahŕňajú nulovú zmenu pri vlastnom referenčnom tvare, reakciu na zmenu bodov, zachovanie tela/zátylku, orientáciu plôch, export jednotiek a celý serverový tok. Prehliadač bol overený so syntetickými renderovanými pohľadmi a zamietnutou kamerou cez výber súborov. Reálna kamera Safari/iPhone a podobnosť skutočných ľudí čakajú na ručné vyskúšanie.

Zdroje: [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js), [model-viewer](https://modelviewer.dev/).
