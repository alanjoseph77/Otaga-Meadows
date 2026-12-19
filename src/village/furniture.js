// Furniture from the home goods shop, for inside your house. makeFurniture(T, id) -> a Group standing on
// y = 0 and facing +z. Sizes are real (metres); the catalog's r is the radius you cannot walk through.
const mats = {};
function M(T, col, extra) { const k = col + JSON.stringify(extra || {}); return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: .8 }, extra))); }

export function makeFurniture(T, id) {
  const g = new T.Group();
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (w, h, d, x, y, z, m) => add(new T.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (r0, r1, h, x, y, z, m, n = 16) => add(new T.CylinderGeometry(r0, r1, h, n), m, x, y, z);
  const wood = M(T, '#6b4a30'), dark = M(T, '#2a1c13'), red = M(T, '#8a2f3c'), cream = M(T, '#efe6d0'), clay = M(T, '#7a4a30');
  const glaze = M(T, '#3a5a6a', { roughness: .25 }), leaf = M(T, '#3f6a30', { roughness: .9 });
  if (id === 'zabuton') { const c = box(.55, .08, .6, 0, .04, 0, M(T, '#6b4a7a')); c.geometry = new T.BoxGeometry(.55, .08, .6, 3, 1, 3); box(.04, .1, .04, 0, .06, 0, M(T, '#d9a441')); }
  if (id === 'fern') { cyl(.13, .1, .22, 0, .11, 0, clay); for (let i = 0; i < 12; i++) { const f = add(new T.ConeGeometry(.04, .42, 4), leaf, 0, .3, 0); f.geometry.translate(0, .2, 0); f.position.y = .2; f.rotation.set(.9 + (i % 3) * .2, i * .52, 0, 'YXZ'); } }
  if (id === 'teaset') { box(.4, .03, .26, 0, .015, 0, dark); const pot = add(new T.SphereGeometry(.07, 14, 10), glaze, -.08, .09, 0); pot.scale.y = .85; cyl(.012, .012, .08, -.0, .1, 0, glaze).rotation.z = 1;
    [.07, .14].forEach(x => cyl(.035, .028, .05, x, .055, .04, cream)); }
  if (id === 'ikebana') { cyl(.07, .09, .3, 0, .15, 0, M(T, '#1a1a22', { roughness: .3 })); [[.1, .6, .2], [-.08, .45, -.3], [.02, .75, 0]].forEach(([x, h, a]) => { cyl(.006, .006, h, x / 2, .3 + h / 2, 0, M(T, '#4a3a20')).rotation.z = a; });
    [[.12, .9], [-.13, .72], [.03, 1.05]].forEach(([x, y]) => add(new T.SphereGeometry(.035, 8, 6), M(T, '#f0a8c0'), x, y, 0)); }
  if (id === 'andon') { box(.3, .05, .3, 0, .025, 0, dark); box(.26, .55, .26, 0, .33, 0, M(T, '#fff1d6', { emissive: '#ffb050', emissiveIntensity: .9 })); [-1, 1].forEach(s => [-1, 1].forEach(t => box(.03, .62, .03, s * .13, .33, t * .13, dark))); }
  if (id === 'rug') { const r = add(new T.PlaneGeometry(1.4, .9), M(T, '#8a6a3a', { roughness: 1 }), 0, .006, 0); r.rotation.x = -Math.PI / 2; r.castShadow = false; const b = add(new T.PlaneGeometry(1.2, .7), M(T, '#2f4a7a', { roughness: 1 }), 0, .008, 0); b.rotation.x = -Math.PI / 2; b.castShadow = false; }
  if (id === 'shelf') { [0, .32, .64].forEach(y => box(.8, .03, .3, 0, y + .02, 0, wood)); [-1, 1].forEach(s => box(.03, .7, .3, s * .4, .35, 0, wood)); [-.25, 0, .22].forEach((x, i) => box(.12, .2, .18, x, .44, 0, [red, cream, glaze][i])); cyl(.06, .06, .14, -.2, .12, 0, clay); }
  if (id === 'chabudai') { cyl(.45, .45, .04, 0, .32, 0, wood, 28); [0, 1, 2, 3].forEach(i => box(.05, .3, .05, Math.cos(i * 1.57 + .78) * .3, .15, Math.sin(i * 1.57 + .78) * .3, dark)); }
  if (id === 'hibachi') { cyl(.24, .2, .34, 0, .17, 0, M(T, '#3a2a20', { roughness: .5 }), 18); cyl(.2, .2, .02, 0, .33, 0, M(T, '#6a6058', { roughness: 1 })); for (let i = 0; i < 5; i++) add(new T.SphereGeometry(.03, 6, 5), M(T, '#ff5a20', { emissive: '#ff4010', emissiveIntensity: 1.4 }), (i % 3 - 1) * .06, .35, (i % 2 - .5) * .08); }
  if (id === 'bonsai') { box(.36, .1, .24, 0, .05, 0, M(T, '#2a3a4a', { roughness: .4 })); cyl(.03, .045, .3, .02, .25, 0, M(T, '#4a3424')).rotation.z = -.25;
    [[-.08, .38, 0, .13], [.1, .45, .03, .11], [0, .52, -.02, .1]].forEach(([x, y, z, r]) => { const p = add(new T.SphereGeometry(r, 10, 8), leaf, x, y, z); p.scale.y = .5; }); }
  if (id === 'byobu') { for (let i = 0; i < 4; i++) { const p = box(.4, 1.2, .025, -.6 + i * .4, .62, (i % 2) * .1, M(T, i % 2 ? '#e8d8a8' : '#d8c088', { roughness: .9 })); p.rotation.y = (i % 2 ? -1 : 1) * .25; box(.42, .04, .04, -.6 + i * .4, 1.23, (i % 2) * .1, dark).rotation.y = p.rotation.y; }
    add(new T.CircleGeometry(.12, 16), M(T, '#c8321f'), -.4, .9, .06); }
  if (id === 'koto') { const b = box(1.6, .08, .3, 0, .2, 0, M(T, '#8a5a30', { roughness: .5 })); b.geometry = new T.BoxGeometry(1.6, .08, .3, 6, 1, 1); [-.6, .6].forEach(x => box(.06, .16, .26, x, .08, 0, dark));
    for (let i = 0; i < 13; i++) { box(1.5, .004, .004, 0, .25, -.12 + i * .02, cream); box(.02, .04, .02, -.5 + (i % 5) * .2, .26, -.12 + i * .02, cream); } }
  return g;
}
