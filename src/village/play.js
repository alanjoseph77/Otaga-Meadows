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
import { CROPS, SAPLINGS, FURNITURE, OUTDOOR, HOUSES, SHOPS, LAND, MARKET, SELL_LIMIT, itemInfo } from '../game/catalog.js';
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

let started = false, indoors = false, view = prefs.view || 'behind', face = 0, action = null, deco = null, edit = null, panelFn = null;
store.on(v => { V = v; lands.forEach(l => l.update(v.plots[l.id]));
  lands.forEach(l => { if (l.beside) starter.setOpen(Math.sign(l.beside), v.plots[l.id].mine && v.plots[9].mine); }); market.update(v); room.setPlaced(v.home.placed); hud(); if (panelFn) panelFn(); });

const camP = new T.Vector3(), camT = new T.Vector3(), tmp = new T.Vector3();

// ---------- each frame: the character, the camera, the market folk, what you can use ----------
window.__onFrame = (dt, m, speed, camera) => {
  market.frame(dt);
  if (!started) return;
  avatar.group.position.set(m.x, m.fy, m.z);
  if (speed > .25) { const want = Math.atan2(m.vx, m.vz); let d = want - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * (1 - Math.exp(-12 * dt)); }
  avatar.group.rotation.y = face; avatar.update(dt, speed);
  findAction(m);
  if (window.__cam) return;                // a fixed camera for screenshots
  const k = 1 - Math.exp(-9 * dt);
  if (indoors) {
    avatar.group.visible = true;
    tmp.set(RX + (m.x - RX) * .35, FY + 4.6, RZ + RD / 2 + 3.3 + (m.z - RZ) * .25); camP.lerp(tmp, k);
    tmp.set(m.x, FY + .8, m.z - .3); camT.lerp(tmp, k); camera.position.copy(camP); camera.lookAt(camT);
    if (deco) moveGhost(m);
  } else if (view === 'behind' || edit) {
    // in Edit land the camera rises and stands back so you can see your land while you arrange it
    avatar.group.visible = true;
    const D = edit ? 7.5 : 3.9, ph = THREE.MathUtils.clamp((edit ? .75 : .3) - m.pitch * .9, edit ? .45 : -.05, 1.15), bx = Math.sin(m.yaw), bz = Math.cos(m.yaw);
    tmp.set(m.x + bx * Math.cos(ph) * D, m.fy + 1.5 + Math.sin(ph) * D, m.z + bz * Math.cos(ph) * D);
    tmp.y = Math.max(tmp.y, window.__height(tmp.x, tmp.z) + .45); camP.lerp(tmp, k);
    camT.lerp(tmp.set(m.x, m.fy + 1.45, m.z), k); camera.position.copy(camP); camera.lookAt(camT);
  } else avatar.group.visible = false;
  if (edit && edit.carry) moveOutGhost(m);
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
    if (edit && edit.carry) { const c = edit.carry;
      a = edit.land ? { text: edit.ok ? `Put the ${c.name} here · R turns it` : `${edit.why} · R turns it`, run: edit.ok ? putDown : null, alt: c.id ? { text: 'Cancel', run: cancelCarry } : null }
        : { text: edit.off ? 'Not your land: you can only build on land you own' : 'Walk onto your land to put it down', run: null, alt: c.id ? { text: 'Cancel', run: cancelCarry } : null }; }
    else for (const l of lands) { if (!l.inside(m.x, m.z, 3)) continue; const [lx, lz] = l.local(m.x, m.z), n = l.near(lx, lz); if (!n) continue; const vp = V.plots[l.id];
      if (edit) { a = vp.mine && n.item ? editAction(l, n.item) : vp.mine ? null : { text: 'Not your land: you can only build on land you own', run: null }; if (a) break; continue; }
      if (n.type === 'sale') a = { text: `${l.label} for sale · ${fmt(vp.price)} coins`, run: () => openPanel(() => landPanel(l.id)) };
      else if (!vp.mine) a = { text: `${vp.ownerName}'s land`, run: null };
      else if (n.type === 'door') a = { text: 'Go inside your hut', run: goIn };
      else if (n.type === 'bed') a = bedAction(l, n.item);
      else if (n.type === 'tree') a = treeAction(l, n.item);
      else if (n.type === 'deco') a = { text: `Your ${OUTDOOR[n.item.kind].name.toLowerCase()} · Edit land to move it`, run: null };
      else if (n.type === 'house') a = { text: 'Your hut · the door is at the front · Edit land to move it', run: null };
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
  if (key !== was) { $('act').style.display = a ? 'flex' : 'none'; $('act-text').innerHTML = a ? (a.run ? '<kbd>E</kbd>' : '') + esc(a.text) : ''; $('act-btn').style.display = a && a.run ? '' : 'none';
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
// in Edit land: E picks a thing up to move it (it keeps its crop or growth), X puts it back in your bag
const thingName = it => it.type === 'house' ? HOUSES[it.kind].name : it.type === 'tree' ? `${treeName(it.kind)} tree` : OUTDOOR[it.kind].name.toLowerCase();
function editAction(l, it) {
  const name = thingName(it), growing = it.type === 'bed' && it.crop && it.crop.stage !== 3;
  const alt = it.type === 'house' ? null : growing ? null : { text: it.type === 'tree' ? 'Dig up (to your bag)' : 'Put in bag', run: () => act('removeOut', { plot: l.id, id: it.id }) };
  return { text: `Move the ${name}${growing ? ' (the crop moves with it)' : ''}`, run: () => carryItem(l, it), alt };
}
function doAction() { if (started && action && action.run && !panelFn) action.run(); }
function doAlt() { if (started && action && action.alt && !panelFn) action.alt.run(); }

// ---------- doing things: every change goes through the game ----------
async function act(name, args) { const r = await store.act(name, args); toast(r.msg, !r.ok); return r; }

// ---------- panels ----------
function openPanel(fn) { panelFn = fn; lastHtml = ''; $('panel').style.display = 'block'; fn(); g.setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
function closePanel() { panelFn = null; $('panel').style.display = 'none'; g.setPaused(false); }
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
  if (b.dataset.act === 'go') return go(args); if (b.dataset.act === 'decorate') { closePanel(); return startDeco(args.item); } if (b.dataset.act === 'deed') return showDeed(V.deeds[args.i]);
  if (b.dataset.act === 'putdown') { closePanel(); return startEdit(args.item); } if (b.dataset.act === 'editdone') { closePanel(); return stopEdit(); }
  if (b.dataset.from) for (const [k, id] of Object.entries(JSON.parse(b.dataset.from))) args[k] = $(id).type === 'checkbox' ? $(id).checked : $(id).value;
  b.disabled = true; const r = await act(b.dataset.act, args); if (r.ok && b.dataset.close) closePanel(); });
const btn = (label, act, args, extra = '') => `<button class="btn sm" data-act="${act}" data-args='${esc(JSON.stringify(args || {}))}' ${extra}>${label}</button>`;
const coin = n => `<span class="coin">${fmt(n)}</span>`;
const bagCount = id => V.bag[id] || 0;

function bagPanel() {
  const groups = { crop: 'Harvest', seed: 'Seeds', sapling: 'Saplings', outdoor: 'For your land', furniture: 'Furniture' }, rows = {};
  Object.entries(V.bag).forEach(([id, n]) => { const info = itemInfo(id); (rows[info.kind] = rows[info.kind] || []).push([id, n, info]); });
  let html = `<p class="note">${V.me ? `${fmt(V.me.coins)} coins.` : ''} Sell your harvest at the market: the general store pays at once, or put it on your own stall for a better price.</p>`;
  if (!Object.keys(rows).length) html += '<p>Your bag is empty.</p>';
  for (const k of Object.keys(groups)) if (rows[k]) html += `<h3>${groups[k]}</h3>` + rows[k].map(([id, n, info]) => `<div class="row"><span><b>${n} ×</b> ${esc(info.name)}</span>${
    k === 'furniture' ? (indoors ? btn('Place', 'decorate', { item: id.slice(2) }) : '<small>place it inside your hut</small>') : (k === 'outdoor' || k === 'sapling') ? (indoors ? '<small>put it down outside</small>' : btn('Put down', 'putdown', { item: id })) : k === 'crop' ? `<small>market ${V.prices[id].market} each</small>` : ''}</div>`).join('');
  draw('Your bag', html);
}
function shopPanel(shop) {
  const S = SHOPS[shop]; let html = '';
  if (shop === 'general') {
    const sold = V.me.sold && V.me.sold.day === V.day ? V.me.sold.n : 0;
    const crops = Object.keys(CROPS).filter(c => bagCount(c));
    html += `<h3>Sell your harvest</h3><p class="note">The store always buys, at ${Math.round(S.buysAt * 100)}% of the fair price. You get more at your own stall. Today: ${sold} of ${SELL_LIMIT} sold here.</p>`;
    html += crops.length ? crops.map(c => `<div class="row"><span><b>${bagCount(c)} ×</b> ${CROPS[c].name}<small> · store ${V.prices[c].store}, market ${V.prices[c].market}</small></span><span>${btn(`Sell 1 · ${coin(V.prices[c].store)}`, 'sell', { item: c, qty: 1 })} ${btn(`Sell all · ${coin(V.prices[c].store * bagCount(c))}`, 'sell', { item: c, qty: bagCount(c) })}</span></div>`).join('') : '<p>Nothing to sell. Harvest your crops first.</p>';
    html += '<h3>Seeds (one bed each)</h3>';
  } else html += '<p class="note">Furniture goes inside your hut: open your bag there and press Place. Garden things go on your land: press Edit land outside.</p><h3>Furniture</h3>';
  html += S.sells.map(id => { const info = itemInfo(id), c = id.startsWith('seed:') ? CROPS[id.slice(5)] : null, sp = id.startsWith('sapling:') ? SAPLINGS[id.slice(8)] : null;
    const sub = c ? `grows in ${gameTime(c.grow)} · ${c.yield} per bed · sells ~${c.base} each` : sp ? 'a grown tree in a game day' : id.startsWith('o:bed') ? 'grow one crop at a time in it' : '';
    const own = bagCount(id) ? ` · you have ${bagCount(id)}` : '';
    return (id === 'sapling:sakura' ? '<h3>Saplings (plant them anywhere on your land)</h3>' : id === 'o:bed' ? '<h3>For your land</h3>' : '') + `<div class="row"><span>${esc(info.name)}<small>${sub ? ' · ' + sub : ''}${own}</small></span><span>${btn(`Buy · ${coin(info.price)}`, 'buy', { shop, item: id, qty: 1 })}${c ? ' ' + btn(`× 5 · ${coin(info.price * 5)}`, 'buy', { shop, item: id, qty: 5 }) : ''}</span></div>`; }).join('');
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
  draw('Edit land', `<p class="note">Arrange your land: walk up to anything (your hut too) and press E to pick it up, walk to where you want it and press E again. R turns it, Esc puts it back. X puts a thing in your bag. You can only build on land you own; the path from the gate and the way through to the next plot stay clear.</p><p class="note">Or choose something from your bag to put down:</p>`
    + (ids.length ? ids.map(id => `<div class="row"><span><b>${V.bag[id]} ×</b> ${esc(itemInfo(id).name)}</span>${btn('Put down', 'putdown', { item: id })}</div>`).join('')
      : '<p>Nothing to put down. Garden beds, lanterns, benches and more are at Home &amp; garden in the market; saplings at the general store.</p>')
    + `<p>${btn('Done editing', 'editdone', {})}</p>`);
}
function landPanel(id) {
  const L = LAND[id], vp = V.plots[id];
  if (vp.owner) return draw(L.label, `<p>${esc(vp.ownerName)} owns this land.</p>`);
  const touches = V.me.plots.includes(L.needs);
  draw(`Buy ${L.label}`, `<div class="paper"><h2>Land Deed</h2><div class="sub">Sold by the village of Otaga Meadows</div>
    <dl><dt>Land</dt><dd>${L.label}, ${L.district}</dd><dt>Size</dt><dd>16 m × 14 m · ${id === 9 ? '' : '12 garden beds, room for trees'}</dd><dt>Price</dt><dd>${fmt(L.price)} game coins</dd><dt>Holder</dt><dd>${esc(V.me.name)}</dd></dl>
    <p class="may">The same rules as your first deed apply. Game coins only: land can never be bought or sold for real money.</p>
    ${touches ? '' : `<p class="warn">You can only buy land that touches yours. Buy ${LAND[L.needs].label} first.</p>`}
    <label class="agree"><input type="checkbox" id="l-agree"> I agree to the deed's rules</label>
    ${btn(`Sign and pay ${fmt(L.price)} coins`, 'buyPlot', { plot: id }, `data-from='{"agree":"l-agree"}' data-close="1"${touches && V.me.coins >= L.price ? '' : ' disabled'}`)}
    <small>${V.me.coins >= L.price ? '' : `You have ${fmt(V.me.coins)} coins. `}</small></div>`);
}
function stallPanel(i) {
  const s = V.stalls[i];
  if (s.forSale) return draw('A stall of your own', `<p>Sell your harvest here at your own prices. Villagers walking the market buy from it, even while you are away. Price it near the market price and it sells fast; price it high and it sells slowly.</p>
    <p class="note">${fmt(s.price)} coins, once. The market keeps ${MARKET.fee * 100}% of each sale. Room for ${MARKET.slots} kinds of crop at once.</p>${V.me.stall ? '<p>You already have a stall.</p>' : btn(`Buy the stall · ${coin(s.price)}`, 'buyStall', { stall: s.id })}`);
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
  <div class="row"><span>Get 1,000 coins</span>${btn('+1,000', 'testCoins')}</div><div class="row"><span>Skip ahead one game hour (crops grow, stalls sell)</span>${btn('Skip 1 h', 'testSkip', { hours: 1 })}</div>
  <div class="row"><span>Skip ahead a game day</span>${btn('Skip 24 h', 'testSkip', { hours: 24 })}</div><div class="row"><span>Start again with a new deed</span><button class="ghost" id="t-reset">Reset this browser</button></div>`);
  $('t-reset').onclick = () => { if (confirm('Delete your test village in this browser and start again?')) { localStorage.removeItem('otaga-meadows-world-1'); location.reload(); } }; }

// ---------- decorating inside the hut ----------
function startDeco(item) { if (!indoors) return toast('Go inside your hut to place furniture.'); deco = { item, rot: 0, lx: 0, lz: 0, ok: false, ghost: room.setGhost(item) }; $('b-deco').textContent = 'Cancel placing'; $('b-rot').style.display = 'block'; }
function stopDeco() { deco = null; room.setGhost(null); $('b-deco').textContent = 'Decorate'; $('b-rot').style.display = 'none'; }
function moveGhost(m) { const lx = m.x - RX - Math.sin(face) * -.85, lz = m.z - RZ - Math.cos(face) * -.85;
  deco.lx = Math.round(lx * 4) / 4; deco.lz = Math.round(lz * 4) / 4; deco.ok = room.canPlace(deco.item, deco.lx, deco.lz);
  deco.ghost.position.set(deco.lx, FY, deco.lz); deco.ghost.rotation.y = deco.rot * Math.PI / 2; deco.ghost.visible = true;
  deco.ghost.traverse(o => { if (o.isMesh) o.material.emissive && o.material.emissive.set(deco.ok ? '#000000' : '#801010'); }); }
// ---------- editing your land outside ----------
// edit.carry: what you are carrying: { type, kind, name } and either item (from your bag) or plot + id (moving it)
const carryOf = item => { const [k, v] = item.split(':'); return { type: k === 'sapling' ? 'tree' : v === 'bed' ? 'bed' : 'deco', kind: v, item, name: itemInfo(item).name.toLowerCase() }; };
function startEdit(item) { if (indoors) return toast('Go outside to edit your land.');
  if (edit) dropCarry();
  edit = { carry: item ? carryOf(item) : null, rot: 0, land: null, ghost: null, ok: false, why: '', off: false };
  $('b-edit').textContent = 'Done editing'; $('b-rot').style.display = item ? 'block' : 'none';
  if (!item) { openPanel(editPanel); toast('Edit land: walk up to anything and press E to move it.'); } }
function stopEdit() { if (edit) dropCarry(); edit = null; $('b-edit').textContent = 'Edit land'; $('b-rot').style.display = 'none'; }
// stop carrying: the ghost goes, and a thing you were moving shows in its old place again
function dropCarry() { if (edit.land) edit.land.setGhost(null); lands.forEach(l => l.hold(null)); edit.land = null; edit.ghost = null; edit.carry = null; $('b-rot').style.display = 'none'; }
function carryItem(l, it) { edit.carry = { type: it.type, kind: it.kind, name: thingName(it), plot: l.id, id: it.id }; edit.rot = it.rot; l.hold(it.id); $('b-rot').style.display = 'block';
  toast(`Carrying the ${thingName(it)}. Walk to where you want it and press E. R turns it, Esc puts it back.`); }
function cancelCarry() { dropCarry(); toast('Put it back where it was.'); }
// the ghost stands on the ground in front of you, on whichever of your plots that is
function moveOutGhost(m) {
  const c = edit.carry, f = footprint(c.type, c.kind, 0, 0, edit.rot), reach = Math.max(1.4, Math.max(f.x1 - f.x0, f.z1 - f.z0) / 2 + .9);
  const tx = m.x + Math.sin(face) * reach, tz = m.z + Math.cos(face) * reach;
  const land = lands.find(l => V.plots[l.id].mine && l.inside(tx, tz));
  edit.off = !land && lands.some(l => l.inside(tx, tz));
  if (land !== edit.land) { if (edit.land) edit.land.setGhost(null); edit.land = land || null; edit.ghost = land ? land.setGhost(c.type, c.kind) : null; }
  if (!land) return;
  const [lx, lz] = land.local(tx, tz); edit.x = Math.round(lx * 4) / 4; edit.z = Math.round(lz * 4) / 4;
  edit.why = placeProblem(land.id, c.type, c.kind, edit.x, edit.z, edit.rot, land.items, c.id) || ''; edit.ok = !edit.why;
  edit.ghost.move(edit.x, edit.z, edit.rot, edit.ok);
}
async function putDown() { const c = edit.carry;
  if (c.id) { const r = await act('moveOut', { plot: c.plot, id: c.id, toPlot: edit.land.id, x: edit.x, z: edit.z, rot: edit.rot }); if (r.ok && edit) dropCarry(); return; }
  const r = await act('placeOut', { plot: edit.land.id, item: c.item, x: edit.x, z: edit.z, rot: edit.rot });
  if (r.ok && edit && !V.bag[c.item]) dropCarry(); }
async function placeIt() { const r = await act('place', { item: deco.item, x: deco.lx, z: deco.lz, rot: deco.rot }); if (r.ok) stopDeco(); }

// ---------- moving about ----------
function goIn() { if (edit) stopEdit(); indoors = true; g.place(RX + SPOTS.door[0], RZ + SPOTS.door[1] - .25, 0, 0); camP.set(RX, FY + 4.6, RZ + RD / 2 + 3.3); camT.set(RX, FY + .8, RZ); $('b-deco').style.display = 'block'; $('b-edit').style.display = 'none'; toast('Your hut. Open your bag and press Place to put furniture in.'); }
// out of the door, wherever your house stands now, facing away from it
function goOut() { if (deco) stopDeco(); indoors = false; $('b-deco').style.display = 'none'; $('b-edit').style.display = '';
  const l = lands.find(l => V.plots[l.id].mine && l.door()) || starter, d = l.door(); if (!d) return go({ to: 9 });
  const a = d.rot * Math.PI / 2, w = l.world(d.lx + Math.sin(a) * .3, d.lz + Math.cos(a) * .3), yaw = l.ry + a + Math.PI; g.place(w[0], w[1], yaw, .05); face = yaw + Math.PI; snapCam(); }
async function rest() { const r = await store.act('testSkip', { hours: 8 }); toast(r.ok ? 'You slept for eight game hours. Your crops grew and your stall kept selling.' : r.msg); }
function showDeed(d) { if (!d) return; drawDeed(deedCanvas, { name: d.name, date: dateOf(d.signedAt), signed: true, land: { no: d.no, plot: d.label, district: d.district } }); room.refreshDeed();
  $('view-img').src = deedCanvas.toDataURL('image/png'); $('view').style.display = 'grid'; g.setPaused(true);
  if (V.deeds[0] && d !== V.deeds[0]) setTimeout(() => { drawDeed(deedCanvas, { name: V.deeds[0].name, date: dateOf(V.deeds[0].signedAt), signed: true }); room.refreshDeed(); }, 50); }
$('view-close').onclick = () => { $('view').style.display = 'none'; if (!panelFn) g.setPaused(false); };
function snapCam() { camP.set(me.x + Math.sin(me.yaw) * 3.6, me.fy + 2.6, me.z + Math.cos(me.yaw) * 3.6); camT.set(me.x, me.fy + 1.45, me.z); }
function placeAt(lx, lz, from, ry) { if (deco) stopDeco(); indoors = false; $('b-deco').style.display = 'none'; $('b-edit').style.display = ''; const w = from.world(lx, lz); g.place(w[0], w[1], ry, .05); face = ry + Math.PI; snapCam(); }
function go({ to }) { closePanel(); if (to === 'market') placeAt(0, 6.6, market, market.ry); else placeAt(0, FZ + 1.8, lands.find(l => l.id === to) || starter, (lands.find(l => l.id === to) || starter).ry); }

let toastT = 0;
function toast(t, bad) { const el = $('toast'); el.textContent = t; el.classList.toggle('bad', !!bad); el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => el.style.display = 'none', 4200); }
function hud() { if (!V.me) return; $('coins').textContent = fmt(V.me.coins); $('who').textContent = V.me.name; $('b-view').textContent = view === 'behind' ? 'View: behind' : 'View: eyes';
  const n = Object.values(V.bag).reduce((a, b) => a + b, 0); $('bag-n').textContent = n; }

addEventListener('keydown', e => { if (!started || e.target.closest('input,select')) return;
  if (e.code === 'Escape' && panelFn) return closePanel();
  if (e.code === 'KeyE') doAction(); if (e.code === 'KeyV') toggleView(); if (e.code === 'KeyB' && !panelFn) openPanel(bagPanel); if (e.code === 'KeyR' && deco) deco.rot = (deco.rot + 1) % 4; if (e.code === 'KeyR' && edit && edit.carry) edit.rot = (edit.rot + 1) % 4;
  if (e.code === 'KeyX') doAlt();
  if (e.code === 'Escape' && edit && !panelFn) { if (edit.carry) cancelCarry(); else stopEdit(); } });
$('act-btn').onclick = e => { e.stopPropagation(); doAction(); }; $('act-alt').onclick = e => { e.stopPropagation(); doAlt(); };
function toggleView() { view = view === 'behind' ? 'eyes' : 'behind'; prefs.view = view; savePrefs(); hud(); if (view === 'behind') snapCam(); }
$('b-view').onclick = toggleView; $('b-home').onclick = () => go({ to: 9 }); $('b-market').onclick = () => go({ to: 'market' });
$('b-bag').onclick = () => openPanel(bagPanel); $('b-deed').onclick = () => openPanel(deedsPanel); $('b-test').onclick = () => openPanel(testPanel);
$('b-deco').onclick = () => { if (deco) stopDeco(); else openPanel(bagPanel); }; $('b-rot').onclick = () => { if (deco) deco.rot = (deco.rot + 1) % 4; if (edit && edit.carry) edit.rot = (edit.rot + 1) % 4; };
$('b-edit').onclick = () => { if (edit) stopEdit(); else startEdit(); };
$('b-homes').onclick = () => $('homes').classList.toggle('open');
HOMES.forEach(h => { const b = document.createElement('button'); b.innerHTML = `<b>${h.label[0]}</b><span>${h.label[1]}</span>`;
  b.onclick = () => { $('homes').classList.remove('open'); indoors = false; const Q = window.__PLOTS[h.plot], s = Q.loc(.8, 9.8), t = Q.loc(0, -1); g.place(s[0], s[1], Math.atan2(-(t[0] - s[0]), -(t[1] - s[1])), .05); snapCam(); };
  $('homes').appendChild(b); });

// handy for checking the build from the browser console
window.__test = { store, goIn, goOut, go, act, openPanel, closePanel, bagPanel, shopPanel, stallPanel, landPanel, boardPanel, startDeco, startEdit, stopEdit, get edit() { return edit; }, set face(v) { face = v; }, lands, market, get action() { return action && action.text; }, get V() { return V; } };

// ---------- start: new deed, or carry on ----------
function begin() {
  started = true; $('start').style.display = 'none'; $('deed').style.display = 'none'; $('hud').style.display = 'block';
  avatar.setLook(V.me.look); avatar.setName(V.me.name);
  drawDeed(deedCanvas, { name: V.me.name, date: dateOf(V.deeds[0].signedAt), signed: true }); room.refreshDeed();
  hud(); go({ to: 9 }); g.start(false); store.poll(2000);
  toast(`Welcome, ${V.me.name}. Plant and water your beds, then sell the harvest at the market across the lane.`);
}
if (V.me) {
  $('st-title').textContent = `Welcome back, ${V.me.name}`; $('st-text').textContent = 'Your land, crops and stall are as you left them (and kept growing and selling while you were away).';
  $('st-buttons').innerHTML = '<button class="btn" id="cont">Continue</button>'; $('cont').onclick = begin;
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
