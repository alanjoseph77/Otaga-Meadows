// Villagers with real human bodies: a male and a female body made only from maths (no model files),
// from the owner's "Japanese duo V3" design: a smooth skinned body (kimono top, obi, hakama, robe),
// a lofted head with eyes, ears, lips and hair, and a skeleton that walks with leg IK.
// Each body is generated once (it takes a moment) and then copied for every villager.
// bodyTemplate(T, female) -> the shared template; the avatar in avatar.js clones it.
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cache = new Map();
// q: how coarse the surfaces are (1 = the original design; the game uses ~1.8 for you and ~2.8 for villagers)
export function bodyTemplate(THREE, female, q = 1.8) {
  const key = (female ? 'f' : 'm') + q;
  if (!cache.has(key)) cache.set(key, bake(THREE, build(THREE, female, q)));
  return cache.get(key);
}
// a new villager: its own skeleton, its own colours
export function cloneBody(THREE, female, q) {
  const t = bodyTemplate(THREE, female, q), root = cloneSkinned(t);
  const find = n => root.getObjectByName(n);
  const own = new Map(); // one copy of each colourable material per villager
  root.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m.userData.part) { if (!own.has(m)) own.set(m, m.clone()); o.material = own.get(m); } });
  const robe = find('robe'); if (robe) { robe.geometry = robe.geometry.clone(); robe.userData.rest = robe.geometry.attributes.position.array.slice(); }
  const limbs = [-1, 1].map(s => ({ s, upper: find('upper' + s), lower: find('lower' + s), wrist: find('wrist' + s), thigh: find('thigh' + s), shin: find('shin' + s), foot: find('foot' + s) }));
  const parts = {}; own.forEach(m => { (parts[m.userData.part] = parts[m.userData.part] || []).push(m); });
  return { root, female, pelvis: find('pelvis'), spine: find('spine'), neck: find('neck'), head: find('head'), bun: find('bun'), long: find('long'), robe, limbs, parts, scale: root.scale.x };
}

// ---------- the walk: legs by inverse kinematics, arms swing, hips drop; standing: a slow breath ----------
const TAU = Math.PI * 2;
export function poser(THREE, c) {
  let w = 0, phase = 0, t = 0, stride = .15, swayOn = false;
  const L1 = Math.hypot(.42, .01), L2 = Math.hypot(.393, .008), r1 = Math.atan2(-.01, .42), r2 = Math.atan2(.008, .393);
  const clamp = THREE.MathUtils.clamp;
  return function update(dt, speed) {
    t += dt; dt = Math.min(dt, .05);
    const moving = speed > .08;
    w += ((moving ? 1 : 0) - w) * (1 - Math.exp(-dt * 8));
    // longer steps the faster you go; a kimono keeps a woman's steps short
    const want = c.female ? Math.min(.2, .1 + .035 * speed) : Math.min(.36, .15 + .07 * speed);
    if (moving) stride += (want - stride) * (1 - Math.exp(-dt * 6));
    // feet keep pace with the ground (they slide a little at a run, rather than spin)
    const omega = moving ? Math.min(11, speed * .6 * Math.PI / stride) : 5.5;
    phase += dt * omega * w;
    const p = phase + (c.female ? .32 : 0), run = clamp((speed - 3.6) / 2, 0, 1) * w;
    const drop = w * (.02 + stride * stride * .45 + .005 * Math.cos(p * 2));
    c.root.position.y = -.006 - drop * c.scale;
    c.spine.rotation.y = w * .055 * Math.sin(p); c.spine.rotation.z = .008 * Math.sin(t * 1.5) + w * .012 * Math.sin(p);
    c.spine.rotation.x = .12 * run + .01 * Math.sin(t * 1.6) * (1 - w);
    c.neck.rotation.y = .025 * Math.sin(t * .75) * (1 - w) + .1 * Math.sin(t * .31) * (1 - w);
    c.neck.rotation.x = -.1 * run;
    const arm = Math.min(.55, .21 * stride / .185) * (1 + run * .6);
    for (const l of c.limbs) {
      const a = p + (l.s === 1 ? Math.PI : 0), cycle = ((a / TAU) % 1 + 1) % 1;
      let z, lift;
      if (cycle < .6) { z = stride * (1 - 2 * cycle / .6); lift = 0; } else { const u = (cycle - .6) / .4; z = stride * (-1 + 2 * (u * u * (3 - 2 * u))); lift = (.067 + .05 * run) * Math.sin(Math.PI * u); }
      z *= w; lift *= w;
      const down = .813 - drop - lift, d = Math.min(L1 + L2 - .0001, Math.hypot(down, z));
      const angle = Math.atan2(-z, down) - Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const k = Math.acos(clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
      l.thigh.rotation.x = w * (angle - r1); l.shin.rotation.x = w * (k + r1 - r2); l.foot.rotation.x = -(l.thigh.rotation.x + l.shin.rotation.x);
      l.upper.rotation.x = -arm * w * Math.cos(a); l.upper.rotation.z = l.s * (.04 + .015 * Math.sin(t * 1.6)) * (1 - w);
      l.lower.rotation.x = -.075 - (.10 + .5 * run) * w * (.5 + .5 * Math.cos(a)); l.wrist.rotation.x = -.025;
    }
    // the robe's hem swings with the legs
    if (c.robe && (w > .003 || swayOn)) { swayOn = w > .003; const pos = c.robe.geometry.attributes.position, rest = c.robe.userData.rest;
      for (let i = 0; i < pos.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], f = Math.max(0, -y / .75) ** 2; pos.setXYZ(i, x, y, z + w * (.036 + stride * .1) * f * Math.sin(p + Math.atan2(x, z))); }
      pos.needsUpdate = true; c.robe.geometry.computeVertexNormals(); }
  };
}

