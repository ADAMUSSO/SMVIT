---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:04:34.812262+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript
id: "K-TOPIC-HRAVO-003"

# Unikátne UUID – generuje skript
guid: "77c28431-655b-4879-aeea-f0d13b3f261b"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "knife"

# Názov zápisu – dopĺňa používateľ
title: "K-TOPIC-HRAVO-003 – From face landmarks to a 3D figurine head"
sidebar_label: "003 · Landmarks → 3D head"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "How the backend uses face landmarks and the hair silhouette to deform a head template into a printable figurine (GLB preview + STL)."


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
tags: ["knife", "hravo", "3d", "mesh", "mediapipe"]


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

# From face landmarks to a 3D figurine head

<p className="hv-lead">The default landmark mode starts from a known mesh and deforms its face. Check the exported STL in the slicer before printing.</p>

![Four figurines with heads fitted from different people (Blender render)](../../img/portraits.webp)

## 🎯 What it solves

From the scan we need a **closed 3D head** that can be shown in the preview (GLB) and printed (STL). Free
AI services have small daily quotas and would send photos to a third party, so the default mode
(`GENERATOR=landmark`) computes everything **locally**.

## 🧩 How it solves it

We **deform an existing template** (`model/template_1.stl`):

1. **Alignment.** Landmarks from every view are aligned on the eyes, forehead and chin and the scale is normalised.
2. **Triangulation (video).** From the 2D landmark positions across frames and the known head pose, the face
   shape is computed. MediaPipe's learned depth is only a weak starting guess.
3. **Difference to the template.** The zero point is calibrated on a rendered turntable of our own template
   (`backend/assets/photo_template_video_reference.json`). The difference between scan and calibration is
   carried onto the front of the template's face with smooth interpolation.
4. **Safe displacements.** Displacements are capped (1.2 mm for photos) and shrunk if triangles would flip.
   The body and the back of the head do not change; the result stays one closed surface.
5. **Hair (`hair_head.py`).** On ~60 frames the phone marks background, person and hair. The server knows the
   head pose of every frame, so it projects points around the head into those masks: a point that lands on
   background anywhere is empty (*shape-from-silhouette*). The difference to the template's skull is the hair thickness.
6. **Export.** GLB in metres for the preview (with hair, skin and player colours), STL in millimetres for printing.

```mermaid
flowchart LR
  A[Video / 3 photos] --> B[MediaPipe landmarks<br/>+ hair masks]
  B --> C[Align & triangulate]
  C --> D[Difference to<br/>calibrated template]
  D --> E[Capped, smooth<br/>deformation]
  E --> F[Hair from silhouettes]
  F --> G[GLB preview]
  F --> H[STL for printing]
```

## 🧪 How to use it

```bash
cd custom_ludo/backend
cp .env.example .env          # GENERATOR=landmark is the default
python app.py
```

The result shows up in the **Preview** step (`nahlad.html`) via `<model-viewer>`; a test STL can be downloaded.

---

## ⚡ Quick view

| `GENERATOR` | What it does | When |
|---|---|---|
| `landmark` | local fitting of the template from landmarks | default, offline |
| `hunyuan` | Hunyuan3D-2mv on Hugging Face | older experiment, needs `HF_TOKEN` |
| `auto` | Hunyuan with a token, otherwise mock | – |
| `mock` | labelled sample template | demo without a scan |

## 📜 Detailed article

### December portrait mode

The defence can also use local `triposr` (a front portrait) or `triposr-multiview` (front and two angled shots). TripoSR estimates the head, landmark data refine the visible face in three-view mode, and team code joins it to the body. The back is estimated. See the [backend instructions](https://github.com/ADAMUSSO/SMVIT/blob/3f7372c/custom_ludo/backend/README.md) for setup.

### After changing the template

The calibration is bound to the exact geometry by SHA-256. If you replace the template, fitting refuses it until you recalibrate:

```bash
blender --background --factory-startup --python scripts/render_template_turntable.py -- data/turntable
BROWSER_CHANNEL=chrome backend/.venv/bin/python scripts/calibrate_video_template.py data/turntable
```

### Precision

Two recordings of the same template differ by about **0.26 mm** maximum displacement – roughly the noise of the method.

### What the method does not capture

- individual strands, a fringe over the forehead, beards, glasses,
- exact dimensions of the person (it is not depth measurement and the cameras are not calibrated),
- ears and the back of the head come from the template.

:::warning Not verified yet
**Likeness on real people has not been verified.** The result may stay close to the template. Compare
several people without texture before deciding on the technology. Physical printing and self-intersections
are not verified either (see SDLC → Testing).
:::

Tests: `cd backend && python -m pytest -q` (zero change for the reference shape, back of the head preserved,
face orientation, export units).

## ✅ Value / Summary

Local template fitting preserves the main dimensions and provides a consistent starting point. Check the exported geometry and physical print separately. A plausible face does not by itself establish likeness.

---

> [⬅ KNIFE overview](../knifes_overview/KNIFE_Overview_Blog.md) • [List](../knifes_overview/KNIFE_Overview_List.md) • [Details](../knifes_overview/KNIFE_Overview_Details.md)
