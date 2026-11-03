// Pomocné funkcie zdieľané všetkými stránkami.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Farby, z ktorých si hráč vyberá (prvé 4 = klasické Ludo). */
export const PALETTE = [
  { hex: '#CF3420', label: 'Červená' },
  { hex: '#2B56E0', label: 'Modrá' },
  { hex: '#F5B700', label: 'Žltá' },
  { hex: '#117F48', label: 'Zelená' },
  { hex: '#7B3FD0', label: 'Fialová' },
  { hex: '#EE7A14', label: 'Oranžová' },
  { hex: '#0E8F9C', label: 'Tyrkysová' },
  { hex: '#D2367F', label: 'Ružová' }
];

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 8;

/* Cenník – pred spustením predaja potvrdiť podľa skutočných nákladov na tlač. */
export const PRICE_SET = 49.95;         // doska + 4 hráči, každý so 4 figúrkami s 3D hlavou
export const PRICE_EXTRA_PLAYER = 1.25; // každý ďalší hráč = ďalšie 4 figúrky
export const SHIPPING = {
  courier: { price: 4.9, days: '1–2 pracovné dni' },
  pickup: { price: 2.9, days: '2–3 pracovné dni' }
};

export const setPrice = (players) =>
  Math.round((PRICE_SET + Math.max(0, players - MIN_PLAYERS) * PRICE_EXTRA_PLAYER) * 100) / 100;

/** 50 → „50 €“, 4.9 → „4,90 €“ */
export function formatPrice(n) {
  const digits = Number.isInteger(n) ? 0 : 2;
  return `${n.toLocaleString('sk-SK', { minimumFractionDigits: digits, maximumFractionDigits: digits })} €`;
}

export function colorLabel(hex) {
  return PALETTE.find((c) => c.hex === hex)?.label ?? 'Vlastná';
}

export function hexToRgb(hex) {
  const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Zmieša farbu s cieľom (0 = čierna, 255 = biela) v pomere k (0–1). */
export function mix(hex, target, k) {
  return '#' + hexToRgb(hex)
    .map((c) => Math.round(c + (target - c) * k).toString(16).padStart(2, '0'))
    .join('');
}
export const tint = (hex, k) => mix(hex, 255, k);
export const shade = (hex, k) => mix(hex, 0, k);

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Čitateľná farba textu na danom pozadí. */
export const textOn = (hex) => (luminance(hex) > 0.6 ? '#16161D' : '#FFFFFF');

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

/** Inline ikona zo spritu assets/icons.svg. */
export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" aria-hidden="true"><use href="assets/icons.svg#${name}"></use></svg>`;
}

export function formatDate(date = new Date()) {
  return date.toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' });
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
