---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.366001+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "80fc0caf-85f9-4c0c-b710-271bb6f78823"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Technologies"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Technologies."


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
sidebar_label: "Technologies"
---

# 🧰 Technologies

| Layer | Technology | Why |
|---|---|---|
| Front end | HTML + CSS + JavaScript (ES modules), no build step | simplicity, mock mode without a server |
| Face landmarks | `@mediapipe/tasks-vision` 1.1.1 (local in `web/vendor`) | runs on the phone, offline |
| 3D preview | `@google/model-viewer` 4.4.0 | GLB preview with one tag |
| Backend | Python, Flask ≥ 3.0 | one process: web + API + generation + docs |
| Image | OpenCV (headless), Pillow, NumPy | sharpness, brightness, face checks |
| HTTPS | `cryptography` (self-signed) | camera on the phone |
| Video | ffmpeg | HEVC → H.264 |
| Database | SQLite | no server to install |
| 3D prep | Blender (scripts in `scripts/`, `3d/`) | template, calibration, renders |
| Optional AI | `gradio_client`, `rembg`, `trimesh` (`requirements-ai.txt`) | Hunyuan3D-2mv |
| Container | Docker Compose | same environment for everyone |
| Tests | pytest, Playwright | backend + web smoke tests |
| Documentation | KNIFE template (Docusaurus 3.9, Mermaid) | course format, served at `/docs/` |
