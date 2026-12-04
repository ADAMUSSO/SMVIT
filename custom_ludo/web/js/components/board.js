// Hracia doska Ludo 15 × 15 polí.
// renderBoard(el, { colors: [vľavo hore, vpravo hore, vpravo dole, vľavo dole], names, base, round, tokens })

import { radialBoard } from './radial-board.js';
import { textOn, luminance, escapeHtml } from '../utils.js';

const HOMES = [
  { row: '1 / 7', col: '1 / 7' },     // vľavo hore
  { row: '1 / 7', col: '10 / 16' },   // vpravo hore
  { row: '10 / 16', col: '10 / 16' }, // vpravo dole
  { row: '10 / 16', col: '1 / 7' }    // vľavo dole
];

// Bezpečné polia s hviezdičkou
const SAFE = new Set(['2-6', '6-12', '12-8', '8-2']);
// Ukážkové figúrky na hracej dráhe (index domčeka)
const TOKENS = { '6-3': 0, '3-8': 1, '8-11': 2, '11-6': 3 };

const STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';

/** Farba políčka: domáca rovinka a štartové pole majú farbu hráča. */
function cellColor(r, c, colors) {
  const [tl, tr, br, bl] = colors;
  if ((r === 7 && c >= 1 && c <= 5) || (r === 6 && c === 1)) return tl;
  if ((c === 7 && r >= 1 && r <= 5) || (r === 1 && c === 8)) return tr;
  if ((r === 7 && c >= 9 && c <= 13) || (r === 8 && c === 13)) return br;
  if ((c === 7 && r >= 9 && r <= 13) || (r === 13 && c === 6)) return bl;
  return null;
}

export function renderBoard(el, { colors, names = [], base = '#FFFFFF', round = false, tokens = false, label } = {}) {
  const line = luminance(base) < 0.45 ? '#6A6A78' : '#16161D';
  el.classList.add('board');
  el.classList.toggle('board--round', round);
  el.style.setProperty('--board-base', base);
  el.style.setProperty('--board-line', line);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', label || `Hracia doska Ludo, štartovacie polia: ${names.filter(Boolean).join(', ')}`);

  const radial = colors.length > 4;
  el.classList.toggle('board--radial', radial);
  if (radial) {
    el.setAttribute('aria-label', label || `Hracia doska Ludo pre ${colors.length} hráčov, štartovacie polia: ${names.filter(Boolean).join(', ')}`);
    el.innerHTML = radialBoard({ colors, names, base, line, round });
    return el;
  }

  const homes = HOMES.map((h, i) => {
    const color = colors[i];
    const spots = [0, 1, 2, 3]
      .map((k) => `<span class="board__spot${tokens && k !== 3 ? ' board__spot--filled' : ''}"></span>`)
      .join('');
    return `<div class="board__home" style="grid-row:${h.row};grid-column:${h.col};--home-c:${color};--home-fg:${textOn(color)}">
      <span class="board__name">${escapeHtml(names[i] || '')}</span>
      <div class="board__yard">${spots}</div>
    </div>`;
  }).join('');

  const [tl, tr, br, bl] = colors;
  const center = `<div class="board__center" style="background:conic-gradient(from -45deg, ${tr} 0 90deg, ${br} 90deg 180deg, ${bl} 180deg 270deg, ${tl} 270deg 360deg)"></div>`;

  // 72 políčok hracej dráhy v poradí riadkov – grid ich sám umiestni okolo domčekov a stredu.
  let cells = '';
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inHome = (r < 6 || r > 8) && (c < 6 || c > 8);
      const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (inHome || inCenter) continue;
      const key = `${r}-${c}`;
      const color = cellColor(r, c, colors);
      const tokenHome = tokens ? TOKENS[key] : undefined;
      let inner = '';
      if (tokenHome !== undefined) inner = `<span class="board__token" style="--token:${colors[tokenHome]}"></span>`;
      else if (SAFE.has(key)) inner = STAR;
      cells += `<div class="board__cell"${color ? ` style="--cell:${color}"` : ''}>${inner}</div>`;
    }
  }

  el.innerHTML = homes + center + cells;
  return el;
}
