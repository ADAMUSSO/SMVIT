---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.357109+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript
id: "PRJ-007-Hravo"

# Unikátne UUID – generuje skript
guid: "b104427a-0d7c-4724-9305-41534844e5c9"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "PRJ-007 Hravo – personalised Ludo"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Team project PRJ-007 in STHDF: a web configurator for a personalised Ludo set with 3D heads of the players, scanned with a phone."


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
tags: ["sthdf", "prj-007", "hravo", "dashboard"]


# 🌍 LOCALIZATION -----------------------------------------------------

# Jazyk dokumentu – doplní skript podľa štruktúry
locale: "en"


# 🕒 LIFECYCLE --------------------------------------------------------

# Dátum vytvorenia – generuje skript
created: "2026-11-15 23:02"

# Dátum poslednej úpravy – dopĺňa človek
modified: "2026-12-03"

# Stav dokumentu – default "backlog"
status: "in-progress"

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
sidebar_label: "Hravo – overview"
sidebar_position: 1
---

# 🎲 PRJ-007 Hravo – personalised Ludo

<div className="hv-hero">
  <div>
    <p className="hv-kicker">STHDF 2026/2027 · team project PRJ-007</p>
    <p className="hv-lead"><b>Hravo</b> lets a family or a group of friends design their own Ludo set. Every player
    <b>scans their face with a phone</b>, the face becomes a <b>3D head on a figurine</b>, and the design is prepared for <b>3D printing</b>.</p>
    <div className="hv-colorbar"><span></span><span></span><span></span><span></span></div>
  </div>
  <img src={require('../../img/portraits.webp').default} alt="Four figurines with personal 3D heads" />
</div>

| | |
|---|---|
| **Course** | Systems Thinking in IT and Digital Fabrication (STHDF), FIIT STU, 2026/2027 |
| **Project** | PRJ-007 (course roster: `PRJ_007_ST006_ST_008_ST_015_S NIRA HRAVO`) |
| **Team** | Adam Svitek · Iveta Lešková · Richard Zahoranský · Nikolas Knapík (ST006 · ST008 · ST015) – see [About us](./students/about-me/index.md) |
| **Repository** | [github.com/ADAMUSSO/SMVIT](https://github.com/ADAMUSSO/SMVIT) – code in `custom_ludo/`, this documentation in `knife/` |
| **Status** | working QR/3D prototype and four team STL files; printing and testing a complete set are still open |
| **Deadline** | December 2026 |

## How it works

```mermaid
flowchart LR
  A["💻 Laptop<br/>players, colours"] -- QR code --> B["📱 Phone<br/>consent and confirmed views"]
  B -- "Photos and MediaPipe landmarks" --> C["🖥️ Backend<br/>3D head fitted to the figurine"]
  C --> D["💻 3D preview<br/>board, home names, approval"]
  D --> E["🧾 Test order"]
  E --> F["🖨️ 3D printed set"]
```

## 🗺️ Documentation

<div className="hv-cards">
  <a className="hv-card" href="./projects/7ds/"><b>🧭 7Ds</b><span>Management cycle: goals, plan, decisions, risks, stakeholders, lessons learned.</span></a>
  <a className="hv-card" href="./projects/sdlc/"><b>⚙️ SDLC</b><span>Technical documentation: requirements, architecture, implementation, tests, deployment.</span></a>
  <a className="hv-card" href="./projects/q12/"><b>📐 Q12</b><span>Product view: marketing, development, sales, maintenance.</span></a>
  <a className="hv-card" href="./students/"><b>👥 Deliverables</b><span>Course outputs: about us, summary, outcomes, presentations, reflection.</span></a>
</div>

## Development record

- [Semester journal and evidence](./projects/7ds/01.D1-Management/05.WorkActivitiesEvidence/index.md)
- [Problems, decisions and troubleshooting](./projects/7ds/07.D7-LessonLearned/07.TroubleShooting/index.md)
- [Verification and remaining checks](./projects/sdlc/05-Testing/test-results.md)
- [Final presentation and use of AI](./students/final-presentation/index.md)

## 🔪 KNIFE entries

| ID | Topic |
|---|---|
| [K-TOPIC-HRAVO-001](../../knifes/K-TOPIC-HRAVO-001-parts-and-materials/index.md) | Parts and materials of a Hravo set (bill of materials, prices) |
| [K-TOPIC-HRAVO-002](../../knifes/K-TOPIC-HRAVO-002-browser-face-scan/index.md) | Face scan in the browser with QR and MediaPipe |
| [K-TOPIC-HRAVO-003](../../knifes/K-TOPIC-HRAVO-003-face-landmarks-to-3d-head/index.md) | From face landmarks to a 3D figurine head |
| [K-TASK-HRAVO-004](../../knifes/K-TASK-HRAVO-004-run-and-scan-with-phone/index.md) | Running Hravo and scanning with a phone |
| [K-TOPIC-HRAVO-005](../../knifes/K-TOPIC-HRAVO-005-free-ai-3d-generation/index.md) | Free AI 3D generation |
