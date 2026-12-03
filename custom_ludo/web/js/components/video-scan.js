// Video sken hlavy: MediaPipe beží na každej snímke kamery, telefón hneď hlási, čo treba opraviť,
// a vedie hráča cez otočenie hlavy (spredu → jedna strana → druhá strana → späť).
// Počas nahrávania sa ukladá video aj body tváre; úplné vyhodnotenie urobí server (video_head.py).

import { loadHairSegmenters, loadVideoDetector } from './face-capture.js';

export const SIDE_YAW = 38;     // server prijme od 35°, rezerva na nepresnosť odhadu
const FRONT_YAW = 10;
const HOLD_MS = 700;            // ako dlho držať pohľad spredu pred otáčaním
const LOST_MS = 2500;
const MAX_MS = 30000;
const MAX_FRAMES = 220;         // server prijme najviac 240
const KEY_SIDE = 45;            // kľúčová snímka z boku čo najbližšie k 45°
const KEY_MAX_SIDE = 1280;

const deg = (r) => r * 180 / Math.PI;
const round = (v) => Math.round(v * 1e5) / 1e5;

/* --- Vlasy: maska okolo hlavy pre server (hair_head.py) ---------------------
   Mriežka 48 × 72 buniek: 0 pozadie, 1 človek, 2 vlasy, 3 mimo obrázka; 2 bity na bunku.
   Obdĺžnik siaha nad hlavu, do strán a pod bradu, aby sa zmestili aj dlhé vlasy. */
const GRID_W = 48, GRID_H = 72;
const HAIR_SAMPLES = 60;        // viac masiek už tvar vlasov nespresní, iba spomalí telefón
const HAIR_GAP_MS = 220;

function maskReader(result, index) {
  const mask = result.confidenceMasks[index];
  return { data: mask.getAsFloat32Array(), width: mask.width, height: mask.height };
}

export function hairSample(source, points, segmenters, canvas) {
  const w = source.videoWidth, h = source.videoHeight;
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (let i = 0; i < 468; i += 1) {
    const p = points[i];
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  }
  const fw = (maxX - minX) * w, fh = (maxY - minY) * h, cx = (minX + maxX) / 2 * w;
  const x0 = cx - 1.7 * fw, x1 = cx + 1.7 * fw, y0 = minY * h - 1.1 * fh, y1 = maxY * h + 1.8 * fh;
  const now = performance.now();
  const hairResult = segmenters.hair.segmentForVideo(source, now);
  const personResult = segmenters.person.segmentForVideo(source, now);
  const hair = maskReader(hairResult, 1), person = maskReader(personResult, 0);

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = GRID_W;
  canvas.height = GRID_H;
  ctx.clearRect(0, 0, GRID_W, GRID_H);
  ctx.drawImage(source, x0, y0, x1 - x0, y1 - y0, 0, 0, GRID_W, GRID_H);
  const rgb = ctx.getImageData(0, 0, GRID_W, GRID_H).data;
  const packed = new Uint8Array(GRID_W * GRID_H / 4);
  const sums = { hair: [0, 0, 0, 0], skin: [0, 0, 0, 0] };
  for (let gy = 0; gy < GRID_H; gy += 1) {
    for (let gx = 0; gx < GRID_W; gx += 1) {
      const px = x0 + (gx + .5) / GRID_W * (x1 - x0), py = y0 + (gy + .5) / GRID_H * (y1 - y0);
      let label = 3;
      if (px >= 0 && px < w && py >= 0 && py < h) {
        const at = (m) => m.data[Math.floor(py / h * m.height) * m.width + Math.floor(px / w * m.width)];
        label = at(hair) >= .5 ? 2 : at(person) >= .5 ? 1 : 0;
        const k = (gy * GRID_W + gx) * 4;
        // pleť iba zo stredu tváre (líca, nos), vlasy odkiaľkoľvek
        const cheek = px > cx - .3 * fw && px < cx + .3 * fw && py > minY * h + .4 * fh && py < maxY * h - .25 * fh;
        const sum = label === 2 ? sums.hair : label === 1 && cheek ? sums.skin : null;
        if (sum) { sum[0] += rgb[k]; sum[1] += rgb[k + 1]; sum[2] += rgb[k + 2]; sum[3] += 1; }
      }
      const index = gy * GRID_W + gx;
      packed[index >> 2] |= label << ((index & 3) * 2);
    }
  }
  hairResult.close?.();
  personResult.close?.();
  const mean = (sum) => (sum[3] >= 4 ? sum.slice(0, 3).map((v) => Math.round(v / sum[3])) : null);
  return {
    rect: [x0 / w, y0 / h, x1 / w, y1 / h].map(round), size: [GRID_W, GRID_H],
    labels: btoa(String.fromCharCode(...packed)), hair: mean(sums.hair), skin: mean(sums.skin),
  };
}

