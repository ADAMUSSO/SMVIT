---
# 🧩 Versioning – systém dopĺňa automaticky
fm_version: "1.0.1"

# Dátum buildu – generuje skript
fm_build: "2026-11-15T22:04:34.913455+00:00"

# Poznámka k verzii – voliteľné
fm_version_comment: ""


# 🆔 IDENTITY --------------------------------------------------------

# ID generuje CLI / skript
id: "K-TASK-HRAVO-004"

# Unikátne UUID – generuje skript
guid: "7b130e14-68ff-495d-950e-ec527214b3e3"


# 🧭 CONTEXT ---------------------------------------------------------

# DAO / doména (knife, sdlc, q12, 7ds...) dopĺňa skript
dao: "knife"

# Názov zápisu – dopĺňa používateľ
title: "K-TASK-HRAVO-004 – Running Hravo and scanning with a phone (HTTPS, network)"
sidebar_label: "004 · Run and scan with a phone"

# Krátky popis – dopĺňa používateľ (voliteľné)
description: "Step by step: run the Hravo backend (Python or Docker), HTTPS for the camera, and a network where the phone can reach the laptop."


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
tags: ["knife", "hravo", "howto", "docker", "https"]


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

# Running Hravo and scanning with a phone (HTTPS, network)

## 🎯 What it solves

At the presentation the whole **laptop ↔ phone** chain has to work. The usual problems are not in the code
but in the network and HTTPS: the phone cannot find the laptop, or the browser refuses the camera.

## 🧩 How it solves it

- The backend (Flask) is **one process**: it serves the web, the API, the QR links, the generation and this documentation (`/docs/`).
- The QR code contains the **laptop's LAN IP** (or `PUBLIC_BASE_URL` from `.env`).
- The browser camera needs a **secure context** (HTTPS or `localhost`). `HTTPS=true` enables a self-signed certificate.

## 🧪 How to use it

### A) Python (recommended for development)

```bash
cd custom_ludo/backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

It prints the address for the laptop (`localhost`) and for the phone (LAN IP).

### B) Docker

```bash
cd custom_ludo
docker compose up --build
```

Inside a container the laptop's IP cannot be detected → set `PUBLIC_BASE_URL` in `backend/.env`
(e.g. `https://192.168.1.23:8443`).

### Documentation on the same server

```bash
cd knife && make build-hravo     # builds the docs for /docs/
```

The shop footer then links to `/docs/` – the same server, no extra hosting.

---

## ⚡ Quick view

| Problem                       | Fix                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ |
| Phone cannot reach the server | same Wi-Fi; allow port 8443 in the firewall (`sudo ufw allow 8443`)                                    |
| School Wi-Fi isolates devices | **phone hotspot** or your own router                                                                   |
| Browser refuses the camera    | `HTTPS=true` in `.env`, or upload a video from the camera app                                          |
| Certificate warning           | Chrome: *Advanced → Proceed*; Safari: *Show details → visit the website*                               |
| Local network still fails     | use the prepared screenshots, GLB or animation instead of sending face data outside the demo network |
| iPhone video does not play    | install ffmpeg, or on the iPhone *Camera → Formats → Most Compatible*                                  |

## 📜 Detailed article

### Checklist before a presentation

- [ ] On the defence machine, connect the laptop and phone to the same network and confirm the demo port.
- [ ] Test HTTPS, camera permissions and QR-to-GLB on the actual device.
- [ ] Open a pre-generated figure and the short offline animation. Test the fallback before relying on it.
- [ ] Try `?demo` for sample configurator data.
- [ ] Bring the documented sample and any new models actually printed. Distinguish both from the STL previews.
- [ ] Run `make build-hravo` and open `/docs/` through the shop footer on the defence machine, or use the separate KNIFE preview.

### Tests

```bash
cd custom_ludo/backend && python -m pytest -q
cd custom_ludo && BROWSER_CHANNEL=chrome python -m pytest -q web/tests
```

## 💡 Tips and notes

- Windows firewall: allow Python on **private** networks.
- `?mock` forces the web mock mode even with a running backend; `?reset` clears the saved design.

## ✅ Value / Summary

With this checklist anyone on the team gets Hravo running on any laptop in minutes and knows what to do
when the network does not cooperate during the presentation.

---

> [⬅ KNIFE overview](../knifes_overview/KNIFE_Overview_Blog.md) • [List](../knifes_overview/KNIFE_Overview_List.md) • [Details](../knifes_overview/KNIFE_Overview_Details.md)
