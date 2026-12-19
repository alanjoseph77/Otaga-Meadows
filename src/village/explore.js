import { startGarden } from '../engine/startVillage.js';
import { buildShowcase } from './showcase.js';
// Homes in level order along the walk. plot: which plot beside the path; z: where the house stands; w,d,acz: the gravel round it.
const HOMES = [
  { plot: 0, kind: 'hut', z: -1.6, w: 4.6, d: 5.3, acz: -.95, label: ['HOME 1', 'Small hut', 'Free · starter home'] },
  { plot: 1, kind: 'farm', z: -1.5, w: 8.2, d: 7.4, acz: -.55, bed: false, label: ['HOME 2', 'Farmhouse', '5,000 coins · Level 5'] },
  { plot: 2, kind: 'lantern', z: -1.6, w: 5.6, d: 5.8, acz: -.95, label: ['HOME 3', 'Lantern cottage', '8,000 coins · Level 7'] },
  { plot: 3, kind: 'machiya', z: -.4, w: 5.6, d: 8.3, acz: -.25, bed: false, label: ['HOME 4', 'Town house', '12,000 coins · Level 10'] },
  { plot: 4, kind: 'tea', z: -1.9, w: 5, d: 5.8, acz: -.85, label: ['HOME 5', 'Tea house', '20,000 coins · Level 15'] },
  { plot: 5, kind: 'veranda', z: -1.6, s: .78, w: 7.4, d: 7.9, acz: -.55, bed: false, label: ['HOME 6', 'Veranda house', '25,000 coins · Level 18'] },
  { plot: 6, kind: 'big', z: -1.4, s: .76, opt: { gateZ: 6.9 }, w: 8.8, d: 6.6, acz: -1.0, bed: false, label: ['HOME 7', 'Big house', '50,000 coins · 2 x 2 plots'] },
  { plot: 7, kind: 'pavilion', z: -1.5, s: .76, w: 8.2, d: 6.8, acz: -1.0, bed: false, top: true, label: ['HOME 8', 'Two-roof pavilion', '80,000 coins · Level 25'] },
  { plot: 8, kind: 'kura', z: -1.2, w: 3.6, d: 3.6, acz: -1.2, label: ['EXTRA', 'Storehouse', '3,000 coins · more bag space'] },
].map(h => Object.assign({ cam: [0, 2, 8], look: [0, 1, 0] }, h));

const host = document.getElementById('world');
const g = startGarden(host, { name: '', noteCount: 0, adaptive: true, on: {}, show: { on: false }, house: { on: false }, screen: { on: false } });
buildShowcase(HOMES);
window.g = g;

const P = window.__PLOTS;
function goTo(i) { const Q = P[HOMES[i].plot], s = Q.loc(.8, 9.8), t = Q.loc(0, -1);
  g.place(s[0], s[1], Math.atan2(-(t[0] - s[0]), -(t[1] - s[1])), .05); }
const list = document.getElementById('homes');
HOMES.forEach((h, i) => { const b = document.createElement('button'); b.innerHTML = `<b>${h.label[0]}</b><span>${h.label[1]}</span>`; b.onclick = e => { e.stopPropagation(); list.classList.remove('open'); goTo(i); if (!started) begin(); }; list.appendChild(b); });

let started = false; const card = document.getElementById('start');
function begin() { started = true; card.style.display = 'none'; document.getElementById('hud').style.display = 'flex'; g.start(false); }
document.getElementById('go').onclick = e => { e.stopPropagation(); goTo(0); begin(); };
document.getElementById('menu').onclick = e => { e.stopPropagation(); list.classList.toggle('open'); };

// on-screen joystick for phones
const pad = document.getElementById('pad'), knob = pad.querySelector('i'); let pid = null;
function moveKnob(e) { const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; g.stick(x, y); }
pad.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); pid = e.pointerId; pad.setPointerCapture(pid); moveKnob(e); });
pad.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.stopPropagation(); moveKnob(e); } });
const up = e => { if (e.pointerId === pid) { pid = null; knob.style.transform = ''; g.stick(0, 0); } };
pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
