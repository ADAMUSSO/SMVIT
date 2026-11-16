// Vyhodnotenie video skenu hráča: video, kľúčové snímky, kontroly zo servera a 3D odhad.
// Otvára sa z karty hráča: vyhodnotenie.html?player=<id>. Obnovuje sa každé 2 s,
// takže po odoslaní z mobilu sa tu objaví nový pokus aj hotový model.

import * as api from '../api.js';
import { getState, displayName } from '../store.js';
import { $, escapeHtml, icon } from '../utils.js';
import { modelPreview, wireModelErrors } from '../components/model-preview.js';

const playerId = Number(new URLSearchParams(location.search).get('player'));
const STATUS_ICON = { ok: 'i-check', warn: 'i-info', fail: 'i-x' };
let signature = '';

function playerLabel() {
  const s = getState();
  const index = s.players.findIndex((p) => p.id === playerId);
  return index >= 0 ? displayName(s.players[index], index) : `Hráč ${playerId}`;
}

function empty(message) {
  $('#eval-empty').hidden = false;
  $('#eval-empty').innerHTML = message;
  for (const id of ['#eval-verdict', '#eval-media', '#eval-turn', '#eval-checks-card', '#eval-model']) $(id).hidden = true;
}

function checkItem({ status, label, detail }) {
  return `<li class="check-list__item is-${status}">
    <span class="check-list__icon">${icon(STATUS_ICON[status], 'icon--sm')}</span>
    <span><strong>${escapeHtml(label)}</strong><br><span class="small">${escapeHtml(detail)}</span></span>
  </li>`;
}

function hairText(hair) {
  if (!hair) return 'nezistené – hlava podľa predlohy';
  if (hair.coverage <= .05) return 'nenájdené (krátke vlasy alebo holá hlava)';
  return `${Math.round(hair.coverage * 100)} % hlavy, priemerne ${hair.meanThicknessMm} mm, najviac ${hair.maxThicknessMm} mm`;
}

function colorRow(label, color) {
  return color ? `<dt>${label}</dt><dd><span class="eval-swatch" style="--swatch:${escapeHtml(color)}"></span>${escapeHtml(color)}</dd>` : '';
}

