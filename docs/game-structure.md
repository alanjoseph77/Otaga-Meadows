# Game structure

How the code is split so Google sign-in and a real server can be added later without rewriting the game.

## Layers

| Layer | Files | What it does |
|---|---|---|
| Catalog | `src/game/catalog.js` | Every price, crop, item, shop, plot and stall, in one place. Plain data. |
| Rules | `src/game/rules.js` | Pure maths: crop growth, wilting, tree growth, market prices, how fast a stall sells. |
| Actions | `src/game/actions.js` | Every change to coins, items, land and the market. `ACTIONS[name](db, uid, args, now)`, plus `tick` (the market moving on) and `view` (what one player sees). |
| Backend | `src/game/backend/local.js` (now), `backend/firebase.js` (later) | Runs actions and keeps the data. Both offer `call(uid, name, args)` and `view(uid)`. |
| Auth | `src/game/auth.js` | Who is playing. Now a guest id in the browser; later Google sign-in with Firebase Auth. |
| Store | `src/game/store.js` | The page's copy of the latest view, `act()`, and listeners. |
| 3D and UI | `src/village/*`, `play.html` | Draws the world and panels from the view. Never changes coins itself. |

The page only calls `store.act('sell', { item: 'daikon', qty: 6 })` and redraws from the view that comes back. When the server takes over, only the backend line in `play.js` changes.

## Data (Firestore-shaped)

| Path | Holds |
|---|---|
| `players/{uid}` | name, look, coins, plots owned, stall, deeds, crops sold to the store today |
| `inventory/{uid}` | bag: `{ 'seed:daikon': 3, daikon: 6, 'f:bonsai': 1, ... }` |
| `plots/{id}` | owner, items `[{ id, type: house/bed/tree/deco, kind, x, z, rot, crop?: { crop, at, wateredAt }, at? }]` (everything on the land, the house too) |
| `homes/{uid}` | placed furniture `[{ id, item, x, z, rot }]` |
| `deeds/{no}` | uid, plot, name, signedAt, terms version |
| `market/state` | price pressure per crop, stalls `{ owner, slots, till }` |
| `trades/{id}` | log of every sale (store and stall) |

Item ids: a crop by its own id (`daikon`), `seed:<crop>`, `sapling:<tree>`, `f:<furniture>`, `o:<outdoor>` (garden bed, lantern, bench...).

## Actions → Cloud Functions

Each action becomes one callable Cloud Function running the same code in a Firestore transaction. The uid comes from `request.auth`, never from the client. `testCoins` and `testSkip` are test-only and are not deployed.

| Action | Does |
|---|---|
| `claim` | Sign the deed: free starter plot, 200 coins, a few seeds |
| `plant`, `water`, `harvest` | Farming, by bed id. Dry beds grow at half speed; ripe crops wilt after a game day |
| `placeOut`, `removeOut` | Put a garden bed, a tree (sapling) or a garden thing anywhere free on your land; pick it up again into your bag (a tree comes back as a sapling; a bed only when nothing is growing; never the house). `placeProblem` in rules.js checks the spot (fence, path, way through, other things) on both sides |
| `sellBack` | A shop buys back what it sells (seeds, saplings, furniture, garden things) at `RESALE` (half) of the price |
| `moveOut` | Move anything on your land, the house included, to another free spot on it or onto another plot you own; a bed keeps its crop, a tree its growth. Both plots must be yours |
| `home` | Build a new home (coins, level, `allLand` for the big house and the pavilion) or move back into one you own, free. It goes where the house stands, or the nearest free ground; if none, on the house's plot with the fewest things put into your bag (never a bed with a crop). Sizes, walls and doors in `HOUSES` |
| (every action) `progress` | After each action and each view: finished goals (`GOALS`, one at a time) pay their coins and XP, and level ups are noted. XP comes from planting, watering, harvesting, selling, stall sales, putting things down, furniture, land, a stall and a home (`XP`); `LEVEL_XP(L)` is the XP for level L. Seeds, saplings, furniture, garden things (`lv`), the stall and the land next door (`UNLOCK`) need a level |
| `testXP` | Test build only: +500 XP |
| `buy` | Seeds and saplings (general store), furniture and garden things (Home & garden) |
| `sell` | To the general store, at once, at 70% of the fair price; 300 a day |
| `buyPlot` | Land that touches yours, with a new deed (Plot 13: 2,000; Plot 14: 2,500) |
| `buyStall`, `list`, `unlist`, `collect` | Your market stall: set your own price; villagers buy over time; 5% fee |
| `place`, `pickup` | Furniture inside your house |

`tick` runs before every action (later: also a scheduled function every few minutes): it fades price pressure day by day and lets villagers buy from player stalls. How fast a stall sells depends on its price against today's market price.

## Earning and spending (the loop)

1. Plant seeds, water, wait, harvest into your bag.
2. Sell: the general store pays at once but low; your stall pays more but slowly, and only after you buy it (1,500).
3. Spend: more seeds, saplings, furniture, the land next door, a stall.

Coins only come from play. No cash-out, no buying coins (docs/plan.md, Money).

## Test build

- Game time runs 60× faster (`TEST_SPEED`): a 30-minute daikon is ready in 30 seconds, a game day is 24 minutes.
- Saved in `localStorage` under `otaga-meadows-world-1`; guest id under `otaga-meadows-guest`.
- Test tools in the page: +1,000 coins, skip 1 or 24 game hours, reset.

## Adding Google sign-in later

1. Firebase project (Blaze), Auth with the Google provider, Firestore, Functions.
2. `auth.js`: `signInWithGoogle()` with `GoogleAuthProvider`; on the apps, the native sign-in through Capacitor.
3. `backend/firebase.js`: `call` → `httpsCallable(name)`; `view` → `onSnapshot` on the player's documents and the market.
4. Functions: wrap each `ACTIONS` entry in a transaction; deploy with the same `catalog.js` and `rules.js`.
5. Security rules: read own documents and the market; no client writes.
