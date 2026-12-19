# Otaga Meadows

A cozy multiplayer Japanese village game for the web, by Otaga. Sign in with Google, get a free plot with a starter hut, farm, upgrade your home with coins, buy the land next door and trade with neighbours, all in a lantern-lit night garden.

**Status:** planning and design. This repo holds the plan, the world design, the home designs and a walkable prototype. The game itself is not built yet.

![Homes 1 to 6](docs/images/village-house-designs.jpg)
![Red-eave homes](docs/images/village-red-eave-houses.jpg)

## What's here

| Path | What it is |
| --- | --- |
| `docs/plan.md` | The plan: features and phases, land, new player flow, economy, tech, costs, legal |
| `docs/world.md` | The world: map, village centre, districts, crops, the 9 homes and prices |
| `docs/images/` | Renders of the homes, plots and village |
| `index.html`, `src/` | Walkable prototype: walk the garden path past every home from the free hut to the two-roof pavilion |
| `CLAUDE.md` | Handoff notes for working on this with Claude |

## Try the prototype

```
npm install
npm run dev
```

Press "Start at Home 1". Walk with W A S D or the arrow keys and drag to look; on a phone use the joystick. "Jump to a home" goes straight to any house.

## Homes

| # | Home | Cost |
| --- | --- | --- |
| 1 | Small hut | Free (starter) |
| 2 | Farmhouse | 5,000 coins |
| 3 | Lantern cottage | 8,000 coins |
| 4 | Town house | 12,000 coins |
| 5 | Tea house | 20,000 coins |
| 6 | Veranda house | 25,000 coins |
| 7 | Big house | 50,000 coins (2 x 2 plots) |
| 8 | Two-roof pavilion | 80,000 coins |
| Extra | Storehouse | 3,000 coins |

Coins are earned only by playing. They can't be bought for or turned into real money.
