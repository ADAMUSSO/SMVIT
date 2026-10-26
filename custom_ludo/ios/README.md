# Hlavičky Scanner: aplikácia a App Clip

Toto je projekt pre cieľový tok **QR → web → systémová App Clip karta → sken → backend**, bez inštalácie celej aplikácie zákazníkom. Nahrádza samostatný experiment v `Scanner-testing/AppClip-probe` ako základ ďalšieho vývoja.

Obsahuje dva targety v jednom projekte:

- **HlavickyScanner** – rodičovská aplikácia; obsahuje rovnaký skener a v `AppClips/` vložený Clip. Apple vyžaduje túto aplikáciu pri distribúcii, zákazník si ju sťahovať nemusí.
- **HlavickyScannerClip** – produkt typu `application.on-demand-install-capable`; dostane hráča z invocation URL. Má priame tlačidlo **Odoslať sken**, bez ručného vkladania odkazu.

Oba targety kompilujú jedinú sadu zdrojov v `Shared/`. SDK sa načítava relatívne z `../Scanner-testing/StandardCyborgCocoa` a `StandardCyborgUI`; checkout musí zostať dostupný. Pôvodná aplikácia v telefóne ani experimentálny projekt sa touto prípravou nemenia. Zmeny pre nový produkt rob v `ios/Shared/`.

**Aktuálny stav:** unsigned build aj application archive overené, Clip je skutočne vložený v rodičovi. Produkčné identifikátory a doména sú zatiaľ neaktívne. Podpisovanie, reálna invokácia a kamera v tomto App Clipe sa ešte musia overiť na zariadení. Nie je publikovaný a web ho predvolene neponúka ako dostupný.

## 1. Zostavenie bez účtu

Z priečinka `custom_ludo/ios`:

```bash
./build.sh build CODE_SIGNING_ALLOWED=NO
./build.sh archive CODE_SIGNING_ALLOWED=NO -archivePath /private/tmp/HlavickyScanner.xcarchive
python3 verify.py /private/tmp/HlavickyScanner.xcarchive
```

Wrapper používa `Config/Scanner.xcconfig` aj pre Swift package targety. Tým opravuje výstup verejných hlavičiek SDK a vynecháva nepoužívané modely uší/chodidiel. V tomto SDK/Xcode nastavení používaj wrapper; obyčajný Build v GUI nemusí tieto nastavenia preniesť do package targetov.

Archív je v `/private/tmp/HlavickyScanner.xcarchive`. Rodič je v `Products/Applications/HlavickyScanner.app`, Clip v `AppClips/HlavickyScannerClip.app`. Súčet súborov nepodpísaného Clipu je približne 9 MB; nenahrádza oficiálny App Thinning Size Report. Bez podpisu ho nejde používať na iPhone ani odoslať do App Store Connect.

## 2. Podpisovanie po získaní Apple Developer Program

1. Skopíruj `Config/Local.xcconfig.example` na `Config/Local.xcconfig` (ignorovaný Gitom).
2. Nastav platený `DEVELOPMENT_TEAM`, vlastný `LUDO_APP_BUNDLE_ID`, budúci verejný host v `LUDO_ASSOCIATED_DOMAIN` a presný HTTPS origin backendu v `LUDO_BACKEND_ORIGIN`. `scanner.invalid` je zámerná nefunkčná predloha.
3. V Apple Developer účte zaregistruj rodičovský App ID a App Clip ID s príponou `.Clip`, prepojený s rodičom. V oboch povoľ zodpovedajúce Associated Domains.
4. Otvor `HlavickyScanner.xcodeproj`. Klikni na modrú ikonu projektu vľavo; v **TARGETS** sú `HlavickyScanner` aj `HlavickyScannerClip`. V **Signing & Capabilities** musí byť pre oba rovnaký platený tím a platné profily.
5. Zostav podpísaný archív cez `./build.sh archive -archivePath /private/tmp/HlavickyScanner-signed.xcarchive`. Automatické vytváranie profilov môže vyžadovať prihlásenie v Xcode a `-allowProvisioningUpdates`; nepoužívaj tento parameter pri unsigned skúške.

Build settings spájajú Bundle ID rodiča a Clipu. Clip má jeden `parent-application-identifiers` entitlement; rodič má build dependency a fázu **Embed App Clips**. Xcode pri podpisovaní/archivovaní doplní vzájomné identifikátory a On Demand Install Capable. Ich skutočné podpísané hodnoty skontroluj pred exportom.

Release povoľuje iba nakonfigurovaný backend a systémovú TLS dôveru. Debug navyše podporuje privátne IPv4 adresy s pripnutým verejným vývojovým certifikátom. Ak potrebuješ lokálny test, obnov `Shared/LudoDevelopmentCertificate.cer` z aktuálneho serverového certifikátu podľa `../Scanner-testing/NATIVE-UPLOAD.md`; súkromný kľúč do aplikácie nepatrí.

## 3. Overenie Clipu na iPhone pred publikovaním