export function headAngles(m) {
  return {
    yaw: deg(Math.atan2(m[8], m[10])),
    pitch: deg(Math.asin(Math.max(-1, Math.min(1, -m[9])))),
    roll: deg(Math.atan2(m[1], m[5])),
  };
}

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const type of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    if (MediaRecorder.isTypeSupported?.(type)) return type;
  }
  return '';
}

export class VideoScan {
  constructor(video, stream, { onUpdate, onPhase, onDone, photosOnly = false }) {
    Object.assign(this, { video, stream, onUpdate, onPhase, onDone, photosOnly });
    this.phase = 'preview';
    this.light = null;
    this.lightCanvas = Object.assign(document.createElement('canvas'), { width: 24, height: 24 });
    this.sharpnessCanvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    this.tick = 0;
    this.lastVideoTime = -1;
  }

  async prepare() {
    this.detector = await loadVideoDetector();
    // bez segmenterov sken funguje ďalej, iba hlava zostane bez vlasov
    if (!this.photosOnly) {
      loadHairSegmenters().then((s) => { this.segmenters = s; }).catch((e) => console.warn('Segmentácia vlasov nie je dostupná', e));
    }
    this.hairCanvas = document.createElement('canvas');
    this.running = true;
    this.loop();
  }

  loop = () => {
    if (!this.running) return;
    const { video } = this;
    if (video.readyState >= 2 && video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = video.currentTime;
      const now = performance.now();
      try { this.handle(this.detector.detectForVideo(video, now), now); }
      catch (error) { console.warn('Detekcia tváre zlyhala', error); }
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  /** Živá kontrola jednej snímky: rovnaké pravidlá ako na serveri, iba jednoduchšie. */
  assess(result) {
    const faces = result.faceLandmarks.length;
    if (faces === 0) return { ok: false, face: false, message: 'Daj tvár do oválu' };
    if (faces > 1) return { ok: false, face: false, message: 'V zábere musíš byť sám' };
    const points = result.faceLandmarks[0];
    const matrix = result.facialTransformationMatrixes[0]?.data;
    if (!matrix) return { ok: false, face: false, message: 'Daj tvár do oválu' };
    const a = headAngles(matrix);
    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (let i = 0; i < 468; i += 1) {
      const p = points[i];
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
    }
    const size = Math.abs(points[152].y - points[10].y);
    if (this.tick++ % 8 === 0) this.measureLight(minX, minY, maxX, maxY);
    // náklon sa meria voči pohľadu spredu – mobil držaný nižšie nie je chyba
    const base = this.baseline;
    const tilt = base ? Math.max(Math.abs(a.pitch - base.pitch), Math.abs(a.roll - base.roll)) : 0;
    const state = { face: true, points, matrix, ...a, size, tilt, light: this.light,
      bounds: [minX, minY, maxX, maxY] };
    const fail = (message) => ({ ...state, ok: false, message });
    if (minX < .02 || maxX > .98 || minY < .02 || maxY > .98) return fail('Celá hlava musí byť v zábere');
    if (size < .26) return fail('Priblíž mobil k tvári');
    if (size > .72) return fail('Trochu sa od mobilu vzdiaľ');
    if (this.light !== null && this.light < 60) return fail('Otoč sa tvárou k svetlu');
    if (this.light !== null && this.light > 215) return fail('Príliš silné svetlo, ustúp z neho');
    if (tilt > 18) return fail('Drž hlavu rovno, otáčaj iba do strán');
    return { ...state, ok: true, message: '' };
  }

  measureLight(minX, minY, maxX, maxY) {
    const { video } = this;
    const w = video.videoWidth, h = video.videoHeight;
    const ctx = this.lightCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, minX * w, minY * h, Math.max(1, (maxX - minX) * w), Math.max(1, (maxY - minY) * h), 0, 0, 24, 24);
    const { data } = ctx.getImageData(0, 0, 24, 24);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    this.light = sum / (data.length / 4);
  }

  /** Spustí nahrávanie. Hráč sa najprv pozerá priamo, potom otáča hlavu. */
  start() {
    const { video } = this;
    Object.assign(this, {
      frames: [], minGap: 45, lastFrameAt: -Infinity, lastHairAt: -Infinity, hairCount: 0, startedAt: performance.now(), lastFaceAt: performance.now(),
      width: video.videoWidth, height: video.videoHeight, holdSince: null, side: 0, baseline: null,
      coverage: { min: 0, max: 0 }, keys: {}, chunks: [], recorder: null,
    });
    const mimeType = pickMimeType();
    if (mimeType !== null) {
      try {
        this.recorder = new MediaRecorder(this.stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 2_500_000 });
        this.recorder.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); };
        this.recorder.start(1000);
      } catch (error) {
        console.warn('Nahrávanie videa nie je dostupné, posielam iba body tváre', error);
        this.recorder = null;
      }
    }
    this.setPhase('front');
  }

  setPhase(phase) {
    this.phase = phase;
    this.onPhase?.(phase);
  }

  handle(result, now) {
    const state = this.assess(result);
    const recording = ['front', 'sideA', 'sideB', 'center'].includes(this.phase);
    if (recording) this.record(state, now);
    this.onUpdate?.({ ...state, phase: this.phase, recording, elapsed: recording ? now - this.startedAt : 0,
      coverage: this.coverage, frames: this.frames?.length || 0 });
  }

  record(state, now) {
    if (state.face) this.lastFaceAt = now;
    if (now - this.lastFaceAt > LOST_MS) { this.finish(false, 'Tvár sa stratila zo záberu. Drž hlavu v ováli a otáčaj ju pomalšie.'); return; }
    if (now - this.startedAt > MAX_MS) { this.finish(false, 'Čas na otočenie vypršal. Skús to znova a otáčaj hlavu plynulo.'); return; }
    if (!state.face) return;
    const { yaw } = state;

    // body tváre pre server (aj pri drobných problémoch – server ich zváži sám)
    if (now - this.lastFrameAt >= this.minGap && this.video.videoWidth === this.width && this.video.videoHeight === this.height) {
      this.lastFrameAt = now;
      const frame = {
        t: Math.round(now - this.startedAt),
        points: state.points.slice(0, 468).map(({ x, y, z }) => [round(x), round(y), round(z)]),
        matrix: Array.from(state.matrix, round),
      };
      if (this.segmenters && this.hairCount < HAIR_SAMPLES && now - this.lastHairAt >= HAIR_GAP_MS) {
        try {
          frame.hair = hairSample(this.video, state.points, this.segmenters, this.hairCanvas);
          this.lastHairAt = now;
          this.hairCount += 1;
        } catch (error) { console.warn('Maska vlasov zlyhala', error); }
      }
      this.frames.push(frame);
      if (this.frames.length > MAX_FRAMES) {
        this.frames = this.frames.filter((_, i) => i % 2 === 0);
        this.minGap *= 2;
      }
      if (this.baseline) {
        this.coverage.min = Math.min(this.coverage.min, yaw);
        this.coverage.max = Math.max(this.coverage.max, yaw);
      }
    }
    if (state.ok) this.keyframe(state);

    switch (this.phase) {
      case 'front':
        if (state.ok && Math.abs(yaw) < FRONT_YAW) {
          this.holdSince ??= now;
          if (now - this.holdSince >= HOLD_MS) {
            this.baseline = { pitch: state.pitch, roll: state.roll };
            this.setPhase('sideA');
          }
        } else this.holdSince = null;
        break;
      case 'sideA':
        if (Math.abs(yaw) >= SIDE_YAW) { this.side = Math.sign(yaw); this.setPhase('sideB'); }
        break;
      case 'sideB':
        if (yaw * this.side <= -SIDE_YAW) this.setPhase('center');
        break;
      case 'center':
        if (Math.abs(yaw) < FRONT_YAW) this.finish(true);
        break;
      default:
        break;
    }
  }

  faceSharpness([minX, minY, maxX, maxY]) {
    const { video } = this;
    const width = video.videoWidth, height = video.videoHeight;
    const ctx = this.sharpnessCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, minX * width, minY * height,
      (maxX - minX) * width, (maxY - minY) * height, 0, 0, 64, 64);
    const { data } = ctx.getImageData(0, 0, 64, 64);
    const gray = (i) => .299 * data[i] + .587 * data[i + 1] + .114 * data[i + 2];
    let energy = 0;
    for (let y = 8; y < 56; y += 1) {
      for (let x = 8; x < 56; x += 1) {
        const i = (64 * y + x) * 4;
        const laplacian = gray(i - 4) + gray(i + 4) + gray(i - 256) + gray(i + 256) - 4 * gray(i);
        energy += laplacian ** 2;
      }
    }
    return energy / (48 * 48);
  }

  keyframe({ yaw, bounds, points, matrix }) {
    const absYaw = Math.abs(yaw);
    const name = absYaw < 15 ? 'front' : yaw < 0 ? 'left' : 'right';
    const angularError = name === 'front' ? absYaw : Math.abs(absYaw - KEY_SIDE);
    if (this.photosOnly && ((name !== 'front' && (absYaw < 30 || absYaw > 65))
        || bounds[3] - bounds[1] < .3 || bounds[2] - bounds[0] < .12)) return;
    if (this.keys[name] && this.keys[name].score <= angularError) return;
    const score = this.photosOnly ? angularError + 12 / (1 + this.faceSharpness(bounds) / 80) : angularError;
    if (this.keys[name] && this.keys[name].score <= score) return;
    const { video } = this;
    const scale = Math.min(1, KEY_MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = this.keys[name]?.canvas || document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    this.keys[name] = { canvas, score, yaw, face: {
      schema: 1, width: canvas.width, height: canvas.height,
      points: points.slice(0, 468).map(({ x, y, z }) => [round(x), round(y), round(z)]),
      matrix: Array.from(matrix, round),
    } };
  }

  async selectedFrames() {
    const keyframes = {}, keyFaces = {};
    for (const [name, key] of Object.entries(this.keys)) {
      const blob = await new Promise((resolve) => key.canvas.toBlob(resolve, 'image/jpeg', .92));
      if (blob) {
        keyframes[name] = blob;
        keyFaces[name] = key.face;
      }
    }
    return { keyframes, keyFaces };
  }

  async finish(complete, reason = '') {
    if (this.phase === 'done') return;
    this.setPhase('done');
    const videoBlob = await new Promise((resolve) => {
      const { recorder } = this;
      if (!recorder || recorder.state === 'inactive') { resolve(null); return; }
      recorder.onstop = () => resolve(this.chunks.length ? new Blob(this.chunks, { type: recorder.mimeType || this.chunks[0].type }) : null);
      recorder.stop();
    });
    this.onDone?.({
      complete, reason, video: videoBlob, ...await this.selectedFrames(),
      coverage: { ...this.coverage }, durationMs: Math.round(performance.now() - this.startedAt),
      capture: { schema: 1, kind: 'video', width: this.width, height: this.height,
        durationMs: Math.round(performance.now() - this.startedAt), frames: this.frames },
    });
  }

  cancel() {
    this.phase = 'done';
    try { if (this.recorder?.state === 'recording') this.recorder.stop(); } catch { /* ignorovať */ }
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.cancel();
  }
}

