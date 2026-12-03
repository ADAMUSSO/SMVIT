---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.364220+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "deb7c982-ae51-4c7d-9f6c-e43c542391d3"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Test results"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Test results."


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
sidebar_label: "Results"
---

# 📊 Test results

| Date | Suite | Result |
|---|---|---|
| 16 Nov 2026 | `custom_ludo/backend` – `python -m pytest -q` | ✅ **62 passed**, 15 subtests passed (incl. `/docs/` route) |
| 16 Nov 2026 | `custom_ludo/web/tests` (Playwright, Chrome) | ✅ **17 passed** (incl. parts page and docs links) |
| Nov 2026 | Method noise – two recordings of the same template | max. displacement ~0.26 mm |
| Nov 2026 | Browser with synthetic renders and a denied camera | ✅ |
| – | TC10–TC14 (real camera, users, print) | ⏳ pending |

## December verification

- **3 December, Mac:** 50 backend tests and 15 subtests passed. The clean test environment needed NetworkX in addition to the packages in `requirements-triposr.txt` for the mesh cross-section tests. These tests do not run full portrait inference on a real phone.
- The Chrome smoke suite passed 16 of 17 on the first run. The older scan evaluation page reported a transient network error and passed when tested again alone. Do not rely on that page for the primary demo.
- KNIFE built successfully for the `/docs/` path after the documentation audit.

- The November counts above are a historical baseline, not a result for the December generator.
- The team's presentation records a 2 December digital check: two sample models generated toolpaths in PrusaSlicer without a mesh repair. The samples and an earlier test print are separate from the four team STLs saved on 3 December.
- The December verification script checks whether a chosen slicer profile can create toolpaths without repair. Before judging print quality, record filament, layer height, supports, print time and the outcome for the specific physical piece.
- Still open: run the current QR, camera and GLB flow on iPhone and Android. Evaluate likeness, legibility, neck strength and stability on the new prints, then try the assembled set.
