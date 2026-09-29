# Bezdotykový dávkovač žuvačiek — koncept v0.1

Požiadavky: vankúšikové žuvačky typu Orbit, detekcia ruky, jeden kus na jedno priloženie ruky, stolový stojan a svorka na hranu stola, rozpočet do 30 €, dostupná 3D tlačiareň.

## Stav návrhu

`dispenser-koncept.scad` je upraviteľná priestorová štúdia v OpenSCAD. Zobrazuje spoločné telo, obe uchytenia a rozmiestnenie mechanizmu. Nie je pripravená na výrobu. Po následnom otvorení používateľom bol náhľad priamo v OpenSCAD 2021.01 skontrolovaný a konzola potvrdila úspešný preklad. V sliceri ani fyzicky overený nebol. Pôvodný interaktívny náhľad v chate je samostatná schematická ilustrácia, nie render tohto CAD súboru, a nezahŕňa neskoršie opravy.

V prehliadači boli vizuálne skontrolované oba moduly, otočenie pohľadu, odkrytie mechanizmu a všetky tri kroky simulovaného výdaja vrátane návratu. Táto kontrola neoveruje fyzickú funkčnosť.

Táto prvá verzia používa ručne plnený zvislý zásobník. Na následnú požiadavku vznikol aj samostatný variant `dispenser-sypany.scad`, opísaný v `SYPANY-NAVRH.md`, s voľným nasypávaním a návrhom pružného stierača. Pôvodná verzia zostáva na porovnanie.

Ilustračná žuvačka má 20 × 11 × 6 mm. Nie je to meranie ani údaj výrobcu. Telo má približne 80 × 70 × 140 mm, zostava so stojanom výšku 225 mm a podstavu 120 × 125 mm. Žuvačky sa ukladajú naplocho do vyberateľného zásobníka, predbežne okolo 12–13 kusov. Finálnu kapacitu určí meranie a skúška.

## Princíp

1. Jedna žuvačka zapadne do otvoru v kotúči. Spodná pevná platňa ju drží.
2. Snímač rozpozná ruku pod výstupom. Servomotor otočí kotúč približne o 180°.
3. Horná pevná platňa oddelí ďalšie kusy. Otvor v spodnej platni pustí prenesenú žuvačku na sklz.
4. Kotúč sa vráti do plniacej polohy. Ďalší cyklus je povolený až po odtiahnutí ruky.

Hĺbka kapsy a medzery medzi platňami rozhodujú, či sa druhá žuvačka zachytí. Rovnako treba overiť trenie a krehkosť povrchu žuvačiek. Pohyb netreba riešiť silnejším motorom, kým sa neodstráni mechanické zasekávanie. Snímač ruky nepotvrdzuje, že žuvačka skutočne vypadla.

## Dve uchytenia

- **Stojan:** široká základňa, zadná podpera, výstuhy a protišmykové nožičky. Výška má nechať priestor na ruku. Stabilitu treba otestovať s plným aj prázdnym zásobníkom.
- **Svorka:** spoločná zadná príruba, pevná horná čeľusť a kovová skrutka M6 s mäkkou prítlačnou pätkou. Zobrazená doska stola má 25 mm. Rozsah svorky ešte nie je overený; závisí od konkrétneho stola. Model zatiaľ nemá lôžko pre maticu ani dimenzované výstuhy svorky.

Oba moduly používajú rovnaký predbežný vzor štyroch otvorov M3 (48 × 22 mm). Uchytenie matíc, prístup skrutkovača a spoj tela s prírubou treba dopracovať.

## Rozpočet a komponenty

Ceny zobrazené na stránkach LaskaKit pri kontrole 28. 9. 2026; konečné náklady na doručenie na Slovensko a DPH v košíku ešte neboli overené.

- [GY-VL53L0X](https://www.laskakit.cz/laserovy-senzor-vzdalenosti-gy-vl53l0x-i2c/): 88 Kč, modul so snímačom vzdialenosti. Predajca uvádza napájanie aj I²C 3–5 V; tieto údaje platia pre tento modul, nie pre holý čip.
- [Arduino Nano klon](https://www.laskakit.cz/arduino-nano-r3--atmega328p-klon--nepripajene-piny/): 128–154 Kč podľa variantu. Pred nákupom vybrať konektor a osadené piny.
- [SG90, polohové 180° servo](https://www.laskakit.cz/plastove-micro-servo-sg90-9g--180/): kandidát pre skúšobný mechanizmus; presnú cenu a dostupnosť potvrdiť pri zostavení košíka. Nekupovať variant s kontinuálnou rotáciou.

Pracovné rozdelenie limitu, nie cenová ponuka: elektronika 12 €, napájanie/kábel 3 €, spojovací materiál a vodiče 4 €, spotrebovaný filament 4 €, doprava 4 €, rezerva 3 € = 30 €. Predpokladá sa dostupný 5 V USB adaptér a filament zo školy alebo existujúcej cievky. Kúpa celej cievky alebo ďalšieho náradia môže limit prekročiť.

Servo má dostať 5 V zo zdroja s primeranou prúdovou rezervou, nie zo signálového pinu. Riadiaca doska a servo musia mať spoločnú zem. Konkrétne zapojenie a ochranu pred spätným napájaním USB navrhneme po výbere dosky a zdroja.

## Najbližší malý krok

Zmerať aspoň 10 kusov konkrétnej žuvačky: dĺžku, šírku a hrúbku, zapísať minimum aj maximum. Doplniť model tlačiarne, veľkosť tlačovej plochy a hrúbku stola. Potom navrhnúť a vytlačiť iba kazetu, kotúč a dve platne. Najprv ich otáčať ručne.

Navrhovaný cieľ skúšky: 50 cyklov s plným aj takmer prázdnym zásobníkom, zaznamenať počet vydaných kusov a zaseknutia. Cieľ pred stavbou finálneho krytu: 50/50 cyklov s jedným kusom a bez zaseknutia; nejde o už nameraný výsledok.

Pred výrobou chýbajú: presné rozmery, vôľové skúšky, uloženie kotúča a spojenie s pákou serva, držiaky platní a elektroniky, vedenie káblov, upevnenie veka, zásobníka a matíc, dimenzovanie svorky, orientácia dielov pri tlači a skúšky stability.

Na mechanických skúškach používať vyhradené skúšobné kusy. Bežný FDM výtlačok nie je automaticky vhodný na opakovaný kontakt s potravinami; pre reálne používanie treba vyriešiť materiál a čistiteľnosť celej dráhy žuvačky. [Prusa: Food safe FDM printing](https://help.prusa3d.com/article/food-safe-fdm-printing_112313).
