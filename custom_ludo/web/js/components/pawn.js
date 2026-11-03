// Figúrka hráča – render skutočného 3D modelu (3D-model-gpt/clovece_komplet.blend) v 8 farbách.
// Obrázky generujú scripts/render_figurines.py a scripts/pack_figurines.py.
// Použitie v HTML: <span data-pawn data-color="#CF3420" data-variant="1"></span>
// a potom mountPawns(). Alebo priamo pawnHTML({ color, variant }).

import { PALETTE, hexToRgb, escapeHtml } from '../utils.js';

/** Najbližšia farba z palety – pre každú existuje vyrenderovaný obrázok. */
function paletteHex(color) {
  const [r, g, b] = hexToRgb(color);
  const distance = (hex) => {
    const [x, y, z] = hexToRgb(hex);
    return (r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2;
  };
  return PALETTE.reduce((best, c) => (distance(c.hex) < distance(best) ? c.hex : best), PALETTE[0].hex);
}

function pawnImage({ color = '#CF3420', variant = 0, label = 'Figúrka hráča' } = {}) {
  const v = (((Number(variant) || 0) % 4) + 4) % 4;
  const hex = paletteHex(color).slice(1).toLowerCase();
  return `<img src="assets/figurky/${v}-${hex}.webp" alt="${escapeHtml(label)}" width="360" height="480" draggable="false">`;
}

/** Celá figúrka ako HTML element s triedou .pawn (veľkosť cez --pawn-size). */
export function pawnHTML(opts = {}) {
  const size = opts.size ? ` style="--pawn-size:${opts.size}px"` : '';
  return `<span class="pawn"${size}>${pawnImage(opts)}</span>`;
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
    el.innerHTML = pawnImage({
      color: el.dataset.color,
      variant: el.dataset.variant,
      label: el.dataset.label || 'Figúrka hráča'
    });
  });
}
