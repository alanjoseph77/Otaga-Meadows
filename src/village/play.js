// Otaga Meadows test build. The page only draws the world and the panels; every change to coins, items,
// land and the market goes through store.act(), which calls the game's actions (src/game/actions.js) on
// the local backend today and on Cloud Functions later. Sign-in is a guest id until Google sign-in is added.
import * as THREE from 'three';
import { startGarden } from '../engine/startVillage.js';
import { buildShowcase } from './showcase.js';
import { HOMES } from './homes.js';
import { buildLand, FZ } from './land.js';
import { buildMarket, SPOTS as MSPOTS, STALL_X, STALL_Z } from './market.js';
import { buildRoom, RX, RZ, FY, RD, SPOTS } from './room.js';
import { makeAvatar, LOOKS, DEFAULT_LOOK } from './avatar.js';
import { drawDeed, RULES, PLOT } from './deed.js';
import { CROPS, SAPLINGS, FURNITURE, OUTDOOR, HOUSES, SHOPS, LAND, MARKET, SELL_LIMIT, RESALE, GOALS, LEVEL_XP, UNLOCK, itemInfo } from '../game/catalog.js';
import { sfx, musicFrame, setVolumes } from './sound.js';
import { makeGuide } from './guide.js';
import { makeHouse } from './houses.js';
import { placeProblem, footprint } from '../game/rules.js';
import { createLocalBackend } from '../game/backend/local.js';
import { currentUser } from '../game/auth.js';
import { createStore } from '../game/store.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = n => Number(n).toLocaleString();
const PREFS = 'otaga-meadows-prefs';
const prefs = (() => { try { return JSON.parse(localStorage.getItem(PREFS)) || {}; } catch (e) { return {}; } })();
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) {} };

// ---------- the game: who you are, the backend, the page's copy of your state ----------
const store = createStore(createLocalBackend(), currentUser());
let V = await store.refresh();

// ---------- the world ----------
const host = $('world');
const g = startGarden(host, { name: '', noteCount: 0, adaptive: true, on: {}, show: { on: false }, house: { on: false }, screen: { on: false } });
buildShowcase(HOMES);
const lands = [9, 10, 11].map(buildLand);
const market = buildMarket();
const deedCanvas = drawDeed(document.createElement('canvas'), {});
const room = buildRoom(deedCanvas);
const T = window.__THREE, me = window.__me;
const avatar = makeAvatar(T, (V.me && V.me.look) || DEFAULT_LOOK, { q: 1.8 }); avatar.group.visible = false; window.__scene.add(avatar.group);
window.__ok = (x, z) => room.ok(x, z);
window.__floor = (x, z) => room.floorY(x, z);
window.g = g;
const starter = lands[0];
// sharp textures at low angles (ground, paths, roofs): full anisotropic filtering on every texture
const sharpen = () => { const max = window.__renderer.capabilities.getMaxAnisotropy();
  window.__scene.traverse(o => { const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => ['map', 'normalMap', 'roughnessMap', 'emissiveMap'].forEach(k => { const t = m[k]; if (t && t.anisotropy < max) { t.anisotropy = max; t.needsUpdate = true; } })); }); };
sharpen(); setTimeout(sharpen, 3000);
const dateOf = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

let camRef = null, started = false, indoors = false, view = prefs.view || 'behind', face = 0, action = null, deco = null, edit = null, panelFn = null;
let seen = null;   // what the HUD last showed: goal number, level, homes (to celebrate changes)
store.on(v => { celebrate(v); V = v; lands.forEach(l => l.update(v.plots[l.id]));
  lands.forEach(l => { if (l.beside) starter.setOpen(Math.sign(l.beside), v.plots[l.id].mine && v.plots[9].mine); }); market.update(v); room.setPlaced(v.home.placed); if (edit) refreshMark(); hud(); if (panelFn) panelFn(); });

const camP = new T.Vector3(), camT = new T.Vector3(), tmp = new T.Vector3();

// ---------- each frame: the character, the camera, the market folk, what you can use ----------
window.__onFrame = (dt, m, speed, camera) => {
  camRef = camera; market.frame(dt); guide.frame(dt); musicFrame(dt);
  if (!started) return;
  guideT -= dt; if (guideT <= 0) { guideT = .25; aimGuide(m); }
  avatar.group.position.set(m.x, m.fy, m.z);
  if (speed > .25) { const want = Math.atan2(m.vx, m.vz); let d = want - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * (1 - Math.exp(-12 * dt)); }
  avatar.group.rotation.y = face; avatar.update(dt, speed);
  findAction(m);
  if (window.__cam) return;                // a fixed camera for screenshots
  const k = 1 - Math.exp(-9 * dt);
  window.__lens = indoors && view === 'behind' && innerWidth < innerHeight * .8 ? 16 : 0;   // inside, on a phone held upright: see more of the room
  if (indoors) {
    // inside your home: just behind you, kept within the walls and under the ceiling (or at your eyes)
    if (view === 'behind') {
      const D = 2.3, ph = THREE.MathUtils.clamp(.28 - m.pitch * .9, -.05, .9), bx = Math.sin(m.yaw), bz = Math.cos(m.yaw);
      const c = room.clampCam(m.x + bx * Math.cos(ph) * D, m.z + bz * Math.cos(ph) * D, m.z), d = Math.hypot(c[0] - m.x, c[1] - m.z);
      camP.lerp(tmp.set(c[0], Math.min(m.fy + 1.45 + Math.sin(ph) * Math.max(d, .5), c[2]), c[1]), k);   // nearer a wall: lower, over the shoulder
      avatar.group.visible = camP.distanceTo(tmp.set(m.x, m.fy + 1.45, m.z)) > .55;                          // right against a wall: see from your eyes
      camT.lerp(tmp.set(m.x, m.fy + 1.3, m.z), k); camera.position.copy(camP); camera.lookAt(camT);
    } else avatar.group.visible = false;
    if (deco) moveGhost(m);
  } else if (edit) {
    // Edit land: looking down on the whole plot from above the gate, like a plan
    avatar.group.visible = true;
    const L = edit.land, c0 = L.world(0, 0), c1 = L.world(0, 1), y = groundY(), vf = Math.tan(camera.fov * Math.PI / 360);
    const h = Math.max(8.4 * 1.45 / vf, 9.2 * 1.12 / (vf * camera.aspect)), ux = c1[0] - c0[0], uz = c1[1] - c0[1];   // room for the buttons above and below
    camP.lerp(tmp.set(c0[0] + ux * h * .4, y + h, c0[1] + uz * h * .4), k); camT.lerp(tmp.set(c0[0] + ux * 1.2, y, c0[1] + uz * 1.2), k);
    camera.position.copy(camP); camera.lookAt(camT);
  } else if (view === 'behind') {
    avatar.group.visible = true;
    const D = 3.9, ph = THREE.MathUtils.clamp(.3 - m.pitch * .9, -.05, 1.15), bx = Math.sin(m.yaw), bz = Math.cos(m.yaw);
    tmp.set(m.x + bx * Math.cos(ph) * D, m.fy + 1.5 + Math.sin(ph) * D, m.z + bz * Math.cos(ph) * D);
    tmp.y = Math.max(tmp.y, window.__height(tmp.x, tmp.z) + .45); camP.lerp(tmp, k);
    camT.lerp(tmp.set(m.x, m.fy + 1.45, m.z), k); camera.position.copy(camP); camera.lookAt(camT);
  } else avatar.group.visible = false;
};

