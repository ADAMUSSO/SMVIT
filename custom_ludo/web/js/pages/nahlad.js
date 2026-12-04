// Krok 3 – 3D náhľad celej sady a schválenie návrhu (FR07, FR08).
//
// Náhľad dosky je zatiaľ CSS 3D (naklonená doska + figúrky). Keď worker vráti GLB
// modely, figúrky sa dajú nahradiť komponentom <model-viewer src="…/hrac.glb">.

import { figureFor } from '../catalog.js';
import { renderBoard } from '../components/board.js';
import { BOARD_SIZE, radialHome } from '../components/radial-board.js';
import { pawnHTML, silhouetteSVG } from '../components/pawn.js';
import {
  getState, subscribe, updateMeta, boardColors, boardNames, displayName, allDone, doneCount, figureReady
} from '../store.js';
import { $, tint, textOn, escapeHtml, icon, formatDate } from '../utils.js';
import { modelPreview, wireModelErrors } from '../components/model-preview.js';
import * as api from '../api.js';

const stage = $('#stage');
const scene = $('#scene');
const tilt = $('#tilt');
const standing = $('#standing');
const lineup = $('#lineup');
const minis = $('#mini-players');
const approval = $('#approval');

let mode = 'set';
let rot = 0;
let zoom = 1;
let checked = false;

// Pozície štyroch rohov na obrazovke: vzadu vľavo, vzadu vpravo, vpredu vpravo, vpredu vľavo
const CORNERS = [
  { x: -118, y: -70, size: 74, z: 1 },
  { x: 118, y: -70, size: 74, z: 1 },
  { x: 146, y: 86, size: 96, z: 3 },
  { x: -146, y: 86, size: 96, z: 3 }
];

function figure(p, label, size, orbit = 0) {
  if (p.status === 'done' && p.modelUrl) return modelPreview(p, label, size, orbit);
  if (p.status === 'done') return pawnHTML({ color: p.color, variant: p.variant, label, size });
  return `<span class="pawn" style="--pawn-size:${size}px">${silhouetteSVG(p.color)}</span>`;
}

function renderScene() {
  const s = getState();
  renderBoard($('#preview-board'), { colors: boardColors(s), names: boardNames(s), base: s.board.base, round: s.board.round });

  const count = s.players.length;
  const radial = count > 4;
  const orbit = rot * 360 / count;
  stage.classList.toggle('stage--radial', radial);
  const standingParent = radial ? scene : stage;
  if (standing.parentElement !== standingParent) standingParent.append(standing);
  stage.style.setProperty('--zoom', zoom);
  tilt.style.setProperty('--rot', `${orbit}deg`);
  const k = ((rot % 4) + 4) % 4;

  const isSet = mode === 'set';
  scene.hidden = !isSet;
  standing.hidden = !isSet;
  lineup.hidden = isSet;
  $('#turntable').hidden = isSet;
  $$mode();

  // Radial figurines follow the rotation and vertical foreshortening of the board.
  const positions = radial ? s.players.map((_, i) => {
    const [x, y] = radialHome(i + rot, count);
    const projectedY = 50 + (100 * y / BOARD_SIZE - 50) * Math.cos(56 * Math.PI / 180);
    return { x: `${100 * x / BOARD_SIZE}%`, y: `${projectedY}%`, size: 52, z: Math.round(projectedY) };
  }) : CORNERS.map((c) => ({
    ...c, x: `${Math.round(c.x * zoom)}px`, y: `${Math.round(c.y * zoom)}px`, size: Math.round(c.size * zoom)
  }));
  standing.innerHTML = isSet ? positions.map((position, i) => {
    const homeIndex = radial ? i : (i - k + 4) % 4;
    const player = s.players[homeIndex];
    const p = figureFor(player, s.figureMode);
    return `<div class="stage__pawn" style="--x:${position.x};--y:${position.y};z-index:${position.z}">
      ${figure(p, `3D figúrka – ${displayName(p, homeIndex)}`, position.size, orbit)}</div>`;
  }).join('') : '';

  // Všetky figúrky zblízka
  lineup.innerHTML = isSet ? '' : s.players.map((p, i) => `
    <figure>${figure(figureFor(p, s.figureMode), `3D figúrka – ${displayName(p, i)}`, undefined, orbit)}<figcaption>${escapeHtml(displayName(p, i))}</figcaption></figure>`).join('');
  wireModelErrors(standing);
  wireModelErrors(lineup);
}

