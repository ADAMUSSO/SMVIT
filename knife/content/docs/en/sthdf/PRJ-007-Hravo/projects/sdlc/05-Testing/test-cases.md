---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.363993+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "b533ff3f-50d0-4853-be31-f04c0e9ac99e"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Test cases"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Test cases."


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
modified: "2026-11-15 23:02"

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
sidebar_label: "Test cases"
---

# 🧪 Test cases

| ID | Case | Type | Requirement |
|---|---|---|---|
| TC01 | Full server flow: design → player → token → shots → finish → model | automated (`test_api.py`) | FR01–FR03 |
| TC02 | A bad shot (dark, blurry, wrong angle) is rejected with a reason | automated | FR02 |
| TC03 | Own reference shape → zero change of the template | automated (`test_photo_head.py`) | FR03 |
| TC04 | Body and back of head preserved, face orientation, export units | automated | NFR06 |
| TC05 | Video scan: rotation range, opposite sides, checks | automated (`test_video_head.py`) | FR02 |
| TC06 | Hair from silhouettes: short, long, bald | automated (`test_hair_head.py`) | FR03 |
| TC07 | Expired / used token | automated | NFR05 |
| TC08 | All web pages load without errors and external requests | Playwright (`web/tests`) | NFR09 |
| TC09 | `/docs/` is served by the backend | automated (`test_api.py`) | – |
| TC10 | Real camera scan: Android Chrome | manual | NFR08 |
| TC11 | Real camera scan: iPhone Safari | manual | NFR08 |
| TC12 | Someone outside the team completes the configurator without help | manual | NFR01 |
| TC13 | Printed figurine – face readable at 30 / 40 mm | manual | NFR06 |
| TC14 | Do test players recognise their figurine? | manual | G7 |