// ---------- what you can use from where you stand ----------
const cropName = c => CROPS[c].name.toLowerCase();
const secs = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : m ? `${m} min${r && m < 10 ? ` ${r} s` : ''}` : `${r} s`; };
// a game duration, and how long it really takes in this test build
const gameTime = s => `${secs(s)}${V.scale > 1 ? ` (${secs(s / V.scale)} here)` : ''}`;
function findAction(m) {
  let a = null;
  if (indoors) {
    const lx = m.x - RX, lz = m.z - RZ, near = ([x, z], r) => Math.hypot(lx - x, lz - z) < r;
    if (deco) a = { text: deco.ok ? `Place the ${FURNITURE[deco.item].name.toLowerCase()} · R turns it` : 'Not enough room here · R turns it', run: deco.ok ? placeIt : null };
    else if (near(SPOTS.door, .9)) a = { text: 'Go outside', run: goOut };
    else if (near(SPOTS.futon, 1.1)) a = { text: 'Rest until morning', run: rest };
    else if (near(SPOTS.chest, 1.0)) a = { text: 'Open your storage chest', run: () => openPanel(bagPanel) };
    else if (lz < -RD / 2 + 1.1 && Math.abs(lx) < .9) a = { text: 'Read your land deed', run: () => showDeed(V.deeds[0]) };
    else { const p = room.nearest(lx, lz); if (p) a = { text: `Pick up the ${FURNITURE[p.item].name.toLowerCase()}`, run: () => act('pickup', { id: p.id }) }; }
  } else {
    if (edit) a = layoutAction();
    else for (const l of lands) { if (!l.inside(m.x, m.z, 3)) continue; const [lx, lz] = l.local(m.x, m.z), n = l.near(lx, lz); if (!n) continue; const vp = V.plots[l.id];
      if (n.type === 'sale') a = { text: `${l.label} for sale · ${fmt(vp.price)} coins`, run: () => openPanel(() => landPanel(l.id)) };
      else if (!vp.mine) a = { text: `${vp.ownerName}'s land`, run: null };
      else if (n.type === 'door') a = { text: `Go inside your ${homeName()}`, run: goIn };
      else if (n.type === 'bed') a = bedAction(l, n.item);
      else if (n.type === 'tree') a = treeAction(l, n.item);
      else if (n.type === 'deco') a = { text: `Your ${OUTDOOR[n.item.kind].name.toLowerCase()} · Edit land to move it`, run: null };
      else if (n.type === 'house') a = { text: `Your ${homeName()} · the door is at the front`, run: () => openPanel(homesPanel), runText: 'Upgrade' };
      break; }
    if (!a && !edit) { const n = market.near(m.x, m.z);
      if (n && n.type === 'shop') a = { text: n.shop === 'general' ? 'General store · buy seeds, sell crops' : 'Home & garden · furniture, beds, lanterns', run: () => openPanel(() => shopPanel(n.shop)) };
      else if (n && n.type === 'board') a = { text: "Read today's market prices", run: () => openPanel(boardPanel) };
      else if (n && n.type === 'stall') { const s = V.stalls[n.i];
        a = s.forSale ? { text: `Stall for sale · ${fmt(s.price)} coins`, run: () => openPanel(() => stallPanel(n.i)) }
          : s.mine ? { text: `Your stall${s.till ? ` · ${fmt(s.till)} coins to collect` : ''}`, run: () => openPanel(() => stallPanel(n.i)) }
          : { text: `${s.ownerName}'s stall · ${s.sells || 'local produce'}`, run: null }; } }
  }
  const key = a ? a.text + (a.alt ? '|' + a.alt.text : '') : '', was = action ? action.text + (action.alt ? '|' + action.alt.text : '') : '';
  if (key !== was) { $('act').style.display = a ? 'flex' : 'none'; $('act-text').innerHTML = a ? (a.run && !edit ? '<kbd>E</kbd>' : '') + esc(a.text) : ''; $('act-btn').style.display = a && a.run ? '' : 'none'; $('act-btn').textContent = a && a.runText || 'Use';
    $('act-alt').style.display = a && a.alt ? '' : 'none'; if (a && a.alt) $('act-alt').innerHTML = `<kbd>X</kbd>${esc(a.alt.text)}`; }
  action = a;
}
function bedAction(l, it) {
  const b = it.crop, args = { plot: l.id, id: it.id };
  if (!b) return { text: 'Empty bed · plant seeds', run: () => openPanel(() => plantPanel(l.id, it.id)) };
  const n = cropName(b.crop);
  if (b.stage === 3) return { text: `The ${n} wilted · clear the bed`, run: () => act('harvest', args) };
  if (b.stage === 2) return { text: `Harvest ${n} · ${CROPS[b.crop].yield} into your bag`, run: () => act('harvest', args) };
  if (!b.watered) return { text: `Water the ${n} · grows twice as fast · ${secs(b.left)} left`, run: () => act('water', args) };
  return { text: `${CROPS[b.crop].name} growing · ready in ${secs(b.left)}`, run: null };
}
const treeName = k => ({ sakura: 'cherry', maple: 'maple', pine: 'black pine' })[k];
function treeAction(l, it) {
  const t = it.tree;
  return { text: t.stage ? `Your ${treeName(t.kind)} tree` : `Young ${treeName(t.kind)} · grown in ${secs(t.left)}`, run: null };
}
const thingName = it => it.type === 'house' ? HOUSES[it.kind].name : it.type === 'tree' ? `${treeName(it.kind)} tree` : OUTDOOR[it.kind].name.toLowerCase();
function doAction() { if (started && action && action.run && !panelFn) action.run(); }
function doAlt() { if (started && action && action.alt && !panelFn) action.alt.run(); }

// ---------- doing things: every change goes through the game ----------
const SOUND = { plant: 'plant', water: 'water', harvest: 'harvest', sell: 'coin', sellBack: 'coin', collect: 'coin', buy: 'buy', buyPlot: 'build', buyStall: 'build', home: 'build', place: 'place', placeOut: 'place', moveOut: 'place', pickup: 'click', removeOut: 'click', list: 'coin', unlist: 'click', testCoins: 'coin' };
// the server's message, without the goal and level notes (those get a banner of their own)
async function act(name, args) { const r = await store.act(name, args); const msg = String(r.msg).split(/ (?=Goal done:|Level up!)/)[0];
  toast(msg, !r.ok); sfx(r.ok ? SOUND[name] || 'click' : 'bad'); return r; }

// ---------- panels ----------
function openPanel(fn) { if (!panelFn) sfx('open'); closeTravel(); panelFn = fn; lastHtml = ''; $('panel').style.display = 'block'; $('panel').classList.remove('open'); void $('panel').offsetWidth; $('panel').classList.add('open'); fn(); g.setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
function closePanel() { if (panelFn) sfx('close'); panelFn = null; $('panel').style.display = 'none'; g.setPaused(!!edit); }
// redraw a panel; what you were typing or choosing survives the redraw (the view refreshes every 2 s)
let lastHtml = '';
function draw(title, html) { $('p-title').textContent = title; if (html === lastHtml) return; lastHtml = html;
  const body = $('p-body'), keep = {}, focus = document.activeElement && body.contains(document.activeElement) ? document.activeElement.id : null;
  body.querySelectorAll('input[id],select[id]').forEach(el => keep[el.id] = el.type === 'checkbox' ? el.checked : el.value);
  body.innerHTML = html;
  for (const [id, v] of Object.entries(keep)) { const el = $(id); if (!el) continue; if (el.type === 'checkbox') el.checked = v; else if (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === v)) el.value = v; }
  if (focus && $(focus)) $(focus).focus(); }
$('p-close').onclick = closePanel;
$('panel').addEventListener('click', async e => { const b = e.target.closest('[data-act]'); if (!b) return; const args = JSON.parse(b.dataset.args || '{}');
  if (b.dataset.act === 'go') return go(args); if (b.dataset.act === 'panel') return openPanel(PANELS[args.p]); if (b.dataset.act === 'set') return setting(args);
  if (b.dataset.act === 'edit') { closePanel(); return startEdit(); } if (b.dataset.act === 'seehome') { closePanel(); return seeHome(args.i); } if (b.dataset.act === 'decorate') { closePanel(); return startDeco(args.item); } if (b.dataset.act === 'deed') return showDeed(V.deeds[args.i]);
  if (b.dataset.act === 'putdown') { closePanel(); return startEdit(args.item); } if (b.dataset.act === 'editdone') { closePanel(); return stopEdit(); }
  if (b.dataset.from) for (const [k, id] of Object.entries(JSON.parse(b.dataset.from))) args[k] = $(id).type === 'checkbox' ? $(id).checked : $(id).value;
  b.disabled = true; const r = await act(b.dataset.act, args); if (r.ok && b.dataset.close) closePanel(); else if (b.isConnected) b.disabled = false; });
const btn = (label, act, args, extra = '') => `<button class="btn sm" data-act="${act}" data-args='${esc(JSON.stringify(args || {}))}' ${extra}>${label}</button>`;
const coin = n => `<span class="coin">${fmt(n)}</span>`;
const bagCount = id => V.bag[id] || 0;