/** Natočenie (yaw) v čase ako jednoduchý SVG graf. */
function chartSVG(timeline) {
  const W = 640, H = 220, padL = 44, padR = 12, padT = 12, padB = 28;
  const maxT = Math.max(1, ...timeline.map((p) => p.t));
  const x = (t) => padL + (t / maxT) * (W - padL - padR);
  const y = (deg) => padT + (1 - (Math.max(-70, Math.min(70, deg)) + 70) / 140) * (H - padT - padB);
  const line = timeline.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.yaw).toFixed(1)}`).join('');
  const grid = [-35, 0, 35].map((d) => `
    <line x1="${padL}" x2="${W - padR}" y1="${y(d)}" y2="${y(d)}" class="eval-chart__grid${d ? ' is-limit' : ''}"/>
    <text x="${padL - 8}" y="${y(d) + 4}" text-anchor="end" class="eval-chart__label">${d > 0 ? '+' : ''}${d}°</text>`).join('');
  return `<svg class="eval-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graf natočenia hlavy počas videa">
    ${grid}
    <text x="${W - padR}" y="${H - 8}" text-anchor="end" class="eval-chart__label">${(maxT / 1000).toFixed(1)} s</text>
    <text x="${padL}" y="${H - 8}" class="eval-chart__label">0 s</text>
    <path d="${line}" class="eval-chart__line"/>
  </svg>`;
}

function render(data) {
  const { report, player } = data;
  const when = new Date(data.createdAt).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' });
  $('#eval-player').textContent = `${playerLabel()} · pokus ${data.attempts} · ${when}`;
  $('#eval-empty').hidden = true;

  const verdict = $('#eval-verdict');
  verdict.hidden = false;
  verdict.className = `eval-verdict ${data.ok ? 'is-ok' : 'is-fail'}`;
  verdict.innerHTML = `
    <span class="eval-verdict__score"><strong>${report.score}</strong><span class="small">/ 100</span></span>
    <span class="eval-verdict__text">
      <strong>${data.ok ? 'Video sken je prijatý' : 'Video sken je zamietnutý'}</strong>
      <span>${escapeHtml(report.summary)}</span>
      <span class="small">${report.frames.used} snímok s tvárou · ${(report.frames.durationMs / 1000).toFixed(1)} s ·
        otočenie ${Math.round(report.coverage.min)}° až +${Math.round(report.coverage.max)}°</span>
    </span>
    ${data.ok ? '' : '<a class="btn btn--sm" href="hraci.html">Nový sken</a>'}`;

  $('#eval-media').hidden = false;
  const video = $('#eval-video');
  video.hidden = !data.videoUrl;
  if (data.videoUrl && video.getAttribute('src') !== data.videoUrl) video.src = data.videoUrl;
  const labels = { front: 'Spredu', left: 'Jedna strana', right: 'Druhá strana' };
  $('#eval-keyframes').innerHTML = Object.entries(labels).filter(([k]) => data.keyframes[k]).map(([k, label]) => `
    <figure><img src="${escapeHtml(data.keyframes[k])}" alt="Kľúčová snímka – ${label.toLowerCase()}" loading="lazy"><figcaption class="small">${label}</figcaption></figure>`).join('')
    || '<p class="small muted">Kľúčové snímky neprišli.</p>';

  $('#eval-turn').hidden = !report.timeline?.length;
  $('#eval-chart').innerHTML = report.timeline?.length ? chartSVG(report.timeline) : '';

  $('#eval-checks-card').hidden = false;
  $('#eval-checks').innerHTML = report.checks.map(checkItem).join('');

  const model = $('#eval-model');
  const body = $('#eval-model-body');
  model.hidden = false;
  if (!data.usedForModel) {
    body.innerHTML = '<p class="small">Z tohto pokusu sa model nevytvára. Po prijatom video skene sa tu objaví 3D odhad.</p>';
  } else if (data.model) {
    const r = data.model.report || {};
    body.innerHTML = `
      ${data.model.diffUrl ? `<div class="segmented" role="group" aria-label="Zobrazenie modelu">
        <button type="button" data-view="model" aria-pressed="${modelView === 'model'}">3D odhad</button>
        <button type="button" data-view="diff" aria-pressed="${modelView === 'diff'}">Zmeny oproti predlohe</button>
      </div>` : ''}
      <div class="eval-model__viewer"></div>
      <p class="eval-legend small" ${modelView === 'diff' ? '' : 'hidden'}>
        <span class="eval-legend__swatch is-forward"></span>vystúpené dopredu
        <span class="eval-legend__swatch is-back"></span>vtiahnuté dozadu
        <span class="eval-legend__swatch"></span>ako predloha · plná farba = 0,6 mm
      </p>
      <dl class="eval-facts">
        <dt>Metóda</dt><dd>triangulácia bodov z ${r.framesUsed ?? report.frames.used} snímok</dd>
        <dt>Priemerný posun tváre</dt><dd>${r.meanFaceDisplacementMm ?? '–'} mm</dd>
        <dt>Najväčší posun tváre</dt><dd>${r.maxDisplacementMm ?? '–'} mm (limit 1,2 mm)</dd>
        <dt>Súlad bodov</dt><dd>${(report.fusion.rms * 100).toFixed(1)} % výšky tváre</dd>
        <dt>Vlasy</dt><dd>${hairText(r.hair)}</dd>
        ${colorRow('Farba vlasov', r.hair?.hairColor)}${colorRow('Farba pleti', r.hair?.skinColor)}
      </dl>
      <a class="btn btn--sm btn--flat" href="${escapeHtml(data.model.stlUrl)}" download>Stiahnuť skúšobné STL</a>
      <p class="small muted">Experimentálny odhad: tvár je upravená podľa bodov z videa, uši a telo sú z predlohy.
        Vlasy sú odhad tvaru účesu zo siluet. Tvár figúrky má asi 18 mm, jemné zmeny ukáže prepínač Zmeny oproti predlohe.</p>`;
    currentModel = { ...data.model, scanVersion: player.scanVersion };
    showModel();
  } else if (player.status === 'error') {
    body.innerHTML = `<p class="note note--warn">${escapeHtml(player.error || 'Model sa nepodarilo pripraviť.')}</p>`;
  } else {
    body.innerHTML = '<p class="small"><span class="status status--generating">Generuje sa</span><br>Model z tohto videa sa práve počíta, zvyčajne to trvá pár sekúnd.</p>';
  }
}

let modelView = 'model';
let currentModel = null;

function showModel() {
  const body = $('#eval-model-body');
  const viewer = body.querySelector('.eval-model__viewer');
  if (!viewer || !currentModel) return;
  const diff = modelView === 'diff' && currentModel.diffUrl;
  viewer.innerHTML = modelPreview({ modelUrl: diff ? currentModel.diffUrl : currentModel.url, scanVersion: currentModel.scanVersion },
    diff ? `Zmeny oproti predlohe – ${playerLabel()}` : `3D odhad – ${playerLabel()}`, 300);
  wireModelErrors(viewer);
  body.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === modelView)));
  body.querySelector('.eval-legend').hidden = !diff;
}

$('#eval-model-body').addEventListener('click', (event) => {
  const button = event.target.closest('[data-view]');
  if (!button) return;
  modelView = button.dataset.view;
  showModel();
});

async function refresh() {
  if (!playerId) { empty('Chýba hráč. Otvor vyhodnotenie z karty hráča v kroku <a href="hraci.html">Hráči</a>.'); return; }
  if (api.USE_MOCK) { empty('Vyhodnotenie video skenu je dostupné iba so spusteným backendom.'); return; }
  try {
    const data = await api.getEvaluation(playerId);
    const next = JSON.stringify([data.id, data.player.status, !!data.model, data.player.scanVersion]);
    if (next !== signature) { signature = next; render(data); }
  } catch (err) {
    if (err.status === 404) {
      $('#eval-player').textContent = playerLabel();
      empty('Tento hráč ešte nemá video sken. Naskenuj ho mobilom cez QR kód a vyber <strong>Natočiť video</strong>.');
      signature = '';
    }
  }
}

refresh();
setInterval(refresh, 2000);
