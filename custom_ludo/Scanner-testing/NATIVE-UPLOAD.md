# Natívny skener → Hlavičky (experiment)

**Tento postup momentálne nie je podporovanou cestou.** Skenovací klient vychádzal zo [StandardCyborgCocoa](https://github.com/StandardCyborg/StandardCyborgCocoa), no integrácia nám nefungovala spoľahlivo a potrebný lokálny SDK checkout nie je súčasťou Gitu. Bežný používateľ môže spustiť webový fotografický tok bez tohto SDK; pozri [`../web/README.md`](../web/README.md).

Nasledujúce poznámky sú zachované ako experimentálny záznam a nie sú návodom na reprodukovateľné zostavenie z čistého checkoutu.

## Vyskúšanie na iPhone

1. Spusť backend a na Macu otvor `https://localhost:8444/hraci.html` (aktuálny lokálny Docker preview). Mac aj iPhone musia byť v rovnakej Wi-Fi.
2. Vyber hráča a naskenuj jeho QR. V Safari skopíruj celú adresu `https://IP:8444/sken.html?token=…` z adresného riadka. Lokálny certifikát môže vyžadovať opätovné potvrdenie po jeho aktualizácii.
3. Otvor aktualizovanú aplikáciu Standard Cyborg na iPhone. Hore vpravo stlač **Hlavičky → Pripojiť hráča odkazom** a vlož adresu. Potvrď server a prípadné povolenie prístupu k lokálnej sieti. Aplikácia načíta meno hráča zo servera.
4. Vytvor sken a ulož ho cez **Save**. Môžeš použiť aj existujúci uložený sken, ak obsahuje bodové mračno. Pred odoslaním skontroluj náhľad a správneho hráča.
5. Vyber **Hlavičky → Odoslať do Hlavičiek → Súhlasím a odoslať**. Nechaj aplikáciu v popredí až do potvrdenia servera. Pri chybe sken ostáva v telefóne a odoslanie môžeš zopakovať.
6. Na počítači sa do približne dvoch sekúnd objaví **3D sken prijatý**. **Stiahnuť sken** stiahne PLY; **Nový sken** vytvorí nový QR tok. Stav ešte neznamená hotovú figúrku.

Prenášajú sa polohy a normály bodov v metroch, bez farieb/textúry, do 350 000 bodov a 10 MB. Pôvodná uložená scéna v telefóne zostáva zachovaná. Rekonštrukcia povrchu a doplnenie/napasovanie hlavy na template zatiaľ nie sú zapojené.

## Odkazy a TLS

- `LudoScanConnection.swift` číta `token` a voliteľné `apiBaseUrl` z HTTPS odkazu. Webový odkaz `sken.html?token=…` odvodí `/api` z tej istej adresy. Token zostáva iba v pamäti.
- Release prijíma iba backendy uvedené v poli `LudoAllowedBackendOrigins` v Info.plist; zatiaľ je prázdne. Pred nasadením vyplň presné HTTPS origins vrátane portu, ak je neštandardný. Invocation URL nemôže svojvoľne zmeniť dôveryhodný server.
- Debug navyše umožňuje privátne IPv4 adresy. Pre lokálny server používa verejný certifikát `LudoDevelopmentCertificate.cer` pribalený do aplikácie ako dôveryhodnú kotvu; overuje tiež názov servera. Neakceptuje ľubovoľný self-signed certifikát. Release túto výnimku nepoužíva. Súkromný kľúč sa do aplikácie nekopíruje.
- Pri zmene lokálnej IP nastav `PUBLIC_BASE_URL` a reštartuj backend. Certifikát zahŕňa aj tento host. Ak sa zmenil certifikát servera, obnov verejný `.cer` a aplikáciu znova zostav/nainštaluj:

```bash
# Z priečinka custom_ludo; kopíruje sa iba verejný certifikát.
openssl x509 -in data/certs/cert.pem -outform DER \
  -out Scanner-testing/StandardCyborgCocoa/StandardCyborgExample/StandardCyborgExample/LudoDevelopmentCertificate.cer
```

Upload používa foreground `URLSession`, neprenasleduje presmerovania a úspech zobrazí až po platnej odpovedi `scan_received`. Pri odchode z aplikácie sa prenos môže prerušiť. Identický upload na tom istom platnom tokene je idempotentný.

## Overenie spoločného Swift kódu

Z priečinka `Scanner-testing` (macOS s Xcode):

```bash
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcrun swiftc -D DEBUG \
  StandardCyborgCocoa/StandardCyborgExample/StandardCyborgExample/LudoScanConnection.swift \
  NativeUploadTests/main.swift -o /private/tmp/ludo-native-tests-debug
/private/tmp/ludo-native-tests-debug
```

Testy overujú odovzdanie tokenu, povolené backendy a binárny export s paddingom zdrojových bodov. Bez `-D DEBUG` overujú aj zákaz lokálnych backendov v Release. Voliteľný argument je platný QR odkaz do oddeleného testovacieho backendu: odošle syntetické bodové mračno a spotrebuje token. Pre lokálne TLS musí byť `.cer` dostupný aj pri testovacom executable v jeho bundle resources. Tento test nenahrádza snímanie reálnou kamerou na iPhone.

Backend: `python -m pytest -q` alebo samotný upload `python -m unittest discover -s tests -p test_native_scan.py -v` z priečinka `backend`.

## Ďalší krok k verejnému App Clipu

Rodič s vloženým Clipom a webové AASA/karta sú teraz pripravené v `../ios` a backende. Pokračuj podľa `../ios/README.md`: podpisovanie a Apple Developer Program, kamera a celý prenos v podpísanom App Clipe cez Local Experience, verejný HTTPS backend a konfigurácia domény/experience. Až po overení nastav `APP_CLIP_INVOCATION_URL` na webe.
