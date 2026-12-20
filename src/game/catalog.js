// Everything the game sells, grows and charges, in one place. Plain data: the client and (later) the
// Cloud Functions both read it, so prices can never disagree. Times are in game seconds.

// Test builds run the clock faster so a session shows a whole day; the real game uses 1.
export const TEST_SPEED = 60;

export const START = { coins: 200, bag: { 'seed:daikon': 3, 'seed:strawberry': 1 } };

// Crops (docs/world.md). seed: price of one bed's worth; yield: how many you pick from a bed; base: fair market price of one.
export const CROPS = {
  daikon: { name: 'Daikon radish', seedName: 'Daikon seeds', seed: 4, grow: 30 * 60, yield: 6, base: 10, lv: 1 },
  eggplant: { name: 'Eggplant', seedName: 'Eggplant seedlings', seed: 6, grow: 60 * 60, yield: 8, base: 15, lv: 2 },
  strawberry: { name: 'Strawberries', seedName: 'Strawberry runners', seed: 8, grow: 2 * 3600, yield: 10, base: 25, lv: 1 },
  cabbage: { name: 'Napa cabbage', seedName: 'Napa cabbage seeds', seed: 7, grow: 2 * 3600, yield: 4, base: 18, lv: 3 },
  sweetpotato: { name: 'Sweet potatoes', seedName: 'Sweet potato slips', seed: 10, grow: 3 * 3600, yield: 6, base: 30, lv: 4 },
};
export const WILT_AFTER = 24 * 3600;      // ready crops wilt a day after they ripen
export const DRY_RATE = .5;               // crops grow at half speed until watered

// Young trees for the tree spots: they grow for a day, then stand for good.
export const SAPLINGS = {
  sakura: { name: 'Cherry sapling', price: 300, grow: 24 * 3600, lv: 3 },
  maple: { name: 'Maple sapling', price: 300, grow: 24 * 3600, lv: 3 },
  pine: { name: 'Black pine sapling', price: 450, grow: 24 * 3600, lv: 4 },
};

// Things for inside the house, sold at the home goods shop.
export const FURNITURE = {
  zabuton: { name: 'Floor cushion', price: 60, r: .3 },
  fern: { name: 'Potted fern', price: 90, r: .25 },
  teaset: { name: 'Tea set', price: 120, r: .25 },
  ikebana: { name: 'Ikebana vase', price: 150, r: .2 },
  andon: { name: 'Paper floor lamp', price: 180, r: .2, lv: 2 },
  rug: { name: 'Woven rug', price: 200, r: 0, lv: 2 },
  shelf: { name: 'Small shelf', price: 220, r: .35, lv: 3 },
  chabudai: { name: 'Low table', price: 250, r: .45, lv: 3 },
  hibachi: { name: 'Hibachi brazier', price: 280, r: .3, lv: 4 },
  bonsai: { name: 'Bonsai pine', price: 400, r: .25, lv: 5 },
  byobu: { name: 'Folding screen', price: 520, r: .3, lv: 6 },
  koto: { name: 'Koto (harp)', price: 800, r: .4, lv: 8 },
};

// Things for your land, sold at Home & garden. You place them anywhere on your plot and can pick them up again.
// w x d: footprint in metres (turned with the item); solid: you cannot walk through it.
export const OUTDOOR = {
  bed: { name: 'Garden bed', price: 40, w: 1.2, d: 2.6 },
  barrel: { name: 'Water barrel', price: 60, w: .7, d: .7, solid: true },
  hydrangea: { name: 'Hydrangea bush', price: 70, w: .9, d: .9, solid: true },
  scarecrow: { name: 'Scarecrow', price: 80, w: .7, d: .5, solid: true, lv: 2 },
  planter: { name: 'Bamboo planter', price: 90, w: .6, d: .6, solid: true },
  bench: { name: 'Wooden bench', price: 120, w: 1.6, d: .5, solid: true, lv: 2 },
  basin: { name: 'Stone water basin', price: 260, w: .9, d: .9, solid: true, lv: 4 },
  lantern: { name: 'Stone lantern', price: 350, w: .7, d: .7, solid: true, lv: 5 },
};
export const TREE_SIZE = { w: 1.2, d: 1.2 };   // room a tree needs on the ground
// Homes on your land: the ground each covers with its gravel (w x d), and where its door step is,
// from the middle of that ground (the door faces +z before turning). You can move a home, never bag it.
// Measured from the models in houses.js (scale s): w x d the gravel round it, back where the house stands on it,
// door the door step, walls the box you cannot walk into [x0, x1, z0, z1]. price/lv: what upgrading to it costs
// and the level it needs; allLand: you must own all three plots (docs/world.md says 2 x 2; the village has 3 in a row).
export const HOUSES = {
  hut: { name: 'Small hut', price: 0, lv: 1, w: 5.6, d: 6.2, s: 1, back: -.4, door: [0, 2.65], walls: [-2.1, 2.1, -2.4, 1.9] },
  farm: { name: 'Farmhouse', price: 5000, lv: 5, w: 9.5, d: 9.4, s: 1, back: -.65, door: [0, 4.35], walls: [-4.15, 3.5, -3.15, 3.25] },
  lantern: { name: 'Lantern cottage', price: 8000, lv: 7, w: 7.05, d: 7.6, s: 1, back: -.65, door: [0, 3.45], walls: [-2.5, 2.5, -2.55, 2.35] },
  machiya: { name: 'Town house', price: 12000, lv: 10, w: 7.2, d: 10.45, s: 1, back: -.4, door: [0, 4.85], walls: [-2.3, 2.3, -4.1, 2.85] },
  tea: { name: 'Tea house', price: 20000, lv: 15, w: 5.7, d: 7.1, s: 1, back: -1, door: [0, 3.2], walls: [-2.15, 2.4, -2.6, 2.1] },
  veranda: { name: 'Veranda house', price: 25000, lv: 18, w: 9.15, d: 9.35, s: .78, back: -1.2, door: [0, 4.3], walls: [-3.35, 3.35, -3.8, 3.2] },
  big: { name: 'Big house', price: 50000, lv: 20, allLand: true, w: 9.95, d: 10.05, s: .68, back: -1.45, door: [0, 4.65], walls: [-3.65, 3.65, -3.7, 3.1] },
  pavilion: { name: 'Two-roof pavilion', price: 80000, lv: 25, allLand: true, w: 9.4, d: 8.65, s: .76, back: -1.05, door: [0, 3.95], walls: [-3.5, 3.5, -3.55, 2.85] },
};

