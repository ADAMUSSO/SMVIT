// Figúrka v štýle bobblehead – generuje SVG podľa farby hráča a účesu.
// Použitie v HTML: <span data-pawn data-color="#CF3420" data-variant="1"></span>
// a potom mountPawns(). Alebo priamo pawnHTML({ color, variant }).

import { mix, escapeHtml } from '../utils.js';

const HAIR = [
  'M20 58 Q20 18 60 16 Q100 18 100 58 Q90 38 60 36 Q32 38 20 58 Z',
  'M22 54 Q26 22 60 20 Q94 22 98 54 Q82 36 60 36 Q38 36 22 54 Z M47 14 A13 13 0 1 1 73 14 A13 13 0 1 1 47 14 Z',
  'M22 60 Q20 18 60 17 Q100 18 98 60 Q88 40 60 38 Q32 40 22 60 Z',
  'M20 68 Q17 52 27 44 Q32 58 29 72 Z M100 68 Q103 52 93 44 Q88 58 91 72 Z'
];
const BACK_HAIR = [
  '',
  '',
  'M24 62 Q14 96 22 112 Q40 104 38 80 Z M96 62 Q106 96 98 112 Q80 104 82 80 Z',
  ''
];
const GLASSES = 'M35 63 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0 M63 63 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0 M57 62 L63 62';

export function pawnSVG({ color = '#CF3420', variant = 0, label = 'Figúrka hráča' } = {}) {
  const v = (((Number(variant) || 0) % 4) + 4) % 4;
  const dark = mix(color, 0, 0.38);
  const head = mix(color, 255, 0.8);
  const back = BACK_HAIR[v] ? `<path d="${BACK_HAIR[v]}" fill="${dark}" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>` : '';
  const glasses = v === 3 ? `<path d="${GLASSES}" fill="none" stroke="#16161D" stroke-width="3" stroke-linecap="round"/>` : '';

  return `<svg viewBox="0 0 120 160" role="img" aria-label="${escapeHtml(label)}">
  <ellipse cx="60" cy="151" rx="46" ry="7" fill="#16161D" opacity=".18"/>
  <path d="M20 148 Q20 131 37 127 L45 104 Q60 97 75 104 L83 127 Q100 131 100 148 Z" fill="${color}" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>
  <path d="M75 104 L83 127 Q100 131 100 148 L86 148 Q87 133 74 127 L68 104 Z" fill="#16161D" opacity=".2"/>
  <path d="M34 138 Q60 132 86 138" fill="none" stroke="#16161D" stroke-width="2" stroke-linecap="round" opacity=".35"/>
  <path d="M38 124 Q44 118 47 108" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <ellipse cx="60" cy="104" rx="17" ry="6" fill="${dark}" stroke="#16161D" stroke-width="3"/>
  ${back}
  <circle cx="60" cy="60" r="42" fill="${head}" stroke="#16161D" stroke-width="3"/>
  <path d="M66 19.5 A41 41 0 0 1 66 100.5 A30 41 0 0 0 66 19.5 Z" fill="#16161D" opacity=".13"/>
  <path d="${HAIR[v]}" fill="${dark}" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="40" cy="34" rx="10" ry="5.5" transform="rotate(-35 40 34)" fill="#fff" opacity=".7"/>
  <circle cx="38" cy="76" r="6" fill="${color}" opacity=".45"/>
  <circle cx="82" cy="76" r="6" fill="${color}" opacity=".45"/>
  <circle cx="46" cy="63" r="4.5" fill="#16161D"/>
  <circle cx="74" cy="63" r="4.5" fill="#16161D"/>
  ${glasses}
  <path d="M48 80 Q60 90 72 80" fill="none" stroke="#16161D" stroke-width="3" stroke-linecap="round"/>
</svg>`;
}

/** Celá figúrka ako HTML element s triedou .pawn (veľkosť cez --pawn-size). */
export function pawnHTML(opts = {}) {
  const size = opts.size ? ` style="--pawn-size:${opts.size}px"` : '';
  return `<span class="pawn"${size}>${pawnSVG(opts)}</span>`;
}

/** Silueta figúrky pre hráča, ktorý ešte nie je naskenovaný. */
export function silhouetteSVG(color = '#FFFFFF') {
  return `<svg class="silhouette" viewBox="0 0 120 160" aria-hidden="true">
  <path d="M20 148 Q20 131 37 127 L45 104 Q60 97 75 104 L83 127 Q100 131 100 148 Z" fill="${color}" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="60" cy="60" r="40" fill="#fff" stroke="#16161D" stroke-width="3" stroke-dasharray="7 6"/>
  <path d="M44 52h7l4-6h10l4 6h7v22H44z" fill="none" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="60" cy="63" r="6" fill="none" stroke="#16161D" stroke-width="3"/>
</svg>`;
}

/** Nájde všetky [data-pawn] elementy a vykreslí do nich figúrku. */
export function mountPawns(root = document) {
  root.querySelectorAll('[data-pawn]').forEach((el) => {
    el.classList.add('pawn');
    el.innerHTML = pawnSVG({
      color: el.dataset.color,
      variant: el.dataset.variant,
      label: el.dataset.label || 'Figúrka hráča'
    });
  });
}
