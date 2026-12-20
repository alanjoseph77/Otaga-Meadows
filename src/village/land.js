// A 16 m x 14 m plot of land (engine plots 9, 10 and 11). Owned land gets a bamboo fence with a gate,
// a gravel path in from the gate and short grass; everything on it (the house, garden beds, trees, lanterns,
// benches...) is an item from the game that you can move in Edit land, and all but the house can go in your bag. Land for sale is
// wild grass with corner stakes, a rope and a sign. The 3D only shows the game's state: update(viewPlot).
// The three plots stand in one straight row (plot 9 in the middle) and share fence lines: plot 9 always
// draws both side fences, its neighbours never draw the side they share with it. When you own a neighbour,
// plot 9 opens a gap in that side so your land is one walk-through farm (setOpen).
import { makeHouse } from './houses.js';
import { LAYOUTS, LAND, OUTDOOR, HOUSES, PLOT_GEO } from '../game/catalog.js';
import { footprint, itemPoint } from '../game/rules.js';
import { cropGeometry, cropMaterials } from './crops.js';
import { makeOutdoor, makeSapling } from './outdoor.js';

export const FX = 8, FZ = 7;                     // fence half-width and half-depth
const TREE_SIZE = { sakura: .5, maple: .46, pine: .42 };

export function buildLand(id) {
  const T = window.__THREE, S = window.__scene, H = window.__height, Q = window.__PLOTS[id];
  const L = LAND[id], layout = LAYOUTS[L.layout];
  const g = new T.Group(); g.position.set(Q.x, H(Q.x, Q.z), Q.z); g.rotation.y = Q.ry; S.add(g);
  const c = Math.cos(Q.ry), s2 = Math.sin(Q.ry);
  const world = (lx, lz) => Q.loc(lx, lz);
  const local = (x, z) => { const dx = x - Q.x, dz = z - Q.z; return [dx * c - dz * s2, dx * s2 + dz * c]; };
  let sd = 31 + id * 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const M = (col, extra) => new T.MeshStandardMaterial(Object.assign({ color: col, roughness: .85 }, extra));
  const mats = mat();
  function mat() {
    const tex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
    const speck = (cx, w, h, n, cols) => { for (let i = 0; i < n; i++) { cx.fillStyle = cols[i % cols.length]; cx.globalAlpha = .25 + rnd() * .35; cx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } cx.globalAlpha = 1; };
    const soilTex = tex(512, 512, (cx, w, h) => { cx.fillStyle = '#3a2a1c'; cx.fillRect(0, 0, w, h); speck(cx, w, h, 36000, ['#2a1c12', '#4a3626', '#56402c', '#231710']); });
    return {
      gravel: M('#ffffff', { map: tex(512, 512, (cx, w, h) => { cx.fillStyle = '#5e5c57'; cx.fillRect(0, 0, w, h); speck(cx, w, h, 48000, ['#76746e', '#4a4844', '#85837c', '#55534e']); }), roughness: 1 }),
      soilTex, bamboo: M('#8c8650', { roughness: .6 }), knot: M('#1a1410', { roughness: .9 }), post: M('#2a1c13', { roughness: .8 }), stone: M('#55534f', { roughness: .9 }),
      edge: M('#4a3424', { roughness: .9 }), roof: M('#23262e', { roughness: .8 }), wood: M('#5a3e28'), rope: M('#b09a6a'), lampLit: M('#ffd9a0', { emissive: '#ffb060', emissiveIntensity: 1.2 }),
    };
  }
  const add = (geo, m, x, y, z, parent) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (w, h, d, x, y, z, m, parent) => add(new T.BoxGeometry(w, h, d), m, x, y, z, parent);
  const plane = (w, d, x, y, z, m, u, v, parent) => { const geo = new T.PlaneGeometry(w, d), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * u, uv.getY(k) * v);
    const o = add(geo, m, x, y, z, parent); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
  const blockAt = (lx, lz, r) => { const w = world(lx, lz); window.__block(w[0], w[1], r); };

  // grass blades as one instanced mesh; skip(x, z) keeps them off paths and beds
  function grass(parent, n, tall, skip) {
    const blade = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + rnd(), h = (tall ? .22 : .1) + rnd() * (tall ? .3 : .12), w = .018, lean = .03 + rnd() * (tall ? .12 : .05), ca = Math.cos(a), sa = Math.sin(a);
      blade.push(-w * sa, 0, w * ca, w * sa, 0, -w * ca, lean * ca, h, lean * sa); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(blade, 3)); geo.computeVertexNormals();
    const N = matchMedia('(pointer:coarse)').matches ? n * .4 | 0 : n, im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9 }), N), m4 = new T.Matrix4(), q4 = new T.Quaternion(), cc = new T.Color(); let k = 0, tries = 0;
    while (k < N && tries++ < N * 4) { const x = (rnd() - .5) * FX * 2 * .98, z = (rnd() - .5) * FZ * 2 * .98; if (skip(x, z)) continue;
      const sc = .8 + rnd() * .7; q4.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6.3); m4.compose(new T.Vector3(x, .03, z), q4, new T.Vector3(sc, sc * (.8 + rnd() * .5), sc));
      im.setMatrixAt(k, m4); im.setColorAt(k, tall ? cc.setRGB(.2 + rnd() * .08, .27 + rnd() * .08, .1 + rnd() * .04) : cc.setRGB(.13 + rnd() * .05, .25 + rnd() * .07, .1 + rnd() * .03)); k++; }
    im.count = k; im.receiveShadow = true; parent.add(im); im.userData.base = [...Array(k)].map((_, i) => { const m = new T.Matrix4(); im.getMatrixAt(i, m); return m; }); return im;
  }
  // a sign on a post: a canvas sprite whose text can change
  function sign(parent, lx, lz) {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 200; const tx = new T.CanvasTexture(cv);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, toneMapped: false })); sp.scale.set(2.3, .72, 1); sp.position.set(lx, 1.95, lz); parent.add(sp); box(.1, 1.55, .1, lx, .78, lz, mats.post, parent);
    return (top, big, small, gold) => { const t = cv.getContext('2d'); t.clearRect(0, 0, 640, 200);
      t.fillStyle = 'rgba(16,12,26,.82)'; t.beginPath(); t.roundRect(8, 8, 624, 184, 36); t.fill(); t.strokeStyle = gold ? '#ffd66b' : '#9fd0a0'; t.lineWidth = 5; t.stroke(); t.textAlign = 'center';
      t.fillStyle = gold ? '#ffd66b' : '#9fd0a0'; t.font = '700 38px sans-serif'; t.fillText(top, 320, 60);
      t.fillStyle = '#fff'; t.font = '700 56px sans-serif'; t.fillText(big, 320, 122);
      t.fillStyle = 'rgba(255,255,255,.75)'; t.font = '400 32px sans-serif'; t.fillText(small, 320, 170); tx.needsUpdate = true; };
  }

  // the lamp by the gate is there from the start, so the lights never change while you play
  const lamp = new T.PointLight('#ffb070', .7, 14, 2); const lp = world(-1.5, FZ - .6); lamp.position.set(lp[0], g.position.y + 3.2, lp[1]); S.add(lamp);

  // ---------- land for sale: wild grass, four stakes and a rope ----------
  let wild = null, owned = null, setSign = null, sideRun = null;
  const sides = {}, GAP = [-2.7, -.3];                            // a 2.4 m opening, clear of beds and trees
  function buildWild() {
    wild = new T.Group(); g.add(wild);
    grass(wild, 7000, true, () => false);
    const cs = [[-FX, -FZ], [FX, -FZ], [FX, FZ], [-FX, FZ]];
    cs.forEach(([x, z]) => box(.09, .7, .09, x, .35, z, mats.wood, wild));
    cs.forEach(([x, z], i) => { const [x2, z2] = cs[(i + 1) % 4]; if (shared && x === x2 && Math.sign(x) === shared) return; const len = Math.hypot(x2 - x, z2 - z), r = add(new T.CylinderGeometry(.012, .012, len, 4), mats.rope, (x + x2) / 2, .6, (z + z2) / 2, wild);
      r.rotation.order = 'YXZ'; r.rotation.y = Math.atan2(x2 - x, z2 - z); r.rotation.x = Math.PI / 2; });
    setSign = sign(wild, 0, FZ + .5);
  }

  // ---------- owned land ----------
  const beside = Q.beside || 0;
  const shared = beside ? (beside < 0 ? 1 : -1) : 0;                  // the side (x sign) this plot shares with plot 9
  let itemsG = null, grassIM = null;
  function buildOwned() {
    owned = new T.Group(); g.add(owned);
    const pz0 = PLOT_GEO.pathZ;
    // the path in from the gate, with stepping stones
    plane(1.7, FZ - pz0, 0, .075, (pz0 + FZ) / 2, mats.gravel, .8, (FZ - pz0) / 2.4, owned);
    for (let z = pz0 + .3; z < FZ - .2; z += .62) { const st = add(new T.CylinderGeometry(.36, .38, .08, 9), mats.stone, (rnd() - .5) * .14, .1, z, owned); st.scale.set(1.15, 1, .78); st.rotation.y = rnd(); }
    // short grass everywhere else; blades under things you put down are hidden (hideGrass)
    grassIM = grass(owned, 11000, false, (x, z) => Math.abs(x) < 1 && z > pz0 - .2);
    grassIM.userData.pos = grassIM.userData.base.map(m => [m.elements[12], m.elements[14]]);
    // bamboo fence (yotsume-gaki) with a gap for the gate
    const run = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.75));
      for (let k = 0; k <= n; k++) { const t = k / n; add(new T.CylinderGeometry(.055, .06, 1.05, 8), mats.bamboo, x0 + (x1 - x0) * t, .52, z0 + (z1 - z0) * t, owned); }
      [.32, .62, .9].forEach(y => { const r = add(new T.CylinderGeometry(.026, .026, len, 6), mats.bamboo, (x0 + x1) / 2, y, (z0 + z1) / 2, owned); r.rotation.order = 'YXZ'; r.rotation.x = Math.PI / 2; r.rotation.y = ang; });
      const m = Math.round(len / .42); for (let k = 1; k < m; k++) { const t = k / m, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; add(new T.CylinderGeometry(.018, .018, .95, 5), mats.bamboo, x, .5, z, owned); [.32, .62, .9].forEach(y => box(.05, .04, .05, x, y, z, mats.knot, owned)); } };
    run(-FX, -FZ, FX, -FZ); run(-FX, FZ, -1.15, FZ); run(1.15, FZ, FX, FZ);
    // the side fences: separate, so plot 9 can open a gap into land you buy next door
    sideRun = (sx, open) => { const grp = new T.Group(); owned.add(grp); const keep = owned; owned = grp;
      if (open) { run(sx * FX, -FZ, sx * FX, GAP[0]); run(sx * FX, GAP[1], sx * FX, FZ); [GAP[0], GAP[1]].forEach(z => box(.16, 1.3, .16, sx * FX, .65, z, mats.post, grp)); } else run(sx * FX, -FZ, sx * FX, FZ);
      owned = keep; return grp; };
    [-1, 1].forEach(sx => { if (sx !== shared) sides[sx] = sideRun(sx, false); });
    [-1.15, 1.15].forEach(x => { box(.16, 1.7, .16, x, .85, FZ, mats.post, owned); box(.3, .16, .3, x, .08, FZ, mats.stone, owned); });
    box(2.7, .12, .14, 0, 1.62, FZ, mats.post, owned); box(2.9, .08, .5, 0, 1.78, FZ, mats.roof, owned);
    setSign = sign(owned, -2.55, FZ + .4);
    itemsG = new T.Group(); owned.add(itemsG);
    // walls you cannot walk through: the fence (gate left open)
    for (let x = -FX; x <= FX + .01; x += .45) { blockAt(x, -FZ, .25); if (Math.abs(x) > 1.2) blockAt(x, FZ, .25); }
    for (let z = -FZ; z <= FZ + .01; z += .45) [-1, 1].forEach(sx => { if (sx !== shared) blockAt(sx * FX, z, .25); });
  }

  // ---------- the things on your land: one 3D object per game item, kept in step with the view ----------
  const objs = new Map(); let items = [];
  const cm = cropMaterials(T), halo = window.__haloTex, zero = new T.Matrix4().makeScale(0, 0, 0);
  // solid things get a row of round walls along their length; we remember them to take them away again
  function wallsFor(it) { const f = footprint(it.type, it.kind, it.x, it.z, it.rot), w = f.x1 - f.x0, d = f.z1 - f.z0, r = Math.min(w, d) / 2, long = Math.max(w, d), n = Math.max(1, Math.round(long / (2 * r))), out = [];
    for (let k = 0; k < n; k++) { const t = n === 1 ? .5 : (k + .5) / n, lx = w >= d ? f.x0 + w * t : it.x, lz = w >= d ? it.z : f.z0 + d * t, wp = world(lx, lz); window.__block(wp[0], wp[1], r); out.push(wp); } return out; }
  // a home with its gravel round it, facing +z; the house stands back so the door step is on the gravel
  // (every home in HOUSES: its size, where it stands back on its gravel, its walls and door step)
  function houseModel(kind) { const grp = new T.Group(), H = HOUSES[kind];
    plane(H.w, H.d, 0, .07, 0, mats.gravel, H.w / 1.8, H.d / 1.8, grp);
    const h = makeHouse(T, kind, {}); h.position.z = H.back; h.scale.setScalar(H.s || 1); h.traverse(m => { if (m.isMesh && !(m.material && m.material.transparent)) m.castShadow = m.receiveShadow = true; }); grp.add(h);
    const st = add(new T.CylinderGeometry(.34, .38, .1, 9), mats.stone, H.door[0], .1, H.door[1] - .2, grp); st.scale.set(1.3, 1, .8);
    return grp; }
  // the house walls: a ring of round walls along its wall box (its door is on the +z side)
  function houseWalls(it) { const out = [], put = (px, pz) => { const [lx, lz] = itemPoint(it, px, pz), wp = world(lx, lz); window.__block(wp[0], wp[1], .45); out.push(wp); };
    const [x0, x1, z0, z1] = HOUSES[it.kind].walls, nx = Math.ceil((x1 - x0) / .5), nz = Math.ceil((z1 - z0) / .5);
    for (let k = 0; k <= nx; k++) { const x = x0 + (x1 - x0) * k / nx; put(x, z0); put(x, z1); } for (let k = 1; k < nz; k++) { const z = z0 + (z1 - z0) * k / nz; put(x0, z); put(x1, z); } return out; }
  function makeObj(it) {
    const o = { key: [it.type, it.kind, it.x, it.z, it.rot].join(), walls: [] };
    if (it.type === 'house') { o.grp = houseModel(it.kind); o.grp.position.set(it.x, 0, it.z); o.grp.rotation.y = it.rot * Math.PI / 2; itemsG.add(o.grp); o.walls = houseWalls(it); return o; }
    if (it.type === 'tree') { o.grp = new T.Group(); S.add(o.grp); o.shown = null; return o; }
    o.grp = makeOutdoor(T, it.kind); o.grp.position.set(it.x, 0, it.z); o.grp.rotation.y = it.rot * Math.PI / 2; itemsG.add(o.grp);
    if (it.type === 'bed') { o.soil = o.grp.userData.soil; o.leaf = new T.Mesh(undefined, cm.leaf); o.fruit = new T.Mesh(undefined, cm.fruit);
      [o.leaf, o.fruit].forEach(m => { m.position.y = .21; m.castShadow = m.receiveShadow = true; m.visible = false; o.grp.add(m); });
      o.glow = new T.Sprite(new T.SpriteMaterial({ map: halo, color: '#ffd66b', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 })); o.glow.scale.set(.8, .8, 1); o.glow.position.y = 1.1; o.glow.visible = false; o.grp.add(o.glow); o.shown = null; }
    else if (OUTDOOR[it.kind].solid) o.walls = wallsFor(it);
    return o;
  }
  function dropObj(id) { const o = objs.get(id); if (!o) return; objs.delete(id);
    o.grp.parent && o.grp.parent.remove(o.grp); o.grp.traverse(m => { if (m.isMesh && m.geometry && !(m === o.leaf || m === o.fruit)) m.geometry.dispose(); });
    o.walls.forEach(([x, z]) => window.__unblock(x, z, .02)); }
  function showBed(o, st) {
    const key = st && st.stage >= 0 ? st.crop + st.stage : '';
    o.soil.color.set(st && st.watered && st.stage < 2 ? '#7a6a62' : '#ffffff');
    if (o.shown === key) return; o.shown = key;
    if (!key) { o.leaf.visible = o.fruit.visible = o.glow.visible = false; return; }
    const geo = cropGeometry(T, st.crop, st.stage);
    o.leaf.geometry = geo.leaf; o.leaf.visible = true; o.fruit.visible = !!geo.fruit; if (geo.fruit) o.fruit.geometry = geo.fruit;
    o.glow.visible = st.stage === 2;
  }
  function showTree(o, it) {
    const st = it.tree, key = st.kind + st.stage; if (o.shown === key) return; o.shown = key;
    o.grp.children.slice().forEach(m => { o.grp.remove(m); m.geometry && m.geometry.dispose(); });
    o.walls.forEach(([x, z]) => window.__unblock(x, z, .02)); o.walls = [];
    if (!window.__KIT) return;
    const w = world(it.x, it.z), sc = TREE_SIZE[st.kind] * (st.stage ? 1 : .32);
    const out = window.__KIT.plant([{ kind: st.kind, x: w[0], y: g.position.y - .05, z: w[1], s: sc, rot: it.x * 1.3, seed: 700 + Math.round(it.x * 10 + it.z * 3) }], o.grp);
    out.forEach(cc => { window.__block(cc[0], cc[1], Math.max(.3, cc[2])); o.walls.push([cc[0], cc[1]]); });
  }
  function hideGrass() { if (!grassIM) return; const fs = items.map(it => footprint(it.type, it.kind, it.x, it.z, it.rot)), P = grassIM.userData.pos, B = grassIM.userData.base;
    for (let k = 0; k < P.length; k++) { const [x, z] = P[k], under = fs.some(f => x > f.x0 - .08 && x < f.x1 + .08 && z > f.z0 - .08 && z < f.z1 + .08); grassIM.setMatrixAt(k, under ? zero : B[k]); }
    grassIM.instanceMatrix.needsUpdate = true; }
  function syncItems(list) {
    items = list; let changed = false; const seen = new Set();
    for (const it of list) { seen.add(it.id); let o = objs.get(it.id); const key = [it.type, it.kind, it.x, it.z, it.rot].join();
      if (o && o.key !== key) { dropObj(it.id); o = null; }
      if (!o) { o = makeObj(it); objs.set(it.id, o); changed = true; }
      if (it.type === 'bed') showBed(o, it.crop); if (it.type === 'tree') showTree(o, it); }
    for (const id of [...objs.keys()]) if (!seen.has(id)) { dropObj(id); changed = true; }
    if (changed) hideGrass();
  }

  // the see-through preview while you choose where to put something
  let ghost = null;
  function setGhost(type, kind) {
    if (ghost) { itemsG.remove(ghost); ghost = null; } if (!type) return null;
    ghost = type === 'tree' ? makeSapling(T) : type === 'house' ? houseModel(kind) : makeOutdoor(T, kind);
    ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; o.material.depthWrite = false; o.castShadow = false; } });
    itemsG.add(ghost); return { move(x, z, rot, ok) { ghost.position.set(x, type === 'house' ? .01 : .02, z); ghost.rotation.y = rot * Math.PI / 2; ghost.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.set(ok ? '#0a3010' : '#801010'); }); } };
  }

  // a gold outline round the thing you picked in Edit land (f: its footprint, or null)
  let markG = null;
  function setMark(f) {
    if (markG) { markG.parent.remove(markG); markG.traverse(o => o.geometry && o.geometry.dispose()); markG = null; }
    if (!f || !itemsG) return;
    markG = new T.Group(); const m = new T.MeshBasicMaterial({ color: '#ffd66b', toneMapped: false }), t = .08, w = f.x1 - f.x0 + .24, d = f.z1 - f.z0 + .24, cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2;
    [[w + t, t, cx, cz - d / 2], [w + t, t, cx, cz + d / 2], [t, d, cx - w / 2, cz], [t, d, cx + w / 2, cz]].forEach(([a, b, x, z]) => { const o = new T.Mesh(new T.BoxGeometry(a, .04, b), m); o.position.set(x, .14, z); markG.add(o); });
    itemsG.add(markG); }
  // hide a thing while you carry it somewhere else (Edit land); hold(null) shows them all again
  function hold(id) { objs.forEach((o, k) => { o.grp.visible = k !== id; }); }
  // where the door step of your house is on this plot, and which way it faces (an angle in plot space), or null
  function door() { const h = items.find(it => it.type === 'house'); if (!h) return null; const D = HOUSES[h.kind].door, p = itemPoint(h, D[0], D[1]); return { lx: p[0], lz: p[1], rot: h.rot }; }
  // plot 9 only: open or close the gap in a side fence (sx = -1 or 1)
  const opened = {};
  function setOpen(sx, open) {
    if (!isOwned || !sideRun || opened[sx] === !!open) return; opened[sx] = !!open;
    if (sides[sx]) { owned.remove(sides[sx]); sides[sx].traverse(o => o.geometry && o.geometry.dispose()); }
    sides[sx] = sideRun(sx, open);
    const w = world(sx * FX, (GAP[0] + GAP[1]) / 2);
    if (open) window.__unblock(w[0], w[1], 1.1); else for (let z = GAP[0]; z <= GAP[1] + .01; z += .45) blockAt(sx * FX, z, .25);
  }

  // stepping stones from the gate to the lane, when the gate stands back from it
  if (window.__distPath) { const walk = new T.Group(); g.add(walk);
    for (let z = FZ + .6; z < FZ + 14; z += .62) { const w = world(0, z); if (window.__distPath(w[0], w[1]).d < 1.3) break;
      const st = add(new T.CylinderGeometry(.34, .36, .08, 9), mats.stone, (rnd() - .5) * .16, H(w[0], w[1]) - g.position.y + .03, z, walk); st.scale.set(1.15, 1, .78); st.rotation.y = rnd(); } }

  let isOwned = null;
  function update(vp) {
    const own = !!vp.owner;
    if (own !== isOwned) { isOwned = own;
      if (own) { if (wild) { g.remove(wild); wild = null; } buildOwned(); } else buildWild(); }
    if (own) {
      setSign(`${L.label.toUpperCase()} · ${L.district.toUpperCase()}`, `${vp.ownerName || 'Someone'}'s land`, `16 m × 14 m · ${(vp.items || []).filter(i => i.type === 'house').map(i => HOUSES[i.kind].name.toLowerCase() + ' · ').join('')}${(vp.items || []).filter(i => i.type === 'bed').length} beds`, true);
      syncItems(vp.items || []);
    } else if (!L.price) setSign(`${L.label.toUpperCase()} · ${L.district.toUpperCase()}`, 'Free plot', 'claim it with a land deed', false);
    else setSign(`FOR SALE · ${L.label.toUpperCase()}`, `${L.price.toLocaleString()} coins`, '16 m × 14 m · walk up and press E', false);
  }

  // what is close to plot point (lx, lz)
  function near(lx, lz) {
    if (!isOwned) return Math.abs(lx) < FX + 1 && lz > FZ - 1.5 && lz < FZ + 2.5 && Math.abs(lx) < 2.5 ? { type: 'sale' } : null;
    const d = door(); if (d && Math.hypot(lx - d.lx, lz - d.lz) < 1.3) return { type: 'door', item: items.find(it => it.type === 'house') };
    let best = null, bd = .8;
    items.forEach(it => { if (it.type === 'house') { const W = HOUSES[it.kind].walls, p = itemPoint(it, (W[0] + W[1]) / 2, (W[2] + W[3]) / 2); if (Math.hypot(lx - p[0], lz - p[1]) < Math.max(W[1] - W[0], W[3] - W[2]) / 2 + 1 && bd > .5) { bd = .5; best = { type: 'house', id: it.id, item: it }; } return; } const f = footprint(it.type, it.kind, it.x, it.z, it.rot), d = Math.hypot(Math.max(0, f.x0 - lx, lx - f.x1), Math.max(0, f.z0 - lz, lz - f.z1)); if (d < bd) { bd = d; best = { type: it.type, id: it.id, item: it }; } });
    return best;
  }
  const inside = (x, z, m = 0) => { const [lx, lz] = local(x, z); return Math.abs(lx) < FX + m && Math.abs(lz) < FZ + m; };
  return { id, group: g, label: L.label, layout, local, world, ry: Q.ry, beside, update, near, inside, setOpen, setGhost, setMark, hold, door, get items() { return items; }, get owned() { return isOwned; } };
}