function $$mode() {
  $('#mode').querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
}

function renderMinis() {
  const s = getState();
  minis.innerHTML = s.players.map((player, i) => {
    const p = figureFor(player, s.figureMode);
    return `
    <div class="mini-player">
      <span class="mini-player__thumb" style="--tint:${tint(p.color, 0.72)}">${figure(p, '', 52)}</span>
      <span class="mini-player__text">
        <strong>${escapeHtml(displayName(p, i))}</strong>
        <span class="small muted">${p.figureName ? escapeHtml(p.figureName) : p.status === 'done' ? !p.modelUrl || p.modelKind === 'mock' ? 'ukážková figúrka' : p.modelKind === 'video' ? 'experimentálny 3D odhad z videa' : p.modelKind === 'landmark' ? 'experimentálny 3D odhad' : '3D hlava hotová' : 'ešte nie je hotová'}</span>
        ${p.stlUrl ? `<a class="small" href="${escapeHtml(p.stlUrl)}" download>${['catalog', 'triposr', 'triposr-multiview'].includes(p.modelKind) ? 'Stiahnuť STL figúrky' : 'Stiahnuť skúšobné STL'}</a>` : ''}
        ${p.modelUrl ? `<button class="link-btn small" type="button" data-model="${p.id}">Zväčšiť 3D náhľad</button>` : ''}
      </span>
      <a class="small" href="hraci.html" style="font-weight:700;min-height:44px;display:flex;align-items:center">${s.figureMode === 'catalog' ? 'Zmeniť figúrku' : 'Nový sken'}</a>
    </div>`;
  }).join('');
  wireModelErrors(minis);
}

function renderApproval() {
  const s = getState();
  const names = boardNames(s);
  const done = allDone(s);
  const fromCatalog = s.figureMode === 'catalog';
  const hasSample = s.players.some((p) => p.status === 'done' && (!p.modelUrl || p.modelKind === 'mock'));
  const figureLabel = fromCatalog ? 'vybraných figúrok' : hasSample ? 'figúrok v náhľade' : 'figúrok s 3D hlavami';
  const boardDesc = `${{ '#FFFFFF': 'biela', '#2A2A33': 'antracit', '#EADFC8': 'piesková', '#CFEBDD': 'mätová' }[s.board.base] || 'vlastná'}, ${s.board.round ? 'okrúhle' : 'štvorcové'} polia`;
  const items = [
    { ok: done, title: `${doneCount(s)} z ${s.players.length} ${figureLabel}`, sub: s.players.map((p, i) => displayName(p, i)).join(', '), c: '#CF3420' },
    { ok: true, title: s.players.length > 4 ? `Doska pre ${s.players.length} hráčov: ${boardDesc}` : `Doska: ${boardDesc}`, sub: 'Farby domčekov podľa hráčov', c: '#2B56E0' },
    { ok: true, title: 'Mená štartovacích polí', sub: names.join(' · '), c: '#F5B700' }
  ];

  const list = items.map((it) => `
    <li class="${it.ok ? '' : 'is-missing'}">
      <span class="checklist__icon" style="--c:${it.c};--fg:${textOn(it.c)}">${icon(it.ok ? 'i-check' : 'i-x')}</span>
      <span><strong>${escapeHtml(it.title)}</strong><br><span class="small muted">${escapeHtml(it.sub)}</span></span>
    </li>`).join('');

  let action;
  if (s.approval.approved && done) {
    action = `
      <div class="approved-banner" role="status">
        ${icon('i-check', 'icon--lg')}
        <span><strong>Verzia ${s.approval.version} schválená</strong><br><span class="small">${s.approval.approvedAt} · uložená k objednávke</span></span>
      </div>
      <a class="btn btn--primary btn--lg" href="objednavka.html">Pokračovať k objednávke ${icon('i-arrow')}</a>
      <button type="button" class="link-btn" data-action="unapprove">Ešte niečo zmeniť</button>`;
  } else {
    const missing = s.players.map((p, i) => (!figureReady(p, s) ? displayName(p, i) : null)).filter(Boolean);
    action = `
      ${s.approval.invalidated ? '<p class="note note--warn" role="status"><span><strong>Návrh sa zmenil.</strong> Po každej zmene ho treba schváliť znova.</span></p>' : ''}
      ${!done ? `<p class="note note--warn"><span>Ešte chýbajú figúrky: <strong>${escapeHtml(missing.join(', '))}</strong>. <a href="hraci.html">${fromCatalog ? 'Vybrať figúrky' : 'Dokončiť skeny'}</a></span></p>` : ''}
      <label class="check">
        <input type="checkbox" data-action="check" ${checked ? 'checked' : ''} ${done ? '' : 'disabled'}>
        Skontroloval(a) som všetky figúrky aj dosku a chcem ich v tejto podobe vytlačiť.
      </label>
      <button type="button" class="btn btn--primary btn--lg btn--shadow-green" data-action="approve" ${checked && done ? '' : 'disabled'}>Schváliť návrh</button>`;
  }

  approval.innerHTML = `
    <h2 class="display-s">Schválenie návrhu</h2>
    <ul class="checklist">${list}</ul>
    <p class="note">${fromCatalog ? 'Náhľad zobrazuje vybrané figúrky vo farbách hráčov.' : s.players.some((p) => p.modelKind === 'landmark' || p.modelKind === 'video')
      ? 'Experimentálny odhad z fotografií alebo videa. Tvár je upravená podľa odhadnutých bodov; zátylok, uši a telo sú z templatu. Podobnosť ani pripravenosť na tlač zatiaľ nie sú overené.'
      : s.players.some((p) => !p.modelUrl || p.modelKind === 'mock')
        ? 'Ukážkové figúrky slúžia na návrh rozloženia. Nepredstavujú overenú osobnú podobu na tlač.'
        : 'Náhľad zobrazuje uložené 3D modely. Pred tlačou treba overiť geometriu a mierku.'}</p>
    ${action}`;
  $('#version-label').textContent = s.approval.version;
}

