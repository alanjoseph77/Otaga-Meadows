import { makeHouse } from './houses.js';
import { mergeBufferGeometries as mergeGeos } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// The player's own starter plot (plot 9 of the engine): 16 m x 14 m inside a bamboo fence.
// Layout (local metres, gate at +z facing the path): hut and gravel at the back middle, farm of 6 beds front left,
// 3 trees front right, gravel path with stepping stones from the gate to the hut.
export const FX = 8, FZ = 7;                     // fence half-width and half-depth
export const HUT_Z = -3.6;                       // where the hut stands
export const ENTRY = [0, HUT_Z + 3.05];          // the shoe stone in front of the hut door
export const CROPS = {
  daikon: { name: 'Daikon', seed: 3, sell: 10, grow: 30 },
  cabbage: { name: 'Cabbage', seed: 6, sell: 18, grow: 60 },
  strawberry: { name: 'Strawberries', seed: 8, sell: 25, grow: 90 },
};
// 6 beds, 1.2 m x 2.6 m: three columns, two rows; each column grows one crop
export const BEDS = [];
[-6.4, -4.6, -2.8].forEach((x, c) => [1.9, 5.1].forEach(z => BEDS.push({ x, z, w: 1.2, d: 2.6, crop: ['daikon', 'cabbage', 'strawberry'][c] })));