function bagPanel() {
  const groups = { crop: 'Harvest', seed: 'Seeds', sapling: 'Saplings', outdoor: 'For your land', furniture: 'Furniture' }, rows = {};
  Object.entries(V.bag).forEach(([id, n]) => { const info = itemInfo(id); (rows[info.kind] = rows[info.kind] || []).push([id, n, info]); });
  let html = `<p class="note">${V.me ? `${fmt(V.me.coins)} coins.` : ''} Sell your harvest at the market: the general store pays at once, or put it on your own stall for a better price.</p>`;
  if (!Object.keys(rows).length) html += '<p>Your bag is empty.</p>';
  for (const k of Object.keys(groups)) if (rows[k]) html += `<h3>${groups[k]}</h3>` + rows[k].map(([id, n, info]) => `<div class="row"><span><b>${n} ×</b> ${esc(info.name)}</span>${
    k === 'furniture' ? (indoors ? btn('Place', 'decorate', { item: id.slice(2) }) : '<small>place it inside your home</small>') : (k === 'outdoor' || k === 'sapling') ? (indoors ? '<small>put it down outside</small>' : btn('Put down', 'putdown', { item: id })) : k === 'crop' ? `<small>market ${V.prices[id].market} each</small>` : ''}</div>`).join('');
  draw('Your bag', html);
}
function shopPanel(shop) {
  const S = SHOPS[shop]; let html = `<p class="coins-line">You have <b>${coin(V.me.coins)}</b> coins</p>`;
  if (shop === 'general') {
    const sold = V.me.sold && V.me.sold.day === V.day ? V.me.sold.n : 0;
    const crops = Object.keys(CROPS).filter(c => bagCount(c));
    html += `<h3>Sell your harvest</h3><p class="note">The store always buys, at ${Math.round(S.buysAt * 100)}% of the fair price. You get more at your own stall. Today: ${sold} of ${SELL_LIMIT} sold here.</p>`;
    html += crops.length ? crops.map(c => `<div class="row"><span><b>${bagCount(c)} ×</b> ${CROPS[c].name}<small> · store ${V.prices[c].store}, market ${V.prices[c].market}</small></span><span>${btn(`Sell 1 · ${coin(V.prices[c].store)}`, 'sell', { item: c, qty: 1 })} ${btn(`Sell all · ${coin(V.prices[c].store * bagCount(c))}`, 'sell', { item: c, qty: bagCount(c) })}</span></div>`).join('') : '<p>Nothing to sell. Harvest your crops first.</p>';
    html += '<h3>Seeds (one bed each)</h3>';
  } else html += '<p class="note">Furniture goes inside your home: open your bag there and press Place. Garden things go on your land: press Edit land outside.</p><h3>Furniture</h3>';
  html += S.sells.map(id => { const info = itemInfo(id), c = id.startsWith('seed:') ? CROPS[id.slice(5)] : null, sp = id.startsWith('sapling:') ? SAPLINGS[id.slice(8)] : null;
    const sub = c ? `grows in ${gameTime(c.grow)} · ${c.yield} per bed · sells ~${c.base} each` : sp ? 'a grown tree in a game day' : id.startsWith('o:bed') ? 'grow one crop at a time in it' : '';
    const own = bagCount(id) ? ` · you have ${bagCount(id)}` : '', lv = info.lv || 1;
    if (V.level.level < lv) return (id === 'sapling:sakura' ? '<h3>Saplings (plant them anywhere on your land)</h3>' : id === 'o:bed' ? '<h3>For your land</h3>' : '') + `<div class="row" style="opacity:.6"><span>${esc(info.name)}<small> · ${coin(info.price)}</small></span><span class="pill grey">Level ${lv}</span></div>`;
    return (id === 'sapling:sakura' ? '<h3>Saplings (plant them anywhere on your land)</h3>' : id === 'o:bed' ? '<h3>For your land</h3>' : '') + `<div class="row"><span>${esc(info.name)}<small>${sub ? ' · ' + sub : ''}${own}</small></span><span>${btn(`Buy · ${coin(info.price)}`, 'buy', { shop, item: id, qty: 1 }, V.me.coins < info.price ? 'disabled title="Not enough coins"' : '')}${c ? ' ' + btn(`× 5 · ${coin(info.price * 5)}`, 'buy', { shop, item: id, qty: 5 }, V.me.coins < info.price * 5 ? 'disabled title="Not enough coins"' : '') : ''}</span></div>`; }).join('');
  // things you bought here, which the shop takes back at half price
  const back = S.sells.filter(id => bagCount(id));
  if (back.length) html += `<h3>Sell back your things</h3><p class="note">The shop buys back what it sells at ${Math.round(RESALE * 100)}% of the price.</p>` + back.map(id => { const info = itemInfo(id), each = Math.floor(info.price * RESALE);
    return `<div class="row"><span><b>${bagCount(id)} ×</b> ${esc(info.name)}</span><span>${btn(`Sell 1 · ${coin(each)}`, 'sellBack', { shop, item: id, qty: 1 })}${bagCount(id) > 1 ? ' ' + btn(`Sell all · ${coin(each * bagCount(id))}`, 'sellBack', { shop, item: id, qty: bagCount(id) }) : ''}</span></div>`; }).join('');
  draw(S.name, html);
}
function boardPanel() {
  draw(`Market prices · day ${V.day % 1000}`, `<p class="note">What villagers pay at the stalls today. Prices move a little each day and drop when lots of one crop is sold. The general store pays a fixed ${Math.round(SHOPS.general.buysAt * 100)}%.</p>
    <table><tr><th>Crop</th><th>Market</th><th>Yesterday</th><th>Store pays</th></tr>${Object.keys(CROPS).map(c => { const p = V.prices[c]; return `<tr><td>${CROPS[c].name}</td><td><b>${p.market}</b></td><td>${p.yesterday}</td><td>${p.store}</td></tr>`; }).join('')}</table>`);
}
function plantPanel(plot, id) {
  const seeds = Object.keys(CROPS).filter(c => bagCount('seed:' + c));
  draw('Plant this bed', seeds.length ? '<p class="note">Water it after planting: dry soil grows at half speed. Pick it within a day of ripening or it wilts.</p>' + seeds.map(c => `<div class="row"><span><b>${bagCount('seed:' + c)} ×</b> ${CROPS[c].seedName}<small> · ${gameTime(CROPS[c].grow)} · ${CROPS[c].yield} per bed</small></span>${btn('Plant', 'plant', { plot, id, crop: c }, 'data-close="1"')}</div>`).join('')
    : '<p>You have no seeds. Buy them at the general store in the market, across the lane.</p>' + btn('Walk me to the market', 'go', { to: 'market' }));
}
// Edit land: what you can put down, from your bag
function editPanel() {
  const ids = Object.keys(V.bag).filter(id => id.startsWith('o:') || id.startsWith('sapling:'));
  draw('Add from your bag', `<p class="note">Drag anything on your land to move it, your hut too. Tap a thing to turn it or put it back in your bag. You can only build on land you own; the path from the gate and the way through to the next plot stay clear.</p><p class="note">Put down something from your bag: choose it, then tap where it goes (or drag it there).</p>`
    + (ids.length ? ids.map(id => `<div class="row"><span><b>${V.bag[id]} ×</b> ${esc(itemInfo(id).name)}</span>${btn('Put down', 'putdown', { item: id })}</div>`).join('')
      : '<p>Nothing to put down. Garden beds, lanterns, benches and more are at Home &amp; garden in the market; saplings at the general store.</p>')
    + '');
}
function landPanel(id) {
  const L = LAND[id], vp = V.plots[id];
  if (vp.owner) return draw(L.label, `<p>${esc(vp.ownerName)} owns this land.</p>`);
  const touches = V.me.plots.includes(L.needs);
  draw(`Buy ${L.label}`, `<div class="paper"><h2>Land Deed</h2><div class="sub">Sold by the village of Otaga Meadows</div>
    <dl><dt>Land</dt><dd>${L.label}, ${L.district}</dd><dt>Size</dt><dd>16 m × 14 m · ${id === 9 ? '' : '12 garden beds, room for trees'}</dd><dt>Price</dt><dd>${fmt(L.price)} game coins</dd><dt>Holder</dt><dd>${esc(V.me.name)}</dd></dl>
    <p class="may">The same rules as your first deed apply. Game coins only: land can never be bought or sold for real money.</p>
    ${touches ? '' : `<p class="warn">You can only buy land that touches yours. Buy ${LAND[L.needs].label} first.</p>`}${V.level.level >= (UNLOCK.land[id] || 1) ? '' : `<p class="warn">This land unlocks at level ${UNLOCK.land[id]}. You are level ${V.level.level}.</p>`}
    <label class="agree"><input type="checkbox" id="l-agree"> I agree to the deed's rules</label>
    ${btn(`Sign and pay ${fmt(L.price)} coins`, 'buyPlot', { plot: id }, `data-from='{"agree":"l-agree"}' data-close="1"${touches && V.me.coins >= L.price && V.level.level >= (UNLOCK.land[id] || 1) ? '' : ' disabled'}`)}
    <small>${V.me.coins >= L.price ? '' : `You have ${fmt(V.me.coins)} coins. `}</small></div>`);
}
function stallPanel(i) {
  const s = V.stalls[i];
  if (s.forSale) return draw('A stall of your own', `<p>Sell your harvest here at your own prices. Villagers walking the market buy from it, even while you are away. Price it near the market price and it sells fast; price it high and it sells slowly.</p>
    <p class="note">${fmt(s.price)} coins, once. The market keeps ${MARKET.fee * 100}% of each sale. Room for ${MARKET.slots} kinds of crop at once.</p>${V.me.stall ? '<p>You already have a stall.</p>' : V.level.level < UNLOCK.stall ? `<p class="lock">Stalls unlock at level ${UNLOCK.stall}. You are level ${V.level.level}.</p>` : btn(`Buy the stall · ${coin(s.price)}`, 'buyStall', { stall: s.id }, V.me.coins < s.price ? 'disabled title="Not enough coins"' : '')}`);
  if (!s.mine) return draw(`${s.ownerName}'s stall`, `<p>${esc(s.sells || 'Fresh from the farm.')}</p>`);
  const crops = Object.keys(CROPS).filter(c => bagCount(c));
  let html = `<div class="row"><span>Takings waiting: <b>${coin(s.till)}</b><small> · after the ${MARKET.fee * 100}% market fee</small></span>${btn('Collect', 'collect', {}, s.till ? '' : 'disabled')}</div><h3>On your counter</h3>`;
  html += s.slots.map((sl, k) => sl ? `<div class="row"><span><b>${sl.qty} ×</b> ${CROPS[sl.item].name} at ${sl.price} each<small> · ${sl.sold || 0} sold · market ${V.prices[sl.item].market}</small></span>${btn('Take back', 'unlist', { slot: k })}</div>` : '').join('');
  const free = s.slots.findIndex(x => !x);
  if (free < 0) html += '<p class="note">Your counter is full.</p>';
  else if (!crops.length) html += '<p class="note">Harvest some crops to put on your stall.</p>';
  else html += `<h3>Put crops out</h3><div class="form"><select id="s-item">${crops.map(c => `<option value="${c}">${CROPS[c].name} (${bagCount(c)})</option>`).join('')}</select>
    <label>How many <input id="s-qty" type="number" min="1" value="${bagCount(crops[0])}"></label><label>Price each <input id="s-price" type="number" min="1" value="${V.prices[crops[0]].market}"></label>
    ${btn('Put on the counter', 'list', { slot: free }, `data-from='{"item":"s-item","qty":"s-qty","price":"s-price"}'`)}</div><p class="note" id="s-hint"></p>`;
  draw('Your stall', html);
  if ($('s-item')) { const hint = () => { const c = $('s-item').value, p = +$('s-price').value, m = V.prices[c].market; $('s-hint').textContent = `Market price ${m}. ${p <= m * .9 ? 'Cheap: sells fast.' : p <= m * 1.1 ? 'Fair: sells steadily.' : p <= m * 1.4 ? 'High: sells slowly.' : 'Very high: hardly anyone will buy.'} You get ${Math.floor(p * (1 - MARKET.fee))} each after the fee.`; };
    $('s-item').onchange = () => { const c = $('s-item').value; $('s-qty').value = bagCount(c); $('s-price').value = V.prices[c].market; hint(); }; $('s-price').oninput = hint; hint(); }
}
function deedsPanel() { draw('Your land deeds', V.deeds.map((d, i) => `<div class="row"><span><b>${d.no}</b> · ${d.label}, ${d.district}<small> · signed ${dateOf(d.signedAt)}</small></span><button class="btn sm" data-act="deed" data-args='{"i":${i}}'>Read</button></div>`).join('')); }
function testPanel() { draw('Test tools', `<p class="note">Only in this test build. Game time runs ${V.scale}× faster than real time here, so a game day is ${secs(86400 / V.scale)}.</p>
  <div class="row"><span>Get 1,000 coins</span>${btn('+1,000', 'testCoins')}</div><div class="row"><span>Get 500 XP</span>${btn('+500 XP', 'testXP')}</div><div class="row"><span>Skip ahead one game hour (crops grow, stalls sell)</span>${btn('Skip 1 h', 'testSkip', { hours: 1 })}</div>
  <div class="row"><span>Skip ahead a game day</span>${btn('Skip 24 h', 'testSkip', { hours: 24 })}</div><div class="row"><span>Start again with a new deed</span><button class="ghost" id="t-reset">Reset this browser</button></div>`);
  $('t-reset').onclick = () => { if (confirm('Delete your test village in this browser and start again?')) { localStorage.removeItem('otaga-meadows-world-1'); location.reload(); } }; }

