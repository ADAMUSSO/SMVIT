---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:04:34.616028+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript
id: "K-TOPIC-HRAVO-001"

# Unikátne UUID – generuje skript
guid: "dfd9da52-e6d5-45d3-9587-0be46ef50c72"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "knife"

# Názov zápisu – dopĺňa používateľ
title: "K-TOPIC-HRAVO-001 – Parts and materials of a Hravo set"
sidebar_label: "001 · Parts and materials"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Everything that goes into one Hravo set: printed pieces, the board, the devices and software for the scan, measured material and the price list."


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
tags: ["knife", "hravo", "bom", "3d-print", "guide"]


# 🌍 LOCALIZATION -----------------------------------------------------

# Jazyk dokumentu – doplní skript podľa štruktúry
locale: "en"


# 🕒 LIFECYCLE --------------------------------------------------------

# Dátum vytvorenia – generuje skript
created: "2026-11-15 23:04"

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
---

# Parts and materials of a Hravo set

<p className="hv-lead">Sixteen faces, one board, one phone. Everything a Hravo set is made of, with the numbers
we measured ourselves and the ones still waiting for the first test print.</p>

## 🎯 What it solves

One place that lists **everything a Hravo set is made of**: the printed pieces and the board, and the
devices and software we need to scan and produce it. It is the bill of materials for production, the
input for the price in the business plan and the checklist before a presentation.

## 🧩 How it solves it

Every line has a **reference (REF)**, a quantity, a source and a reason. Numbers we measured from our own
models are marked *measured*; numbers that depend on the first test print are marked `[to fill in]`.
We do not invent prices we have not checked.

## 🧪 How to use it

- Before printing a set: go through **The printed set** and tick every line.
- When pricing: fill in **Cost per set** after the test print.
- Before a demo: go through **Devices for scanning and running**.

---

## ⚡ Quick view

<div className="hv-kit">
  <figure><img src={require('../../img/figurine-red.webp').default} alt="Red figurine with a 3D head" /><figcaption><b>Figurine · F1–F16</b><span>4 per player · ~17 × 21 × 32 mm</span></figcaption></figure>
  <figure><img src={require('../../img/figurine-blue.webp').default} alt="Blue figurine with a 3D head" /><figcaption><b>Player colours</b><span>red, blue, yellow, green + 4 extra</span></figcaption></figure>
  <figure><img src={require('../../img/figurine-yellow.webp').default} alt="Yellow figurine with a 3D head" /><figcaption><b>Head from the scan</b><span>face and hair fitted to a template</span></figcaption></figure>
  <figure><img src={require('../../img/figurine-green.webp').default} alt="Green figurine with a 3D head" /><figcaption><b>Base</b><span>one closed, printable solid</span></figcaption></figure>
</div>

![The whole set: 15 × 15 board with four players and their figurines (Blender render)](../../img/board.webp)

| What | How many | Note |
|---|---|---|
| Figurines with a 3D head | 4 per player, min. 4 players (16), max. 8 players (32) | about 32–35 mm tall |
| Game board | 1 | 15 × 15 squares, home names chosen by the customer |
| Laptop running the backend | 1 | Python 3.12+ or Docker |
| Phone with a front camera | 1 per scan | a browser is enough, no app |
| 3D printer | 1 | type and build volume `[to fill in]` |

## 📜 Detailed article

### 1. The printed set

| REF     | Part                                  | Qty                  | Size / material                                          | Why                                                  |
| ------- | ------------------------------------- | -------------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| F1–F16  | Figurine with the player's head       | 4 per player         | ~17 × 21 × 32 mm (*measured*, `3d/figurka_portret2.stl`) | The player's head on a base; one colour = one player |
| F17–F32 | Extra figurines                       | 4 per player above 4 | same                                                     | Sets for 5–8 players (+€1.25 per player)             |
| B1      | Board – base                          | 1                    | 15 × 15 squares, 0.4 square thick (`3d/ludo.py`)         | Carries the board                                    |
| B2      | Board – frame                         | 1                    | 16 × 16 squares                                          | Edge that holds the sections together                |
| B3      | Board – squares, homes, centre, stars | 1 set                | coloured layers                                          | Player colours and safe squares                      |
| B4      | Home names                            | 4–8                  | text on the board                                        | Personalisation                                      |
| D1      | Die                                   | 1                    | `[to fill in: printed / bought]`                         | No die, no Ludo                                      |
| P1      | Packaging                             | 1                    | `[to fill in]`                                           | The set ships as one parcel                          |

:::note Board vs. printer
A figurine base is about 18 mm wide, so a square needs at least ~20–22 mm. A 15-square board then comes
to roughly 300–330 mm (*estimate*), more than most hobby FDM printers (220–256 mm). Plan to print the
board **in sections** (e.g. four quadrants) and join them.
:::

### 2. Material for the figurines (*measured from the models*)

