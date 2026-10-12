// Ludomov – 3D model dosky s topografiou (Three.js)
// Klasický skript (nie ES modul), aby stránka fungovala aj pri otvorení priamo zo súboru.
// Three.js sa načíta dynamicky z CDN; HTML musí obsahovať importmap pre "three".
(function () {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';

  const PLAYER_COLORS = [
    { hex: '#FF4D6D', dark: '#B3133A', light: '#FFA3B4', name: 'červená' },
    { hex: '#4D8BFF', dark: '#1F4FC2', light: '#A8C6FF', name: 'modrá' },
    { hex: '#2EE6A6', dark: '#0E8F63', light: '#9AF6D4', name: 'zelená' },
    { hex: '#FFD23F', dark: '#B58A00', light: '#FFE89A', name: 'žltá' }
  ];

  const DEFAULT_PLAYERS = [
    { name: 'Tomáš', address: '' },
    { name: 'Mama', address: '' },
    { name: 'Babka', address: '' },
    { name: 'Lucka', address: '' }
  ];


  let terrainPromise = null;
  function loadTerrain(url = 'data/terrain.json') {
    if (window.LUDOMOV_TERRAIN) return Promise.resolve(window.LUDOMOV_TERRAIN);
    if (!terrainPromise) {
      terrainPromise = fetch(url).then((r) => {
        if (!r.ok) throw new Error('Nepodarilo sa načítať ' + url);
        return r.json();
      });
    }
    return terrainPromise;
  }

  function elevationText(tile) {
    return Math.round(tile.min) + '–' + Math.round(tile.max) + ' m n. m.';
  }

  let ready = null;
  function load() {
    if (ready) return ready;
    ready = Promise.all([
      import(THREE_URL + 'build/three.module.js'),
      import(THREE_URL + 'examples/jsm/controls/OrbitControls.js'),
      import(THREE_URL + 'examples/jsm/renderers/CSS2DRenderer.js'),
      import(THREE_URL + 'examples/jsm/geometries/RoundedBoxGeometry.js')
    ]).then(([THREE, { OrbitControls }, { CSS2DRenderer, CSS2DObject }, { RoundedBoxGeometry }]) => {
      const BOARD_TOP = new THREE.Color('#11121C');
      const TERRAIN_LOW = new THREE.Color('#161827');
      // rohy dosky: [riadok, stĺpec] vonkajšieho rohu – červená vľavo hore, potom v smere hodinových ručičiek
      const OUTER = [[0, 0], [0, 10], [10, 10], [10, 0]];

      const smoothstep = (a, b, x) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };

      /* ---------- Terén ---------- */

      // fade: 'inner' = mapa sa stráca smerom k hracej ploche (outerU/outerV = strana vonkajšieho okraja),
      //       'edges' = jemné zoslabenie na všetkých okrajoch (samostatná dlaždica)
      function buildTerrain(tile, colorHex, opts = {}) {
        const size = opts.size ?? 5.2;
        const fade = opts.fade ?? 'inner';
        const outerU = opts.outerU ?? 0;
        const outerV = opts.outerV ?? 0;
        const n = tile.n;
        const range = Math.max(1, tile.max - tile.min);
        const k = size / 5.2;
        const vScale = Math.min(1, Math.max(0.22, range / 320)) * 1.15 * k * (opts.exaggeration ?? 1);
        const step = 0.05 * k; // výška jednej tlačenej vrstvy

        const falloff = (u, v) => {
          if (fade === 'edges') {
            const du = Math.abs(u - 0.5) * 2, dv = Math.abs(v - 0.5) * 2;
            return (1 - smoothstep(0.82, 1, du)) * (1 - smoothstep(0.82, 1, dv));
          }
          const a = outerU === 0 ? u : 1 - u;
          const b = outerV === 0 ? v : 1 - v;
          return (1 - smoothstep(0.5, 0.94, a)) * (1 - smoothstep(0.5, 0.94, b));
        };

        const Y = new Float32Array(n * n);
        const F = new Float32Array(n * n);
        const H = new Float32Array(n * n);
        for (let j = 0; j < n; j++) {
          for (let i = 0; i < n; i++) {
            const idx = j * n + i;
            const hn = (tile.h[idx] - tile.min) / range;
            const f = falloff(i / (n - 1), j / (n - 1));
            const raw = hn * vScale * f;
            Y[idx] = f > 0.03 ? Math.floor(raw / step) * step + 0.012 : 0.002;
            F[idx] = f;
            H[idx] = hn;
          }
        }

        const heightAt = (u, v) => {
          const x = Math.min(n - 1.001, Math.max(0, u * (n - 1)));
          const y = Math.min(n - 1.001, Math.max(0, v * (n - 1)));
          const i = Math.floor(x), j = Math.floor(y);
          const fx = x - i, fy = y - j;
          const a = Y[j * n + i], b = Y[j * n + i + 1], c = Y[(j + 1) * n + i], d = Y[(j + 1) * n + i + 1];
          return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
        };

        const group = new THREE.Group();
        const accent = new THREE.Color(colorHex);

        // povrch
        const geo = new THREE.PlaneGeometry(size, size, n - 1, n - 1);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        const c = new THREE.Color();
        for (let idx = 0; idx < pos.count; idx++) {
          pos.setY(idx, Y[idx]);
          c.copy(TERRAIN_LOW).lerp(accent, 0.18 + 0.72 * H[idx]);
          c.lerp(BOARD_TOP, 1 - F[idx]);
          colors[idx * 3] = c.r; colors[idx * 3 + 1] = c.g; colors[idx * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08, flatShading: true });
        const surface = new THREE.Mesh(geo, mat);
        surface.castShadow = true;
        surface.receiveShadow = true;
        group.add(surface);

        // bočné steny (aby výrez na okraji vyzeral ako plný výtlačok)
        group.add(buildSkirt(Y, n, size, accent));

        // ulice a rieky
        const lines = buildLines(tile.lines || [], heightAt, falloff, size, accent);
        if (lines) group.add(lines);

        return {
          group,
          heightAt,
          toLocal: (u, v) => new THREE.Vector3((u - 0.5) * size, heightAt(u, v), (v - 0.5) * size)
        };
      }

      function buildSkirt(Y, n, size, accent) {
        const verts = [];
        const half = size / 2;
        const edge = (getIdx, getXZ) => {
          for (let t = 0; t < n - 1; t++) {
            const [x0, z0] = getXZ(t), [x1, z1] = getXZ(t + 1);
            const y0 = Y[getIdx(t)], y1 = Y[getIdx(t + 1)];
            verts.push(x0, 0, z0, x1, 0, z1, x1, y1, z1, x0, 0, z0, x1, y1, z1, x0, y0, z0);
          }
        };
        const p = (t) => -half + (size * t) / (n - 1);
        edge((t) => t, (t) => [p(t), -half]);
        edge((t) => (n - 1) * n + t, (t) => [p(t), half]);
        edge((t) => t * n, (t) => [-half, p(t)]);
        edge((t) => t * n + n - 1, (t) => [half, p(t)]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#1B1C2B').lerp(accent, 0.25),
          roughness: 0.7,
          side: THREE.DoubleSide
        });
        return new THREE.Mesh(geo, mat);
      }

      function buildLines(lines, heightAt, falloff, size, accent) {
        const pos = [];
        const col = [];
        const road = new THREE.Color('#E9ECF7');
        const water = new THREE.Color('#22D3EE');
        const c = new THREE.Color();
        const inside = (u, v) => u >= 0 && u <= 1 && v >= 0 && v <= 1;
        const push = (u, v, base, strength) => {
          const f = falloff(u, v);
          c.copy(base).lerp(BOARD_TOP, 1 - f * strength);
          pos.push((u - 0.5) * size, heightAt(u, v) + 0.018, (v - 0.5) * size);
          col.push(c.r, c.g, c.b);
        };
        for (const line of lines) {
          const base = line.k === 'water' ? water : road;
          const strength = line.k === 'water' ? 1 : line.k === 'major' ? 0.95 : 0.55;
          const pts = line.p;
          for (let s = 0; s < pts.length - 1; s++) {
            const [u0, v0] = pts[s], [u1, v1] = pts[s + 1];
            if (!inside(u0, v0) || !inside(u1, v1)) continue;
            const len = Math.hypot(u1 - u0, v1 - v0);
            const parts = Math.max(1, Math.ceil(len / 0.008));
            for (let q = 0; q < parts; q++) {
              const ta = q / parts, tb = (q + 1) / parts;
              const ua = u0 + (u1 - u0) * ta, va = v0 + (v1 - v0) * ta;
              const ub = u0 + (u1 - u0) * tb, vb = v0 + (v1 - v0) * tb;
              if (falloff(ua, va) < 0.08 && falloff(ub, vb) < 0.08) continue;
              push(ua, va, base, strength);
              push(ub, vb, base, strength);
            }
          }
        }
        if (!pos.length) return null;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }));
      }

      /* ---------- Figúrky, domčeky, štítky ---------- */

      function headTexture(color, initial, img) {
        const s = 256;
        const cv = document.createElement('canvas');
        cv.width = cv.height = s;
        const g = cv.getContext('2d');
        g.save();
        g.beginPath();
        g.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2);
        g.clip();
        g.fillStyle = '#11121C';
        g.fillRect(0, 0, s, s);
        if (img) {
          const r = Math.max(s / img.width, s / img.height);
          const w = img.width * r, h = img.height * r;
          g.drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
        } else {
          g.fillStyle = color.light;
          g.font = '700 120px "Space Grotesk", system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(initial, s / 2, s / 2 + 6);
        }
        g.restore();
        g.lineWidth = 18;
        g.strokeStyle = color.hex;
        g.beginPath();
        g.arc(s / 2, s / 2, s / 2 - 10, 0, Math.PI * 2);
        g.stroke();
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      }

      const PAWN_PROFILE = [
        [0, 0], [0.3, 0], [0.3, 0.07], [0.24, 0.11], [0.17, 0.2], [0.12, 0.38], [0.11, 0.46], [0.17, 0.5], [0.15, 0.55], [0, 0.56]
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const PAWN_GEO = new THREE.LatheGeometry(PAWN_PROFILE, 40);

      function makePawn(color) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(
          PAWN_GEO,
          new THREE.MeshStandardMaterial({ color: color.hex, emissive: color.dark, emissiveIntensity: 0.25, roughness: 0.32, metalness: 0.1 })
        );
        body.castShadow = true;
        g.add(body);
        const head = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }));
        head.position.y = 0.78;
        head.scale.set(0.5, 0.5, 0.5);
        g.add(head);
        g.userData.head = head;
        return g;
      }

      function makeHouse(color) {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: color.hex, emissive: color.hex, emissiveIntensity: 0.35, roughness: 0.4 });
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.34), mat);
        box.position.y = 0.13;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.24, 4), mat);
        roof.position.y = 0.38;
        roof.rotation.y = Math.PI / 4;
        box.castShadow = roof.castShadow = true;
        g.add(box, roof);
        return g;
      }

      function makeLabel(colorHex) {
        const el = document.createElement('div');
        el.className = 'pin';
        el.style.setProperty('--pin', colorHex);
        el.innerHTML = '<span class="pin__name"></span><span class="pin__addr"></span><span class="pin__meta"></span>';
        const obj = new CSS2DObject(el);
        obj.center.set(0.5, 1);
        return obj;
      }

      function setLabel(obj, name, addr, meta) {
        const el = obj.element;
        el.querySelector('.pin__name').textContent = name;
        el.querySelector('.pin__addr').textContent = addr;
        el.querySelector('.pin__meta').textContent = meta;
      }

      function glowTexture() {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 256;
        const g = cv.getContext('2d');
        const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
        grad.addColorStop(0, 'rgba(139,92,246,0.85)');
        grad.addColorStop(0.45, 'rgba(34,211,238,0.25)');
        grad.addColorStop(1, 'rgba(7,7,13,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }

      /* ---------- Spoločná scéna ---------- */

      function createStage(container, { camPos, target, minDist, maxDist, autoRotate }) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
        camera.position.copy(camPos);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(renderer.domElement);

        const labels = new CSS2DRenderer();
        labels.domElement.style.position = 'absolute';
        labels.domElement.style.inset = '0';
        labels.domElement.style.pointerEvents = 'none';
        container.appendChild(labels.domElement);

        scene.add(new THREE.HemisphereLight('#B9A6FF', '#0B1A22', 0.9));
        const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
        key.position.set(-8, 14, 6);
        key.castShadow = true;
        key.shadow.mapSize.set(2048, 2048);
        key.shadow.camera.left = key.shadow.camera.bottom = -9;
        key.shadow.camera.right = key.shadow.camera.top = 9;
        key.shadow.bias = -0.0004;
        scene.add(key);
        const rim = new THREE.DirectionalLight('#22D3EE', 0.9);
        rim.position.set(10, 4, -10);
        scene.add(rim);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.copy(target);
        controls.enableDamping = true;
        controls.enablePan = false;
        controls.minDistance = minDist;
        controls.maxDistance = maxDist;
        controls.maxPolarAngle = Math.PI * 0.46;
        controls.autoRotate = autoRotate && !reduce;
        controls.autoRotateSpeed = 0.7;
        controls.addEventListener('start', () => { controls.autoRotate = false; tween = null; });

        let tween = null;
        const flyTo = (toTarget, toCam) => {
          tween = { t: 0, fromT: controls.target.clone(), fromC: camera.position.clone(), toT: toTarget, toC: toCam };
          controls.autoRotate = false;
        };

        const resize = () => {
          const w = container.clientWidth, h = container.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h);
          labels.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        new ResizeObserver(resize).observe(container);
        resize();

        let visible = true;
        new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(container);

        renderer.setAnimationLoop(() => {
          if (!visible) return;
          if (tween) {
            tween.t = Math.min(1, tween.t + (reduce ? 1 : 0.035));
            const e = 1 - Math.pow(1 - tween.t, 3);
            controls.target.lerpVectors(tween.fromT, tween.toT, e);
            camera.position.lerpVectors(tween.fromC, tween.toC, e);
            if (tween.t >= 1) tween = null;
          }
          controls.update();
          renderer.render(scene, camera);
          labels.render(scene, camera);
        });

        return { scene, camera, controls, flyTo, renderer };
      }

      /* ---------- Celá doska ---------- */

      async function createBoard(container, options = {}) {
        const terrain = await loadTerrain(options.dataUrl);
        const stage = createStage(container, {
          camPos: new THREE.Vector3(11, 12.5, 14).multiplyScalar(options.distance ?? 1),
          target: new THREE.Vector3(0, 0, 0),
          minDist: 7,
          maxDist: 30,
          autoRotate: options.autoRotate ?? true
        });
        const { scene } = stage;

        const board = new THREE.Group();
        scene.add(board);

        // podstavec – vytlačená doska
        const base = new THREE.Mesh(
          new RoundedBoxGeometry(12.4, 0.7, 12.4, 4, 0.35),
          new THREE.MeshStandardMaterial({ color: '#141522', roughness: 0.55, metalness: 0.15 })
        );
        base.position.y = -0.35;
        base.receiveShadow = true;
        board.add(base);
        const edge = new THREE.Mesh(
          new THREE.BoxGeometry(12.5, 0.04, 12.5),
          new THREE.MeshBasicMaterial({ color: '#8B5CF6', transparent: true, opacity: 0.55 })
        );
        edge.position.y = -0.58;
        board.add(edge);
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(26, 26),
          new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        glow.rotation.x = -Math.PI / 2;
        glow.position.y = -0.75;
        board.add(glow);

        const cellPos = (r, c) => new THREE.Vector3(c - 5, 0, r - 5);

        // terén v rohoch
        const corners = [];
        for (let i = 0; i < 4; i++) {
          const tile = terrain[i];
          const color = PLAYER_COLORS[i];
          const [or, oc] = OUTER[i];
          const t = buildTerrain(tile, color.hex, { size: 5.2, outerU: oc === 0 ? 0 : 1, outerV: or === 0 ? 0 : 1, exaggeration: 1.6 });
          const cx = (oc === 0 ? 1.5 : 8.5) - 5;
          const cz = (or === 0 ? 1.5 : 8.5) - 5;
          t.group.position.set(cx, 0, cz);
          board.add(t.group);

          // domček na mieste adresy (stred výrezu)
          const housePos = t.toLocal(0.5, 0.5).add(t.group.position);
          const house = makeHouse(color);
          house.position.copy(housePos);
          board.add(house);
          const label = makeLabel(color.hex);
          label.position.copy(housePos).add(new THREE.Vector3(0, 0.62, 0));
          board.add(label);

          corners.push({ tile, terrain: t, color, housePos, label, or, oc });
        }

        // hracia dráha
        const STARTS = { '4-0': 0, '0-6': 1, '6-10': 2, '10-4': 3 };
        const cellGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 40);
        const trackMat = new THREE.MeshStandardMaterial({ color: '#2A2C40', emissive: '#22253A', emissiveIntensity: 0.5, roughness: 0.4 });
        const ringGeo = new THREE.TorusGeometry(0.4, 0.025, 8, 48);
        const ringMat = new THREE.MeshBasicMaterial({ color: '#C9CCDA', transparent: true, opacity: 0.55 });
        for (let r = 0; r < 11; r++) {
          for (let c = 0; c < 11; c++) {
            if (!((r >= 4 && r <= 6) || (c >= 4 && c <= 6))) continue;
            const p = cellPos(r, c);
            if (r === 5 && c === 5) {
              [1, 2, 3, 0].forEach((pi, q) => {
                const m = new THREE.Mesh(
                  new THREE.CylinderGeometry(0.46, 0.46, 0.16, 16, 1, false, q * Math.PI / 2 + Math.PI / 4, Math.PI / 2),
                  new THREE.MeshStandardMaterial({ color: PLAYER_COLORS[pi].hex, emissive: PLAYER_COLORS[pi].hex, emissiveIntensity: 0.6 })
                );
                m.position.copy(p).setY(0.08);
                board.add(m);
              });
              continue;
            }
            let lane = -1;
            if (c === 5 && r >= 1 && r <= 4) lane = 1;
            else if (r === 5 && c >= 1 && c <= 4) lane = 0;
            else if (c === 5 && r >= 6 && r <= 9) lane = 3;
            else if (r === 5 && c >= 6 && c <= 9) lane = 2;
            const key = r + '-' + c;
            let mat = trackMat;
            if (lane >= 0) {
              const col = PLAYER_COLORS[lane];
              mat = new THREE.MeshStandardMaterial({ color: col.dark, emissive: col.hex, emissiveIntensity: 0.35, roughness: 0.4 });
            } else if (key in STARTS) {
              const col = PLAYER_COLORS[STARTS[key]];
              mat = new THREE.MeshStandardMaterial({ color: col.hex, emissive: col.hex, emissiveIntensity: 0.8, roughness: 0.3 });
            }
            const cell = new THREE.Mesh(cellGeo, mat);
            cell.position.copy(p).setY(0.05);
            cell.receiveShadow = true;
            board.add(cell);
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.copy(p).setY(0.105);
            board.add(ring);
          }
        }

        // figúrky
        const pawns = [];
        const yardSlots = [[2.2, 2.2], [2.2, 3.2], [3.2, 2.2], [3.2, 3.2]];
        const trackSpots = [[4, 2], [2, 6], [6, 8], [8, 4]];
        corners.forEach((cn, i) => {
          yardSlots.forEach(([lr, lc], n) => {
            const r = cn.or === 0 ? lr : 10 - lr;
            const c = cn.oc === 0 ? lc : 10 - lc;
            const world = cellPos(r, c);
            if (n === 0) {
              const ghost = new THREE.Mesh(
                new THREE.RingGeometry(0.24, 0.3, 40),
                new THREE.MeshBasicMaterial({ color: cn.color.hex, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
              );
              ghost.rotation.x = -Math.PI / 2;
              const u = (world.x - cn.terrain.group.position.x) / 5.2 + 0.5;
              const v = (world.z - cn.terrain.group.position.z) / 5.2 + 0.5;
              ghost.position.set(world.x, cn.terrain.heightAt(u, v) + 0.02, world.z);
              board.add(ghost);
              const [tr, tc] = trackSpots[i];
              const pawn = makePawn(cn.color);
              pawn.position.copy(cellPos(tr, tc)).setY(0.1);
              board.add(pawn);
              pawns.push({ i, obj: pawn });
              return;
            }
            const u = (world.x - cn.terrain.group.position.x) / 5.2 + 0.5;
            const v = (world.z - cn.terrain.group.position.z) / 5.2 + 0.5;
            const pawn = makePawn(cn.color);
            pawn.position.set(world.x, cn.terrain.heightAt(u, v), world.z);
            board.add(pawn);
            pawns.push({ i, obj: pawn });
          });
        });

        // hráči
        const imgCache = new Map();
        const loadImg = (src) => {
          if (!src) return Promise.resolve(null);
          if (!imgCache.has(src)) {
            imgCache.set(src, new Promise((res) => {
              const im = new Image();
              im.onload = () => res(im);
              im.onerror = () => res(null);
              im.src = src;
            }));
          }
          return imgCache.get(src);
        };

        async function setPlayers(players) {
          for (let i = 0; i < 4; i++) {
            const p = players[i] || {};
            const cn = corners[i];
            const name = (p.name || '').trim() || 'Hráč ' + (i + 1);
            const addr = (p.address || '').trim() || cn.tile.label;
            setLabel(cn.label, name, addr, elevationText(cn.tile));
            const img = await loadImg(p.photo);
            const tex = headTexture(cn.color, name.charAt(0).toUpperCase(), img);
            pawns.filter((pw) => pw.i === i).forEach((pw) => {
              const mat = pw.obj.userData.head.material;
              if (mat.map) mat.map.dispose();
              mat.map = tex;
              mat.needsUpdate = true;
            });
          }
        }
        await setPlayers(options.players || DEFAULT_PLAYERS);

        const home = { target: new THREE.Vector3(0, 0, 0), cam: new THREE.Vector3(11, 12.5, 14).multiplyScalar(options.distance ?? 1) };
        function focusCorner(i) {
          if (i == null || i < 0) {
            stage.flyTo(home.target.clone(), home.cam.clone());
            return;
          }
          const cn = corners[i];
          const dir = new THREE.Vector3(cn.housePos.x, 0, cn.housePos.z).normalize();
          const target = cn.housePos.clone().setY(0.3);
          const cam = target.clone().add(dir.multiplyScalar(5.5)).add(new THREE.Vector3(0, 4.8, 0));
          stage.flyTo(target, cam);
        }

        return { setPlayers, focusCorner, terrain };
      }

      /* ---------- Samostatná dlaždica topografie ---------- */

      async function createTileViewer(container, options = {}) {
        const terrain = await loadTerrain(options.dataUrl);
        const stage = createStage(container, {
          camPos: new THREE.Vector3(7.5, 7, 8.5),
          target: new THREE.Vector3(0, 0.3, 0),
          minDist: 5,
          maxDist: 20,
          autoRotate: true
        });
        const { scene } = stage;
        const SIZE = 7;

        const base = new THREE.Mesh(
          new RoundedBoxGeometry(SIZE + 0.4, 0.5, SIZE + 0.4, 4, 0.2),
          new THREE.MeshStandardMaterial({ color: '#141522', roughness: 0.55, metalness: 0.15 })
        );
        base.position.y = -0.25;
        base.receiveShadow = true;
        scene.add(base);
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(18, 18),
          new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        glow.rotation.x = -Math.PI / 2;
        glow.position.y = -0.55;
        scene.add(glow);

        let current = null;
        function show(i) {
          if (current) {
            scene.remove(current);
            current.traverse((o) => {
              if (o.geometry) o.geometry.dispose();
              if (o.material) o.material.dispose();
              if (o.element) o.element.remove();
            });
          }
          const tile = terrain[i];
          const color = PLAYER_COLORS[i];
          const g = new THREE.Group();
          const t = buildTerrain(tile, color.hex, { size: SIZE, fade: 'edges', exaggeration: 1.25 });
          g.add(t.group);
          const hp = t.toLocal(0.5, 0.5);
          const house = makeHouse(color);
          house.scale.setScalar(1.3);
          house.position.copy(hp);
          g.add(house);
          const label = makeLabel(color.hex);
          label.position.copy(hp).add(new THREE.Vector3(0, 0.85, 0));
          setLabel(label, tile.city, tile.label, elevationText(tile));
          g.add(label);
          scene.add(g);
          current = g;
          return tile;
        }

        return { show, terrain };
      }

      return { createBoard, createTileViewer };
    });
    return ready;
  }

  window.Ludomov = { load, loadTerrain, elevationText, PLAYER_COLORS, DEFAULT_PLAYERS };
})();
