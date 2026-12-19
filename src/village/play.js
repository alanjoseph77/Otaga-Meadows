// Test build of the first-day flow: sign the land deed, get the 16 x 14 m plot, walk as a visible character
// (camera behind, or first person), plant and harvest, and step inside the hut.
// Saved only in this browser (localStorage); the real game saves on the server (docs/plan.md).
import * as THREE from 'three';
import { startGarden } from '../engine/startVillage.js';
import { buildShowcase } from './showcase.js';
import { HOMES } from './homes.js';
import { buildMyPlot, BEDS, CROPS, ENTRY, FZ } from './myplot.js';
import { buildRoom, RX, RZ, FY, RD, SPOTS } from './room.js';
import { makeAvatar, LOOKS, DEFAULT_LOOK } from './avatar.js';
import { drawDeed, RULES, PLOT } from './deed.js';

const $ = id => document.getElementById(id);
const KEY = 'otaga-meadows-test-1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
let save = load();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const today = () => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

// ---------- the world ----------
const host = $('world');
const g = startGarden(host, { name: '', noteCount: 0, adaptive: true, on: {}, show: { on: false }, house: { on: false }, screen: { on: false } });
buildShowcase(HOMES);
const plot = buildMyPlot(save ? save.name : '');
const deedCanvas = drawDeed(document.createElement('canvas'), save ? { name: save.name, date: save.date, signed: true } : {});
const room = buildRoom(deedCanvas);
const T = window.__THREE, me = window.__me;
const avatar = makeAvatar(T, save ? save.look : DEFAULT_LOOK); avatar.group.visible = false; window.__scene.add(avatar.group);
window.__ok = (x, z) => room.ok(x, z);
window.__floor = (x, z) => room.floorY(x, z);
window.g = g;

let started = false, indoors = false, view = (save && save.view) || 'behind', face = 0, action = null;
const camP = new T.Vector3(), camT = new T.Vector3(), tmp = new T.Vector3();

// ---------- each frame: the character, the camera, the beds, what you can use ----------
window.__onFrame = (dt, m, speed, camera) => {
  if (!started) return;
  avatar.group.position.set(m.x, m.fy, m.z);
  if (speed > .25) { const want = Math.atan2(m.vx, m.vz); let d = want - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * (1 - Math.exp(-12 * dt)); }
  avatar.group.rotation.y = face; avatar.update(dt, speed);
  const k = 1 - Math.exp(-9 * dt);
  if (indoors) {
    // cut-away view from above the low front wall
    avatar.group.visible = true;
    tmp.set(RX + (m.x - RX) * .35, FY + 4.6, RZ + RD / 2 + 3.3 + (m.z - RZ) * .25); camP.lerp(tmp, k);
    tmp.set(m.x, FY + .8, m.z - .3); camT.lerp(tmp, k); camera.position.copy(camP); camera.lookAt(camT);
  } else if (view === 'behind') {
    avatar.group.visible = true;
    const D = 3.9, ph = THREE.MathUtils.clamp(.3 - m.pitch * .9, -.05, 1.15), bx = Math.sin(m.yaw), bz = Math.cos(m.yaw);
    tmp.set(m.x + bx * Math.cos(ph) * D, m.fy + 1.5 + Math.sin(ph) * D, m.z + bz * Math.cos(ph) * D);
    tmp.y = Math.max(tmp.y, window.__height(tmp.x, tmp.z) + .45); camP.lerp(tmp, k);
    camT.lerp(tmp.set(m.x, m.fy + 1.45, m.z), k); camera.position.copy(camP); camera.lookAt(camT);
  } else avatar.group.visible = false;   // first person: the engine's own eye camera
  updateBeds(); findAction(m);
};

// ---------- farming (test speed) ----------
function bedState(i) { const b = save && save.beds[i]; if (!b) return { stage: -1 }; const c = CROPS[BEDS[i].crop], f = (Date.now() - b.at) / (c.grow * 1000);
  return { stage: f >= 1 ? 2 : f >= .5 ? 1 : 0, left: Math.max(0, Math.ceil(c.grow * (1 - f))) }; }
const shown = [];
function updateBeds() { plot.beds.forEach((bd, i) => { const st = bedState(i).stage; if (shown[i] !== st) { shown[i] = st; bd.show(st); } }); }
function useBed(i) { const st = bedState(i), c = CROPS[BEDS[i].crop];
  if (st.stage === -1) { if (save.coins < c.seed) return toast(`You need ${c.seed} coins for ${c.name.toLowerCase()} seeds.`); save.coins -= c.seed; save.beds[i] = { at: Date.now() }; toast(`Planted ${c.name.toLowerCase()}. Ready in ${c.grow} seconds.`); }
  else if (st.stage === 2) { save.coins += c.sell; save.beds[i] = null; save.bag[BEDS[i].crop] = (save.bag[BEDS[i].crop] || 0) + 8; toast(`Harvested ${c.name.toLowerCase()} and sold it at the village shop: +${c.sell} coins.`); }
  store(); hud(); }

