// Everything the game sells, grows and charges, in one place. Plain data: the client and (later) the
// Cloud Functions both read it, so prices can never disagree. Times are in game seconds.

// Test builds run the clock faster so a session shows a whole day; the real game uses 1.
export const TEST_SPEED = 60;

export const START = { coins: 200, bag: { 'seed:daikon': 3, 'seed:strawberry': 1 } };

// Crops (docs/world.md). seed: price of one bed's worth; yield: how many you pick from a bed; base: fair market price of one.
export const CROPS = {
  daikon: { name: 'Daikon radish', seedName: 'Daikon seeds', seed: 4, grow: 30 * 60, yield: 6, base: 10 },
  eggplant: { name: 'Eggplant', seedName: 'Eggplant seedlings', seed: 6, grow: 60 * 60, yield: 8, base: 15 },
  strawberry: { name: 'Strawberries', seedName: 'Strawberry runners', seed: 8, grow: 2 * 3600, yield: 10, base: 25 },
  cabbage: { name: 'Napa cabbage', seedName: 'Napa cabbage seeds', seed: 7, grow: 2 * 3600, yield: 4, base: 18 },
  sweetpotato: { name: 'Sweet potatoes', seedName: 'Sweet potato slips', seed: 10, grow: 3 * 3600, yield: 6, base: 30 },
};
export const WILT_AFTER = 24 * 3600;      // ready crops wilt a day after they ripen
export const DRY_RATE = .5;               // crops grow at half speed until watered

// Young trees for the tree spots: they grow for a day, then stand for good.
export const SAPLINGS = {
  sakura: { name: 'Cherry sapling', price: 300, grow: 24 * 3600 },
  maple: { name: 'Maple sapling', price: 300, grow: 24 * 3600 },
  pine: { name: 'Black pine sapling', price: 450, grow: 24 * 3600 },
};

// Things for inside the house, sold at the home goods shop.
export const FURNITURE = {
  zabuton: { name: 'Floor cushion', price: 60, r: .3 },
  fern: { name: 'Potted fern', price: 90, r: .25 },
  teaset: { name: 'Tea set', price: 120, r: .25 },
  ikebana: { name: 'Ikebana vase', price: 150, r: .2 },
  andon: { name: 'Paper floor lamp', price: 180, r: .2 },
  rug: { name: 'Woven rug', price: 200, r: 0 },
  shelf: { name: 'Small shelf', price: 220, r: .35 },
  chabudai: { name: 'Low table', price: 250, r: .45 },
  hibachi: { name: 'Hibachi brazier', price: 280, r: .3 },
  bonsai: { name: 'Bonsai pine', price: 400, r: .25 },
  byobu: { name: 'Folding screen', price: 520, r: .3 },
  koto: { name: 'Koto (harp)', price: 800, r: .4 },
};

// Things for your land, sold at Home & garden. You place them anywhere on your plot and can pick them up again.
// w x d: footprint in metres (turned with the item); solid: you cannot walk through it.
export const OUTDOOR = {
  bed: { name: 'Garden bed', price: 40, w: 1.2, d: 2.6 },
  barrel: { name: 'Water barrel', price: 60, w: .7, d: .7, solid: true },
  hydrangea: { name: 'Hydrangea bush', price: 70, w: .9, d: .9, solid: true },
  scarecrow: { name: 'Scarecrow', price: 80, w: .7, d: .5, solid: true },
  planter: { name: 'Bamboo planter', price: 90, w: .6, d: .6, solid: true },
  bench: { name: 'Wooden bench', price: 120, w: 1.6, d: .5, solid: true },
  basin: { name: 'Stone water basin', price: 260, w: .9, d: .9, solid: true },
  lantern: { name: 'Stone lantern', price: 350, w: .7, d: .7, solid: true },
};
export const TREE_SIZE = { w: 1.2, d: 1.2 };   // room a tree needs on the ground
// Homes on your land: the ground each covers with its gravel (w x d), and where its door step is,
// from the middle of that ground (the door faces +z before turning). You can move a home, never bag it.
export const HOUSES = { hut: { name: 'small hut', w: 5.6, d: 6.2, door: [0, 2.65] } };

// Item ids: crops by their own id, 'seed:<crop>', 'sapling:<kind>', 'f:<furniture>', 'o:<outdoor>'.
export function itemInfo(id) {
  const [k, v] = id.includes(':') ? id.split(':') : ['crop', id];
  if (k === 'crop') return { kind: 'crop', name: CROPS[v].name, base: CROPS[v].base };
  if (k === 'seed') return { kind: 'seed', name: CROPS[v].seedName, price: CROPS[v].seed };
  if (k === 'sapling') return { kind: 'sapling', name: SAPLINGS[v].name, price: SAPLINGS[v].price };
  if (k === 'f') return { kind: 'furniture', name: FURNITURE[v].name, price: FURNITURE[v].price };
  if (k === 'o') return { kind: 'outdoor', name: OUTDOOR[v].name, price: OUTDOOR[v].price };
  return { kind: '?', name: id };
}

