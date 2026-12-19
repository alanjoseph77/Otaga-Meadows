// Things you put on your land (catalog OUTDOOR): makeOutdoor(T, kind) -> a Group standing on y = 0, facing +z,
// at real size. A garden bed is only the soil and its wooden frame; land.js adds the crop that grows in it.
// makeSapling(T) is the young-tree stand-in used while you choose where to plant.
const mats = {};
function M(T, col, extra) { const k = col + JSON.stringify(extra || {}); return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: .85 }, extra))); }
let soilTex = null;
export function soilTexture(T) {
  if (soilTex) return soilTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#3a2a1c'; c.fillRect(0, 0, 512, 512); const cols = ['#2a1c12', '#4a3626', '#56402c', '#231710'];
  for (let i = 0; i < 36000; i++) { c.fillStyle = cols[i % 4]; c.globalAlpha = .25 + r() * .35; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  soilTex = new T.CanvasTexture(cv); soilTex.wrapS = soilTex.wrapT = T.RepeatWrapping; soilTex.anisotropy = 8; return soilTex;
}

export function makeOutdoor(T, kind) {
  const g = new T.Group();
  const add = (geo, m, x, y, z, parent = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (w, h, d, x, y, z, m, parent) => add(new T.BoxGeometry(w, h, d), m, x, y, z, parent);
  const cyl = (r0, r1, h, x, y, z, m, n = 14) => add(new T.CylinderGeometry(r0, r1, h, n), m, x, y, z);
  const wood = M(T, '#5a3e28'), dark = M(T, '#2a1c13'), stone = M(T, '#5f5d58', { roughness: .95 }), moss = M(T, '#3f5a30', { roughness: 1 }), straw = M(T, '#b8975a', { roughness: 1 });
  if (kind === 'bed') {
    // soil (its own material, so it can darken when watered) inside a plank frame, with two raised rows
    const soil = new T.MeshStandardMaterial({ map: soilTexture(T), roughness: 1 }); g.userData.soil = soil;
    box(1.2, .14, 2.6, 0, .1, 0, soil); for (let r = 0; r < 2; r++) box(.4, .05, 2.4, -.3 + r * .6, .19, 0, soil);
    const edge = M(T, '#4a3424', { roughness: .9 });
    [[1.3, .08, 0, -1.34], [1.3, .08, 0, 1.34], [.08, 2.7, -.64, 0], [.08, 2.7, .64, 0]].forEach(([w, d, x, z]) => box(w, .16, d, x, .12, z, edge));
  }
  if (kind === 'barrel') { cyl(.32, .28, .62, 0, .31, 0, wood); add(new T.CircleGeometry(.29, 16), M(T, '#1a2a3a', { roughness: .15, metalness: .2 }), 0, .58, 0).rotation.x = -Math.PI / 2;
    [.12, .5].forEach(y => add(new T.TorusGeometry(.31, .015, 4, 18), dark, 0, y, 0).rotation.x = Math.PI / 2);
    const ladle = cyl(.012, .012, .5, .12, .7, 0, M(T, '#a88a58'), 6); ladle.rotation.z = .5; cyl(.05, .04, .06, .24, .5, 0, M(T, '#a88a58')); }
  if (kind === 'bench') { box(1.6, .08, .45, 0, .45, 0, wood); [-1, 1].forEach(s => box(.1, .42, .4, s * .65, .21, 0, wood)); box(1.5, .05, .05, 0, .3, 0, dark); }
  if (kind === 'lantern') { box(.55, .25, .55, 0, .12, 0, stone); cyl(.09, .11, .7, 0, .6, 0, stone, 8); box(.5, .08, .5, 0, .99, 0, stone);
    box(.4, .36, .4, 0, 1.2, 0, M(T, '#ffd9a0', { emissive: '#ffb060', emissiveIntensity: 1.2 })); [-1, 1].forEach(s => [-1, 1].forEach(t => box(.07, .38, .07, s * .19, 1.2, t * .19, stone)));
    add(new T.ConeGeometry(.48, .3, 4), stone, 0, 1.53, 0).rotation.y = Math.PI / 4; add(new T.SphereGeometry(.07, 8, 6), stone, 0, 1.72, 0); }
  if (kind === 'planter') { // a cut bamboo tube with grasses
    cyl(.22, .24, .42, 0, .21, 0, M(T, '#8c8650', { roughness: .6 }), 16); add(new T.TorusGeometry(.23, .015, 4, 20), dark, 0, .3, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 14; i++) { const b = add(new T.ConeGeometry(.02, .55, 3), M(T, '#4f7a3a'), 0, .42, 0); b.geometry.translate(0, .27, 0); b.position.y = .4; b.rotation.set(.3 + (i % 3) * .12, i * .9, 0, 'YXZ'); } }
  if (kind === 'hydrangea') { // a round shrub with blue-mauve flower heads
    for (let i = 0; i < 6; i++) { const a = i * 1.05; const l = add(new T.IcosahedronGeometry(.24, 1), M(T, '#35562c', { roughness: .9 }), Math.cos(a) * .18, .28 + (i % 2) * .1, Math.sin(a) * .18); l.scale.y = .8; }
    for (let i = 0; i < 9; i++) { const a = i * .7; add(new T.IcosahedronGeometry(.085, 1), M(T, i % 3 ? '#7a8ad8' : '#b08ad0', { roughness: .8 }), Math.cos(a) * .28, .42 + (i % 3) * .08, Math.sin(a) * .28); } }
  if (kind === 'basin') { // tsukubai: a stone basin with water and a bamboo spout
    const b = cyl(.36, .4, .38, 0, .19, 0, stone, 16); add(new T.CircleGeometry(.26, 20), M(T, '#22344a', { roughness: .1, metalness: .3 }), 0, .385, 0).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 2; const r = add(new T.DodecahedronGeometry(.1), stone, Math.cos(a) * .42, .05, Math.sin(a) * .42); r.scale.y = .6; }
    const sp = cyl(.025, .025, .7, -.3, .62, -.1, M(T, '#8c8650'), 8); sp.rotation.z = 1.2; cyl(.03, .03, .55, -.52, .3, -.1, M(T, '#8c8650'), 8); add(new T.SphereGeometry(.12, 8, 6), moss, .3, .06, .3).scale.y = .4; }
  if (kind === 'scarecrow') { // a straw scarecrow in a sedge hat and an old blue coat
    cyl(.03, .035, 1.6, 0, .8, 0, wood, 6); const arm = cyl(.025, .025, 1.1, 0, 1.15, 0, wood, 6); arm.rotation.z = Math.PI / 2;
    box(.5, .5, .2, 0, 1.0, 0, M(T, '#2f4a7a', { roughness: 1 })); [-1, 1].forEach(s => box(.25, .14, .16, s * .35, 1.15, 0, M(T, '#2f4a7a', { roughness: 1 })));
    add(new T.SphereGeometry(.14, 12, 10), M(T, '#e8e0c8'), 0, 1.42, 0); add(new T.ConeGeometry(.32, .16, 16), straw, 0, 1.6, 0);
    for (let i = 0; i < 6; i++) { const s = cyl(.01, .002, .2, (i - 2.5) * .06, .7, .05, straw, 3); s.rotation.z = (i - 2.5) * .08; } }
  return g;
}

// a young tree on a stake, used as the placing preview for saplings
export function makeSapling(T) {
  const g = new T.Group();
  const stake = new T.Mesh(new T.CylinderGeometry(.018, .022, .9, 6), M(T, '#8c8650')); stake.position.set(.1, .45, 0); g.add(stake);
  const trunk = new T.Mesh(new T.CylinderGeometry(.025, .035, .7, 6), M(T, '#4a3424')); trunk.position.y = .35; g.add(trunk);
  const crown = new T.Mesh(new T.IcosahedronGeometry(.3, 1), M(T, '#4f7a3a')); crown.position.y = .85; g.add(crown);
  const pit = new T.Mesh(new T.CylinderGeometry(.5, .56, .06, 20), new T.MeshStandardMaterial({ map: soilTexture(T), roughness: 1 })); pit.position.y = .03; g.add(pit);
  return g;
}