/* --- Video z fotoaparátu (bez HTTPS) -------------------------------------
   Živá kamera v prehliadači potrebuje HTTPS alebo localhost. Video natočené aplikáciou
   Fotoaparát sa dá nahrať aj cez HTTP: prejdeme ho snímku po snímke rovnakým MediaPipe. */

const FILE_FPS = 15;
const FILE_MAX_SECONDS = 60;

function waitFor(target, events, ms = 8000) {
  return new Promise((resolve, reject) => {
    const done = (ok) => () => { clearTimeout(timer); events.forEach((e) => target.removeEventListener(e, onOk)); target.removeEventListener('error', onError); ok ? resolve() : reject(new Error('unplayable')); };
    const onOk = done(true);
    const onError = done(false);
    const timer = setTimeout(onError, ms);
    events.forEach((e) => target.addEventListener(e, onOk, { once: true }));
    target.addEventListener('error', onError, { once: true });
  });
}

/** Načíta video do skrytého prvku. Safari na iPhone nenačíta dáta, kým sa video nespustí. */
async function openVideo(blob) {
  const url = URL.createObjectURL(blob);
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' });
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.style.cssText = 'position:fixed;left:-10px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
  document.body.append(video);
  const close = () => { video.pause(); video.removeAttribute('src'); video.load(); video.remove(); URL.revokeObjectURL(url); };
  video.src = url;
  const ready = waitFor(video, ['loadeddata', 'canplay'], 15000);
  video.play().catch(() => {});
  try {
    await ready;
    if (!video.videoWidth) throw new Error('unplayable');
  } catch (error) {
    close();
    throw error;
  }
  video.pause();
  return { video, close };
}

