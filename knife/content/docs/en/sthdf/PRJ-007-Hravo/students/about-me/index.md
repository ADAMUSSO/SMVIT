---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.359057+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "87ff6588-8cd1-4ebe-8996-6af83d950cb5"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "About us"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): About us."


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
sidebar_label: "About us"
sidebar_position: 1
---

# 🙋 About us – team PRJ-007

Hravo is built by a team of four students of FIIT STU. Each member owns one area of the project;
the team agreed on this division together.

<div className="hv-team">
  <div><b>Adam Svitek</b><span>Web shop and configurator, QR flow, pricing, 3D printing, KNIFE documentation</span></div>
  <div><b>Iveta Lešková</b><span>Business plan, figurine design, support with AI experiments, project diagrams</span></div>
  <div><b>Richard Zahoranský</b><span>Original idea, SQLite data model, game packaging</span></div>
  <div><b>Nikolas Knapík</b><span>AI experiments, phone scanning, 3D head generation, brand and redesign, KNIFE documentation</span></div>
</div>

## Responsibilities

| Member | Student ID | Contribution to Hravo |
|---|---|---|
| Adam Svitek | `ST015` | Built the web shop and configurator, integrated QR pairing between the phone and computer, worked on pricing and the parts page, handled 3D printing and filament selection, and prepared the KNIFE documentation with Nikolas. |
| Iveta Lešková | `ST008` | Wrote the business plan and researched the market. Worked on the figurine design and head template, helped Nikolas try a few [AI tools for generating 3D heads](../../../../knifes/K-TOPIC-HRAVO-005-free-ai-3d-generation/index.md), prepared project diagrams, and made a few additions to the KNIFE documentation. |
| Richard Zahoranský | `ST052` | Came up with the original idea for personalised Ludo. Worked on the [SQLite data model](../../projects/sdlc/03-Design/data-model.md) for designs, players, scans, and test orders, and researched and worked on the packaging for the game. |
| Nikolas Knapík | `ST006` | Led the AI experiments, prototyped phone-based 3D scanning, worked on the backend pipeline for generating the 3D head, and helped redesign Hravo’s brand and website. Prepared the KNIFE documentation with Adam. |

The team reviewed the product design together, contributed to prototype testing, and prepared the pitch and final defence.
The week-by-week plan with owners is in [Plan and milestones](../../projects/7ds/01.D1-Management/02.Plans-Milestones/index.md).

## Members

### Adam Svitek
- **Role in the project:** front end, QR integration, 3D printing and KNIFE documentation
- **Professional interests:** Backend development and hardware.
- **Hobbies:** Drones, Marvel films, and Barbie dolls.
- **What I expect from the course:** I want to learn how to take a prototype from a web interface to a physical product.
- **What I can offer:** I can build the configurator, connect it to the phone workflow, and prepare the figurines for printing.

### Iveta Lešková
- **Role in the project:** business plan, figurine design, support with AI experiments and project diagrams
- **Professional interests:** Data analysis, AI, and the business side of technology.
- **Hobbies:** Building apps and listening to thought-provoking podcasts.
- **What I expect from the course:** I want to learn how to connect customer needs with a design the team can build and test.
- **What I can offer:** I can research the market, shape the business plan, and explain the design and workflow through diagrams.

### Richard Zahoranský
- **Role in the project:** database and game packaging
- **Professional interests:** Databases and frontend development.
- **Hobbies:** Professional sports, baking, and playing the violin.
- **What I expect from the course:** I want to see how an idea for a game becomes a prototype that someone could use or give as a gift.
- **What I can offer:** I can turn a product idea into a concrete concept, model its data, and look for packaging that fits the finished set.

### Nikolas Knapík
- **Role in the project:** AI experiments, scan and 3D generation pipeline, brand and KNIFE documentation
- **Professional interests:** Data analysis, frontend development, and AI.
- **Hobbies:** Dancing, entrepreneurship, and philosophy.
- **What I expect from the course:** I want to learn how to choose and test a 3D generation approach that works for an actual product.
- **What I can offer:** I can prototype phone capture, compare AI tools, and integrate the 3D generation workflow into the backend.
