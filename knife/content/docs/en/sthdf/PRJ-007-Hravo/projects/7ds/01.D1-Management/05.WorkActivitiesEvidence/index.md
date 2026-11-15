---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.378954+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "07f9648c-ab1c-45ed-9f9f-e70547b143c4"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Evidence of work"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Evidence of work."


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
sidebar_label: "Evidence of work"
---

# 🧾 Evidence of work

What each member delivered, week by week. The code and documentation history is in the
[repository](https://github.com/ADAMUSSO/SMVIT/commits/main); the plan ahead is in
[Plan and milestones](../02.Plans-Milestones/index.md).

| Week | Member | Activity | Output |
|---|---|---|---|
| 1 | Adam Svitek | repository and project setup | `SMVIT` repository |
| 2 | Nikolas Knapík | first concept of the personalised Ludo | concept, first commit of the idea |
| 3 | Iveta Lešková | market and competitor research | competition table in the business plan |
| 3 | Adam Svitek, Iveta Lešková | design proposal: user flow, shop and figurine look | user flow in [Project summary](../../../../students/project-summary/index.md) |
| 4 | Iveta Lešková | business plan | `custom_ludo/docs/business_plan.docx` |
| 4 | Iveta Lešková | experiments with generative 3D models (Hunyuan3D-2mv, TRELLIS, TripoSG, GPT-assisted modelling) | [K-TOPIC-HRAVO-005](../../../../../../knifes/K-TOPIC-HRAVO-005-free-ai-3d-generation/index.md) |
| 4 | Adam Svitek | front-end prototype, web ↔ phone integration test | first `web/` pages |
| 5 | Iveta Lešková | figurine and board 3D models, head template | `custom_ludo/3d/`, `model/template_1.stl` |
| 5 | Richard Zahoranský | database design | SQLite schema in `backend/db.py` ([data model](../../../sdlc/03-Design/data-model.md)) |
| 6 | Nikolas Knapík | photo and native 3D scan prototype | `sken.html`, `Scanner-testing/` |
| 6 | Nikolas Knapík, Adam Svitek | backend API | `backend/api.py` |
| 6 | Richard Zahoranský | first web tests | `web/tests/` |
| 7 | Nikolas Knapík, Adam Svitek | redesign: Hravo brand and new landing page | `web/index.html`, `web/css/` |
| 7 | Iveta Lešková | figurine renders for the shop | `web/assets/figurky/` |
| 7 | Adam Svitek | price list and order summary | `web/js/utils.js`, `objednavka.html` |
| 7 | Richard Zahoranský | web smoke tests (Playwright) for every page | `web/tests/test_static_site.py` |
| 8 | Nikolas Knapík, Adam Svitek | video scan, hair from silhouettes, scan evaluation | `video_head.py`, `hair_head.py`, `vyhodnotenie.html` |
| 8 | Richard Zahoranský | database tables for video scans and uploads | `video_scans`, `scan_uploads` |
| 8 | Adam Svitek | KNIFE documentation, served by the shop at `/docs/` | `knife/` |
| 9 | Adam Svitek | parts page in the shop linking to KNIFE | `web/diely.html` |
