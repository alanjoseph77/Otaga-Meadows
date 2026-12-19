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

// Item ids: crops by their own id, 'seed:<crop>', 'sapling:<kind>', 'f:<furniture>'.
export function itemInfo(id) {
  const [k, v] = id.includes(':') ? id.split(':') : ['crop', id];
  if (k === 'crop') return { kind: 'crop', name: CROPS[v].name, base: CROPS[v].base };
  if (k === 'seed') return { kind: 'seed', name: CROPS[v].seedName, price: CROPS[v].seed };
  if (k === 'sapling') return { kind: 'sapling', name: SAPLINGS[v].name, price: SAPLINGS[v].price };
  if (k === 'f') return { kind: 'furniture', name: FURNITURE[v].name, price: FURNITURE[v].price };
  return { kind: '?', name: id };
}

// Shops in the market. The general store buys crops at a fixed floor price (always below the market).
export const SHOPS = {
  general: { name: 'General store', sells: [...Object.keys(CROPS).map(c => 'seed:' + c), ...Object.keys(SAPLINGS).map(k => 'sapling:' + k)], buysAt: .7 },
  home: { name: 'Home goods', sells: Object.keys(FURNITURE).map(f => 'f:' + f) },
};
export const SELL_LIMIT = 300;            // most crops one player can sell to the store per game day

// Land. Plot ids are the engine's plot numbers. Each must touch land you own.
export const LAND = {
  9: { label: 'Plot 12', district: 'Sakura Hill', price: 0, layout: 'starter' },
  10: { label: 'Plot 13', district: 'Sakura Hill', price: 2000, needs: 9, layout: 'field' },
  11: { label: 'Plot 14', district: 'Sakura Hill', price: 2500, needs: 10, layout: 'field' },
};
// Bed and tree-spot layouts in plot coordinates (metres; gate at +z). Starter: hut at the back, 6 beds, 3 trees.
export const LAYOUTS = {
  starter: {
    hut: true,
    beds: [-6.4, -4.6, -2.8].flatMap(x => [1.9, 5.1].map(z => ({ x, z, w: 1.2, d: 2.6 }))),
    trees: [{ x: 3.6, z: 1.6, kind: 'sakura' }, { x: 6.4, z: 2.8, kind: 'maple' }, { x: 4.6, z: 5.3, kind: 'pine' }],
  },
  field: {
    hut: false,
    beds: [-6.6, -4.8, -3.0].flatMap(x => [-4.6, -1.4, 1.8, 5.0].map(z => ({ x, z, w: 1.2, d: 2.6 }))),
    trees: [{ x: 3.2, z: -4.2 }, { x: 6.2, z: -3.6 }, { x: 3.6, z: 1.2 }, { x: 6.4, z: 2.4 }],
  },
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
