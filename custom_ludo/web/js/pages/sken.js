// QR → súhlas → video sken (otočenie hlavy) alebo tri fotografie → kontrola → odoslanie.
// Otvára sa z QR kódu: sken.html?token=… (alebo /scan/<token> cez Caddy).
// Kamera funguje iba cez HTTPS (alebo na localhoste).

import * as api from '../api.js';
import { $, textOn, sleep, escapeHtml } from '../utils.js';
import { faceFromBlob, loadFaceDetector, loadVideoDetector } from '../components/face-capture.js';
import { VideoScan, SIDE_YAW, analyzeVideoFile } from '../components/video-scan.js';

const POSES = [
  { id: 'front', label: 'Spredu', instruction: 'Pozri sa priamo do kamery' },
  { id: 'left', label: 'Vľavo', instruction: 'Otoč hlavu doľava, bokom ku kamere' },
  { id: 'right', label: 'Vpravo', instruction: 'Otoč hlavu doprava, bokom ku kamere' }
];
const MAX_SIDE = 1280;

const app = $('#app');
const screens = {
  consent: $('#screen-consent'),
  camera: $('#screen-camera'),
  photoCrop: $('#screen-photo-crop'),
  review: $('#screen-review'),
  video: $('#screen-video'),
  videoReview: $('#screen-video-review'),
  sent: $('#screen-sent'),
  error: $('#screen-error')
};
const video = $('#video');
const shutter = $('#shutter');
const instruction = $('#instruction');
const countdownEl = $('#countdown');
const checking = $('#checking');
const alertCard = $('#alert');

let token = new URLSearchParams(location.search).get('token') || location.pathname.split('/scan/')[1] || '';
let stream = null;
let audio = null;
let poseIndex = 0;
let expiresAt = Infinity;
let reconstruction = 'mock';
const shots = {}; // pose → { blob, url }

const previewButtons = document.querySelectorAll('.viewfinder__mirror');
let mirrorPreview = false;
try { mirrorPreview = localStorage.getItem('hravo-mirror-preview') === 'true'; } catch { /* storage unavailable */ }

function updatePreviewOrientation() {
  previewButtons.forEach((button) => {
    button.parentElement.toggleAttribute('data-mirrored', mirrorPreview);
    button.setAttribute('aria-pressed', String(mirrorPreview));
  });
}

previewButtons.forEach((button) => button.addEventListener('click', () => {
  mirrorPreview = !mirrorPreview;
  try { localStorage.setItem('hravo-mirror-preview', String(mirrorPreview)); } catch { /* storage unavailable */ }
  updatePreviewOrientation();
}));
updatePreviewOrientation();

function show(name) {
  Object.entries(screens).forEach(([key, el]) => { el.hidden = key !== name; });
  window.scrollTo(0, 0);
}

function validToken() {
  if (Date.now() < expiresAt) return true;
  stopCamera();
  show('error');
  return false;
}

function setPlayer(name, color) {
  app.style.setProperty('--c', color);
  app.style.setProperty('--fg', textOn(color));
  $('#player-name').textContent = name;
}

/* --- Zvuk: pri bočnom zábere hráč nevidí obrazovku ------------------- */
function beep(freq = 880, ms = 120) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  } catch { /* bez zvuku */ }
}

/* --- Haptika: pri otáčaní hlavy je vibrácia v ruke istejšia ako zvuk ------ */
// Motívy: krátke ťuknutie = odpočet, dvojité = urob ďalší krok, dlhé = strana hotová,
// trojité s dlhým koncom = hotovo, jedno dlhé = chyba. Pípnutie znie súčasne.
const MOTIFS = {
  tick: { tone: [520, 80], buzz: [25] },
  shutter: { tone: [1320, 220], buzz: [70] },
  start: { tone: [660, 140], buzz: [40, 60, 40] },
  turn: { tone: [880, 140], buzz: [60, 80, 60] },
  side: { tone: [1100, 140], buzz: [160] },
  center: { tone: [1320, 140], buzz: [160, 90, 160] },
  done: { tone: [1560, 260], buzz: [60, 50, 60, 50, 220] },
  success: { tone: [1320, 200], buzz: [50, 40, 50, 40, 160] },
  nudge: { buzz: [20, 70, 20] },
  error: { tone: [220, 300], buzz: [350] }
};
let switchLabel = null;

