// Komunikácia s backendom (Flask, backend/app.py).
//
// Režim sa zistí automaticky:
//   – stránku servuje backend (GET /api/health odpovie) → skutočné API,
//   – inak (python -m http.server, file://) → mock, všetko beží v prehliadači.
// Vynútiť mock: pridaj do adresy ?mock
//
// Endpointy (viď backend/api.py):
//   POST /api/designs                                       → { designId }
//   POST /api/designs/{d}/players/{id}/scan-token  {name,color} → { token, url, expiresAt }
//   GET  /api/designs/{d}/players/{id}/status               → { status, progress, error, modelUrl }
//   POST /api/designs/{d}/players/{id}/retry                → { status }
//   GET  /api/scan/{token}                                  → { playerId, name, color, expiresAt }
//   POST /api/scan/{token}/shot/{front|left|right}  (multipart "image") → { ok, reason }
//   POST /api/scan/{token}/finish                           → { status }
//   POST /api/scan/{token}/video  (multipart frames, video, front/left/right) → { ok, status, evaluation }
//   GET  /api/designs/{d}/players/{id}/evaluation           → vyhodnotenie posledného video skenu
//   POST /api/orders                                        → { orderId }

import { getState, updateMeta, updateDesign } from './store.js';
import { sleep } from './utils.js';

const BASE = '/api';
const MOCK_GENERATION_MS = 12000;   // reálne ~1 min, v ukážke skrátené
const TOKEN_TTL_MS = 30 * 60 * 1000;
const TOKENS_KEY = 'hlavicky:tokens';
const DESIGN_KEY = 'hlavicky:designId';

async function detectMock() {
  if (location.protocol === 'file:' || new URLSearchParams(location.search).has('mock')) return true;
  try {
    const res = await fetch(`${BASE}/health`, { cache: 'no-store' });
    if (!res.ok) return true;
    const body = await res.json();
    return !body.ok;
  } catch {
    return true;
  }
}

export const USE_MOCK = await detectMock();