// ---------- your home, your land, goals, settings ----------
const homeKind = () => { for (const l of lands) { const h = V.plots[l.id].mine && l.items.find(it => it.type === 'house'); if (h) return h.kind; } return 'hut'; };
const homeName = () => HOUSES[homeKind()].name.toLowerCase();
const ICON_HOUSE = '<svg class="ico" viewBox="0 0 24 24" style="width:30px;height:30px"><path d="M2.5 11.5l9.5-7 9.5 7"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/></svg>';
function landsPanel() {
  const mine = Object.values(V.plots).filter(p => p.mine), sale = Object.values(V.plots).filter(p => !p.owner);
  const pic = homeThumbs()[homeKind()];
  let html = `<div class="card now"><div class="pic" style="width:96px;height:72px">${pic ? `<img src="${pic}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:10px">` : ICON_HOUSE}</div><div class="txt"><b>Your ${esc(homeName())}</b><small>${(V.me.homes || []).length} of ${Object.keys(HOUSES).length} homes owned · upgrade with coins as you level up</small></div>${btn('Homes', 'panel', { p: 'homes' })}</div>`;
  html += `<h3>Your land</h3>` + mine.map(p => `<div class="row"><span><b>${p.label}</b> · ${p.district}<small> · 16 × 14 m · ${p.items.filter(i => i.type === 'bed').length} beds · ${p.items.filter(i => i.type === 'tree').length} trees</small></span><span>${btn('Go', 'go', { to: p.id })}</span></div>`).join('');
  html += `<div class="row"><span>Arrange your land<small> · move your home, beds, trees and garden things</small></span>${btn('Edit land', 'edit', {})}</div>`;
  if (sale.length) html += `<h3>Land for sale next door</h3>` + sale.map(p => { const lv = UNLOCK.land[p.id] || 1, ok = V.level.level >= lv;
    return `<div class="row"><span><b>${p.label}</b><small> · ${fmt(p.price)} coins${ok ? '' : ` · <span class="lock">unlocks at level ${lv}</span>`}</small></span>${btn('Look', 'go', { to: p.id })}</div>`; }).join('');
  html += `<h3>Your deeds</h3>` + V.deeds.map((d, i) => `<div class="row"><span><b>${d.no}</b> · ${d.label}<small> · signed ${dateOf(d.signedAt)}</small></span><button class="btn sm" data-act="deed" data-args='{"i":${i}}'>Read</button></div>`).join('');
  draw('My land', html);
}
// small pictures of every home, drawn once with a renderer of their own
let thumbs = null;
function homeThumbs() { if (thumbs) return thumbs; thumbs = {};
  try { const W = 192, H = 144, cv = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false);
    const sc = new T.Scene(); sc.add(new T.HemisphereLight('#c8d4ff', '#2a2030', 1.1)); const sun = new T.DirectionalLight('#ffe6c8', 1.3); sun.position.set(4, 7, 6); sc.add(sun);
    const cam = new T.PerspectiveCamera(30, W / H, .1, 200);
    for (const k of Object.keys(HOUSES)) { const h = makeHouse(T, k, {}); h.scale.setScalar(HOUSES[k].s || 1); sc.add(h); h.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(h), c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3()), d = Math.max(sz.x, sz.y * 1.3, sz.z) * 2.1;
      cam.position.set(c.x + d * .62, c.y + d * .42, c.z + d * .78); cam.lookAt(c.x, c.y - sz.y * .08, c.z); r.render(sc, cam); thumbs[k] = cv.toDataURL('image/png'); sc.remove(h); }
    r.dispose(); } catch (e) { console.warn('home pictures', e); }
  return thumbs; }
