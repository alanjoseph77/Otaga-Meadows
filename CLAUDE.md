# CLAUDE.md: handoff for Otaga Meadows

Read this first. It is everything a new Claude session needs to continue the project.

## What this is

**Otaga Meadows** is a planned cozy multiplayer Japanese village game for the web (later iOS/Android). Players sign in with Google, get a free plot with a starter hut, farm, upgrade their home with game coins, buy neighbouring land and trade at a market. Owner: Alan (GitHub `alanjoseph77`), brand **Otaga** (otaga.in).

**Status (20 Dec 2026): planning and design only.** The owner said "build not now". Nothing is live. What exists:

- `docs/plan.md`: full plan (features and phases, land, new-player flow, economy, tech, costs, legal, open decisions).
- `docs/world.md`: map, centre, districts, crops, the 9 homes with prices, plot look, characters.
- `docs/images/`: renders the owner has approved or commented on.
- A **walkable prototype** (`index.html`, `src/`): the night garden with 9 fenced plots, each showing one home in level order, with price signboards and a "Jump to a home" menu. Outside only; no sign-in, farming or saving yet.
- A **first-day test build** (`play.html`): sign the land deed (with a character picker), arrive at your own 16 × 14 m plot, walk as a visible character (camera behind, V for first person), plant and harvest in 6 beds at test speed (seconds), and go inside the hut (cut-away room with futon, chest and the framed deed). Saved only in the browser's localStorage. A private claude.ai copy exists for the owner to try.

## Run the prototype

```
npm install
npm run dev      # open the printed URL; "Start at Home 1"; /play.html for the first-day test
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
- Engine changes for the test build (`startVillage.js`): plot 9 is the player's **big plot** (`big`, `hw`/`hd` = 8.3/7.3, set 10.6 m off the path), its ground is levelled (`FLAT` in `height`), wild grass skips it; hooks `window.__ok(x,z)` and `window.__floor(x,z)` (walkable places and floors the page adds, e.g. the room), `window.__onFrame(dt, me, speed, camera)` after the camera is set (character and third-person camera), and `window.__me`, `window.__KIT`.
- `src/village/play.js`: the first-day test page (deed flow, HUD, farming, inside/outside, view switch, save). `myplot.js`: the 16 × 14 m plot (layout constants `FX, FZ, HUT_Z, ENTRY, BEDS, CROPS`). `room.js`: the hut interior, built at x = 300 and shown as a cut-away. `avatar.js`: the villager (yukata, obi, hair, hat, walk animation, name tag). `deed.js`: deed rules text and the canvas drawing used in the frame.

When the real game starts, plan to move from this prototype to a proper structure (see plan.md "How it's built"). Keep `houses.js` as the source of the home models.

## Decided

- Name **Otaga Meadows**. English names only (owner rejected Japanese-word names).
- Web first, apps later from the same code.
- Japanese theme in the **same style as the surprise walk** night garden (owner was unhappy when a different, simpler style was used; always reuse the garden's look: sky, moon, grass, lanterns, bloom, the owner's own pine/maple/sakura trees from `trees.js`).
- Homes 1–8 + storehouse with the prices in world.md; upgrades with **game coins only**.
- Land: free starter plot; buy adjacent plots with coins (up to 2 x 2); later player-to-player land sales with ~5% fee. Never real money.
- Plot look: natural grass, no flat green mat, no round dummy shrubs, realistic crops, gravel + stepping stones, bamboo fence.
- No cash-out, no loot boxes, real money only for cosmetics (India's Online Gaming Act 2025). Start 18+ (DPDP).
- Starter plot 16 m × 14 m with a signed land deed (proposal in plan.md; built in the test page).
- Visible character, camera behind; first person as an option. Simple home interiors: Phase 1 one room (bed, chest, deed), full decorating in Phase 2.
- Tech plan: Firebase Auth (Google) + Firestore + Cloud Functions (all coin changes on the server), Colyseus for live players per district, Capacitor for apps.

Still open: see the checklist at the end of plan.md.

## Next step when the owner says "build"

Phase 1 (see plan.md): Firebase project (Blaze), Google sign-in, plot claim in a transaction, starter hut + 6 beds, 5 crops with server-checked growth, bag + village shop + coins, guided first day, test on 3 phones with ~20 testers. Check: do testers come back 3 days in a row?

## Working with the owner

- Writes short, informal English, often with screenshots. Reply short and plain; show pictures of visual work (render headless and send images).
- Ask before building big things; he decides scope. He often says "fix" with a screenshot: change exactly what is shown.
- **Commits:** use his identity, never Claude's, and add no Claude attribution:
  `git -c user.name=alanjoseph77 -c user.email=alanmonichan122@gmail.com commit -m "..."`
- Push to `main` only when he says "push". Always say clearly what is or isn't on GitHub / live.
- Related repos: `alanjoseph77/websitebuilder` (site builder + surprise walk, live at studio.otaga.in, Firebase project `otagastudio`). Do not change that repo from here unless asked.
- Originality: the surprise-walk garden was rebuilt from scratch so it is the owner's own work; do not bring back code or design from the original "Night Garden Path" Explore file.
