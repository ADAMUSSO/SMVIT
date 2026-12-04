// Zobrazenie aktuálneho cenníka dielov a dopravy.
import { $, MIN_PLAYERS, formatPrice } from '../utils.js';
import { EXTRA_PLAYER_PRICE, SHIPPING, setPrice } from '../pricing.js';

$('#p-set').textContent = formatPrice(setPrice(MIN_PLAYERS, 'scan'));
$('#p-catalog').textContent = formatPrice(setPrice(MIN_PLAYERS, 'catalog'));
$('#p-extra').textContent = `+${formatPrice(EXTRA_PLAYER_PRICE)}`;
$('#p-courier').textContent = formatPrice(SHIPPING.courier.cents / 100);
$('#p-pickup').textContent = formatPrice(SHIPPING.pickup.cents / 100);