export function buildMyPlot(owner) {
  const T = window.__THREE, S = window.__scene, H = window.__height, Q = window.__PLOTS[9];
  let sd = 31; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const g = new T.Group(); g.position.set(Q.x, H(Q.x, Q.z), Q.z); g.rotation.y = Q.ry; S.add(g);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const speck = (c, w, h, n, cols) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.globalAlpha = .25 + rnd() * .35; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } c.globalAlpha = 1; };
  const gravelT = tex(256, 256, (c, w, h) => { c.fillStyle = '#5e5c57'; c.fillRect(0, 0, w, h); speck(c, w, h, 12000, ['#76746e', '#4a4844', '#85837c', '#55534e']); });
  const gravelM = new T.MeshStandardMaterial({ map: gravelT, roughness: 1 });
  const bambooM = new T.MeshStandardMaterial({ color: '#8c8650', roughness: .6 }), knotM = new T.MeshStandardMaterial({ color: '#1a1410', roughness: .9 }),
    postM = new T.MeshStandardMaterial({ color: '#2a1c13', roughness: .8 }), stoneM = new T.MeshStandardMaterial({ color: '#55534f', roughness: .9 }),
    soilM = new T.MeshStandardMaterial({ color: '#2e2016', roughness: 1 }), edgeM = new T.MeshStandardMaterial({ color: '#4a3424', roughness: .9 }),
    roofM = new T.MeshStandardMaterial({ color: '#23262e', roughness: .8 }), ridgeM = new T.MeshStandardMaterial({ color: '#3a281c', roughness: 1 }),
    woodM = new T.MeshStandardMaterial({ color: '#5a3e28', roughness: .85 });
  const add = (geo, m, x, y, z, parent = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const b = (w, h, d, x, y, z, m, parent) => add(new T.BoxGeometry(w, h, d), m, x, y, z, parent);
  const plane = (w, d, x, y, z, m, u, v) => { const geo = new T.PlaneGeometry(w, d), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * u, uv.getY(k) * v);
    const o = add(geo, m, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };

  // gravel round the hut, and the path to the gate with stepping stones
  plane(6.2, 6.6, 0, .07, HUT_Z + .4, gravelM, 3.5, 3.5);
  const pz0 = HUT_Z + 3.7; plane(1.7, FZ - pz0, 0, .075, (pz0 + FZ) / 2, gravelM, .8, (FZ - pz0) / 2.4);
  for (let z = pz0 + .3; z < FZ - .2; z += .62) { const st = add(new T.CylinderGeometry(.36, .38, .08, 9), stoneM, (rnd() - .5) * .14, .1, z); st.scale.set(1.15, 1, .78); st.rotation.y = rnd(); }

  // short natural grass on the open ground (not on the gravel, beds or path)
  { const blade = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + rnd(), h = .1 + rnd() * .12, w = .018, lean = .03 + rnd() * .05, ca = Math.cos(a), sa = Math.sin(a);
      blade.push(-w * sa, 0, w * ca, w * sa, 0, -w * ca, lean * ca, h, lean * sa); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(blade, 3)); geo.computeVertexNormals();
    const N = matchMedia('(pointer:coarse)').matches ? 4000 : 11000, im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9 }), N), m4 = new T.Matrix4(), q4 = new T.Quaternion(), cc = new T.Color(); let k = 0, tries = 0;
    while (k < N && tries++ < N * 4) { const x = (rnd() - .5) * FX * 2 * .98, z = (rnd() - .5) * FZ * 2 * .98;
      if (Math.abs(x) < 3.3 && z > HUT_Z - 2.9 && z < HUT_Z + 3.7) continue; if (Math.abs(x) < 1 && z > pz0 - .2) continue;
      if (BEDS.some(bd => Math.abs(x - bd.x) < bd.w / 2 + .12 && Math.abs(z - bd.z) < bd.d / 2 + .12)) continue;
      const sc = .8 + rnd() * .7; q4.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6.3); m4.compose(new T.Vector3(x, .05, z), q4, new T.Vector3(sc, sc * (.8 + rnd() * .5), sc));
      im.setMatrixAt(k, m4); im.setColorAt(k, cc.setRGB(.13 + rnd() * .05, .25 + rnd() * .07, .1 + rnd() * .03)); k++; }
    im.count = k; im.receiveShadow = true; g.add(im); }

  // bamboo fence (yotsume-gaki) with a gap for the gate
  const run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.75));
    for (let k = 0; k <= n; k++) { const t = k / n; add(new T.CylinderGeometry(.055, .06, 1.05, 8), bambooM, x0 + (x1 - x0) * t, .52, z0 + (z1 - z0) * t); }
    [.32, .62, .9].forEach(y => { const r = add(new T.CylinderGeometry(.026, .026, L, 6), bambooM, (x0 + x1) / 2, y, (z0 + z1) / 2); r.rotation.order = 'YXZ'; r.rotation.x = Math.PI / 2; r.rotation.y = ang; });
    const m = Math.round(L / .42); for (let k = 1; k < m; k++) { const t = k / m, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; add(new T.CylinderGeometry(.018, .018, .95, 5), bambooM, x, .5, z); [.32, .62, .9].forEach(y => b(.05, .04, .05, x, y, z, knotM)); } };
  run(-FX, -FZ, FX, -FZ); run(-FX, -FZ, -FX, FZ); run(FX, -FZ, FX, FZ); run(-FX, FZ, -1.15, FZ); run(1.15, FZ, FX, FZ);
  [-1.15, 1.15].forEach(x => { b(.16, 1.7, .16, x, .85, FZ, postM); b(.3, .16, .3, x, .08, FZ, stoneM); });
  b(2.7, .12, .14, 0, 1.62, FZ, postM); b(2.9, .08, .5, 0, 1.78, FZ, roofM);

  // the sign by the gate carries the owner's name
  const signC = document.createElement('canvas'); signC.width = 640; signC.height = 200; const signT = new T.CanvasTexture(signC);
  const sign = new T.Sprite(new T.SpriteMaterial({ map: signT, toneMapped: false })); sign.scale.set(2.3, .72, 1); sign.position.set(-2.55, 1.95, FZ + .4); g.add(sign); b(.1, 1.55, .1, -2.55, .78, FZ + .4, postM);
  function setOwner(name) { const t = signC.getContext('2d'); t.clearRect(0, 0, 640, 200);
    t.fillStyle = 'rgba(16,12,26,.82)'; t.beginPath(); t.roundRect(8, 8, 624, 184, 36); t.fill(); t.strokeStyle = '#ffd66b'; t.lineWidth = 5; t.stroke(); t.textAlign = 'center';
    t.fillStyle = '#ffd66b'; t.font = '700 40px sans-serif'; t.fillText('PLOT 12 · SAKURA HILL', 320, 62);
    t.fillStyle = '#fff'; t.font = '700 58px sans-serif'; t.fillText(name ? `${name}'s land` : 'Free plot', 320, 122);
    t.fillStyle = 'rgba(255,255,255,.75)'; t.font = '400 34px sans-serif'; t.fillText('16 m × 14 m · Small hut', 320, 170); signT.needsUpdate = true; }
  setOwner(owner);

  // the hut, a bench and a stone lantern in the back corner
  const hut = makeHouse(T, 'hut', {}); hut.position.set(0, 0, HUT_Z); g.add(hut);
  b(1.6, .08, .45, 5.8, .45, -5.6, woodM); [-1, 1].forEach(s => b(.1, .42, .4, 5.8 + s * .65, .21, -5.6, woodM));
  b(.5, .25, .5, 6.6, .12, -3.9, stoneM); b(.16, .7, .16, 6.6, .6, -3.9, stoneM); b(.42, .38, .42, 6.6, 1.12, -3.9, new T.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb060', emissiveIntensity: 1.2 })); b(.62, .1, .62, 6.6, 1.36, -3.9, stoneM);

  // crop beds: soil with a wooden edge; the crops themselves are swapped in as they grow
  const leafShape = new T.Shape(); leafShape.moveTo(0, 0); leafShape.bezierCurveTo(.07, .08, .07, .26, 0, .38); leafShape.bezierCurveTo(-.07, .26, -.07, .08, 0, 0);
  const wideLeaf = new T.Shape(); wideLeaf.moveTo(0, 0); wideLeaf.bezierCurveTo(.16, .05, .16, .28, 0, .3); wideLeaf.bezierCurveTo(-.16, .28, -.16, .05, 0, 0);
  const tinted = (geo, r, gr, bl, fade = true) => { const pos = geo.attributes.position, cols = [], col = new T.Color();
    for (let k = 0; k < pos.count; k++) { const v = fade ? .6 + .4 * Math.min(1, Math.max(0, pos.getY(k) / .38)) : 1; col.setRGB(r * v, gr * v, bl * v); cols.push(col.r, col.g, col.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); return geo; };
  const strip = geo => { for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k)) geo.deleteAttribute(k); return geo.index ? geo.toNonIndexed() : geo; };
  function plant(out, kind, x, z, s, ready) {
    const n = kind === 'strawberry' ? 6 : 7 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) { const geo = new T.ShapeGeometry(kind === 'cabbage' ? wideLeaf : leafShape, 6), pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++) { const ly = pos.getY(k); pos.setZ(k, -Math.pow(ly / .38, 2) * (kind === 'cabbage' ? .2 : .12)); }
      if (kind === 'cabbage') tinted(geo, .42 + rnd() * .05, .6 + rnd() * .05, .32); else tinted(geo, .16 + rnd() * .04, .34 + rnd() * .06, .12 + rnd() * .03);
      const tilt = kind === 'strawberry' ? 1.05 : kind === 'cabbage' ? .9 : .55 + rnd() * .5, sk = kind === 'strawberry' ? s * .55 : s;
      geo.applyMatrix4(new T.Matrix4().makeRotationY(i / n * Math.PI * 2 + rnd() * .4).multiply(new T.Matrix4().makeRotationX(-tilt)).premultiply(new T.Matrix4().makeScale(sk, sk, sk)).premultiply(new T.Matrix4().makeTranslation(x, .22, z)));
      out.push(strip(geo)); }
    if (kind === 'cabbage' && s > .5) { const hd = new T.IcosahedronGeometry(.13 * s, 2); hd.scale(1, .8, 1); hd.translate(x, .22 + .08 * s, z); out.push(strip(tinted(hd, .66, .8, .5, false))); }
    if (kind === 'daikon' && ready) { const rt = new T.CylinderGeometry(.06, .05, .12, 8); rt.translate(x, .24, z); out.push(strip(tinted(rt, .9, .88, .84, false))); }
    if (kind === 'strawberry' && ready) for (let k = 0; k < 4; k++) { const be = new T.SphereGeometry(.035, 8, 6); be.scale(1, 1.25, 1); be.translate(x + (rnd() - .5) * .3, .25, z + (rnd() - .5) * .3); out.push(strip(tinted(be, .85, .1, .12, false))); }
  }
  const cropMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .7 });
  const halo = window.__haloTex;
  const beds = BEDS.map(bd => {
    b(bd.w, .14, bd.d, bd.x, .1, bd.z, soilM);
    [[bd.w + .1, .16, .08, 0, -bd.d / 2 - .04], [bd.w + .1, .16, .08, 0, bd.d / 2 + .04], [.08, .16, bd.d + .1, -bd.w / 2 - .04, 0], [.08, .16, bd.d + .1, bd.w / 2 + .04, 0]].forEach(([w, h, d, x, z]) => b(w, h, d, bd.x + x, .12, bd.z + z, edgeM));
    for (let r = 0; r < 2; r++) b(.4, .05, bd.d - .2, bd.x - .3 + r * .6, .19, bd.z, ridgeM);
    // three growth stages, built once; ready adds roots or berries
    const stages = [.35, .65, 1].map((s, si) => { const parts = []; for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) plant(parts, bd.crop, bd.x - .3 + r * .6 + (rnd() - .5) * .05, bd.z - .95 + k * .63 + (rnd() - .5) * .05, s * (.9 + rnd() * .25), si === 2);
      const m = new T.Mesh(mergeGeos(parts), cropMat); m.castShadow = m.receiveShadow = true; m.visible = false; g.add(m); return m; });
    const glow = new T.Sprite(new T.SpriteMaterial({ map: halo, color: '#ffd66b', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 }));
    glow.scale.set(.8, .8, 1); glow.position.set(bd.x, 1.1, bd.z); glow.visible = false; g.add(glow);
    return { ...bd, stages, glow, show(stage) { stages.forEach((m, i) => m.visible = i === stage); glow.visible = stage === 2; } };
  });

  // three young trees in the front right, from the garden's own tree kit
  const trees = [{ kind: 'sakura', x: 3.6, z: 1.6, s: .5 }, { kind: 'maple', x: 6.4, z: 2.8, s: .46 }, { kind: 'pine', x: 4.6, z: 5.3, s: .42 }];
  const wl = (lx, lz) => Q.loc(lx, lz);
  if (window.__KIT) window.__KIT.plant(trees.map((t, i) => { const w = wl(t.x, t.z); return { kind: t.kind, x: w[0], y: H(w[0], w[1]) - .05, z: w[1], s: t.s, rot: i * 1.3, seed: 700 + i * 17 }; })).forEach(c => window.__block(c[0], c[1], c[2]));

  // walls you cannot walk through: the fence (gate left open) and the hut
  if (window.__block) { const W = (lx, lz, r) => { const w = wl(lx, lz); window.__block(w[0], w[1], r); };
    for (let x = -FX; x <= FX + .01; x += .45) { W(x, -FZ, .25); if (Math.abs(x) > 1.2) W(x, FZ, .25); }
    for (let z = -FZ; z <= FZ + .01; z += .45) { W(-FX, z, .25); W(FX, z, .25); }
    for (let x = -2.1; x <= 2.11; x += .5) { W(x, HUT_Z - 2, .45); W(x, HUT_Z + 2.3, .45); } for (let z = HUT_Z - 2; z <= HUT_Z + 2.31; z += .5) { W(-2.1, z, .45); W(2.1, z, .45); }
    W(5.8, -5.6, .5); W(6.6, -3.9, .3); }
  const lamp = new T.PointLight('#ffb070', .8, 14, 2); const lp = wl(-1.5, FZ - .6); lamp.position.set(lp[0], H(Q.x, Q.z) + 3.2, lp[1]); S.add(lamp);

  // world <-> plot coordinates
  const c = Math.cos(Q.ry), s2 = Math.sin(Q.ry);
  const local = (x, z) => { const dx = x - Q.x, dz = z - Q.z; return [dx * c - dz * s2, dx * s2 + dz * c]; };
  return { group: g, beds, local, world: wl, ry: Q.ry, base: H(Q.x, Q.z), setOwner };
}
