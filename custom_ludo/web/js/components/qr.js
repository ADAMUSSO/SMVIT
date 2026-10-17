// QR kód pre sken mobilom.
// Ak je načítaná knižnica qrcode-generator (window.qrcode), vykreslí skutočný QR kód.
// Inak zobrazí zástupný vzor, aby stránka fungovala aj bez internetu.

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function placeholderMatrix(text, n = 25) {
  let x = hash(text) || 1;
  const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return x / 4294967296; };
  const finder = (r, c) => {
    for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
      if (r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7) {
        const rr = r - r0, cc = c - c0;
        return rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4);
      }
    }
    return null;
  };
  const m = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      const f = finder(r, c);
      const sep = (r === 7 && (c < 8 || c > n - 9)) || (c === 7 && (r < 8 || r > n - 9)) ||
                  (r === n - 8 && c < 8) || (c === n - 8 && r < 8);
      row.push(f !== null ? f : sep ? false : rnd() > 0.52);
    }
    m.push(row);
  }
  return m;
}

function realMatrix(text) {
  if (typeof window.qrcode !== 'function') return null;
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

export function renderQR(el, text) {
  const matrix = realMatrix(text) || placeholderMatrix(text);
  el.classList.add('qr');
  el.style.setProperty('--n', matrix.length);
  el.innerHTML = matrix.flat().map((on) => `<span${on ? ' class="on"' : ''}></span>`).join('');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'QR kód s odkazom na sken mobilom');
}