/** iOS Safari nemá navigator.vibrate; prepnutie <input switch> (iOS 18+) ťukne Taptic Engine. */
function iosTap() {
  if (!('switch' in HTMLInputElement.prototype)) return false;
  if (!switchLabel) {
    switchLabel = document.createElement('label');
    switchLabel.setAttribute('aria-hidden', 'true');
    switchLabel.style.cssText = 'position:fixed;left:-100px;top:0;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    switchLabel.append(input);
    document.body.append(switchLabel);
  }
  switchLabel.click();
  return true;
}

function buzz(pattern) {
  try {
    if (navigator.vibrate) { navigator.vibrate(pattern); return; }
    // vzor [zap, pauza, zap…] → jedno ťuknutie na začiatku každého zapnutia
    let at = 0;
    pattern.forEach((ms, i) => {
      if (i % 2 === 0) setTimeout(iosTap, at);
      at += ms;
    });
  } catch { /* bez haptiky */ }
}

function feedback(name) {
  const motif = MOTIFS[name];
  if (motif.tone) beep(...motif.tone);
  buzz(motif.buzz);
}

/* --- Kamera ----------------------------------------------------------- */
async function startCamera() {
  $('#camera-note').hidden = true;
  shutter.disabled = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } },
      audio: false
    });
    video.srcObject = stream;
    await video.play();
    video.parentElement.querySelector('.viewfinder__mirror').hidden = false;
    $('#fallback').hidden = true;
    shutter.disabled = false;
    return true;
  } catch {
    $('#fallback').hidden = false;
    $('#camera-note').hidden = false;
    shutter.disabled = !api.USE_MOCK;
    return false;
  }
}

function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  previewButtons.forEach((button) => { button.hidden = true; });
}

/** Záber JPEG zo snímača, max. 1280 px. Orientácia náhľadu sa do záberu neprenáša. */
function capture() {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    if (stream && video.videoWidth) {
      const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    } else {
      // bez kamery (ukážka): sivý zástupný záber
      canvas.width = 720;
      canvas.height = 960;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#8A8A94';
      ctx.fillRect(0, 0, 720, 960);
      ctx.fillStyle = '#5A5A66';
      ctx.beginPath();
      ctx.ellipse(360, 380, 150, 190, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
  });
}

/* --- Priebeh skenu ---------------------------------------------------- */
function renderProgress() {
  $('#shot-progress').innerHTML = POSES.map((p, i) => {
    const cls = i < poseIndex ? 'is-done' : i === poseIndex ? 'is-active' : '';
    return `<div class="${cls}"><span class="bar"></span><span>${p.label}${i < poseIndex ? ' ✓' : ''}</span></div>`;
  }).join('');
  instruction.textContent = POSES[poseIndex].instruction;
}

async function takeShot() {
  if (!validToken()) return;
  shutter.disabled = true;
  $('#upload-shot').disabled = true;
  alertCard.hidden = true;
  for (const n of [3, 2, 1]) {
    countdownEl.hidden = false;
    countdownEl.textContent = n;
    feedback('tick');
    await sleep(800);
  }
  countdownEl.hidden = true;
  feedback('shutter');
  const flash = $('#flash');
  flash.classList.add('is-on');
  setTimeout(() => flash.classList.remove('is-on'), 60);

  if (!validToken()) return;
  await submitShot(await capture());
}

async function submitShot(blob) {
  const pose = POSES[poseIndex].id;
  checking.hidden = false;
  shutter.hidden = true;
  $('#upload-shot').disabled = true;

  let res;
  let face = null;
  if (reconstruction === 'landmark' || reconstruction === 'triposr-multiview') {
    try { face = await faceFromBlob(blob); }
    catch (err) { res = { ok: false, reason: err.message || 'Tvár sa nepodarilo načítať. Skús to znova.' }; }
  }
  if (!res) {
    try { res = await api.uploadShot(token, pose, blob, face); }
    catch (err) { res = { ok: false, reason: err.status ? err.message : 'Záber sa nepodarilo odoslať. Skontroluj pripojenie.' }; }
  }

  checking.hidden = true;
  shutter.hidden = false;
  shutter.disabled = !stream && !api.USE_MOCK;
  $('#upload-shot').disabled = false;

  if (!res.ok) {
    $('#alert-reason').textContent = res.reason || 'Záber nie je v poriadku.';
    alertCard.hidden = false;
    $('#oval').style.setProperty('--oval', 'var(--red)');
    feedback('error');
    return false;
  }

  $('#oval').style.removeProperty('--oval');
  if (shots[pose]) URL.revokeObjectURL(shots[pose].url);
  shots[pose] = { blob, url: URL.createObjectURL(blob) };
  poseIndex += 1;
  if (poseIndex < POSES.length) {
    renderProgress();
  } else {
    stopCamera();
    showReview();
  }
  return true;
}

