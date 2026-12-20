// Every change to coins, items, land and the market happens here, on "the server".
// Each action is (db, uid, args, now) -> message, and throws GameError when it is not allowed.
// Today `db` lives in the browser (backend/local.js); later each action becomes a Cloud Function
// working on Firestore documents of the same shape (see docs/game-structure.md).
import { START, CROPS, SAPLINGS, FURNITURE, OUTDOOR, HOUSES, SHOPS, SELL_LIMIT, RESALE, LAND, LAYOUTS, MARKET, itemInfo } from './catalog.js';
import { cropState, treeState, gameDay, gameSecs, marketPrice, storePrice, buyerRate, placeProblem } from './rules.js';

export class GameError extends Error {}
const no = msg => { throw new GameError(msg); };
const int = (v, lo, hi) => { v = Math.floor(Number(v)); if (!Number.isFinite(v) || v < lo || v > hi) no('That number is not allowed.'); return v; };

export function emptyDB(scale) {
  return { meta: { version: 3, scale, offset: 0, seq: 1 }, players: {}, plots: {}, inventory: {}, homes: {}, deeds: {},
    market: { pressure: {}, last: 0, day: 0, stalls: Object.fromEntries(MARKET.stalls.map(s => [s.id, { owner: null, slots: Array(MARKET.slots).fill(null), till: 0 }])) }, trades: [] };
}
const player = (db, uid) => db.players[uid] || no('Sign the land deed first.');
const bag = (db, uid) => db.inventory[uid] || (db.inventory[uid] = {});
const take = (db, uid, item, n) => { const b = bag(db, uid); if ((b[item] || 0) < n) no(`You don't have ${n} × ${itemInfo(item).name.toLowerCase()}.`); b[item] -= n; if (!b[item]) delete b[item]; };
const give = (db, uid, item, n) => { const b = bag(db, uid); b[item] = (b[item] || 0) + n; };
const pay = (p, n) => { if (p.coins < n) no(`You need ${n.toLocaleString()} coins; you have ${p.coins.toLocaleString()}.`); p.coins -= n; };
const log = (db, t) => { db.trades.unshift(t); db.trades.length = Math.min(db.trades.length, 200); };
function ownPlot(db, uid, id) { const pl = db.plots[id]; if (!pl || pl.owner !== uid) no('That land is not yours.'); return pl; }
// a plot's items: [{ id, type: 'house'|'bed'|'tree'|'deco', kind, x, z, rot, crop?: { crop, at, wateredAt }, at?, grown? }]
function newPlot(db, uid, id) { const L = LAND[id], m = L.mirror ? -1 : 1;
  return { owner: uid, items: LAYOUTS[L.layout].items.map(it => ({ ...it, x: it.x * m, id: 'i' + db.meta.seq++ })) }; }
const itemOf = (pl, id) => pl.items.find(it => it.id === id) || no('That is not there any more.');
const bedOf = (pl, id) => { const it = itemOf(pl, id); if (it.type !== 'bed') no('That is not a garden bed.'); return it; };
// saves from the first test build kept beds and trees in fixed slots: move them onto the new free layout
export function migrate(db) {
  if (db.meta.version === 1) { for (const id in db.plots) { const pl = db.plots[id], old = pl; const fresh = newPlot(db, pl.owner, id);
      const beds = fresh.items.filter(it => it.type === 'bed'); (old.beds || []).forEach((b, i) => { if (b && beds[i]) beds[i].crop = b; });
      const trees = fresh.items.filter(it => it.type === 'tree'); (old.trees || []).forEach((t, i) => { if (t && trees[i]) Object.assign(trees[i], { kind: t.kind, at: t.at, grown: t.grown }); });
      db.plots[id] = fresh; }
    db.meta.version = 2; }
  // version 2 had the hut fixed in place: it is now an item you can move
  if (db.meta.version === 2) { for (const id in db.plots) { const pl = db.plots[id], H = LAYOUTS[LAND[id].layout].items.find(it => it.type === 'house');
      if (H && !pl.items.some(it => it.type === 'house')) pl.items.unshift({ ...H, id: 'i' + db.meta.seq++ }); }
    db.meta.version = 3; }
  return db;
}
function deed(db, uid, id, name, now) { const d = `SH-${LAND[id].label.split(' ')[1].padStart(4, '0')}`; db.deeds[d] = { uid, plot: id, name, signedAt: now, terms: 'draft-1' }; return d; }

