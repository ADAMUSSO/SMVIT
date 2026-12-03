---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.358441+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "71fdbb6e-54ef-42e9-9eb7-4f2ac744089d"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Deliverables"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Deliverables."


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
sidebar_label: "Deliverables"
sidebar_position: 3
---

# 👥 PRJ-007 deliverables

The required course outputs. In a team project the shared outputs (summary, outcomes, presentations) exist
once per team; **About us** and **Reflection** are filled in by every member.

- 🧑‍🎓 [About us](./about-me/index.md)
- 🧩 [Knowledge contribution (KNIFE)](./knowledge-contribution/index.md)
- 🧭 [Project summary](./project-summary/index.md)
- 🏁 [Project outcomes](./project-outcomes/index.md)
- 🎤 [Pitch presentation](./pitch-presentation/index.md)
- 🎬 [Final presentation](./final-presentation/index.md)
- 🪞 [Reflection](./reflexia/index.md)

## Checklist
- [ ] **About us:** team roles recorded. Each member still needs to confirm their student ID and complete their personal profile.
- [x] **Knowledge contribution:** five team KNIFE entries.
- [x] **Project summary:** problem, customers, prototype scope and proposed price.
- [ ] **Project outcomes:** four digital STLs and evidence of an earlier sample print. Add evidence and results for the current batch or assembled set once available.
- [x] **Pitch:** a 5–7 minute outline and a slide selection from the defence deck. No separate delivered pitch is claimed.
- [x] **Final presentation:** 15-minute deck with a PDF backup and demonstration notes. The team plans 15 minutes of discussion after it. Official room and submission instructions still need to be confirmed.
- [ ] **Reflection:** each team member contributes their own text.

## What to open during the defence

1. [Final presentation](./final-presentation/index.md) and the PowerPoint in `Vystupy/`.
2. [Project outcomes](./project-outcomes/index.md), including four STL files and the distinction between digital and physical results.
3. [Semester journal](../projects/7ds/01.D1-Management/05.WorkActivitiesEvidence/index.md#development-journal) and [problems and fixes](../projects/7ds/07.D7-LessonLearned/07.TroubleShooting/index.md#problems-we-encountered-and-how-we-addressed-them).
4. [Test results](../projects/sdlc/05-Testing/test-results.md) if asked what was physically verified.

## How to edit
1. Edit the source in `knife/content/docs/en/sthdf/PRJ-007-Hravo/…` (single source of truth).
2. Preview: `cd knife && make dev`, or build for the shop with `make build-hravo`.
3. Review the final changes with the team and agree what to submit and where before publishing.
