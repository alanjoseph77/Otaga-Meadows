// Inside your house: a real one-room Japanese home (a 10-mat washitsu) with a sunken entrance (genkan),
// a board ceiling with a beam, sliding shoji screens lit by the moon, painted fusuma doors, a tokonoma alcove
// with a hanging scroll and flowers, a futon, a tansu chest, a low table and paper lamps.
// It stands far from the village (x = 300) so it loads like its own small scene; the camera is inside it,
// behind you (clampCam keeps it within the walls), or at your eyes.
// Furniture you buy at the home goods shop is placed here (setPlaced), with a see-through ghost while you choose a spot.
import { makeFurniture } from './furniture.js';
import { FURNITURE } from '../game/catalog.js';
export const RX = 300, RZ = 0, FY = .5, RW = 4.5, RD = 3.6;
export const WH = 2.4;                     // ceiling height
const GW = 1.8, GD = 1.0, GDROP = .3;      // the genkan: width, depth, how far below the mats
export const SPOTS = {                     // things you can use, in room coordinates (x, z from the room centre)
  door: [0, RD / 2 + .55], futon: [-1.55, -.45], chest: [1.5, 1.15], deed: [-.4, -RD / 2 + .4],
};
// where furniture may stand (the server checks the same box: see `place` in actions.js)
export const PLACE = { x: 2.0, z: 1.6 };