function showReview() {
  $('#review-grid').innerHTML = POSES.map((p) => `
    <figure>
      <div class="thumb"><img src="${shots[p.id].url}" alt="Záber ${p.label.toLowerCase()}"></div>
      <figcaption>${p.label}</figcaption>
    </figure>`).join('');
  show('review');
}

async function restart() {
  if (!validToken()) return;
  poseIndex = 0;
  alertCard.hidden = true;
  renderProgress();
  show('camera');
  await startCamera();
}

/* --- Video sken --------------------------------------------------------- */
const PHASE_TEXT = {
  preview: 'Daj tvár do oválu a stlač Spustiť',
  front: 'Pozri sa priamo do kamery',
  sideA: 'Pomaly otoč hlavu na jednu stranu',
  sideB: 'Teraz pomaly na druhú stranu',
  center: 'A späť priamo do kamery',
  done: 'Hotovo, spracúvam video…'
};
const PHASE_MOTIF = { front: 'start', sideA: 'turn', sideB: 'side', center: 'center', done: 'done' };
const NUDGE_MS = 1500;
const STATUS_ICON = { ok: 'i-check', warn: 'i-info', fail: 'i-x' };
let videoScan = null;
let videoResult = null;
let videoUrls = [];
let videoPhase = 'preview';
let lastNudge = 0;
let videoMode = 'live';        // live = kamera v prehliadači, file = video z aplikácie Fotoaparát
let videoMaxBytes = Infinity;
let videoConvert = false;
const liveCamera = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;

function videoInstruction(text) { $('#video-instruction').textContent = text; }

async function startVideoScan() {
  if (!validToken()) return;
  videoMode = 'live';
  stopVideoScan();
  show('video');
  $('#video-start').disabled = true;
  $('#video-start').hidden = false;
  $('#video-cancel').hidden = true;
  $('#video-camera-note').hidden = true;
  $('#rec').hidden = true;
  renderLive({ face: false, coverage: { min: 0, max: 0 } });
  videoInstruction('Spúšťam kameru…');
  const live = $('#video-live');
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    live.srcObject = stream;
    await live.play();
    live.parentElement.querySelector('.viewfinder__mirror').hidden = false;
  } catch {
    $('#video-camera-note').hidden = false;
    videoInstruction('Kamera nie je dostupná');
    return;
  }
  videoInstruction('Načítavam kontrolu tváre…');
  videoScan = new VideoScan(live, stream, {
    onUpdate: renderLive, onPhase: onVideoPhase, onDone: onVideoDone,
    photosOnly: reconstruction === 'triposr-multiview'
  });
  try {
    await videoScan.prepare();
  } catch {
    videoInstruction('Kontrolu tváre sa nepodarilo načítať. Obnov stránku.');
    return;
  }
  onVideoPhase('preview');
  $('#video-start').disabled = false;
}

function stopVideoScan() {
  videoScan?.stop();
  videoScan = null;
  stopCamera();
}

function renderLive(state) {
  const pos = (yaw) => `${50 + Math.max(-60, Math.min(60, yaw)) / 60 * 50}%`;
  const cov = state.coverage || { min: 0, max: 0 };
  $('#yaw-fill').style.left = pos(cov.min);
  $('#yaw-fill').style.right = `calc(100% - ${pos(cov.max)})`;
  $('#yaw-needle').hidden = !state.face;
  if (state.face) $('#yaw-needle').style.left = pos(state.yaw);
  const checks = {
    face: state.face,
    size: state.face ? state.size >= .26 && state.size <= .72 : null,
    light: state.face && state.light != null ? state.light >= 60 && state.light <= 215 : null,
    tilt: state.face ? state.tilt <= 18 : null
  };
  $('#live-checks').querySelectorAll('[data-check]').forEach((li) => {
    const value = checks[li.dataset.check];
    li.dataset.state = value === null ? 'unknown' : value ? 'ok' : 'bad';
  });
  $('#video-oval').style.setProperty('--oval', state.ok ? '#5FD394' : state.face ? 'var(--yellow)' : 'var(--paper)');
  if (state.recording) {
    const sec = Math.floor(state.elapsed / 1000);
    $('#rec-time').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }
  if (videoPhase === 'done' || !videoScan?.detector) return;
  // počas otáčania nechávame pokyn, inak ukážeme, čo treba opraviť
  const turning = videoPhase === 'sideA' || videoPhase === 'sideB';
  const problem = !state.ok && state.message && !(turning && state.face);
  videoInstruction(problem ? state.message : PHASE_TEXT[videoPhase]);
  // počas nahrávania jemné dvojité ťuknutie: pozri na displej, niečo treba opraviť
  if (problem && state.recording && performance.now() - lastNudge > NUDGE_MS) {
    lastNudge = performance.now();
    feedback('nudge');
  }
}