// ----- the market moves on between actions: prices by the day, and villagers buying at player stalls -----
export function tick(db, now) {
  const day = gameDay(db, now), M = db.market;
  if (M.day !== day) { const gone = Math.max(1, day - M.day); for (const k in M.pressure) M.pressure[k] *= Math.pow(.5, gone); M.day = day; }
  const hours = M.last ? Math.min(48, gameSecs(db, now - M.last) / 3600) : 0; M.last = now;
  if (hours <= 0) return;
  for (const id in M.stalls) { const st = M.stalls[id]; if (!st.owner) continue;
    st.slots.forEach((sl, i) => { if (!sl) return; const crop = sl.item, mkt = marketPrice(db, crop, day);
      // villagers arrive at random (a Poisson count with the rate for this price); each takes 1 to 3
      const rnd = () => (st.rnd = ((st.rnd || 7) * 16807) % 2147483647) / 2147483647;
      const L = Math.exp(-Math.min(50, buyerRate(sl.price, mkt, MARKET.buyersPerHour) * hours));
      let k = 0, pr = rnd(), n = 0; while (pr > L && k < 500) { k++; pr *= rnd(); }
      for (let j = 0; j < k && sl.qty > 0; j++) { const u = Math.min(sl.qty, 1 + Math.floor(rnd() * 3)); sl.qty -= u; n += u; }
      if (!n) return;
      const earned = Math.floor(n * sl.price * (1 - MARKET.fee)); st.till += earned; sl.sold = (sl.sold || 0) + n;
      M.pressure[crop] = (M.pressure[crop] || 0) + n;
      log(db, { at: now, uid: st.owner, where: 'stall', item: crop, qty: n, price: sl.price, coins: earned });
      if (!sl.qty) st.slots[i] = null; });
  }
}