async function http(method, path, body) {
  const isForm = body instanceof FormData;
  const res = await fetch(BASE + path, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Server odpovedal chybou ${res.status}.`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* --- Návrh na serveri (id sa pamätá v prehliadači) ------------------- */

let designPromise = null;
function designId() {
  if (!designPromise) {
    designPromise = (async () => {
      let id = null;
      try { id = localStorage.getItem(DESIGN_KEY); } catch { /* ignorovať */ }
      if (id) {
        const res = await fetch(`${BASE}/designs/${id}`);
        if (res.ok) return id;
      }
      const { designId: fresh } = await http('POST', '/designs');
      try { localStorage.setItem(DESIGN_KEY, fresh); } catch { /* ignorovať */ }
      return fresh;
    })().catch((e) => { designPromise = null; throw e; });
  }
  return designPromise;
}

/** Zmení stav hráča v lokálnom návrhu podľa servera. */
function syncPlayer(playerId, status, extra = {}) {
  const local = getState().players.find((p) => p.id === playerId);
  if (!local) return;
  // Používateľ klikol „Nový sken“ – starý výsledok zo servera ignorujeme, kým nepríde nový sken.
  const version = extra.scanVersion ?? local.scanVersion ?? 0;
  if (local.rescanFrom !== undefined && local.rescanFrom !== null && version <= local.rescanFrom) {
    // zamietnutý video pokus nemení verziu skenu, ale jeho vyhodnotenie chceme vidieť
    if (extra.evaluation && local.evaluation?.id !== extra.evaluation.id) {
      updateMeta((s) => { const p = s.players.find((x) => x.id === playerId); if (p) p.evaluation = extra.evaluation; });
    }
    return;
  }
  if (local.status === status && local.modelUrl === (extra.modelUrl ?? local.modelUrl) && local.scanUrl === (extra.scanUrl ?? local.scanUrl) && local.modelKind === extra.modelKind && local.error === extra.error && local.evaluation?.id === extra.evaluation?.id && local.rescanFrom == null) return;
  const mutate = (s) => {
    const p = s.players.find((x) => x.id === playerId);
    if (!p) return;
    p.status = status;
    p.scanVersion = version;
    p.rescanFrom = null;
    if (status === 'generating') p.genStartedAt = extra.genStartedAt || Date.now();
    if ('modelUrl' in extra) p.modelUrl = extra.modelUrl;
    if ('scanUrl' in extra) p.scanUrl = extra.scanUrl;
    if ('modelKind' in extra) p.modelKind = extra.modelKind;
    if ('stlUrl' in extra) p.stlUrl = extra.stlUrl;
    if ('error' in extra) p.error = extra.error;
    if ('evaluation' in extra) p.evaluation = extra.evaluation;
  };
  // nový sken = nová hlava → mení návrh (zruší schválenie); dokončenie generovania nie
  if ((status === 'generating' || status === 'scan_received') && local.status !== 'error') updateDesign(mutate);
  else updateMeta(mutate);
}

/* --- Mock pomocníci --------------------------------------------------- */

function readTokens() {
  try { return JSON.parse(localStorage.getItem(TOKENS_KEY) || '{}'); } catch { return {}; }
}
function writeTokens(tokens) {
  try { localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens)); } catch { /* ignorovať */ }
}
function randomToken() {
  if (crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

/** Jednoduchá kontrola jasu – v mock režime namiesto kontroly na serveri. */
async function mockCheckShot(blob) {
  try {
    const bmp = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bmp, 0, 0, 48, 48);
    const { data } = ctx.getImageData(0, 0, 48, 48);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const avg = sum / (data.length / 4);
    if (avg < 45) return { ok: false, reason: 'Záber je príliš tmavý. Otoč sa tvárou k svetlu.' };
    if (avg > 235) return { ok: false, reason: 'Záber je presvetlený. Ustúp od priameho svetla.' };
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

/* --- Verejné API ------------------------------------------------------ */

export async function createScanToken(playerId) {
  const s = getState();
  const index = s.players.findIndex((p) => p.id === playerId);
  const player = s.players[index];

  if (!USE_MOCK) {
    const d = await designId();
    return http('POST', `/designs/${d}/players/${playerId}/scan-token`, {
      name: player?.name?.trim() || `Hráč ${index + 1}`,
      color: player?.color
    });
  }
  const token = randomToken();
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const tokens = readTokens();
  tokens[token] = { playerId, expiresAt };
  writeTokens(tokens);
  const url = new URL(`sken.html?token=${token}`, location.href).href;
  return { token, url, expiresAt };
}

export async function getScanInfo(token) {
  if (!USE_MOCK) return http('GET', `/scan/${encodeURIComponent(token)}`);
  const entry = readTokens()[token];
  if (!entry || entry.expiresAt < Date.now()) throw new Error('Neplatný alebo expirovaný odkaz');
  const s = getState();
  const index = s.players.findIndex((p) => p.id === entry.playerId);
  if (index < 0) throw new Error('Hráč neexistuje');
  const p = s.players[index];
  return { playerId: p.id, name: p.name || `Hráč ${index + 1}`, color: p.color, expiresAt: entry.expiresAt };
}

/** Pošle jeden záber na kontrolu. Server odpovie do 1–2 s. */
export async function uploadShot(token, pose, blob, face = null) {
  if (!USE_MOCK) {
    const form = new FormData();
    form.append('image', blob, `${pose}.jpg`);
    if (face) form.append('face', JSON.stringify(face));
    const res = await http('POST', `/scan/${encodeURIComponent(token)}/shot/${pose}`, form);
    return { ok: !!res.ok, reason: res.reason ?? res['dôvod'] ?? '' };
  }
  await sleep(900);
  return mockCheckShot(blob);
}

/** Video sken: body tváre zo všetkých snímok, video a kľúčové snímky. Server vráti vyhodnotenie;
 *  prijatý sken hneď spustí generovanie. */
export async function uploadVideo(token, { capture, video, keyframes, source = 'live' }) {
  const form = new FormData();
  form.append('frames', new Blob([JSON.stringify(capture)], { type: 'application/json' }), 'frames.json');
  form.append('source', source);
  // formát rozpozná server podľa obsahu (MP4, MOV z iPhonu, WebM)
  if (video) form.append('video', video, video.name || (video.type.includes('webm') ? 'scan.webm' : 'scan.mp4'));
  for (const [pose, blob] of Object.entries(keyframes || {})) if (blob) form.append(pose, blob, `${pose}.jpg`);
  return http('POST', `/scan/${encodeURIComponent(token)}/video`, form);
}

/** Prevod videa, ktoré prehliadač nevie prehrať (HEVC z iPhonu), na H.264 MP4 na počítači. */
export async function convertVideo(token, file) {
  const form = new FormData();
  form.append('video', file, file.name || 'video.mov');
  const res = await fetch(`${BASE}/scan/${encodeURIComponent(token)}/convert`, { method: 'POST', body: form });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || `Prevod videa zlyhal (${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return new File([await res.blob()], 'scan.mp4', { type: 'video/mp4' });
}

/** Vyhodnotenie posledného video skenu hráča (pre stránku na počítači). */
export async function getEvaluation(playerId) {
  const d = await designId();
  return http('GET', `/designs/${d}/players/${playerId}/evaluation`);
}

/** Všetky zábery sú OK – server spustí generovanie 3D hlavy. */
export async function finishScan(token) {
  if (!USE_MOCK) return http('POST', `/scan/${encodeURIComponent(token)}/finish`);
  const entry = readTokens()[token];
  if (!entry) return { status: 'error' };
  updateDesign((s) => {
    const p = s.players.find((x) => x.id === entry.playerId);
    if (p) { p.status = 'generating'; p.genStartedAt = Date.now(); }
  });
  return { status: 'generating' };
}

/** Stav hráča. Konfigurátor sa pýta každé 2 s a lokálny návrh zosúladí so serverom. */
export async function getPlayerStatus(player) {
  if (!USE_MOCK) {
    try {
      const d = await designId();
      const res = await http('GET', `/designs/${d}/players/${player.id}/status`);
      if (!res.known) return { status: player.status, progress: 0 };
      syncPlayer(player.id, res.status, { modelUrl: res.modelUrl, modelKind: res.modelKind, stlUrl: res.stlUrl, error: res.error, scanUrl: res.scanUrl, genStartedAt: res.genStartedAt, scanVersion: res.scanVersion, evaluation: res.evaluation });
      return { status: res.status, progress: res.progress ?? 0, error: res.error };
    } catch (e) {
      // 404 = hráč ešte nemá na serveri žiadny sken
      return { status: player.status, progress: 0 };
    }
  }
  if (player.status !== 'generating') return { status: player.status, progress: player.status === 'done' ? 100 : 0 };
  const progress = Math.min(100, ((Date.now() - (player.genStartedAt || Date.now())) / MOCK_GENERATION_MS) * 100);
  if (progress >= 100) {
    updateMeta((s) => {
      const p = s.players.find((x) => x.id === player.id);
      if (p) p.status = 'done';
    });
    return { status: 'done', progress: 100 };
  }
  return { status: 'generating', progress };
}

/** Pošle na server aktuálne meno a farbu hráča (volá sa s oneskorením pri písaní). */
const pendingUpdates = new Map();
export function updatePlayer(playerId) {
  if (USE_MOCK) return;
  clearTimeout(pendingUpdates.get(playerId));
  pendingUpdates.set(playerId, setTimeout(async () => {
    const s = getState();
    const index = s.players.findIndex((p) => p.id === playerId);
    if (index < 0) return;
    const p = s.players[index];
    try {
      const d = await designId();
      await http('PUT', `/designs/${d}/players/${playerId}`, { name: p.name?.trim() || `Hráč ${index + 1}`, color: p.color });
    } catch { /* ďalší pokus pri ďalšej zmene */ }
  }, 500));
}

/** Technické zopakovanie generovania bez nového skenu (FR04). */
export async function retryGeneration(playerId) {
  if (!USE_MOCK) {
    const d = await designId();
    const res = await http('POST', `/designs/${d}/players/${playerId}/retry`);
    syncPlayer(playerId, res.status);
    return res;
  }
  updateMeta((s) => {
    const p = s.players.find((x) => x.id === playerId);
    if (p) { p.status = 'generating'; p.genStartedAt = Date.now(); }
  });
  return { status: 'generating' };
}

/** Testovacia objednávka – bez platby. */
export async function submitOrder(payload) {
  if (!USE_MOCK) return http('POST', '/orders', { ...payload, designId: await designId() });
  await sleep(700);
  const n = String(Math.floor(Math.random() * 9000) + 1000);
  return { orderId: `HL-${new Date().getFullYear()}-${n}` };
}
