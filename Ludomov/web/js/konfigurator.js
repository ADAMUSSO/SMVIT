(function () {
const { loadTerrain, PLAYER_COLORS, elevationText } = window.Ludomov;

const players = [
  { name: 'Tomáš', address: 'Hlavná 21, Košice', photo: '' },
  { name: 'Mama', address: '', photo: '' },
  { name: 'Babka', address: '', photo: '' },
  { name: '', address: '', photo: '' }
];

const form = document.getElementById('players');
const tpl = document.getElementById('player-tpl');
const statusEl = document.getElementById('status');
const nextBtn = document.getElementById('next');
const nextNote = document.getElementById('next-note');
let board = null;
let pending = null;

const plural = (n, one, few) => n + ' ' + (n === 1 ? one : few);

function updateStatus() {
  const missing = [];
  const noPhoto = players.filter((p) => !p.photo).length;
  const noAddr = players.filter((p) => !p.address.trim()).length;
  const noName = players.filter((p) => !p.name.trim()).length;
  if (noPhoto) missing.push(plural(noPhoto, 'fotka', 'fotky'));
  if (noAddr) missing.push(plural(noAddr, 'adresa', 'adresy'));
  if (noName) missing.push(plural(noName, 'meno', 'mená'));
  const ready = missing.length === 0;
  statusEl.classList.toggle('is-ready', ready);
  statusEl.textContent = ready ? 'Všetko je pripravené. Takto bude vyzerať vaša 3D doska.' : 'Ešte chýba: ' + missing.join(', ') + '.';
  nextBtn.disabled = !ready;
  nextNote.hidden = true;
}

function refreshBoard() {
  if (!board) return;
  clearTimeout(pending);
  pending = setTimeout(() => board.setPlayers(players), 120);
}

players.forEach((p, i) => {
  const col = PLAYER_COLORS[i];
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.style.setProperty('--c', col.hex);
  const title = 'HRÁČ 0' + (i + 1) + ' · ' + col.name.toUpperCase();
  node.querySelector('legend').textContent = 'Hráč ' + (i + 1) + ', ' + col.name + ' farba';
  node.querySelector('.player__title').textContent = title;

  const file = node.querySelector('input[type=file]');
  file.id = 'foto-' + i;
  const circle = node.querySelector('.photo__circle');
  const photoLabel = node.querySelector('.photo__label');
  file.addEventListener('change', () => {
    const f = file.files && file.files[0];
    if (!f) return;
    if (p.photo) URL.revokeObjectURL(p.photo);
    p.photo = URL.createObjectURL(f);
    circle.innerHTML = '';
    const img = document.createElement('img');
    img.src = p.photo;
    img.alt = 'Fotka hráča ' + (i + 1);
    circle.appendChild(img);
    circle.classList.add('has-photo');
    photoLabel.textContent = 'Zmeniť fotku';
    updateStatus();
    refreshBoard();
  });

  const nameIn = node.querySelector('.in-name');
  nameIn.id = 'meno-' + i;
  node.querySelector('.lbl-name').htmlFor = nameIn.id;
  nameIn.value = p.name;
  nameIn.addEventListener('input', () => { p.name = nameIn.value; updateStatus(); refreshBoard(); });

  const addrIn = node.querySelector('.in-addr');
  addrIn.id = 'adresa-' + i;
  node.querySelector('.lbl-addr').htmlFor = addrIn.id;
  addrIn.value = p.address;
  addrIn.addEventListener('input', () => { p.address = addrIn.value; updateStatus(); refreshBoard(); });

  form.appendChild(node);
});

loadTerrain().then((terrain) => {
  form.querySelectorAll('.field__hint').forEach((el, i) => {
    el.textContent = 'Výrez v prototype: ' + terrain[i].label + ' · ' + elevationText(terrain[i]);
  });
}).catch(() => {});

nextBtn.addEventListener('click', () => { nextNote.hidden = false; });
updateStatus();

const status = document.getElementById('config-status');
window.Ludomov.load()
  .then(({ createBoard }) => createBoard(document.getElementById('config-viewer'), { players, autoRotate: true, distance: 1.3 }))
  .then((b) => { board = b; status.hidden = true; })
  .catch((err) => {
    console.error(err);
    status.textContent = 'Nepodarilo sa načítať 3D model. Skontrolujte pripojenie na internet (Three.js sa načítava z CDN).';
  });
})();
