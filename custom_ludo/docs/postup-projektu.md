# Custom Ludo – postup projektu

Pracovný plán pre tím (4 ľudia). Popisuje, čo treba postaviť, v akom poradí a čo na to potrebujeme.
Termín odovzdania: **december 2026** (presný dátum doplniť).

> **Princíp:** ide o školský projekt. Cieľom je **funkčná demonštrácia** celého postupu
> od skenu po vytlačenú figúrku, nie dokonalá podobizeň. Kde sa dá, voliť najjednoduchšie riešenie.

---

## 1. Čo staviame (zhrnutie)

Webová aplikácia, v ktorej si zákazník na **počítači** nakonfiguruje personalizovanú hru Ludo.
Každého hráča **naskenuje mobilom** (predná kamera, hlava spredu a z bokov), zo skenu sa
vygeneruje **3D hlava**, ktorá sa nasadí na podstavec figúrky. Hotová sada sa vytlačí na 3D tlačiarni.

- Počet figúrok: **minimálne 4** (jedna farba = jeden hráč), zákazník si môže objednať aj viac.
- Prevádzka: **iba lokálne** v **Dockeri** na notebooku niekoho z tímu (Linux, Windows alebo Mac).
- **3D hlava sa generuje zadarmo** cez Hugging Face (Hunyuan3D-2mv, časť 3b), mimo notebooku.
- Platby: žiadne, iba testovacie objednávky (podľa business plánu).

### Tok používateľa

```
 POČÍTAČ (konfigurátor)                        MOBIL (sken)
 ─────────────────────                         ────────────
 1. Úvodná stránka o hre
 2. „Vytvoriť sadu“
 3. Pridaj hráča (meno, farba)
    └─ zobrazí sa QR kód  ───────────────────▶ 4. Hráč naskenuje QR
                                                5. Súhlas so spracovaním fotky
                                                6. Sken: spredu → ľavý profil → pravý profil
                                                   každý záber sa hneď pošle na server,
                                                   Python ho skontroluje (cca 1–2 s):
                                                   ✔ OK → ďalší záber
                                                   ✘ „rozmazané / tmavé / zlý uhol“ → znova
                                                7. Všetky zábery OK → hotovo
    ◀──────────── stav „naskenované“ ──────────┘
 8. Server vygeneruje 3D hlavu (cca 1 min)
 9. 3D náhľad figúrky; pri nespokojnosti nový sken
10. Opakovať pre všetkých hráčov (min. 4)
11. Prispôsobenie dosky + mená štartovacích polí
12. 3D náhľad celej sady → schválenie
13. Kontaktné údaje → testovacia objednávka → e-mail s potvrdením
```

---

## 2. Postup po fázach

### Fáza 0 – Príprava (1. týždeň)

- [ ] Rozdeliť roly (návrh v časti 6).
- [ ] Zistiť parametre tlačiarne: typ (FDM / živica), pracovný priestor, tryska.
- [ ] Každý člen tímu si nainštaluje **Docker** (Docker Desktop na Windows a Macu, Docker Engine na Linuxe).
- [ ] Založiť kostru projektu: `docker-compose.yml`, `.env.example`, štruktúra priečinkov (časť 4).
      Cieľ: po `git clone` a `docker compose up` beží projekt u každého rovnako.
- [ ] Založiť účet na **Hugging Face** a vytvoriť prístupový token (bezplatná denná kvóta GPU sa počíta
      na účet, preto je dobré mať token od viacerých členov tímu).

### Fáza 1 – Rýchly test: z fotiek na figúrku (1.–2. týždeň)

Cieľ: overiť, že reťazec funguje, a zistiť vhodnú veľkosť figúrky. Netreba nič porovnávať do hĺbky.

- [ ] Odfotiť 2 ľudí z tímu mobilom: **spredu**, **ľavý profil**, **pravý profil**
      (svetlo spredu, jednoduché pozadie).