/** Rovnaký výsledok ako živý VideoScan (onDone), iba z hotového súboru.
 *  Ak prehliadač video nevie prehrať (HEVC z iPhonu), prevedie ho server cez convert(file). */
export async function analyzeVideoFile(file, { maxBytes = Infinity, onProgress, convert, photosOnly = false } = {}) {
  const detector = await loadVideoDetector();
  if (file.size > maxBytes) {
    throw new Error(`Video má ${Math.round(file.size / 1048576)} MB, najviac sa dá ${Math.round(maxBytes / 1048576)} MB. Natoč kratšie video alebo v rozlíšení 1080p.`);
  }
  let source = file;
  let opened;
  try {
    opened = await openVideo(file);
  } catch {
    if (!convert) throw new Error('Toto video prehliadač nevie prehrať. V iPhone nastav Fotoaparát → Formáty → Najkompatibilnejšie a natoč ho znova.');
    onProgress?.(0, 'convert');
    source = await convert(file);
    try { opened = await openVideo(source); }
    catch { throw new Error('Ani prevedené video sa nedá prehrať. Natoč ho znova.'); }
  }
  const { video, close } = opened;
  try {
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration < 2) throw new Error('Video je príliš krátke. Natoč aspoň 5 sekúnd.');
    if (duration > FILE_MAX_SECONDS) throw new Error(`Video je príliš dlhé (najviac ${FILE_MAX_SECONDS} s). Natoč iba otočenie hlavy.`);

    const scan = new VideoScan(video, null, { photosOnly });
    scan.keys = {};
    const segmenters = photosOnly ? null : await loadHairSegmenters().catch(() => null);
    const hairCanvas = document.createElement('canvas');
    const width = video.videoWidth, height = video.videoHeight;
    const step = Math.max(1 / FILE_FPS, duration / MAX_FRAMES);
    const hairEvery = Math.max(1, Math.round(duration / step / HAIR_SAMPLES));
    let analyzed = 0;
    const frames = [];
    const coverage = { min: 0, max: 0 };
    for (let t = 0; t < duration; t += step) {
      const seeked = waitFor(video, ['seeked']);
      video.currentTime = t;
      await seeked.catch(() => {});
      if (video.videoWidth !== width || video.videoHeight !== height) continue;
      const state = scan.assess(detector.detectForVideo(video, performance.now()));
      onProgress?.(t / duration, 'analyze');
      if (!state.face) continue;
      const frame = {
        t: Math.round(t * 1000),
        points: state.points.slice(0, 468).map(({ x, y, z }) => [round(x), round(y), round(z)]),
        matrix: Array.from(state.matrix, round),
      };
      if (segmenters && analyzed++ % hairEvery === 0) {
        try { frame.hair = hairSample(video, state.points, segmenters, hairCanvas); }
        catch (error) { console.warn('Maska vlasov zlyhala', error); }
      }
      frames.push(frame);
      coverage.min = Math.min(coverage.min, state.yaw);
      coverage.max = Math.max(coverage.max, state.yaw);
      if (state.ok) scan.keyframe(state);
    }
    onProgress?.(1, 'analyze');

    const turned = -coverage.min >= SIDE_YAW - 3 && coverage.max >= SIDE_YAW - 3;
    const reason = frames.length < 20
      ? 'Vo videu je málo snímok s dobre viditeľnou tvárou. Drž tvár celú v zábere a v dobrom svetle.'
      : turned ? '' : 'Vo videu chýba otočenie hlavy na obe strany aspoň o 40°.';
    return {
      complete: !reason, reason, source: source === file ? 'file' : 'file-converted',
      // prevedené video je menšie a prehrá ho aj počítač
      video: source, videoSkipped: false,
      ...await scan.selectedFrames(), coverage, durationMs: Math.round(duration * 1000),
      capture: { schema: 1, kind: 'video', width, height, durationMs: Math.round(duration * 1000), frames },
    };
  } finally {
    close();
  }
}
