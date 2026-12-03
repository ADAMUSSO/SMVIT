---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.378438+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "24ed740a-74de-486f-83f5-0668f50bdb46"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Troubleshooting"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Troubleshooting."


# 👥 AUTHORSHIP ------------------------------------------------------

# Hlavný autor – z globálneho configu
author: "PRJ-007 Hravo"

# Zoznam autorov – generuje skript
authors:
  - "Adam Svitek"
  - "Iveta Lešková"
  - "Richard Zahoranský"
  - "Nikolas Knapík"


# 🗂 CLASSIFICATION ---------------------------------------------------

# Nadradená kategória – môže doplniť používateľ
category: ""

# Typ dokumentu (guide, case, tutorial...) – používateľ (voliteľné)
type: ""

# Priorita (low/medium/high) – voliteľné
priority: ""

# Tagy – odporúča sa 2–6 tagov.
# Typy tagov:
#   - rámce: knife, 7ds, sdlc, q12
#   - účel: tutorial, guide, pattern, case-study
#   - téma: git, backup, ai, communication
#   - úroveň: beginner, intermediate, advanced
tags: []


# 🌍 LOCALIZATION -----------------------------------------------------

# Jazyk dokumentu – doplní skript podľa štruktúry
locale: "en"


# 🕒 LIFECYCLE --------------------------------------------------------

# Dátum vytvorenia – generuje skript
created: "2026-11-15 23:02"

# Dátum poslednej úpravy – dopĺňa človek
modified: "2026-12-03"

# Stav dokumentu – default "backlog"
status: "backlog"

# Viditeľnosť – default "public"
privacy: "public"


# ⚖ INTELLECTUAL PROPERTY -------------------------------------------

# Držiteľ práv k obsahu – dopĺňa skript
rights_holder_content: "Roman Kazicka"

# Systémový vlastník práv
rights_holder_system: "CAA / KNIFE / LetItGrow"

# Licencia
license: "CC-BY-NC-SA-4.0"

# Disclaimer
disclaimer: "Use at your own risk. Methods provided as-is; participation is voluntary and context-aware."

# Copyright
copyright: "© 2025 Roman Kazicka"


# 🔗 ORIGIN / PROVENANCE ---------------------------------------------

# Repozitár pôvodu
origin_repo: ""

# URL pôvodného repozitára
origin_repo_url: ""

# Commit pôvodu
origin_commit: ""

# Branch pôvodu
origin_branch: ""

# Systém pôvodu (CAA/KNIFE/STHDF…)
origin_system: "CAA"

# Pôvodný autor
origin_author: "Roman Kazicka"

# Importovaný zdroj
origin_imported_from: ""

# Dátum importu
origin_import_date: ""


# 🧱 RESERVED ---------------------------------------------------------

fm_reserved1: ""
fm_reserved2: ""
sidebar_label: "Troubleshooting"
---

# 🧯 Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Phone does not open the QR page | different networks / firewall / school Wi-Fi | hotspot, `ufw allow 8443`, `PUBLIC_BASE_URL` |
| Camera does not start | page is not on HTTPS | `HTTPS=true` or upload a video |
| iPhone video does not play | HEVC | ffmpeg on the server, or *Most Compatible* |
| Fitting refuses the template | geometry changed without calibration | run the calibration scripts (K-TOPIC-HRAVO-003) |
| Docusaurus build fails on `sk/7ds` | Linux paths are case-sensitive | `sidebars.ts` must say `sk/7Ds` |
| `/docs/` in the shop shows "not built" | documentation not built for the backend | `cd knife && make build-hravo` |

More: [K-TASK-HRAVO-004](../../../../../../knifes/K-TASK-HRAVO-004-run-and-scan-with-phone/index.md)

## Problems we encountered and how we addressed them

| Problem | What we changed | Evidence and remaining limits |
|---|---|---|
| The native iOS scanning experiment depended on an external SDK that did not integrate reliably. | We kept native scanning as an experiment and made QR and browser photos the supported flow, with file upload if mobile camera access fails. | [October prototype](https://github.com/ADAMUSSO/SMVIT/commit/f1a94b0), [photo-first release](https://github.com/ADAMUSSO/SMVIT/commit/79e689f), [backend setup](https://github.com/ADAMUSSO/SMVIT/blob/main/custom_ludo/backend/README.md). Live checks on real iPhone and Android devices are still needed. |
| A head fitted to a fixed template could still look too much like the template. The back of the head was not measured. | We kept landmark fitting as the default option and added locally generated heads with TripoSR. The three-view option uses side views to improve the visible face. | [Photo prototype limits](https://github.com/ADAMUSSO/SMVIT/blob/main/custom_ludo/docs/fotograficky-prototyp.md), [December changes](https://github.com/ADAMUSSO/SMVIT/commit/88f2426). The back remains an estimate. We have no measured improvement in likeness yet. |
| Video or individual photos could leave us without three useful views. | The browser now scores candidate frames by angle, face position, lighting and sharpness. The user confirms a front and two opposite side views. Taking or selecting the photos individually remains an option. | [Capture changes](https://github.com/ADAMUSSO/SMVIT/commit/88f2426). Only the selected frames and landmarks go to the server in this flow. Device testing is separate. |
| Early head-to-body joins could bulge under the chin or cut into its outline. | The generator uses an angled cut and matches the head and body cross-sections. In the three-view mode it tapers the neck below the chin and smooths delicate facial features less. It rejects exports that do not form one closed volume. | [Join code and checks](https://github.com/ADAMUSSO/SMVIT/commit/88f2426), before/after profile views in the team presentation. Valid geometry does not establish physical strength or legibility. |
| A 3D render could look finished even though the file had not been checked for printing. | We separated GLB preview from STL export and added a slicer check for repairs and usable toolpaths. | [Testing record](../../../sdlc/05-Testing/test-results.md). There is an earlier sample print. The new four-piece batch and an assembled board still need physical verification. |
