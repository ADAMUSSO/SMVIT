import { MIN_PLAYERS } from './utils.js';

const response = await fetch(new URL('../assets/pricing.json', import.meta.url), { cache: 'no-cache' });
if (!response.ok) throw new Error('Cenník Hravo sa nepodarilo načítať.');
const pricing = await response.json();

export const EXTRA_PLAYER_PRICE = pricing.extraPlayerCents / 100;
export const MODELING_PRICE = pricing.customModelingCents / 100;
export const SHIPPING = pricing.shipping;

export function orderPrice(players, mode, shippingMethod) {
  const modelingCents = mode === 'catalog' ? 0 : pricing.customModelingCents;
  const setCents = pricing.catalogSetCents + modelingCents
    + Math.max(0, players - MIN_PLAYERS) * pricing.extraPlayerCents;
  const shippingCents = SHIPPING[shippingMethod]?.cents ?? 0;
  return { currency: pricing.currency, modelingCents, setCents, shippingCents, totalCents: setCents + shippingCents };
}

export const setPrice = (players, mode) => orderPrice(players, mode).setCents / 100;
