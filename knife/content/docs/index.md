---
fm_version: "1.0.1"
fm_build: "2025-10-28T00:00:00Z"
fm_version_comment: "Stabilné ID/slug pre navigáciu (hub + SK + EN)"
id: "KNIFE_HOME"
guid: "4e609387-282e-5744-97f0-e5bb625100ad"
dao: "knife"
title: "Hravo – project documentation"
description: "Vstupná stránka: preklik na SK a EN dokumentáciu."
author: "Roman Kazička"
authors: ["Roman Kazička"]
category: ""
type: ""
priority: "no"
tags: []
locale: "en"
created: "2025-10-28"
modified: "YYYY-MM-DDTHH:MM:SSZ"
status: "draft"
privacy: "public"
rights_holder_content: "Roman Kazička"
rights_holder_system: "Roman Kazička (CAA/KNIFE/LetItGrow)"
license: "CC-BY-NC-SA-4.0"
disclaimer: "Use at your own risk. Methods provided as-is; participation is voluntary and context-aware."
copyright: "© 2025 Roman Kazička / SystemThinking"
origin_repo: ""
origin_repo_url: ""
origin_commit: ""
origin_system: ""
author_id: ""
author_did: ""
fm_reserved1: ""
fm_reserved2: ""
slug: "/"
sidebar_position: "1"
hide_table_of_contents: true
hide_title: true
sidebar_label: "Home"
---

<div className="hv-landing">

<div className="hv-hero hv-hero--big">
  <div>
    <p className="hv-kicker">PRJ-007 · STHDF 2026/2027 · FIIT STU</p>
    <h1 className="hv-title">Hravo</h1>
    <p className="hv-lead">Ludo with 3D heads of the real players. Scan a face with a phone, see it on a figurine,
    print the whole set. This is the project's documentation – how it is built, what goes inside, and what we learned.</p>
    <div className="hv-actions">
      <a className="hv-btn hv-btn--primary" href="./en/sthdf/PRJ-007-Hravo/">Project overview →</a>
      <a className="hv-btn" href="./en/knifes/K-TOPIC-HRAVO-001-parts-and-materials/">What goes inside</a>
      <a className="hv-btn" href="/">Back to the shop</a>
    </div>
    <div className="hv-colorbar"><span></span><span></span><span></span><span></span></div>
  </div>
  <img src={require('./en/img/board.webp').default} alt="Hravo board with four players and their figurines (Blender render)" />
</div>

<div className="hv-kit hv-kit--strip">
  <figure><img src={require('./en/img/figurine-red.webp').default} alt="Red figurine" /></figure>
  <figure><img src={require('./en/img/figurine-blue.webp').default} alt="Blue figurine" /></figure>
  <figure><img src={require('./en/img/figurine-yellow.webp').default} alt="Yellow figurine" /></figure>
  <figure><img src={require('./en/img/figurine-green.webp').default} alt="Green figurine" /></figure>
</div>

## Documentation

<div className="hv-cards">
  <a className="hv-card hv-card--red" href="./en/sthdf/PRJ-007-Hravo/"><b>🎲 Project</b><span>What Hravo is, the team, how it works and where everything lives.</span></a>
  <a className="hv-card hv-card--blue" href="./en/sthdf/PRJ-007-Hravo/projects/7ds/"><b>🧭 7Ds</b><span>Goals, milestones, decisions, risks, stakeholders, lessons learned.</span></a>
  <a className="hv-card hv-card--yellow" href="./en/sthdf/PRJ-007-Hravo/projects/sdlc/"><b>⚙️ SDLC</b><span>Requirements, architecture, data model, tests, API.</span></a>
  <a className="hv-card hv-card--green" href="./en/sthdf/PRJ-007-Hravo/projects/q12/"><b>📐 Q12</b><span>The product view: marketing, development, sales, maintenance.</span></a>
</div>

## KNIFE entries

<div className="hv-list">
  <a href="./en/knifes/K-TOPIC-HRAVO-001-parts-and-materials/"><code>K-TOPIC-HRAVO-001</code> Parts and materials of a Hravo set</a>
  <a href="./en/knifes/K-TOPIC-HRAVO-002-browser-face-scan/"><code>K-TOPIC-HRAVO-002</code> Face scan in the browser with QR and MediaPipe</a>
  <a href="./en/knifes/K-TOPIC-HRAVO-003-face-landmarks-to-3d-head/"><code>K-TOPIC-HRAVO-003</code> From face landmarks to a 3D figurine head</a>
  <a href="./en/knifes/K-TASK-HRAVO-004-run-and-scan-with-phone/"><code>K-TASK-HRAVO-004</code> Running Hravo and scanning with a phone</a>
  <a href="./en/knifes/K-TOPIC-HRAVO-005-free-ai-3d-generation/"><code>K-TOPIC-HRAVO-005</code> Free AI 3D generation</a>
</div>

## Team

<div className="hv-team">
  <div><b>Adam Svitek</b><span>web shop, configurator, documentation</span></div>
  <div><b>Iveta Lešková</b><span>business plan, generative models, figurines</span></div>
  <div><b>Richard Zahoranský</b><span>database, web tests</span></div>
  <div><b>Nikolas Knapík</b><span>concept, 3D scan, Hravo brand</span></div>
</div>

<a href="./en/sthdf/PRJ-007-Hravo/students/about-me/">More about the team →</a>

<p className="hv-fine">Built on the course's KNIFE template by Roman Kazička (CC-BY-NC-SA-4.0). The course platform pages
(help, framework descriptions) are in Slovak: <a href="./sk/">/sk/</a>.</p>

</div>
