# CLAUDE.md: handoff for Otaga Meadows

Read this first. It is everything a new Claude session needs to continue the project.

## What this is

**Otaga Meadows** is a planned cozy multiplayer Japanese village game for the web (later iOS/Android). Players sign in with Google, get a free plot with a starter hut, farm, upgrade their home with game coins, buy neighbouring land and trade at a market. Owner: Alan (GitHub `alanjoseph77`), brand **Otaga** (otaga.in).

**Status (20 Dec 2026):** the owner asked for a playable game (Google sign-in later); the test build (`play.html`) is that game. Nothing is live on the web except a private claude.ai copy. What exists:

- `docs/plan.md`: full plan (features and phases, land, new-player flow, economy, tech, costs, legal, open decisions).
- `docs/world.md`: map, centre, districts, crops, the 9 homes with prices, plot look, characters.
- `docs/images/`: renders the owner has approved or commented on.
- A **walkable prototype** (`index.html`, `src/`): the night garden with 9 fenced plots, each showing one home in level order, with price signboards and a "Jump to a home" menu. Outside only; no sign-in, farming or saving yet.
- A **game test build** (`play.html`) on a proper game structure (`src/game/`, see `docs/game-structure.md`): sign the land deed (character picker), arrive at your 16 × 14 m plot, walk as a visible character (camera behind, V for first person). Plant, water and harvest 5 crops (realistic models, growth stages, wilting) into your bag; sell at the market's general store (instant, low) or from your own stall (buy it for 1,500, set your price, villagers buy over time, 5% fee); buy seeds, saplings, the two plots next door (with a deed) and furniture you place inside the hut. Market street with shops, stalls, shopkeepers and walking villagers. Guest sign-in and a local "server" in the browser (localStorage) for now; Google sign-in and Firebase replace those later. Game time runs 60× faster in the test build. A private claude.ai copy exists for the owner to try.

## Run the prototype

```
npm install
npm run dev      # open the printed URL; "Start at Home 1"; /play.html for the game test build
npm run build    # static files in dist/
```

Desktop: WASD/arrows, drag to look. Phone: joystick bottom-left.

## Code map

- `src/engine/startVillage.js`: the garden engine. A **copy** of `src/garden/startGarden.js` from the owner's other repo `alanjoseph77/websitebuilder` (the "surprise walk" product), patched for the village:
  - `PLOTS` (10 plots outside the walking loop at path positions `.962 .008 .055 .102 .149 .196 .745 .792 .839 .57`), `plotLocal`/`inPlot` (keeps trees, flowers and wild grass out of plots), stone lantern at each gate, warm ground light per plot.
  - `window.__cam` camera override (for renders), and globals `window.__PLOTS, __THREE, __scene, __height, __flat, __haloTex, __block` used by the village modules.
  - `house.js, fireworks.js, trees.js, screen.js, art.js` are copied unchanged from websitebuilder.
- `src/village/houses.js`: `makeHouse(THREE, kind, opt)` → a `THREE.Group` facing +z. Kinds: `hut, farm, lantern, machiya, tea, veranda, big, pavilion, kura`. Includes the parametric roof builders (`roof` hip/gable/hip-and-gable with sori curve and thick eave band; `swept` for the surprise-house style with red eave tube and gold ridge ends).
- `src/village/showcase.js`: `buildShowcase(list)` lays out tidy plots (short natural grass, gravel apron, stepping-stone path, bamboo fence, gate, signboard, optional crop bed with leafy plants, collision via `__block`). Returns camera presets.
- `src/village/explore.js`: the walkable page: starts the engine, builds the 9 homes (list in `homes.js`) in level order, start card, jump menu, phone joystick.
- Engine changes for the game (`startVillage.js`): `plotAt(u, side, hw, hd)` builds plots. 0–8 showcase; 9 the player's starter plot, 10–11 the land next to it for sale (all 16 × 14 m, `big`, `hw`/`hd` 8.3/7.3); Plots 10 and 11 stand either side of 9 in one straight row, turned the same way (`plotBeside`), so the three share fence lines: plot 9 draws both side fences, the neighbours skip the shared side, and plot 9 opens a gap (`setOpen`, `window.__unblock`) once you own the plot next door. 12 the market street (`market`, 23 × 10 m, inside the loop, facing plot 10). `FLATS` levels the ground of plots 9–12; wild grass skips them; walking is allowed past the 54 m edge inside a plot. Resolution never drops below 1× (it used to go to 0.75×, which looked blurry); every texture gets full anisotropic filtering. Hooks `window.__ok(x,z)` and `window.__floor(x,z)` (walkable places and floors the page adds, e.g. the room), `window.__onFrame(dt, me, speed, camera)` after the camera is set, `window.__me`, `window.__KIT`.
- `trees.js` has one change from websitebuilder: `plant(list, parent)` can add the trees to a group (used for saplings that grow).
- `src/game/`: the game itself, no 3D. `catalog.js` (all prices and items), `rules.js` (growth, prices), `actions.js` (every change to coins, items, land and the market; mirrors future Cloud Functions), `backend/local.js` (runs the actions, saves in localStorage), `backend/firebase.js` (stub), `auth.js` (guest now, Google later), `store.js` (the page's copy of the view). Test the economy in Node without a browser by importing `backend/local.js` with a fake storage.
- `src/village/play.js`: the game page (deed flow, HUD, panels for bag, shops, stall, land, prices, test tools; decorating; inside/outside). It never changes coins itself; it calls `store.act()`. `land.js`: plots 9–11 (owned: fence, gate path, plus one 3D object per game item, kept in step with the view; for sale: wild grass, rope, sign). Everything on owned land is an item, the hut too (type `house`, with its gravel and door step; the door you go out of follows it). Arranging happens only in **Edit land**, a plan view from above the plot (the player stands still, `g.setPaused`): drag anything with the mouse or a finger to move it (ghost green/red, snapped to 25 cm), tap a thing to select it (gold outline; Turn, Put in bag, not for the house), Add from bag puts things down by tapping, ◀ ▶ switch between your plots. Things only go on land you own (`moveOut`/`placeOut` check both plots). Shops buy back what they sell at half price (`sellBack`, `RESALE`); messages (toasts) show above panels. `outdoor.js`: models for garden beds, lanterns, benches, barrels, planters, hydrangeas, basins, scarecrows, and the sapling preview. `crops.js`: crop models per crop and stage. `market.js`: the market street. `furniture.js`: the 12 furniture models. `room.js`: the inside of your home (x = 300), a real closed 10-mat Japanese room: tatami with cloth borders, board ceiling with a beam, shoji lit by the moon, painted fusuma, a tokonoma alcove (scroll, flowers), a sunken stone genkan at the door, futon, tansu, low table, paper lamps; the framed deed; placed furniture and the placing ghost. Inside, the camera stays behind you within the walls (`clampCam`) or at your eyes (V). `avatar.js`: villagers (player, shopkeepers, walkers), male or female (`look.body`, chosen on the deed card), in a kimono top with an obi and a hakama (men) or a long flowered robe (women); colours, hair and hat from the look. `human.js`: the real human bodies, from the owner's own "Japanese duo V3" design (all geometry from maths, no model files): a skinned body made by marching tetrahedra over distance fields, a lofted head with eyes, ears, lips and hair, a skeleton with a leg-IK walk that keeps pace with the speed (short steps for a woman in a kimono). Each body is built once per detail level (`q`: 1.8 for you, 3 for villagers, 3.6 on phones) and cloned; small face and hair pieces are merged so a villager is about 30 draw calls. `deed.js`: deed rules text and the canvas drawing. **Playable game layer (Dec 2026):** levels and XP (`XP`, `LEVEL_XP`, `lv` on items, `UNLOCK` in catalog.js; `progress` in actions.js), guided goals (`GOALS`, 14 steps with coin/XP rewards, a gold arrow `guide.js` points at the goal's bed, shop, door or land), home upgrades to all 8 homes (`HOUSES` with measured size, walls and door; action `home`; My land › Homes). UI: start screen, profile card (level badge, XP bar, coins), goal card, bottom dock with icons (Bag, Edit land / Decorate, Travel, My land, Goals), camera and menu buttons top right, celebration banners, menu with camera, sound (effects and music volume), graphics quality (`window.__quality`) and restart. `sound.js`: game sounds and soft pentatonic music made with the engine's audio (`window.__snd`), no files.

