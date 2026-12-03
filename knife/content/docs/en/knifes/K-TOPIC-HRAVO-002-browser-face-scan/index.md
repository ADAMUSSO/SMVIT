---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:04:34.718244+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript
id: "K-TOPIC-HRAVO-002"

# Unikátne UUID – generuje skript
guid: "e31eb86b-83c1-48d4-91c7-57050bb984f1"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "knife"

# Názov zápisu – dopĺňa používateľ
title: "K-TOPIC-HRAVO-002 – Face scan in the browser with QR and MediaPipe"
sidebar_label: "002 · Face scan in the browser"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "How a QR token pairs the laptop with a phone, and how the phone's browser checks face photos or video itself with MediaPipe."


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
tags: ["knife", "hravo", "mediapipe", "qr", "web"]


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

# Face scan in the browser with QR and MediaPipe

<p className="hv-lead">No app, no account, no photos sent to a third party. The phone checks every frame
itself and tells the player what to fix within a second.</p>

## 🎯 What it solves

The customer builds the set on a **laptop**, but a face is best captured with a **phone**. We need to:

1. pair one player in the configurator with a phone safely, without logging in or installing an app,
2. reject bad shots (blurry, dark, wrong angle) **on the phone**, not after a minute of computation.

## 🧩 How it solves it

**QR token.** For each player the server creates a random token (valid 30 minutes) and a QR code with
`sken.html?token=…`. The address contains the laptop's LAN IP, not `localhost`, otherwise the phone could
not reach it. The configurator polls the player's status every 2 s
(`waiting → scanned → generating → done / error`).

**MediaPipe in the browser.** The phone runs the *Face Landmarker* (MediaPipe Tasks Vision 1.1.1): for every
frame it finds 478 face landmarks and the head pose (yaw, pitch, roll). The library, WASM and the model are
served locally from `web/vendor/`, so photos never leave our machines.

| Mode | When | What is sent |
|---|---|---|
| 3 photos | HTTPS or picking files | front, left and right view (45–60°) + landmarks |
| Video in the December TripoSR three-view flow | record a short turn or choose a saved clip | three confirmed stills and landmarks; full video stays in the browser |
| Older server-side video experiment | historical implementation | video, landmarks per frame, key frames |

For the December defence, keep the full head in frame and turn towards both sides. The browser scores candidate frames by angle, face position, lighting and sharpness. A full profile or rear view is not required.

## 🧪 How to use it

1. In the configurator (`hraci.html`) add a player and click the QR code.
2. Scan the QR with the phone and confirm consent to photo processing.
3. In the December three-view mode, take three photos or select a short video and check its chosen frames. Retake or replace poor frames.
4. Confirm and send the three stills. The laptop switches to *Generating* and then *Done*.
5. Check the figure in the GLB preview. The older server-side video experiment has a separate scan evaluation screen.

---

## ⚡ Quick view

:::tip
- The camera only works over **HTTPS or on `localhost`**.
- Without HTTPS: record in the camera app and upload the video – the analysis is the same.
- iPhones record HEVC, which Chrome cannot decode → the backend converts it to H.264 with ffmpeg.
- Do not turn to a full 90° profile – MediaPipe often loses the face there.
:::

## 📜 Detailed article

The server-side video endpoints and full-video checks below refer to the older flow. They are not required for the December three-view defence demo.

### Shot checks

| Check | Where | Why |
|---|---|---|
| Exactly one face | phone (MediaPipe) | two faces = unclear who is scanned |
| Face size | phone + server | small face = few details |
| Sharpness (variance of Laplacian) | server (OpenCV) | blurry landmarks are imprecise |
| Face brightness | phone + server | dark = noise, overexposed = missing edges |
| Rotation range | server (`video_head.py`) | side views give depth |
| Turning speed, expression, tilt | server | motion blur and face changes during the scan |
| Opposite sides | server | the two side shots must have opposite yaw |

A rejected scan is stored (for evaluation) and the QR code can be reused. An accepted scan starts generation.

### API used by the phone

| Method | Path | What it does |
|---|---|---|
| GET | `/api/scan/{token}` | player name and colour |
| POST | `/api/scan/{token}/shot/{front\|left\|right}` | one shot → `{ ok, reason }` |
| POST | `/api/scan/{token}/finish` | all shots OK → generation |
| POST | `/api/scan/{token}/video` | video scan → `{ ok, status, evaluation }` |
| POST | `/api/scan/{token}/convert` | video the browser cannot play → H.264 |

### Privacy

- A consent screen comes before the scan.
- In `landmark` mode photos are not sent to any external AI service – everything runs on the phone and the laptop.
- Files live in `data/` (outside git), metadata in SQLite.

## 💡 Tips and notes

- School Wi-Fi often isolates devices → use a phone hotspot (see K-TASK-HRAVO-004).
- Even light from the front, neutral expression, the whole head in the frame.
- The camera preview and videos are not mirrored – otherwise left and right would swap.
- A native iOS app with the StandardCyborg SDK did not work for us; the web flow fully replaces it.

## ✅ Value / Summary

A scan without an app, without an account and without sending photos to a third party. A bad shot is caught
within seconds in the player's hand, not after a minute of computation.

---

> [⬅ KNIFE overview](../knifes_overview/KNIFE_Overview_Blog.md) • [List](../knifes_overview/KNIFE_Overview_List.md) • [Details](../knifes_overview/KNIFE_Overview_Details.md)
