---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:04:35.015832+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript
id: "K-TOPIC-HRAVO-005"

# Unikátne UUID – generuje skript
guid: "7b61eda6-cc03-4b88-8612-39f86ececabe"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "knife"

# Názov zápisu – dopĺňa používateľ
title: "K-TOPIC-HRAVO-005 – Free AI 3D generation"
sidebar_label: "005 · Free AI 3D generation"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Free ways to get a 3D model from a photo (Hugging Face Spaces) and why we chose local fitting instead."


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
tags: ["knife", "hravo", "ai", "huggingface", "decision"]


# 🌍 LOCALIZATION -----------------------------------------------------

# Jazyk dokumentu – doplní skript podľa štruktúry
locale: "en"


# 🕒 LIFECYCLE --------------------------------------------------------

# Dátum vytvorenia – generuje skript
created: "2026-11-15 23:04"

# Dátum poslednej úpravy – dopĺňa človek
modified: "2026-11-15 23:04"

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
---

# Free AI 3D generation

## 🎯 What it solves

The business plan counted on **AI generating the head from photos**. We had to find out whether that is
possible without a paid service, and with what limits.

## 🧩 How it solves it

We compared the options (checked on 15 October 2026):

| Service | Input | Free? | Note |
|---|---|---|---|
| **Hugging Face `tencent/Hunyuan3D-2mv`** | front, left, right, (back) | yes, with a daily GPU quota | matches our multi-view scan |
| `trellis-community/TRELLIS`, `microsoft/TRELLIS.2` | 1 photo | yes, quota | fallback |
| `tencent/Hunyuan3D-2.1`, `VAST-AI/TripoSG` | 1 photo | yes, quota | fallback |
| Google Gemini | – | free for 2D only | no 3D API |
| Tripo, Meshy | 1 photo | web only, API is paid | unsuitable for automation |

A Space is called from Python with `gradio_client`; check its parameters with `client.view_api()`.

## 🧪 How to use it

```bash
pip install -r custom_ludo/backend/requirements-ai.txt   # gradio_client, rembg, trimesh
# in backend/.env:
GENERATOR=hunyuan
HF_TOKEN=hf_…
```

---

## ⚡ Quick view

:::info
- A free account has a **small daily GPU quota** (a handful of models per day).
- The quota is per account → another team member's token helps when it runs out.
- Photos go to a third party → the consent screen must say so.
:::

## 📜 Detailed article

### The experiments (week 4, Iveta Lešková)

Iveta tried the free options on photos of team members before we built anything around them:

| Tried | Input | What we watched |
|---|---|---|
| `tencent/Hunyuan3D-2mv` | front + left + right photo | does the face match the person; is the mesh closed; how long does it take |
| `trellis-community/TRELLIS` | one front photo | same, as a fallback with a single photo |
| `VAST-AI/TripoSG` | one front photo | same |
| GPT-assisted modelling in Blender | concept images | figurine body, base and board – became the 3D figurine and board models |

What came out of it fed straight into the decision below: AI gives a whole head but needs a quota,
internet and mesh repair; for the figurine itself we kept a fixed template (week 5) and fit the face onto it.


### Decision

After the prototype we made the **local `landmark` mode** the default (K-TOPIC-HRAVO-003):

| Criterion | Hunyuan3D-2mv | Local fitting |
|---|---|---|
| Cost | free with a quota | free, no limit |
| Internet at the demo | required | not needed |
| Privacy | photos on Hugging Face | photos stay with us |
| Printability | mesh needs repair, neck cut, base | always the closed template with a base |
| Likeness | whole head from AI | face and hair on the template only |

Hunyuan stays available (`GENERATOR=hunyuan`) to compare likeness.

## 💡 Tips and notes

- Check whether "Left" in the Space means the left side of the face or the view from the left (`SWAP_LEFT_RIGHT`).
- Remove the background locally (`rembg`) and turn off `check_box_rembg` in the Space.
- Have pre-generated figurines in case the Space is overloaded.

## ✅ Value / Summary

Free AI is enough for an experiment, but for a reliable demo and privacy it is better to compute locally.
The decision is recorded in 7Ds → D1 → Decisions.

---

> [⬅ KNIFE overview](../knifes_overview/KNIFE_Overview_Blog.md) • [List](../knifes_overview/KNIFE_Overview_List.md) • [Details](../knifes_overview/KNIFE_Overview_Details.md)
