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
sidebar_label: "Project outcomes"
sidebar_position: 4
---

# 🏁 Project outcomes

Status on **3 December 2026**.

| Outcome | What we can show | What remains to verify |
|---|---|---|
| Web configurator | Player names and colours, custom board preview, approval and a test order without payment. A mock demo works without the backend. | First-time use without help. A production-ready custom board export, order administration and e-mails are not part of this demo. |
| QR capture and 3D preview | A local browser flow with MediaPipe and GLB preview. In the December three-view mode, the browser sends only three confirmed frames and landmarks, not the whole video. | Repeat the QR-to-GLB demo on the actual iPhone/Android and network. Check recognisability with users. |
| Model files | [Four team STL files](https://github.com/ADAMUSSO/SMVIT/tree/3f7372c/Vystupy/Hravo-STL-2026-12-03) and [December generator changes](https://github.com/ADAMUSSO/SMVIT/commit/88f2426). The deck shows STL renders and a photograph of an earlier sample print. | Physical results for the current batch, assembly of the full board and a playable set. |
| Testing | [Test evidence](../../projects/sdlc/05-Testing/test-results.md) distinguishes automated checks, slicer results and physical testing. | Measure material and time on a real print before publishing the production cost. |
| Documentation | KNIFE, 7Ds, SDLC, Q12, a [dated journal](../../projects/7ds/01.D1-Management/05.WorkActivitiesEvidence/index.md#development-journal) and [the defence plan](../final-presentation/index.md). | The personal profiles and reflections must be completed by the team. |

## Media for the defence

- The PowerPoint and PDF backups are in `Vystupy/`. The 26-second process animation in `PREHLAD.md` illustrates the process using Hravo models. It is not a recording of a live scan or print.
- Photograph the new physical piece or assembled set after printing and add it here with the printer, material, settings, time and result. Until then use the earlier sample and label the four STL renders as digital.