function onVideoPhase(phase) {
  videoPhase = phase;
  videoInstruction(PHASE_TEXT[phase]);
  if (PHASE_MOTIF[phase]) feedback(PHASE_MOTIF[phase]);
}

async function recordVideo() {
  if (!videoScan || !validToken()) return;
  $('#video-start').hidden = true;
  const countdown = $('#video-countdown');
  for (const n of [3, 2, 1]) {
    countdown.hidden = false;
    countdown.textContent = n;
    feedback('tick');
    await sleep(800);
    if (!videoScan) { countdown.hidden = true; return; }
  }
  countdown.hidden = true;
  $('#rec').hidden = false;
  $('#video-cancel').hidden = false;
  videoScan.start();
}

function onVideoDone(result) {
  stopVideoScan();
  videoResult = result;
  showVideoReview(result);
}

function checkItem({ status, label, detail }) {
  return `<li class="check-list__item is-${status}">
    <span class="check-list__icon"><svg class="icon icon--sm" aria-hidden="true"><use href="assets/icons.svg#${STATUS_ICON[status]}"></use></svg></span>
    <span><strong>${escapeHtml(label)}</strong><br><span class="small">${escapeHtml(detail)}</span></span>
  </li>`;
}

function showVideoReview(result) {
  videoUrls.forEach((url) => URL.revokeObjectURL(url));
  videoUrls = [];
  const playback = $('#video-playback');
  playback.hidden = !result.video;
  if (result.video) {
    const url = URL.createObjectURL(result.video);
    videoUrls.push(url);
    playback.src = url;
  } else playback.removeAttribute('src');
  const labels = { front: 'Spredu', left: 'Jedna strana', right: 'Druhá strana' };
  $('#video-keyframes').innerHTML = Object.entries(labels).filter(([k]) => result.keyframes[k]).map(([k, label]) => {
    const url = URL.createObjectURL(result.keyframes[k]);
    videoUrls.push(url);
    return `<figure><div class="thumb"><img src="${url}" alt="Snímka z videa – ${label.toLowerCase()}"></div><figcaption>${label}</figcaption></figure>`;
  }).join('');

  const frames = result.capture.frames.length;
  const side = (v) => Math.round(Math.abs(v));
  const checks = [
    { status: side(result.coverage.min) >= SIDE_YAW - 3 ? 'ok' : 'fail', label: 'Otočenie na jednu stranu', detail: `${side(result.coverage.min)}° (cieľ aspoň ${SIDE_YAW}°)` },
    { status: side(result.coverage.max) >= SIDE_YAW - 3 ? 'ok' : 'fail', label: 'Otočenie na druhú stranu', detail: `${side(result.coverage.max)}° (cieľ aspoň ${SIDE_YAW}°)` },
    { status: frames >= 40 ? 'ok' : frames >= 20 ? 'warn' : 'fail', label: 'Snímky s tvárou', detail: `${frames} snímok za ${(result.durationMs / 1000).toFixed(1)} s` }
  ];
  $('#video-checks').innerHTML = checks.map(checkItem).join('');
  const skipped = result.source === 'file-converted' ? ' Video sme previedli do formátu, ktorý prehrá každý prehliadač.' : '';
  setVideoReview(result.complete ? 'Video je natočené' : 'Nedokončené', result.complete ? 'Skontroluj video.' : 'Otočenie nie je dokončené.',
    (result.complete ? 'Na telefóne sme skontrolovali iba základ. Server vyhodnotí celé video a výsledok uvidíš aj na počítači.' : result.reason) + skipped,
    result.complete ? 'status--done' : 'status--error');
  $('#video-review-error').hidden = true;
  $('#video-send').hidden = false;
  $('#video-send').disabled = frames < 20;
  $('#video-send').textContent = 'Odoslať na vyhodnotenie';
  $('#video-retake').hidden = false;
  $('#video-retake').textContent = videoMode === 'file' ? 'Vybrať iné video' : 'Natočiť znova';
  $('#video-retake').classList.toggle('btn--primary', !result.complete);
  $('#video-photos').hidden = true;
  if (reconstruction === 'triposr-multiview') {
    const ready = POSES.every(({ id }) => result.keyframes[id] && result.keyFaces[id]);
    setVideoReview(ready ? 'Snímky vybraté' : 'Chýba vhodný záber',
      ready ? 'Skontroluj tri snímky.' : 'Skús otočenie znova.',
      ready ? 'Na vytvorenie figúrky odošleme iba tieto tri snímky.'
        : 'Potrebujeme ostrý čelný záber a záber z oboch strán. Otáčaj hlavu pomaly a drž ju celú v zábere.',
      ready ? 'status--done' : 'status--error');
    $('#video-checks').innerHTML = '';
    $('#video-send').disabled = !ready;
    $('#video-send').textContent = 'Vytvoriť figúrku';
    $('#video-photos').hidden = ready;
  }
  show('videoReview');
}

