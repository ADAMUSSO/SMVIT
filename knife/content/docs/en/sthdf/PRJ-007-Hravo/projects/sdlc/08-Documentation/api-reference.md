---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.365553+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "8e4dcbd4-77da-44d0-98ea-8b9e633fbf1c"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "API reference"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): API reference."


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
sidebar_label: "API reference"
---

# 📡 API reference

| Method | Path | Called by |
|---|---|---|
| GET | `/api/health` | front end – is the backend running? |
| POST | `/api/designs` | laptop – new design |
| PUT | `/api/designs/{d}/players/{id}` | laptop – name and colour |
| POST | `/api/designs/{d}/players/{id}/scan-token` | laptop – QR (valid 30 min) |
| GET | `/api/designs/{d}/players/{id}/status` | laptop – every 2 s |
| POST | `/api/designs/{d}/players/{id}/retry` | laptop – regenerate without a new scan |
| GET | `/api/designs/{d}/players/{id}/model` | laptop – GLB |
| GET | `/api/designs/{d}/players/{id}/evaluation` | laptop – video scan evaluation |
| GET | `/api/scan/{token}` | phone – player name and colour |
| POST | `/api/scan/{token}/shot/{front\|left\|right}` | phone – shot → `{ ok, reason }` |
| POST | `/api/scan/{token}/finish` | phone – starts generation |
| POST | `/api/scan/{token}/video` | phone – video scan |
| POST | `/api/scan/{token}/convert` | phone – video conversion (ffmpeg) |
| POST | `/api/orders` | laptop – test order |
| GET | `/docs/…` | anyone – this documentation (static build) |

Full list including experimental endpoints: `custom_ludo/backend/README.md`.
