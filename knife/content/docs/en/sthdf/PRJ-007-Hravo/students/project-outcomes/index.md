---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.360491+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "14e398ba-9192-4a7a-b3fb-1531c2b8a9e7"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Project outcomes"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Project outcomes."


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
sidebar_label: "Project outcomes"
sidebar_position: 4
---

# 🏁 Project outcomes

Status on 15 November 2026.

## Done

| Outcome | Where | Status |
|---|---|---|
| Web: landing, players, board, preview, order | `custom_ludo/web/` | ✅ works, also in mock mode without a server |
| Phone scan via QR (photos and video) | `sken.html`, `video-scan.js` | ✅ works; verified with synthetic renders |
| Shot checks on the phone (MediaPipe) | `web/vendor/mediapipe` | ✅ |
| 3D head from face landmarks + hair | `backend/video_head.py`, `hair_head.py` | ✅ GLB preview and test STL |
| Scan evaluation (video, rotation graph, checks) | `vyhodnotenie.html` | ✅ |
| 3D preview with model-viewer | `nahlad.html` | ✅ |
| Test order and price list | `objednavka.html`, `/api/orders` | ✅ |
| Figurine renders for the web | `web/assets/figurky/` | ✅ |
| Automated backend and web tests | `backend/tests`, `web/tests` | ✅ |
| KNIFE / 7Ds / SDLC / Q12 documentation, linked from the shop | `knife/`, `/docs/` | ✅ this site |

## In progress / missing

- [ ] Likeness verified on real people (real iPhone/Android camera).
- [ ] Physical print of figurines and board – **at least one complete set**.
- [ ] Order administration and e-mails (Mailpit).
- [ ] Board model following the customer's choices (currently one design, `3d/ludo_doska.glb`).
- [ ] Production cost in the bill of materials.

## Media
- Demo video: `[to fill in]`
- Photos of the printed set: `[to fill in]`