function chooseVideoFile() {
  if (!validToken()) return;
  stopVideoScan();
  $('#video-file').click();
}

async function analyzeFile(file) {
  videoMode = 'file';
  show('videoReview');
  setVideoReview('Analyzujem video', 'Prechádzam video…', 'Hľadám tvár na každej snímke. Pri dlhšom videu to môže trvať aj pol minúty.', 'status--generating');
  $('#video-playback').hidden = true;
  $('#video-keyframes').innerHTML = '';
  $('#video-checks').innerHTML = '';
  $('#video-review-error').hidden = true;
  for (const id of ['#video-send', '#video-retake', '#video-photos']) $(id).hidden = true;
  try {
    const result = await analyzeVideoFile(file, {
      maxBytes: videoMaxBytes,
      photosOnly: reconstruction === 'triposr-multiview',
      convert: videoConvert ? (f) => api.convertVideo(token, f) : null,
      onProgress: (f, stage) => {
        $('#video-review-lead').textContent = stage === 'convert'
          ? 'Tento formát prehliadač nevie prehrať, prevádzam video na počítači… (môže to trvať pol minúty)'
          : `Hľadám tvár na každej snímke… ${Math.round(f * 100)} %`;
      }
    });
    videoResult = result;
    showVideoReview(result);
  } catch (err) {
    feedback('error');
    setVideoReview('Chyba', 'Video sa nepodarilo spracovať.', err.message || 'Skús iné video.', 'status--error');
    $('#video-retake').hidden = false;
    $('#video-retake').classList.add('btn--primary');
    $('#video-photos').hidden = false;
  }
}

function setVideoReview(status, title, lead, cls) {
  const chip = $('#video-review-status');
  chip.textContent = status;
  chip.className = `status ${cls}`;
  $('#video-review-title').textContent = title;
  $('#video-review-lead').textContent = lead;
}

async function sendVideo() {
  if (!videoResult || !validToken()) return;
  const btn = $('#video-send');
  btn.disabled = true;
  btn.textContent = 'Odosielam a vyhodnocujem…';
  $('#video-review-error').hidden = true;
  let res;
  try {
    if (reconstruction === 'triposr-multiview') {
      for (const { id, label } of POSES) {
        const shot = await api.uploadShot(token, id, videoResult.keyframes[id], videoResult.keyFaces[id]);
        if (!shot.ok) throw new Error(`${label}: ${shot.reason}`);
      }
      await api.finishScan(token);
      feedback('success');
      $('#screen-sent .lead').textContent = 'Pripravujeme náhľad figúrky a STL z troch snímok videa.';
      show('sent');
      return;
    }
    res = await api.uploadVideo(token, videoResult);
  } catch (err) {
    btn.disabled = false;
    btn.textContent = reconstruction === 'triposr-multiview' ? 'Vytvoriť figúrku' : 'Odoslať na vyhodnotenie';
    $('#video-review-error').hidden = false;
    $('#video-review-error').textContent = err.status || reconstruction === 'triposr-multiview'
      ? err.message : 'Video sa nepodarilo odoslať. Skontroluj pripojenie a skús to znova.';
    return;
  }
  const evaluation = res.evaluation;
  $('#video-checks').innerHTML = evaluation.checks.map(checkItem).join('');
  btn.hidden = true;
  if (res.ok) {
    feedback('success');
    setVideoReview(`Prijaté · ${evaluation.score} / 100`, 'Video sken je prijatý!',
      `${evaluation.summary} Vráť sa k počítaču – v konfigurátore uvidíš vyhodnotenie aj 3D odhad hlavy.`, 'status--done');
    $('#video-retake').hidden = true;
  } else {
    feedback('error');
    setVideoReview('Treba zopakovať', 'Záber treba zopakovať.', evaluation.summary, 'status--error');
    $('#video-retake').classList.add('btn--primary');
    $('#video-photos').hidden = false;
  }
}

