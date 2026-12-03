---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.379674+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "fe07fdcf-a576-4f71-bffc-6fa8d1b4c03f"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Plan and milestones"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Plan and milestones."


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
sidebar_label: "Plan and milestones"
---

# 🗓️ Plan and milestones

The project runs for **12 weeks**, from 21 September to 13 December 2026. Weeks 1–8 are done;
weeks 9–12 are the plan to the final presentation.

<div className="hv-weeks">
  <span className="done">1</span><span className="done">2</span><span className="done">3</span><span className="done">4</span>
  <span className="done">5</span><span className="done">6</span><span className="done">7</span><span className="done">8</span>
  <span className="now">9</span><span>10</span><span>11</span><span>12</span>
</div>

## Milestones

| Milestone | Week | What is finished | Status |
|---|---|---|---|
| **M1 – Concept** | 2 | topic, team roles, first concept | ✅ |
| **M2 – Business plan** | 4 | customers, competition, requirements FR01–FR16 | ✅ |
| **M3 – Technology chosen** | 5 | generative models compared, figurine and head template, database model | ✅ |
| **M4 – Working prototype** | 6 | phone scan via QR → 3D head → preview | ✅ |
| **M5 – Hravo redesign** | 7 | new brand and design, pricing, automated web tests | ✅ |
| **M6 – Video scan and documentation** | 8 | video scan with hair, scan evaluation, KNIFE documentation linked from the shop | ✅ |
| **M7 – First prints** | 9–10 | filament chosen, figurine test prints, board in sections | ⏳ |
| **M8 – Complete set** | 11 | one complete, playable printed set, user test | ⏳ |
| **M9 – Final presentation** | 12 | pitch, final presentation, reflection | ⏳ |

## Week by week

| Week | Dates | Work | Owner | Status |
|---|---|---|---|---|
| 1 | 21–27 Sep | team formed, topic chosen, repository created | Adam | ✅ |
| 2 | 28 Sep – 4 Oct | first concept of the personalised Ludo, role split | Nikolas, all | ✅ |
| 3 | 5–11 Oct | market and competitor research; **design proposal** (user flow, look of the shop and figurines) | Iveta; Adam, Iveta | ✅ |
| 4 | 12–18 Oct | business plan; front-end prototype; web ↔ phone test; **experiments with generative 3D models** (Hunyuan3D-2mv, TRELLIS, TripoSG, GPT-assisted modelling) | Iveta; Adam; Iveta | ✅ |
| 5 | 19–25 Oct | **figurine and board models**, head template for fitting; **database design** (SQLite) | Iveta; Richard | ✅ |
| 6 | 26 Oct – 1 Nov | photo and native 3D scan prototype; backend API; **first web tests** | Nikolas; Nikolas, Adam; Richard | ✅ |
| 7 | 2–8 Nov | **redesign** – Hravo brand, new landing page, figurine renders; pricing; **web smoke tests** (Playwright) | Nikolas, Adam; Iveta; Adam; Richard | ✅ |
| 8 | 9–15 Nov | video scan, hair from silhouettes, scan evaluation; database tables for video scans; KNIFE documentation | Nikolas, Adam; Richard; Adam | ✅ |
| 9 | 16–22 Nov | **filament selection**; first test prints of a figurine (30 and 40 mm); parts page in the shop | Iveta, Richard; Iveta; Adam | ⏳ in progress |
| 10 | 23–29 Nov | board printed in sections; likeness test with people outside the team; order administration and e-mails | Iveta; Nikolas; Richard | ⏳ |
| 11 | 30 Nov – 6 Dec | complete set printed and assembled; usability test; production cost in the [bill of materials](../../../../../../knifes/K-TOPIC-HRAVO-001-parts-and-materials/index.md); pitch | all; Richard, Adam; Iveta; all | ⏳ |
| 12 | 7–13 Dec | final presentation, reflections, documentation finished | all | ⏳ |

## Status update: 3 December 2026

The tables above preserve the original semester plan. The [development journal](../05.WorkActivitiesEvidence/index.md#development-journal) records dated outputs. Four team STL files are available. The next step is a physical test of the new figures and then an assembled set. For the planned 7 December slot, see [Final presentation](../../../../students/final-presentation/index.md).
