import { makeHouse } from './houses.js';
import { mergeBufferGeometries as mergeGeos } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// A tidy plot: mown lawn, gravel around the house, a stone path on gravel to a gate, a bamboo fence, clipped shrubs, one neat crop bed.
export function buildShowcase(list) {
  const T = window.__THREE, S = window.__scene, H = window.__height, P = window.__PLOTS;
  let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const speck = (g, w, h, n, cols) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = .25 + rnd() * .35; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } g.globalAlpha = 1; };
  const lawnT = tex(256, 256, (g, w, h) => { g.fillStyle = '#2f4a26'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = (y / 64) % 2 ? 'rgba(255,255,220,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(0, y, w, 64); }
    speck(g, w, h, 9000, ['#3e5e2e', '#24391c', '#4a6a34', '#2a4220']); });
  const gravelT = tex(256, 256, (g, w, h) => { g.fillStyle = '#5e5c57'; g.fillRect(0, 0, w, h); speck(g, w, h, 12000, ['#76746e', '#4a4844', '#85837c', '#55534e']);
    for (let y = 6; y < h; y += 14) { g.strokeStyle = 'rgba(40,40,38,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .05) * 1.5); g.stroke(); } });
  const lawnM = new T.MeshStandardMaterial({ map: lawnT, roughness: 1 }), gravelM = new T.MeshStandardMaterial({ map: gravelT, roughness: 1 });
  const bambooM = new T.MeshStandardMaterial({ color: '#8c8650', roughness: .6 }), knotM = new T.MeshStandardMaterial({ color: '#1a1410', roughness: .9 }),
    postM = new T.MeshStandardMaterial({ color: '#2a1c13', roughness: .8 }), stoneM = new T.MeshStandardMaterial({ color: '#55534f', roughness: .9 }),
    shrubM = new T.MeshStandardMaterial({ color: '#203e22', roughness: .9 }), soilM = new T.MeshStandardMaterial({ color: '#2e2016', roughness: 1 }), edgeM = new T.MeshStandardMaterial({ color: '#4a3424', roughness: .9 }),
    leafM = new T.MeshStandardMaterial({ color: '#3a7a30', roughness: .8 }), roofM = new T.MeshStandardMaterial({ color: '#23262e', roughness: .8 });
  const ridgeM = new T.MeshStandardMaterial({ color: '#3a281c', roughness: 1 });
  // a leafy vegetable: pointed leaves fanning out and arching over, darker underneath; daikon rows show a white shoulder
  const leafShape = new T.Shape(); leafShape.moveTo(0, 0); leafShape.bezierCurveTo(.07, .08, .07, .26, 0, .38); leafShape.bezierCurveTo(-.07, .26, -.07, .08, 0, 0);
  function veg(out, x, y, z, s, row) {
    const n = 7 + Math.floor(rnd() * 3), col = new T.Color();
    for (let i = 0; i < n; i++) { const geo = new T.ShapeGeometry(leafShape, 6), pos = geo.attributes.position, cols = [];
      for (let k = 0; k < pos.count; k++) { const ly = pos.getY(k); pos.setZ(k, -Math.pow(ly / .38, 2) * .12); const v = .55 + .45 * ly / .38; col.setRGB((.16 + rnd() * .04) * v, (.34 + rnd() * .06) * v, (.12 + rnd() * .03) * v); cols.push(col.r, col.g, col.b); }
      geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
      const m = new T.Matrix4().makeRotationY(i / n * Math.PI * 2 + rnd() * .4).multiply(new T.Matrix4().makeRotationX(-(.55 + rnd() * .5))).premultiply(new T.Matrix4().makeScale(s, s, s)).premultiply(new T.Matrix4().makeTranslation(x, y, z));
      geo.applyMatrix4(m); out.push(geo); }
    if (row === 1) { const rt = new T.CylinderGeometry(.06 * s, .05 * s, .12 * s, 8); rt.translate(x, y + .02, z); const c2 = []; for (let k = 0; k < rt.attributes.position.count; k++) c2.push(.85, .84, .8); rt.setAttribute('color', new T.Float32BufferAttribute(c2, 3)); out.push(rt.toNonIndexed ? rt : rt); }
  }
  const cams = [];
  list.forEach((it, i) => {
    const Q = P[it.plot == null ? i : it.plot], g = new T.Group(); g.position.set(Q.x, H(Q.x, Q.z), Q.z); g.rotation.y = Q.ry; S.add(g);
    const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const b = (w, h, d, x, y, z, m) => add(new T.BoxGeometry(w, h, d), m, x, y, z);
    const plane = (w, d, x, y, z, m, u, v) => { const geo = new T.PlaneGeometry(w, d); const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * u, uv.getY(k) * v);
      const o = add(geo, m, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
    const hz = it.z == null ? -1.6 : it.z, hw = (it.w || 5) / 2, hd = (it.d || 5) / 2, acz = it.acz == null ? hz + .2 : it.acz;
    // ground: lawn, gravel apron round the house, gravel path to the gate
    plane(hw * 2 + .6, hd * 2 + .6, 0, .07, acz, gravelM, 3, 3);
    const pz0 = acz + hd + .3, pz1 = 4.6; plane(1.7, pz1 - pz0, 0, .075, (pz0 + pz1) / 2, gravelM, .7, (pz1 - pz0) / 2.4);
    for (let z = pz0 + .35; z < pz1 - .2; z += .62) { const st = add(new T.CylinderGeometry(.36, .38, .08, 9), stoneM, (rnd() - .5) * .14, .1, z); st.scale.set(1.15, 1, .78); st.rotation.y = rnd(); }
    // short natural grass over the open ground of the plot
    { const blade = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + rnd(), h = .1 + rnd() * .12, w = .018, lean = .03 + rnd() * .05, ca = Math.cos(a), sa = Math.sin(a);
        blade.push(-w * sa, 0, w * ca, w * sa, 0, -w * ca, lean * ca, h, lean * sa); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(blade, 3)); geo.computeVertexNormals();
      const N = matchMedia('(pointer:coarse)').matches ? 1800 : 4200, im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9 }), N), m4 = new T.Matrix4(), q4 = new T.Quaternion(), cc = new T.Color(); let k = 0, tries = 0;
      const pz0g = pz0;
      while (k < N && tries++ < N * 4) { const x = (rnd() - .5) * 10.2, z = (rnd() - .5) * 8.9;
        if (Math.abs(x) < hw + .35 && Math.abs(z - acz) < hd + .35) continue; if (Math.abs(x) < .9 && z > pz0g - .1) continue;
        if (it.bed !== false && x > (it.bedX || 3.4) - 1.45 && x < (it.bedX || 3.4) + 1.45 && z > (it.bedZ || 3) - 1.2 && z < (it.bedZ || 3) + 1.2) continue;
        const sc = .8 + rnd() * .7; q4.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6.3); m4.compose(new T.Vector3(x, .05, z), q4, new T.Vector3(sc, sc * (.8 + rnd() * .5), sc));
        im.setMatrixAt(k, m4); im.setColorAt(k, cc.setRGB(.13 + rnd() * .05, .25 + rnd() * .07, .1 + rnd() * .03)); k++; }
      im.count = k; im.receiveShadow = true; g.add(im); }
    // bamboo fence (yotsume-gaki): posts, three rails, thin uprights, black ties
    const run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.75));
      for (let k = 0; k <= n; k++) { const t = k / n; add(new T.CylinderGeometry(.055, .06, 1.05, 8), bambooM, x0 + (x1 - x0) * t, .52, z0 + (z1 - z0) * t); }
      [.32, .62, .9].forEach(y => { const r = add(new T.CylinderGeometry(.026, .026, L, 6), bambooM, (x0 + x1) / 2, y, (z0 + z1) / 2); r.rotation.x = Math.PI / 2; r.rotation.z = 0; r.rotation.order = 'YXZ'; r.rotation.y = ang; });
      const m = Math.round(L / .42); for (let k = 1; k < m; k++) { const t = k / m, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; add(new T.CylinderGeometry(.018, .018, .95, 5), bambooM, x, .5, z); [.32, .62, .9].forEach(y => b(.05, .04, .05, x, y, z, knotM)); } };
    run(-5.2, -4.55, 5.2, -4.55); run(-5.2, -4.55, -5.2, 4.55); run(5.2, -4.55, 5.2, 4.55); run(-5.2, 4.55, -1.15, 4.55); run(1.15, 4.55, 5.2, 4.55);
    // gate: two dark posts, a tie beam and a small tiled cap
    [-1.15, 1.15].forEach(x => { b(.16, 1.7, .16, x, .85, 4.55, postM); b(.3, .16, .3, x, .08, 4.55, stoneM); });
    b(2.7, .12, .14, 0, 1.62, 4.55, postM); b(2.9, .08, .5, 0, 1.78, 4.55, roofM);
    // clipped shrubs at the corners and beside the path
    // one neat crop bed with a wooden edge
    if (it.bed !== false) { const bx = it.bedX || 3.4, bz = it.bedZ || 3; b(2.6, .14, 2.2, bx, .1, bz, soilM); [[2.7, .16, .08, 0, -1.12], [2.7, .16, .08, 0, 1.12], [.08, .16, 2.3, -1.32, 0], [.08, .16, 2.3, 1.32, 0]].forEach(([w, h, d, x, z]) => b(w, h, d, bx + x, .12, bz + z, edgeM));
      for (let r = 0; r < 3; r++) b(.5, .06, 2, bx - .8 + r * .8, .2, bz, ridgeM);
      const parts = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) veg(parts, bx - .8 + r * .8 + (rnd() - .5) * .06, .22, bz - .8 + k * .4 + (rnd() - .5) * .06, .85 + rnd() * .35, r);
      const vm = new T.Mesh(mergeGeos(parts), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .7 })); vm.castShadow = vm.receiveShadow = true; g.add(vm); }
    const h = makeHouse(T, it.kind, it.opt || {}); h.position.set(0, 0, hz); h.scale.setScalar(it.s || 1); g.add(h);
    // sign over the gate, and walls you cannot walk through
    if (it.label) { const c = document.createElement('canvas'); c.width = 640; c.height = 200; const t = c.getContext('2d');
      t.fillStyle = 'rgba(16,12,26,.82)'; t.beginPath(); t.roundRect(8, 8, 624, 184, 36); t.fill(); t.strokeStyle = it.top ? '#ffd66b' : 'rgba(255,255,255,.28)'; t.lineWidth = 5; t.stroke();
      t.fillStyle = '#ffd66b'; t.font = '700 40px sans-serif'; t.textAlign = 'center'; t.fillText(it.label[0], 320, 62);
      t.fillStyle = '#fff'; t.font = '700 58px sans-serif'; t.fillText(it.label[1], 320, 122); t.fillStyle = 'rgba(255,255,255,.75)'; t.font = '400 34px sans-serif'; t.fillText(it.label[2], 320, 170);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), toneMapped: false })); sp.scale.set(2.3, .72, 1); sp.position.set(-2.55, 1.95, 4.95); g.add(sp); b(.1, 1.55, .1, -2.55, .78, 4.95, postM); }
    if (window.__block) { const W = (lx, lz, r) => { const w = Q.loc(lx, lz); window.__block(w[0], w[1], r); };
      for (let x = -5.2; x <= 5.21; x += .45) { W(x, -4.55, .25); if (Math.abs(x) > 1.2) W(x, 4.55, .25); }
      for (let z = -4.55; z <= 4.56; z += .45) { W(-5.2, z, .25); W(5.2, z, .25); }
      const bw = hw - .35, bd = hd - .9, bz = acz - .45; for (let x = -bw; x <= bw + .01; x += .6) { W(x, bz - bd, .45); W(x, bz + bd, .45); } for (let z = bz - bd; z <= bz + bd + .01; z += .6) { W(-bw, z, .45); W(bw, z, .45); } }
    const l = new T.PointLight('#ffb070', .7, 12, 2); const lp = Q.loc(-1.5, 4.2); l.position.set(lp[0], H(Q.x, Q.z) + 3.2, lp[1]); S.add(l);
    const c = Q.loc(it.cam[0], it.cam[2]), t = Q.loc(it.look[0], it.look[2]), y0 = H(Q.x, Q.z);
    cams.push({ p: [c[0], y0 + it.cam[1], c[1]], t: [t[0], y0 + it.look[1], t[1]], fov: it.fov || 50 });
  });
  return cams;
}