/* --- Udalosti --------------------------------------------------------- */
const consent = $('#consent');
const startBtn = $('#start');
consent.addEventListener('change', () => {
  startBtn.disabled = !consent.checked;
  $('#start-video').disabled = !consent.checked;
  $('#upload-video').disabled = !consent.checked;
});
$('#start-video').addEventListener('click', () => {
  beep(0, 1); // odomknúť zvuk na iOS po dotyku
  startVideoScan();
});
$('#upload-video').addEventListener('click', chooseVideoFile);
$('#video-upload-instead').addEventListener('click', chooseVideoFile);
$('#video-file').addEventListener('change', (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (file && validToken()) analyzeFile(file);
});
$('#video-start').addEventListener('click', recordVideo);
$('#video-cancel').addEventListener('click', startVideoScan);
$('#video-retake').addEventListener('click', () => (videoMode === 'file' ? chooseVideoFile() : startVideoScan()));
$('#video-send').addEventListener('click', sendVideo);
$('#video-photos').addEventListener('click', () => { stopVideoScan(); restart(); });
startBtn.addEventListener('click', async () => {
  beep(0, 1); // odomknúť zvuk na iOS po dotyku
  await restart();
});
shutter.addEventListener('click', takeShot);
$('#retake').addEventListener('click', () => {
  alertCard.hidden = true;
  if (stream || api.USE_MOCK) takeShot();
  else $('#photo-file').click();
});
$('#rescan').addEventListener('click', restart);
$('#upload-shot').addEventListener('click', () => { if (validToken()) $('#photo-file').click(); });

const cropCanvas = $('#crop-preview');
const cropContext = cropCanvas.getContext('2d');
const cropZoom = $('#crop-zoom');
const cropError = $('#crop-error');
const cropConfirm = $('#crop-confirm');
let cropImage = null;
let cropX = 0;
let cropY = 0;
let cropDrag = null;

function drawCrop() {
  const { width, height } = cropCanvas;
  const scale = Math.min(width / cropImage.naturalWidth, height / cropImage.naturalHeight) * Number(cropZoom.value);
  const imageWidth = cropImage.naturalWidth * scale;
  const imageHeight = cropImage.naturalHeight * scale;
  cropContext.fillStyle = '#e2e2e2';
  cropContext.fillRect(0, 0, width, height);
  cropContext.drawImage(cropImage, width / 2 + (cropX - .5) * imageWidth,
    height / 2 + (cropY - .5) * imageHeight, imageWidth, imageHeight);
  return { imageWidth, imageHeight };
}

function moveCrop(dx, dy) {
  const { imageWidth, imageHeight } = drawCrop();
  cropX = Math.max(-.5, Math.min(.5, cropX + dx / imageWidth));
  cropY = Math.max(-.5, Math.min(.5, cropY + dy / imageHeight));
  drawCrop();
}

