// Krok 2 – doska: farba podkladu, tvar polí, mená štartovacích domčekov.

import { renderBoard } from '../components/board.js';
import {
  getState, subscribe, updateDesign, boardColors, boardNames, displayName
} from '../store.js';
import { $, escapeHtml, colorLabel } from '../utils.js';

const BASES = [
  { hex: '#FFFFFF', label: 'Biela' },
  { hex: '#2A2A33', label: 'Antracit' },
  { hex: '#EADFC8', label: 'Piesková' },
  { hex: '#CFEBDD', label: 'Mätová' }
];
const WHERE = ['vľavo hore', 'vpravo hore', 'vpravo dole', 'vľavo dole'];
const MAX_NAME = 14;

const boardEl = $('#board');
const baseWrap = $('#base-options');
const shapeWrap = $('#shape');
const namesWrap = $('#names');

function renderBoardPreview() {
  const s = getState();
  renderBoard(boardEl, {
    colors: boardColors(s),
    names: boardNames(s),
    base: s.board.base,
    round: s.board.round
  });
}

function renderOptions() {
  const s = getState();
  baseWrap.innerHTML = BASES.map((b) => `
    <button type="button" class="base-option" data-base="${b.hex}" aria-pressed="${s.board.base === b.hex}">
      <span class="base-option__chip" style="--swatch:${b.hex}"></span>${b.label}
    </button>`).join('');

  shapeWrap.querySelectorAll('[data-round]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String((btn.dataset.round === 'true') === s.board.round));
  });
}

function renderNames() {
  const s = getState();
  const colors = boardColors(s);
  const names = boardNames(s);
  namesWrap.innerHTML = colors.map((c, i) => {
    const playerName = s.players[i] ? displayName(s.players[i], i) : '';
    return `
    <label class="field">
      <span class="field__row">
        <span style="display:flex;align-items:center;gap:8px"><span class="dot" style="--c:${c}"></span>${colorLabel(c).replace(/á$/, 'ý')} domček · ${colors.length === 4 ? WHERE[i] : `hráč ${i + 1}`}</span>
        <span class="field__hint" data-count="${i}">${names[i].length}/${MAX_NAME}</span>
      </span>
      <input class="input name-input" style="--c:${c}" type="text" data-index="${i}" maxlength="${MAX_NAME}"
             value="${escapeHtml(names[i])}" placeholder="${escapeHtml(playerName || 'napr. Babkin domček')}">
    </label>`;
  }).join('');
}

baseWrap.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-base]');
  if (!btn) return;
  updateDesign((s) => { s.board.base = btn.dataset.base; });
});

shapeWrap.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-round]');
  if (!btn) return;
  updateDesign((s) => { s.board.round = btn.dataset.round === 'true'; });
});

namesWrap.addEventListener('input', (e) => {
  const input = e.target.closest('[data-index]');
  if (!input) return;
  const i = Number(input.dataset.index);
  const value = input.value.slice(0, MAX_NAME);
  updateDesign((s) => {
    s.board.names = s.board.names || [null, null, null, null];
    s.board.names[i] = value;
  });
  $(`[data-count="${i}"]`, namesWrap).textContent = `${value.length}/${MAX_NAME}`;
});

$('#from-players').addEventListener('click', () => {
  updateDesign((s) => { s.board.names = s.players.map(() => null); });
  renderNames();
});

const playersSignature = (s) => JSON.stringify(s.players.map(({ id, color, name }) => [id, color, name]));
let lastPlayers = playersSignature(getState());
subscribe((s) => {
  renderBoardPreview();
  renderOptions();
  const next = playersSignature(s);
  if (next !== lastPlayers || !namesWrap.contains(document.activeElement)) renderNames();
  lastPlayers = next;
});

renderBoardPreview();
renderOptions();
renderNames();
