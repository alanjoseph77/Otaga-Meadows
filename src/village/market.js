// The market street (engine plot 12, 23 m x 10 m, across the lane from your land). Two town-house shops
// at the back corners (general store, home goods), four stalls between them under a string of lanterns,
// a price board at the front, shopkeepers, and villagers who stroll from stall to stall.
// It only shows the game's state: update(view).
import { makeHouse } from './houses.js';
import { makeAvatar, LOOKS } from './avatar.js';
import { MARKET, CROPS } from '../game/catalog.js';

export const STALL_X = [-3.9, -1.3, 1.3, 3.9], STALL_Z = -2.2;
export const SPOTS = { general: [-6.45, 3.5], home: [9.95, 3.5], board: [0, 4.4] };
const PRODUCE = { daikon: '#f1efe6', eggplant: '#2a1030', strawberry: '#c8141e', cabbage: '#cfe0a0', sweetpotato: '#9a3040' };
const STOCK = { s0: ['#f4efe2', '#8ab070', '#e6d6b0'], s2: ['#8aa0b0', '#c0c8d0', '#6a7a88'], s3: ['#c8a040', '#6a4a2a', '#a8b060'] };

export function buildMarket() {
  const T = window.__THREE, S = window.__scene, H = window.__height, Q = window.__PLOTS[12];
  const g = new T.Group(); g.position.set(Q.x, H(Q.x, Q.z), Q.z); g.rotation.y = Q.ry; S.add(g);
  const c = Math.cos(Q.ry), s2 = Math.sin(Q.ry);
  const world = (lx, lz) => Q.loc(lx, lz);
  const local = (x, z) => { const dx = x - Q.x, dz = z - Q.z; return [dx * c - dz * s2, dx * s2 + dz * c]; };
  let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const M = (col, extra) => new T.MeshStandardMaterial(Object.assign({ color: col, roughness: .85 }, extra));
  const add = (geo, m, x, y, z, parent = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (w, h, d, x, y, z, m, parent) => add(new T.BoxGeometry(w, h, d), m, x, y, z, parent);
  const blockAt = (lx, lz, r) => { const w = world(lx, lz); window.__block(w[0], w[1], r); };
  const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.anisotropy = 8; return t; };
  const wood = M('#5a3e28'), dark = M('#2a1c13'), stone = M('#5f5d58', { roughness: .95 }), straw = M('#a88a58');

  // stone paving with worn joints
  const pave = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#3c3a37'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) { let px = (r % 2) * -32; while (px < w) { const bw = 48 + rnd() * 40, v = 70 + rnd() * 26 | 0; x.fillStyle = `rgb(${v},${v - 2},${v - 6})`; x.fillRect(px + 2, r * 64 + 2, bw - 4, 60); px += bw; } }
    for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * .2})`; x.fillRect(rnd() * w, rnd() * h, 2, 2); } });
  pave.wrapS = pave.wrapT = T.RepeatWrapping; pave.repeat.set(5, 2.6);
  const ground = add(new T.PlaneGeometry(Q.hw * 2, Q.hd * 2), M('#ffffff', { map: pave, roughness: .95 }), 0, .04, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  [[-1, 0], [1, 0]].forEach(([sx]) => box(.3, .14, Q.hd * 2, sx * (Q.hw - .15), .07, 0, stone));

  // the two shops, with a big sign over each door
  const banner = (text, sub, lx, lz) => { const tx = canvasTex(512, 160, (x, w, h) => { x.fillStyle = '#2a1c13'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a060'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = '#f4e6c0'; x.textAlign = 'center'; x.font = '700 50px Georgia,serif'; x.fillText(text, w / 2, 72); x.fillStyle = '#d8c090'; x.font = '400 28px sans-serif'; x.fillText(sub, w / 2, 122); });
    add(new T.PlaneGeometry(2.6, .8), M('#ffffff', { map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .1 }), lx, 3.55, lz); };
  const shopA = makeHouse(T, 'machiya', {}); shopA.position.set(-8.2, 0, -1.2); g.add(shopA); banner('General store', 'seeds · saplings · we buy crops', -7.4, 3.05);
  const shopB = makeHouse(T, 'machiya', {}); shopB.position.set(8.2, 0, -1.2); g.add(shopB); banner('Home & garden', 'furniture · garden things', 9.0, 3.05);
  [-8.2, 8.2].forEach(x => { for (let lx = -2.5; lx <= 2.51; lx += .6) blockAt(x + lx, 2.8, .4); for (let lz = -5.2; lz <= 2.8; lz += .6) { blockAt(x - 2.5, lz, .4); blockAt(x + 2.5, lz, .4); } });
  // goods outside the general store: seed sacks and potted saplings
  for (let i = 0; i < 3; i++) { const sk = add(new T.CylinderGeometry(.22, .28, .5, 10), straw, -10.2 + i * .5, .25, 3.5); sk.scale.z = .8; }
  for (let i = 0; i < 2; i++) { add(new T.CylinderGeometry(.16, .12, .26, 10), M('#7a4a30'), -5.4 + i * .45, .13, 3.55); add(new T.ConeGeometry(.2, .5, 7), M('#3f6a30'), -5.4 + i * .45, .5, 3.55); }

  // four stalls: counter, posts, a sloping cloth awning, goods on the counter, a name card
  const stalls = MARKET.stalls.map((st, i) => {
    const x = STALL_X[i], sg = new T.Group(); sg.position.set(x, 0, STALL_Z); g.add(sg);
    box(2.1, .85, .6, 0, .43, .6, wood, sg); box(2.2, .06, .7, 0, .88, .6, dark, sg);
    [[-1, .95], [1, .95], [-1, -.6], [1, -.6]].forEach(([sx, z]) => box(.09, z > 0 ? 2.1 : 2.5, .09, sx * 1.05, z > 0 ? 1.05 : 1.25, z, dark, sg));
    const aw = new T.Mesh(new T.PlaneGeometry(2.4, 1.9, 1, 6), M(st.awning, { side: T.DoubleSide, roughness: .95 }));
    const p = aw.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin((p.getY(k) / 1.9 + .5) * Math.PI) * .06);
    aw.geometry.computeVertexNormals(); aw.rotation.x = -Math.PI / 2 + .3; aw.position.set(0, 2.32, .18); aw.castShadow = true; sg.add(aw);
    // white edge flap along the front
    box(2.42, .22, .02, 0, 2.02, 1.08, M('#efe6d0', { roughness: 1 }), sg);
    const goods = new T.Group(); sg.add(goods);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const tx = new T.CanvasTexture(cv);
    const card = add(new T.PlaneGeometry(1.4, .35), M('#ffffff', { map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .08 }), 0, 1.85, 1.1, sg); card.castShadow = false;
    const write = (a, b, gold) => { const t = cv.getContext('2d'); t.fillStyle = gold ? '#3a1d10' : '#f2e8d0'; t.fillRect(0, 0, 512, 128); t.textAlign = 'center';
      t.fillStyle = gold ? '#ffd66b' : '#2a1c13'; t.font = '700 46px Georgia,serif'; t.fillText(a, 256, 56); t.font = '400 30px sans-serif'; t.fillText(b, 256, 102); tx.needsUpdate = true; };
    const keeper = makeAvatar(T, { robe: LOOKS.robe[(i + 2) % 5], obi: LOOKS.obi[i % 4], hair: LOOKS.hair[i % 3], hairCol: LOOKS.hairCol[i % 3], hat: i === 3 ? 'band' : 'none' });
    keeper.group.position.set(0, 0, -.2); sg.add(keeper.group);
    for (let k = -1; k <= 1; k++) blockAt(x + k * .9, STALL_Z + .6, .5);
    return { ...st, i, x, group: sg, goods, write, keeper, shown: null };
  });
  // crates of goods: villagers' stalls show their own wares, yours shows what you listed
  function fill(stl, colours) {
    stl.goods.children.slice().forEach(o => { stl.goods.remove(o); o.geometry.dispose(); });
    colours.forEach((col, k) => { const cx = -.72 + k * .48; box(.42, .14, .4, cx, .98, .6, M('#7a5a3a'), stl.goods);
      if (!col) return; const m = M(col, { roughness: .45 }); for (let n = 0; n < 7; n++) { const r = .055 + rnd() * .02; add(new T.SphereGeometry(r, 8, 6), m, cx + (rnd() - .5) * .28, 1.08 + rnd() * .04, .6 + (rnd() - .5) * .26, stl.goods); } });
  }

  // string of red and white paper lanterns across the stalls
  const lanternM = [M('#ff8a60', { emissive: '#ff5a30', emissiveIntensity: 1.1 }), M('#fff0d0', { emissive: '#ffd090', emissiveIntensity: 1 })];
  [-5.3, 5.3].forEach(x => box(.12, 3.4, .12, x, 1.7, -.6, dark));
  for (let k = 0; k < 13; k++) { const t = k / 12, x = -5.3 + t * 10.6, y = 3.2 - Math.sin(t * Math.PI) * .45, l = add(new T.SphereGeometry(.16, 12, 10), lanternM[k % 2], x, y - .25, -.6); l.scale.y = 1.3; l.castShadow = false; }
  const string = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([...Array(9)].map((_, k) => new T.Vector3(-5.3 + k / 8 * 10.6, 3.2 - Math.sin(k / 8 * Math.PI) * .45, -.6))), 24, .01, 4), dark); g.add(string);
  const light = new T.PointLight('#ffb070', .9, 18, 2); const lw = world(0, 1); light.position.set(lw[0], g.position.y + 3.6, lw[1]); S.add(light);

  // the price board: today's market prices, painted on a canvas
  const bcv = document.createElement('canvas'); bcv.width = 640; bcv.height = 440; const btx = new T.CanvasTexture(bcv);
  const [bx, bz] = SPOTS.board; box(.12, 2.3, .12, bx - 1.1, 1.15, bz - .55, dark); box(.12, 2.3, .12, bx + 1.1, 1.15, bz - .55, dark);
  box(2.5, .08, .5, bx, 2.3, bz - .55, M('#23262e')); box(2.24, 1.5, .06, bx, 1.45, bz - .58, wood);
  add(new T.PlaneGeometry(2.1, 1.4), M('#ffffff', { map: btx, emissive: '#ffffff', emissiveMap: btx, emissiveIntensity: .07 }), bx, 1.45, bz - .54).castShadow = false;
  blockAt(bx - 1.1, bz - .55, .25); blockAt(bx + 1.1, bz - .55, .25); blockAt(bx, bz - .55, .4);
  let boardKey = '';
  function drawBoard(v) {
    const key = v.day + JSON.stringify(v.prices); if (key === boardKey) return; boardKey = key;
    const t = bcv.getContext('2d'); t.fillStyle = '#efe3c4'; t.fillRect(0, 0, 640, 440); t.fillStyle = '#2a1c13'; t.textAlign = 'center'; t.font = '700 44px Georgia,serif'; t.fillText(`Market prices · day ${v.day % 1000}`, 320, 58);
    t.font = '400 24px sans-serif'; t.fillStyle = '#6a5438'; t.fillText('what villagers pay at the stalls · the store pays less', 320, 92);
    Object.keys(CROPS).forEach((k, i) => { const p = v.prices[k], y = 150 + i * 60, up = p.market - p.yesterday;
      t.textAlign = 'left'; t.fillStyle = '#2a1c13'; t.font = '700 32px sans-serif'; t.fillText(CROPS[k].name, 40, y);
      t.textAlign = 'right'; t.fillText(`${p.market}`, 470, y); t.font = '700 28px sans-serif'; t.fillStyle = up > 0 ? '#2f7a3a' : up < 0 ? '#a8321f' : '#6a5438'; t.fillText(up > 0 ? `▲${up}` : up < 0 ? `▼${-up}` : '–', 600, y); });
    btx.needsUpdate = true;
  }

  // the shopkeepers at the two shop doors
  const keepers = [[-6.45, 3.2, 'Mr. Sato'], [9.95, 3.2, 'Mrs. Ito']].map(([x, z, name], i) => { const a = makeAvatar(T, { robe: i ? '#6b4a7a' : '#3f6b4a', obi: '#e8e2d0', hair: i ? 'bun' : 'short', hairCol: '#4a2e1e', hat: 'none' });
    a.group.position.set(x + (i ? -.9 : .9), 0, z); a.group.rotation.y = i ? .5 : -.5; a.setName(name); g.add(a.group); const w = world(x + (i ? -.9 : .9), z); window.__block(w[0], w[1], .35); return a; });

  // villagers walking round the market and stopping at stalls
  const walkers = [...Array(matchMedia('(pointer:coarse)').matches ? 3 : 6)].map((_, i) => {
    const a = makeAvatar(T, { robe: LOOKS.robe[(i * 3) % 5], obi: LOOKS.obi[(i + 1) % 4], hair: LOOKS.hair[(i + 2) % 3], hairCol: LOOKS.hairCol[i % 3], hat: LOOKS.hat[i % 3] }); g.add(a.group);
    const w = { a, x: -9 + i * 3.4, z: 1 + (i % 3) * 1.6, tx: 0, tz: 0, wait: rnd() * 3, face: 0 }; a.group.position.set(w.x, 0, w.z); pick(w); return w; });
  function pick(w) { const r = rnd();
    if (r < .55) { const k = Math.floor(rnd() * 4); w.tx = STALL_X[k] + (rnd() - .5) * .8; w.tz = STALL_Z + 1.55; }
    else if (r < .7) { w.tx = SPOTS.general[0] + .3; w.tz = SPOTS.general[1] + .6; } else if (r < .8) { w.tx = SPOTS.home[0] - .3; w.tz = SPOTS.home[1] + .6; }
    else { w.tx = (rnd() - .5) * 18; w.tz = .8 + rnd() * 2.6; } }
  function frame(dt) {
    walkers.forEach(w => { let speed = 0;
      if (w.wait > 0) { w.wait -= dt; } else { const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
        if (d < .15) { w.wait = 2 + rnd() * 5; pick(w); } else { speed = 1.1; w.x += dx / d * speed * dt; w.z += dz / d * speed * dt; const want = Math.atan2(dx, dz); let e = want - w.face; e = Math.atan2(Math.sin(e), Math.cos(e)); w.face += e * Math.min(1, dt * 8); } }
      if (!speed && w.tz < STALL_Z + 2) { let e = 0 - w.face; e = Math.atan2(Math.sin(e), Math.cos(e)); w.face += e * Math.min(1, dt * 4); }
      w.a.group.position.set(w.x, 0, w.z); w.a.group.rotation.y = w.face; w.a.update(dt, speed); });
    stalls.forEach(s => s.keeper.update(dt, 0)); keepers.forEach(k => k.update(dt, 0));
  }

  function update(v) {
    drawBoard(v);
    v.stalls.forEach((vs, i) => { const s = stalls[i], key = JSON.stringify([vs.ownerName, vs.forSale, vs.slots && vs.slots.map(x => x && x.item)]);
      if (s.shown === key) return; s.shown = key;
      if (vs.forSale) { s.write('For sale', `${vs.price.toLocaleString()} coins · press E`, true); fill(s, []); s.keeper.group.visible = false; return; }
      s.keeper.group.visible = true;
      if (vs.ownerUid) { s.write(`${vs.ownerName}'s stall`, vs.mine ? 'your stall · press E' : 'fresh from the farm', false); s.keeper.setName(vs.mine ? 'Your helper' : ''); fill(s, (vs.slots || []).map(x => x && PRODUCE[x.item])); }
      else { s.write(`${vs.owner}`, vs.sells, false); s.keeper.setName(vs.owner); fill(s, STOCK[s.id] || []); } });
  }
  function near(x, z) {
    const [lx, lz] = local(x, z);
    if (Math.abs(lx) > Q.hw + 1.5 || Math.abs(lz) > Q.hd + 3) return null;
    const d = (p, r) => Math.hypot(lx - p[0], lz - p[1]) < r;
    if (d(SPOTS.general, 1.5)) return { type: 'shop', shop: 'general' };
    if (d(SPOTS.home, 1.5)) return { type: 'shop', shop: 'home' };
    if (d(SPOTS.board, 1.4)) return { type: 'board' };
    for (let i = 0; i < 4; i++) if (Math.abs(lx - STALL_X[i]) < 1.15 && lz > STALL_Z + .9 && lz < STALL_Z + 2.6) return { type: 'stall', i };
    return null;
  }
  return { group: g, update, frame, near, local, world, ry: Q.ry };
}