// ----- levels -----
// XP for things you do; the XP you need to reach level L is LEVEL_XP(L). Level 5 ~ 320 XP, level 25 ~ 6,700.
export const XP = { plant: 3, water: 1, harvestEach: 2, sellEach: 1, stallEach: 1, putDown: 2, furniture: 5, land: 150, stall: 60, home: 300 };
export const LEVEL_XP = L => L <= 1 ? 0 : Math.round(30 * Math.pow(L - 1, 1.7));
export const MAX_LEVEL = 30;
// what needs a level that is not an item: land next door and the stall
export const UNLOCK = { stall: 3, land: { 10: 5, 11: 6 } };

// ----- goals: the guided first days. One at a time, in order; done the moment its count is reached (the
// server checks after every action), paying coins and XP. stat: a count in player.stats; level / home / land: special.
export const GOALS = [
  { id: 'plant1', title: 'Plant your first seeds', hint: 'Walk to a garden bed and press E (or Use) to plant daikon seeds.', stat: 'plant', n: 1, coins: 20, xp: 10, target: 'bed' },
  { id: 'water1', title: 'Water the bed', hint: 'Watered crops grow twice as fast. Stand at the bed and use it again.', stat: 'water', n: 1, coins: 10, xp: 5, target: 'bed' },
  { id: 'harvest1', title: 'Harvest a ripe crop', hint: 'Daikon is ready in 30 game minutes (30 real seconds here). Harvest it when it is ready.', stat: 'harvest', n: 1, coins: 30, xp: 15, target: 'bed' },
  { id: 'sell1', title: 'Sell crops at the market', hint: 'Press Travel, then Market street. Follow the arrow to the General store counter.', stat: 'sell', n: 1, coins: 30, xp: 15, target: 'store' },
  { id: 'seeds1', title: 'Buy more seeds', hint: 'The General store sells seeds for every crop you have unlocked.', stat: 'buySeed', n: 1, coins: 20, xp: 10, target: 'store' },
  { id: 'plant6', title: 'Plant six beds', hint: 'More beds, more crops. Plant six times in all.', stat: 'plant', n: 6, coins: 60, xp: 30, target: 'bed' },
  { id: 'home1', title: 'Buy something for your home', hint: 'Home & garden on the market street sells furniture and garden things.', stat: 'buyHome', n: 1, coins: 40, xp: 20, target: 'homeshop' },
  { id: 'place1', title: 'Decorate inside your home', hint: 'Go inside your home, open your bag and press Place on a piece of furniture.', stat: 'place', n: 1, coins: 50, xp: 25, target: 'door' },
  { id: 'level3', title: 'Reach level 3', hint: 'Every crop you plant, harvest and sell gives XP.', level: 3, coins: 100, xp: 0, target: 'bed' },
  { id: 'stall1', title: 'Open your own stall', hint: 'An empty stall on the market street is for sale. Villagers pay more than the store.', stat: 'stall', n: 1, coins: 150, xp: 40, target: 'stall' },
  { id: 'stallSale', title: 'Sell from your stall', hint: 'Put crops on your counter at a fair price; villagers buy them over time. Collect your takings.', stat: 'stallSold', n: 5, coins: 100, xp: 40, target: 'stall' },
  { id: 'level5', title: 'Reach level 5', hint: 'Level 5 unlocks the Farmhouse and the land next door.', level: 5, coins: 300, xp: 0, target: 'bed' },
  { id: 'land1', title: 'Buy the land next door', hint: 'Walk to the plot next door (or My land › Look) and sign its deed. More beds, more room.', stat: 'land', n: 1, coins: 300, xp: 50, target: 'land' },
  { id: 'farm', title: 'Move into a Farmhouse', hint: 'Open My land › Homes when you have 5,000 coins.', home: 'farm', coins: 500, xp: 0, target: 'door' },
];

// Item ids: crops by their own id, 'seed:<crop>', 'sapling:<kind>', 'f:<furniture>', 'o:<outdoor>'.
export function itemInfo(id) {
  const [k, v] = id.includes(':') ? id.split(':') : ['crop', id];
  if (k === 'crop') return { kind: 'crop', name: CROPS[v].name, base: CROPS[v].base };
  if (k === 'seed') return { kind: 'seed', name: CROPS[v].seedName, price: CROPS[v].seed, lv: CROPS[v].lv || 1 };
  if (k === 'sapling') return { kind: 'sapling', name: SAPLINGS[v].name, price: SAPLINGS[v].price, lv: SAPLINGS[v].lv || 1 };
  if (k === 'f') return { kind: 'furniture', name: FURNITURE[v].name, price: FURNITURE[v].price, lv: FURNITURE[v].lv || 1 };
  if (k === 'o') return { kind: 'outdoor', name: OUTDOOR[v].name, price: OUTDOOR[v].price, lv: OUTDOOR[v].lv || 1 };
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
