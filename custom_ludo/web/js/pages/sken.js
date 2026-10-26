// QR → výber App Clipu alebo troch fotografií → súhlas → zvolená metóda.
// Otvára sa z QR kódu: sken.html?token=… (alebo /scan/<token> cez Caddy).
// Kamera funguje iba cez HTTPS (alebo na localhoste).

import * as api from '../api.js';
import { $, textOn, sleep } from '../utils.js';
import { faceFromBlob, loadFaceDetector } from '../components/face-capture.js';

const POSES = [
  { id: 'front', label: 'Spredu', instruction: 'Pozri sa priamo do kamery' },
  { id: 'left', label: 'Vľavo', instruction: 'Otoč hlavu doľava, bokom ku kamere' },
  { id: 'right', label: 'Vpravo', instruction: 'Otoč hlavu doprava, bokom ku kamere' }
];
const MAX_SIDE = 1280;

const app = $('#app');
const screens = {
  method: $('#screen-method'),
  scanner: $('#screen-scanner'),
  consent: $('#screen-consent'),
  camera: $('#screen-camera'),
  review: $('#screen-review'),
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
let scannerUrl = null;
let reconstruction = 'mock';
const shots = {}; // pose → { blob, url }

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

function configureScanner(scanner) {
  try {
    const url = new URL(scanner?.url);
    if (scanner?.available && url.protocol === 'https:' && !url.username && !url.password) scannerUrl = url.href;
  } catch { /* nenakonfigurovaný skener */ }
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const available = !!scannerUrl && appleMobile;
  $('#choose-scanner').disabled = !available;
  $('#appclip-card').classList.toggle('is-unavailable', !available);
  $('#scanner-availability').textContent = !scannerUrl
    ? '3D skener zatiaľ nie je dostupný. Pokračuj tromi fotografiami.'
    : appleMobile
      ? 'Bez inštalácie celej aplikácie. Podporu kamery overí skener po otvorení.'
      : 'Na 3D sken otvor tento QR odkaz na kompatibilnom iPhone. Tu môžeš použiť fotografie.';
}

function updateScannerLink() {
  const link = $('#launch-scanner');
  const enabled = !!scannerUrl && $('#scanner-consent').checked && Date.now() < expiresAt;
  link.setAttribute('aria-disabled', String(!enabled));
  link.tabIndex = enabled ? 0 : -1;
  if (enabled) link.href = scannerUrl;
  else link.removeAttribute('href');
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
}

/** Záber zmenšený na max. 1280 px, JPEG. Neprevracia sa – zrkadlenie rieši server. */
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
    beep(660, 90);
    await sleep(800);
  }
  countdownEl.hidden = true;
  beep(1320, 220);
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
  if (reconstruction === 'landmark') {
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
    beep(220, 300);
    return;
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

/* --- Udalosti --------------------------------------------------------- */
const consent = $('#consent');
const startBtn = $('#start');
$('#choose-photos').addEventListener('click', () => { if (validToken()) show('consent'); });
$('#photos-back').addEventListener('click', () => { if (validToken()) show('method'); });
$('#scanner-back').addEventListener('click', () => { if (validToken()) show('method'); });
$('#scanner-photos').addEventListener('click', () => { if (validToken()) show('consent'); });
$('#choose-scanner').addEventListener('click', () => {
  if (!scannerUrl || !validToken()) return;
  updateScannerLink();
  show('scanner');
});
$('#scanner-consent').addEventListener('change', updateScannerLink);
$('#launch-scanner').addEventListener('click', (event) => {
  if (!validToken() || !$('#scanner-consent').checked || !scannerUrl) {
    event.preventDefault();
    return;
  }
  // Otvorenie App Clipu samo osebe nepotvrdzuje odoslanie skenu.
  $('#scanner-launch-note').hidden = false;
});
consent.addEventListener('change', () => { startBtn.disabled = !consent.checked; });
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
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', .9));
    if (!blob) throw new Error('Nepodarilo sa načítať fotografiu.');
    if (validToken()) await submitShot(blob);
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
    if (reconstruction === 'landmark') {
      $('#screen-consent .lead').textContent = 'Z troch záberov odhadneme tvar tváre a upravíme predlohu hlavy. Odfotíš sa priamo vo webe alebo vyberieš pripravené zábery.';
      POSES[1].instruction = 'Otoč hlavu na jednu stranu asi o 45–60°';
      POSES[2].instruction = 'Otoč hlavu na opačnú stranu asi o 45–60°';
      $('#photo-consent-copy').textContent = 'Súhlasím so spracovaním fotiek a bodov tváre naším serverom na experimentálny 3D odhad hlavy. Fotky neposielame externej AI službe.';
      $('#screen-sent .lead').textContent = 'Vráť sa ku konfigurátoru na počítači. Pripravujeme experimentálny 3D odhad tvojej hlavy.';
      loadFaceDetector().catch(() => { /* Pri fotení zobrazíme chybu s možnosťou skúsiť znova. */ });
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
    configureScanner(info.scanner);
    if (validToken()) show('method');
  } catch {
    show('error');
  }
})();

window.addEventListener('pagehide', stopCamera);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { validToken(); updateScannerLink(); }
});