// ---------- what you can use from where you stand ----------
function findAction(m) {
  let a = null;
  if (indoors) { const lx = m.x - RX, lz = m.z - RZ, near = ([x, z], r) => Math.hypot(lx - x, lz - z) < r;
    if (near(SPOTS.door, .9)) a = { text: 'Go outside', run: goOut };
    else if (near(SPOTS.futon, 1.1)) a = { text: 'Rest until morning', run: rest };
    else if (near(SPOTS.chest, 1.0)) a = { text: 'Open the storage chest', run: chest };
    else if (lz < -RD / 2 + 1.1 && Math.abs(lx) < .9) a = { text: 'Read your land deed', run: showDeed };
  } else { const [lx, lz] = plot.local(m.x, m.z);
    if (Math.hypot(lx - ENTRY[0], lz - ENTRY[1]) < 1.3) a = { text: 'Go inside your hut', run: goIn };
    else { let best = -1, bd = .8; BEDS.forEach((b, i) => { const d = Math.hypot(Math.max(0, Math.abs(lx - b.x) - b.w / 2), Math.max(0, Math.abs(lz - b.z) - b.d / 2)); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { const st = bedState(best), c = CROPS[BEDS[best].crop];
        a = st.stage === -1 ? { text: `Plant ${c.name.toLowerCase()} · ${c.seed} coins`, run: () => useBed(best) }
          : st.stage === 2 ? { text: `Harvest ${c.name.toLowerCase()} · +${c.sell} coins`, run: () => useBed(best) }
          : { text: `${c.name} growing · ready in ${st.left}s`, run: null }; } } }
  const key = a ? a.text : '';
  if (key !== (action ? action.text : '')) { $('act').style.display = a ? 'flex' : 'none'; $('act-text').innerHTML = a ? (a.run ? '<kbd>E</kbd>' : '') + a.text : ''; $('act-btn').style.display = a && a.run ? '' : 'none'; }
  action = a;
}
function doAction() { if (started && action && action.run) action.run(); }

function goIn() { indoors = true; g.place(RX + SPOTS.door[0], RZ + SPOTS.door[1] - .25, 0, 0); camP.set(RX, FY + 4.6, RZ + RD / 2 + 3.3); camT.set(RX, FY + .8, RZ); toast('Your hut. Walk to the futon, the chest or the deed and press E.'); }
function goOut() { indoors = false; const w = plot.world(ENTRY[0], ENTRY[1] + .3); g.place(w[0], w[1], plot.ry + Math.PI, .05); snapCam(); }
function rest() { save.beds.forEach((b, i) => { if (b) b.at = Date.now() - CROPS[BEDS[i].crop].grow * 1000; }); store(); toast('You slept until morning. Everything you planted is ready.'); }
function chest() { const got = Object.entries(save.bag).filter(([, n]) => n).map(([k, n]) => `${n} ${CROPS[k].name.toLowerCase()}`);
  toast(got.length ? `Harvested so far: ${got.join(', ')}. Your bag will live in here (Phase 2).` : 'Empty for now. Your bag will live in here (Phase 2).'); }
function showDeed() { drawDeed(deedCanvas, { name: save.name, date: save.date, signed: true }); $('view-img').src = deedCanvas.toDataURL('image/png'); $('view').style.display = 'grid'; g.setPaused(true); }
$('view-close').onclick = () => { $('view').style.display = 'none'; g.setPaused(false); };
function snapCam() { camP.set(me.x + Math.sin(me.yaw) * 3.6, me.fy + 2.6, me.z + Math.cos(me.yaw) * 3.6); camT.set(me.x, me.fy + 1.45, me.z); }
function goToPlot() { indoors = false; const w = plot.world(0, FZ + 1.8); g.place(w[0], w[1], plot.ry, .05); face = plot.ry + Math.PI; snapCam(); }

let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => el.style.display = 'none', 4200); }
function hud() { $('coins').textContent = save.coins; $('who').textContent = save.name; $('b-view').textContent = view === 'behind' ? 'View: behind' : 'View: eyes'; }

addEventListener('keydown', e => { if (!started || e.target.closest('input')) return; if (e.code === 'KeyE') doAction(); if (e.code === 'KeyV') toggleView(); });
$('act-btn').onclick = e => { e.stopPropagation(); doAction(); };
function toggleView() { view = view === 'behind' ? 'eyes' : 'behind'; save.view = view; store(); hud(); if (view === 'behind') snapCam(); }
$('b-view').onclick = toggleView; $('b-home').onclick = goToPlot; $('b-deed').onclick = showDeed;
$('b-homes').onclick = () => $('homes').classList.toggle('open');
HOMES.forEach(h => { const b = document.createElement('button'); b.innerHTML = `<b>${h.label[0]}</b><span>${h.label[1]}</span>`;
  b.onclick = () => { $('homes').classList.remove('open'); indoors = false; const Q = window.__PLOTS[h.plot], s = Q.loc(.8, 9.8), t = Q.loc(0, -1); g.place(s[0], s[1], Math.atan2(-(t[0] - s[0]), -(t[1] - s[1])), .05); snapCam(); };
  $('homes').appendChild(b); });