function homesPanel() { const pics = homeThumbs();
  const cur = homeKind();
  const allLand = Object.keys(LAND).every(id => V.me.plots.includes(Number(id)));
  let html = `<p class="coins-line">You have <b>${coin(V.me.coins)}</b> coins · level <b>${V.level.level}</b></p><p class="note">A new home is built where your house stands (things in the way go into your bag; a bed with a crop growing stops it). Your furniture moves in with you. Homes you own stay yours: move back any time, free.</p>`;
  html += Object.entries(HOUSES).map(([k, H]) => { const own = (V.me.homes || []).includes(k), here = k === cur, lvOk = V.level.level >= H.lv, landOk = !H.allLand || allLand, i = HOMES.findIndex(h => h.kind === k);
    const why = !lvOk ? `Level ${H.lv}` : !landOk ? 'Needs all 3 plots' : '';
    const action = here ? '<span class="pill">You live here</span>' : own ? btn('Move in', 'home', { kind: k }) : why ? `<span class="pill grey">${why}</span>` : btn(`Build · ${coin(H.price)}`, 'home', { kind: k }, V.me.coins < H.price ? 'disabled title="Not enough coins"' : '');
    return `<div class="card${here ? ' now' : ''}${!own && why ? ' locked' : ''}"><div class="pic" style="width:96px;height:72px">${pics[k] ? `<img src="${pics[k]}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:10px">` : ICON_HOUSE}</div><div class="txt"><b>${H.name}</b><small>${H.price ? fmt(H.price) + ' coins' : 'Free starter'} · level ${H.lv}${H.allLand ? ' · all 3 plots' : ''} · ${H.w} × ${H.d} m${own && !here ? ' · owned' : ''}</small><br>${i >= 0 ? `<button class="ghost" style="min-height:30px;padding:3px 10px;font-size:12.5px;margin-top:5px" data-act="seehome" data-args='{"i":${i}}'>See it in the village</button>` : ''}</div><span>${action}</span></div>`; }).join('');
  draw('Homes', html);
}
// what a level unlocks
function unlocksAt(L) { const out = [];
  Object.values(CROPS).forEach(c => (c.lv || 1) === L && out.push(c.seedName)); Object.values(SAPLINGS).forEach(c => (c.lv || 1) === L && out.push(c.name));
  Object.values(FURNITURE).forEach(c => (c.lv || 1) === L && out.push(c.name)); Object.values(OUTDOOR).forEach(c => (c.lv || 1) === L && out.push(c.name));
  Object.values(HOUSES).forEach(h => h.lv === L && h.price && out.push(`the ${h.name}`)); if (UNLOCK.stall === L) out.push('a market stall');
  Object.entries(UNLOCK.land).forEach(([id, l]) => l === L && out.push(LAND[id].label)); return out; }
function goalsPanel() {
  const L = V.level, done = new Set(V.me.done || []), cur = V.goal;
  let html = `<div class="card now"><div class="pic" style="font:800 24px Georgia,serif">${L.level}</div><div class="txt"><b>Level ${L.level}</b><small>${L.to ? `${fmt(L.xp - L.from)} of ${fmt(L.to - L.from)} XP to level ${L.level + 1}` : 'Top level'}</small><div class="bar"><i style="width:${L.to ? (L.xp - L.from) / (L.to - L.from) * 100 : 100}%"></i></div></div></div>`;
  const next = []; for (let k = L.level + 1; k <= L.level + 6 && next.length < 4; k++) { const u = unlocksAt(k); if (u.length) next.push(`<b>Level ${k}:</b> ${u.join(', ')}`); }
  if (next.length) html += `<h3>Coming up</h3><p class="note">${next.join('<br>')}</p>`;
  html += `<p class="note">XP: plant ${3}, water ${1}, harvest ${2} per crop, sell ${1} per crop, plus each goal.</p><h3>Goals</h3>`;
  html += GOALS.map((G, k) => { const isDone = done.has(G.id), isCur = cur && cur.id === G.id;
    return `<div class="goal-row${isDone ? ' done' : isCur ? ' cur' : ''}"><i>${isDone ? '✓' : k + 1}</i><div><b>${esc(G.title)}</b><small>${isCur ? esc(G.hint) + `<br>${cur.have} of ${cur.need}` : ''}${isCur ? ' · ' : ''}reward ${fmt(G.coins)} coins${G.xp ? ` and ${G.xp} XP` : ''}</small></div></div>`; }).join('');
  if (!cur) html += '<p>Every goal is done. Keep farming, trading and building your dream home.</p>';
  draw('Goals', html);
}
// settings, kept in this browser
const SET = Object.assign({ quality: matchMedia('(pointer:coarse)').matches ? 'balanced' : 'high', fx: .8, music: .5, sound: true }, prefs.set || {});
function applySettings() { prefs.set = SET; savePrefs(); window.__quality && window.__quality(SET.quality); window.__volume && window.__volume(SET.sound ? 1 : 0); setVolumes(SET.sound ? SET.fx : 0, SET.sound ? SET.music : 0); }
function setting(a) { Object.assign(SET, a); applySettings(); sfx('click'); if (a.view && a.view !== view) toggleView(); menuPanel(); }
function menuPanel() {
  const seg = (key, opts) => `<span class="seg">${opts.map(([v, t]) => `<button data-act="set" data-args='${esc(JSON.stringify({ [key]: v }))}' aria-pressed="${(key === 'view' ? view : SET[key]) === v}">${t}</button>`).join('')}</span>`;
  draw('Menu', `<h3>Camera</h3><div class="row"><span>View<small> · V on a keyboard</small></span>${seg('view', [['behind', 'Behind you'], ['eyes', 'Your eyes']])}</div>
    <h3>Sound</h3><div class="row"><span>Sound</span>${seg('sound', [[true, 'On'], [false, 'Off']])}</div>
    <div class="row"><span>Effects</span><input type="range" id="v-fx" min="0" max="1" step=".05" value="${SET.fx}" aria-label="Effects volume"></div>
    <div class="row"><span>Music</span><input type="range" id="v-music" min="0" max="1" step=".05" value="${SET.music}" aria-label="Music volume"></div>
    <h3>Graphics</h3><div class="row"><span>Quality<small> · lower is smoother on older phones</small></span>${seg('quality', [['high', 'High'], ['balanced', 'Balanced'], ['low', 'Low']])}</div>
    <h3>Game</h3><div class="row"><span>How to play</span>${btn('Show', 'panel', { p: 'help' })}</div><div class="row"><span>Test tools<small> · coins, XP, skip time</small></span>${btn('Open', 'panel', { p: 'test' })}</div>
    <div class="row"><span>Start a new game<small> · deletes your village in this browser</small></span><button class="ghost" id="m-reset">Restart</button></div>`);
  $('v-fx').oninput = e => { SET.fx = +e.target.value; applySettings(); }; $('v-fx').onchange = () => sfx('coin');
  $('v-music').oninput = e => { SET.music = +e.target.value; applySettings(); };
  $('m-reset').onclick = () => { if (confirm('Delete your village in this browser and start a new game?')) { localStorage.removeItem('otaga-meadows-world-1'); location.reload(); } }; }
function helpPanel() { draw('How to play', `<p><b>Walk</b> with W A S D or the arrow keys, Shift to run; drag to look around. On a phone, use the joystick and drag the screen.</p>
  <p><b>Use</b> what is in front of you with E or the Use button: plant seeds in a bed, water it (it grows twice as fast), harvest it when it is ready. Ripe crops wilt after a game day.</p>
  <p><b>Sell</b> at the market street (Travel › Market): the general store pays at once; your own stall pays more, villagers buy over time.</p>
  <p><b>Build</b>: buy garden beds, lanterns and trees and arrange them in Edit land. Buy furniture and place it inside your home. Upgrade to a bigger home in My land › Homes.</p>
  <p><b>Level up</b> by farming and trading: new crops, land and homes unlock as you go. Goals guide you; follow the gold arrow.</p>
  <p class="note">Test build: game time runs ${V.scale}× faster, so a game day is ${secs(86400 / V.scale)}.</p>`); }
const PANELS = { homes: homesPanel, goals: goalsPanel, land: landsPanel, menu: menuPanel, help: helpPanel, test: testPanel };

// celebrations: a goal done, a level up, a new home
// one at a time: each shows for 3.8 s, the next waits its turn
const banners = []; let bannerBusy = false;
function banner(...a) { banners.push(a); if (!bannerBusy) nextBanner(); }
function nextBanner() { const a = banners.shift(); if (!a) { bannerBusy = false; return; } bannerBusy = true; const [kind, title, sub, sound] = a;
  $('ban-kind').textContent = kind; $('ban-title').textContent = title; $('ban-sub').textContent = sub || '';
  const b = $('banner'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); if (sound) sfx(sound); setTimeout(nextBanner, banners.length > 2 ? 1800 : 3500); }
function celebrate(v) { if (!seen || !v.me) return; const q = [];
  const gNo = v.goal ? v.goal.no : GOALS.length + 1;
  if (gNo > seen.goal) { const G = GOALS[gNo - 2]; if (G) q.push(['Goal complete', G.title, `+${fmt(G.coins)} coins${G.xp ? ` · +${G.xp} XP` : ''}${v.goal ? ` · next: ${v.goal.title}` : ''}`, 'goal']); $('goal').classList.remove('pulse'); void $('goal').offsetWidth; $('goal').classList.add('pulse'); }
  if (v.level.level > seen.level) { const u = unlocksAt(v.level.level); q.push(['Level up', `Level ${v.level.level}`, u.length ? `New: ${u.join(', ')}` : 'Keep growing!', 'level']); }
  if ((v.me.homes || []).length > seen.homes) q.push(['New home', 'Your home is built', 'Go inside and see your furniture.', 'build']);
  seen = { goal: gNo, level: v.level.level, homes: (v.me.homes || []).length };
  q.forEach(x => banner(...x)); }

