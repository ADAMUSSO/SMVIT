// Krok 1 – hráči: mená, farby, sken cez QR, stav generovania 3D hlavy.

import { pawnHTML, silhouetteSVG } from '../components/pawn.js';
import { catalog, catalogVariant, figureFor } from '../catalog.js';
import { modelPreview, wireModelErrors } from '../components/model-preview.js';
import { renderQR } from '../components/qr.js';
import {
  getState, subscribe, updateDesign, displayName, doneCount, figureReady, playersWord
} from '../store.js';
import * as api from '../api.js';
import {
  $, PALETTE, MIN_PLAYERS, MAX_PLAYERS, tint, textOn, escapeHtml, icon, formatPrice
} from '../utils.js';
import { EXTRA_PLAYER_PRICE, MODELING_PRICE, setPrice } from '../pricing.js';

const figureMode = $('#figure-mode');
const grid = $('#players');
const panel = $('#scan-panel');
const summaryList = $('#summary-list');
const summaryCount = $('#summary-count');
const overallText = $('#overall-text');
const segments = $('#segments');

let selectedId = null;
const tokens = new Map();     // playerId → { token, url, expiresAt }
const progress = new Map();   // playerId → 0–100
let countdownTimer = null;

/* --- Počet hráčov z úvodnej stránky (?players=6) --------------------- */
const wanted = Number(new URLSearchParams(location.search).get('players'));
if (wanted > getState().players.length && wanted <= MAX_PLAYERS) {
  updateDesign((s) => {
    while (s.players.length < wanted) s.players.push(newPlayer(s));
  });
}

function newPlayer(s) {
  const free = PALETTE.find((c) => !s.players.some((p) => p.color === c.hex));
  return {
    id: Math.max(0, ...s.players.map((p) => p.id)) + 1,
    name: '',
    color: free ? free.hex : '#75757F',
    variant: s.players.length % 4,
    status: 'waiting',
    genStartedAt: null
  };
}

/* --- Šablóny ---------------------------------------------------------- */

/** Cesta figúrky: sken → 3D model → 3D tlač (tlačí sa až po schválení a objednávke). */
function makeStepsHTML(status) {
  const steps = [
    ['i-camera', 'Sken'],
    ['i-cube', '3D model'],
    ['i-printer3d', '3D tlač']
  ];
  const state = {
    waiting: ['active', '', ''],
    generating: ['done', 'active', ''],
    error: ['done', 'error', ''],
    done: ['done', 'done', 'next']
  }[status] || ['active', '', ''];
  return `<ol class="make-steps" aria-label="Postup výroby figúrky">${steps.map(([ic, label], k) => `
    <li class="make-steps__item${state[k] ? ` is-${state[k]}` : ''}">${icon(state[k] === 'done' ? 'i-check' : ic, 'icon--sm')}<span>${label}</span></li>`).join('')}
  </ol>`;
}

const isEstimate = (p) => p.modelKind === 'landmark' || p.modelKind === 'video';

/** Odkaz na vyhodnotenie posledného video skenu (aj zamietnutého). */
function evaluationHTML(p) {
  if (!p.evaluation) return '';
  return `<a class="btn btn--sm btn--flat" href="vyhodnotenie.html?player=${p.id}">${p.evaluation.ok ? 'Vyhodnotenie skenu' : 'Prečo bol sken zamietnutý'}</a>`;
}