export const ACTIONS = {
  // the land deed: one free starter plot per account
  claim(db, uid, { name, look }, now) {
    if (db.players[uid]) no('You already have a plot.');
    name = String(name || '').trim().slice(0, 18); if (!name) no('Write your village name on the deed.');
    if (db.plots[9] && db.plots[9].owner) no('That plot was just taken. Pick another.');
    db.players[uid] = { uid, name, look, coins: START.coins, createdAt: now, plots: [9], stall: null, sold: { day: -1, n: 0 } };
    db.plots[9] = newPlot(db, uid, 9); db.inventory[uid] = { ...START.bag }; db.homes[uid] = { placed: [] };
    const d = deed(db, uid, 9, name, now); db.players[uid].deeds = [d];
    return `Welcome to your land, ${name}.`;
  },
  // farming: beds are items on your land
  plant(db, uid, { plot, id, crop }, now) {
    const b = bedOf(ownPlot(db, uid, plot), id); if (!CROPS[crop]) no('Unknown crop.');
    if (b.crop) no('Something is already growing there.');
    take(db, uid, 'seed:' + crop, 1); b.crop = { crop, at: now };
    return `Planted ${CROPS[crop].name.toLowerCase()}. Water it so it grows at full speed.`;
  },
  water(db, uid, { plot, id }, now) {
    const b = bedOf(ownPlot(db, uid, plot), id).crop; if (!b) no('Nothing is planted there.');
    if (b.wateredAt) no('Already watered.'); if (cropState(db, b, now).stage >= 2) no('It is ready; no need to water.');
    b.wateredAt = now; return 'Watered. It now grows at full speed.';
  },
  harvest(db, uid, { plot, id }, now) {
    const bed = bedOf(ownPlot(db, uid, plot), id), b = bed.crop; if (!b) no('Nothing is planted there.');
    const st = cropState(db, b, now);
    if (st.stage === 3) { bed.crop = null; return 'The crop had wilted. You cleared the bed.'; }
    if (st.stage !== 2) no('Not ready yet.');
    const c = CROPS[b.crop]; give(db, uid, b.crop, c.yield); bed.crop = null;
    return `Picked ${c.yield} × ${c.name.toLowerCase()}. Sell them at the market.`;
  },
  // your land: put things down anywhere free, pick them up again (back into your bag)
  placeOut(db, uid, { plot, item, x, z, rot }, now) {
    const pl = ownPlot(db, uid, plot); item = String(item); const [k, v] = item.split(':');
    const type = k === 'sapling' ? 'tree' : k === 'o' ? (v === 'bed' ? 'bed' : 'deco') : null;
    if (!type || (type === 'tree' ? !SAPLINGS[v] : !OUTDOOR[v])) no('That cannot go on your land.');
    x = Math.round(Number(x) * 4) / 4; z = Math.round(Number(z) * 4) / 4; rot = int(rot, 0, 3); if (!Number.isFinite(x) || !Number.isFinite(z)) no('Pick a spot on your land.');
    const why = placeProblem(Number(plot), type, v, x, z, rot, pl.items); if (why) no(why);
    take(db, uid, item, 1); const it = { id: 'i' + db.meta.seq++, type, kind: v, x, z, rot };
    if (type === 'tree') it.at = now; pl.items.push(it);
    return type === 'tree' ? `Planted a ${SAPLINGS[v].name.toLowerCase()}. It grows into a young tree in a day.` : `Put down the ${OUTDOOR[v].name.toLowerCase()}.`;
  },
  // move something already on your land, to another spot on it or onto another plot you own; it keeps its crop or growth
  moveOut(db, uid, { plot, id, toPlot, x, z, rot }) {
    const from = ownPlot(db, uid, plot), it = itemOf(from, id); toPlot = toPlot == null ? plot : toPlot; const to = ownPlot(db, uid, toPlot);
    x = Math.round(Number(x) * 4) / 4; z = Math.round(Number(z) * 4) / 4; rot = int(rot, 0, 3); if (!Number.isFinite(x) || !Number.isFinite(z)) no('Pick a spot on your land.');
    const why = placeProblem(Number(toPlot), it.type, it.kind, x, z, rot, to.items, it.id); if (why) no(why);
    if (to !== from) { from.items = from.items.filter(o => o !== it); to.items.push(it); }
    Object.assign(it, { x, z, rot });
    return `Moved the ${it.type === 'house' ? HOUSES[it.kind].name : it.type === 'tree' ? 'tree' : OUTDOOR[it.kind].name.toLowerCase()}.`;
  },
  removeOut(db, uid, { plot, id }, now) {
    const pl = ownPlot(db, uid, plot), it = itemOf(pl, id);
    if (it.type === 'house') no('Your house stays on your land. Move it instead.');
    if (it.type === 'bed' && it.crop && cropState(db, it.crop, now).stage !== 3) no('Something is growing in it. Harvest it first.');
    pl.items = pl.items.filter(x => x !== it);
    if (it.type === 'tree') { give(db, uid, 'sapling:' + it.kind, 1); return `Dug up the ${it.kind === 'pine' ? 'pine' : it.kind === 'maple' ? 'maple' : 'cherry'} tree. It is back in your bag as a sapling.`; }
    give(db, uid, 'o:' + it.kind, 1); return `Picked up the ${OUTDOOR[it.kind].name.toLowerCase()}. It is in your bag.`;
  },
  // shops: fixed prices
  buy(db, uid, { shop, item, qty }) {
    const p = player(db, uid), S = SHOPS[shop]; if (!S || !S.sells.includes(item)) no('That shop does not sell this.');
    qty = int(qty, 1, 99); const cost = itemInfo(item).price * qty; pay(p, cost); give(db, uid, item, qty);
    return `Bought ${qty} × ${itemInfo(item).name.toLowerCase()} for ${cost.toLocaleString()} coins.`;
  },
  sell(db, uid, { item, qty }, now) {
    const p = player(db, uid); if (!CROPS[item]) no('The store only buys crops.'); qty = int(qty, 1, 999);
    const day = gameDay(db, now); if (p.sold.day !== day) p.sold = { day, n: 0 };
    if (p.sold.n + qty > SELL_LIMIT) no(`The store takes at most ${SELL_LIMIT} crops a day from one villager.`);
    take(db, uid, item, qty); const each = storePrice(item, SHOPS.general.buysAt), got = each * qty; p.coins += got; p.sold.n += qty;
    db.market.pressure[item] = (db.market.pressure[item] || 0) + qty * .5;
    log(db, { at: now, uid, where: 'store', item, qty, price: each, coins: got });
    return `Sold ${qty} × ${CROPS[item].name.toLowerCase()} to the store for ${got} coins.`;
  },
  // a shop buys back the things it sells, at half price
  sellBack(db, uid, { shop, item, qty }, now) {
    const p = player(db, uid), S = SHOPS[shop]; if (!S || !S.sells.includes(item)) no('This shop does not buy that back.');
    qty = int(qty, 1, 99); take(db, uid, item, qty); const each = Math.floor(itemInfo(item).price * RESALE), got = each * qty; p.coins += got;
    log(db, { at: now, uid, where: shop, item, qty, price: each, coins: got });
    return `Sold ${qty} × ${itemInfo(item).name.toLowerCase()} back to the shop for ${got.toLocaleString()} coins.`;
  },
  // land next door, with its own deed
  buyPlot(db, uid, { plot, agree }, now) {
    const p = player(db, uid), L = LAND[plot]; if (!L || !L.price) no('That land is not for sale.');
    if (db.plots[plot] && db.plots[plot].owner) no('Someone already owns that land.');
    if (!p.plots.includes(L.needs)) no(`You can only buy land that touches yours. Buy ${LAND[L.needs].label} first.`);
    if (!agree) no('Sign the deed to buy the land.');
    pay(p, L.price); db.plots[plot] = newPlot(db, uid, plot); p.plots.push(plot); p.deeds.push(deed(db, uid, plot, p.name, now));
    return `${L.label} is yours. Its deed is in your house.`;
  },
  // a stall of your own on the market street
  buyStall(db, uid, { stall }) {
    const p = player(db, uid), S = MARKET.stalls.find(s => s.id === stall); if (!S || !S.price) no('That stall is not for sale.');
    if (p.stall) no('You already have a stall.'); if (db.market.stalls[stall].owner) no('Someone already owns that stall.');
    pay(p, S.price); db.market.stalls[stall].owner = uid; p.stall = stall;
    return 'The stall is yours. Put crops on it and set your prices.';
  },
  list(db, uid, { slot, item, qty, price }) {
    const p = player(db, uid); if (!p.stall) no('Buy a stall first.'); const st = db.market.stalls[p.stall];
    slot = int(slot, 0, MARKET.slots - 1); if (st.slots[slot]) no('That space on the counter is taken.'); if (!CROPS[item]) no('Stalls sell crops for now.');
    qty = int(qty, 1, 999); price = int(price, 1, CROPS[item].base * 10); take(db, uid, item, qty);
    st.slots[slot] = { item, qty, price, sold: 0 }; return `${qty} × ${CROPS[item].name.toLowerCase()} on your stall at ${price} each.`;
  },
  unlist(db, uid, { slot }) {
    const p = player(db, uid); if (!p.stall) no('You have no stall.'); const st = db.market.stalls[p.stall]; slot = int(slot, 0, MARKET.slots - 1);
    const sl = st.slots[slot]; if (!sl) no('Nothing there.'); give(db, uid, sl.item, sl.qty); st.slots[slot] = null; return 'Took the rest back into your bag.';
  },
  collect(db, uid) {
    const p = player(db, uid); if (!p.stall) no('You have no stall.'); const st = db.market.stalls[p.stall];
    if (!st.till) no('No takings yet.'); const n = st.till; p.coins += n; st.till = 0; return `Collected ${n.toLocaleString()} coins from your stall.`;
  },
  // furniture inside your house
  place(db, uid, { item, x, z, rot }) {
    player(db, uid); const f = String(item).replace(/^f:/, ''); if (!FURNITURE[f]) no('That cannot go in the house.');
    x = Number(x); z = Number(z); if (!(Math.abs(x) <= 2.0 && Math.abs(z) <= 1.6)) no('It has to stand inside the room.');   // room.js PLACE
    take(db, uid, 'f:' + f, 1); const h = db.homes[uid]; const id = 'p' + db.meta.seq++;
    h.placed.push({ id, item: f, x: Math.round(x * 4) / 4, z: Math.round(z * 4) / 4, rot: int(rot, 0, 3) }); return `Placed the ${FURNITURE[f].name.toLowerCase()}.`;
  },
  pickup(db, uid, { id }) {
    player(db, uid); const h = db.homes[uid], i = h.placed.findIndex(p => p.id === id); if (i < 0) no('Nothing there.');
    const [p] = h.placed.splice(i, 1); give(db, uid, 'f:' + p.item, 1); return `Put the ${FURNITURE[p.item].name.toLowerCase()} back in your bag.`;
  },
  // test build only: these do not exist in the real game
  testCoins(db, uid) { player(db, uid).coins += 1000; return 'Test: +1,000 coins.'; },
  testSkip(db, uid, { hours }) { db.meta.offset += int(hours, 1, 48) * 3600 * 1000 / db.meta.scale; return `Test: skipped ${hours} game hours.`; },
};