/* --- Udalosti --------------------------------------------------------- */

$('#mode').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mode]');
  if (!b) return;
  mode = b.dataset.mode;
  renderScene();
});

$('#toolbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tool]');
  if (!b) return;
  const tool = b.dataset.tool;
  if (tool === 'rot-l') rot -= 1;
  if (tool === 'rot-r') rot += 1;
  if (tool === 'zoom-in') zoom = Math.min(1.25, +(zoom + 0.1).toFixed(2));
  if (tool === 'zoom-out') zoom = Math.max(0.7, +(zoom - 0.1).toFixed(2));
  if (tool === 'reset') { rot = 0; zoom = 1; }
  renderScene();
});

approval.addEventListener('change', (e) => {
  if (e.target.dataset.action === 'check') { checked = e.target.checked; renderApproval(); }
});

approval.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.dataset.action === 'approve' && checked && allDone()) {
    updateMeta((s) => { s.approval = { ...s.approval, approved: true, approvedAt: formatDate(), invalidated: false }; });
  }
  if (b.dataset.action === 'unapprove') {
    checked = false;
    updateMeta((s) => { s.approval = { approved: false, version: s.approval.version + 1, approvedAt: null, invalidated: true }; });
  }
});

subscribe(() => { renderScene(); renderMinis(); renderApproval(); });

renderScene();
renderMinis();
renderApproval();

if (!api.USE_MOCK && getState().figureMode === 'scan') {
  Promise.allSettled(getState().players.map((p) => api.getPlayerStatus(p)));
}

const detail = document.createElement('dialog');
detail.className = 'model-detail';
detail.innerHTML = '<form method="dialog"><button class="btn btn--flat" aria-label="Zavrieť 3D náhľad">Zavrieť</button></form><h2></h2><div class="model-detail__viewer"></div><p class="note">Ťahaním model otočíš, priblížením skontroluješ detaily.</p>';
document.body.append(detail);
minis.addEventListener('click', (event) => {
  const button = event.target.closest('[data-model]');
  if (!button) return;
  const index = getState().players.findIndex((p) => p.id === Number(button.dataset.model));
  if (index < 0) return;
  const player = figureFor(getState().players[index], getState().figureMode);
  if (!player?.modelUrl) return;
  detail.querySelector('h2').textContent = displayName(player, index);
  detail.querySelector('.model-detail__viewer').innerHTML = modelPreview(player, `3D figúrka – ${displayName(player, index)}`, 400);
  wireModelErrors(detail);
  detail.showModal();
});
detail.addEventListener('close', () => { detail.querySelector('.model-detail__viewer').replaceChildren(); });