// the gold arrow: where the current goal wants you to go
const guide = makeGuide(); let guideT = 0, guideAt = null;
function goalTarget(m) {
  const G = V.goal; if (!G || indoors || edit) return null;
  const mineL = lands.filter(l => V.plots[l.id].mine);
  if (G.target === 'bed') { let best = null, bd = 1e9; const stat = G.stat || 'plant', bag = V.bag;
    const want = it => { const c = it.crop; if (stat === 'water') return c && !c.watered && c.stage < 2; if (stat === 'harvest') return c && c.stage >= 2;
      if (G.level) return (!c && Object.keys(bag).some(k => k.startsWith('seed:'))) || (c && c.stage >= 2) || (c && !c.watered && c.stage < 2); return !c; };
    let list = []; mineL.forEach(l => l.items.forEach(it => { if (it.type === 'bed' && want(it)) list.push([l, it]); }));
    if (!list.length && stat === 'harvest') mineL.forEach(l => l.items.forEach(it => { if (it.type === 'bed' && it.crop) list.push([l, it]); }));
    if (stat === 'plant' && !Object.keys(V.bag).some(k => k.startsWith('seed:'))) return { p: market.world(...MSPOTS.general), h: 3.2, why: 'seeds' };
    list.forEach(([l, it]) => { const w = l.world(it.x, it.z), d = Math.hypot(w[0] - m.x, w[1] - m.z); if (d < bd) { bd = d; best = { p: w, h: 1.6 }; } }); return best; }
  if (G.target === 'store') return { p: market.world(...MSPOTS.general), h: 3.2 };
  if (G.target === 'homeshop') return { p: market.world(...MSPOTS.home), h: 3.2 };
  if (G.target === 'stall') { const s = V.stalls.find(x => x.mine) || V.stalls.find(x => x.forSale); return s ? { p: market.world(STALL_X[V.stalls.indexOf(s)], STALL_Z + 1.6), h: 3 } : null; }
  if (G.target === 'door') { if (G.stat === 'place' && !Object.keys(V.bag).some(k => k.startsWith('f:'))) return { p: market.world(...MSPOTS.home), h: 3.2 };
    for (const l of mineL) { const d = l.door(); if (d) return { p: l.world(d.lx, d.lz), h: 2.4 }; } }
  if (G.target === 'land') { const l = lands.find(l => !V.plots[l.id].owner); return l ? { p: l.world(0, FZ + .6), h: 2.6 } : null; }
  return null; }
function aimGuide(m) { const t = started && goalTarget(m); guideAt = t || null;
  if (!t) { guide.set(null); $('goal-dist').textContent = ''; return; }
  const y = window.__height(t.p[0], t.p[1]), d = Math.hypot(t.p[0] - m.x, t.p[1] - m.z);
  guide.set(d > 2.2 ? [t.p[0], y, t.p[1]] : null, t.h); $('goal-dist').textContent = d > 2.2 ? `${Math.round(d)} m` : 'here'; }

// ---------- decorating inside the hut ----------
function startDeco(item) { if (!indoors) return toast('Go inside your home to place furniture.'); deco = { item, rot: 0, lx: 0, lz: 0, ok: false, ghost: room.setGhost(item) }; $('b-deco').querySelector('span').textContent = 'Stop placing'; $('b-rot').style.display = 'flex'; }
function stopDeco() { deco = null; room.setGhost(null); $('b-deco').querySelector('span').textContent = 'Decorate'; $('b-rot').style.display = 'none'; }
function moveGhost(m) { const lx = m.x - RX - Math.sin(face) * -.85, lz = m.z - RZ - Math.cos(face) * -.85;
  deco.lx = Math.round(lx * 4) / 4; deco.lz = Math.round(lz * 4) / 4; deco.ok = room.canPlace(deco.item, deco.lx, deco.lz);
  deco.ghost.position.set(deco.lx, FY, deco.lz); deco.ghost.rotation.y = deco.rot * Math.PI / 2; deco.ghost.visible = true;
  deco.ghost.traverse(o => { if (o.isMesh) o.material.emissive && o.material.emissive.set(deco.ok ? '#000000' : '#801010'); }); }
// ---------- editing your land outside ----------
// Edit land is a plan of your plot seen from above: drag things to move them (the hut too), tap one to turn it
// or put it in your bag, or put down something from your bag. It only ever builds on land you own.
// edit = { land: the plot in view, sel: { land, id } | null, carry: what is being placed | null, drag: pointer | null }
// carry = { type, kind, name, rot, off: [dx, dz], id + from (moving a thing) | item (from your bag), land, ghost, x, z, ok, why }
const ray = new T.Raycaster(), ndc = new T.Vector2();
const groundY = () => starter.group.position.y, myLands = () => lands.filter(l => V.plots[l.id].mine);
const carryOf = item => { const [k, v] = item.split(':'); return { type: k === 'sapling' ? 'tree' : v === 'bed' ? 'bed' : 'deco', kind: v, item, name: itemInfo(item).name.toLowerCase() }; };
function startEdit(item) {
  if (indoors) return toast('Go outside to edit your land.');
  if (!edit) { const mine = myLands(), here = mine.find(l => l.inside(me.x, me.z)) || mine[0]; if (!here) return toast('You have no land yet.');
    edit = { land: here, sel: null, carry: null, drag: null, last: null };
    g.setPaused(true); document.body.classList.add('editing'); closeTravel(); $('b-edit').querySelector('span').textContent = 'Done'; $('b-edit').setAttribute('aria-pressed', 'true'); $('editbar').style.display = 'flex'; editBar(); }
  if (item) startBag(item); else toast('Drag anything on your land to move it. Tap a thing to turn it or put it in your bag.');
}
function stopEdit() { if (!edit) return; endCarry(); select(null); edit = null; if (!panelFn) g.setPaused(false); document.body.classList.remove('editing');
  $('b-edit').querySelector('span').textContent = 'Edit land'; $('b-edit').setAttribute('aria-pressed', 'false'); $('editbar').style.display = 'none'; $('b-rot').style.display = 'none'; snapCam(); }
function editBar() { const mine = myLands(); $('eb-plot').textContent = `${edit.land.label}${mine.length > 1 ? ` · ${mine.indexOf(edit.land) + 1} of ${mine.length}` : ''}`;
  $('eb-prev').style.display = $('eb-next').style.display = mine.length > 1 ? '' : 'none'; }
function showPlot(d) { if (!edit) return; endCarry(); select(null); const mine = myLands(); edit.land = mine[(mine.indexOf(edit.land) + d + mine.length) % mine.length]; editBar(); }
// the selected thing gets a gold outline on the ground
function selected() { const s = edit && edit.sel; return s ? s.land.items.find(it => it.id === s.id) || null : null; }
function select(land, it) { if (!edit) return; edit.sel = land && it ? { land, id: it.id } : null; refreshMark(); }
function refreshMark() { lands.forEach(l => l.setMark(null)); if (!edit || !edit.sel) { $('b-rot').style.display = edit && edit.carry ? 'block' : 'none'; return; }
  const it = selected(); if (!it) { edit.sel = null; return refreshMark(); }
  if (!edit.carry) edit.sel.land.setMark(footprint(it.type, it.kind, it.x, it.z, it.rot)); $('b-rot').style.display = 'flex'; }
