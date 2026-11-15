---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.366444+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "a81fcc46-693d-49ea-84e5-e473e9f5716c"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Code structure"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Code structure."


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
sidebar_label: "Code structure"
---

# 🗂️ Code structure

```
SMVIT/
├── custom_ludo/              the Hravo application
│   ├── web/                  front end (configurator, scan, evaluation, parts page)
│   │   ├── js/pages/         one script per page
│   │   ├── js/components/    pawn, board, qr, face-capture, video-scan
│   │   └── vendor/           MediaPipe, model-viewer (+ manifest with SHA-256)
│   ├── backend/              Flask
│   │   ├── app.py, api.py    server, REST API, /docs/
│   │   ├── scan_check.py     shot checks (OpenCV)
│   │   ├── generator.py      generation queue, landmark/hunyuan/mock
│   │   ├── photo_head.py     fitting from 3 photos
│   │   ├── video_head.py     triangulation from video
│   │   ├── hair_head.py      hair from silhouettes
│   │   └── tests/            pytest
│   ├── 3d/                   Blender: figurine, board (ludo.py)
│   ├── scripts/              template calibration, renders
│   └── docs/                 business plan, project plan
├── model/                    head template (template_1.stl/.blend)
└── knife/                    this documentation (teacher's KNIFE template)
    ├── content/docs/en/      source of truth – Hravo KNIFEs and STHDF instance
    └── publishing/docusaurus Docusaurus site
```
