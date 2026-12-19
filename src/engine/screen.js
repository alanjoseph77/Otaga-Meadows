/*
 * The photo screen: a clearing beside the path with a big paper screen in a dark wooden frame,
 * gold folding panels either side, cushions to sit on, lanterns and a red-and-white festival curtain.
 * Walk up and the photos play one after another (up to ten), then a paper ball above the screen
 * splits open: confetti, a banner with their name, paper cranes lighting up, sparklers and a tune.
 */
import * as THREE from 'three';
import { drawArt } from './art';

const SHOW = 5.2, FADE = 1.1, KANJI = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Sans CJK JP",serif';

export function createScreen(K) {
  const { scene, M, merge, vmat, glow, rgb, haloTex, rng, LOW } = K, vec = (x, y, z) => new THREE.Vector3(x, y, z);
  const G = new THREE.Group(); G.position.set(K.at.x, 0, K.at.z); G.rotation.y = K.at.ry; scene.add(G); G.updateMatrixWorld(true);
  const q = rng(303), H = K.height, gy = H(K.at.x, K.at.z);
  const W = 4.4, HT = 2.75, SH = gy + .6, Y0 = SH + .55;          // stage top, picture area
  const L = [], gold = [], cloth = [], R = [];
  const wood = rgb(.36, .25, .16), plank = rgb(.5, .36, .23), lac = rgb(.06, .04, .035), red = rgb(.78, .16, .08), brass = rgb(.72, .52, .2), white = rgb(.92, .9, .86);
  const box = (list, w, h, d, x, y, z, c, ry) => list.push([new THREE.BoxGeometry(w, h, d), M(x, y, z, 0, ry || 0, 0), c]);
  const dz = 5.4, CC = ['#fff6e8', '#ffe2c2', '#ffffff', '#ffd8e2'], tmp = new THREE.Color();
  // the wooden stage with steps at the front, a red-and-white skirt round it
  for (let i = 0; i < 16; i++) box(L, .46, .08, 4.2, -3.6 + i * .48, SH - .04, -.3, rgb(plank.r * (.85 + q() * .3), plank.g * (.85 + q() * .3), plank.b * (.85 + q() * .3)));
  box(L, 7.8, .52, 4.3, 0, gy + .26, -.3, wood);
  for (let s = 0; s < 3; s++) box(L, 2.4, .2, .42, 0, gy + .1 + s * .2, 1.95 + (2 - s) * .4 - .4, plank);
  const stripes = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f2ece0' : '#c42a22'; g.fillRect(i * 32, 0, 32, 64); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t; })();
  [[-2.55, 1.86, 2.7, 0], [2.55, 1.86, 2.7, 0], [-3.92, -.3, 4.3, Math.PI / 2], [3.92, -.3, 4.3, Math.PI / 2]].forEach(([x, z, w, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, .5), new THREE.MeshStandardMaterial({ map: stripes, roughness: .9, side: THREE.DoubleSide })); m.position.set(x, gy + .26, z); m.rotation.y = ry; G.add(m); });
  // the screen stands at the back of the stage in a black frame
  box(L, W + .4, .16, .16, 0, Y0 + HT + .08, -1.9, lac); box(L, W + .4, .14, .16, 0, Y0 - .07, -1.9, lac);
  [-1, 1].forEach(s => box(L, .16, HT + .7, .16, s * (W / 2 + .12), SH + (HT + .7) / 2, -1.9, lac));
  // a great torii framing the stage
  const TX = 3.65, TH = 6.2;
  [-1, 1].forEach(s => { R.push([new THREE.CylinderGeometry(.26, .3, TH, 20), M(s * TX, gy + TH / 2, -.9), red]); L.push([new THREE.CylinderGeometry(.36, .38, .4, 20), M(s * TX, gy + .2, -.9), lac], [new THREE.CylinderGeometry(.3, .3, .18, 20), M(s * TX, gy + TH - .8, -.9), lac]); });
  R.push([new THREE.BoxGeometry(2 * TX + 1.1, .36, .38), M(0, gy + TH - 1.1, -.9), red], [new THREE.BoxGeometry(.32, .9, .26), M(0, gy + TH - .5, -.9), red]);
  for (let s = 0; s < 18; s++) { const x0 = -(TX + 1.5) + s * (2 * TX + 3) / 18, x1 = x0 + (2 * TX + 3) / 18, up = x => .42 * Math.pow(Math.abs(x) / (TX + 1.5), 2.4), t = Math.atan2(up(x1) - up(x0), x1 - x0);
    R.push([new THREE.BoxGeometry(x1 - x0 + .03, .32, .5), M((x0 + x1) / 2, gy + TH + (up(x0) + up(x1)) / 2, -.9, 0, 0, t), red]); L.push([new THREE.BoxGeometry(x1 - x0 + .03, .16, .58), M((x0 + x1) / 2, gy + TH + .24 + (up(x0) + up(x1)) / 2, -.9, 0, 0, t), lac]); }
  const plaque = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#1b130e'; g.fillRect(0, 0, 128, 192); g.strokeStyle = '#d4a24a'; g.lineWidth = 8; g.strokeRect(8, 8, 112, 176); g.fillStyle = '#e8c068'; g.font = `600 96px ${KANJI}`; g.textAlign = 'center'; g.fillText('祝', 64, 130); return new THREE.CanvasTexture(c); })();
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(.62, .92), glow(0xb0a898, { map: plaque })); pl.position.set(0, gy + TH - .5, -.75); G.add(pl);
  // stage lights along a bar under the crossbeam
  const bulbs = []; box(L, 2 * TX - .5, .08, .08, 0, gy + TH - 1.55, -.7, lac);
  for (let i = 0; i < 11; i++) { const x = -TX + .6 + i * (2 * TX - 1.2) / 10; L.push([new THREE.CylinderGeometry(.09, .12, .22, 10), M(x, gy + TH - 1.72, -.6, .5), lac]);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .8 })); h.scale.setScalar(.6); h.position.set(x, gy + TH - 1.8, -.48); G.add(h); bulbs.push(h); }
  const spot = new THREE.PointLight(0xffd0a0, .8, 14, 2); spot.position.set(0, gy + TH - 2, 1.5); G.add(spot);
  // tall pink banners with characters in white circles
  const nob = (chars) => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#e77fa0'; g.fillRect(0, 0, 128, 512); g.fillStyle = '#f4a8c0'; g.fillRect(0, 0, 128, 18);
    chars.forEach((ch, i) => { g.fillStyle = '#fff6f8'; g.beginPath(); g.arc(64, 96 + i * 150, 52, 0, 7); g.fill(); g.fillStyle = '#3a1f2a'; g.font = `600 64px ${KANJI}`; g.textAlign = 'center'; g.fillText(ch, 64, 118 + i * 150); }); return new THREE.CanvasTexture(c); };
  [[-5.4, ['祝', '福', '喜']], [5.4, ['夢', '愛', '笑']]].forEach(([x, chars]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 5.2), glow(0xc9bfc4, { map: nob(chars), side: THREE.DoubleSide })); m.position.set(x, gy + 3.1, -.4); G.add(m);
    L.push([new THREE.CylinderGeometry(.05, .06, 6, 8), M(x - .7, gy + 3, -.4), wood], [new THREE.BoxGeometry(1.4, .06, .06), M(x, gy + 5.75, -.4), wood]); });
  // strings of white paper lanterns from the torii out to poles either side, and across the front
  const poles = [[-7.2, 2.5], [7.2, 2.5], [-6.6, -2.2], [6.6, -2.2]];
  poles.forEach(p => { L.push([new THREE.CylinderGeometry(.07, .08, 4.6, 10), M(p[0], gy + 2.3, p[1]), wood]); gold.push([new THREE.SphereGeometry(.09, 12, 10), M(p[0], gy + 4.65, p[1]), brass]); });
  const runs = [[[-TX, gy + 4.6, -.9], [-7.2, gy + 4.3, 2.5]], [[TX, gy + 4.6, -.9], [7.2, gy + 4.3, 2.5]], [[-TX, gy + 4.2, -.9], [-6.6, gy + 4.3, -2.2]], [[TX, gy + 4.2, -.9], [6.6, gy + 4.3, -2.2]], [[-7.2, gy + 4.3, 2.5], [7.2, gy + 4.3, 2.5]]];
  const lampG = new THREE.SphereGeometry(.15, 14, 10); lampG.scale(1, 1.15, 1);
  const NC = LOW ? 40 : 60, cranes = new THREE.InstancedMesh(lampG, glow(0xffffff), NC), craneBase = [], cord = [];
  for (let i = 0; i < NC; i++) { const run = runs[i % runs.length], k = Math.floor(i / runs.length), per = Math.ceil(NC / runs.length), t = (k + .5) / per, A = run[0], B = run[1];
    const x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = A[1] + (B[1] - A[1]) * t - Math.sin(Math.PI * t) * .6 - .32;
    cranes.setMatrixAt(i, M(x, y, z, 0, 0, 0, .85 + (i % 3) * .2)); tmp.set(CC[i % CC.length]); craneBase.push([tmp.r, tmp.g, tmp.b]); cranes.setColorAt(i, tmp.clone().multiplyScalar(.38)); }
  runs.forEach(([A, B]) => { for (let k = 0; k < 10; k++) { const t0 = k / 10, t1 = (k + 1) / 10, P = t => vec(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(Math.PI * t) * .6, A[2] + (B[2] - A[2]) * t); cord.push(K.seg(P(t0), P(t1), .008, .008, lac, 4)); } });
  G.add(cranes);
  // the way in: a red torii on a wooden platform, tall black pillars painted with blossom, strings of white lanterns
  const lanterns = [], GZ = 8.4, GT = 2.25, GH = 5.4, PY = gy + .33, gcord = [];
  for (let i = 0; i < 10; i++) box(L, 6.2, .08, .25, 0, PY - .04, GZ - 1.12 + i * .25, rgb(plank.r * (.85 + q() * .3), plank.g * (.85 + q() * .3), plank.b * (.85 + q() * .3)));
  box(L, 6.4, .26, 2.6, 0, gy + .12, GZ, wood);
  [-1, 1].forEach(s => box(L, 2.6, .14, .45, 0, gy + .07, GZ + s * 1.5, plank));
  [-1, 1].forEach(s => { R.push([new THREE.CylinderGeometry(.24, .28, GH, 20), M(s * GT, PY + GH / 2, GZ), red]); L.push([new THREE.CylinderGeometry(.34, .36, .36, 20), M(s * GT, PY + .18, GZ), lac], [new THREE.CylinderGeometry(.28, .28, .16, 20), M(s * GT, PY + GH - .85, GZ), lac]); });
  R.push([new THREE.BoxGeometry(2 * GT + 1, .34, .36), M(0, PY + GH - 1.2, GZ), red], [new THREE.BoxGeometry(.3, .8, .24), M(0, PY + GH - .6, GZ), red]);
  for (let s = 0; s < 16; s++) { const x0 = -(GT + 1.35) + s * (2 * GT + 2.7) / 16, x1 = x0 + (2 * GT + 2.7) / 16, up = x => .4 * Math.pow(Math.abs(x) / (GT + 1.35), 2.4), t = Math.atan2(up(x1) - up(x0), x1 - x0), y = PY + GH + (up(x0) + up(x1)) / 2, xm = (x0 + x1) / 2;
    R.push([new THREE.BoxGeometry(x1 - x0 + .03, .3, .46), M(xm, y, GZ, 0, 0, t), red]); L.push([new THREE.BoxGeometry(x1 - x0 + .03, .08, .5), M(xm, y - .18, GZ, 0, 0, t), white], [new THREE.BoxGeometry(x1 - x0 + .03, .16, .54), M(xm, y + .22, GZ, 0, 0, t), lac]); }
  const gplq = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#e7cf9a'; g.fillRect(0, 0, 128, 200); g.strokeStyle = '#2a1a10'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 188); g.fillStyle = '#1d140e'; g.font = `600 74px ${KANJI}`; g.textAlign = 'center'; g.fillText('祝', 64, 90); g.fillText('祭', 64, 170); return new THREE.CanvasTexture(c); })();
  const gpl = new THREE.Mesh(new THREE.PlaneGeometry(.55, .86), glow(0xb8ae9e, { map: gplq, side: THREE.DoubleSide })); gpl.position.set(0, PY + GH - .6, GZ + .14); G.add(gpl);
  const pat = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#16110f'; g.fillRect(0, 0, 128, 512);
    for (let f = 0; f < 70; f++) { const px = q() * 128, py = q() * 380, r = 5 + q() * 9; g.fillStyle = ['#f2a6bd', '#f7e3e8', '#d9485f', '#e7b04a'][f % 4]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(px + Math.cos(k * 1.256) * r * .6, py + Math.sin(k * 1.256) * r * .6, r * .5, 0, 7); g.fill(); } }
    g.fillStyle = '#b3261c'; g.fillRect(0, 380, 128, 132); g.fillStyle = '#1a1210'; g.fillRect(0, 372, 128, 10); return new THREE.CanvasTexture(c); })();
  const pillarM = new THREE.MeshStandardMaterial({ map: pat, roughness: .5 });
  const GP = 4.5;
  [-1, 1].forEach(s => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, 6.2, 16), pillarM); o.position.set(s * GP, gy + 3.1, GZ + .2); o.castShadow = true; G.add(o); L.push([new THREE.CylinderGeometry(.26, .26, .18, 16), M(s * GP, gy + 6.25, GZ + .2), lac]); });
  const lt = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#d9c9a8'); gr.addColorStop(.5, '#fff8ea'); gr.addColorStop(1, '#d9c9a8'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(120,90,60,.35)'; for (let y = 6; y < 128; y += 9) g.fillRect(0, y, 64, 2); g.fillStyle = '#2a1c14'; g.fillRect(0, 0, 64, 7); g.fillRect(0, 121, 64, 7); return new THREE.CanvasTexture(c); })();
  const gruns = [], glan = [];
  [-1, 1].forEach(s => { const top = vec(s * GP, gy + 5.6, GZ + .2); gruns.push([top, vec(s * GT, PY + GH - 1.05, GZ), .5, 4], [top, vec(s * 7.2, gy + 4.3, 2.5), .7, 5]); });
  gruns.push([vec(-GT, PY + GH - 1.05, GZ), vec(GT, PY + GH - 1.05, GZ), .55, 5]);
  gruns.forEach(([A, B, sag, n]) => { const P = t => vec(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t - Math.sin(Math.PI * t) * sag, A.z + (B.z - A.z) * t);
    for (let k = 0; k < 12; k++) gcord.push(K.seg(P(k / 12), P((k + 1) / 12), .008, .008, lac, 4));
    for (let k = 0; k < n; k++) { const c = P((k + .5) / n); glan.push([c.x, c.y - .32, c.z, k % 2 && n > 4 ? 1.3 : 1]); } });
  const glg = new THREE.SphereGeometry(.2, 16, 12); glg.scale(1, 1.12, 1);
  const glanM = new THREE.InstancedMesh(glg, glow(0xffffff, { map: lt }), glan.length), tass = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .03, .22, 6), glow(0xe7b04a), glan.length);
  glan.forEach(([x, y, z, k], i) => { glanM.setMatrixAt(i, M(x, y, z, 0, 0, 0, k)); glanM.setColorAt(i, tmp.setRGB(.5, .48, .44)); tass.setMatrixAt(i, M(x, y - .32 * k, z, 0, 0, 0, k)); });
  G.add(glanM, tass);
  // big lanterns hanging off the painted pillars
  [-1, 1].forEach(s => [[-.75, 4.2], [-.75, 3.1], [.8, 3.6]].forEach(([o, y]) => { const x = s * (GP + o);
    L.push([new THREE.BoxGeometry(Math.abs(o) + .05, .04, .04), M(s * GP + o / 2 * s, gy + y + .5, GZ + .2), lac]);
    const m = new THREE.Mesh(glg, glow(0xffffff, { map: lt })); m.scale.setScalar(1.6); m.position.set(x, gy + y, GZ + .2); G.add(m);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xfff0d0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .5 })); h.scale.setScalar(1.4); h.position.copy(m.position); G.add(h); lanterns.push([m, h]); }));
  // festival stalls either side, with striped awnings and red lanterns
  [[-7.6, 6], [7.6, 6]].forEach(([x, z], n) => { const ry = n ? -.5 : .5;
    box(L, 2.4, .9, 1, x, gy + .45, z, wood, ry); box(cloth, 2.5, .06, 1.6, x, gy + 2.2, z + .2, white, ry);
    [-1.1, 1.1].forEach(o => [-.4, .9].forEach(zz => L.push([new THREE.BoxGeometry(.07, 2.2, .07), M(x + o * Math.cos(ry) + zz * Math.sin(ry), gy + 1.1, z - o * Math.sin(ry) + zz * Math.cos(ry)), wood])));
    for (let k = 0; k < 4; k++) { const o = -.9 + k * .6, m = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), glow(0xe0583a)); m.scale.y = 1.2; m.position.set(x + o * Math.cos(ry) + 1 * Math.sin(ry), gy + 1.9, z - o * Math.sin(ry) + 1 * Math.cos(ry)); G.add(m); }
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xff7a50, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .35 })); h.scale.setScalar(3.4); h.position.set(x, gy + 1.9, z + .6); G.add(h); });
  // flowers in tall vases at the front corners of the stage
  [-2.9, 2.9].forEach(x => { L.push([new THREE.CylinderGeometry(.16, .12, .5, 12), M(x, SH + .25, 1.3), rgb(.2, .25, .45)]); for (let k = 0; k < 14; k++) cloth.push([new THREE.SphereGeometry(.09, 8, 6), M(x + (q() - .5) * .45, SH + .6 + q() * .35, 1.3 + (q() - .5) * .45), [rgb(.95, .55, .7), rgb(1, .8, .3), rgb(.95, .95, .9)][k % 3]]); });
  // the paper balls hang from the crossbeam, beside the screen
  const ballY = gy + TH - 2.35, halves = [];
  const ballTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8c35a' : '#d23a2c'; g.fillRect(i * 32, 0, 32, 128); } return new THREE.CanvasTexture(c); })();
  const BX = W / 2 + .62, banners = [];
  [-BX, BX].forEach(bx => [-1, 1].forEach(s => {
    const pivot = new THREE.Group(); pivot.position.set(bx, ballY + .45, -.9); G.add(pivot);
    const m = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 16, s < 0 ? 0 : Math.PI, Math.PI), new THREE.MeshStandardMaterial({ map: ballTex, roughness: .6, side: THREE.DoubleSide })); m.rotation.z = Math.PI / 2; m.position.y = -.4; pivot.add(m); halves.push([pivot, s]);
  }));
  [-BX, BX].forEach(bx => L.push([new THREE.CylinderGeometry(.01, .01, gy + TH - 1.1 - ballY - .45, 4), M(bx, (gy + TH - 1.1 + ballY + .45) / 2, -.9), lac]));
  const bannerCanvas = document.createElement('canvas'); bannerCanvas.width = 256; bannerCanvas.height = 1024;
  const bannerTex = new THREE.CanvasTexture(bannerCanvas), bannerGeo = new THREE.PlaneGeometry(.62, 2.3); bannerGeo.translate(0, -1.15, 0);
  [-BX, BX].forEach(bx => { const b = new THREE.Mesh(bannerGeo, glow(0xb4aca2, { map: bannerTex, side: THREE.DoubleSide, transparent: true })); b.position.set(bx, ballY - .05, -.85); b.scale.y = .001; b.visible = false; G.add(b); banners.push(b); });
  const SZ = -1.82;     // the picture sits just in front of the frame
  // the screen itself: two layers that cross-fade, and a caption beneath
  const screenBack = new THREE.Mesh(new THREE.PlaneGeometry(W, HT), glow(0x1a1512)); screenBack.position.set(0, Y0 + HT / 2, SZ - .01); G.add(screenBack);
  const layers = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, HT), new THREE.MeshBasicMaterial({ color: 0xbdb6ad, transparent: true, opacity: 0, depthWrite: false })); m.position.set(0, Y0 + HT / 2, SZ + i * .005); m.renderOrder = 2 + i; G.add(m); return m; });
  const capCanvas = document.createElement('canvas'); capCanvas.width = 1024; capCanvas.height = 96;
  const capTex = new THREE.CanvasTexture(capCanvas), cap = new THREE.Mesh(new THREE.PlaneGeometry(W, W * 96 / 1024), new THREE.MeshBasicMaterial({ map: capTex, transparent: true, opacity: 0, depthWrite: false })); cap.position.set(0, Y0 + .3, SZ + .02); cap.renderOrder = 5; G.add(cap);
  const solid = new THREE.Mesh(merge(L), vmat({ roughness: .5 })); solid.castShadow = solid.receiveShadow = true; G.add(solid);
  const torii = new THREE.Mesh(merge(R), vmat({ roughness: .35 })); torii.castShadow = true; G.add(torii, new THREE.Mesh(merge(gold), vmat({ roughness: .3, metalness: .7 })), new THREE.Mesh(merge(cloth), vmat({ roughness: 1 })), new THREE.Mesh(merge(cord.concat(gcord)), vmat()));
  // confetti and sparklers
  const NF = LOW ? 400 : 900, cf = new THREE.BufferGeometry(), cfp = new Float32Array(NF * 3), cfc = new Float32Array(NF * 3), cfv = new Float32Array(NF * 3);
  cf.setAttribute('position', new THREE.BufferAttribute(cfp, 3)); cf.setAttribute('color', new THREE.BufferAttribute(cfc, 3));
  for (let i = 0; i < NF; i++) { tmp.set(CC[i % CC.length]); cfc.set([tmp.r, tmp.g, tmp.b], i * 3); }
  const confetti = new THREE.Points(cf, new THREE.PointsMaterial({ size: .07, vertexColors: true, transparent: true, depthWrite: false })); confetti.visible = false; confetti.frustumCulled = false; G.add(confetti);
  const NS = LOW ? 120 : 260, sp = new THREE.BufferGeometry(), spp = new Float32Array(NS * 3), spv = new Float32Array(NS * 4);
  sp.setAttribute('position', new THREE.BufferAttribute(spp, 3));
  const sparks = new THREE.Points(sp, new THREE.PointsMaterial({ map: haloTex, color: 0xffd890, size: .16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sparks.visible = false; sparks.frustumCulled = false; G.add(sparks);

  // ---------- the show ----------
  const S = { on: false, pics: [], title: '', sub: '', name: '', t: -1, seen: false, away: true, done: 0, celebrate: -1, birthday: false };
  const tex = [];          // one texture per picture
  const VIEW = new THREE.Vector3(0, gy, dz + .4); G.localToWorld(VIEW);
  const FACE = new THREE.Vector3(0, Y0 + HT * .55, 0); G.localToWorld(FACE);
  function picTexture(i) {
    if (tex[i]) return tex[i];
    const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#efe6d6'; g.fillRect(0, 0, 640, 400); drawArt(g, S.pics[i].art || 0, 0, 0, 640, 400);
    return tex[i] = { t: new THREE.CanvasTexture(c), aspect: 1.6 };
  }
  function setPhoto(i, img) {
    if (!S.pics[i]) return;
    const t = new THREE.Texture(img); t.needsUpdate = true; t.anisotropy = 8; if (tex[i]) tex[i].t.dispose(); tex[i] = { t, aspect: img.width / img.height };
  }
  function caption(text) {
    const g = capCanvas.getContext('2d'); g.clearRect(0, 0, 1024, 96); if (!text) { capTex.needsUpdate = true; return; }
    g.font = 'italic 300 40px "Fraunces",Georgia,serif'; const w = Math.min(980, g.measureText(text).width + 60);
    g.fillStyle = 'rgba(10,8,14,.55)'; g.fillRect(512 - w / 2, 14, w, 66); g.fillStyle = '#fff3e4'; g.textAlign = 'center'; g.fillText(text, 512, 60, 950); capTex.needsUpdate = true;
  }
  function drawBanner() {
    const g = bannerCanvas.getContext('2d'); g.clearRect(0, 0, 256, 1024);
    g.fillStyle = '#f6eedf'; g.fillRect(14, 0, 228, 1010); g.fillStyle = '#b3261c'; g.fillRect(14, 0, 228, 26); g.fillRect(14, 984, 228, 26);
    g.fillStyle = '#1f2440'; g.textAlign = 'center';
    const jp = S.sub.split(''), size = Math.min(84, 820 / Math.max(1, jp.length));
    g.font = `600 ${size}px ${KANJI}`; jp.forEach((ch, i) => g.fillText(ch, 128, 90 + size + i * size * 1.05));
    bannerTex.needsUpdate = true;
  }
  function set(cfg) {
    S.on = !!(cfg && cfg.on); S.pics = (cfg && cfg.pics) || []; S.title = (cfg && cfg.title) || ''; S.sub = (cfg && cfg.sub) || ''; S.name = (cfg && cfg.name) || ''; S.birthday = !!(cfg && cfg.birthday);
    tex.forEach(x => x && x.t.dispose()); tex.length = 0; S.t = -1; S.seen = false; S.celebrate = -1; G.visible = S.on; reset(); drawBanner();
  }
  function reset() {
    layers.forEach(m => { m.material.opacity = 0; }); cap.material.opacity = 0; banners.forEach(b => { b.visible = false; b.scale.y = .001; }); confetti.visible = sparks.visible = false;
    halves.forEach(([p]) => { p.rotation.z = 0; }); for (let i = 0; i < NC; i++) { const c = craneBase[i]; cranes.setColorAt(i, tmp.setRGB(c[0] * .38, c[1] * .38, c[2] * .38)); } cranes.instanceColor.needsUpdate = true;
  }
  function show(layer, i, k) {
    const p = picTexture(i), m = layers[layer], a = W / HT, t = p.t; m.material.map = t; m.material.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const z = .86 - .1 * k;          // slowly zoom in
    if (p.aspect > a) { t.repeat.set(a / p.aspect * z, z); } else { t.repeat.set(z, p.aspect / a * z); }
    t.offset.set((1 - t.repeat.x) * (.5 + .35 * Math.sin(i * 2.1) * (k - .5)), (1 - t.repeat.y) * (.5 + .3 * Math.cos(i * 1.7) * (k - .5)));
  }
  function startCelebration(AU) {
    S.celebrate = 0; banners.forEach(b => { b.visible = true; }); confetti.visible = sparks.visible = true;
    for (let i = 0; i < NF; i++) { cfp.set([(i % 2 ? BX : -BX) + (Math.random() - .5) * .4, ballY - .1, -.9 + (Math.random() - .5) * .4], i * 3); const a = Math.random() * 6.283, s = .6 + Math.random() * 2.2; cfv.set([Math.cos(a) * s, Math.random() * 1.5, Math.sin(a) * s * .6 + .6], i * 3); }
    cf.attributes.position.needsUpdate = true;
    if (AU) {
      AU.hit('highpass', 2500, .5, .12, .25); AU.thump(220, 90, .12, .3);
      const C = 261.63, n = f => C * Math.pow(2, f / 12);
      const song = S.birthday ? [[7, 0], [7, .3], [9, .45], [7, .9], [12, 1.35], [11, 1.8], [7, 2.7], [7, 3], [9, 3.15], [7, 3.6], [14, 4.05], [12, 4.5]]
        : [[0, 0], [4, .25], [7, .5], [12, .75], [16, 1.1], [19, 1.5], [24, 1.9]];
      song.forEach(([f, d]) => AU.chime(n(f), .07, 1.8, .4 + d));
    }
  }
  function update(dt, T, me, AU, still) {
    if (!S.on) return null;
    const dx = me.x - VIEW.x, dz2 = me.z - VIEW.z, d = Math.hypot(dx, dz2), near = d < 6.2;
    if (d > 13) S.away = true;
    let ev = null;
    if (near && S.t < 0 && S.away) { S.t = 0; S.away = false; S.celebrate = -1; reset(); ev = 'start'; if (AU) AU.chime(523.25, .05, 2.4); }
    // lanterns dim while the pictures play, and glow brightly for the celebration
    const playing = S.t >= 0 && S.celebrate < 0, cel = S.celebrate >= 0;
    bulbs.forEach((h, i) => { const want = playing ? .25 : cel ? .9 + .3 * Math.sin(T * 5 + i) : .75; h.material.opacity += (want - h.material.opacity) * Math.min(1, dt * 2); }); spot.intensity = playing ? .35 : cel ? 1.2 : .8;
    lanterns.forEach(([m, h], i) => { const want = playing ? .25 : cel ? 1 + .25 * Math.sin(T * 6 + i) : .6; h.material.opacity += (want - h.material.opacity) * Math.min(1, dt * 2); m.material.color.setRGB(.62, .6, .55).multiplyScalar(.55 + .45 * Math.min(1, h.material.opacity)); });
    if (S.t >= 0 && S.celebrate < 0) {
      S.t += dt; const n = Math.max(1, S.pics.length), i = Math.floor(S.t / SHOW), k = (S.t % SHOW) / SHOW;
      if (!S.pics.length) { startCelebration(AU); return 'celebrate'; }
      if (i >= n) { layers.forEach(m => { m.material.opacity = Math.max(0, m.material.opacity - dt); }); cap.material.opacity = Math.max(0, cap.material.opacity - dt * 2); if (S.t > n * SHOW + .8) { startCelebration(AU); ev = 'celebrate'; } return ev; }
      const cur = i % 2, nxt = 1 - cur;
      show(cur, i, k); layers[cur].material.opacity = Math.min(1, (S.t - i * SHOW) / FADE + (i ? 0 : 0));
      layers[nxt].material.opacity = i ? Math.max(0, 1 - (S.t - i * SHOW) / FADE) : 0;
      if (Math.floor((S.t - dt) / SHOW) !== i || S.t <= dt) { caption(S.pics[i].caption || ''); if (AU && i) AU.chime(392 * Math.pow(2, (i % 5) * 2 / 12), .035, 2); }
      cap.material.opacity = Math.min(1, k * 4) * Math.min(1, (1 - k) * 6) * (S.pics[i].caption ? 1 : 0);
    }
    if (cel) {
      S.celebrate += dt; const c = S.celebrate;
      // the ball opens, the banner unrolls, the screen shows the name
      halves.forEach(([p, s]) => { p.rotation.z = -s * Math.min(1, c * 1.6) * 1.9; });
      banners.forEach(b => { b.scale.y = Math.max(.001, Math.min(1, (c - .2) * .9)); });
      if (c - dt <= .05) { titleCard(); layers[0].material.map = titleTex; layers[0].material.needsUpdate = true; titleTex.repeat.set(1, 1); titleTex.offset.set(0, 0); }
      layers[0].material.opacity = Math.min(1, c * .8); layers[1].material.opacity = Math.max(0, layers[1].material.opacity - dt);
      const pa = cf.attributes.position;
      for (let i = 0; i < NF; i++) { const o = i * 3; cfv[o + 1] -= 2.2 * dt; cfv[o] *= .985; cfv[o + 2] *= .985; cfp[o] += (cfv[o] + Math.sin(T * 3 + i) * .3) * dt; cfp[o + 1] = Math.max((Math.abs(cfp[o]) < 3.9 && cfp[o + 2] < 1.85 && cfp[o + 2] > -2.45 ? SH : gy) + .02, cfp[o + 1] + Math.max(cfv[o + 1], -1.1) * dt); cfp[o + 2] += cfv[o + 2] * dt; }
      pa.needsUpdate = true;
      for (let i = 0; i < NC; i++) { const b = craneBase[i], v = .38 + .3 * Math.min(1, c) * (.75 + .25 * Math.sin(T * 4 + i)); cranes.setColorAt(i, tmp.setRGB(b[0] * v, b[1] * v, b[2] * v)); } cranes.instanceColor.needsUpdate = true;
      // sparklers either side of the platform
      for (let i = 0; i < NS; i++) { const o = i * 4; spv[o + 3] -= dt; if (spv[o + 3] <= 0) { const s = i % 2 ? 1 : -1; spp.set([s * 3.2, SH + .5, 1.2], i * 3); spv.set([(Math.random() - .5) * 1.6, Math.random() * 1.4, (Math.random() - .5) * 1.6, .3 + Math.random() * .5], o); }
        spp[i * 3] += spv[o] * dt; spp[i * 3 + 1] += (spv[o + 1] -= 3 * dt) * dt; spp[i * 3 + 2] += spv[o + 2] * dt; }
      sp.attributes.position.needsUpdate = true; sparks.visible = c < 14;
      if (c > 14 && !S.seen) { S.seen = true; S.t = -1; ev = 'end'; }
    }
    return ev;
  }
  const titleCanvas = document.createElement('canvas'); titleCanvas.width = 1024; titleCanvas.height = 640; const titleTex = new THREE.CanvasTexture(titleCanvas);
  function titleCard() {
    const g = titleCanvas.getContext('2d'), gr = g.createRadialGradient(512, 320, 40, 512, 320, 620); gr.addColorStop(0, '#3a1530'); gr.addColorStop(1, '#120a1a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
    const r = rng(9); for (let i = 0; i < 140; i++) { g.fillStyle = ['#f2c14e', '#ef6f8a', '#7fc8f8', '#fff'][i % 4]; g.globalAlpha = .5 + r() * .5; g.beginPath(); g.arc(r() * 1024, r() * 640, 2 + r() * 5, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.textAlign = 'center'; g.fillStyle = '#ffe9b8'; g.font = 'italic 300 96px "Fraunces",Georgia,serif'; g.fillText(S.title, 512, 300, 960);
    if (S.name) { g.font = 'italic 400 120px "Fraunces",Georgia,serif'; g.fillStyle = '#ffffff'; g.fillText(S.name, 512, 440, 960); }
    g.font = `600 44px ${KANJI}`; g.fillStyle = '#f7b6cb'; g.fillText(S.sub, 512, 540); titleTex.needsUpdate = true;
  }
  return {
    state: S, set, setPhoto, update, view: VIEW, face: FACE,
    busy: (me) => S.on && S.t >= 0 && !S.seen && Math.hypot(me.x - VIEW.x, me.z - VIEW.z) < 7.5,
    blocked(x, z) { if (!S.on) return false; const p = G.worldToLocal(new THREE.Vector3(x, 0, z)), ax = Math.abs(p.x); return (ax < 4.1 && p.z > -2.7 && p.z < 1.75 && !(ax < 1.3 && p.z > 1.1)) || (ax > 4.9 && ax < 6 && Math.abs(p.z + .4) < .5) || (ax > 6.3 && ax < 9 && p.z > 4.8 && p.z < 7.2) || [[GT, GZ, .32], [GP, GZ + .2, .28], [7.2, 2.5, .25], [6.6, -2.2, .25]].some(c => Math.hypot(ax - c[0], p.z - c[1]) < c[2]); },
    floor(x, z) { if (!S.on) return null; const p = G.worldToLocal(new THREE.Vector3(x, 0, z)); if (Math.abs(p.x) > 3.1) return null; const d = Math.abs(p.z - GZ); return d < 1.3 ? PY : d < 1.72 ? Math.max(H(x, z), gy + .14) : null; },
    clear: (x, z, m) => Math.hypot(x - K.at.x, z - K.at.z) < 9 + (m || 0),
  };
}