// where the pointer is on the ground
function groundAt(e) { if (!camRef) return null; const r = host.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camRef); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -1e-4) return null; const t = (groundY() - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
function itemAt(x, z) { let best = null, area = 1e9;
  for (const l of myLands()) { const [lx, lz] = l.local(x, z); for (const it of l.items) { const f = footprint(it.type, it.kind, it.x, it.z, it.rot), a = (f.x1 - f.x0) * (f.z1 - f.z0);
    if (lx > f.x0 - .15 && lx < f.x1 + .15 && lz > f.z0 - .15 && lz < f.z1 + .15 && a < area) { area = a; best = { land: l, it, lx, lz }; } } }
  return best; }
// carrying: the see-through copy follows the pointer, green where it fits, red where it does not
function startBag(item) { endCarry(); select(null); edit.carry = Object.assign(carryOf(item), { rot: 0, off: [0, 0] }); const w = edit.land.world(0, 1.5); moveCarry(w); $('b-rot').style.display = 'flex';
  toast(`Tap where the ${edit.carry.name} goes, or drag it there. R or Turn turns it.`); }
function moveCarry(p) { const c = edit.carry; if (!c) return; edit.last = p;
  const land = myLands().find(l => l.inside(p[0], p[1]));
  if (land !== c.land) { if (c.land) c.land.setGhost(null); c.land = land || null; c.ghost = land ? land.setGhost(c.type, c.kind) : null; }
  if (!land) { c.ok = false; c.why = lands.some(l => l.inside(p[0], p[1])) ? 'Not your land: you can only build on land you own' : 'Put it on your land'; return; }
  const [lx, lz] = land.local(p[0], p[1]); c.x = Math.round((lx + c.off[0]) * 4) / 4; c.z = Math.round((lz + c.off[1]) * 4) / 4;
  c.why = placeProblem(land.id, c.type, c.kind, c.x, c.z, c.rot, land.items, c.id) || ''; c.ok = !c.why; c.ghost.move(c.x, c.z, c.rot, c.ok); }
function endCarry() { if (!edit || !edit.carry) return; const c = edit.carry; if (c.land) c.land.setGhost(null); lands.forEach(l => l.hold(null)); edit.carry = null; refreshMark(); }
async function dropCarry() { const c = edit.carry; if (!c) return;
  if (!c.ok) { toast(c.why || 'It does not fit there.', true); if (c.id) endCarry(); return; }
  if (c.id) { const r = await act('moveOut', { plot: c.from.id, id: c.id, toPlot: c.land.id, x: c.x, z: c.z, rot: c.rot }); const land = c.land; endCarry(); if (r.ok) select(land, { id: c.id }); return; }
  const r = await act('placeOut', { plot: c.land.id, item: c.item, x: c.x, z: c.z, rot: c.rot }); if (r.ok && edit && !V.bag[c.item]) endCarry(); }
function turnIt() { if (!edit) return;
  if (edit.carry) { edit.carry.rot = (edit.carry.rot + 1) % 4; if (edit.last) moveCarry(edit.last); return; }
  const it = selected(); if (!it) return; const land = edit.sel.land, rot = (it.rot + 1) % 4, why = placeProblem(land.id, it.type, it.kind, it.x, it.z, rot, land.items, it.id);
  if (why) return toast(`It cannot turn there: ${why.toLowerCase()}`, true); act('moveOut', { plot: land.id, id: it.id, x: it.x, z: it.z, rot }); }
function bagIt() { const it = selected(); if (!it || it.type === 'house') return; act('removeOut', { plot: edit.sel.land.id, id: it.id }); }
// what the bar at the bottom says in Edit land
function layoutAction() {
  const c = edit.carry;
  if (c) return { text: c.ok ? `${c.id ? 'Let go to put' : 'Tap to put'} the ${c.name} here` : c.why, run: null, alt: c.item ? { text: 'Stop', run: endCarry } : null };
  const it = selected();
  if (!it) return { text: 'Drag anything to move it · tap a thing to turn it or bag it', run: null };
  const growing = it.type === 'bed' && it.crop && it.crop.stage !== 3;
  return { text: `${thingName(it)[0].toUpperCase() + thingName(it).slice(1)} · drag to move${growing ? ' (the crop moves with it)' : ''}`, run: turnIt, runText: 'Turn',
    alt: it.type === 'house' || growing ? null : { text: it.type === 'tree' ? 'Dig up' : 'Put in bag', run: bagIt } };
}
host.addEventListener('pointerdown', e => { if (!edit || panelFn || e.button > 0) return; const p = groundAt(e); if (!p) return;
  if (edit.carry) { edit.drag = { pid: e.pointerId, moved: true }; moveCarry(p); return; }
  const hit = itemAt(p[0], p[1]); if (!hit) return select(null);
  select(hit.land, hit.it);
  edit.drag = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, hit, off: [hit.it.x - hit.lx, hit.it.z - hit.lz] }; });
addEventListener('pointermove', e => { if (!edit || panelFn) return; const d = edit.drag;
  if (!d) { if (edit.carry && e.pointerType === 'mouse') { const p = groundAt(e); if (p) moveCarry(p); } return; }
  if (e.pointerId !== d.pid) return;
  if (!d.moved) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 7) return; d.moved = true; const { land, it } = d.hit;
    edit.carry = { type: it.type, kind: it.kind, name: thingName(it), rot: it.rot, off: d.off, id: it.id, from: land }; land.hold(it.id); refreshMark(); }
  const p = groundAt(e); if (p) moveCarry(p); });
const pointerUp = e => { if (!edit || !edit.drag || e.pointerId !== edit.drag.pid) return; const d = edit.drag; edit.drag = null; if (d.moved && edit.carry) dropCarry(); };
addEventListener('pointerup', pointerUp); addEventListener('pointercancel', e => { if (edit && edit.drag && e.pointerId === edit.drag.pid) { edit.drag = null; if (edit.carry && edit.carry.id) endCarry(); } });
async function placeIt() { const r = await act('place', { item: deco.item, x: deco.lx, z: deco.lz, rot: deco.rot }); if (r.ok) stopDeco(); }

// ---------- moving about ----------
function goIn() { if (edit) stopEdit(); closeTravel(); sfx('door'); indoors = true; g.place(RX + SPOTS.door[0], RZ + .6, 0, 0); face = Math.PI; camP.set(RX, FY + 1.75, RZ + RD / 2 - .25); camT.set(RX, FY + 1.1, RZ + RD / 2); $('b-deco').style.display = ''; $('b-edit').style.display = 'none'; toast(`Inside your ${homeName()}. Open your bag and press Place to put furniture in.`); }
// out of the door, wherever your house stands now, facing away from it
function goOut() { if (deco) stopDeco(); sfx('door'); indoors = false; $('b-deco').style.display = 'none'; $('b-edit').style.display = '';
  const l = lands.find(l => V.plots[l.id].mine && l.door()) || starter, d = l.door(); if (!d) return go({ to: 9 });
  const a = d.rot * Math.PI / 2, w = l.world(d.lx + Math.sin(a) * .3, d.lz + Math.cos(a) * .3), yaw = l.ry + a + Math.PI; g.place(w[0], w[1], yaw, .05); face = yaw + Math.PI; snapCam(); }
async function rest() { const r = await store.act('testSkip', { hours: 8 }); toast(r.ok ? 'You slept for eight game hours. Your crops grew and your stall kept selling.' : r.msg); }
function showDeed(d) { if (!d) return; drawDeed(deedCanvas, { name: d.name, date: dateOf(d.signedAt), signed: true, land: { no: d.no, plot: d.label, district: d.district } }); room.refreshDeed();
  $('view-img').src = deedCanvas.toDataURL('image/png'); $('view').style.display = 'grid'; g.setPaused(true);
  if (V.deeds[0] && d !== V.deeds[0]) setTimeout(() => { drawDeed(deedCanvas, { name: V.deeds[0].name, date: dateOf(V.deeds[0].signedAt), signed: true }); room.refreshDeed(); }, 50); }
$('view-close').onclick = () => { $('view').style.display = 'none'; if (!panelFn) g.setPaused(false); };
function snapCam() { camP.set(me.x + Math.sin(me.yaw) * 3.6, me.fy + 2.6, me.z + Math.cos(me.yaw) * 3.6); camT.set(me.x, me.fy + 1.45, me.z); }
function placeAt(lx, lz, from, ry) { if (deco) stopDeco(); indoors = false; $('b-deco').style.display = 'none'; $('b-edit').style.display = ''; const w = from.world(lx, lz); g.place(w[0], w[1], ry, .05); face = ry + Math.PI; snapCam(); }
function go({ to }) { closePanel(); if (edit) stopEdit(); if (to === 'market') placeAt(0, 6.6, market, market.ry); else placeAt(0, FZ + 1.8, lands.find(l => l.id === to) || starter, (lands.find(l => l.id === to) || starter).ry); }

let toastT = 0;
function toast(t, bad) { const el = $('toast'); el.textContent = t; el.classList.toggle('bad', !!bad); el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => el.style.display = 'none', 4200); }
function hud() { if (!V.me) return; $('coins').textContent = fmt(V.me.coins); $('who').textContent = V.me.name;
  $('b-view').setAttribute('aria-label', view === 'behind' ? 'Camera: behind you' : 'Camera: your eyes'); $('b-view').style.color = view === 'eyes' ? 'var(--gold)' : '';
  const n = Object.values(V.bag).reduce((a, b) => a + b, 0); $('bag-n').textContent = n; $('bag-n').style.display = n ? '' : 'none';
  const L = V.level; $('lv-n').textContent = L.level; $('xp-fill').style.width = L.to ? `${Math.min(100, (L.xp - L.from) / (L.to - L.from) * 100)}%` : '100%';
  $('xp-text').textContent = L.to ? `Level ${L.level} · ${fmt(L.xp - L.from)} / ${fmt(L.to - L.from)} XP` : `Level ${L.level} · top level`;
  const G = V.goal; $('goal').style.display = G && started ? 'block' : 'none'; $('goal-dot').style.display = G ? '' : 'none';
  if (G) { $('goal-no').textContent = `Goal ${G.no} of ${G.of}`; $('goal-title').textContent = G.title; $('goal-hint').textContent = G.hint;
    $('goal-fill').style.width = `${Math.min(100, G.have / G.need * 100)}%`; } }

