// Čo je v sade – ceny berieme z jedného miesta (utils.js), aby sa nerozišli s konfigurátorom.
import { $, PRICE_SET, PRICE_EXTRA_PLAYER, SHIPPING, formatPrice } from '../utils.js';

$('#p-set').textContent = formatPrice(PRICE_SET);
$('#p-extra').textContent = `+${formatPrice(PRICE_EXTRA_PLAYER)}`;
$('#p-courier').textContent = formatPrice(SHIPPING.courier.price);
$('#p-pickup').textContent = formatPrice(SHIPPING.pickup.price);