// Shops in the market. The general store buys crops at a fixed floor price (always below the market).
export const SHOPS = {
  general: { name: 'General store', sells: [...Object.keys(CROPS).map(c => 'seed:' + c), ...Object.keys(SAPLINGS).map(k => 'sapling:' + k)], buysAt: .7 },
  home: { name: 'Home & garden', sells: [...Object.keys(FURNITURE).map(f => 'f:' + f), ...Object.keys(OUTDOOR).map(o => 'o:' + o)] },
};
export const SELL_LIMIT = 300;
export const RESALE = .5;                 // a shop buys back what it sells (seeds, saplings, furniture...) at half price            // most crops one player can sell to the store per game day

// Land. Plot ids are the engine's plot numbers. Each must touch land you own. Plot 13 is on the -x side of
// Plot 12 and Plot 14 on the +x side (the engine lays them out that way); mirror flips Plot 14's starting layout
// so its beds are on the far side and the open ground is next to your first plot. shared: the sides (x sign) that
// touch another plot, where a way through is kept clear.
export const LAND = {
  9: { label: 'Plot 12', district: 'Sakura Hill', price: 0, layout: 'starter', shared: [-1, 1] },
  10: { label: 'Plot 13', district: 'Sakura Hill', price: 2000, needs: 9, layout: 'field', shared: [1] },
  11: { label: 'Plot 14', district: 'Sakura Hill', price: 2500, needs: 9, layout: 'field', shared: [-1], mirror: true },
};
// Plot shape in plot coordinates (metres; gate at +z): fence half-width and half-depth, how far things keep
// from the fence, and the ground that must stay clear (the path in from the gate, the gaps between plots).
export const PLOT_GEO = { fx: 8, fz: 7, margin: .35, pathZ: 4.2 };
export function keepClear(plotId) {
  const L = LAND[plotId];
  return [
    { x0: -1, x1: 1, z0: PLOT_GEO.pathZ, z1: 7, why: 'the path from the gate' },
    ...L.shared.map(sx => ({ x0: sx < 0 ? -8 : 6.7, x1: sx < 0 ? -6.7 : 8, z0: -3, z1: 0, why: 'the way through to the next plot' })),
  ];
}
// What each plot starts with. Everything can be moved in Edit land; everything but the house can go in your bag.
// type: house | bed | tree | deco; kind: the house, outdoor item or tree species.
const beds = (xs, zs) => xs.flatMap(x => zs.map(z => ({ type: 'bed', kind: 'bed', x, z, rot: 0 })));
export const LAYOUTS = {
  starter: { items: [
    { type: 'house', kind: 'hut', x: 0, z: -3.2, rot: 0 },
    ...beds([-6.4, -4.6, -2.8], [1.9, 5.1]),
    { type: 'tree', kind: 'sakura', x: 3.6, z: 1.6, rot: 0, grown: true }, { type: 'tree', kind: 'maple', x: 6.2, z: 3.2, rot: 0, grown: true }, { type: 'tree', kind: 'pine', x: 4.4, z: 5.3, rot: 0, grown: true },
    { type: 'deco', kind: 'barrel', x: -1.6, z: 3.4, rot: 0 }, { type: 'deco', kind: 'bench', x: 5.6, z: -5.8, rot: 0 }, { type: 'deco', kind: 'lantern', x: 6.6, z: -4.4, rot: 0 },
  ] },
  field: { items: [...beds([-6.6, -4.8, -3.0], [-4.6, -1.4, 1.8, 5.0]), { type: 'deco', kind: 'barrel', x: -1.6, z: 0, rot: 0 }] },
};

// The market: stalls along the back of the street. One is for sale; villagers own the rest.
export const MARKET = {
  fee: .05,                                // cut of every sale at a player stall
  slots: 4,                                // goods a stall can show at once
  stalls: [
    { id: 's0', owner: 'Hana', sells: 'Rice cakes and tea', awning: '#8a2f3c' },
    { id: 's1', price: 1500, awning: '#c9b48a' },
    { id: 's2', owner: 'Kenji', sells: 'Fish from the river', awning: '#2f4a7a' },
    { id: 's3', owner: 'Old Mori', sells: 'Pickles and miso', awning: '#3f6b4a' },
  ],
  buyersPerHour: 10,                       // villagers who stop at a fairly priced stall, per game hour
};
export const DAY = 24 * 3600;
