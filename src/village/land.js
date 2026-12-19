// A 16 m x 14 m plot of land (engine plots 9, 10 and 11). Owned land gets a bamboo fence with a gate,
// gravel, short grass, crop beds and tree spots (the starter plot also has the hut). Land for sale is
// wild grass with corner stakes, a rope and a sign. The 3D only shows the game's state: update(viewPlot).
// The three plots stand in one straight row (plot 9 in the middle) and share fence lines: plot 9 always
// draws both side fences, its neighbours never draw the side they share with it. When you own a neighbour,
// plot 9 opens a gap in that side so your land is one walk-through farm (setOpen).
import { makeHouse } from './houses.js';
import { LAYOUTS, LAND, CROPS } from '../game/catalog.js';
import { cropGeometry, cropMaterials } from './crops.js';

export const FX = 8, FZ = 7;                     // fence half-width and half-depth
export const HUT_Z = -3.6;                       // where the hut stands on the starter plot
export const ENTRY = [0, HUT_Z + 3.05];          // the shoe stone in front of the hut door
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
    im.count = k; im.receiveShadow = true; parent.add(im); return im;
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
  const beside = Q.beside || 0, mx = beside > 0 ? -1 : 1;          // a plot on the +x side of plot 9 is laid out mirrored
  const beds = layout.beds.map(b => ({ ...b, x: b.x * mx })), spots = layout.trees.map(t => ({ ...t, x: t.x * mx }));
  const shared = beside ? (beside < 0 ? 1 : -1) : 0;                  // the side (x sign) this plot shares with plot 9
  function buildOwned() {
    owned = new T.Group(); g.add(owned);
    const pz0 = layout.hut ? HUT_Z + 3.7 : -FZ + 1;
    // gravel round the hut, and the path to the gate with stepping stones
    if (layout.hut) plane(6.2, 6.6, 0, .07, HUT_Z + .4, mats.gravel, 3.5, 3.5, owned);
    plane(1.7, FZ - pz0, 0, .075, (pz0 + FZ) / 2, mats.gravel, .8, (FZ - pz0) / 2.4, owned);
    for (let z = pz0 + .3; z < FZ - .2; z += .62) { const st = add(new T.CylinderGeometry(.36, .38, .08, 9), mats.stone, (rnd() - .5) * .14, .1, z, owned); st.scale.set(1.15, 1, .78); st.rotation.y = rnd(); }
    grass(owned, 11000, false, (x, z) => (layout.hut && Math.abs(x) < 3.3 && z > HUT_Z - 2.9 && z < HUT_Z + 3.7) || (Math.abs(x) < 1 && z > pz0 - .2) ||
      beds.some(bd => Math.abs(x - bd.x) < bd.w / 2 + .15 && Math.abs(z - bd.z) < bd.d / 2 + .15) || spots.some(t => Math.hypot(x - t.x, z - t.z) < .5));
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
    // the hut, a bench and a stone lantern (starter plot only)
    if (layout.hut) { const hut = makeHouse(T, 'hut', {}); hut.position.set(0, 0, HUT_Z); owned.add(hut);
      box(1.6, .08, .45, 5.8, .45, -5.6, mats.wood, owned); [-1, 1].forEach(s => box(.1, .42, .4, 5.8 + s * .65, .21, -5.6, mats.wood, owned));
      box(.5, .25, .5, 6.6, .12, -3.9, mats.stone, owned); box(.16, .7, .16, 6.6, .6, -3.9, mats.stone, owned); box(.42, .38, .42, 6.6, 1.12, -3.9, mats.lampLit, owned); box(.62, .1, .62, 6.6, 1.36, -3.9, mats.stone, owned); }
    // a water barrel with a ladle by the beds
    const bx = (layout.hut ? -1.6 : -1.4) * mx, bz = layout.hut ? 3.4 : 0;
    add(new T.CylinderGeometry(.32, .28, .62, 14), mats.wood, bx, .31, bz, owned); add(new T.CircleGeometry(.29, 14), M('#1a2a3a', { roughness: .15, metalness: .2 }), bx, .58, bz, owned).rotation.x = -Math.PI / 2;
    [.12, .5].forEach(y => add(new T.TorusGeometry(.31, .015, 4, 18), mats.knot, bx, y, bz, owned).rotation.x = Math.PI / 2);
    // crop beds: soil with a wooden edge; the soil darkens when watered; the crop mesh is swapped as it grows
    const cm = cropMaterials(T), halo = window.__haloTex;
    beds.forEach(bd => {
      bd.soil = M('#ffffff', { map: mats.soilTex, roughness: 1 }); box(bd.w, .14, bd.d, bd.x, .1, bd.z, bd.soil, owned);
      [[bd.w + .1, .16, .08, 0, -bd.d / 2 - .04], [bd.w + .1, .16, .08, 0, bd.d / 2 + .04], [.08, .16, bd.d + .1, -bd.w / 2 - .04, 0], [.08, .16, bd.d + .1, bd.w / 2 + .04, 0]].forEach(([w, h, d, x, z]) => box(w, h, d, bd.x + x, .12, bd.z + z, mats.edge, owned));
      for (let r = 0; r < 2; r++) box(.4, .05, bd.d - .2, bd.x - .3 + r * .6, .19, bd.z, bd.soil, owned);
      bd.leaf = new T.Mesh(undefined, cm.leaf); bd.fruit = new T.Mesh(undefined, cm.fruit);
      [bd.leaf, bd.fruit].forEach(m => { m.position.set(bd.x, .21, bd.z); m.castShadow = m.receiveShadow = true; m.visible = false; owned.add(m); });
      bd.glow = new T.Sprite(new T.SpriteMaterial({ map: halo, color: '#ffd66b', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 }));
      bd.glow.scale.set(.8, .8, 1); bd.glow.position.set(bd.x, 1.1, bd.z); bd.glow.visible = false; owned.add(bd.glow); bd.shown = null;
    });
    // tree spots: a ring of stones when empty; a tree from the garden's own kit when planted
    // an empty tree spot: a round of dug soil with a bamboo stake, ready for a sapling
    const dug = M('#ffffff', { map: mats.soilTex, roughness: 1 });
    spots.forEach(t => { t.ring = new T.Group(); owned.add(t.ring); const d = add(new T.CylinderGeometry(.55, .62, .08, 20), dug, t.x, .03, t.z, t.ring); d.castShadow = false;
      add(new T.CylinderGeometry(.018, .022, .9, 6), mats.bamboo, t.x + .12, .45, t.z - .05, t.ring); add(new T.TorusGeometry(.03, .008, 4, 10), mats.rope, t.x + .12, .62, t.z - .05, t.ring).rotation.x = Math.PI / 2;
      t.tree = new T.Group(); S.add(t.tree); t.shown = null; t.blocked = false; });
    // walls you cannot walk through: the fence (gate left open) and the hut
    for (let x = -FX; x <= FX + .01; x += .45) { blockAt(x, -FZ, .25); if (Math.abs(x) > 1.2) blockAt(x, FZ, .25); }
    for (let z = -FZ; z <= FZ + .01; z += .45) [-1, 1].forEach(sx => { if (sx !== shared) blockAt(sx * FX, z, .25); });
    if (layout.hut) { for (let x = -2.1; x <= 2.11; x += .5) { blockAt(x, HUT_Z - 2, .45); blockAt(x, HUT_Z + 2.3, .45); } for (let z = HUT_Z - 2; z <= HUT_Z + 2.31; z += .5) { blockAt(-2.1, z, .45); blockAt(2.1, z, .45); }
      blockAt(5.8, -5.6, .5); blockAt(6.6, -3.9, .3); }
    blockAt(bx, bz, .4);
  }

  function showBed(bd, st, crop) {
    const key = st && st.stage >= 0 ? crop + st.stage : '';
    bd.soil.color.set(st && st.watered && st.stage < 2 ? '#7a6a62' : '#ffffff');
    if (bd.shown === key) return; bd.shown = key;
    if (!key) { bd.leaf.visible = bd.fruit.visible = bd.glow.visible = false; return; }
    const geo = cropGeometry(T, crop, st.stage);
    bd.leaf.geometry = geo.leaf; bd.leaf.visible = true; bd.fruit.visible = !!geo.fruit; if (geo.fruit) bd.fruit.geometry = geo.fruit;
    bd.glow.visible = st.stage === 2; bd.glow.material.color.set(st.stage === 2 ? '#ffd66b' : '#ff8a6b');
  }
  function showTree(t, st) {
    const key = st && st.stage >= 0 ? st.kind + st.stage : '';
    if (t.shown === key) return; t.shown = key; t.ring.visible = !key;
    t.tree.children.slice().forEach(m => { t.tree.remove(m); m.geometry && m.geometry.dispose(); });
    if (!key || !window.__KIT) return;
    const w = world(t.x, t.z), sc = TREE_SIZE[st.kind] * (st.stage ? 1 : .32);
    const out = window.__KIT.plant([{ kind: st.kind, x: w[0], y: g.position.y - .05, z: w[1], s: sc, rot: t.x * 1.3, seed: 700 + Math.round(t.x * 10 + t.z * 3) }], t.tree);
    if (!t.blocked) { t.blocked = true; out.forEach(cc => window.__block(cc[0], cc[1], Math.max(.3, cc[2]))); }
  }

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
      setSign(`${L.label.toUpperCase()} · ${L.district.toUpperCase()}`, `${vp.ownerName || 'Someone'}'s land`, `16 m × 14 m · ${layout.hut ? 'small hut · ' : ''}${beds.length} beds`, true);
      beds.forEach((bd, i) => { const b = vp.beds[i]; showBed(bd, b, b && b.crop); });
      spots.forEach((t, i) => showTree(t, vp.trees[i]));
    } else if (!L.price) setSign(`${L.label.toUpperCase()} · ${L.district.toUpperCase()}`, 'Free plot', 'claim it with a land deed', false);
    else setSign(`FOR SALE · ${L.label.toUpperCase()}`, `${L.price.toLocaleString()} coins`, '16 m × 14 m · walk up and press E', false);
  }

  // what is close to plot point (lx, lz)
  function near(lx, lz) {
    if (!isOwned) return Math.abs(lx) < FX + 1 && lz > FZ - 1.5 && lz < FZ + 2.5 && Math.abs(lx) < 2.5 ? { type: 'sale' } : null;
    if (layout.hut && Math.hypot(lx - ENTRY[0], lz - ENTRY[1]) < 1.3) return { type: 'door' };
    let best = null, bd = .8;
    beds.forEach((b, i) => { const d = Math.hypot(Math.max(0, Math.abs(lx - b.x) - b.w / 2), Math.max(0, Math.abs(lz - b.z) - b.d / 2)); if (d < bd) { bd = d; best = { type: 'bed', i }; } });
    spots.forEach((t, i) => { const d = Math.hypot(lx - t.x, lz - t.z) - .5; if (d < bd) { bd = d; best = { type: 'tree', i }; } });
    return best;
  }
  const inside = (x, z, m = 0) => { const [lx, lz] = local(x, z); return Math.abs(lx) < FX + m && Math.abs(lz) < FZ + m; };
  return { id, group: g, label: L.label, layout, beds, spots, local, world, ry: Q.ry, beside, update, near, inside, setOpen, get owned() { return isOwned; } };
}
