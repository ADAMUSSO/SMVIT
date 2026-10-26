# Overenie App Clipu pre Custom Ludo

Historický experiment. Používal lokálny checkout [StandardCyborgCocoa](https://github.com/StandardCyborg/StandardCyborgCocoa) a nie je samostatne zostaviteľný po čistom pullnutí. SDK integrácia sa pre tento projekt nepodarila; funkčný fotografický prototyp ho nepotrebuje. Pozri [`../../ios/README.md`](../../ios/README.md).

Stav: overená kompilácia a lokálna veľkosť; skenovanie v skutočnom App Clipe ešte nie je overené.

Zdrojový iOS projekt je zachovaný v `../../ios/HlavickyScanner.xcodeproj`, ale ani on nie je podporený ani zostaviteľný z čistého checkoutu. Webová fotografická cesta ho nepotrebuje; aktuálny stav je v `../../ios/README.md`.

## Výsledok experimentu

| Variant | Výsledok Release buildu pre iPhone | Veľkosť súborov v `.app` |
| --- | --- | --- |
| Pôvodné SDK vrátane ML modelov | BUILD SUCCEEDED | 38 416 572 B / 38,42 MB |
| ScanOnly konfigurácia | BUILD SUCCEEDED | 8 936 070 B / 8,94 MB |

Ide o skutočný cieľ typu `com.apple.product-type.application.on-demand-install-capable`, nie o premenovanú bežnú aplikáciu. Obsahuje `NSAppClip`, konfiguráciu `UIScene` a oba vložené frameworky `StandardCyborgFusion` a `StandardCyborgUI`.

Meranie je súčet veľkostí súborov nepodpísaného arm64 Release buildu. Nenahrádza oficiálny App Thinning Size Report ani schválenie cez App Store Connect.

`ScanOnly.xcconfig` vynecháva tri nepoužívané Core ML modely a implementácie funkcií sledovania uší a chodidiel. Všeobecný TrueDepth skener ich nevolá. Zdrojové kódy a nastavenia fungujúceho demo projektu tento experiment nemení. Dopĺňa explicitné linkovanie systémového `UniformTypeIdentifiers`, ktoré používa USD export.

## Čo je a nie je overené

- Kompilácia a linkovanie oboch variantov pre iOS: overené.
- Prítomnosť manifestu App Clipu, scény a oboch frameworkov: overené.
- Odstránenie všetkých `.mlmodelc` súborov v ScanOnly variante: overené.
- Zostávajúce vlastné závislosti frameworkov: overené, sú vložené v aplikácii.
- Podpisovanie s existujúcimi lokálnymi profilmi: neprešlo, profil pre `sk.nikolas.ludo.scannertesting.Clip` neexistuje.
- Nový profil ani App ID sa neregistrovali; nič sa nepublikovalo ani neinštalovalo do telefónu.
- Reálny prístup ku kamere, sken, spustenie cez QR a odoslanie backendu v App Clipe: zatiaľ neoverené.

Používateľ momentálne používa bezplatný Personal Team. Na verejné sprístupnenie App Clipu treba príslušné podpisovanie a distribúciu cez Apple Developer Program / App Store Connect. Samotný úspešný build nie je dôkazom úspešného skenu v App Clipe.

## Opakovanie nepodpísaného testu

Spusti z tohto priečinka:

```bash
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
xcodebuild \
  -project LudoScannerClip.xcodeproj \
  -scheme LudoScannerClip \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -derivedDataPath /private/tmp/ludo-appclip-scanonly \
  -xcconfig ScanOnly.xcconfig \
  CODE_SIGNING_ALLOWED=NO build
```

Projekt pre tento lokálny experiment odkazuje absolútnymi cestami na susedný checkout `StandardCyborgCocoa` a jeho opravené demo zdroje. Nie je to samostatný prenosný projekt ani cieľ vložený do rodičovskej aplikácie na distribúciu.

## Navrhovaný tok používateľa

1. QR v konfigurátore otvorí mobilný web pre konkrétneho hráča.
2. Web ponúkne „Skenovať cez App Clip“ a „Nahrať 3 fotografie“.
3. App Clip dostane token hráča v invocation URL, overí dostupnosť prednej TrueDepth kamery a po súhlase nasníma dáta.
4. Výsledok odošle cez foreground `URLSession` do backendu; backend pripraví a osadí hlavu.
5. Pri nepodporovanom zariadení, odmietnutí kamery alebo chybe zostane dostupná fotografická cesta.

Aktualizácia 2026-10-25: spoločné zdroje už obsahujú spracovanie invocation URL pri studenom aj opakovanom spustení, kontrolu TrueDepth, export binárneho PLY a foreground upload. Rovnaký kód používa bežná aplikácia aj tento App Clip target. Backend sken uloží a web zobrazí `3D sken prijatý`; osadenie na figúrku zatiaľ nevykonáva. Postup: `../NATIVE-UPLOAD.md`. Reálny podpis, kamera a QR invokácia v App Clipe na zariadení zostávajú neoverené.

Podmienka je dostupnosť TrueDepth a podporovanej verzie iOS, nie označenie Pro. Web nevie spoľahlivo overiť prítomnosť tohto senzora; definitívnu kontrolu vykonáva natívny kód.

App Clip nezachytí neviditeľný zátylok. Pre samostatné skenovanie zostáva potrebné dopĺňanie nezachytenej geometrie z templatu alebo vhodnejšie snímanie.

## Oficiálne zdroje

- [Dostupné API, obmedzenia a veľkostné limity](https://developer.apple.com/documentation/appclip/choosing-the-right-functionality-for-your-app-clip): bežné fyzické invokácie majú limit 15 MB pri iOS 16+; väčší 100 MB limit má osobitné podmienky. AVFoundation nie je medzi nepodporovanými frameworkmi. Core Motion v App Clipe neposkytuje funkcionalitu; aktuálny skenovací tok neposiela do SDK vzorky z CMMotionManager.
- [Konfigurácia App Clip experiences](https://developer.apple.com/documentation/appclip/configuring-the-launch-experience-of-your-app-clip): default a advanced odkazy môžu prenášať parametre; demo link ich nepodporuje. Verejné default/demo odkazy vyžadujú App Review a dostupnosť v App Store.
- [Lokálne testovanie invokácií](https://developer.apple.com/documentation/appclip/testing-the-launch-experience-of-your-app-clip): Local Experience sa dá otestovať aj bez publikovania, po podpísaní a nahratí App Clipu na zariadenie.
- [Registrácia App ID pre App Clip](https://developer.apple.com/help/account/identifiers/register-an-app-id-for-app-clips).
- [Základný iPhone 16 – TrueDepth](https://www.apple.com/iphone-16/specs/).

Ďalší rozhodujúci test je podpísaný App Clip na fyzickom iPhone: spustiť cez Local Experience s tokenom, overiť súvislý tok hĺbkových snímok, dokončiť sken a zachovať trojfotkovú zálohu. Výsledok bežnej aplikácie tento test nenahrádza.
