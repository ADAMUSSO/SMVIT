// Krok 4 – testovacia objednávka bez platby (FR09–FR11).

import { pawnHTML } from '../components/pawn.js';
import { figureFor } from '../catalog.js';
import { modelPreview, wireModelErrors } from '../components/model-preview.js';
import { getState, updateMeta, displayName, allDone, boardNames } from '../store.js';
import * as api from '../api.js';
import { $, escapeHtml, formatPrice } from '../utils.js';
import { MODELING_PRICE, SHIPPING, orderPrice } from '../pricing.js';

const s = getState();
const form = $('#order-form');
const gate = $('#gate');
const checkout = $('#checkout');
const confirm = $('#confirm');

const BOARD = { '#FFFFFF': 'biela', '#2A2A33': 'antracit', '#EADFC8': 'piesková', '#CFEBDD': 'mätová' };

function pawns(size) {
  return s.players.slice(0, 6).map((p, i) => {
    const figure = figureFor(p, s.figureMode);
    if (s.figureMode === 'catalog') {
      return figure.modelUrl ? modelPreview(figure, figure.figureName, size, 16) : '';
    }
    return pawnHTML({ color: p.color, variant: p.variant, label: displayName(p, i), size });
  }).join('');
}

function showConfirm(order) {
  checkout.hidden = true;
  gate.hidden = true;
  confirm.hidden = false;
  $('#confirm-pawns').innerHTML = pawns(120);
  wireModelErrors($('#confirm-pawns'));
  $('#order-id').textContent = order.orderId;
  $('#confirm-email').textContent = order.email;
  const total = $('#confirm-total');
  total.parentElement.hidden = !order.pricing;
  if (order.pricing) total.textContent = formatPrice(order.pricing.totalCents / 100);
  document.title = `Objednávka ${order.orderId} – Hravo`;
}

if (s.order && s.order.version === s.approval.version) {
  showConfirm(s.order);
} else if (!s.approval.approved || !allDone(s)) {
  checkout.hidden = true;
  gate.hidden = false;
} else {
  // Súhrn
  $('#order-art').innerHTML = pawns(72);
  wireModelErrors($('#order-art'));
  $('#sum-players').textContent = s.players.map((p, i) => {
    const name = displayName(p, i);
    return s.figureMode === 'catalog' ? `${name} (${figureFor(p, s.figureMode).figureName})` : name;
  }).join(', ');
  const boardSize = s.board.layout === 'radial' ? `${s.players.length} hráčov · ` : '';
  $('#sum-board').textContent = `${boardSize}${BOARD[s.board.base] || 'vlastná'} · ${s.board.round ? 'okrúhle' : 'štvorcové'} polia`;
  $('#sum-version').textContent = `verzia ${s.approval.version} · schválený`;
  const fromCatalog = s.figureMode === 'catalog';
  $('#sum-set').textContent = fromCatalog ? 'Sada s hotovými figúrkami' : 'Sada s vlastnými hlavami';
  $('#sum-price-note').textContent = fromCatalog
    ? 'Použijeme hotové modely z katalógu.'
    : `V cene je aj príprava 3D modelov z tvojich skenov (${formatPrice(MODELING_PRICE)}).`;

  const shipLabel = $('#ship-label');
  Object.entries(SHIPPING).forEach(([method, { cents, days }]) => {
    $(`[data-ship-price="${method}"]`).textContent = formatPrice(cents / 100);
    $(`[data-ship-days="${method}"]`).textContent = days;
  });
  function renderTotal() {
    const price = orderPrice(s.players.length, s.figureMode, form.elements.shipping.value);
    $('#sum-set-price').textContent = formatPrice(price.setCents / 100);
    $('#sum-ship-price').textContent = formatPrice(price.shippingCents / 100);
    $('#sum-total').textContent = formatPrice(price.totalCents / 100);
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
    const current = getState();
    if (!current.approval.approved || current.approval.version !== s.approval.version || !allDone(current)) {
      checkout.hidden = true;
      gate.hidden = false;
      return;
    }
    const submit = $('#submit');
    submit.disabled = true;
    submit.textContent = 'Odosielam…';
    const data = Object.fromEntries(new FormData(form));
    try {
      const res = await api.submitOrder({
        contact: { email: data.email, phone: data.phone },
        delivery: { name: data.name, street: data.street, city: data.city, zip: data.zip, country: data.country, method: data.shipping },
        design: {
          version: s.approval.version,
          figureMode: s.figureMode,
          players: s.figureMode === 'catalog'
            ? s.players.map(({ id, name, color, catalogId }) => ({ id, name, color, catalogId }))
            : s.players.map(({ catalogId, ...player }) => player),
          board: s.board.layout === 'radial' ? { ...s.board, names: boardNames(s) } : s.board
        },
        test: true
      });
      const pricing = res.pricing ?? orderPrice(s.players.length, s.figureMode, data.shipping);
      const order = { orderId: res.orderId, email: data.email, version: s.approval.version, pricing };
      updateMeta((st) => { st.order = order; });
      if (getState().approval.version === order.version) showConfirm(order);
      else {
        checkout.hidden = true;
        gate.hidden = false;
      }
      window.scrollTo({ top: 0 });
    } catch (err) {
      submit.disabled = false;
      submit.textContent = 'Odoslať testovaciu objednávku';
      $('#form-error').hidden = false;
      $('#form-error').textContent = `Objednávku sa nepodarilo odoslať (${escapeHtml(err.message)}). Skús to znova.`;
    }
  });
}