cropZoom.addEventListener('input', drawCrop);
cropCanvas.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  cropDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  cropCanvas.setPointerCapture(event.pointerId);
});
cropCanvas.addEventListener('pointermove', (event) => {
  if (cropDrag?.id !== event.pointerId) return;
  const scale = cropCanvas.width / cropCanvas.clientWidth;
  moveCrop((event.clientX - cropDrag.x) * scale, (event.clientY - cropDrag.y) * scale);
  cropDrag.x = event.clientX;
  cropDrag.y = event.clientY;
});
cropCanvas.addEventListener('lostpointercapture', () => { cropDrag = null; });
cropCanvas.addEventListener('keydown', (event) => {
  const delta = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[event.key];
  if (!delta) return;
  event.preventDefault();
  moveCrop(...delta);
});
$('#crop-cancel').addEventListener('click', () => {
  cropImage = null;
  alertCard.hidden = true;
  show('camera');
});
cropConfirm.addEventListener('click', async () => {
  if (!validToken()) return;
  cropConfirm.disabled = true;
  cropError.hidden = true;
  try {
    const blob = await new Promise((resolve) => cropCanvas.toBlob(resolve, 'image/jpeg', .92));
    if (!blob) throw new Error('Výrez sa nepodarilo pripraviť. Skús to znova.');
    if (!validToken()) return;
    show('camera');
    alertCard.hidden = true;
    if (await submitShot(blob)) {
      cropImage = null;
    } else {
      cropError.textContent = $('#alert-reason').textContent;
      cropError.hidden = false;
      show('photoCrop');
      cropError.scrollIntoView({ block: 'nearest' });
    }
  } catch (error) {
    cropError.textContent = error.message;
    cropError.hidden = false;
    show('photoCrop');
  } finally {
    cropConfirm.disabled = false;
  }
});

$('#photo-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file || !validToken()) return;
  const url = URL.createObjectURL(file);
  shutter.disabled = true;
  $('#upload-shot').disabled = true;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!validToken()) return;
    cropImage = image;
    cropX = 0;
    cropY = 0;
    cropZoom.value = '1';
    cropError.hidden = true;
    drawCrop();
    show('photoCrop');
  } catch {
    $('#alert-reason').textContent = 'Fotografiu sa nepodarilo načítať. Vyber obrázok vo formáte JPEG alebo PNG.';
    alertCard.hidden = false;
  } finally {
    URL.revokeObjectURL(url);
    event.target.value = '';
    shutter.disabled = !stream && !api.USE_MOCK;
    $('#upload-shot').disabled = false;
  }
});
$('#send').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Odosielam…';
  try {
    await api.finishScan(token);
    show('sent');
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Odoslať';
    $('#review-error').hidden = false;
    $('#review-error').textContent = err.message || 'Odoslanie zlyhalo. Skús to znova.';
  }
});

