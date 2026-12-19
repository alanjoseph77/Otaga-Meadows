// Inside the starter hut: one room, the same size as the hut outside (3.8 m x 3.6 m).
// It stands far from the village (x = 300) so it loads like its own small scene, and is seen as a cut-away
// (no ceiling, low front wall) from above, so the camera never fights the walls.
// Furniture you buy at the home goods shop is placed here (setPlaced), with a see-through ghost while you choose a spot.
import { makeFurniture } from './furniture.js';
import { FURNITURE } from '../game/catalog.js';
export const RX = 300, RZ = 0, FY = .5, RW = 3.8, RD = 3.6;
export const SPOTS = {                     // things you can use, in room coordinates (x, z from the room centre)
  door: [0, RD / 2 - .35], futon: [-1.05, -.35], chest: [1.35, -1.25], deed: [0, -RD / 2 + .45],
};

export function buildRoom(deedCanvas) {
  const T = window.__THREE, S = window.__scene;
  const g = new T.Group(); g.position.set(RX, 0, RZ); S.add(g);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; };
  const M = (c, extra) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, extra));
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = o.castShadow = true; g.add(o); return o; };
  const b = (w, h, d, x, y, z, m) => add(new T.BoxGeometry(w, h, d), m, x, y, z);

  // tatami: straw mats with dark cloth borders, laid in the usual pattern
  const tatami = tex(512, 512, (c, w, h) => { c.fillStyle = '#b9a86a'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { c.fillStyle = y % 6 ? 'rgba(90,80,40,.18)' : 'rgba(255,250,200,.12)'; c.fillRect(0, y, w, 1.5); }
    c.strokeStyle = '#2a2a22'; c.lineWidth = 10; [[0, 0, 256, 512], [256, 0, 256, 256], [256, 256, 256, 256]].forEach(r => c.strokeRect(...r)); });
  const floor = add(new T.PlaneGeometry(RW, RD), M('#ffffff', { map: tatami }), 0, FY, 0); floor.rotation.x = -Math.PI / 2;
  b(RW + .3, FY, RD + .3, 0, FY / 2 - .01, 0, M('#3a2a1e'));
  // dark ground all round, so the cut-away floats in the night
  const under = add(new T.PlaneGeometry(60, 60), M('#0a0d16', { roughness: 1 }), 0, 0, 0); under.rotation.x = -Math.PI / 2; under.receiveShadow = false;

  // walls: dark plank skirting, warm plaster above, timber posts; the front wall stays low so you can see in
  const plaster = M('#b8a888'), plank = M('#4a3324'), timber = M('#2a1c13');
  const WH = 2.3;
  const wall = (w, x, z, ry, h = WH) => { const p = new T.Group(); p.position.set(x, FY, z); p.rotation.y = ry; g.add(p);
    const lo = new T.Mesh(new T.BoxGeometry(w, Math.min(h, .9), .1), plank); lo.position.y = Math.min(h, .9) / 2; p.add(lo);
    if (h > .9) { const hi = new T.Mesh(new T.BoxGeometry(w, h - .9, .1), plaster); hi.position.y = .9 + (h - .9) / 2; p.add(hi); }
    p.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); return p; };
  wall(RW, 0, -RD / 2, 0); wall(RD, -RW / 2, 0, Math.PI / 2); wall(RD, RW / 2, 0, Math.PI / 2);
  wall(1.4, -1.2, RD / 2, 0, .5); wall(1.4, 1.2, RD / 2, 0, .5);
  [[-RW / 2, -RD / 2], [RW / 2, -RD / 2], [-RW / 2, RD / 2], [RW / 2, RD / 2], [-.5, RD / 2], [.5, RD / 2]].forEach(([x, z]) => b(.14, WH, .14, x, FY + WH / 2, z, timber));
  b(RW + .1, .12, .14, 0, FY + WH, -RD / 2, timber); [-1, 1].forEach(s => b(.14, .12, RD + .1, s * RW / 2, FY + WH, 0, timber));
  // paper windows on the side walls, lit by the moon outside
  const paper = M('#cfe0ff', { emissive: '#5a78b0', emissiveIntensity: .22, roughness: 1 });
  [-1, 1].forEach(s => { b(.04, .8, 1.3, s * (RW / 2 - .07), FY + 1.5, 0, paper);
    for (let k = 0; k < 4; k++) b(.05, .8, .025, s * (RW / 2 - .09), FY + 1.5, -.65 + k * .433, timber); for (let k = 0; k < 3; k++) b(.05, .025, 1.3, s * (RW / 2 - .09), FY + 1.1 + k * .4, 0, timber); });
  // the doorway, with a noren curtain
  b(1.1, .08, .16, 0, FY + 2.05, RD / 2, timber);
  [-1, 0, 1].forEach(k => { const n = b(.34, .42, .02, k * .35, FY + 1.82, RD / 2 + .02, M('#2f4a7a')); n.castShadow = false; });

  // futon on the floor, a storage chest (tansu), a low table and a paper lamp (andon)
  const [fx, fz] = SPOTS.futon;
  b(1.0, .12, 2.0, fx, FY + .06, fz, M('#e9e2d2')); b(.98, .1, 1.4, fx, FY + .16, fz + .28, M('#8a2f3c')); b(.55, .1, .3, fx, FY + .17, fz - .78, M('#efe9dc'));
  const [cx, cz] = SPOTS.chest; const tansu = M('#6b4024');
  b(.9, .85, .5, cx, FY + .43, cz, tansu); for (let k = 0; k < 3; k++) { b(.86, .02, .02, cx, FY + .2 + k * .25, cz + .26, timber); b(.12, .03, .03, cx, FY + .3 + k * .25 - .1, cz + .27, M('#b08a40', { metalness: .6, roughness: .4 })); }
  b(.9, .05, .6, .55, FY + .32, .35, M('#5a3e28')); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([s, t]) => b(.06, .3, .06, .55 + s * .38, FY + .15, .35 + t * .24, M('#4a3324')));
  const andon = M('#fff1d6', { emissive: '#ffb050', emissiveIntensity: .8 }); b(.26, .5, .26, 1.45, FY + .45, 1.2, andon); b(.32, .06, .32, 1.45, FY + .03, 1.2, timber); b(.3, .03, .3, 1.45, FY + .72, 1.2, timber);
  const lamp = new T.PointLight('#ffb466', .75, 6, 1.8); lamp.position.set(RX + 1.45, FY + .9, RZ + 1.2); S.add(lamp);
  const fill = new T.PointLight('#ffd9b0', .18, 7, 1.8); fill.position.set(RX, FY + 2.6, RZ); S.add(fill);

  // the signed land deed, framed on the back wall
  const deedTex = new T.CanvasTexture(deedCanvas);
  const [dx, dz] = SPOTS.deed;
  b(1.02, .74, .04, dx, FY + 1.55, -RD / 2 + .08, timber);
  add(new T.PlaneGeometry(.92, .64), new T.MeshStandardMaterial({ map: deedTex, roughness: .9, emissive: '#ffffff', emissiveMap: deedTex, emissiveIntensity: .06 }), dx, FY + 1.55, -RD / 2 + .105);

  // where you can stand, in world coordinates
  const inRoom = (x, z) => Math.abs(x - RX) < 30 && Math.abs(z - RZ) < 30;
  const blocks = [[cx, cz, .5], [.55, .35, .45], [1.45, 1.2, .2]];
  let placed = [], placedKey = '';
  const solid = () => blocks.concat(placed.filter(p => FURNITURE[p.item].r > 0).map(p => [p.x, p.z, FURNITURE[p.item].r]));
  const ok = (x, z) => { if (!inRoom(x, z)) return undefined; const lx = x - RX, lz = z - RZ;
    if (Math.abs(lx) > RW / 2 - .3 || Math.abs(lz) > RD / 2 - .3) return false; return !solid().some(([bx, bz, r]) => Math.hypot(lx - bx, lz - bz) < r + .2); };
  const floorY = (x, z) => inRoom(x, z) ? FY : null;

  // furniture you own and have placed: [{ id, item, x, z, rot }] in room coordinates
  const deco = new T.Group(); deco.position.y = FY; g.add(deco);
  function setPlaced(list) { const key = JSON.stringify(list); if (key === placedKey) return; placedKey = key; placed = list;
    deco.clear(); list.forEach(p => { const f = makeFurniture(T, p.item); f.position.set(p.x, 0, p.z); f.rotation.y = p.rot * Math.PI / 2; f.userData.id = p.id; deco.add(f); }); }
  // the see-through preview while you choose where something goes
  let ghost = null;
  function setGhost(item) { if (ghost) { g.remove(ghost); ghost = null; } if (!item) return null;
    ghost = makeFurniture(T, item); ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; o.castShadow = false; } }); ghost.position.y = FY; g.add(ghost); return ghost; }
  // can `item` stand at (lx, lz)? inside the room, clear of the futon, the fixed things and other furniture
  function canPlace(item, lx, lz) { const r = FURNITURE[item].r;
    if (Math.abs(lx) > 1.6 || Math.abs(lz) > 1.5 || Math.abs(lx) > RW / 2 - .15 - r || Math.abs(lz) > RD / 2 - .15 - r) return false;
    if (r > 0 && Math.abs(lx - fx) < .5 + r && Math.abs(lz - fz) < 1 + r) return false;
    if (Math.hypot(lx - SPOTS.door[0], lz - SPOTS.door[1]) < .5 + r) return false;
    return !solid().some(([bx, bz, br]) => Math.hypot(lx - bx, lz - bz) < br + r + .05); }
  // the placed piece nearest to (lx, lz), within reach
  function nearest(lx, lz) { let best = null, bd = .9; placed.forEach(p => { const d = Math.hypot(lx - p.x, lz - p.z); if (d < bd) { bd = d; best = p; } }); return best; }
  return { group: g, ok, floorY, inRoom, setPlaced, setGhost, canPlace, nearest, refreshDeed() { deedTex.needsUpdate = true; } };
}
