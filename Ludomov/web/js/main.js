(function () {
  const fail = (el, err) => {
    console.error(err);
    el.hidden = false;
    el.textContent = 'Nepodarilo sa načítať 3D model. Skontrolujte pripojenie na internet (Three.js sa načítava z CDN).';
  };

  const pressOnly = (group, btn) => {
    group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  };

  const boardStatus = document.getElementById('board-status');
  const tileStatus = document.getElementById('tile-status');

  window.Ludomov.load().then(({ createBoard, createTileViewer }) => {
    // celá doska
    createBoard(document.getElementById('board-viewer'))
      .then((board) => {
        boardStatus.hidden = true;
        const bar = document.getElementById('board-focus');
        bar.addEventListener('click', (e) => {
          const btn = e.target.closest('button[data-corner]');
          if (!btn) return;
          pressOnly(bar, btn);
          board.focusCorner(Number(btn.dataset.corner));
        });
      })
      .catch((err) => fail(boardStatus, err));

    // samostatná dlaždica topografie
    const fmt = (m) => Math.round(m) + ' m';
    createTileViewer(document.getElementById('tile-viewer'))
      .then((viewer) => {
        tileStatus.hidden = true;
        const showTile = (i) => {
          const t = viewer.show(i);
          document.getElementById('stat-min').textContent = fmt(t.min);
          document.getElementById('stat-max').textContent = fmt(t.max);
          document.getElementById('stat-span').textContent = (t.spanM / 1000).toFixed(1).replace('.', ',') + ' km';
        };
        showTile(0);
        const tabs = document.getElementById('tile-tabs');
        tabs.addEventListener('click', (e) => {
          const btn = e.target.closest('button[data-tile]');
          if (!btn) return;
          pressOnly(tabs, btn);
          showTile(Number(btn.dataset.tile));
        });
      })
      .catch((err) => fail(tileStatus, err));
  }).catch((err) => {
    fail(boardStatus, err);
    fail(tileStatus, err);
  });
})();