function stateHTML(p, name) {
  switch (p.status) {
    case 'scan_received':
      return `
        <span class="status status--waiting">3D sken prijatý</span>
        <span class="small">Sken je uložený. Napasovanie hlavy na figúrku ešte nie je pripravené.</span>
        <div class="btn-pair">
          ${p.scanUrl ? `<a class="btn btn--sm btn--flat" href="${escapeHtml(p.scanUrl)}" download>Stiahnuť sken</a>` : ''}
          <button type="button" class="btn btn--sm btn--flat" data-action="rescan">Nový sken</button>
        </div>`;
    case 'generating': {
      const v = Math.round(progress.get(p.id) ?? 0);
      return `
        <span class="status status--generating">Generuje sa 3D hlava</span>
        <div class="progress" role="progressbar" aria-label="Priebeh generovania – ${escapeHtml(name)}"
             aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" style="--value:${v}%;--bar:${p.color}">
          <div class="progress__bar"></div>
        </div>
        <span class="small">Z tvojich záberov vzniká 3D model hlavy pre tlačiareň. Zvyčajne to trvá asi minútu – medzitým môžeš skenovať ďalších.</span>
        ${evaluationHTML(p)}`;
    }
    case 'error':
      return `
        <span class="status status--error">Model sa nepodarilo pripraviť</span>
        <span class="small">${escapeHtml(p.error || 'Spracovanie zlyhalo. Skús ho zopakovať alebo nasnímaj nové zábery.')}</span>
        <div class="btn-pair"><button type="button" class="btn" data-action="retry">Skúsiť znova</button>
          <button type="button" class="btn btn--flat" data-action="rescan">Nový sken</button></div>
        ${evaluationHTML(p)}`;
    case 'done':
      return `
        <span class="status status--done">${isEstimate(p) ? '3D odhad je pripravený' : p.modelKind === 'mock' ? 'Ukážkový model' : '3D model je pripravený na tlač'}</span>
        <div class="btn-pair">
          <a class="btn btn--sm btn--flat" href="nahlad.html">3D náhľad</a>
          <button type="button" class="btn btn--sm btn--flat" data-action="rescan">Nový sken</button>
        </div>
        ${evaluationHTML(p)}`;
    default:
      return `
        <span class="status status--waiting">Čaká na sken</span>
        <button type="button" class="btn btn--primary btn--flat" data-action="scan">${icon('i-qr')} Naskenovať mobilom</button>
        ${p.evaluation && !p.evaluation.ok ? `<span class="small">Posledný video pokus bol zamietnutý.</span>${evaluationHTML(p)}` : ''}`;
  }
}

function catalogFields(player) {
  if (!catalog.length) return '<p class="note note--warn">Katalóg sa nepodarilo načítať. Obnov stránku.</p>';
  const variant = catalogVariant(player.catalogId);
  const character = catalog.find((item) => item.id === variant?.character);
  const option = (value, label, selected) =>
    `<option value="${escapeHtml(value)}"${selected ? ' selected' : ''}>${escapeHtml(label)}</option>`;
  return `<div class="catalog-fields">
    <label class="field">Postava
      <select class="input" data-action="character">
        ${option('', 'Vyber postavu', !character)}
        ${catalog.map((item) => option(item.id, item.name, item === character)).join('')}
      </select>
    </label>
    ${character ? `<label class="field">Účes
      <select class="input" data-action="hair">
        ${character.variants.filter((item) => !item.glasses).map((item) => option(item.hair, item.hair, item.hair === variant.hair)).join('')}
      </select>
    </label>
    <label class="check">
      <input type="checkbox" data-action="glasses"${variant.glasses ? ' checked' : ''}> Okuliare
    </label>` : ''}
  </div>`;
}

function cardHTML(p, i, s) {
  const name = displayName(p, i);
  const fromCatalog = s.figureMode === 'catalog';
  const figure = figureFor(p, s.figureMode);
  const image = fromCatalog && figure.modelUrl
    ? `<div class="catalog-preview">${modelPreview(figure, figure.figureName, 112, 16)}</div>`
    : figure.status === 'done'
      ? pawnHTML({ color: p.color, variant: p.variant, label: `3D figúrka – ${name}` })
      : silhouetteSVG(p.color);
  const canRemove = s.players.length > MIN_PLAYERS;
  const swatches = PALETTE.map((c) => {
    const mine = c.hex === p.color;
    const taken = !mine && s.players.some((o) => o.color === c.hex);
    return `<button type="button" class="swatch" style="--swatch:${c.hex}" aria-label="${c.label}"
      aria-pressed="${mine}" ${taken ? 'disabled' : ''} data-action="color" data-color="${c.hex}"></button>`;
  }).join('');

  return `
  <article class="player-card${p.id === selectedId ? ' is-selected' : ''}" data-id="${p.id}"
           style="--c:${p.color};--c-fg:${textOn(p.color)};--tint:${tint(p.color, 0.72)}">
    <div class="player-card__top">
      <span class="player-card__badge">Hráč ${i + 1}</span>
      ${canRemove ? `<button type="button" class="icon-btn player-card__remove" data-action="remove" aria-label="Odstrániť hráča ${escapeHtml(name)}">${icon('i-x', 'icon--sm')}</button>` : ''}
      ${image}
    </div>
    <div class="player-card__body">
      <label class="field">Meno hráča
        <input class="input" type="text" data-action="name" value="${escapeHtml(p.name)}"
               placeholder="napr. Babka" maxlength="18" autocomplete="off">
      </label>
      <div class="field">
        <span>Farba</span>
        <div class="swatches" role="group" aria-label="Farba hráča ${escapeHtml(name)}">${swatches}</div>
      </div>
      ${fromCatalog ? catalogFields(p) : `${makeStepsHTML(p.status)}
      <div class="player-card__state">${stateHTML(p, name)}</div>`}
    </div>
  </article>`;
}

