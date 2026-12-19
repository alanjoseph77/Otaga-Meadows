// Crop models for one bed (1.2 m x 2.6 m, two rows of four plants), per crop and growth stage.
// stage 0 sprout, 1 growing, 2 ready to pick, 3 wilted. Each bed shows one mesh for leaves and stems
// (matte) and one for the produce (glossy). Geometry is built once per crop and stage, then shared.
import { mergeBufferGeometries as mergeGeos } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cache = {};
let T, mats;

export function cropMaterials(THREE) {
  T = THREE;
  if (!mats) mats = {
    leaf: new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .72 }),
    fruit: new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .05 }),
  };
  return mats;
}

// a bed's crop as { leaf: geometry, fruit: geometry|null }, centred on the bed, soil top at y = 0
export function cropGeometry(THREE, crop, stage) {
  cropMaterials(THREE);
  const key = crop + stage; if (cache[key]) return cache[key];
  let sd = 1000 + crop.length * 97 + stage * 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const leaf = [], fruit = [], wilt = stage === 3, s = [.32, .68, 1, .95][stage];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
    const x = -.3 + r * .6 + (rnd() - .5) * .06, z = -.97 + k * .646 + (rnd() - .5) * .06;
    PLANTS[crop]({ leaf, fruit, x, z, s: s * (.88 + rnd() * .24), stage, wilt, rnd });
  }
  const done = list => { if (!list.length) return null; const g = mergeGeos(list.map(clean)); list.forEach(o => o.dispose()); return g; };
  return (cache[key] = { leaf: done(leaf), fruit: done(fruit) });
}

// ---------- small geometry helpers ----------
function clean(g) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); return g; }
// paint a geometry: base colour, darker at the bottom (by height h), browned if wilted
function paint(g, col, { h = 0, dark = .55, wilt = false, vary = 0, rnd } = {}) {
  const c = new T.Color(col); if (vary && rnd) c.offsetHSL((rnd() - .5) * vary * .1, 0, (rnd() - .5) * vary * .12);
  if (wilt) c.lerp(new T.Color('#6b5428'), .72).multiplyScalar(.8);
  const p = g.attributes.position, out = [];
  for (let i = 0; i < p.count; i++) { const v = h ? dark + (1 - dark) * Math.min(1, Math.max(0, p.getY(i) / h)) : 1; out.push(c.r * v, c.g * v, c.b * v); }
  g.setAttribute('color', new T.Float32BufferAttribute(out, 3)); return g;
}
const M4 = () => new T.Matrix4();
// place a geometry: scale, then tip over by `tilt` (towards +z), turn by `yaw`, then move to (x, y, z)
function put(g, { x = 0, y = 0, z = 0, yaw = 0, tilt = 0, sx = 1, sy = 1, sz = 1 }) {
  g.applyMatrix4(M4().makeScale(sx, sy, sz)); g.applyMatrix4(M4().makeRotationX(tilt)); g.applyMatrix4(M4().makeRotationY(yaw)); g.applyMatrix4(M4().makeTranslation(x, y, z)); return g;
}
// a leaf blade standing up the +y axis, its sides curling back (cup) and its length arching (arch)
function blade(shape, len, wid, { cup = .25, arch = .2, seg = 8 } = {}) {
  const g = new T.ShapeGeometry(shape, seg), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i); p.setXYZ(i, u * wid, v * len, -(u * u) * cup * wid * 3 - v * v * arch * len); }
  g.computeVertexNormals(); return g;
}
const shapes = {};
function shape(name) {
  if (shapes[name]) return shapes[name];
  const s = new T.Shape();
  if (name === 'long') { s.moveTo(0, 0); s.bezierCurveTo(.5, .15, .45, .7, 0, 1); s.bezierCurveTo(-.45, .7, -.5, .15, 0, 0); }
  if (name === 'serrate') { s.moveTo(0, 0); const n = 7; for (let k = 1; k <= n; k++) { const v = k / (n + 1), w = .5 * Math.sin(Math.PI * Math.min(1, v * 1.15)); s.lineTo(w + .08, v - .04); s.lineTo(w * .7, v + .02); }
    s.lineTo(0, 1); for (let k = n; k >= 1; k--) { const v = k / (n + 1), w = .5 * Math.sin(Math.PI * Math.min(1, v * 1.15)); s.lineTo(-w * .7, v + .02); s.lineTo(-w - .08, v - .04); } s.lineTo(0, 0); }
  if (name === 'oval') { s.moveTo(0, 0); s.bezierCurveTo(.62, .1, .6, .85, 0, 1); s.bezierCurveTo(-.6, .85, -.62, .1, 0, 0); }
  if (name === 'round') { s.moveTo(0, 0); s.bezierCurveTo(.6, -.05, .7, .9, 0, 1); s.bezierCurveTo(-.7, .9, -.6, -.05, 0, 0); }
  if (name === 'heart') { s.moveTo(0, .02); s.bezierCurveTo(.3, -.12, .62, .25, .45, .6); s.bezierCurveTo(.3, .85, .1, .95, 0, 1); s.bezierCurveTo(-.1, .95, -.3, .85, -.45, .6); s.bezierCurveTo(-.62, .25, -.3, -.12, 0, .02); }
  return (shapes[name] = s);
}
const stem = (r0, r1, len, col, o) => paint(new T.CylinderGeometry(r1, r0, len, 5).translate(0, len / 2, 0), col, o);

