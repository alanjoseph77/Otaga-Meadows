// Pure game rules: how crops grow, when trees are ready, what the market pays. No DOM, no 3D, no storage,
// so the same file can run in the browser now and in Cloud Functions later.
import { CROPS, SAPLINGS, WILT_AFTER, DRY_RATE, DAY, OUTDOOR, TREE_SIZE, HOUSES, PLOT_GEO, keepClear } from './catalog.js';

// game seconds that pass in `ms` real milliseconds
export const gameSecs = (db, ms) => Math.max(0, ms) / 1000 * db.meta.scale;
export const gameDay = (db, now) => Math.floor(now / 1000 * db.meta.scale / DAY);

// A bed: { crop, at, wateredAt? }. Until watered it grows at DRY_RATE.
// stage: 0 sprout, 1 growing, 2 ready, 3 wilted. left: real seconds until ready.
export function cropState(db, bed, now) {
  if (!bed) return { stage: -1 };
  const c = CROPS[bed.crop], w = bed.wateredAt;
  const dry = gameSecs(db, (w ? Math.min(w, now) : now) - bed.at) * DRY_RATE, wet = w ? gameSecs(db, now - w) : 0, grown = dry + wet;
  const p = grown / c.grow, rate = (w ? 1 : DRY_RATE) * db.meta.scale;
  if (p < 1) return { stage: p < .5 ? 0 : 1, p, watered: !!w, left: Math.ceil((c.grow - grown) / rate) };
  return { stage: grown - c.grow > WILT_AFTER ? 3 : 2, p: 1, watered: !!w, left: 0 };
}

// A tree spot: { kind, at, grown? } -> stage 0 sapling, 1 grown tree
export function treeState(db, t, now) {
  if (!t) return { stage: -1 };
  if (t.grown) return { stage: 1, kind: t.kind };
  const left = SAPLINGS[t.kind].grow - gameSecs(db, now - t.at);
  return left <= 0 ? { stage: 1, kind: t.kind } : { stage: 0, kind: t.kind, left: Math.ceil(left / db.meta.scale) };
}

// Market price of one crop today: moves a little each day around its fair price, and dips when
// lots has been sold lately (pressure, which fades day by day).
function hash(a, b) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }
const cropNo = Object.fromEntries(Object.keys(CROPS).map((k, i) => [k, i + 1]));
export function marketPrice(db, crop, day) {
  const r = (hash(day, cropNo[crop]) + hash(day - 1, cropNo[crop]) + hash(day - 2, cropNo[crop])) / 3;
  const pressure = (db.market.pressure && db.market.pressure[crop]) || 0;
  return Math.max(1, Math.round(CROPS[crop].base * (.82 + .42 * r) * (1 - Math.min(.3, pressure * .004))));
}
export const storePrice = (crop, buysAt) => Math.max(1, Math.floor(CROPS[crop].base * buysAt));

// How many villagers stop at a stall slot per game hour, given its price against the market price.
export function buyerRate(price, market, perHour) { return perHour * Math.exp(-3.2 * (price / market - 1)); }

// ----- placing things on your land -----
// The ground an item covers: a rectangle in plot coordinates (rot 1 and 3 turn it a quarter).
export function footprint(type, kind, x, z, rot) {
  const f = type === 'tree' ? TREE_SIZE : type === 'house' ? HOUSES[kind] : OUTDOOR[kind]; const turn = rot % 2 === 1, w = turn ? f.d : f.w, d = turn ? f.w : f.d;
  return { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
}
// a point (px, pz) of an item, turned and moved with it, in plot coordinates
export function itemPoint(it, px, pz) { const a = it.rot * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [it.x + px * c + pz * s, it.z - px * s + pz * c]; }
export const overlaps = (a, b, gap = 0) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.z0 < b.z1 + gap && b.z0 < a.z1 + gap;
// Why an item cannot go at (x, z) on a plot, or null if it can. items: what is there already; skip: an item id to ignore.
export function placeProblem(plotId, type, kind, x, z, rot, items, skip) {
  const r = footprint(type, kind, x, z, rot), G = PLOT_GEO;
  if (r.x0 < -G.fx + G.margin || r.x1 > G.fx - G.margin || r.z0 < -G.fz + G.margin || r.z1 > G.fz - G.margin) return 'Too close to the fence.';
  for (const k of keepClear(plotId)) if (overlaps(r, k)) return `Keep ${k.why} clear.`;
  for (const it of items) if (it.id !== skip && overlaps(r, footprint(it.type, it.kind, it.x, it.z, it.rot), .12)) return 'Something is already there.';
  return null;
}
