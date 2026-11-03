// Figúrka v štýle bobblehead – generuje SVG podľa farby hráča a účesu.
// Vyzerá ako vytlačená na 3D tlačiarni: celá z jedného filamentu (farba hráča),
// s tieňovaním, viditeľnými vrstvami tlače a tvárou ako reliéf (nie nakreslený smajlík).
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
const BASE = 'M20 148 Q20 131 37 127 L45 104 Q60 97 75 104 L83 127 Q100 131 100 148 Z';

let uid = 0;

export function pawnSVG({ color = '#CF3420', variant = 0, label = 'Figúrka hráča' } = {}) {
  const v = (((Number(variant) || 0) % 4) + 4) % 4;
  const id = `pw${++uid}`;
  const light = mix(color, 255, 0.45);
  const mid = mix(color, 255, 0.12);
  const dark = mix(color, 0, 0.35);
  const deep = mix(color, 0, 0.55);
  const layers = `fill="url(#${id}-layers)"`;
  const back = BACK_HAIR[v]
    ? `<path d="${BACK_HAIR[v]}" fill="url(#${id}-hair)" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>`
    : '';
  const glasses = v === 3
    ? `<path d="${GLASSES}" fill="none" stroke="${deep}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="${GLASSES}" fill="none" stroke="${light}" stroke-width="1.2" stroke-linecap="round" transform="translate(-.8 -1)" opacity=".8"/>`
    : '';

  return `<svg viewBox="0 0 120 160" role="img" aria-label="${escapeHtml(label)}">
  <defs>
    <radialGradient id="${id}-head" cx=".36" cy=".3" r=".75">
      <stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
    </radialGradient>
    <linearGradient id="${id}-base" x1="0" x2="1">
      <stop offset="0" stop-color="${light}"/><stop offset=".35" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/>
    </linearGradient>
    <radialGradient id="${id}-hair" cx=".35" cy=".2" r=".9">
      <stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/>
    </radialGradient>
    <radialGradient id="${id}-socket"><stop offset="0" stop-color="${deep}" stop-opacity=".55"/><stop offset="1" stop-color="${deep}" stop-opacity="0"/></radialGradient>
    <pattern id="${id}-layers" width="4" height="2.6" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="#16161D" opacity=".13"/>
      <rect y="1" width="4" height=".5" fill="#fff" opacity=".12"/>
    </pattern>
  </defs>
  <ellipse cx="60" cy="151" rx="46" ry="7" fill="#16161D" opacity=".18"/>
  <path d="${BASE}" fill="url(#${id}-base)" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>
  <path d="${BASE}" ${layers}/>
  <ellipse cx="60" cy="104" rx="17" ry="6" fill="${dark}" stroke="#16161D" stroke-width="3"/>
  ${back}
  <circle cx="60" cy="60" r="42" fill="url(#${id}-head)" stroke="#16161D" stroke-width="3"/>
  <ellipse cx="46" cy="64" rx="10" ry="7" fill="url(#${id}-socket)"/>
  <ellipse cx="74" cy="64" rx="10" ry="7" fill="url(#${id}-socket)"/>
  <path d="M37 57 Q46 52 54 56 M66 56 Q74 52 83 57" fill="none" stroke="${light}" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>
  <path d="M60 60 L56 74 Q60 77 64 74" fill="none" stroke="${deep}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
  <path d="M59 61 L55.5 73" stroke="${light}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
  <path d="M49 82 Q60 89 71 82" fill="none" stroke="${deep}" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>
  <path d="M51 85.5 Q60 90 69 85.5" fill="none" stroke="${light}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
  <path d="M20 60 Q22 82 40 96" fill="none" stroke="${light}" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  <path d="${HAIR[v]}" fill="url(#${id}-hair)" stroke="#16161D" stroke-width="3" stroke-linejoin="round"/>
  ${glasses}
  <circle cx="60" cy="60" r="40.5" ${layers}/>
  <ellipse cx="41" cy="33" rx="9" ry="4.5" transform="rotate(-35 41 33)" fill="#fff" opacity=".55"/>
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