**December variant:** the four team STLs shown in the defence are around 50.5 mm tall. The dimensions and weights below are for earlier template models. Do not extrapolate their material cost to the December batch without slicing or weighing it.

| Model | Volume | Size (w × d × h) |
|---|---|---|
| `figurka.stl` (no head) | 2.1 cm³ | 17.8 × 18.2 × 26.7 mm |
| `figurka_portret.stl` | 4.6 cm³ | 16.4 × 21.1 × 31.9 mm |
| `figurka_portret2.stl` | 6.6 cm³ | 16.9 × 21.0 × 32.0 mm |

At 100 % infill and PLA density 1.24 g/cm³ that is at most **~8 g per figurine**, i.e. up to ~130 g for
16 figurines. With a usual 15–20 % infill it will be much less. Real weight and print time come from the
slicer after the first test print.

### 2b. Filament selection (week 9, Iveta Lešková and Richard Zahoranský)

The figurine head is about 15 mm tall, so the filament decides whether a face is readable at all.
We compare candidates on a test print of one figurine at 30 and 40 mm.

| Candidate | Why consider it | Watch out for |
|---|---|---|
| **PLA, matte** | prints fine detail easily, no glare on the face, cheap and common | brittle thin parts (nose, hair tips) |
| PLA, silk / glossy | looks premium on the board and the base | reflections hide facial detail |
| PETG | tougher pieces for children | stringing, less sharp detail |
| Resin (if an SLA printer is available) | by far the sharpest faces | post-processing, handling of resin, cost |

| Criterion | How we judge it |
|---|---|
| Face readability | can someone outside the team recognise the person at 30 / 40 mm? |
| Colours | four player colours (red, blue, yellow, green) + 4 extra for 5–8 players |
| Strength | does a figurine survive a drop from the table? |
| Print time and weight | from the slicer, into **Cost per set** below |

**Decision:** `[to fill in after the test print]` – recorded in 7Ds → Decisions.

### 3. Devices for scanning and running

| REF | Device | Why | Note |
|---|---|---|---|
| H1 | Laptop (Linux / Windows / macOS) | Runs the backend and the configurator | Docker or Python venv |
| H2 | Phone with a front camera | Face scan via QR | Android Chrome or iPhone Safari |
| H3 | Wi-Fi / phone hotspot | The phone must reach the laptop | School Wi-Fi often isolates devices |
| H4 | 3D printer | Figurines and board | FDM or resin `[to fill in]` |
| H5 | Slicer | Prepares the STL | `[to fill in: PrusaSlicer / Cura / Bambu Studio]` |

### 4. Software (all free)

| Part | Library / tool | Version | Used for |
|---|---|---|---|
| Backend | Flask, Pillow, NumPy, OpenCV | see `requirements.txt` | API, shot checks, head computation |
| Face landmarks (browser) | `@mediapipe/tasks-vision` | 1.1.1 | Face Landmarker, hair segmentation |
| 3D preview | `@google/model-viewer` | 4.4.0 | GLB preview in the configurator |
| Video | ffmpeg | system | HEVC from iPhone → H.264 |
| Database | SQLite | – | designs, players, scans, orders |
| Template prep | Blender | 4.x | head template, figurine renders |
| Optional AI | Hugging Face `tencent/Hunyuan3D-2mv` | – | older `GENERATOR=hunyuan` mode, see K-TOPIC-HRAVO-005 |

Front-end libraries are stored in `web/vendor/` with checksums in `manifest.json`, so scanning works offline.

### 5. Cost per set and price list

**Selling price (from the web shop, `web/js/utils.js`):**

| Item | Price |
|---|---|
| Set: board + 4 players × 4 figurines with 3D heads | €49.95 |
| Each extra player (4 figurines) | +€1.25 |
| Delivery – courier | €4.90 |
| Delivery – pick-up point / box | €2.90 |

**Production cost (fill in after the test print):**

| Item | Amount | Cost |
|---|---|---|
| Filament for figurines | `[g from slicer]` | `[to fill in]` |
| Filament for the board | `[g from slicer]` | `[to fill in]` |
| Electricity and printer wear | `[print hours]` | `[to fill in]` |
| Die and packaging | 1 | `[to fill in]` |
| Allowance for failed prints | – | `[to fill in]` |

## 💡 Tips and notes

- The head on a figurine is small (~15 mm). On FDM, a thin layer (0.1 mm) and a smaller nozzle help.
- Include reprints in the price – the business plan asks for it explicitly.
- Competitor prices (photo Ludo, 3D busts) are in the business plan, *Market and competition*.

## ✅ Value / Summary

The bill of materials ties the **web shop** (what the customer sees and pays), **production** (what we
print) and the **business plan** (what it costs). When something changes, it changes here and the other
documents link to it.

---

> [⬅ KNIFE overview](../knifes_overview/KNIFE_Overview_Blog.md) • [List](../knifes_overview/KNIFE_Overview_List.md) • [Details](../knifes_overview/KNIFE_Overview_Details.md)
