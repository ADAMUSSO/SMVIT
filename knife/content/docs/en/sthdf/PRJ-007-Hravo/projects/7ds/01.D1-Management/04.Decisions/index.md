---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.379416+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "aecc5b21-ff54-4809-96c1-5577c3cb5945"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Decisions"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Decisions."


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
sidebar_label: "Decisions"
---

# ⚖️ Decisions

| # | Date | Decision | Why | Alternatives |
|---|---|---|---|---|
| R1 | Oct 2026 | Configurator on the laptop, **scan with a phone via QR** | the phone camera is better; configuring is easier on a big screen | upload a photo on the laptop (original business plan) |
| R2 | Oct 2026 | Run **locally** (Python / Docker on a laptop) | school prototype, no hosting cost | cloud hosting |
| R3 | Oct 2026 | No payments, **test orders** only | course scope | payment gateway |
| R4 | Oct–Nov 2026 | Native iOS scan (StandardCyborg) **dropped** | SDK was unreliable; the iOS project does not build from a clean checkout | App Clip |
| R5 | Nov 2026 | Default generator **`landmark`** instead of Hunyuan3D | local processing without an external quota; export must still be checked in the slicer | Hunyuan3D-2mv, TRELLIS – [K-TOPIC-HRAVO-005](../../../../../../knifes/K-TOPIC-HRAVO-005-free-ai-3d-generation/index.md) |
| R6 | Nov 2026 | Trialled server-side video analysis | explore rotation and silhouettes | 3 photos |
| R7 | Nov 2026 | MediaPipe and model-viewer **vendored** in `vendor/` | works offline, verified checksums | CDN |
| R8 | Nov 2026 | Documentation in the teacher's **KNIFE template** (`knife/`), in English, served by our backend at `/docs/` | course format; reachable from the shop like a product site | loose Markdown in `docs/` |
| R9 | Nov 2026 | **Filament** for figurines and board – `[to fill in after the test print]` | readable faces at 30–40 mm, player colours, strength | matte PLA, silk PLA, PETG, resin – [K-TOPIC-HRAVO-001](../../../../../../knifes/K-TOPIC-HRAVO-001-parts-and-materials/index.md) |

| R10 | 3 Dec 2026 | **Confirm stills before upload** in the three-view demo | use video as a capture aid, then send three chosen frames and landmarks | take three photos manually |

Sub-pages: [Principles](./01.Principles/index.md) · [SWOT](./03.SWOT/index.md) · [Risks](./04.Risks/index.md)
