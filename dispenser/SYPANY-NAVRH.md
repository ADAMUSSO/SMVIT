# Variant so sypaným zásobníkom — v0.2

Otvoriť `dispenser-sypany.scad` v OpenSCAD. Súbor používa moduly stojana a svorky z `dispenser-koncept.scad`; oba musia zostať v rovnakom priečinku.

## Čo sa zmenilo

Žuvačky sa nasypú zhora do širokého zásobníka. Jeho dno sa zužuje k zadnej časti vodorovného kotúča. Jedna plytká kruhová kapsa sa plní v zadnej polohe, pri otočení o 180° prechádza pod pružným stieračom a pevnou oddeľovacou platňou. Nad predným výstupom sa obsah kapsy uvoľní na sklz. Kotúč sa potom vráti. Veko je v predvolenom náhľade odložené, aby bolo vidieť otvor na nasypávanie.

Kruhová kapsa má dovoliť rôzne natočenie žuvačky naplocho. Toto je pracovná hypotéza, nie overený mechanizmus: kus stojaci na hrane, dve menšie žuvačky či rozdielna hrúbka môžu spôsobiť zaseknutie alebo nesprávnu dávku. Rozmery 20 × 11 × 6 mm sú iba ilustračné. Kapsa Ø24 × 6,6 mm sa musí navrhnúť podľa skutočných kusov a vôle tlače.

Fialové jazýčky predstavujú pružný stierač. Nevyrábať ich ako tuhý hrebeň z PLA a netlačiť žuvačky silou pod kryt. Materiál, poddajnosť, výšku, šikmý nábeh a uchytenie treba odskúšať. Jemné krátke rozkývanie kotúča v plniacej polohe môže pomôcť plneniu; jeho účinok nie je zaručený. Model má plytké zapustené ryhy, nie vysoké lopatky, ktoré by sa zrazili s pevným krytom.

## Kde je senzor ruky

Je pod predným pravým okrajom dávkovača, vedľa výstupu. Zelená doska je elektronika, čierny diel na jej spodnej strane je optický modul. Držiak má nápis SENZOR. Modrý priesvitný kužeľ ukazuje približný smer a zorné pole; nejde o viditeľné svetlo ani o tlačený diel. Plochá modrá plocha naznačuje miesto pre dlaň.

Pred optikou nie je stena ani dno. Dlaň má zasahovať pod snímač aj pod susedný výstup. Skutočné zorné pole a odrazy od sklzu treba overiť s kúpeným modulom.

Držiak so snímačom je posunutý o 14 mm doprava, aby sa nepretínal s bočnicou sklzu. Medzi pravým okrajom sklzu (x = 16 mm) a ľavým okrajom držiaka (x = 21 mm) je 5 mm medzera. Spolu s modulom sa posunula optika, označenie a zóna merania; upravený je aj priechod káblov cez kryt.

Pôvodná verzia mala snímač vpravo vedľa sklzu, ale plné dno blokovalo výhľad nadol. V `dispenser-koncept.scad` je teraz doplnený otvor, schematická optika a kužeľ smeru merania.

Navrhované riadenie: platné meranie ruky približne 40–65 mm od snímača počas 150 ms → jeden výdaj → návrat → čakanie na odtiahnutie. Hodnoty sú štart pre ladenie. Základňa je ďalej než navrhovaný prah. Ignorovať neplatné merania a použiť hysteréziu. Snímač ruky nedokáže potvrdiť, či žuvačka naozaj vypadla; na to by bol potrebný ďalší snímač na výstupe. Pri skúškach preto výsledok počítať ručne.

Snímač VL53L0X meria vzdialenosť pomocou infračerveného svetla, údaje číta riadiaca doska cez I²C a až jej program dá povel servu. Nákres dosky je priestorová obálka, nie presný model konkrétneho kúpeného modulu. [ST: datasheet](https://www.st.com/resource/en/datasheet/vl53l0x.pdf), [Pololu: princíp a obmedzenia merania](https://www.pololu.com/product/2490).

## Prepínače v OpenSCAD

- `mount = "stand"` alebo `"clamp"`: dva zadné moduly.
- `section = true`: pohľad dovnútra; geometrický rez odstraňuje prednú časť krytu a zásobníka. Pre výrobný tvar musí byť `false`.
- `show_sensor_zone = true`: pomocná zóna snímača, viditeľná len v náhľade.
- `show_gums = false`: skryje ilustračné žuvačky.
- `show_lid = true`: pridá veko.
- `rotor_angle = 0` až `180`: presun kapsy od plnenia k výstupu.
- `part = "mechanism"`: izolované dávkovanie. Ďalšie možnosti `rotor`, `hopper`, `gate`, `bottom` slúžia na kontrolu geometrie, nie ako schválené tlačové diely.

## Rozpočet a stav

Overené v OpenSCAD 2021.01: preklad zostavy so stojanom aj svorkou (vrátane uzavretého krytu a uhla 180°), viditeľný náhľad sypaného variantu priamo v aplikácii, samostatný CGAL render kotúča a celého neodrezaného zásobníka (`Simple: yes`). Toto overuje spracovanie geometrie, nie jej vyrobiteľnosť či fyzické dávkovanie.

Používa sa stále jeden polohový servomotor, jeden snímač ruky a riadiaca doska. Nový nákupný košík zatiaľ nebol overený. Rozpočet do 30 € zostáva cieľom s existujúcim zdrojom a filamentom; väčší zásobník, pružný stierač a pokusné výtlačky spotrebujú rezervu. Pred nákupom sa musí overiť potrebný moment serva.

Toto je priestorový a funkčný KONCEPT. Chýba konštrukcia presných ložísk/klzných uložení, spojenie kotúča s konkrétnou pákou serva, finálne uchytenie platní, stierača a násypky, skrutky, tolerancie, čistenie a materiálová vhodnosť pre potraviny. Renderovanie nedokazuje funkčnosť ani dávkovanie po jednom kuse.

Prvá skúška: zmerať 10 žuvačiek, navrhnúť malú kazetu s kapsou, krytom a stieračom a otáčať ručne. Testovať rôzne naplnenie a zaznamenať prázdne dávky, dvojité dávky a zaseknutia. Až potom dopracovať kryt a pohon. Predvolený model sa nesmie exportovať ako jeden tlačový diel — obsahuje oddelené pohyblivé súčasti, elektroniku a ilustračné žuvačky.
