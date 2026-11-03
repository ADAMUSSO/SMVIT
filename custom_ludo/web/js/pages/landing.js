// Úvodná stránka: doska v hero, figúrky, výber počtu hráčov.

import { mountPawns, pawnHTML } from '../components/pawn.js';
import { renderBoard } from '../components/board.js';
import { $, PALETTE, MIN_PLAYERS, MAX_PLAYERS, PRICE_EXTRA_PLAYER, setPrice, formatPrice } from '../utils.js';

mountPawns();

renderBoard($('#hero-board'), {
  colors: ['#CF3420', '#2B56E0', '#F5B700', '#117F48'],
  names: ['Mama', 'Ocko', 'Zuzka', 'Dedo Jozef'],
  tokens: true
});

/* --- Počet hráčov v produktovej karte -------------------------------- */
const row = $('#pawn-row');
const value = $('#qty-value');
const label = $('#stage-label');
const dec = $('#qty-dec');
const inc = $('#qty-inc');
const cta = $('#cta-configure');
let count = MIN_PLAYERS;

function renderCount() {
  row.dataset.count = count;
  row.innerHTML = Array.from({ length: count }, (_, i) =>
    pawnHTML({ color: PALETTE[i % PALETTE.length].hex, variant: i % 4, label: `Figúrka ${i + 1}` })
  ).join('');
  value.textContent = count;
  $('#price-set').textContent = formatPrice(setPrice(count));
  label.textContent = `${count} ${count < 5 ? 'figúrky' : 'figúrok'} · ilustrácia`;
  dec.disabled = count <= MIN_PLAYERS;
  inc.disabled = count >= MAX_PLAYERS;
  cta.href = `hraci.html?players=${count}`;
}

dec.addEventListener('click', () => { count = Math.max(MIN_PLAYERS, count - 1); renderCount(); });
inc.addEventListener('click', () => { count = Math.min(MAX_PLAYERS, count + 1); renderCount(); });
$('#price-extra').textContent = formatPrice(PRICE_EXTRA_PLAYER);
renderCount();

/* --- Rok v pätičke ---------------------------------------------------- */
$('#year').textContent = new Date().getFullYear();
