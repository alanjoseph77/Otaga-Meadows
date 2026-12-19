import { startGarden } from '../engine/startVillage.js';
import { buildShowcase } from './showcase.js';
import { HOMES } from './homes.js';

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