// What one player sees: their own data, the land around them, the market today.
export function view(db, uid, now) {
  const p = db.players[uid] || null, day = gameDay(db, now);
  const plots = {};
  for (const id of Object.keys(LAND)) { const pl = db.plots[id], L = LAND[id];
    plots[id] = { id: Number(id), ...L, owner: pl ? pl.owner : null, ownerName: pl && db.players[pl.owner] ? db.players[pl.owner].name : null, mine: !!(pl && pl.owner === uid),
      items: pl ? pl.items.map(it => ({ id: it.id, type: it.type, kind: it.kind, x: it.x, z: it.z, rot: it.rot,
        ...(it.type === 'bed' ? { crop: it.crop ? { crop: it.crop.crop, ...cropState(db, it.crop, now) } : null } : it.type === 'tree' ? { tree: treeState(db, it, now) } : {}) })) : null }; }
  const stalls = MARKET.stalls.map(s => { const st = db.market.stalls[s.id], own = st.owner;
    return { ...s, ownerUid: own, ownerName: own ? (db.players[own] ? db.players[own].name : '?') : s.owner || null, mine: own === uid, forSale: !!s.price && !own,
      slots: own ? st.slots : null, till: own === uid ? st.till : 0 }; });
  const prices = Object.fromEntries(Object.keys(CROPS).map(c => [c, { market: marketPrice(db, c, day), store: storePrice(c, SHOPS.general.buysAt), yesterday: marketPrice(db, c, day - 1) }]));
  return { now, scale: db.meta.scale, day, me: p && { ...p }, bag: p ? { ...bag(db, uid) } : {}, plots, stalls, prices,
    home: p ? db.homes[uid] : { placed: [] }, deeds: p ? p.deeds.map(no => ({ no, ...db.deeds[no], ...LAND[db.deeds[no].plot] })) : [],
    trades: db.trades.filter(t => t.uid === uid).slice(0, 12) };
}
