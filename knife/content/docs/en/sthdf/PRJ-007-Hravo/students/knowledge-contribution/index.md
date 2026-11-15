---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.359964+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "e3e6ac64-e601-46e8-8291-54d45bc9cf2c"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Knowledge contribution"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Knowledge contribution."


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
sidebar_label: "Knowledge contribution"
sidebar_position: 2
---

# 📚 Knowledge contribution

Our contribution to the course knowledge base is a series of **KNIFE** entries on how to get from an
ordinary phone and a browser to a personalised, printable 3D figurine. They are written so that another
team can reuse them (busts, statuettes, other personalised toys).

| ID | Type | Topic | Useful for |
|---|---|---|---|
| [K-TOPIC-HRAVO-001](../../../../knifes/K-TOPIC-HRAVO-001-parts-and-materials/index.md) | Topic | Parts and materials – bill of materials and prices | anyone printing sets for sale |
| [K-TOPIC-HRAVO-002](../../../../knifes/K-TOPIC-HRAVO-002-browser-face-scan/index.md) | Topic | Face scan in the browser (QR + MediaPipe) | web projects using the camera without an app |
| [K-TOPIC-HRAVO-003](../../../../knifes/K-TOPIC-HRAVO-003-face-landmarks-to-3d-head/index.md) | Topic | From face landmarks to a printable 3D head | 3D printing of likenesses |
| [K-TASK-HRAVO-004](../../../../knifes/K-TASK-HRAVO-004-run-and-scan-with-phone/index.md) | Task | Local server, HTTPS and a phone on the network | anyone demoing a web app on a phone |
| [K-TOPIC-HRAVO-005](../../../../knifes/K-TOPIC-HRAVO-005-free-ai-3d-generation/index.md) | Topic | Free AI 3D services and their limits | choosing an AI tool |

## 🗂️ KNIFE taxonomy
- **Category:** digital fabrication, web, computer vision
- **Type:** how-to (Task), topic (Topic)
- **Tags:** `hravo`, `mediapipe`, `3d-print`, `qr`, `huggingface`

## 🌍 References
- [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js)
- [model-viewer](https://modelviewer.dev/)
- [tencent/Hunyuan3D-2mv](https://huggingface.co/spaces/tencent/Hunyuan3D-2mv)
