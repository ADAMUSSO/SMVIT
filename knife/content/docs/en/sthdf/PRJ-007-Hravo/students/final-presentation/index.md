---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.358766+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "1b5becc9-0e0c-4593-a324-ad9201fdfefd"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Final presentation"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Final presentation."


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
sidebar_label: "Final presentation"
sidebar_position: 6
---

# 🎬 Final presentation

## Team plan for 7 December 2026

The team reserved 14:30–15:00: **15 minutes to present and 15 minutes for discussion**. Confirm the official slot and room separately.

1. Product and customer: personalised Ludo and the four team figurines.
2. Live demo: configurator, QR, three confirmed views, GLB preview and test order. Use the prepared screenshots or the offline animation if the network or camera fails.
3. How it works: MediaPipe in the browser, local TripoSR and the geometry that joins the head to the figurine body.
4. Evidence: four STL files, an earlier sample print and documented slicer checks. Show any new prints that have actually been completed.
5. How we used AI, what we learned and what still needs testing.

## How we used AI

| Where | How it helped | What the team did |
|---|---|---|
| Visuals | AI helped explore visual treatments and prepare a short illustration of the scan-to-figurine process. An October commit also records an early GPT-assisted 3D model. | The team chose the visual direction and the figurine geometry. The animation uses examples from Hravo and illustrates the process rather than recording a physical print. |
| Website design | AI helped suggest design variants and refine the layout of the configurator. | The team chose the user flow and visual direction, then integrated the design into the working web prototype. |
| Coding | AI helped with suggestions and debugging while developing the prototype. | The team made the implementation decisions, integrated code and owns the checks and the remaining tests. |
| Inside the product | TripoSR estimates a 3D head from a portrait. MediaPipe provides facial landmarks. | The team combines those outputs with its own code for alignment, geometry, fit and STL checks. This is separate from using AI as a development assistant. |

Evidence: [semester journal](../../projects/7ds/01.D1-Management/05.WorkActivitiesEvidence/index.md), [GPT-assisted model commit](https://github.com/ADAMUSSO/SMVIT/commit/47a1b55), [December generator](https://github.com/ADAMUSSO/SMVIT/commit/88f2426), [test results](../../projects/sdlc/05-Testing/test-results.md).

## Materials

- Working deck: `Vystupy/Hravo - obhajoba 15 min.pptx`. Offline slides: `Vystupy/Hravo - obhajoba 15 min.pdf` in the same checkout. Use the PowerPoint for speaker notes.
- Offline backup: the 26-second Hravo process animation. The MP4 is alongside the deck in `Vystupy/`.
- [Mobile demo checklist (K-TASK-HRAVO-004)](../../../../knifes/K-TASK-HRAVO-004-run-and-scan-with-phone/index.md)