export function buildRoom(deedCanvas) {
  const T = window.__THREE, S = window.__scene;
  const g = new T.Group(); g.position.set(RX, 0, RZ); S.add(g);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const M = (c, extra) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, extra));
  const add = (geo, m, x, y, z, parent = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = o.castShadow = true; parent.add(o); return o; };
  const b = (w, h, d, x, y, z, m, parent) => add(new T.BoxGeometry(w, h, d), m, x, y, z, parent);
  const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => { const o = add(new T.PlaneGeometry(w, h), m, x, y, z); o.rotation.set(rx, ry, 0); return o; };
  // wood grain: a base colour with long wavy darker and lighter lines
  const grain = (base, dark, light, w = 256, h = 512, n = 90) => tex(w, h, (c) => { c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const x0 = rnd() * w, a = 2 + rnd() * 6, f = .01 + rnd() * .02, ph = rnd() * 6; c.strokeStyle = rnd() < .6 ? dark : light; c.globalAlpha = .12 + rnd() * .25; c.lineWidth = .6 + rnd() * 1.8;
      c.beginPath(); for (let y = 0; y <= h; y += 8) { const x = x0 + Math.sin(y * f + ph) * a; y ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.globalAlpha = 1; });
  const noise = (base, cols, n, w = 256, h = 256) => tex(w, h, (c) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.globalAlpha = .15 + rnd() * .3; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } c.globalAlpha = 1; }, [3, 3]);

  // ---------- materials ----------
  const timber = M('#ffffff', { map: grain('#3a281b', '#1e140c', '#5a4030'), roughness: .7 });           // posts, rails, frames
  const hinoki = M('#ffffff', { map: grain('#c9a26e', '#8a6a42', '#e2c08c'), roughness: .55 });          // the polished step and alcove board
  const cedar = M('#ffffff', { map: grain('#b48a5c', '#7a5634', '#d0a878', 512, 512, 160), roughness: .75 }); // ceiling boards
  const plaster = M('#ffffff', { map: noise('#c4b392', ['#a89878', '#d8c8a4', '#b8a684', '#8a7a5c'], 9000), roughness: .95 });  // juraku clay wall
  const darkPlaster = M('#ffffff', { map: noise('#8e7e62', ['#706048', '#a09070'], 6000), roughness: .95 });
  const stone = M('#ffffff', { map: tex(512, 512, (c, w, h) => { c.fillStyle = '#4a4844'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 128) for (let x = (y / 128 % 2) * 64; x < w + 128; x += 128) { c.fillStyle = `rgb(${88 + rnd() * 30 | 0},${86 + rnd() * 28 | 0},${80 + rnd() * 26 | 0})`; c.fillRect(x - 124, y + 4, 120, 120); }
    for (let i = 0; i < 9000; i++) { c.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.06)'; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [1, 1]), roughness: .9 });

  // ---------- the floor: 10 tatami mats with cloth borders, laid so no four corners meet ----------
  const straw = tex(256, 512, (c, w, h) => { c.fillStyle = '#c2b072'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { c.fillStyle = (y / 4) % 2 ? 'rgba(110,96,48,.22)' : 'rgba(255,248,200,.14)'; c.fillRect(0, y, w, 2); }
    for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(90,80,40,.12)'; c.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 2500; i++) { c.fillStyle = rnd() < .5 ? 'rgba(80,70,30,.1)' : 'rgba(255,255,220,.08)'; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1); } });
  const mat = M('#ffffff', { map: straw, roughness: .9 }), heri = M('#2a2c26', { roughness: .8 });
  const U = .9, x0 = -RW / 2, z0 = -RD / 2;
  // [x, z, w, d] in half-mat units (0.9 m), from the back-left corner
  [[0, 0, 2, 1], [2, 0, 2, 1], [4, 0, 1, 2], [0, 1, 1, 2], [1, 1, 2, 1], [3, 1, 1, 2], [1, 2, 2, 1], [4, 2, 1, 2], [0, 3, 2, 1], [2, 3, 2, 1]].forEach(([i, j, w, d]) => {
    const long = w > d, cx = x0 + (i + w / 2) * U, cz = z0 + (j + d / 2) * U, grp = new T.Group(); grp.position.set(cx, FY, cz); grp.rotation.y = long ? Math.PI / 2 : 0; g.add(grp);
    b(U - .012, .05, 2 * U - .012, 0, -.025, 0, mat, grp);
    [-1, 1].forEach(s => b(.035, .052, 2 * U - .012, s * (U / 2 - .024), -.024, 0, heri, grp)); });
  b(RW + .4, FY, RD, 0, FY / 2 - .06, 0, timber);
  const under = add(new T.PlaneGeometry(60, 60), M('#07090f', { roughness: 1 }), 0, 0, 0); under.rotation.x = -Math.PI / 2; under.receiveShadow = false;

  // ---------- walls: posts at the corners and every 1.8 m, a head rail (nageshi), clay plaster ----------
  const RAIL = 1.8;                                                    // top of the sliding doors
  const post = (x, z) => b(.12, WH, .12, x, FY + WH / 2, z, timber);
  [[-RW / 2, -RD / 2], [RW / 2, -RD / 2], [-RW / 2, RD / 2], [RW / 2, RD / 2], [-RW / 2, 0], [RW / 2, 0], [-GW / 2, RD / 2], [GW / 2, RD / 2]].forEach(([x, z]) => post(x, z));
  // head rail and ceiling rail round the room
  [[RW, 0, -RD / 2 + .05, 0], [RW, 0, RD / 2 - .05, 0], [RD, -RW / 2 + .05, 0, 1], [RD, RW / 2 - .05, 0, 1]].forEach(([len, x, z, turn]) => {
    b(turn ? .07 : len, .1, turn ? len : .07, x, FY + RAIL + .05, z, timber); b(turn ? .05 : len, .05, turn ? len : .05, x, FY + WH - .03, z, timber); });

  // left wall: four shoji panels, the moon glowing through the paper, a lattice transom above
  const shojiTex = tex(512, 256, (c, w, h) => { c.fillStyle = '#f4eedc'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = 'rgba(200,190,160,.12)'; c.fillRect(rnd() * w, rnd() * h, 2, 1); }
    c.fillStyle = '#5a4430'; for (let k = 0; k <= 4; k++) c.fillRect(k * w / 4 - 4, 0, 8, h); for (let k = 1; k < 4; k++) for (let x = 1; x < 3; x++) c.fillRect(k * w / 4 - w / 4 + x * w / 12 - 1.5, 0, 3, h);
    for (let y = 0; y <= h; y += h / 8) c.fillRect(0, y - 1.5, w, 3); c.fillRect(0, 0, w, 6); c.fillRect(0, h - 10, w, 10); });
  const shoji = M('#ffffff', { map: shojiTex, emissive: '#9fb4e0', emissiveMap: shojiTex, emissiveIntensity: .1, roughness: 1 });
  plane(RD - .14, RAIL, shoji, -RW / 2 + .04, FY + RAIL / 2, 0, Math.PI / 2);
  const ranma = M('#ffffff', { map: tex(512, 64, (c, w, h) => { c.fillStyle = '#e8e0c8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4a3828'; c.lineWidth = 4;
    for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 16, h); c.lineTo(x + 32, 0); c.stroke(); } }), emissive: '#8098c8', emissiveIntensity: .08, roughness: 1 });
  plane(RD - .14, WH - RAIL - .12, ranma, -RW / 2 + .04, FY + RAIL + .05 + (WH - RAIL - .12) / 2, 0, Math.PI / 2);
  b(.06, .04, RD, -RW / 2 + .06, FY + .02, 0, hinoki);                 // the floor track

  // right wall: four fusuma doors with a painted landscape (mountains in mist, a pine, gold clouds)
  const fusumaTex = tex(1024, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9dcbc'); gr.addColorStop(1, '#d8c69e'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { c.fillStyle = 'rgba(150,130,90,.08)'; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
    [[.62, 'rgba(90,96,100,.35)'], [.7, 'rgba(60,66,70,.5)'], [.8, 'rgba(40,44,46,.62)']].forEach(([base, col], k) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) c.lineTo(x, h * base - Math.abs(Math.sin(x * (.004 + k * .002) + k)) * h * (.28 - k * .06) - Math.sin(x * .02 + k * 3) * 8); c.lineTo(w, h); c.fill(); });
    c.fillStyle = 'rgba(214,170,70,.55)'; [[.05, .2, .45], [.5, .35, .4], [.2, .55, .5]].forEach(([x, y, l]) => { c.fillRect(x * w, y * h, l * w, 22); });
    c.strokeStyle = '#2a2018'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * .82, h); c.bezierCurveTo(w * .8, h * .7, w * .9, h * .55, w * .78, h * .3); c.stroke();
    c.lineWidth = 4; [[.79, .5, -1], [.85, .62, 1], [.8, .36, 1], [.83, .78, -1]].forEach(([x, y, s]) => { c.beginPath(); c.moveTo(w * x, h * y); c.lineTo(w * x + s * 90, h * y - 20); c.stroke();
      c.fillStyle = 'rgba(30,60,40,.85)'; for (let k = 0; k < 26; k++) { c.beginPath(); c.ellipse(w * x + s * (30 + rnd() * 70), h * y - 22 - rnd() * 26, 18 + rnd() * 12, 7, 0, 0, 7); c.fill(); } }); });
  const fusuma = M('#ffffff', { map: fusumaTex, roughness: .9 });
  plane(RD - .14, RAIL, fusuma, RW / 2 - .04, FY + RAIL / 2, 0, -Math.PI / 2);
  for (let k = 0; k <= 4; k++) b(.04, RAIL, .035, RW / 2 - .05, FY + RAIL / 2, -RD / 2 + .07 + k * (RD - .14) / 4, timber);
  const brass = M('#b08a40', { metalness: .7, roughness: .35 });
  [-1, 1].forEach(s => { const h = add(new T.CylinderGeometry(.035, .035, .015, 16), brass, RW / 2 - .05, FY + .85, s * .2 + (s < 0 ? -.68 : .68)); h.rotation.z = Math.PI / 2; });
  plane(RD - .14, WH - RAIL - .12, plaster, RW / 2 - .04, FY + RAIL + .05 + (WH - RAIL - .12) / 2, 0, -Math.PI / 2);

  // back wall: plaster with your land deed on the left; the tokonoma alcove on the right
  const TX0 = .45;                                                    // where the alcove starts
  plane(TX0 + RW / 2, WH, plaster, (-RW / 2 + TX0) / 2, FY + WH / 2, -RD / 2 + .04);
  b(TX0 + RW / 2, .08, .03, (-RW / 2 + TX0) / 2, FY + .04, -RD / 2 + .05, timber);   // skirting
  // tokonoma: a raised polished board, a natural post, a beam across the top, a darker wall with a scroll
  const TW = RW / 2 - TX0, TC = TX0 + TW / 2;
  b(TW, .14, .62, TC, FY + .07, -RD / 2 + .31, hinoki); b(TW, .05, .04, TC, FY + .12, -RD / 2 + .62, timber);
  plane(TW, WH, darkPlaster, TC, FY + WH / 2, -RD / 2 + .02);
  const tbash = add(new T.CylinderGeometry(.065, .075, WH, 12), M('#ffffff', { map: grain('#6a4a2e', '#3a2616', '#8a6440', 128, 512, 40), roughness: .6 }), TX0, FY + WH / 2, -RD / 2 + .62);
  b(TW, .12, .1, TC, FY + 1.95, -RD / 2 + .62, timber); plane(TW, WH - 2.01, plaster, TC, FY + 2.01 + (WH - 2.01) / 2, -RD / 2 + .62);
  const scrollTex = tex(256, 768, (c, w, h) => { c.fillStyle = '#26324a'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8984a'; c.fillRect(10, 90, w - 20, 4); c.fillRect(10, h - 110, w - 20, 4);
    c.fillStyle = '#efe6cf'; c.fillRect(26, 110, w - 52, h - 240); c.fillStyle = 'rgba(60,50,40,.18)'; c.beginPath(); c.arc(w * .6, 230, 54, 0, 7); c.fill();
    c.strokeStyle = '#1a1612'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(40, 470); c.bezierCurveTo(110, 420, 150, 360, 220, 330); c.stroke();
    c.fillStyle = '#c86a7a'; for (let k = 0; k < 14; k++) { c.beginPath(); c.arc(70 + rnd() * 140, 340 + rnd() * 120, 5 + rnd() * 4, 0, 7); c.fill(); }
    c.fillStyle = '#1a1612'; for (let k = 0; k < 5; k++) { c.fillRect(70, 520 + k * 22, 10 + rnd() * 18, 6); c.fillRect(92 + rnd() * 6, 516 + k * 22, 5, 14); }
    c.fillStyle = '#a8302a'; c.fillRect(150, 600, 20, 20); });
  plane(.55, 1.55, M('#ffffff', { map: scrollTex, roughness: .9 }), TC - .1, FY + 1.12, -RD / 2 + .045);
  add(new T.CylinderGeometry(.015, .015, .66, 8), timber, TC - .1, FY + .34, -RD / 2 + .06).rotation.z = Math.PI / 2;
  // flowers in a vase on the alcove board
  const vase = add(new T.CylinderGeometry(.06, .09, .26, 16), M('#3a4a5a', { roughness: .3 }), TC + .5, FY + .27, -RD / 2 + .3);
  const stem = M('#3a5a2a'), bloom = M('#e8a0b0', { roughness: .7 });
  for (let k = 0; k < 5; k++) { const a = k * 1.3, l = .3 + rnd() * .25, st = add(new T.CylinderGeometry(.006, .006, l, 5), stem, TC + .5 + Math.cos(a) * .05, FY + .4 + l / 2, -RD / 2 + .3 + Math.sin(a) * .04); st.rotation.z = Math.cos(a) * .3;
    add(new T.SphereGeometry(.035, 8, 6), bloom, TC + .5 + Math.cos(a) * .05 - Math.sin(st.rotation.z) * l / 2, FY + .4 + l, -RD / 2 + .3 + Math.sin(a) * .04); }

  // front wall: plaster with a small shoji window on each side of the entrance, a polished step up from the genkan
  [-1, 1].forEach(s => { const w = RW / 2 - GW / 2, cx = s * (GW / 2 + w / 2);
    plane(w, WH, plaster, cx, FY + WH / 2, RD / 2 - .04, Math.PI); b(w, .08, .03, cx, FY + .04, RD / 2 - .05, timber);
    plane(.9, .7, shoji, cx, FY + 1.25, RD / 2 - .05, Math.PI); b(1.0, .05, .06, cx, FY + .88, RD / 2 - .06, timber); b(1.0, .05, .06, cx, FY + 1.62, RD / 2 - .06, timber); });
  b(GW, .12, .1, 0, FY + RAIL + .06, RD / 2, timber); plane(GW, WH - RAIL - .12, plaster, 0, FY + RAIL + .12 + (WH - RAIL - .12) / 2, RD / 2 - .04, Math.PI);
  b(GW - .1, .14, .14, 0, FY - .07, RD / 2 + .02, hinoki);           // agari-kamachi, the step up
  // the genkan: stone floor a step down, plaster sides, a lattice sliding door, a shoe cupboard and sandals
  const gy = FY - GDROP;
  b(GW, .05, GD, 0, gy - .025, RD / 2 + GD / 2, stone).material.map.repeat.set(2, 1);
  b(GW + .3, gy, GD + .3, 0, gy / 2 - .06, RD / 2 + GD / 2, timber);
  [-1, 1].forEach(s => { plane(GD, WH + GDROP, plaster, s * (GW / 2 - .02), gy + (WH + GDROP) / 2, RD / 2 + GD / 2, -s * Math.PI / 2); });
  const lattice = tex(256, 512, (c, w, h) => { c.fillStyle = '#d8d6c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a281b'; for (let x = 0; x <= w; x += 21) c.fillRect(x - 4, 0, 8, h); c.fillRect(0, 0, w, 14); c.fillRect(0, h - 60, w, 60); c.fillRect(0, h * .45, w, 10); });
  plane(GW, RAIL + GDROP, M('#ffffff', { map: lattice, emissive: '#7088b8', emissiveMap: lattice, emissiveIntensity: .05, roughness: .8 }), 0, gy + (RAIL + GDROP) / 2, RD / 2 + GD - .02, Math.PI);
  plane(GW, WH - RAIL, plaster, 0, FY + RAIL + (WH - RAIL) / 2, RD / 2 + GD - .02, Math.PI);
  b(.36, .9, .9, GW / 2 - .2, gy + .45, RD / 2 + GD / 2 + .02, M('#ffffff', { map: grain('#5a3e28', '#2a1c13', '#7a5638') }));
  const geta = M('#8a6a4a'), strap = M('#8a2f3c');
  [[-.45, .0], [-.3, .05]].forEach(([x, dz]) => { b(.1, .03, .23, x, gy + .03, RD / 2 + .45 + dz, geta); b(.08, .015, .02, x, gy + .055, RD / 2 + .4 + dz, strap); });

  // the ceiling: cedar boards with thin battens, and a beam across the room
  const ceil = plane(RW, RD + GD, cedar, 0, FY + WH, GD / 2, 0, Math.PI / 2); ceil.castShadow = true;
  for (let x = -RW / 2 + .45; x < RW / 2; x += .45) b(.03, .03, RD + GD, x, FY + WH - .015, GD / 2, timber);
  b(RW, .13, .16, 0, FY + WH - .065, -.1, timber);
  // a paper lantern hanging from the beam, and the warm light it gives
  const paperLit = M('#fff3dc', { emissive: '#ffb25a', emissiveIntensity: .5, roughness: 1 });
  const LX = .25, LZ = .3, LY = FY + 2.06;   // over the low table
  const lantern = add(new T.SphereGeometry(.14, 20, 14), paperLit, LX, LY, LZ); lantern.scale.set(1, 1.15, 1); lantern.castShadow = false;
  b(.006, FY + WH - LY - .16, .006, LX, (FY + WH + LY + .16) / 2, LZ, timber);
  [-1, 1].forEach(s => b(.2, .025, .2, LX, LY + s * .16, LZ, timber));
  const pend = new T.PointLight('#ffbe78', .42, 8, 1.8); pend.position.set(RX + LX, LY - .2, RZ + LZ); S.add(pend);
  const moon = new T.PointLight('#9fb6ff', .18, 4, 2); moon.position.set(RX - RW / 2 + .5, FY + 1.2, RZ); S.add(moon);

  // ---------- fixed furniture: futon, tansu chest, low table with tea, cushions, a floor lamp ----------
  const [fx, fz] = SPOTS.futon;
  const kake = M('#ffffff', { map: tex(256, 512, (c, w, h) => { c.fillStyle = '#8a2f3c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(240,220,200,.55)'; c.lineWidth = 2;
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x + 16, y); c.lineTo(x + 32, y + 16); c.lineTo(x + 16, y + 32); c.lineTo(x, y + 16); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(x + 16, y); c.lineTo(x + 16, y + 32); c.stroke(); }
    c.fillStyle = '#efe6d0'; c.fillRect(0, 0, w, 40); }), roughness: .95 });
  const shiki = add(new T.BoxGeometry(1.0, .1, 2.0, 1, 1, 1), M('#ece5d4', { roughness: .95 }), fx, FY + .05, fz);
  const quilt = add(new T.BoxGeometry(.98, .1, 1.45), kake, fx, FY + .14, fz + .26);
  add(new T.CapsuleGeometry(.09, .3, 4, 10), M('#efe9dc', { roughness: .9 }), fx, FY + .17, fz - .78).rotation.z = Math.PI / 2;
  const [cx, cz] = SPOTS.chest, tansuTex = grain('#6b4024', '#3a2010', '#8a5a34');
  const tansu = new T.Group(); tansu.position.set(RW / 2 - .3, FY, cz); tansu.rotation.y = -Math.PI / 2; g.add(tansu);
  b(1.0, 1.1, .45, 0, .55, 0, M('#ffffff', { map: tansuTex }), tansu);
  for (let k = 0; k < 4; k++) { b(.94, .24, .02, 0, .16 + k * .26, .23, M('#ffffff', { map: tansuTex }), tansu); [-.28, .28].forEach(x => b(.1, .03, .03, x, .2 + k * .26, .25, brass, tansu)); }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([s, t]) => b(.04, .04, .04, s * .48, .02 + (t > 0 ? 1.06 : 0), .23, M('#2a2a2a', { metalness: .6 }), tansu));
  const table = add(new T.CylinderGeometry(.45, .45, .04, 32), M('#ffffff', { map: grain('#5a3a22', '#2a1a10', '#7a5234') , roughness: .4 }), .25, FY + .32, .3);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([s, t]) => b(.05, .3, .05, .25 + s * .26, FY + .15, .3 + t * .26, timber));
  const tea = M('#5a6a5a', { roughness: .3 }), cup = M('#e8e0d0', { roughness: .3 });
  add(new T.SphereGeometry(.07, 14, 10), tea, .2, FY + .4, .25).scale.set(1, .8, 1); add(new T.CylinderGeometry(.03, .025, .05, 12), cup, .4, FY + .37, .38); add(new T.CylinderGeometry(.03, .025, .05, 12), cup, .05, FY + .37, .45);
  const cushion = M('#4a5a7a', { roughness: .95 });
  [[.25, 1.0], [-.55, .3]].forEach(([x, z]) => { const z2 = add(new T.BoxGeometry(.52, .08, .55), cushion, x, FY + .04, z); });
  const andon = M('#fff1d6', { emissive: '#ffb050', emissiveIntensity: .6 });
  b(.26, .5, .26, -RW / 2 + .35, FY + .45, RD / 2 - .4, andon); b(.32, .06, .32, -RW / 2 + .35, FY + .03, RD / 2 - .4, timber); b(.3, .03, .3, -RW / 2 + .35, FY + .72, RD / 2 - .4, timber);
  const lamp = new T.PointLight('#ffb466', .3, 4, 2); lamp.position.set(RX - RW / 2 + .35, FY + .8, RZ + RD / 2 - .4); S.add(lamp);

  // the signed land deed, framed on the back wall
  const deedTex = new T.CanvasTexture(deedCanvas);
  const [dx] = SPOTS.deed;
  b(.86, .64, .04, dx, FY + 1.5, -RD / 2 + .08, timber);
  add(new T.PlaneGeometry(.78, .56), new T.MeshStandardMaterial({ map: deedTex, roughness: .9, emissive: '#ffffff', emissiveMap: deedTex, emissiveIntensity: 0 }), dx, FY + 1.5, -RD / 2 + .105);

  // ---------- where you can stand, in world coordinates ----------
  const inRoom = (x, z) => Math.abs(x - RX) < 30 && Math.abs(z - RZ) < 30;
  const rects = [[RW / 2 - .55, RW / 2, cz - .55, cz + .55], [TX0 - .1, RW / 2, -RD / 2, -RD / 2 + .7], [GW / 2 - .4, GW / 2, RD / 2, RD / 2 + GD]];   // tansu, alcove, shoe cupboard
  const circles = [[.25, .3, .5], [-RW / 2 + .35, RD / 2 - .4, .22]];                                    // table, lamp
  let placed = [], placedKey = '';
  const solid = () => circles.concat(placed.filter(p => FURNITURE[p.item].r > 0).map(p => [p.x, p.z, FURNITURE[p.item].r]));
  const inRect = (lx, lz, [a, b2, c, d], m = 0) => lx > a - m && lx < b2 + m && lz > c - m && lz < d + m;
  const walkable = (lx, lz) => (Math.abs(lx) < RW / 2 - .25 && Math.abs(lz) < RD / 2 - .25) || (Math.abs(lx) < GW / 2 - .25 && lz > RD / 2 - .3 && lz < RD / 2 + GD - .3);
  const ok = (x, z) => { if (!inRoom(x, z)) return undefined; const lx = x - RX, lz = z - RZ;
    if (!walkable(lx, lz) || rects.some(r => inRect(lx, lz, r, .2))) return false; return !solid().some(([bx, bz, r]) => Math.hypot(lx - bx, lz - bz) < r + .2); };
  const floorY = (x, z) => inRoom(x, z) ? (z - RZ > RD / 2 + .1 ? gy : FY) : null;
  // the camera stays inside the walls and under the ceiling
  // only into the genkan when you stand there too, and then low enough to pass under the door beam: [x, z, highest y]
  const clampCam = (x, z, meZ) => { const inG = meZ - RZ > RD / 2 - .1;
    let lx = Math.max(-RW / 2 + .2, Math.min(RW / 2 - .2, x - RX)), lz = Math.max(-RD / 2 + .25, Math.min(inG ? RD / 2 + GD - .2 : RD / 2 - .25, z - RZ));
    if (lz > RD / 2 - .25) lx = Math.max(-GW / 2 + .2, Math.min(GW / 2 - .2, lx));
    return [RX + lx, RZ + lz, lz > RD / 2 - .4 ? FY + RAIL - .2 : FY + WH - .42]; };

  // furniture you own and have placed: [{ id, item, x, z, rot }] in room coordinates
  const deco = new T.Group(); deco.position.y = FY; g.add(deco);
  function setPlaced(list) { const key = JSON.stringify(list); if (key === placedKey) return; placedKey = key; placed = list;
    deco.clear(); list.forEach(p => { const f = makeFurniture(T, p.item); f.position.set(p.x, 0, p.z); f.rotation.y = p.rot * Math.PI / 2; f.userData.id = p.id; deco.add(f); }); }
  // the see-through preview while you choose where something goes
  let ghost = null;
  function setGhost(item) { if (ghost) { g.remove(ghost); ghost = null; } if (!item) return null;
    ghost = makeFurniture(T, item); ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; o.castShadow = false; } }); ghost.position.y = FY; g.add(ghost); return ghost; }
  // can `item` stand at (lx, lz)? on the mats, clear of the futon, the alcove, the way in and other things
  function canPlace(item, lx, lz) { const r = FURNITURE[item].r;
    if (Math.abs(lx) > PLACE.x || Math.abs(lz) > PLACE.z || Math.abs(lx) > RW / 2 - .12 - r || Math.abs(lz) > RD / 2 - .12 - r) return false;
    if (r > 0 && Math.abs(lx - fx) < .5 + r && Math.abs(lz - fz) < 1 + r) return false;
    if (Math.abs(lx) < GW / 2 && lz > RD / 2 - .7 - r) return false;
    if (rects.some(rc => inRect(lx, lz, rc, r))) return false;
    return !solid().some(([bx, bz, br]) => Math.hypot(lx - bx, lz - bz) < br + r + .05); }
  // the placed piece nearest to (lx, lz), within reach
  function nearest(lx, lz) { let best = null, bd = .9; placed.forEach(p => { const d = Math.hypot(lx - p.x, lz - p.z); if (d < bd) { bd = d; best = p; } }); return best; }
  return { group: g, ok, floorY, inRoom, clampCam, setPlaced, setGhost, canPlace, nearest, refreshDeed() { deedTex.needsUpdate = true; } };
}
