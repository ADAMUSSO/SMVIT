---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.359341+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "2ec3fd3c-6939-4ccc-b59a-d9f7b8a06fb5"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Project summary"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Project summary."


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
sidebar_label: "Project summary"
sidebar_position: 3
---

# 🧭 Project summary

## Problem
Typical "photo gift" Ludo puts a photo on a cardboard board while the pieces stay generic. Photo-based 3D
busts exist, but as decoration, not as a game. We did not find a **playable set** combining
**figurines with the players' heads** and a **customised board** on the Slovak and Czech market
(research of 12 October 2026, details in the business plan).

## Solution
A web configurator without registration:
1. add players (4–8), name and colour,
2. scan each player with a phone via QR. In the defence mode, take three photos or confirm three stills selected from a short video,
3. the local backend fits a template in the default landmark mode or estimates a portrait head with TripoSR and joins it to the figurine body,
4. customise the board and home names, check the **3D preview** and approve,
5. send a **test order** (no payment); the team prints the set.

## Customers
Families, groups of friends and board-game fans – for themselves or as a personal gift.

## Prototype scope (course)
| In scope | Out of scope |
|---|---|
| configurator, phone scan, 3D preview, approval | real payments |
| local 3D head computation, STL export | customer accounts |
| test orders, order management | automated production and shipping |
| at least 1 printed, playable set | large-scale production |

## Price (proposal from the web shop)
Set €49.95 (board + 4 players × 4 figurines), each extra player +€1.25, delivery €2.90–4.90.
Production cost will be added after the test print – [bill of materials](../../../../knifes/K-TOPIC-HRAVO-001-parts-and-materials/index.md).

## Links
- Business plan: `custom_ludo/docs/business_plan.docx`
- Project plan: `custom_ludo/docs/postup-projektu.md`