- [ ] Nahrať fotky do webového rozhrania Space
      [tencent/Hunyuan3D-2mv](https://huggingface.co/spaces/tencent/Hunyuan3D-2mv) a stiahnuť GLB.
      Overiť, či „Left“ v Space znamená ľavú stranu tváre, alebo pohľad zľava.
- [ ] Na tých istých fotkách vyskúšať skript na kontrolu a prípravu záberov (fáza 3b) a porovnať
      výsledok z upravených a neupravených fotiek.
- [ ] Ak je výsledok slabý, skúsiť na porovnanie iba fotku spredu v
      [trellis-community/TRELLIS](https://huggingface.co/spaces/trellis-community/TRELLIS).
- [ ] V Blenderi hlavu odrezať pri krku, nasadiť na jednoduchý podstavec a **vytlačiť** v 2 veľkostiach
      (napr. 30 a 40 mm). Odporúčanie: zväčšená hlava v štýle „bobblehead“, aby bolo vidieť viac detailov.

**Výstup fázy:** zvolený model, veľkosť figúrky a podstavec (`assets/pawn_base.stl`).

### Fáza 2 – Skenovacia stránka pre mobil (2.–3. týždeň)

Samostatná stránka `/scan/<token>`, jediná stránka optimalizovaná pre mobil.

- [ ] Spustenie prednej kamery: `getUserMedia({ video: { facingMode: "user" } })`.
      **Funguje iba cez HTTPS**, nastavenie je v časti 5.
- [ ] Sken s pokynmi a odpočítavaním (3 – 2 – 1 – foto):

  | Záber | Pokyn | Vstup do Hunyuan3D-2mv |
  |---|---|---|
  | 1 | „Pozri sa priamo do kamery“ | Front |
  | 2 | „Otoč hlavu doľava, bokom ku kamere“ | Left / Right (overiť vo fáze 1) |
  | 3 | „Otoč hlavu doprava, bokom ku kamere“ | Right / Left |
  | (4) | voliteľne: zadná strana hlavy (odfotí kamarát) | Back |

  Pri bočnom zábere hráč nevidí obrazovku, preto treba **zvukový signál** pri odfotení.
- [ ] Obrazovka so súhlasom so spracovaním fotky. Súhlas musí uviesť, že fotky sa posielajú na
      spracovanie tretej strane (Hugging Face).
- [ ] Zmenšenie záberu v mobile (cca 1280 px, JPEG) a **okamžité odoslanie** na server po každom odfotení.
- [ ] Zobrazenie odpovede servera (fáza 3b): ✔ ďalší záber, alebo ✘ dôvod a „odfoť znova“.
- [ ] Na konci náhľad pripravených záberov (orezané, bez pozadia) s tlačidlami „Odoslať“ / „Skenovať znova“.
- [ ] Otestovať na **Androide (Chrome)** aj **iPhone (Safari)**.
- [ ] *Rozšírenie, ak zostane čas:* MediaPipe aj priamo v mobile (verzia pre JavaScript), aby sa
      fotilo automaticky vo chvíli, keď je hlava správne natočená. Kontrolu na serveri to nenahrádza.

### Fáza 3 – Backend a prepojenie počítača s mobilom cez QR (3.–4. týždeň)

- [ ] API pre návrh sady (design), hráčov a skeny.
- [ ] Pri pridaní hráča server vytvorí **náhodný token**. QR kód obsahuje
      `https://<IP-notebooku>/scan/<token>`.
      - token sa viaže na jedného hráča a platí obmedzený čas (napr. 30 min),
      - adresa sa berie z `.env` (`PUBLIC_BASE_URL`), nie `localhost`, inak by ju mobil nenašiel.
- [ ] Stavy hráča: `čaká na sken → naskenované → generuje sa → hotové / chyba`.
- [ ] Počítač zobrazuje stav (stačí dopytovanie servera každé 2 s).
- [ ] Súbory do `data/` (zväzok Dockeru, mimo gitu), metadáta do SQLite.

### Fáza 3b – Kontrola a príprava záberov v Pythone (3.–4. týždeň)

Beží **lokálne v backende** hneď po nahratí každého záberu. Má dve úlohy:
- odmietnuť zlé zábery skôr, než sa minie kvóta na Hugging Face,
- pripraviť zábery tak, aby z nich Hunyuan3D-2mv vytvoril čo najlepší model.

Endpoint `POST /api/scan/<token>/shot/<front|left|right>` vráti `{ ok, dôvod }`.

**1. Kontrola (OpenCV + MediaPipe Face Landmarker):**

| Kontrola | Ako | Hranica (doladiť na reálnych fotkách) |
|---|---|---|
| Je v zábere práve jedna tvár | MediaPipe Face Landmarker | 1 tvár |
| Tvár je dosť veľká | veľkosť tváre voči šírke obrázka | > 25 % šírky |
| Nie je rozmazané | rozptyl Laplaciánu (`cv2.Laplacian(...).var()`) | > ~100 |
| Dosť svetla | priemerný jas v oblasti tváre | 60–200 (z 255) |
| Správne natočenie | uhol yaw z matice natočenia hlavy, ktorú vracia Face Landmarker | spredu: \|yaw\| < 10°; profily: \|yaw\| > 50° na správnu stranu |

Pri úplnom profile (90°) MediaPipe tvár často nenájde. Vtedy záber prijať, ak:
- `rembg` nájde postavu (hlavu),
- a predchádzajúci pokus v tej istej polohe ukázal natočenie nad 45°.

Prípadne stačí od hráča chcieť profil iba približne 70°, kde MediaPipe ešte funguje.
Doladiť vo fáze 1.

**2. Príprava (rembg + OpenCV):**
1. **Odstránenie pozadia** cez `rembg`, napr. modelom `u2net_human_seg` alebo `birefnet-portrait`
   (beží na CPU, cca 1–2 s).
2. **Orezanie** na hlavu a krk podľa siluety a doplnenie na štvorec s okrajom.
3. **Rovnaká mierka vo všetkých záberoch:** hlava má rovnakú výšku (od temena po bradu)
   v pohľade spredu aj z bokov. Je to dôležité, aby sa pohľady pri tvorbe 3D modelu zhodovali.
4. **Zrkadlenie:** predná kamera mobilu často ukladá zrkadlovo prevrátený obraz. Overiť a prípadne
   obrázky otočiť, inak sa ľavý a pravý profil zamenia.
5. Výsledok uložiť ako **PNG 1024×1024 s priehľadným pozadím** (`data/scans/<hráč>/front.png` …).

Skript `backend/app/scan_check.py` sa dá spustiť aj samostatne z príkazového riadku
(`python scan_check.py front.jpg`), takže sa dá ladiť bez webu na fotkách z fázy 1.

### Fáza 4 – Generovanie figúrky (3.–5. týždeň, paralelne s fázou 3)

Worker (samostatný kontajner) berie úlohy z databázy **po jednej**:

1. **Volanie Hugging Face** cez `gradio_client`. Je to jedno volanie, ktoré vráti GLB:
   ```python
   from gradio_client import Client, handle_file
   client = Client("tencent/Hunyuan3D-2mv", hf_token=HF_TOKEN)
   result = client.predict(
       mv_image_front=handle_file("front.png"),   # pripravené zábery z fázy 3b
       mv_image_left=handle_file("left.png"),
       mv_image_right=handle_file("right.png"),
       check_box_rembg=False,           # pozadie sme už odstránili lokálne
       api_name="/shape_generation",
   )
   ```
   Presné parametre a návratové hodnoty overiť cez `client.view_api()`.
2. **Úprava modelu** (`trimesh` + `manifold3d`):
   - odrezanie pri krku,
   - zmenšenie na veľkosť z fázy 1,
   - spojenie s podstavcom,
   - export `STL` pre tlač a `GLB` pre náhľad.
3. Pri chybe (preťažený Space, vyčerpaná kvóta) stav `chyba` a tlačidlo **„skúsiť znova“**
   bez nového skenu (FR04).
4. **Záloha:** v administrácii sa dá k hráčovi ručne nahrať hotový GLB alebo STL.

### Fáza 5 – Webový konfigurátor (4.–6. týždeň)

- [ ] **Úvodná stránka**: o hre, ako to funguje (sken → náhľad → tlač), fotky vytlačených figúrok.
- [ ] **Konfigurátor**:
  - hráči: min. 4, možnosť pridať ďalšie; meno a farba; QR sken; stav,
  - doska: pár jednoduchých možností (napr. farby) a mená štartovacích polí,
  - **3D náhľad** cez `<model-viewer>` (najjednoduchšie) alebo `three.js`,
  - **schválenie**: uloží návrh, zmena schválenie zruší (FR08).
- [ ] **Objednávka**: e-mail a adresa, súhrn s poznámkou „testovacia objednávka“, číslo objednávky.

### Fáza 6 – Objednávky, administrácia a e-maily (6. týždeň)

- [ ] Administrácia chránená heslom: zoznam objednávok, stiahnutie STL, zmena stavu, ručné nahratie modelu.
- [ ] E-maily cez **Mailpit** (lokálny falošný SMTP server s webovým rozhraním).
      Nikam sa reálne neposielajú, ale na prezentácii sa dajú ukázať.

### Fáza 7 – Tlač, testovanie a dokumentácia (7.–8. týždeň)

- [ ] Vytlačiť **aspoň jednu kompletnú hrateľnú sadu** (doska + všetky figúrky).
- [ ] Niekto mimo tímu skúsi celý postup bez pomoci.
- [ ] Doplniť business plán (diagramy, harmonogram… a zmeny z časti 7).
- [ ] Nacvičiť prezentáciu (časť 5).

---

## 3. Technológie

| Časť | Technológia |
|---|---|
| Spúšťanie | **Docker Compose** |
| Backend + worker | **Python + FastAPI**, `gradio_client`, `trimesh`, `manifold3d` |
| Kontrola a príprava záberov | `mediapipe` (Face Landmarker), `opencv-python-headless`, `rembg` (s `onnxruntime`) |
| Databáza | **SQLite** |
| Frontend | HTML + JS, 3D náhľad cez `<model-viewer>` / `three.js`, QR cez knižnicu `qrcode` |
| AI generovanie | **Hugging Face Space `tencent/Hunyuan3D-2mv`** (zadarmo) |
| E-mail | **Mailpit** |
| HTTPS | **Caddy** (`tls internal`) |

### Kontajnery v `docker-compose.yml`

| Služba | Úloha | Port |
|---|---|---|
| `caddy` | HTTPS, statický frontend, presmerovanie `/api` na backend | 443 |
| `backend` | FastAPI: API, QR tokeny, objednávky, administrácia | interný |
| `worker` | generovanie a úprava 3D modelov (rovnaký obraz ako backend) | – |
| `mailpit` | zachytávanie e-mailov, webové rozhranie | 8025 |

- Obrazy musia existovať pre **amd64 aj arm64** (Mac M1/M2/M3). Platí to pre `python:3.12-slim`,
  `caddy` aj `axllent/mailpit`. Python knižnice `mediapipe`, `opencv-python-headless` a `onnxruntime`
  majú balíčky pre obe platformy (overené na PyPI 15. 10. 2026).
- Modely pre MediaPipe (`face_landmarker.task`) a rembg stiahnuť **už pri zostavovaní obrazu**,
  nie pri prvom spustení. Na prezentácii tak nebude treba internet kvôli sťahovaniu modelov.
- `HF_TOKEN`, heslo do administrácie a `PUBLIC_BASE_URL` patria do `.env` (v `.gitignore`).
  Do gitu ide `.env.example`.

### 3b. AI generovanie zadarmo

- **Google** nemá bezplatné API na tvorbu 3D modelov. Gemini je zadarmo, ale iba na 2D obrázky.
- **Tripo** a **Meshy** majú bezplatné iba webové rozhranie, ich API je platené.
- **Hugging Face Spaces sú zadarmo** a dajú sa volať z Pythonu. Overené 15. 10. 2026, všetky bežia:

  | Space | Vstup | Použitie |
  |---|---|---|
  | `tencent/Hunyuan3D-2mv` | spredu, zľava, sprava, zozadu | **hlavný** (sedí na náš sken) |
  | `trellis-community/TRELLIS`, `microsoft/TRELLIS.2` | jedna fotka | záloha |
  | `tencent/Hunyuan3D-2.1`, `VAST-AI/TripoSG` | jedna fotka | záloha |

- **Obmedzenie:** bezplatný účet má malú dennú kvótu GPU (rádovo minúty denne, teda niekoľko modelov).
  Hunyuan3D-2mv v režime Turbo je rýchly, takže na demonštráciu to stačí. Pri vyčerpaní kvóty
  pomôže token od iného člena tímu.

---

## 4. Štruktúra priečinkov

```
custom_ludo/
├── docs/                 business plán, tento postup
├── web/                  frontend (úvod, konfigurátor, sken, admin)
├── backend/              FastAPI + worker + Dockerfile
├── assets/               podstavec figúrky, modely dosky
├── data/                 (v .gitignore) fotky, modely, SQLite
├── docker-compose.yml
├── Caddyfile
├── .env.example
└── README.md             ako projekt spustiť
```

---

## 5. Spustenie a prezentácia

1. **HTTPS je povinné**, inak mobil nepovolí kameru. Caddy si certifikát vytvorí sám. Mobil pri prvom
   otvorení zobrazí upozornenie na nedôveryhodný certifikát, stačí ho potvrdiť.
2. **Mobil musí vidieť notebook:**
   - musia byť v rovnakej sieti,
   - vo firewalle treba povoliť port 443.
   Školská Wi-Fi to často blokuje, preto na prezentáciu použiť **hotspot z mobilu** alebo vlastný router.
   Záloha: `cloudflared tunnel`, ktorý dá verejnú HTTPS adresu a vyrieši aj certifikát.
3. **Notebook potrebuje internet**, pretože generovanie beží na Hugging Face.
4. Mať **vopred vygenerované figúrky** pre prípad, že Hugging Face nepôjde alebo bude kvóta vyčerpaná.
   Naživo ukázať jeden sken.

---

## 6. Rozdelenie úloh (návrh)

| Člen | Zodpovednosť |
|---|---|
| A | Mobilný sken (fáza 2) + QR prepojenie na frontende |
| B | Backend, Docker, databáza, objednávky, e-maily, administrácia (fázy 0, 3, 6) |
| C | 3D: test generovania, kontrola a príprava záberov v Pythone, worker, úprava modelov, podstavec (fázy 1, 3b, 4) |
| D | Úvodná stránka, konfigurátor, 3D náhľad, tlač, dokumentácia (fázy 5, 7) |

---

## 7. Zmeny, ktoré treba zapísať do business plánu

- **Nahratie fotky → sken mobilom cez QR kód.** Konfigurátor zostáva na počítači a mobil sa používa
  iba na skenovaciu stránku. Upraviť tabuľku obmedzení („Mobile optimization is outside the current
  prototype scope“) a NFR08.
- **FR01, FR02** → sken každého hráča cez QR (spredu + profily).
- **FR05** → nová podoba vyžaduje **nový sken**.
- **Nová požiadavka:** súhlas so spracovaním fotky pred skenom.
- **Počet figúrok:** minimálne 4, možnosť objednať viac.
- **AI generation / architektúra:** Hunyuan3D-2mv cez Hugging Face (zadarmo).
  Aplikácia beží lokálne v Dockeri. Fotky sa posielajú tretej strane.

---

## 8. Otvorené otázky

- [ ] Aká tlačiareň (FDM / živica, pracovný priestor)?
- [ ] V Ludo má každý hráč 4 pešiakov. Budú mať všetci 4 hlavu hráča, alebo iba jeden?
- [ ] Čo znamená „viac figúrok“: viac hráčov (iná doska), alebo náhradné / darčekové figúrky?
- [ ] Aké jednoduché možnosti úpravy dosky ponúkneme?
