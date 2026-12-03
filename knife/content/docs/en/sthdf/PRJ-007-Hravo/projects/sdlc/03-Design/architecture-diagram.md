---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.362306+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "f78e685a-5e27-419b-8a81-e860ae88824e"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Architecture"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Architecture."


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
sidebar_label: "Architecture"
---

# 🏗️ Architecture

```mermaid
flowchart TB
  subgraph PC[Laptop – browser]
    W[Configurator<br/>players / board / preview / order]
  end
  subgraph M[Phone – browser]
    S[sken.html<br/>MediaPipe Face Landmarker<br/>photo or video frame selection]
  end
  subgraph N[Laptop – Flask backend]
    API[api.py<br/>REST API, QR tokens]
    CHK[scan_check.py<br/>OpenCV checks]
    GEN[generator.py – thread<br/>landmark fitting or local TripoSR]
    DB[(SQLite)]
    FS[(data/<br/>videos, shots, GLB, STL)]
    DOCS["/docs/ – this KNIFE site"]
  end
  HF[(Hugging Face<br/>Hunyuan3D-2mv – optional)]
  W -- "REST, polling every 2 s" --> API
  W -. "QR with token" .-> S
  S -- "confirmed stills + landmarks" --> API
  API --> CHK
  API --> DB
  API --> GEN
  GEN --> FS
  GEN -. "GENERATOR=hunyuan" .-> HF
  W -- "footer link" --> DOCS
```

| Component | Responsibility |
|---|---|
| Configurator (`web/`) | players, QR, status, board, 3D preview, approval, order; mock mode without a server |
| Scan (`sken.html`, `video-scan.js`) | camera, MediaPipe on the phone, live guidance, upload |
| Backend (`app.py`, `api.py`) | API, tokens, input checks, serving the web and `/docs/`, HTTPS |
| Generator (`generator.py`) | queued generation; default `landmark`; local `triposr` or `triposr-multiview`; separate sample and external experimental modes |

Diagram: current photo-first defence flow. Older server-side video analysis remains an experimental path and is not the path shown here.
| Storage | SQLite (metadata), `data/` (files) |
