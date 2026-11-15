---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.364886+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "5c9b9988-3760-43ed-8960-33a5a065b332"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "User stories and functional requirements"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): User stories and functional requirements."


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
sidebar_label: "User stories & FR"
---

# 🧑‍🤝‍🧑 User stories and functional requirements

## User stories
- As a **buyer** I want to add 4–8 players with a name and colour, so the set matches our family.
- As a **player** I want to scan my face with a phone without installing an app, so it is quick.
- As a **player** I want to know immediately that a shot is bad, so I can retake it.
- As a **buyer** I want a 3D preview of the whole set before ordering, so I know what I get.
- As a **buyer** I want to order without registering and see the total price upfront.
- As a **team member** I want to see orders and download STL files for printing.

## Functional requirements

| ID | Requirement | Acceptance criterion | Status |
|---|---|---|---|
| FR01 | Scan every player | each player can be scanned via their own QR (video or 3 shots) | ✅ |
| FR02 | Validate input | wrong format, size, blur, darkness or angle are rejected with a reason | ✅ |
| FR03 | Generate the head | an accepted scan yields a 3D head on a printable base | ✅ (test STL) |
| FR04 | Generation failure | the error is shown and can be retried without a new scan (`/retry`) | ✅ |
| FR05 | New likeness = new scan | a new head requires a new scan | ✅ |
| FR06 | Customise the board | board colour, square shape, home names | ✅ |
| FR07 | Preview the set | interactive 3D preview of the real models | ✅ |
| FR08 | Approve a version | approval saves the design; any change cancels it | ✅ |
| FR09 | Test order | no account, no payment | ✅ |
| FR10 | Order summary | set, delivery and total, marked as a test | ✅ |
| FR11 | Confirmation | unique order number | ✅ |
| FR12 | Team access | the team sees orders and files | ⏳ |
| FR13 | Approval of production changes | a changed design must be approved again | ⏳ |
| FR14–FR16 | E-mails (confirmation, status, send failure) | via Mailpit | ⏳ |
| FR17 | Consent to photo processing | before the scan (new, from the project plan) | ✅ |