// handy for checking the build from the browser console
window.__test = { goIn, goOut, goToPlot, useBed, toggleView, rest, get action() { return action && action.text; } };

// ---------- start: new deed, or carry on ----------
function begin() {
  started = true; $('start').style.display = 'none'; $('deed').style.display = 'none'; $('hud').style.display = 'block';
  avatar.setLook(save.look); avatar.setName(save.name); plot.setOwner(save.name);
  drawDeed(deedCanvas, { name: save.name, date: save.date, signed: true }); room.refreshDeed();
  hud(); goToPlot(); g.start(false);
  toast(`Welcome to your land, ${save.name}. Walk to a crop bed or the hut door and press E.`);
}
if (save) {
  $('st-title').textContent = `Welcome back, ${save.name}`; $('st-text').textContent = 'Your plot, crops and hut are as you left them.';
  $('st-buttons').innerHTML = '<button class="btn" id="cont">Continue</button><button class="ghost" id="over">Start over with a new deed</button>';
  $('cont').onclick = begin; $('over').onclick = () => { save = null; try { localStorage.removeItem(KEY); } catch (e) {} openDeed(); };
} else $('claim').onclick = openDeed;

// ---------- the deed card, with a live preview of your villager ----------
let look = Object.assign({}, DEFAULT_LOOK), pv = null;
function openDeed() {
  $('start').style.display = 'none'; $('deed').style.display = 'block';
  $('d-no').textContent = PLOT.no; $('d-land').textContent = `${PLOT.plot}, ${PLOT.district}`; $('d-size').textContent = PLOT.size; $('d-date').textContent = today();
  $('rules').innerHTML = RULES.map(r => `<li>${r}</li>`).join('');
  const swatch = (id, key, list, words) => { const el = $(id); el.innerHTML = list.map(v => `<button aria-pressed="${look[key] === v}" data-v="${v}" aria-label="${key} ${v}"${words ? '' : ` style="background:${v}"`}>${words ? v[0].toUpperCase() + v.slice(1) : ''}</button>`).join('');
    el.onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; look[key] = v; el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); pv.av.setLook(look); }; };
  swatch('o-robe', 'robe', LOOKS.robe); swatch('o-obi', 'obi', LOOKS.obi); swatch('o-hair', 'hair', LOOKS.hair, true); swatch('o-hairCol', 'hairCol', LOOKS.hairCol); swatch('o-hat', 'hat', LOOKS.hat, true);
  // preview: its own little renderer, gone once you sign
  const cv = $('preview'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(cv.clientWidth, cv.clientHeight, false);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, cv.clientWidth / cv.clientHeight, .1, 20); cam.position.set(0, 1.15, 4.2); cam.lookAt(0, .9, 0);
  sc.add(new THREE.HemisphereLight('#cfd8ff', '#3a2a40', 1.4)); const kl = new THREE.DirectionalLight('#ffe2c0', 1.6); kl.position.set(2, 3, 3); sc.add(kl);
  const av = makeAvatar(THREE, look); sc.add(av.group);
  pv = { r, av, on: true }; const loop = () => { if (!pv || !pv.on) return; av.group.rotation.y += .012; av.update(1 / 60, 0); r.render(sc, cam); requestAnimationFrame(loop); }; loop();
}
const canSign = () => { $('sign').disabled = !($('name').value.trim() && $('agree').checked); };
$('name').addEventListener('input', canSign); $('agree').addEventListener('change', canSign);
$('sign').onclick = () => {
  const name = $('name').value.trim().slice(0, 18); if (!name || !$('agree').checked) return;
  $('seal').textContent = name.charAt(0).toUpperCase(); $('seal').classList.add('on'); $('sign').disabled = true;
  save = { name, look: Object.assign({}, look), date: today(), signedAt: Date.now(), terms: 'draft-1', coins: 200, bag: {}, view: 'behind',
    beds: BEDS.map((b, i) => i === 0 ? { at: Date.now() - 1e7 } : i === 2 ? { at: Date.now() } : null) };
  store();
  setTimeout(() => { if (pv) { pv.on = false; pv.r.dispose(); pv = null; } begin(); }, 1100);
};

// ---------- phone joystick ----------
const pad = $('pad'), knob = pad.querySelector('i'); let pid = null;
function moveKnob(e) { const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; g.stick(x, y); }
pad.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); pid = e.pointerId; pad.setPointerCapture(pid); moveKnob(e); });
pad.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.stopPropagation(); moveKnob(e); } });
const up = e => { if (e.pointerId === pid) { pid = null; knob.style.transform = ''; g.stick(0, 0); } };
pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
