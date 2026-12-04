// Stav návrhu sady (hráči, doska, schválenie, objednávka).
// Ukladá sa do localStorage, takže sa zachová pri prechode medzi stránkami
// a synchronizuje sa medzi kartami prehliadača (udalosť "storage").
//
// Keď pobeží backend, stav sa bude načítavať/ukladať cez API (FastAPI + SQLite)
// a localStorage ostane len ako cache.

import { catalogVariant } from './catalog.js';
import { PALETTE, MIN_PLAYERS } from './utils.js';

const KEY = 'hlavicky:design:v1';

function emptyPlayers() {
  return Array.from({ length: MIN_PLAYERS }, (_, i) => ({
    id: i + 1,
    name: '',
    color: PALETTE[i].hex,
    variant: i % 4,
    status: 'waiting',          // waiting | scan_received | generating | done | error
    genStartedAt: null
  }));
}

function demoPlayers() {
  const now = Date.now();
  return [
    { id: 1, name: 'Mama', color: '#CF3420', variant: 2, status: 'done', genStartedAt: null },
    { id: 2, name: 'Ocko', color: '#2B56E0', variant: 1, status: 'generating', genStartedAt: now - 4000 },
    { id: 3, name: 'Tomáš', color: '#F5B700', variant: 0, status: 'error', genStartedAt: null },
    { id: 4, name: 'Dedo Jozef', color: '#117F48', variant: 3, status: 'waiting', genStartedAt: null }
  ];
}

function fresh(demo = false) {
  return {
    figureMode: demo ? 'scan' : null,
    players: demo ? demoPlayers() : emptyPlayers(),
    board: { base: '#FFFFFF', round: false, names: [null, null, null, null] },
    approval: { approved: false, version: 1, approvedAt: null, invalidated: false },
    order: null,
    updatedAt: Date.now()
  };
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = { ...fresh(), figureMode: 'scan', ...JSON.parse(raw) };
      if (saved.players.length > MIN_PLAYERS && saved.board.layout !== 'radial') {
        saved.board.layout = 'radial';
        if (saved.approval.approved) {
          saved.approval = { approved: false, version: saved.approval.version + 1, approvedAt: null, invalidated: true };
        }
      }
      return saved;
    }
  } catch { /* súkromné okno / zablokované úložisko */ }
  return null;
}

function persist(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignorovať */ }
}

// ?demo naplní ukážkové dáta, ?reset začne odznova
const params = new URLSearchParams(location.search);
let state;
if (params.has('demo')) { state = fresh(true); persist(state); }
else if (params.has('reset')) { state = fresh(false); persist(state); }
else { state = read() || fresh(false); }

const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn(state));

export const getState = () => state;
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function commit(next) {
  state = { ...next, updatedAt: Date.now() };
  persist(state);
  notify();
}

/** Podpis viditeľného návrhu – ak sa zmení, schválenie prestáva platiť (FR08). */
function designSignature(s) {
  return JSON.stringify({
    mode: s.figureMode,
    p: s.players.map((p) => [p.id, p.color, s.figureMode === 'catalog'
      ? p.catalogId
      : [p.variant, p.status === 'done', p.genStartedAt]]),
    b: s.board,
    n: boardNames(s)
  });
}

/** Zmena, ktorá mení vzhľad sady (hráči, farby, doska, nové skeny). */
export function updateDesign(mutator) {
  const draft = structuredClone(state);
  mutator(draft);
  if (draft.players.length > MIN_PLAYERS) draft.board.layout = 'radial';
  else delete draft.board.layout;
  if (state.approval.approved && designSignature(draft) !== designSignature(state)) {
    draft.approval = {
      approved: false,
      version: state.approval.version + 1,
      approvedAt: null,
      invalidated: true
    };
  }
  commit(draft);
}

/** Zmena, ktorá vzhľad nemení (stav generovania, objednávka, schválenie). */
export function updateMeta(mutator) {
  const draft = structuredClone(state);
  mutator(draft);
  commit(draft);
}

export function resetDesign() { commit(fresh(false)); }

// Synchronizácia s inou kartou (napr. sken otvorený v tom istom prehliadači)
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  const next = read();
  if (next) { state = next; notify(); }
});

/* --- Odvodené hodnoty ------------------------------------------------- */

export const displayName = (p, i) => (p.name && p.name.trim()) || `Hráč ${i + 1}`;

/** Farby domčekov v poradí hráčov. */
export function boardColors(s = state) {
  return s.players.map((player) => player.color);
}

/** Mená domčekov – vlastné, alebo podľa mena hráča. */
export function boardNames(s = state) {
  return s.players.map((player, i) => {
    const custom = s.board.names?.[i];
    if (custom !== null && custom !== undefined) return custom;
    return displayName(player, i);
  });
}

export function figureReady(p, s = state) {
  return s.figureMode === 'catalog' ? Boolean(catalogVariant(p.catalogId)) : s.figureMode === 'scan' && p.status === 'done';
}

export const doneCount = (s = state) => s.players.filter((p) => figureReady(p, s)).length;
export const allDone = (s = state) => s.players.every((p) => figureReady(p, s));

export function playersWord(n) {
  if (n === 1) return 'hráč';
  if (n >= 2 && n <= 4) return 'hráči';
  return 'hráčov';
}