The game logic already has its final shape (`src/game/`): when the real game starts, add `backend/firebase.js` and Google sign-in in `auth.js`, and turn each action into a Cloud Function (see `docs/game-structure.md`). Keep `houses.js` as the source of the home models.

## Decided

- Name **Otaga Meadows**. English names only (owner rejected Japanese-word names).
- Web first, apps later from the same code.
- Japanese theme in the **same style as the surprise walk** night garden (owner was unhappy when a different, simpler style was used; always reuse the garden's look: sky, moon, grass, lanterns, bloom, the owner's own pine/maple/sakura trees from `trees.js`).
- Homes 1–8 + storehouse with the prices in world.md; upgrades with **game coins only**.
- Land: free starter plot; buy adjacent plots with coins (up to 2 x 2); later player-to-player land sales with ~5% fee. Never real money.
- Plot look: natural grass, no flat green mat, no round dummy shrubs, realistic crops, gravel + stepping stones, bamboo fence.
- No cash-out, no loot boxes, real money only for cosmetics (India's Online Gaming Act 2025). Start 18+ (DPDP).
- Starter plot 16 m × 14 m with a signed land deed (proposal in plan.md; built in the test page).
- Coins are earned by selling crops at the market (store or your own stall); spent on seeds, saplings, land next door, a stall and furniture. Prices live only in `src/game/catalog.js`.
- Visible character, camera behind; first person as an option. Simple home interiors: Phase 1 one room (bed, chest, deed), full decorating in Phase 2.
- Tech plan: Firebase Auth (Google) + Firestore + Cloud Functions (all coin changes on the server), Colyseus for live players per district, Capacitor for apps.

Still open: see the checklist at the end of plan.md.

## Next step when the owner says "build"

Phase 1 (see plan.md and docs/game-structure.md, "Adding Google sign-in later"): Firebase project (Blaze), Google sign-in, plot claim in a transaction, starter hut + 6 beds, 5 crops with server-checked growth, bag + village shop + coins, guided first day, test on 3 phones with ~20 testers. Check: do testers come back 3 days in a row?

## Working with the owner

- Writes short, informal English, often with screenshots. Reply short and plain; show pictures of visual work (render headless and send images).
- Ask before building big things; he decides scope. He often says "fix" with a screenshot: change exactly what is shown.
- **Commits:** use his identity, never Claude's, and add no Claude attribution:
  `git -c user.name=alanjoseph77 -c user.email=alanmonichan122@gmail.com commit -m "..."`
- Push to `main` only when he says "push". Always say clearly what is or isn't on GitHub / live.
- Related repos: `alanjoseph77/websitebuilder` (site builder + surprise walk, live at studio.otaga.in, Firebase project `otagastudio`). Do not change that repo from here unless asked.
- Originality: the surprise-walk garden was rebuilt from scratch so it is the owner's own work; do not bring back code or design from the original "Night Garden Path" Explore file.
