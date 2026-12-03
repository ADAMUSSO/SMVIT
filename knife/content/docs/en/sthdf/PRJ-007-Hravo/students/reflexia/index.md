---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:02:16.360245+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript

# Unikátne UUID – generuje skript
guid: "595f8469-0424-40ed-9975-522b1f417466"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "sthdf"

# Názov zápisu – dopĺňa používateľ
title: "Reflection"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Hravo (PRJ-007): Reflection."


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
sidebar_label: "Reflection"
sidebar_position: 7
---

# 🪞 Reflection

Every team member writes their own reflection (about 10–15 sentences).

**Questions to think about**
- What went well and what am I proud of?
- What did not work and what would I do differently?
- What did I learn about systems thinking, teamwork and digital fabrication?
- How did 7Ds, SDLC and Q12 help me?

## Adam Svitek

I worked on the web shop and configurator, including the QR handoff from the computer to the phone. I also worked on the price list, the order summary, and the page that shows what comes with the set. The part I would highlight is the flow from adding players to seeing their figurines in the preview and placing a test order. Building those steps together made it easier to explain the product to someone seeing it for the first time.

The QR flow showed me how much the user experience depends on things outside the page, such as the network connection and camera permissions. Working on it with the team made me pay more attention to what the user sees when the next step takes time or fails. I took responsibility for 3D printing, including filament selection and preparing the pieces for printing. That work made me think about how a model designed on screen would turn into a physical piece. Nikolas and I prepared the KNIFE documentation, and I connected it to the shop so the product and the write-up were easier to find together. The 7Ds journal helped me track decisions such as switching the supported demo to browser capture. The SDLC helped me connect the screens to requirements and tests, while Q12 gave me a way to think about the shop from the buyer’s point of view. Next time I would test the entire QR flow on the intended phones and network earlier, including what happens if the scan cannot start.

## Iveta Lešková

My part of Hravo started with researching personalised games and writing the business plan. I helped Nikolas with the early AI experiments by trying a few tools for creating 3D heads from photos. I worked on the figurine design and head template. I also made a few additions to the KNIFE documentation that Adam and Nikolas prepared. I was proud to see the figurine develop from an idea for a gift into a model we could show in the configurator. The early experiments taught me that a head can look convincing on screen and still need mesh repair before it can be printed.

I could not get the newer generator running on the computer I tried, so I asked the teammates who ran it successfully for their test setup and results. I used their answers to document what had been tested and to put the actual devices and software in the instance and deployment diagrams. That helped me see the whole process from the buyer’s choice to the phone capture, then from the 3D preview to the print file. It also showed me how much the result depended on the handoffs between teammates.

Q12 helped me think through who might buy Hravo and what makes it useful as a gift. The 7Ds journal helped me trace how our decisions changed, and the SDLC gave us a place to record what worked and what still needed testing. Next time I would agree on a simple test for likeness and print quality before comparing tools and record the results as we go.

## Richard Zahoranský

Hravo started with my idea for a personalised Ludo set. I worked on the SQLite data model for the set designs, players, scans, and test orders. That helped me see how a player’s scan needed to stay connected to the right design throughout the process. I also looked at packaging options and worked on the packaging for the game. I wanted Hravo to look like a finished game that someone could give as a gift, and the packaging is the part I’m most proud of.

Working on the database and the packaging gave me two different views of the same product. The database helped me understand what the system needed to remember, and the packaging made me think about what the customer would actually receive. Q12 helped me connect those decisions to the customer’s experience. The 7Ds journal helped me trace how the original idea developed, and the SDLC gave me a way to think about checking the design against the final result. Next time I would check the fit of the packaging with a printed set earlier.

## Nikolas Knapík

I worked on the phone scanning prototypes for Hravo. I led the experiments with AI tools for generating 3D heads, with Iveta helping test a few of the options. I worked on the backend pipeline that turns portraits into a figurine head and helped with the Hravo brand and redesign. Adam and I put together the KNIFE documentation, and Iveta made a few additions. The native scanning route was difficult to integrate reliably, so the team moved toward capturing photos in the browser. Supporting that simpler way to capture the portraits made it easier to connect the phone flow to the rest of the prototype.

One of the main lessons was that generating a convincing head is only part of the task. The head has to join the figurine body cleanly, show up in the web preview, and export as a mesh that can be checked in a slicer. That meant coordinating changes to the capture, backend, and preview with the rest of the team. The 7Ds journal helped me keep track of why we changed approaches, and the SDLC gave us a place to separate implementation from verification. Q12 helped me see how decisions about the generator affect the experience of ordering a personalised set. Next time I would compare a small set of portraits using the same inputs and agree on how to judge likeness and printability before changing the generation method.