/* --- Vykreslenie ------------------------------------------------------ */

function renderCards() {
  const s = getState();
  // zachovať focus pri prekreslení (napr. počas písania mena)
  const active = document.activeElement;
  const focusCard = active?.closest?.('.player-card')?.dataset.id;
  const focusAction = active?.dataset?.action;
  const focusColor = active?.dataset?.color;
  const caret = active?.selectionStart;

  grid.hidden = !s.figureMode;
  if (grid.hidden) return;
  grid.innerHTML = s.players.map((p, i) => cardHTML(p, i, s)).join('') +
    (s.players.length < MAX_PLAYERS ? `
    <button type="button" class="add-card" data-action="add">
      <span class="add-card__plus">${icon('i-plus', 'icon--lg')}</span>
      <strong>Pridať hráča</strong>
      <span class="small">ďalšie 4 figúrky · +${formatPrice(EXTRA_PLAYER_PRICE)}</span>
    </button>` : '');

  wireModelErrors(grid);
  if (focusCard && focusAction) {
    const sel = `.player-card[data-id="${focusCard}"] [data-action="${focusAction}"]${focusColor ? `[data-color="${focusColor}"]` : ''}`;
    const el = grid.querySelector(sel);
    if (el) {
      el.focus();
      if (caret !== undefined && caret !== null && 'setSelectionRange' in el) el.setSelectionRange(caret, caret);
    }
  }
}

function renderOverall() {
  const s = getState();
  const fromCatalog = s.figureMode === 'catalog';
  figureMode.querySelectorAll('input').forEach((input) => { input.checked = input.value === s.figureMode; });
  $('#scan-intro').hidden = s.figureMode !== 'scan';
  $('#scan-tip').hidden = s.figureMode !== 'scan';
  $('.overall').hidden = !s.figureMode;
  $('#continue-board').hidden = !s.figureMode;
  overallText.textContent = `${doneCount(s)} z ${s.players.length} ${fromCatalog ? 'figúrok vybraných' : 'modelov pripravených na tlač'}`;
  segments.innerHTML = s.players
    .map((p) => `<span style="--seg:${figureReady(p, s) ? p.color : 'var(--paper)'}"></span>`)
    .join('');
}

function renderSummary() {
  const s = getState();
  const short = { waiting: 'čaká na sken', scan_received: '3D sken prijatý', generating: 'vzniká 3D model', error: 'chyba', done: 'model pripravený' };
  summaryList.innerHTML = s.players.map((p, i) => `
    <li>
      <span class="summary__who"><span class="dot" style="--c:${p.color}"></span><span>${escapeHtml(displayName(p, i))}</span></span>
      <span class="small muted">${s.figureMode === 'catalog' ? (catalogVariant(p.catalogId)?.name ?? 'vyber figúrku') : (s.figureMode === 'scan' ? short[p.status] : '')}</span>
    </li>`).join('');
  summaryCount.textContent = `${s.players.length} ${playersWord(s.players.length)}`;
  const scanPrice = formatPrice(setPrice(s.players.length, 'scan'));
  const catalogPrice = formatPrice(setPrice(s.players.length, 'catalog'));
  $('#mode-scan-price').textContent = scanPrice;
  $('#mode-catalog-price').textContent = catalogPrice;
  $('#summary-price-label').textContent = s.figureMode ? 'Cena sady' : 'Cena sady od';
  $('#summary-price').textContent = s.figureMode === 'scan' ? scanPrice : catalogPrice;
  const modeling = $('#summary-modeling');
  modeling.hidden = s.figureMode !== 'scan';
  modeling.textContent = `V cene je aj príprava 3D modelov z tvojich skenov (${formatPrice(MODELING_PRICE)}).`;
}