// ---------- merge the many small face and hair pieces into a few meshes (far fewer draw calls) ----------
function bake(THREE, root) {
  root.updateMatrixWorld(true);
  const anchors = new Set(); root.traverse(o => { if (o.isBone || ['head', 'bun', 'long'].includes(o.name)) anchors.add(o); });
  const groups = new Map(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  const meshes = []; root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.name !== 'robe') meshes.push(o); });
  for (const m of meshes) {
    let a = m.parent; while (a && !anchors.has(a)) a = a.parent; if (!a) continue;
    rel.multiplyMatrices(inv.copy(a.matrixWorld).invert(), m.matrixWorld);
    let geo = m.geometry.clone().applyMatrix4(rel); if (geo.index) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    const key = a.uuid + m.material.uuid; if (!groups.has(key)) groups.set(key, { a, mat: m.material, geos: [] }); groups.get(key).geos.push(geo);
    m.parent.remove(m);
  }
  groups.forEach(({ a, mat, geos }) => { const o = new THREE.Mesh(mergeBufferGeometries(geos), mat); o.castShadow = !!mat.userData.shadow; o.receiveShadow = true; a.add(o); });
  // empty helper groups left behind are harmless
  return root;
}

// ---------- the body, from the owner's design (all geometry from maths) ----------
function build(THREE, female, q) {
  const mat = (color, roughness = .65, part = '', shadow = false) => { const m = new THREE.MeshStandardMaterial({ color, roughness }); if (part) m.userData.part = part; if (shadow) m.userData.shadow = true; return m; };
  const skin = mat(female ? 0xd3a185 : 0xc39375, .67, '', true), skinLight = mat(female ? 0xe1af94 : 0xd1a184, .67), skinShade = mat(0x8f5140, .8), earInner = mat(0xa85f50), lip = mat(0x98564e, .7), lipLow = mat(0xb76c61, .65),
    hair = mat(0x261c18, .88, 'hair', true), hairHi = mat(0x382923, .88, 'hairHi'), brow = mat(0x35241d, .9), white = mat(0xe3ded6, .34), iris = mat(0x51402e, .38), pupil = mat(0x131416, .2),
    shirt = mat(female ? 0xa54e66 : 0x293e58, .94, 'robe'), shirtEdge = mat(female ? 0xf0d5b2 : 0x8998a8, .95), jeans = mat(female ? 0x884358 : 0x282e3a, .94, female ? 'robe' : 'hakama'), shoe = mat(0xe8e2d8, .89), sole = mat(0x694d37, .9);
  const root = new THREE.Group(); root.name = 'body';
  function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  function mesh(parent, geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; }
  const sphere = new THREE.SphereGeometry(1, 20, 14);
  function ell(parent, m, x, y, z, sx, sy, sz) { const o = mesh(parent, sphere, m, x, y, z); o.scale.set(sx, sy, sz); return o; }
  // smooth loft: each ring is [height, half-width, half-depth, centre-z]
  function loft(parent, rings, m, n = 48, warp = null) { rings = dense(rings, 4); const pos = [], idx = [];
    for (let i = 0; i < rings.length; i++) { const [y, rx, rz, cz = 0] = rings[i]; for (let j = 0; j < n; j++) { const a = 2 * Math.PI * j / n; const x = rx * Math.cos(a), z = cz + rz * Math.sin(a); const p = warp ? warp(x, y, z, a, i) : [x, y, z]; pos.push(...p); } }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
    for (const [r, flip] of [[0, true], [rings.length - 1, false]]) { const [y, , , cz = 0] = rings[r]; const k = pos.length / 3; pos.push(0, y, cz); for (let j = 0; j < n; j++) { const a = r * n + j, b = r * n + (j + 1) % n; idx.push(...(flip ? [k, a, b] : [k, b, a])); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return mesh(parent, geo, m); }
  function line(parent, points, r, m, radial = 6) { const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))); return mesh(parent, new THREE.TubeGeometry(curve, Math.max(8, points.length * 4), r, radial, false), m); }
  function cat(a, b, c, d, t) { return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); }
  function dense(r, n) { const out = []; for (let i = 0; i < r.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n; out.push([THREE.MathUtils.lerp(r[i][0], r[i + 1][0], t), ...([1, 2, 3].map(k => cat(r[Math.max(0, i - 1)][k] || 0, r[i][k] || 0, r[i + 1][k] || 0, r[Math.min(r.length - 1, i + 2)][k] || 0, t)))]); } out.push(r[r.length - 1]); return out; }
  const clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
  // each profile row is [height, centreX, centreZ, halfWidth, halfDepth]; a smooth distance field joins them
  function profile(r) { const low = r[0][0], high = r[r.length - 1][0], n = Math.ceil((high - low) / .002) + 1, tab = []; let k = 0;
    for (let i = 0; i < n; i++) { const y = mix(low, high, i / (n - 1)); while (k < r.length - 2 && y > r[k + 1][0]) k++; const t = (y - r[k][0]) / (r[k + 1][0] - r[k][0]); tab.push(r[k].slice(1).map((_, j) => cat(r[Math.max(0, k - 1)][j + 1], r[k][j + 1], r[k + 1][j + 1], r[Math.min(r.length - 1, k + 2)][j + 1], t))); }
    return (x, y, z) => { const f = clamp((y - low) / (high - low), 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), t = f - i, a = tab[i], b = tab[i + 1];
      const cx = mix(a[0], b[0], t), cz = mix(a[1], b[1], t), rx = Math.max(.001, mix(a[2], b[2], t)), rz = Math.max(.001, mix(a[3], b[3], t));
      const dx = x - cx, dz = z - cz, q = Math.sqrt(dx * dx / (rx * rx) + dz * dz / (rz * rz)); const side = (q - 1) * Math.min(rx, rz), cap = Math.max(low - y, y - high);
      return Math.min(Math.max(side, cap), 0) + Math.hypot(Math.max(side, 0), Math.max(cap, 0)); }; }
  function smin(a, b, k) { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }
  function ellipse(cx, cy, cz, rx, ry, rz) { return (x, y, z) => { x = (x - cx) / rx; y = (y - cy) / ry; z = (z - cz) / rz; return (Math.sqrt(x * x + y * y + z * z) - 1) * Math.min(rx, ry, rz); }; }
  function union(fs, k = .018) { return (x, y, z) => { let v = fs[0](x, y, z); for (let i = 1; i < fs.length; i++) v = smin(v, fs[i](x, y, z), k); return v; }; }
  function mirrored(r, s) { return r.map(([y, x, z, rx, rz]) => [y, x * s, z, rx, rz]); }
  // the skeleton
  const bones = [];
  function bone(name, parent, x, y, z) { const b = new THREE.Bone(); b.name = name; if (parent) { const p = new THREE.Vector3(); parent.getWorldPosition(p); b.position.set(x - p.x, y - p.y, z - p.z); parent.add(b); } else { b.position.set(x, y, z); root.add(b); } b.updateMatrixWorld(true); bones.push(b); return b; }
  const pelvis = bone('pelvis', null, 0, .94, 0), spine = bone('spine', pelvis, 0, 1.045, 0), neck = bone('neck', spine, 0, 1.538, 0), limbs = [];
  for (const s of [-1, 1]) { const upper = bone('upper' + s, spine, s * .195, 1.455, 0), lower = bone('lower' + s, upper, s * .273, 1.174, .005), wrist = bone('wrist' + s, lower, s * .310, .935, .015);
    const thigh = bone('thigh' + s, pelvis, s * .096, .925, 0), shin = bone('shin' + s, thigh, s * .105, .505, .010), foot = bone('foot' + s, shin, s * .110, .112, .002); limbs.push({ s, upper, lower, wrist, thigh, shin, foot }); }
  root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones); const index = b => bones.indexOf(b); const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  const blend = (a, b, t) => [[a, 1 - t], [b, t]];
  const armWeights = (x, y) => { const l = limbs[x > 0 ? 1 : 0]; if (y < .99) return blend(l.wrist, l.lower, smooth(.91, .99, y)); return blend(l.lower, l.upper, smooth(1.115, 1.235, y)); };
  const shirtWeights = (x, y) => { const l = limbs[x > 0 ? 1 : 0], a = smooth(.145, .232, Math.abs(x)), b = smooth(1.12, 1.24, y); return [[spine, 1 - a], [l.upper, a * b], [l.lower, a * (1 - b)]]; };
  const pantsWeights = (x, y) => { const l = limbs[x > 0 ? 1 : 0]; if (y > .78) return blend(l.thigh, pelvis, smooth(.79, .98, y)); if (y < .19) return blend(l.foot, l.shin, smooth(.08, .19, y)); return blend(l.shin, l.thigh, smooth(.445, .565, y)); };
  // marching tetrahedra over a distance field, with shared edge vertices: a smooth skinned surface
  function surface(name, field, box, step, material, weights, tint = 0) {
    step *= name.startsWith('arm') ? Math.min(q, 1.5) : q;
    const [xmin, xmax, ymin, ymax, zmin, zmax] = box; const nx = Math.ceil((xmax - xmin) / step) + 1, ny = Math.ceil((ymax - ymin) / step) + 1, nz = Math.ceil((zmax - zmin) / step) + 1, dx = (xmax - xmin) / (nx - 1), dy = (ymax - ymin) / (ny - 1), dz = (zmax - zmin) / (nz - 1), count = nx * ny * nz, vals = new Float32Array(count), id = (i, j, k) => (k * ny + j) * nx + i;
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) vals[id(i, j, k)] = field(xmin + i * dx, ymin + j * dy, zmin + k * dz);
    const pos = [], tri = [], edges = new Map();
    const xyz = i => { const x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / (nx * ny)); return [xmin + x * dx, ymin + y * dy, zmin + z * dz]; };
    function vert(a, b) { const key = Math.min(a, b) * count + Math.max(a, b); if (edges.has(key)) return edges.get(key); const p = xyz(a), q = xyz(b), t = clamp(vals[a] / (vals[a] - vals[b]), 0, 1), v = pos.length / 3; pos.push(mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)); edges.set(key, v); return v; }
    function emit(a, b, c) { const ax = pos[3 * a], ay = pos[3 * a + 1], az = pos[3 * a + 2], ux = pos[3 * b] - ax, uy = pos[3 * b + 1] - ay, uz = pos[3 * b + 2] - az, vx = pos[3 * c] - ax, vy = pos[3 * c + 1] - ay, vz = pos[3 * c + 2] - az;
      const nx2 = uy * vz - uz * vy, ny2 = uz * vx - ux * vz, nz2 = ux * vy - uy * vx; const d = Math.hypot(nx2, ny2, nz2); if (d < 1e-12) return;
      const x = (ax + pos[3 * b] + pos[3 * c]) / 3, y = (ay + pos[3 * b + 1] + pos[3 * c + 1]) / 3, z = (az + pos[3 * b + 2] + pos[3 * c + 2]) / 3, e = .001 / d;
      if (field(x + nx2 * e, y + ny2 * e, z + nz2 * e) < field(x - nx2 * e, y - ny2 * e, z - nz2 * e)) tri.push(a, c, b); else tri.push(a, b, c); }
    const tet = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const v = [id(i, j, k), id(i + 1, j, k), id(i + 1, j + 1, k), id(i, j + 1, k), id(i, j, k + 1), id(i + 1, j, k + 1), id(i + 1, j + 1, k + 1), id(i, j + 1, k + 1)];
      let num = 0; for (const a of v) num += vals[a] < 0; if (num === 0 || num === 8) continue;
      for (const t of tet) { const ins = [], outs = []; for (const u of t) (vals[v[u]] < 0 ? ins : outs).push(v[u]);
        if (ins.length === 1) { const a = ins[0]; emit(...outs.map(b => vert(a, b))); } else if (ins.length === 3) { const a = outs[0]; emit(...ins.map(b => vert(a, b))); }
        else if (ins.length === 2) { const a = vert(ins[0], outs[0]), b = vert(ins[0], outs[1]), c = vert(ins[1], outs[0]), d = vert(ins[1], outs[1]); emit(a, b, c); emit(b, d, c); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(tri);
    const normals = [], si = [], sw = [], colors = [];
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2], e = .001, n = new THREE.Vector3(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
      normals.push(n.x, n.y, n.z); const w = weights(x, y, z); for (let k = 0; k < 4; k++) { si.push(k < w.length ? index(w[k][0]) : 0); sw.push(k < w.length ? w[k][1] : 0); }
      const c = 1 + tint * (.55 * Math.sin(x * 73 + y * 57 + z * 31) + .25 * Math.sin(x * 171 - y * 124) + .20 * Math.cos(y * 207 + z * 88)); colors.push(c, c, c); }
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const m = material.clone(); m.vertexColors = true; const o = new THREE.SkinnedMesh(g, m); o.name = name; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; root.add(o); o.bind(skeleton); return o; }

  // human proportions: 1.78 m tall, shoulders wider than the waist
  const torsoField = profile([[.944, 0, 0, .154, .101], [.96, 0, 0, .162, .107], [1.04, 0, 0, .151, .105], [1.12, 0, -.003, .145, .103], [1.24, 0, -.007, .166, .119], [1.34, 0, -.009, .193, .127], [1.415, 0, -.009, .205, .113], [1.46, 0, -.006, .185, .093], [1.503, 0, -.002, .093, .060], [1.517, 0, 0, .062, .048]]);
  const sleeveRows = [[.997, .305, .004, .073, .079], [1.018, .302, .003, .079, .085], [1.10, .284, .002, .076, .079], [1.19, .270, .001, .073, .074], [1.294, .245, .002, .073, .072], [1.38, .222, -.002, .076, .070], [1.43, .207, -.004, .072, .065], [1.475, .193, -.007, .054, .052], [1.492, .181, -.008, .024, .025]];
  const sh = union([torsoField, ...[-1, 1].map(s => profile(mirrored(sleeveRows, s)))], .016);
  surface('kimono', (x, y, z) => sh(x, y, z) + .0019 * Math.sin(y * 79 + Math.abs(x) * 12) * Math.sin(x * 25 + z * 19) * Math.exp(-Math.pow((y - 1.04) / .13, 2)), [-.41, .41, .92, 1.54, -.18, .18], .009, shirt, shirtWeights, .024);
  const neckF = profile([[1.463, 0, 0, .062, .057], [1.505, 0, 0, .065, .057], [1.555, 0, .001, .055, .050], [1.605, 0, .001, .055, .049]]);
  surface('neck', neckF, [-.085, .085, 1.44, 1.63, -.085, .085], .006, skin, () => [[neck, 1]], .009);
  // the crossed collar, left over right
  const collarMat = mat(female ? 0xf3d9c5 : 0xc9ced1, .92);
  function trim(points, width, material) { const ps = [], idx = []; for (let i = 0; i < points.length; i++) { const [x, y, z] = points[i]; const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      for (const s of [-1, 1]) ps.push(x + s * dy / d * width / 2, y - s * dx / d * width / 2, z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = material.clone(); m.side = THREE.DoubleSide; mesh(spine, g, m, 0, -1.045, 0); }
  trim([[-.060, 1.507, .047], [-.078, 1.47, .085], [-.042, 1.40, .119], [-.012, 1.35, .126]], .028, collarMat);   // the under side ends where the top side covers it
  trim([[.060, 1.507, .047], [.077, 1.47, .087], [.040, 1.40, .120], [-.024, 1.32, .132], [-.093, 1.21, .113], [-.115, 1.12, .092]], .035, collarMat);
  // the obi, tied with a bow at the back for women
  const beltMat = mat(female ? 0xd5af73 : 0x687d8a, .88, 'obi');
  const belt = profile([[1.015, 0, 0, .164, .116], [1.032, 0, 0, .170, .121], [female ? 1.165 : 1.102, 0, 0, .164, .120], [female ? 1.179 : 1.115, 0, 0, .159, .114]]);
  surface('obi', belt, [-.19, .19, .99, 1.20, -.14, .14], .008, beltMat, () => [[spine, 1]]);
  if (female) { ell(spine, beltMat, -.053, .052, -.135, .085, .055, .042); ell(spine, beltMat, .053, .052, -.135, .085, .055, .042); ell(spine, shirtEdge, 0, .052, -.163, .037, .048, .028); }
  // hakama (men) or the under-robe (women)
  const pelvisField = profile([[.795, 0, -.009, .092, .074], [.825, 0, -.014, .143, .102], [.87, 0, -.014, .170, .122], [.935, 0, -.008, .167, .116], [.975, 0, 0, .155, .104], [.989, 0, 0, .151, .101]]);
  const legRows = [[.105, .110, .002, .045, .045], [.155, .111, .001, .046, .047], [.245, .11, -.013, .053, .055], [.34, .108, -.014, .065, .067], [.423, .105, -.004, .062, .062], [.505, .104, .010, .055, .059], [.565, .104, .004, .065, .065], [.67, .100, -.005, .078, .080], [.78, .097, -.010, .090, .094], [.875, .090, -.012, .093, .104], [.935, .088, -.009, .082, .087]];
  const pants = union([pelvisField, ...[-1, 1].map(s => profile(mirrored(legRows.map(([y, x, z, rx, rz]) => female ? [y, x, z, rx * .90, rz * .92] : [y, x + (y < .75 ? .009 : 0), z, y < .82 ? Math.max(rx, .087) : rx, y < .82 ? Math.max(rz, .090) : rz]), s)))], .018);
  surface('hakama', (x, y, z) => { const knee = Math.exp(-Math.pow((y - .51) / .085, 2)), ankle = Math.exp(-Math.pow((y - .17) / .06, 2)); return pants(x, y, z) + .0021 * (knee + ankle) * Math.sin(y * 116 + z * 15 + x * 9); }, [-.25, .25, .085, 1.015, -.19, .19], .009, jeans, pantsWeights, .034);
  // women: a full-length robe with a low hem, gentle pleats and a flower pattern made on the geometry
  if (female) {
    const robeMat = mat(0xffffff, .94, 'robeFloral'); robeMat.vertexColors = true;
    const robe = loft(pelvis, [[.19 - .94, .227, .205, 0], [.23 - .94, .225, .202, 0], [.43 - .94, .205, .187, 0], [.67 - .94, .188, .153, 0], [.87 - .94, .177, .131, 0], [1.025 - .94, .166, .112, 0]], robeMat, 72, (x, y, z, a) => { const f = .004 * Math.cos(12 * a) + .002 * Math.sin(21 * a); return [x + f * Math.cos(a), y, z + f * Math.sin(a)]; });
    robe.name = 'robe'; const g = robe.geometry, ps = g.attributes.position, petal = [];
    for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), z = ps.getZ(i), a = Math.atan2(z / .18, x / .22), u = a / (Math.PI * 2) + .5, v = y; const cx = ((u * 9) % 1 + 1) % 1 - .5, cy = ((v * 9 + (Math.floor(u * 9) % 2) * .5) % 1 + 1) % 1 - .5; const r = Math.hypot(cx, cy), th = Math.atan2(cy, cx); petal.push(r < .11 + .045 * Math.cos(th * 5) ? 1 : 0); }
    g.userData.petal = petal; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(ps.count * 3).fill(1), 3));
  }
  // arms and hands with fingers, one smooth skinned surface each; tabi socks on wooden-soled sandals
  for (const l of limbs) { const s = l.s;
    const arm = profile(mirrored([[.929, .311, .015, .024, .020], [.96, .307, .012, .027, .025], [1.02, .300, .008, .032, .031], [1.075, .290, .003, .040, .037], [1.13, .280, .001, .037, .036], [1.174, .273, .005, .033, .033], [1.225, .262, .003, .042, .040], [1.28, .250, .001, .048, .046], [1.325, .237, 0, .051, .050], [1.35, .230, 0, .047, .046]], s));
    const hand = profile(mirrored([[.838, .320, .025, .028, .016], [.865, .318, .019, .035, .019], [.905, .314, .016, .031, .020], [.938, .311, .015, .025, .021], [.954, .308, .013, .024, .022]], s)); const fs = [arm, hand];
    for (let i = 0; i < 4; i++) { const center = .296 + i * .015, len = [.059, .076, .072, .057][i], base = .86 - .003 * i; fs.push(profile(mirrored([[base - len, center + .004, .038, .003, .004], [base - len + .006, center + .003, .036, .0065, .006], [base - len * .52, center + .002, .029, .007, .007], [base - .008, center, .023, .0075, .008], [base + .015, center, .021, .007, .009]], s))); }
    fs.push(profile(mirrored([[.825, .276, .046, .004, .005], [.835, .275, .043, .009, .009], [.86, .281, .033, .011, .012], [.887, .294, .023, .013, .013], [.90, .305, .020, .009, .010]], s)));
    surface('arm' + s, union(fs, .008), [...(s === 1 ? [.24, .379] : [-.379, -.24]), .765, 1.01, -.065, .085], .006, skin, armWeights, .012);
    const sx = s * .11;
    surface('sock' + s, union([ellipse(sx, .070, .055, .060, .046, .117), ellipse(sx, .095, -.019, .046, .052, .057)], .018), [sx - .08, sx + .08, .006, .17, -.10, .19], .0065, shoe, () => [[l.foot, 1]], .014);
    surface('sole' + s, union([ellipse(sx, .024, .054, .063, .017, .119), ellipse(sx, .024, -.018, .050, .017, .060)], .012), [sx - .08, sx + .08, 0, .052, -.10, .19], .007, sole, () => [[l.foot, 1]]);
    line(l.foot, [[-.043, -.033, .035], [-.025, -.010, .080], [0, -.004, .115], [.025, -.010, .080], [.043, -.033, .035]], .007, sole);
  }
  // the head: a lofted skull with jaw, cheekbones, nose, lips, eyes, ears and hair
  const head = group(neck, 0, .054, 0); head.name = 'head'; if (female) head.scale.set(.94, .98, .95);
  const hr = [[-.026, .031, .043, .016], [-.017, .052, .060, .012], [.006, .071, .070, .008], [.036, .080, .075, .001], [.067, .086, .080, -.002], [.094, .085, .081, -.004], [.125, .083, .082, -.004], [.157, .072, .071, -.007], [.18, .045, .046, -.008], [.188, .005, .007, -.009]];
  loft(head, hr, skin, 72, (x, y, z, a) => { if (Math.sin(a) > 0) { const g = (v, c, s) => Math.exp(-(((v - c) / s) ** 2)); const abs = Math.abs(x); z += .007 * g(y, .055, .024) * g(abs, .054, .020); z -= .009 * g(y, .085, .017) * g(abs, .036, .025); z += .004 * g(y, .103, .020) * g(abs, .035, .025); z += .007 * g(y, .004, .020) * g(x, 0, .035); z += .011 * g(y, .085, .036) * g(x, 0, .012); z += .024 * g(y, .052, .014) * g(x, 0, .014); z += .009 * g(y, .046, .010) * g(abs, .014, .008); } return [x, y, z]; });
  for (const s of [-1, 1]) ell(head, skinShade, s * .010, .043, .091, .0040, .0017, .0026);
  line(head, [[-.026, .025, .075], [-.013, .027, .082], [0, .025, .085], [.013, .027, .082], [.026, .025, .075]], .0026, lip); line(head, [[-.023, .024, .077], [-.012, .021, .083], [0, .020, .085], [.012, .021, .083], [.023, .024, .077]], .0033, lipLow); line(head, [[-.023, .025, .079], [0, .024, .087], [.023, .025, .079]], .0009, skinShade, 4);
  for (const s of [-1, 1]) { const e = group(head, s * .035, .085, .071); e.rotation.y = s * .10; ell(e, skinShade, 0, 0, 0, .020, .0085, .007); ell(e, white, 0, 0, .002, .017, .006, .006); ell(e, iris, 0, 0, .007, .0058, .0058, .0020); ell(e, pupil, 0, 0, .009, .0028, .003, .0012); ell(e, white, -.002, .0025, .010, .0011, .0011, .0005);
    line(e, [[-.019, 0, .003], [-.010, .006, .008], [0, .008, .010], [.011, .006, .008], [.019, 0, .003]], .0025, skin); line(e, [[-.019, 0, .003], [-.010, -.005, .008], [0, -.006, .010], [.011, -.005, .008], [.019, 0, .003]], .0018, skinLight); line(head, [[s * .015, .106, .078], [s * .027, .111, .080], [s * .043, .110, .076], [s * .057, .104, .068]], .0033, brow); }
  for (const s of [-1, 1]) { const e = group(head, s * .083, .065, -.002); e.rotation.y = s * .25; ell(e, skin, 0, 0, 0, .014, .031, .016); ell(e, earInner, s * .006, .003, .010, .007, .021, .006); line(e, [[s * .004, -.019, .011], [s * .011, -.006, .014], [s * .010, .014, .011], [s * .002, .023, .009]], .0032, skinLight); ell(e, skin, s * .003, -.021, .006, .009, .010, .009); }
  // hair: a sculpted cap with a hairline, and fine strands
  const hp = [], hi = [], N = 64, M = 22; for (let i = 0; i <= M; i++) for (let j = 0; j < N; j++) { const a = 2 * Math.PI * j / N, front = Math.max(0, Math.sin(a)), end = 1.92 - .91 * front, t = .018 + (end - .018) * i / M, wave = 1 + .013 * Math.sin(a * 13 + t * 10); hp.push(.089 * Math.sin(t) * Math.cos(a) * wave, .105 + .092 * Math.cos(t), -.009 + .089 * Math.sin(t) * Math.sin(a) * wave); }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; hi.push(a, b, c, b, d, c); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setIndex(hi); hg.computeVertexNormals(); const cap = mesh(head, hg, hair); cap.material = hair.clone(); cap.material.side = THREE.DoubleSide;
  if (q < 2.5) for (let j = 0; j < 36; j++) { const a = 2 * Math.PI * j / 36, end = 1.92 - .91 * Math.max(0, Math.sin(a)), pts = []; for (let k = 0; k < 8; k++) { const t = .28 + (end - .3) * k / 7, aa = a + .20 * Math.sin(t); pts.push([.090 * Math.sin(t) * Math.cos(aa), .105 + .093 * Math.cos(t), -.009 + .090 * Math.sin(t) * Math.sin(aa)]); } line(head, pts, .0009, hairHi, 3); }
  // hair you can choose: a bun with a ribbon, or long hair down the back
  const bun = group(head); bun.name = 'bun'; ell(bun, hair, 0, .123, -.092, .066, .055, .055); ell(bun, hairHi, 0, .132, -.134, .046, .035, .019); line(bun, [[-.05, .146, -.104], [0, .166, -.14], [.049, .146, -.104]], .003, shirtEdge);
  const long = group(head); long.name = 'long'; loft(long, [[-.2, .07, .025, -.085], [-.1, .085, .035, -.09], [0, .09, .045, -.085], [.08, .088, .05, -.06]], hair, 40);
  root.scale.setScalar(female ? .94 : 1); root.position.y = -.006;
  root.traverse(o => { if (o.isMesh && o.material.side !== THREE.DoubleSide && o.material.userData.part === 'hair') o.material.side = THREE.DoubleSide; });
  return root;
}
