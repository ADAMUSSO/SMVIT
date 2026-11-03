// Krok 4 – testovacia objednávka bez platby (FR09–FR11).

import { pawnHTML } from '../components/pawn.js';
import { getState, updateMeta, displayName, playersWord } from '../store.js';
import * as api from '../api.js';
import { $, escapeHtml, SHIPPING, setPrice, formatPrice } from '../utils.js';

const s = getState();
const form = $('#order-form');
const gate = $('#gate');
const checkout = $('#checkout');
const confirm = $('#confirm');

const BOARD = { '#FFFFFF': 'biela', '#2A2A33': 'antracit', '#EADFC8': 'piesková', '#CFEBDD': 'mätová' };

function pawns(size) {
  return s.players.slice(0, 6).map((p) => pawnHTML({ color: p.color, variant: p.variant, label: displayName(p, 0), size })).join('');
}

function showConfirm(order) {
  checkout.hidden = true;
  gate.hidden = true;
  confirm.hidden = false;
  $('#confirm-pawns').innerHTML = pawns(120);
  $('#order-id').textContent = order.orderId;
  $('#confirm-email').textContent = order.email;
  document.title = `Objednávka ${order.orderId} – Hravo`;
}

if (s.order && s.order.version === s.approval.version) {
  showConfirm(s.order);
} else if (!s.approval.approved) {
  checkout.hidden = true;
  gate.hidden = false;
} else {
  // Súhrn
  $('#order-art').innerHTML = pawns(72);
  $('#sum-players').textContent = s.players.map((p, i) => displayName(p, i)).join(', ');
  $('#sum-board').textContent = `${BOARD[s.board.base] || 'vlastná'} · ${s.board.round ? 'okrúhle' : 'štvorcové'} polia`;
  $('#sum-version').textContent = `verzia ${s.approval.version} · schválený`;
  $('#sum-set').textContent = `Sada (${s.players.length} ${playersWord(s.players.length)})`;

  const shipLabel = $('#ship-label');
  const set = setPrice(s.players.length);
  Object.entries(SHIPPING).forEach(([method, { price, days }]) => {
    $(`[data-ship-price="${method}"]`).textContent = formatPrice(price);
    $(`[data-ship-days="${method}"]`).textContent = days;
  });
  function renderTotal() {
    const ship = SHIPPING[form.elements.shipping.value].price;
    $('#sum-set-price').textContent = formatPrice(set);
    $('#sum-ship-price').textContent = formatPrice(ship);
    $('#sum-total').textContent = formatPrice(Math.round((set + ship) * 100) / 100);
  }
  renderTotal();
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'shipping') return;
    shipLabel.textContent = e.target.dataset.label;
    renderTotal();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const submit = $('#submit');
    submit.disabled = true;
    submit.textContent = 'Odosielam…';
    const data = Object.fromEntries(new FormData(form));
    try {
      const res = await api.submitOrder({
        contact: { email: data.email, phone: data.phone },
        delivery: { name: data.name, street: data.street, city: data.city, zip: data.zip, country: data.country, method: data.shipping },
        design: { version: s.approval.version, players: s.players, board: s.board },
        test: true
      });
      const order = { orderId: res.orderId, email: data.email, version: s.approval.version };
      updateMeta((st) => { st.order = order; });
      showConfirm(order);
      window.scrollTo({ top: 0 });
    } catch (err) {
      submit.disabled = false;
      submit.textContent = 'Odoslať testovaciu objednávku';
      $('#form-error').hidden = false;
      $('#form-error').textContent = `Objednávku sa nepodarilo odoslať (${escapeHtml(err.message)}). Skús to znova.`;
    }
  });
}