async function renderPanel() {
  const s = getState();
  clearInterval(countdownTimer);
  panel.hidden = s.figureMode !== 'scan';
  if (panel.hidden) return;
  if (!s.players.some((p) => p.id === selectedId)) {
    selectedId = (s.players.find((p) => p.status === 'waiting') || s.players[0]).id;
  }
  const i = s.players.findIndex((p) => p.id === selectedId);
  const p = s.players[i];
  const name = displayName(p, i);
  panel.style.setProperty('--c', p.color);
  panel.style.setProperty('--fg', textOn(p.color));
  $('#panel-num', panel).textContent = i + 1;
  $('#panel-name', panel).textContent = name;

  const body = $('#panel-body', panel);
  if (p.status !== 'waiting') {
    const messages = {
      scan_received: '3D sken je bezpečne uložený pri tomto hráčovi. Na hotovú figúrku ešte treba doplniť a napasovať geometriu hlavy.',
      generating: `Sken máme. 3D hlava pre ${escapeHtml(name)} sa práve generuje – o chvíľu ju uvidíš na karte.`,
      error: 'Model sa nepodarilo pripraviť. Na karte môžeš zopakovať spracovanie alebo nasnímať nové zábery.',
      done: isEstimate(p)
        ? 'Experimentálny 3D odhad je pripravený. V kroku Náhľad si zväčši model a skontroluj tvár. Podobnosť zatiaľ treba overiť.'
        : p.modelKind === 'mock'
          ? 'Toto je ukážkový model. Na overenie vlastnej tváre použi fotografický režim.'
          : '3D model je pripravený na tlač. Ak sa ti nepáči, stlač na karte „Nový sken“ a naskenuj sa znova.'
    };
    body.innerHTML = `<p>${messages[p.status]}</p>`;
    return;
  }

  let t = tokens.get(p.id);
  if (!t || t.expiresAt < Date.now()) {
    try {
      t = await api.createScanToken(p.id);
    } catch (err) {
      if (panel.hidden || selectedId !== p.id) return;
      body.innerHTML = `<p class="note note--warn">QR kód sa nepodarilo vytvoriť: ${escapeHtml(err.message)}</p>
        <button type="button" class="btn btn--sm" data-action="new-code">Skúsiť znova</button>`;
      return;
    }
    tokens.set(p.id, t);
  }

  if (panel.hidden || selectedId !== p.id) return;
  const qrInner = '<span class="qr" id="qr"></span>';
  body.innerHTML = `
    ${api.USE_MOCK
      ? `<button type="button" class="qr-box" data-action="simulate" aria-label="QR kód – v ukážke klik nasimuluje sken">${qrInner}</button>`
      : `<div class="qr-box">${qrInner}</div>`}
    ${api.USE_MOCK ? '<p class="mock-hint">Ukážka bez servera: klik na QR kód nasimuluje dokončený sken.</p>' : ''}
    <ol class="num-list">
      <li><span class="num-list__n">1</span>Otvor fotoaparát v mobile</li>
      <li><span class="num-list__n">2</span>Namier na QR kód a otvor odkaz</li>
      <li><span class="num-list__n">3</span>Natoč video otočenia hlavy (alebo 3 fotky)</li>
    </ol>
    <div class="qr-meta">
      <span id="qr-timer">Kód platí ešte <strong>30:00</strong></span>
      <button type="button" class="btn btn--sm btn--flat" data-action="new-code">Nový kód</button>
    </div>
    <p class="note">Mobil a tento počítač musia byť v rovnakej Wi-Fi sieti.
      <a href="${t.url}" target="_blank" rel="noopener">Otvoriť sken tu</a></p>`;

  renderQR($('#qr', body), t.url);

  const tick = () => {
    const left = Math.max(0, t.expiresAt - Date.now());
    const mm = String(Math.floor(left / 60000)).padStart(2, '0');
    const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
    const timer = $('#qr-timer', body);
    if (!timer) return;
    timer.innerHTML = left > 0 ? `Kód platí ešte <strong>${mm}:${ss}</strong>` : '<strong>Kód vypršal</strong> – vygeneruj nový.';
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

function renderAll() {
  renderCards();
  renderOverall();
  renderSummary();
  renderPanel();
}

/* --- Udalosti --------------------------------------------------------- */

function alertLine(card, message) {
  const box = card.querySelector('.player-card__state');
  if (!box) return;
  box.querySelector('.note')?.remove();
  box.insertAdjacentHTML('beforeend', `<p class="note note--warn small">${escapeHtml(message)}</p>`);
}

function select(id) {
  if (selectedId === id) return;
  selectedId = id;
  grid.querySelectorAll('.player-card').forEach((c) => c.classList.toggle('is-selected', Number(c.dataset.id) === id));
  renderPanel();
}

grid.addEventListener('click', async (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (action === 'add') {
    let newId;
    updateDesign((s) => { const np = newPlayer(s); newId = np.id; s.players.push(np); });
    selectedId = newId;
    renderAll();
    grid.querySelector(`.player-card[data-id="${newId}"] [data-action="name"]`)?.focus();
    return;
  }

  const card = target.closest('.player-card');
  if (!card) return;
  const id = Number(card.dataset.id);

  switch (action) {
    case 'scan':
      select(id);
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      break;
    case 'color':
      updateDesign((s) => { s.players.find((p) => p.id === id).color = target.dataset.color; });
      api.updatePlayer(id);
      break;
    case 'retry':
      try { await api.retryGeneration(id); } catch (err) { alertLine(card, err.message); }
      break;
    case 'rescan':
      tokens.delete(id);
      updateDesign((s) => {
        const p = s.players.find((x) => x.id === id);
        p.status = 'waiting';
        p.genStartedAt = null;
        p.rescanFrom = p.scanVersion ?? 0;   // starý výsledok zo servera ignorovať, kým nepríde nový sken
      });
      selectedId = id;
      renderPanel();
      break;
    case 'remove':
      updateDesign((s) => {
        const index = s.players.findIndex((p) => p.id === id);
        s.players.splice(index, 1);
        s.board.names?.splice(index, 1);
      });
      break;
    default:
      break;
  }
});

figureMode.addEventListener('change', (event) => {
  updateDesign((s) => { s.figureMode = event.target.value; });
});

grid.addEventListener('change', (event) => {
  const input = event.target;
  const action = input.dataset.action;
  if (!['character', 'hair', 'glasses'].includes(action)) return;
  const id = Number(input.closest('.player-card').dataset.id);
  updateDesign((s) => {
    const player = s.players.find((item) => item.id === id);
    const current = catalogVariant(player.catalogId);
    if (action === 'character') {
      player.catalogId = catalog.find((item) => item.id === input.value)?.variants[0].id ?? null;
      return;
    }
    const character = catalog.find((item) => item.id === current?.character);
    if (!character) return;
    const hair = action === 'hair' ? input.value : current.hair;
    const glasses = action === 'glasses' ? input.checked : current.glasses;
    player.catalogId = character.variants.find((item) => item.hair === hair && item.glasses === glasses)?.id ?? null;
  });
});

grid.addEventListener('input', (e) => {
  if (e.target.dataset.action !== 'name') return;
  const id = Number(e.target.closest('.player-card').dataset.id);
  updateDesign((s) => { s.players.find((p) => p.id === id).name = e.target.value; });
  api.updatePlayer(id);
});

grid.addEventListener('focusin', (e) => {
  const card = e.target.closest('.player-card');
  if (card) select(Number(card.dataset.id));
});

panel.addEventListener('click', async (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  if (target.dataset.action === 'new-code') {
    tokens.delete(selectedId);
    renderPanel();
  }
  if (target.dataset.action === 'simulate') {
    const t = tokens.get(selectedId);
    if (t) await api.finishScan(t.token);
  }
});

/* --- Pravidelné zisťovanie stavu (každé 2 s) -------------------------- */
async function poll() {
  if (getState().figureMode !== 'scan') return;
  // S backendom sa pýtame aj na hráčov, ktorí čakajú na sken – sken príde z mobilu.
  const watched = getState().players.filter((p) => (api.USE_MOCK ? p.status === 'generating' : p.status !== 'done'));
  for (const p of watched) {
    if (getState().figureMode !== 'scan') return;
    const res = await api.getPlayerStatus(p);
    progress.set(p.id, res.progress ?? 0);
    const bar = grid.querySelector(`.player-card[data-id="${p.id}"] .progress`);
    if (bar && res.status === 'generating') {
      bar.style.setProperty('--value', `${Math.round(res.progress)}%`);
      bar.setAttribute('aria-valuenow', Math.round(res.progress));
    }
  }
}
setInterval(poll, 2000);
poll();

/* --- Štart ------------------------------------------------------------ */
const cardSignature = (s) => JSON.stringify([s.figureMode, s.players.map((p) => [
  p.id, p.color, s.figureMode === 'catalog' ? p.catalogId : [p.status, p.modelKind, p.evaluation?.id]
])]);
let lastSignature = cardSignature(getState());
subscribe((s) => {
  // prekresliť karty len pri zmene, ktorá nie je písanie mena (to rieši 'input')
  const sig = cardSignature(s);
  if (sig !== lastSignature) { lastSignature = sig; renderCards(); renderPanel(); }
  renderOverall();
  renderSummary();
  const sel = s.players.findIndex((p) => p.id === selectedId);
  if (sel >= 0) $('#panel-name', panel).textContent = displayName(s.players[sel], sel);
});

renderAll();
