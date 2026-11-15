# SMVIT – PRJ-007 Hravo

Tímový projekt z predmetu **Systémové myslenie v IT a digitálna fabrikácia (STHDF)**, FIIT STU 2026/2027:
**Hravo** – personalizované Ludo s 3D hlavami hráčov, naskenovanými mobilom a vytlačenými na 3D tlačiarni.

| Priečinok | Obsah |
|---|---|
| [`custom_ludo/`](custom_ludo/) | aplikácia Hravo – web, backend (Flask), 3D skripty |
| [`knife/`](knife/) | dokumentácia v učiteľovej KNIFE šablóne: KNIFE záznamy, 7Ds, SDLC, Q12, deliverables |
| [`model/`](model/) | predloha hlavy figúrky |

## Dokumentácia (KNIFE)

Dokumentácia je v učiteľovej KNIFE šablóne v [`knife/`](knife/), **po anglicky**, a obchod Hravo na ňu
odkazuje (navigácia, pätička, stránka *Čo je v sade*) – backend ju servuje na **`/docs/`**.
Zdroj pravdy: [`knife/content/docs/en/sthdf/PRJ-007-Hravo/`](knife/content/docs/en/sthdf/PRJ-007-Hravo/index.md)
a KNIFE záznamy [`knife/content/docs/en/knifes/K-*-HRAVO-*`](knife/content/docs/en/knifes/).

```bash
cd knife/publishing/docusaurus && npm ci   # raz
cd ../.. && make build-hravo               # build pre obchod → http://localhost:8443/docs/
make dev                                   # živý náhľad pri písaní, http://localhost:3000
```

Workflow [`.github/workflows/knife-docs.yml`](.github/workflows/knife-docs.yml) overí build pri každom PR
(rozbité odkazy = chyba). Repozitár je privátny, takže GitHub Pages nemusí byť dostupné – preto `/docs/` v obchode.

## Business plan

[Plan](https://stubask-my.sharepoint.com/:w:/g/personal/xleskova_stuba_sk/IQCitCKigRYbR6a_BMbTpHFlAaEL8n-nokByukRHdfQw_E0?e=sNv1an)
