// Village house designs: hut, farmhouse, town house, tea house, big house, storehouse.
// makeHouse(THREE, kind) returns a Group standing on y=0 with its front facing +z.
export function makeHouse(T, kind, opt = {}) {
  const G = new T.Group();
  let sd = 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------- textures ----------
  const cache = makeHouse.cache || (makeHouse.cache = {});
  function canvasTex(key, w, h, draw, rep = true) {
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return (cache[key] = t);
  }
  const noise = (g, w, h, a, col) => { for (let i = 0; i < w * h / 6; i++) { g.fillStyle = col(rnd()); g.globalAlpha = a * rnd(); g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } g.globalAlpha = 1; };
  const tileTex = () => canvasTex('tile', 256, 256, (g, w, h) => { g.fillStyle = '#3a404c'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#22262e'); gr.addColorStop(.5, '#4c5462'); gr.addColorStop(1, '#22262e'); g.fillStyle = gr; g.fillRect(x, 0, 32, h); }
    for (let y = 0; y < h; y += 42) { g.fillStyle = 'rgba(10,12,16,.75)'; g.fillRect(0, y, w, 5); g.fillStyle = 'rgba(120,130,150,.25)'; g.fillRect(0, y + 5, w, 2); }
    noise(g, w, h, .25, v => v < .5 ? '#000' : '#8090a0'); });
  const thatchTex = () => canvasTex('thatch', 256, 256, (g, w, h) => { g.fillStyle = '#6e5634'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const x = rnd() * w, y = rnd() * h, l = 10 + rnd() * 30; g.strokeStyle = ['#8a7044', '#4e3c22', '#9a8050', '#5e4a2c'][i % 4]; g.globalAlpha = .55; g.lineWidth = 1 + rnd(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 3, y + l); g.stroke(); }
    g.globalAlpha = 1; for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(30,20,10,.35)'; g.fillRect(0, y, w, 4); } });
  const barkTex = () => canvasTex('bark', 256, 256, (g, w, h) => { g.fillStyle = '#3e2c20'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) { g.strokeStyle = ['#5a4030', '#2a1c14', '#6a4c38'][i % 3]; g.globalAlpha = .6; g.lineWidth = 1 + rnd() * 2; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y + 20 + rnd() * 30); g.stroke(); } g.globalAlpha = 1; });
  const plankTex = () => canvasTex('plank', 256, 256, (g, w, h) => { g.fillStyle = '#4a3324'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = ['#4e3626', '#45301f', '#53392a', '#3f2b1d'][(x / 32) % 4]; g.fillRect(x, 0, 32, h); g.fillStyle = '#1e140e'; g.fillRect(x, 0, 2, h); }
    for (let i = 0; i < 400; i++) { g.strokeStyle = 'rgba(20,12,8,.35)'; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 2, y + 30 + rnd() * 50); g.stroke(); } });
  const plasterTex = () => canvasTex('plaster', 128, 128, (g, w, h) => { g.fillStyle = '#b4ae9f'; g.fillRect(0, 0, w, h); noise(g, w, h, .3, v => v < .5 ? '#958d7e' : '#c8c2b4'); });
  const earthTex = () => canvasTex('earth', 128, 128, (g, w, h) => { g.fillStyle = '#9c8466'; g.fillRect(0, 0, w, h); noise(g, w, h, .45, v => v < .5 ? '#7a6448' : '#b49c7c'); });
  const namakoTex = () => canvasTex('namako', 128, 128, (g, w, h) => { g.fillStyle = '#26272b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a968e'; g.lineWidth = 4;
    for (let k = -2; k < 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64 + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k * 64 + 128, 0); g.lineTo(k * 64, 128); g.stroke(); } });
  const shojiTex = (cols, rows) => canvasTex('shoji' + cols + 'x' + rows, 128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 10, 64, 64, 90); gr.addColorStop(0, '#fff3dc'); gr.addColorStop(1, '#f2c98e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a1a10'; for (let i = 0; i <= cols; i++) g.fillRect(i * w / cols - (i === cols ? 5 : 0), 0, 5, h); for (let j = 0; j <= rows; j++) g.fillRect(0, j * h / rows - (j === rows ? 5 : 0), w, 5); }, false);
  const koshiTex = () => canvasTex('koshi', 128, 128, (g, w, h) => { g.fillStyle = '#f0c088'; g.fillRect(0, 0, w, h); g.fillStyle = '#20140c'; for (let x = 0; x < w; x += 11) g.fillRect(x, 0, 7, h); g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); g.fillRect(0, h * .5 - 3, w, 6); }, false);

  const warmPlasterH = () => canvasTex('wplasterH', 128, 128, (g, w, h) => { g.fillStyle = '#b39a80'; g.fillRect(0, 0, w, h); noise(g, w, h, .3, v => v < .5 ? '#94806a' : '#c8b29a'); });
  // ---------- materials ----------
  const mats = {};
  const std = (key, o) => mats[key] || (mats[key] = new T.MeshStandardMaterial(Object.assign({ roughness: .9 }, o)));
  const rep = (tex, u, v) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(u, v); return t; };
  const M = {
    timber: std('timber', { color: '#2a1c13' }), timberL: std('timberL', { color: '#4a3424' }), stone: std('stone', { color: '#6a6a6c' }), stoneD: std('stoneD', { color: '#4c4c50' }),
    ridgeT: std('ridgeT', { color: '#1a1d24' }), ridgeH: std('ridgeH', { color: '#3c2e1c' }), white: std('white', { color: '#aaa598' }), black: std('black', { color: '#141416' }),
    deck: std('deck', { color: '#5a4230' }), red: std('red', { color: '#8e2a20' }), indigo: std('indigo', { color: '#1e2c52' }), bamboo: std('bamboo', { color: '#7a7a44' }),
  };
  const wallM = (tex, w, h) => new T.MeshStandardMaterial({ map: rep(tex, w / 2, h / 2), roughness: .95 });
  const glowM = (tex, c = 0xffffff) => new T.MeshBasicMaterial({ map: tex, color: c });

  // ---------- helpers ----------
  function add(geo, m, x, y, z, p = G) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
  const box = (w, h, d, x, y, z, m, p) => add(new T.BoxGeometry(w, h, d), m, x, y, z, p);
  const cyl = (r1, r2, h, x, y, z, m, seg = 10, p) => add(new T.CylinderGeometry(r1, r2, h, seg), m, x, y, z, p);
  function panel(w, h, x, y, z, m, ry = 0) { const o = add(new T.PlaneGeometry(w, h), m, x, y, z); o.rotation.y = ry; o.castShadow = false; return o; }
  const stoneTex = () => canvasTex('cutstone', 256, 128, (g, w, h) => { g.fillStyle = '#6e6c68'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = -(y / 32 % 2) * 32; x < w; x += 64) { const v = 90 + rnd() * 40; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x + 2, y + 2, 60, 28); }
    noise(g, w, h, .25, v => v < .5 ? '#3a3a38' : '#a8a6a0'); });
  function stones(L, W, h = .4) { // a neat plinth of cut stone with a dark wooden sill on top
    box(L + .3, h, W + .3, 0, h / 2, 0, new T.MeshStandardMaterial({ map: rep(stoneTex(), (L + W) / 3, h * 2), roughness: .95 }));
    box(L + .36, .06, W + .36, 0, h + .03, 0, M.stoneD); }
  function posts(L, W, y0, y1, step = 1.6) { const h = y1 - y0;
    for (let x = -L / 2; x <= L / 2 + .01; x += L / Math.max(1, Math.round(L / step))) [-W / 2, W / 2].forEach(z => box(.2, h, .2, x, y0 + h / 2, z, M.timber));
    for (let z = -W / 2 + W / Math.max(1, Math.round(W / step)); z < W / 2 - .01; z += W / Math.max(1, Math.round(W / step))) [-L / 2, L / 2].forEach(x => box(.2, h, .2, x, y0 + h / 2, z, M.timber));
    [-W / 2, W / 2].forEach(z => box(L + .2, .22, .24, 0, y1 - .11, z, M.timber)); [-L / 2, L / 2].forEach(x => box(.24, .22, W + .2, x, y1 - .11, 0, M.timber)); }
  function shoji(w, h, x, y, z, ry = 0, cols = 4, rows = 6, c) { const n = Math.max(1, Math.round(w / 1)), pw = w / n;
    for (let i = 0; i < n; i++) { const off = -w / 2 + (i + .5) * pw, dx = Math.cos(ry) * off, dz = -Math.sin(ry) * off;
      panel(pw - .04, h, x + dx, y, z + dz, glowM(shojiTex(cols, rows), c), ry); } }
  function noren(w, x, y, z, col = M.indigo) { for (let i = 0; i < 3; i++) { const p = box(w / 3 - .04, .8, .02, x - w / 3 + i * w / 3, y - .4, z, col); p.castShadow = true; }
    box(w + .2, .05, .05, x, y + .02, z, M.timberL); }
  function lantern(x, y, z, red) { const l = add(new T.SphereGeometry(.22, 14, 10), new T.MeshBasicMaterial({ color: red ? '#e8503a' : '#ffe6c0' }), x, y, z); l.scale.y = 1.3; l.castShadow = false;
    box(.2, .04, .2, x, y + .3, z, M.black); box(.2, .04, .2, x, y - .3, z, M.black); }

  // roof: eave rectangle (X,Z half sizes incl. overhang) at y0, ridge half-length r at height h.
  // sag bends the slope inward, lift turns the corners up (sori). r >= X gives a gable roof.
  function roof({ X, Z, h, r, y0, tex, ridgeM, thick = .2, sag = .1, lift = .25, rv = 2.2, gableInset = 0, gableFill, ridgeKind = 'tile' }) {
    const R = new T.Group(); G.add(R); const faces = [], gable = r >= X - 1e-3;
    faces.push([[-X, 0, Z], [X, 0, Z], [r, h, 0], [-r, h, 0]]); faces.push([[X, 0, -Z], [-X, 0, -Z], [-r, h, 0], [r, h, 0]]);
    if (!gable) { faces.push([[X, 0, Z], [X, 0, -Z], [r, h, 0], [r, h, 0]]); faces.push([[-X, 0, -Z], [-X, 0, Z], [-r, h, 0], [-r, h, 0]]); }
    const NU = 16, NV = 10;
    [0, 1].forEach(layer => {
      const pos = [], uv = [], idx = [];
      faces.forEach(f => { const base = pos.length / 3, A = f[0], B = f[1], C = f[2], D = f[3];
        const eLen = Math.hypot(B[0] - A[0], B[2] - A[2]), sLen = Math.hypot((A[0] + B[0]) / 2 - (C[0] + D[0]) / 2, h, (A[2] + B[2]) / 2 - (C[2] + D[2]) / 2);
        for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const s = i / NU, t = j / NV;
          const e = [A[0] + (B[0] - A[0]) * s, A[1], A[2] + (B[2] - A[2]) * s], q = [D[0] + (C[0] - D[0]) * s, D[1], D[2] + (C[2] - D[2]) * s];
          let x = e[0] + (q[0] - e[0]) * t, y = e[1] + (q[1] - e[1]) * t, z = e[2] + (q[2] - e[2]) * t;
          y -= sag * Math.sin(Math.PI * t); y += lift * Math.pow(1 - t, 2) * Math.pow(Math.abs(2 * s - 1), 3);
          pos.push(x, y0 + y - layer * thick, z); uv.push(s * eLen / 2, t * sLen / rv); }
        for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = base + j * (NU + 1) + i, b = a + 1, c = a + NU + 2, d = a + NU + 1; idx.push(a, b, c, a, c, d); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = layer ? new T.MeshStandardMaterial({ color: '#1a120c', side: T.DoubleSide, roughness: 1 }) : new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: .85 });
      const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; R.add(o); });
    // eave edge: a band joining the top and the underside all the way round
    { const pos = [], idx = []; faces.forEach(f => { const A = f[0], B = f[1], base = pos.length / 3;
        for (let i = 0; i <= NU; i++) { const s = i / NU, x = A[0] + (B[0] - A[0]) * s, z = A[2] + (B[2] - A[2]) * s, y = A[1] + lift * Math.pow(Math.abs(2 * s - 1), 3);
          pos.push(x, y0 + y, z, x, y0 + y - thick, z); if (i < NU) { const a = base + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const o = new T.Mesh(g, new T.MeshStandardMaterial({ color: ridgeKind === 'thatch' ? '#5e4a2c' : '#1c1e24', side: T.DoubleSide, roughness: 1 })); o.castShadow = true; R.add(o); }
    // ridge
    const rl = gable ? 2 * X + .2 : 2 * r + .4;
    if (ridgeKind === 'thatch') { box(rl, .45, .6, 0, y0 + h + .05, 0, M.ridgeH, R); for (let x = -rl / 2 + .3; x < rl / 2; x += .7) box(.14, .3, .9, x, y0 + h + .32, 0, M.timber, R); }
    else { box(rl, .32, .34, 0, y0 + h + .06, 0, M.ridgeT, R); [-1, 1].forEach(s => { const o = box(.42, .55, .4, s * rl / 2, y0 + h + .22, 0, M.ridgeT, R); o.rotation.z = -s * .15; }); }
    // gable triangles at the ends of a hip-and-gable roof
    if (!gable && gableInset > 0) { const gy0 = y0 + h * (1 - gableInset), hw = Z * gableInset;
      [-1, 1].forEach(s => { const sh = new T.Shape(); sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, h * gableInset); sh.lineTo(-hw, 0);
        const o = add(new T.ShapeGeometry(sh), gableFill || M.white, s * (r + .02), gy0, 0, R); o.rotation.y = s * Math.PI / 2; o.material.side = T.DoubleSide; }); }
    return R;
  }

  // ---------- the houses ----------
  if (kind === 'hut') { // koya: one room on a stone plinth, plank and plaster walls, thatched roof, small veranda
    const FY = .5, WH = 2.3, L = 3.8, W = 3.6;
    stones(L, W, FY - .06); box(L + .2, .1, W + .2, 0, FY - .05, 0, M.deck);
    box(L, .9, W, 0, FY + .45, 0, wallM(plankTex(), L, .9)); box(L - .02, WH - .9, W - .02, 0, FY + .9 + (WH - .9) / 2, 0, wallM(warmPlasterH(), L, WH - .9));
    posts(L, W, FY, FY + WH, 1.9); box(L + .24, .1, W + .24, 0, FY + .92, 0, M.timber);
    // front: centred sliding door with paper and a curtain, paper windows either side
    box(1.1, 2.05, .08, 0, FY + 1.03, W / 2 + .02, M.timber); shoji(1, 1.9, 0, FY + 1.05, W / 2 + .07, 0, 2, 5); noren(1.05, 0, FY + 2.05, W / 2 + .1);
    [-1, 1].forEach(s2 => { box(1.05, .9, .06, s2 * 1.25, FY + 1.5, W / 2 + .02, M.timber); shoji(.9, .78, s2 * 1.25, FY + 1.5, W / 2 + .06, 0, 3, 2); box(1.15, .07, .16, s2 * 1.25, FY + 1.02, W / 2 + .08, M.timber); });
    [-1, 1].forEach(s2 => { box(.06, .9, 1.3, s2 * (L / 2 + .02), FY + 1.5, 0, M.timber); shoji(1.2, .78, s2 * (L / 2 + .06), FY + 1.5, 0, s2 * Math.PI / 2, 3, 2); });
    // veranda and the shoe stone
    box(L + .2, .1, .9, 0, FY - .05, W / 2 + .45, M.deck); [-1, 1].forEach(s2 => box(.16, FY, .16, s2 * (L / 2), FY / 2, W / 2 + .85, M.timber));
    box(1.1, .18, .55, 0, .09, W / 2 + 1.25, new T.MeshStandardMaterial({ map: rep(stoneTex(), .6, .3), roughness: .9 }));
    roof({ X: 2.75, Z: 2.75, h: 2.4, r: .45, y0: FY + WH + .05, tex: rep(thatchTex(), 1, 1), thick: .42, sag: .06, lift: .14, rv: 2.6, gableInset: .35, gableFill: M.timber, ridgeKind: 'thatch' });
    lantern(1.55, FY + 1.9, W / 2 + .75, false);
    // water jar and a neat stack of firewood by the side wall
    const jar = cyl(.3, .24, .6, L / 2 + .55, .3, 1.1, std('jar', { color: '#3a2a20', roughness: .4 }), 16); box(.62, .04, .62, L / 2 + .55, .62, 1.1, M.timberL);
    for (let i = 0; i < 9; i++) { const lg = cyl(.08, .08, .9, L / 2 + .45, .1 + Math.floor(i / 3) * .16, -.6 + (i % 3) * .17, M.timberL, 7); lg.rotation.z = Math.PI / 2; }
  }
  if (kind === 'farm') { // minka: two rooms, veranda, tall thatched hip-and-gable roof
    stones(7, 5.2, .5); box(7.2, .16, 5.4, 0, .58, 0, M.deck);
    box(7, 2.3, 5.2, 0, 1.8, 0, wallM(plankTex(), 7, 2.3)); posts(7, 5.2, .66, 2.95, 1.75);
    shoji(5.2, 2, -.7, 1.72, 2.62, 0, 2, 5); panel(1.2, 2, 2.75, 1.66, 2.62, M.black); noren(1.3, 2.75, 2.75, 2.66);
    shoji(3.4, 1.2, 3.52, 1.9, 0, Math.PI / 2, 4, 3); shoji(3.4, 1.2, -3.52, 1.9, 0, -Math.PI / 2, 4, 3);
    box(7.6, .12, 1.3, 0, .55, 3.3, M.deck); for (let x = -3.6; x <= 3.7; x += 2.4) { box(.18, 2.5, .18, x, 1.8, 3.85, M.timber); box(.3, .4, .3, x, .2, 3.85, M.stone); }
    box(1.4, .2, .5, 1, .25, 4.4, M.stone);
    roof({ X: 4.6, Z: 3.9, h: 4.4, r: 2.1, y0: 3.05, tex: rep(thatchTex(), 1, 1), thick: .55, sag: .1, lift: .15, rv: 2.8, gableInset: .3, gableFill: M.timber, ridgeKind: 'thatch' });
    for (let i = 0; i < 6; i++) cyl(.13, .13, 1.2, -4.3, .25 + (i % 3) * .26, -1 + Math.floor(i / 3) * .26, M.timberL, 8).rotation.x = Math.PI / 2;
    lantern(-3.4, 2.6, 3.7, true);
  }
  if (kind === 'machiya') { // town house: narrow, two floors, lattice front, tiled roof
    box(5.2, .3, 8, 0, .15, 0, M.stoneD);
    box(5, 2.7, 7.8, 0, 1.65, 0, wallM(plankTex(), 5, 2.7));
    panel(3.2, 2.2, -.8, 1.45, 3.92, glowM(koshiTex())); for (let x = -2.4; x < .8; x += .12) box(.05, 2.2, .06, x, 1.45, 3.96, M.timber);
    panel(1.2, 2.1, 1.75, 1.35, 3.92, M.black); noren(1.3, 1.75, 2.45, 3.97);
    box(5.2, .24, .3, 0, 2.95, 3.92, M.timber);
    roof({ X: 2.75, Z: .75, h: .35, r: 2.75, y0: 3.15, tex: rep(tileTex(), 2, 1), thick: .14, sag: .02, lift: 0, rv: 1, ridgeKind: 'tile' }).position.z = 4.15; // front eave between floors
    box(5, 2.3, 7.8, 0, 4.15, 0, wallM(plasterTex(), 5, 2.3)); [-2.5, 2.5].forEach(x => box(.2, 5.3, .2, x, 2.65, 3.9, M.timber));
    for (let x = -1.5; x <= 1.5; x += .25) box(.12, .9, .08, x, 4.2, 3.92, M.timber); panel(3.2, .9, 0, 4.2, 3.9, glowM(shojiTex(1, 1), 0xb08050));
    roof({ X: 3.1, Z: 4.7, h: 1.7, r: 3.1, y0: 5.3, tex: rep(tileTex(), 2, 2), thick: .18, sag: .12, lift: 0, rv: 1.1, ridgeKind: 'tile' });
    const sign = box(.5, 1.2, .08, -2.75, 3.6, 4.05, M.timberL); lantern(2.7, 2.4, 4.3, true);
  }
  if (kind === 'tea') { // chashitsu: small tea room, round window, cedar-bark roof, tiny garden
    stones(3.4, 3.4, .35); box(3.6, .12, 3.6, 0, .41, 0, M.deck);
    box(3.4, 2, 3.4, 0, 1.47, 0, wallM(earthTex(), 3.4, 2)); posts(3.4, 3.4, .47, 2.5, 1.7);
    const ring = add(new T.CircleGeometry(.62, 40), glowM(shojiTex(3, 3)), -.55, 1.55, 1.72); ring.castShadow = false;
    add(new T.TorusGeometry(.64, .06, 8, 40), M.timber, -.55, 1.55, 1.73);
    panel(.7, .75, .95, .85, 1.72, M.timberL); shoji(1.4, 1, 1.72, 1.6, -.4, Math.PI / 2, 2, 3);
    roof({ X: 2.4, Z: 2.4, h: 1.7, r: .3, y0: 2.5, tex: rep(barkTex(), 1, 1), thick: .16, sag: .12, lift: .15, rv: 1.6, gableInset: .4, gableFill: M.timberL, ridgeKind: 'tile' });
    // tsukubai basin, bamboo spout, stepping stones, small stone lantern, bamboo fence
    cyl(.38, .42, .4, 2.3, .2, 2.4, M.stone, 14); const w = add(new T.CircleGeometry(.3, 20), new T.MeshStandardMaterial({ color: '#1a3048', roughness: .1, metalness: .6 }), 2.3, .41, 2.4); w.rotation.x = -Math.PI / 2;
    const sp = cyl(.04, .04, .9, 2.3, .55, 2.95, M.bamboo, 6); sp.rotation.x = 1.2;
    [[.95, 2.2], [.5, 2.9], [1.1, 3.6]].forEach(([x, z]) => { const s = cyl(.32, .36, .12, x, .06, z, M.stone, 12); s.scale.z = .75; });
    box(.4, .2, .4, -1.9, .1, 2.6, M.stone); cyl(.08, .1, .6, -1.9, .5, 2.6, M.stone, 8); box(.38, .3, .38, -1.9, .95, 2.6, new T.MeshBasicMaterial({ color: '#ffcf8a' })); const tp = add(new T.ConeGeometry(.36, .26, 4), M.stoneD, -1.9, 1.24, 2.6); tp.rotation.y = Math.PI / 4;
    for (let x = -2.4; x <= -.6; x += .09) cyl(.035, .035, 1.1, x, .55, 3.4, M.bamboo, 5); [.35, .85].forEach(y => box(1.9, .05, .05, -1.5, y, 3.45, M.timber));
  }
  if (kind === 'big') { // yashiki: long house, white walls in a timber frame, veranda, tiled hip-and-gable roof, gate
    box(11.4, .6, 7.4, 0, .3, 0, M.stoneD); box(11, .15, 7, 0, .66, 0, M.deck);
    box(10.6, 2.7, 6.6, 0, 2.08, 0, wallM(plasterTex(), 10.6, 2.7)); posts(10.6, 6.6, .73, 3.45, 1.77);
    shoji(8.8, 2.2, -.4, 1.9, 3.32, 0, 2, 6); panel(1.2, 2.2, 4.6, 1.85, 3.32, M.black); noren(1.3, 4.6, 3.05, 3.36);
    shoji(4.8, 1.4, 5.32, 2.1, 0, Math.PI / 2, 4, 4); shoji(4.8, 1.4, -5.32, 2.1, 0, -Math.PI / 2, 4, 4);
    box(11.6, .14, 1.6, 0, .66, 4.1, M.deck); for (let x = -5.6; x <= 5.7; x += 2.24) { box(.22, 2.9, .22, x, 2.1, 4.8, M.timber); box(.36, .4, .36, x, .2, 4.8, M.stone); }
    roof({ X: 7.1, Z: 5, h: 3.3, r: 3.8, y0: 3.55, tex: rep(tileTex(), 3, 2), thick: .26, sag: .3, lift: .45, rv: 1.1, gableInset: .42, gableFill: M.white, ridgeKind: 'tile' });
    if (opt.gate !== false) { const gz = opt.gateZ || 7.6; [-1.9, 1.9].forEach(x => { box(.36, 3, .36, x, 1.5, gz, M.timber); box(.5, .3, .5, x, .15, gz, M.stone); });
      box(4.4, .3, .4, 0, 2.6, gz, M.timber); roof({ X: 2.8, Z: .9, h: .6, r: 2.8, y0: 3.05, tex: rep(tileTex(), 2, 1), thick: .12, sag: .05, lift: .12, rv: 1, ridgeKind: 'tile' }).position.z = gz; lantern(-2.4, 2.2, gz + .4, true); lantern(2.4, 2.2, gz + .4, true); }
  }
  if (kind === 'kura') { // storehouse: black wall base, white plaster, heavy tile roof
    box(3.4, .4, 3.4, 0, .2, 0, M.stoneD);
    box(3.2, 1.3, 3.2, 0, 1.05, 0, wallM(namakoTex(), 3.2, 1.3)); box(3.2, 2.4, 3.2, 0, 2.9, 0, wallM(plasterTex(), 3.2, 2.4)); box(3.3, .16, 3.3, 0, 1.75, 0, M.white);
    box(1.1, 1.9, .14, 0, 1.4, 1.62, M.black); box(1.3, .12, .2, 0, 2.4, 1.64, M.white);
    box(.7, .6, .1, 0, 3.4, 1.62, new T.MeshBasicMaterial({ color: '#b88850' })); [-1, 1].forEach(s => box(.36, .66, .14, s * .56, 3.4, 1.66, M.black));
    box(3.4, .3, 3.4, 0, 4.25, 0, M.white);
    roof({ X: 2.3, Z: 2.3, h: 1.4, r: 2.3, y0: 4.55, tex: rep(tileTex(), 1, 1), thick: .25, sag: .08, lift: .1, rv: 1.1, ridgeKind: 'tile' });
  }

  // ---------- red-eave family, in the style of the surprise house ----------
  const lanTex = () => canvasTex('lan', 64, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#c8442a'); q.addColorStop(.5, '#ffb060'); q.addColorStop(1, '#c8442a'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(90,20,10,.5)'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 1.5); }, false);
  const warmPlaster = () => canvasTex('wplaster', 128, 128, (g, w, h) => { g.fillStyle = '#a8907a'; g.fillRect(0, 0, w, h); noise(g, w, h, .3, v => v < .5 ? '#8a7462' : '#c0a890'); });
  const RED = std('redlac', { color: '#8a2a1d', roughness: .35 }), GOLD = std('gold', { color: '#b8923a', roughness: .3, metalness: .6 }), NAVY = std('navy', { color: '#2c3350' });
  function swept({ a0, b0, a1, b1, h, y0, lift = .6, zc = 0, N = 240, Q = 14, gold = true }) {
    const R = new T.Group(); G.add(R);
    [0, 1].forEach(layer => { const p = [], c = [], ix = [], eave = [];
      for (let k = 0; k <= Q; k++) { const t = k / Q, a = a0 + (a1 - a0) * t, b = b0 + (b1 - b0) * t;
        for (let n = 0; n <= N; n++) { const u = (n % N) / N * 4, e = Math.floor(u), f = (u - e) * 2 - 1; let x, z;
          if (e === 0) { x = f * a; z = b } else if (e === 1) { x = a; z = -f * b } else if (e === 2) { x = -f * a; z = -b } else { x = -a; z = f * b }
          const wv = Math.abs(Math.sin((e % 2 ? z : x) * 8.5)), rib = layer ? 0 : .04 * wv, y = y0 + h * Math.pow(t, 1.35) + lift * Math.pow(Math.abs(f), 5) * Math.pow(1 - t, 2) + rib - layer * .09, q = .75 + .5 * wv - .12 * (k % 2);
          p.push(x, y, z + zc); if (layer) c.push(.2, .12, .08); else c.push(.17 * q, .2 * q, .3 * q);
          if (!layer && k === 0 && n < N && n % 3 === 0) eave.push(new T.Vector3(x, y - rib - .06, z + zc));
          if (k < Q && n < N) { const m = k * (N + 1) + n; ix.push(m, m + 1, m + N + 1, m + 1, m + N + 2, m + N + 1); } } }
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gg.setAttribute('color', new T.Float32BufferAttribute(c, 3)); gg.setIndex(ix); gg.computeVertexNormals();
      const o = new T.Mesh(gg, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .74 })); o.castShadow = o.receiveShadow = true; R.add(o);
      if (!layer) { const tb = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(eave, true, 'catmullrom', .1), 300, .075, 8, true), RED); tb.castShadow = true; R.add(tb); } });
    if (b1 < .3) { const rl = 2 * a1 + .2, rc = add(new T.CylinderGeometry(.15, .15, rl, 10), NAVY, 0, y0 + h + .08, zc, R); rc.rotation.z = Math.PI / 2;
      if (gold) [-1, 1].forEach(s2 => { const cn = add(new T.ConeGeometry(.16, .6, 10), GOLD, s2 * (rl / 2 + .05), y0 + h + .35, zc, R); cn.rotation.z = -s2 * .35; }); }
    return R;
  }
  function redVeranda(xs, z, y0, h, rail = true) { // red posts on round stones, a beam, low railings between the outer posts
    xs.forEach(x => { cyl(.09, .1, h, x, y0 + h / 2, z, RED, 16); box(.5, .12, .14, x, y0 + h - .1, z, RED); const st = add(new T.SphereGeometry(.2, 12, 8), M.stone, x, y0 + .02, z); st.scale.y = .4; });
    box(xs[xs.length - 1] - xs[0] + .3, .16, .16, (xs[0] + xs[xs.length - 1]) / 2, y0 + h + .02, z, RED);
    if (rail) [[xs[0], xs[1]], [xs[xs.length - 2], xs[xs.length - 1]]].forEach(([a, b]) => { [.28, .75].forEach(y => box(b - a, .07, .07, (a + b) / 2, y0 + y, z, RED)); for (let x = a + .4; x < b - .2; x += .4) box(.035, .75, .035, x, y0 + .38, z, RED); });
  }
  function paperLantern(x, y, z) { const l = add(new T.SphereGeometry(.24, 18, 14), new T.MeshBasicMaterial({ map: lanTex(), color: 0xe8ddd0 }), x, y, z); l.scale.y = 1.15; l.castShadow = false;
    cyl(.11, .11, .06, x, y + .29, z, M.black, 12); cyl(.11, .11, .06, x, y - .29, z, M.black, 12); cyl(.006, .006, .4, x, y + .48, z, M.black, 4); }
  function bonsai(x, z, s = 1) { cyl(.24 * s, .18 * s, .3 * s, x, .15 * s, z, M.stoneD, 14); cyl(.05 * s, .07 * s, .7 * s, x, .6 * s, z, M.timberL, 6);
    [[0, .95, 0, .34], [-.15, .72, .05, .26], [.17, .62, -.04, .22]].forEach(([dx, y, dz, r]) => { const b = add(new T.SphereGeometry(r * s, 12, 8), std('pine', { color: '#1e3a22' }), x + dx * s, y * s, z + dz * s); b.scale.y = .55; }); }
  function bigShoji(w, h, x, y, z, ry = 0) { shoji(w, h, x, y, z, ry, 4, 7); }
  function stepStones(z0, n) { for (let i = 0; i < n; i++) box(2.4 - i * .2, .16, .5, 0, .08 - i * .04, z0 + i * .5, M.stone); }

  if (kind === 'lantern') { // small red-eave cottage: one room, veranda with two red posts
    const FY = .5, WH = 2.5;
    box(5.6, .34, 5.2, 0, .17, .4, M.stoneD); box(4.6, .12, 4.6, 0, FY - .06, .3, M.deck);
    box(4, WH, 3.6, 0, FY + WH / 2, 0, wallM(warmPlaster(), 4, WH)); posts(4, 3.6, FY, FY + WH, 2);
    bigShoji(1.2, 2.1, -1.15, FY + 1.05, 1.83); bigShoji(1.2, 2.1, 1.15, FY + 1.05, 1.83); panel(.9, 2.1, 0, FY + 1.05, 1.82, M.black); noren(.95, 0, FY + 2.2, 1.86, NAVY);
    shoji(2.4, 1.2, 2.02, FY + 1.5, 0, Math.PI / 2, 4, 3); shoji(2.4, 1.2, -2.02, FY + 1.5, 0, -Math.PI / 2, 4, 3);
    redVeranda([-2.2, 2.2], 2.6, FY, WH, false); box(4.6, .1, 1, 0, FY - .05, 2.3, M.deck);
    swept({ a0: 3.3, b0: 3.2, a1: 1.1, b1: .05, h: 1.9, y0: FY + WH + .05, lift: .45, zc: .3 });
    paperLantern(-2.2, FY + WH - .5, 2.7); paperLantern(2.2, FY + WH - .5, 2.7); bonsai(1.4, 3.3, .9); stepStones(3, 2);
  }
  if (kind === 'veranda') { // the surprise house: wide room, four red posts, railings, swept roof
    const FY = .55, WH = 2.85;
    box(9.4, .34, 8.9, 0, .17, .75, M.stoneD); box(8.6, .12, 8.2, 0, FY - .06, .75, M.deck);
    box(8.2, WH, 6.4, 0, FY + WH / 2, 0, wallM(warmPlaster(), 8.2, WH)); posts(8.2, 6.4, FY, FY + WH, 1.4);
    [-3.33, -2.02, 2.02, 3.33].forEach(x => bigShoji(1.28, 2.2, x, FY + 1.1, 3.23)); [-.66, .66].forEach(x => bigShoji(1.32, 2.2, x, FY + 1.1, 3.24));
    noren(1.6, 0, FY + 2.3, 3.3, NAVY); shoji(8, .5, 0, FY + 2.57, 3.23, 0, 12, 1);
    shoji(5, 1.3, 4.12, FY + 1.6, 0, Math.PI / 2, 4, 4); shoji(5, 1.3, -4.12, FY + 1.6, 0, -Math.PI / 2, 4, 4);
    redVeranda([-4.35, -1.5, 1.5, 4.35], 4.75, FY, WH);
    swept({ a0: 5.6, b0: 4.9, a1: 2.3, b1: .06, h: 2.3, y0: FY + WH + .05, lift: .6, zc: .75 });
    [-3.6, -2.4, 2.4, 3.6].forEach(x => paperLantern(x, FY + WH - .55, 4.9)); bonsai(-1.9, 5.5); bonsai(1.9, 5.5); stepStones(5.4, 3);
  }
  if (kind === 'pavilion') { // two floors, a lower skirt roof, a red balcony and a swept top roof
    const FY = .55, WH = 2.7, U = FY + WH + .9, UH = 2.3;
    box(10, .34, 8.6, 0, .17, .6, M.stoneD); box(9.2, .12, 7.8, 0, FY - .06, .6, M.deck);
    box(8.4, WH, 6, 0, FY + WH / 2, 0, wallM(warmPlaster(), 8.4, WH)); posts(8.4, 6, FY, FY + WH, 1.4);
    [-3.4, -2.05, 2.05, 3.4].forEach(x => bigShoji(1.3, 2.1, x, FY + 1.05, 3.03)); bigShoji(2.6, 2.1, 0, FY + 1.05, 3.03); noren(1.7, 0, FY + 2.2, 3.1, NAVY);
    shoji(4.6, 1.3, 4.22, FY + 1.5, 0, Math.PI / 2, 4, 4); shoji(4.6, 1.3, -4.22, FY + 1.5, 0, -Math.PI / 2, 4, 4);
    redVeranda([-4.5, -1.5, 1.5, 4.5], 4.3, FY, WH);
    swept({ a0: 5.9, b0: 4.6, a1: 3.4, b1: 2.6, h: .8, y0: FY + WH + .05, lift: .45, zc: .6, gold: false });
    box(6.4, UH, 4.6, 0, U + UH / 2, 0, wallM(warmPlaster(), 6.4, UH)); posts(6.4, 4.6, U, U + UH, 1.6);
    [-2.2, -.75, .75, 2.2].forEach(x => bigShoji(1.3, 1.6, x, U + .95, 2.33)); shoji(3.6, 1, 3.22, U + 1.2, 0, Math.PI / 2, 4, 3); shoji(3.6, 1, -3.22, U + 1.2, 0, -Math.PI / 2, 4, 3);
    box(7.4, .1, 5.6, 0, U - .02, 0, M.deck); [.3, .7].forEach(y => { box(7.4, .07, .07, 0, U + y, 2.8, RED); [-1, 1].forEach(s2 => box(.07, .07, 5.6, s2 * 3.7, U + y, 0, RED)); });
    for (let x = -3.6; x <= 3.65; x += .4) box(.035, .7, .035, x, U + .35, 2.8, RED);
    swept({ a0: 4.6, b0: 3.7, a1: 1.6, b1: .05, h: 2, y0: U + UH + .05, lift: .55 });
    [-3.8, -2.4, 2.4, 3.8].forEach(x => paperLantern(x, FY + WH - .55, 4.45)); [-2.6, 2.6].forEach(x => paperLantern(x, U + UH - .4, 2.95));
    bonsai(-2, 5.1); bonsai(2, 5.1); stepStones(4.9, 3);
  }
  return G;
}