// ---------- the crops ----------
const PLANTS = {
  // daikon: a rosette of long, deeply toothed leaves; the white root's shoulder shows above the soil when ready
  daikon({ leaf, fruit, x, z, s, stage, wilt, rnd }) {
    const n = stage === 0 ? 3 : 7 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const g = blade(shape(stage === 0 ? 'oval' : 'serrate'), (stage === 0 ? .1 : .42) * s * (.8 + rnd() * .35), (stage === 0 ? .07 : .13) * s, { cup: .2, arch: wilt ? .9 : .28 });
      paint(g, '#3f7a2c', { h: .4 * s, dark: .5, wilt, vary: 1, rnd });
      leaf.push(put(g, { x, z, y: .02, yaw: i / n * 6.28 + rnd() * .5, tilt: wilt ? 1.35 : stage === 0 ? .5 : .32 + rnd() * .45 }));
    }
    if (stage >= 2) {
      const root = new T.CylinderGeometry(.055, .062, .16, 10, 2); root.translate(0, .04, 0); paint(root, wilt ? '#bfb49c' : '#f1efe6');
      const top = new T.SphereGeometry(.056, 10, 6, 0, 6.3, 0, 1.2); top.translate(0, .12, 0); paint(top, wilt ? '#8a8a5a' : '#b9d48a');
      fruit.push(put(root, { x, z }), put(top, { x, z }));
    }
  },
  // eggplant: an upright bush on a bamboo stake, broad soft leaves on purple stalks, glossy dark fruit
  eggplant({ leaf, fruit, x, z, s, stage, wilt, rnd }) {
    const H = (stage === 0 ? .14 : .62) * s;
    leaf.push(put(stem(.016, .009, H, '#4a3550', { wilt }), { x, z }));
    if (stage >= 1) leaf.push(put(stem(.009, .009, .78, '#a89a6a'), { x: x + .07, z: z + .05 }));
    const n = stage === 0 ? 2 : 9;
    for (let i = 0; i < n; i++) {
      const y = stage === 0 ? H : H * (.25 + .75 * i / n), g = blade(shape('oval'), (stage === 0 ? .08 : .2) * s, .15 * s, { cup: .3, arch: wilt ? .8 : .18 });
      paint(g, '#4d7a3a', { h: .2 * s, dark: .7, wilt, vary: 1, rnd }); leaf.push(put(g, { x, z, y, yaw: i * 2.4 + rnd() * .4, tilt: wilt ? 2.2 : 1.05 + rnd() * .35 }));
    }
    if (stage === 1) for (let i = 0; i < 2; i++) { const f = new T.ConeGeometry(.025, .05, 5); paint(f, '#9a7ac8'); fruit.push(put(f, { x: x + (rnd() - .5) * .14, z: z + (rnd() - .5) * .14, y: H * .6, tilt: Math.PI })); }
    if (stage >= 2) for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + rnd(), fx = x + Math.cos(a) * .1, fz = z + Math.sin(a) * .1, fy = H * (.35 + rnd() * .25);
      const f = new T.SphereGeometry(.042, 12, 8); f.scale(1, 2.6, 1); f.translate(0, -.1, 0); paint(f, wilt ? '#5a4040' : '#2a1030');
      const cap = new T.ConeGeometry(.04, .05, 6); cap.translate(0, .005, 0); paint(cap, wilt ? '#6b5a30' : '#3a5a24');
      fruit.push(put(f, { x: fx, z: fz, y: fy, tilt: .25, yaw: a }), put(cap, { x: fx, z: fz, y: fy, yaw: a }));
    }
  },
  // strawberries: a low mound of three-part leaves on thin stalks, white flowers, then red berries hanging over the soil
  strawberry({ leaf, fruit, x, z, s, stage, wilt, rnd }) {
    const n = stage === 0 ? 2 : 7;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + rnd() * .5, reach = (stage === 0 ? .04 : .13) * s, lx = x + Math.cos(a) * reach, lz = z + Math.sin(a) * reach, ly = (stage === 0 ? .04 : .12 + rnd() * .05) * s;
      const st = new T.CylinderGeometry(.004, .004, 1, 3); st.translate(0, .5, 0); paint(st, '#5a7a3a', { wilt });
      leaf.push(put(st, { x, z, sy: Math.hypot(reach, ly), yaw: Math.atan2(Math.cos(a), Math.sin(a)), tilt: Math.atan2(reach, ly) }));
      for (let l = 0; l < 3; l++) { const g = blade(shape('round'), .075 * s, .07 * s, { cup: .15, arch: wilt ? .7 : .05 });
        paint(g, '#2f6a2a', { h: .07 * s, dark: .75, wilt, vary: 1, rnd }); leaf.push(put(g, { x: lx, z: lz, y: ly, yaw: a + (l - 1) * 1.1, tilt: wilt ? 2 : 1.25 })); }
    }
    if (stage === 1) for (let i = 0; i < 3; i++) { const fl = new T.CircleGeometry(.018, 5); fl.rotateX(-Math.PI / 2); paint(fl, '#f6f2e8'); fruit.push(put(fl, { x: x + (rnd() - .5) * .24, z: z + (rnd() - .5) * .24, y: .17 })); }
    if (stage >= 2) for (let i = 0; i < 5; i++) {
      const a = rnd() * 6.28, r = .1 + rnd() * .1, b = new T.ConeGeometry(.026, .05, 10, 2); b.rotateX(Math.PI); paint(b, wilt ? '#6a2a20' : rnd() < .25 ? '#e05a3a' : '#c8141e');
      const cap = new T.CircleGeometry(.022, 5); cap.rotateX(-Math.PI / 2); cap.translate(0, .026, 0); paint(cap, '#3a6a24');
      fruit.push(put(b, { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: .035 }), put(cap, { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: .035 }));
    }
  },
  // Chinese cabbage: pale crinkled leaves that close into a tall, tight head
  cabbage({ leaf, fruit, x, z, s, stage, wilt, rnd }) {
    const n = stage === 0 ? 4 : 10;
    for (let i = 0; i < n; i++) {
      const outer = i < n * .6, g = blade(shape('round'), (stage === 0 ? .1 : outer ? .3 : .34) * s, (stage === 0 ? .08 : .2) * s, { cup: .5, arch: wilt ? .7 : outer ? .1 : -.05 });
      paint(g, outer ? '#4f8a3c' : '#b8d88a', { h: .3 * s, dark: .85, wilt, vary: 1, rnd });
      leaf.push(put(g, { x, z, y: .02, yaw: i * 2.4 + rnd() * .3, tilt: wilt ? 1.3 : stage === 0 ? .6 : outer ? .55 + rnd() * .2 : .12 }));
    }
    if (stage >= 2) { const hd = new T.SphereGeometry(.085, 12, 10); hd.scale(1, 1.9, 1); hd.translate(0, .15, 0); paint(hd, wilt ? '#8a8050' : '#c4d890', { h: .3, dark: .6 }); leaf.push(put(hd, { x, z, sx: s, sy: s, sz: s })); }
  },
  // sweet potatoes: a spreading vine of heart-shaped leaves; when ready, red-skinned tubers break the soil
  sweetpotato({ leaf, fruit, x, z, s, stage, wilt, rnd }) {
    const n = stage === 0 ? 3 : 14;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, r = (stage === 0 ? .03 : .05 + rnd() * .3) * s, g = blade(shape('heart'), .1 * s, .1 * s, { cup: .15, arch: .05 });
      paint(g, i % 3 ? '#3f7030' : '#5d8a3a', { h: .1 * s, dark: .8, wilt, vary: 1, rnd });
      leaf.push(put(g, { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: .02 + rnd() * .1 * s, yaw: rnd() * 6.28, tilt: wilt ? 1.8 : .9 + rnd() * .5 }));
    }
    if (stage >= 2) for (let i = 0; i < 2; i++) { const tb = new T.SphereGeometry(.05, 10, 8); tb.scale(1.9, .9, 1); paint(tb, wilt ? '#5a3a30' : '#9a3040'); fruit.push(put(tb, { x: x + (rnd() - .5) * .2, z: z + (rnd() - .5) * .2, y: .01, yaw: rnd() * 3 })); }
  },
};