Po vyriešení podpisu vyber scheme **HlavickyScannerClip**. V **Product → Scheme → Edit Scheme → Run → Arguments** nastav a zapni pripravenú premennú `_XCAppClipURL` na celý čerstvý QR odkaz pre hráča. Zostav Debug Clip s rovnakým globálnym xcconfig a spusti tento Clip z Xcode. Rodičovskú aplikáciu kvôli tomuto testu netreba inštalovať.

Pre Debug build iba Clipu:

```bash
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcodebuild \
  -project HlavickyScanner.xcodeproj -scheme HlavickyScannerClip -configuration Debug \
  -destination 'generic/platform=iOS' -xcconfig Config/Scanner.xcconfig build
```

Pre skúšku systémovej karty cez fyzický QR zaregistruj **Settings → Developer → Local Experiences** po tom, ako je podpísaný Clip uložený na testovacom iPhone. To je vývojový test; zákazník pri verejnom použití nič cez Xcode nepripravuje. Over: správne meno hráča, TrueDepth, súhlas/kameru, Save, Odoslať sken, odpoveď servera a zmenu stavu v konfigurátore. Nainštalovaná rodičovská aplikácia preberá invokácie, preto pri skúške samotného Clipu nesmie byť na zariadení nainštalovaná.

## 4. Verejná doména a web

Backend musí byť verejne dostupný cez dôveryhodné HTTPS. `localhost` ani lokálne self-signed HTTPS nestačia na verejnú invokáciu. Na rovnakom hoste musia fungovať web, `/api`, `/app-clip` a `/.well-known/apple-app-site-association`.

Po získaní reálnych údajov nastav backend:

```dotenv
PUBLIC_BASE_URL=https://TVOJ_VEREJNY_HOST
APPLE_APP_ID_PREFIX=SKUTOCNY_PREFIX_APP_ID
IOS_APP_BUNDLE_ID=sk.nikolas.ludo.scanner
IOS_APP_STORE_ID=CISLO_Z_APP_STORE_CONNECT
# Zapni až po konfigurácii a sprístupnení experience:
APP_CLIP_INVOCATION_URL=https://TVOJ_VEREJNY_HOST/app-clip
```

Prefix App ID má 10 znakov a pri niektorých účtoch sa líši od Team ID. Musí sedieť s prefixom v podpísanom `application-identifier`. Bundle ID musí byť rovnaký ako `LUDO_APP_BUNDLE_ID` v Xcode; `IOS_APP_STORE_ID` je číselné Apple ID rodiča z App Store Connect.

- `/.well-known/apple-app-site-association` a `/apple-app-site-association` vracajú JSON bez presmerovania: `appclips.apps` obsahuje prefix a Bundle ID Clipu, `applinks` identifikuje rodiča.
- Bežný QR naďalej smeruje na `/sken.html?token=…`, kde si používateľ vyberie metódu a potvrdí súhlas.
- Tlačidlo skenera otvorí `/app-clip` s tokenom. Táto stránka obsahuje `apple-itunes-app` meta tag a `app-clip-display=card`; samotnú kartu vykresľuje Safari podľa konfigurácie Apple.
- Clip aj rodič prijímajú URL cez `NSUserActivity`. Token a povolený backend sa overia, nie je potrebné kopírovanie do aplikácie.
- Neplatný/vypršaný token nedostane aktivačnú stránku, odoslaný sken sa vráti na potvrdenie. Fotografická cesta ostáva dostupná.

V App Store Connect vytvor záznam rodiča, nahraj podpísaný build obsahujúci Clip a nakonfiguruj default App Clip experience pre túto doménu. Webová systémová karta vyžaduje aj správnu domain association a schválenú/sprístupnenú aplikáciu. Potom over fyzický QR na zariadení bez rodičovskej aplikácie. Samotná existencia meta tagu či úspešný lokálny build nepreukazuje fungujúcu invokáciu.

## 5. Kontroly a ďalšie hranice

```bash
python3 verify.py
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcrun swiftc -D DEBUG \
  Shared/LudoScanConnection.swift Tests/main.swift -o /private/tmp/hlavicky-connection-tests
/private/tmp/hlavicky-connection-tests
```

Bez `-D DEBUG` sa overí aj Release allowlist. Backendové testy: `python -m pytest -q` z `../backend`.

Upload PLY a stav `scan_received` už fungujú. Rekonštrukcia bodového mračna a napasovanie na figúrku zostávajú ďalšou fázou. Prototyp UI vychádza z demo skenera Standard Cyborg; finálne vizuály a App Store metadata ešte nie sú pripravené.

Zdroje: [vytvorenie a vloženie App Clipu](https://developer.apple.com/documentation/appclip/creating-an-app-clip-with-xcode), [lokálne invokácie](https://developer.apple.com/documentation/appclip/testing-the-launch-experience-of-your-app-clip), [webová karta](https://developer.apple.com/documentation/appclip/supporting-invocations-from-your-website-and-the-messages-app), [Associated Domains](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.associated-domains).