addEventListener('keydown', e => { if (!started || e.target.closest('input,select')) return;
  if (e.code === 'Escape' && panelFn) return closePanel();
  if (e.code === 'KeyE') doAction(); if (e.code === 'KeyV') toggleView(); if (e.code === 'KeyB' && !panelFn) openPanel(bagPanel); if (e.code === 'KeyR' && deco) deco.rot = (deco.rot + 1) % 4; if (e.code === 'KeyR' && edit) turnIt();
  if (e.code === 'KeyX') doAlt();
  if (e.code === 'Escape' && edit && !panelFn) { if (edit.carry) endCarry(); else if (edit.sel) select(null); else stopEdit(); } });
$('act-btn').onclick = e => { e.stopPropagation(); doAction(); }; $('act-alt').onclick = e => { e.stopPropagation(); doAlt(); };
function toggleView() { view = view === 'behind' ? 'eyes' : 'behind'; prefs.view = view; savePrefs(); hud(); sfx('click'); if (view === 'behind') snapCam(); if (panelFn === menuPanel) menuPanel(); }
$('b-view').onclick = toggleView; $('b-home').onclick = () => { closeTravel(); go({ to: 9 }); }; $('b-market').onclick = () => { closeTravel(); go({ to: 'market' }); };
$('b-bag').onclick = () => openPanel(bagPanel); $('b-land').onclick = () => openPanel(landsPanel); $('b-goals').onclick = () => openPanel(goalsPanel); $('b-menu').onclick = () => openPanel(menuPanel);
$('goal').onclick = () => { if (matchMedia('(pointer:coarse)').matches && !$('goal').classList.contains('open')) { $('goal').classList.add('open'); setTimeout(() => $('goal').classList.remove('open'), 6000); } else openPanel(goalsPanel); };
$('b-travel').onclick = () => { const o = !$('travel').classList.contains('open'); closeTravel(); if (o) { $('travel').classList.add('open'); $('b-travel').setAttribute('aria-pressed', 'true'); sfx('open'); } };
function closeTravel() { $('travel').classList.remove('open'); $('homes').classList.remove('open'); $('b-travel').setAttribute('aria-pressed', 'false'); }
$('st-how').onclick = () => $('howto').classList.toggle('open');
$('b-deco').onclick = () => { if (deco) stopDeco(); else openPanel(bagPanel); }; $('b-rot').onclick = () => { if (deco) deco.rot = (deco.rot + 1) % 4; if (edit) turnIt(); };
$('b-edit').onclick = () => { if (edit) stopEdit(); else startEdit(); };
$('eb-prev').onclick = () => showPlot(-1); $('eb-next').onclick = () => showPlot(1); $('eb-add').onclick = () => openPanel(editPanel); $('eb-done').onclick = () => stopEdit();
$('b-homes').onclick = () => $('homes').classList.toggle('open');
HOMES.forEach(h => { const b = document.createElement('button'); b.innerHTML = `<b>${h.label[0]}</b><span>${h.label[1]}</span>`;
  b.onclick = () => seeHome(HOMES.indexOf(h));
  $('homes').appendChild(b); });

function seeHome(i) { const h = HOMES[i]; closeTravel(); if (edit) stopEdit(); if (deco) stopDeco(); indoors = false; $('b-deco').style.display = 'none'; $('b-edit').style.display = '';
  const Q = window.__PLOTS[h.plot], s = Q.loc(.8, 9.8), t = Q.loc(0, -1); g.place(s[0], s[1], Math.atan2(-(t[0] - s[0]), -(t[1] - s[1])), .05); snapCam(); }

// handy for checking the build from the browser console
window.__test = { store, sfx, homesPanel, goalsPanel, menuPanel, landsPanel, get guide() { return guideAt; }, goIn, goOut, go, act, openPanel, closePanel, bagPanel, shopPanel, stallPanel, landPanel, boardPanel, startDeco, startEdit, stopEdit, get edit() { return edit; }, get camera() { return camRef; }, set face(v) { face = v; }, groundAt, itemAt, turnIt, select, lands, market, get action() { return action && action.text; }, get V() { return V; } };

// ---------- start: new deed, or carry on ----------
function begin() {
  started = true; $('start').style.display = 'none'; $('deed').style.display = 'none'; $('hud').style.display = 'block';
  avatar.setLook(V.me.look); avatar.setName(V.me.name);
  drawDeed(deedCanvas, { name: V.me.name, date: dateOf(V.deeds[0].signedAt), signed: true }); room.refreshDeed();
  applySettings(); hud(); go({ to: 9 }); g.start(false); applySettings(); seen = { goal: V.goal ? V.goal.no : 99, level: V.level.level, homes: (V.me.homes || []).length };
  // the mouse stays free at the start so the buttons work; click the world to look around with it, Esc frees it again
  const free = () => { if (document.pointerLockElement) document.exitPointerLock(); }; free(); document.addEventListener('pointerlockchange', free, { once: true }); setTimeout(() => document.removeEventListener('pointerlockchange', free), 1500); store.poll(2000);
  if (V.goal && V.goal.no === 1) banner('Your first day', 'Welcome to your land', 'Follow the gold arrow to your first goal.', 'goal');
  else toast(`Welcome back, ${V.me.name}.${V.goal ? ` Your goal: ${V.goal.title.toLowerCase()}.` : ''}`);
}
if (V.me) {
  $('st-title').textContent = `Welcome back, ${V.me.name}`; $('st-text').textContent = 'Your land, crops and stall are as you left them (and kept growing and selling while you were away).';
  $('st-buttons').innerHTML = '<button class="btn" id="cont">Continue</button>'; $('cont').onclick = begin; $('st-title').style.fontSize = 'clamp(30px,6vw,50px)';
} else $('claim').onclick = openDeed;

// ---------- the deed card, with a live preview of your villager ----------
let look = Object.assign({}, DEFAULT_LOOK), pv = null;
function openDeed() {
  $('start').style.display = 'none'; $('deed').style.display = 'block';
  $('d-no').textContent = PLOT.no; $('d-land').textContent = `${PLOT.plot}, ${PLOT.district}`; $('d-size').textContent = PLOT.size; $('d-date').textContent = dateOf(Date.now());
  $('rules').innerHTML = RULES.map(r => `<li>${r}</li>`).join('');
  const swatch = (id, key, list, words) => { const el = $(id); el.innerHTML = list.map(v => `<button aria-pressed="${look[key] === v}" data-v="${v}" aria-label="${key} ${v}"${words ? '' : ` style="background:${v}"`}>${words ? v[0].toUpperCase() + v.slice(1) : ''}</button>`).join('');
    el.onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; look[key] = v; el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
      // a man starts with short hair, a woman with a bun (both can change it)
      if (key === 'body') { look.hair = v === 'male' ? 'short' : 'bun'; $('o-hair').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === look.hair)); }
      pv.av.setLook(look); }; };
  swatch('o-body', 'body', LOOKS.body, true); swatch('o-robe', 'robe', LOOKS.robe); swatch('o-obi', 'obi', LOOKS.obi); swatch('o-hair', 'hair', LOOKS.hair, true); swatch('o-hairCol', 'hairCol', LOOKS.hairCol); swatch('o-hat', 'hat', LOOKS.hat, true);
  const cv = $('preview'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(cv.clientWidth, cv.clientHeight, false);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, cv.clientWidth / cv.clientHeight, .1, 20); cam.position.set(0, 1.15, 4.2); cam.lookAt(0, .9, 0);
  sc.add(new THREE.HemisphereLight('#cfd8ff', '#3a2a40', 1.4)); const kl = new THREE.DirectionalLight('#ffe2c0', 1.6); kl.position.set(2, 3, 3); sc.add(kl);
  const av = makeAvatar(THREE, look, { q: 1.8 }); sc.add(av.group);
  pv = { r, av, on: true }; const loop = () => { if (!pv || !pv.on) return; av.group.rotation.y += .012; av.update(1 / 60, 0); r.render(sc, cam); requestAnimationFrame(loop); }; loop();
}
const canSign = () => { $('sign').disabled = !($('name').value.trim() && $('agree').checked); };
$('name').addEventListener('input', canSign); $('agree').addEventListener('change', canSign);
$('sign').onclick = async () => {
  const name = $('name').value.trim().slice(0, 18); if (!name || !$('agree').checked) return;
  $('sign').disabled = true;
  const r = await store.act('claim', { name, look: Object.assign({}, look) });
  if (!r.ok) { $('sign').disabled = false; return toast(r.msg, true); }
  $('seal').textContent = name.charAt(0).toUpperCase(); $('seal').classList.add('on');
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