/* --- Štart ------------------------------------------------------------ */
(async function init() {
  if (!token) {
    // otvorené priamo bez QR – ukážkový režim
    if (api.USE_MOCK) {
      const t = await api.createScanToken(4);
      token = t.token;
    } else {
      show('error');
      return;
    }
  }
  try {
    const info = await api.getScanInfo(token);
    expiresAt = info.expiresAt;
    reconstruction = info.reconstruction || 'mock';
    if (reconstruction === 'triposr') {
      POSES.splice(1);
      $('#screen-consent .scan-body > .eyebrow').textContent = 'jedna fotografia';
      $('#screen-consent .scan-title').textContent = 'Fotografia spredu';
      $('#screen-consent .lead').textContent = 'Odfotíš sa alebo nahráš portrét s celou hlavou. Z fotografie pripravíme 3D figúrku.';
      $('#screen-consent .tips + .note').textContent = 'Tvar bokov a zadnej časti hlavy model odhadne.';
      $('#photo-consent-copy').textContent = 'Súhlasím so spracovaním fotografie na vytvorenie 3D figúrky. Fotku neposielame externej AI službe.';
      $('#screen-review .status').textContent = 'Záber prijatý';
      $('#screen-review h1').textContent = 'Skontroluj fotografiu';
      $('#screen-review h1 + p').textContent = 'Skontroluj, či je viditeľná celá hlava vrátane vlasov a brady.';
      $('#screen-sent .lead').textContent = 'Vráť sa ku konfigurátoru. Pripravujeme náhľad figúrky a STL na tlač.';
    } else if (reconstruction === 'landmark' || reconstruction === 'triposr-multiview') {
      $('#screen-consent .lead').textContent = reconstruction === 'triposr-multiview'
        ? 'Nahraj čelný portrét a dva zábery s hlavou otočenou asi o 45–60° na opačné strany. Na všetkých fotkách zachovaj rovnaký výraz a vzdialenosť.'
        : 'Z troch záberov odhadneme tvar tváre a upravíme predlohu hlavy. Odfotíš sa priamo vo webe alebo vyberieš pripravené zábery.';
      if (reconstruction === 'triposr-multiview') {
        $('#screen-consent .tips + .note').textContent = 'Bočné zábery spresnia hĺbku tváre. Zátylok model odhadne.';
      }
      POSES[1].instruction = 'Otoč hlavu na jednu stranu asi o 45–60°';
      POSES[2].instruction = 'Otoč hlavu na opačnú stranu asi o 45–60°';
      $('#photo-consent-copy').textContent = 'Súhlasím so spracovaním fotiek a bodov tváre naším serverom na experimentálny 3D odhad hlavy. Fotky neposielame externej AI službe.';
      $('#screen-sent .lead').textContent = 'Vráť sa ku konfigurátoru na počítači. Pripravujeme experimentálny 3D odhad tvojej hlavy.';
      loadFaceDetector().catch(() => { /* Pri fotení zobrazíme chybu s možnosťou skúsiť znova. */ });
      if (info.video && reconstruction === 'triposr-multiview') {
        $('#screen-consent .scan-title').textContent = 'Video alebo tri fotografie';
        $('#screen-consent .lead').textContent = 'Pozri sa spredu, pomaly otoč hlavu na jednu stranu, na druhú a späť. Z krátkeho videa vyberieme tri snímky na figúrku.';
        $('#photo-consent-copy').textContent = 'Súhlasím so spracovaním troch snímok a bodov tváre na vytvorenie figúrky. Celé video zostáva v prehliadači.';
        $('#upload-video').hidden = false;
        if (liveCamera) $('#start-video').hidden = false;
        startBtn.textContent = 'Použiť tri fotografie';
      } else if (info.video) {
        $('#screen-consent .eyebrow + .scan-title').textContent = 'Krátke video otočenia hlavy.';
        $('#screen-consent .scan-body > .eyebrow').textContent = 'video sken';
        $('#screen-consent .lead').textContent = 'Pozrieš sa do kamery a pomaly otočíš hlavu na jednu a druhú stranu. Telefón ťa navedie pípnutím, server z videa vypočíta tvar tváre. Môžeš použiť aj 3 fotografie.';
        $('#photo-consent-copy').textContent = 'Súhlasím so spracovaním videa, fotiek a bodov tváre naším serverom na experimentálny 3D odhad hlavy. Nič neposielame externej AI službe.';
        videoMaxBytes = (info.videoMaxMb || 100) * 1048576;
        videoConvert = !!info.videoConvert;
        $('#upload-video').hidden = false;
        if (liveCamera) $('#start-video').hidden = false;
        else {
          // bez HTTPS: video z aplikácie Fotoaparát je hlavná cesta
          $('#upload-video').classList.add('btn--primary');
          $('#video-file-note').hidden = false;
          $('#screen-consent .tips li:last-child').hidden = true; // pípanie je iba pri živom natáčaní
          $('#screen-consent .lead').textContent = 'Natočíš krátke video otočenia hlavy fotoaparátom a nahráš ho. Z videa vypočítame tvar tváre. Môžeš použiť aj 3 fotografie.';
        }
        startBtn.classList.remove('btn--primary', 'btn--lg');
        startBtn.classList.add('btn--flat');
        startBtn.textContent = 'Použiť radšej 3 fotografie';
        loadVideoDetector().catch(() => { /* Chybu ukážeme na obrazovke videa. */ });
      }
    } else if (api.USE_MOCK) {
      $('#photo-consent-copy').textContent = 'Súhlasím s ukážkou. Fotky zostanú iba v tomto prehliadači, nikam sa neposielajú a osobná 3D podoba nevznikne.';
    } else if (reconstruction === 'mock') {
      $('#photo-consent-copy').textContent = 'Súhlasím s odoslaním fotografií do testovacieho backendu. Tento ukážkový režim nevytvára moju osobnú 3D podobu.';
    }
    setPlayer(info.name, info.color);
    if (info.submitted) {
      $('#screen-sent h1').textContent = 'Sken už je odoslaný';
      $('#screen-sent .lead').textContent = 'Vráť sa ku konfigurátoru na počítači a skontroluj stav hráča.';
      show('sent');
      return;
    }
    if (validToken()) show('consent');
  } catch {
    show('error');
  }
})();

window.addEventListener('pagehide', stopVideoScan);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) validToken();
});
