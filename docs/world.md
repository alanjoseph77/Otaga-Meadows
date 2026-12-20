# Otaga Meadows: the world

What the village looks like and everything in it. These are first picks; change freely.

## At a glance

One village with a shared centre, districts of player plots around it, wild areas on the edges. Starts small (centre + Sakura Hill) and grows outward.

```
            Mountain path: stone, clay, view point
 Forest | Snow Mountain*  | 1 Sakura Hill  | Riverside*      | River
 wood,  | 4 Maple Valley  | VILLAGE CENTRE | 2 Bamboo Grove  | fishing,
 bamboo,| More districts* | 3 Rice Terraces| More districts* | waterfall
 herbs              Coast*: sea fishing, shells, seaweed
 (* = later; numbers = order districts open)
```

## Village centre

| Place | What you do there | Phase |
| --- | --- | --- |
| Koi pond and red bridge | Meeting spot | 1 |
| General store | Buy seeds/tools, sell crops at fixed prices | 1 |
| Carpenter | Change/upgrade house, buy land (map of empty plots) | 1 |
| Notice board | Daily orders, village tasks | 2 |
| Post box | Gifts and letters (the surprise-walk letter boxes) | 2 |
| Tea house | Learn recipes, cook | 2 |
| Shrine with torii and pagoda | Daily blessing, festivals start here | 3 |
| Festival stage | Events, photo screen, bookable birthday events | 3 |
| Fireworks deck by the river | Fireworks nights | 3 |
| Market street | Player stalls | 4 |
| Hot spring | Rest spot | Later |

The surprise house (from the surprise walk) can be a shared building in the centre or a top-tier house. Not decided.

## Districts

About 50 plots each, crops ~10% faster in their home district.

| District | Look | Grows best | Opens |
| --- | --- | --- | --- |
| Sakura Hill | Cherry trees, stone paths, pond view | Strawberry, daikon | At launch |
| Bamboo Grove | Tall bamboo, shade, moss | Shiitake, green tea | When Sakura Hill ~80% full |
| Rice Terraces | Stepped water fields, water wheels | Rice, eggplant | Next |
| Maple Valley | Red maples, waterfall, red bridge | Sweet potato, cabbage | Next |
| Riverside | Willows, piers | Fish | Later |
| Snow Mountain | Snow, hot spring, pines | Winter crops | Later |

Every district has a square with lantern, notice board and a path to the centre (under a minute's walk).

## Wild areas

Free gathering, each player has their own daily share: forest (wood, bamboo, mushrooms, herbs, chestnuts), river and waterfall (fishing, smooth stones), mountain path (stone, clay, view point), coast later (sea fish, shells, seaweed).

## Time, seasons, weather

- Sky follows the player's local clock; lanterns light up at night. Crops grow the same day or night.
- Each season lasts 2 real weeks (8-week year).
- Weather: clear, rain (waters crops for you), morning fog, snow.
- Festivals at fixed times (e.g. 8 pm IST), shown days ahead: Hanami (spring), Tanabata and Summer lantern night (summer), Tsukimi (autumn), New Year (winter), Fireworks every Saturday.

## Crops (first guesses)

| Crop | Season | Grow time | Sells for | Cooks into |
| --- | --- | --- | --- | --- |
| Daikon radish | Spring, autumn | 30 min | 10 | Pickles |
| Eggplant | Summer | 1 h | 15 | Grilled eggplant |
| Strawberry | Spring | 2 h | 25 | Strawberry daifuku |
| Chinese cabbage | Winter | 2 h | 18 | Hot pot |
| Sweet potato | Autumn | 3 h | 30 | Roasted sweet potato |
| Green tea bush | All year, regrows | 4 h | 30 | Matcha, green tea |
| Rice | Summer, autumn (water beds) | 6 h | 20 | Rice balls, mochi |
| Shiitake (on logs) | All year, shade | 8 h | 40 | Miso soup |

Seeds cost ~1/3 of sell price. Ready crops wait 1 day then wilt. Cooked goods sell for ~2x ingredients.

## Homes (designed and modelled in `src/village/houses.js`)

Players upgrade with game coins only.

| # | Home | Size | Cost | Needs | `makeHouse` kind |
| --- | --- | --- | --- | --- | --- |
| 1 | Small hut (koya) | 1 room, thatched | Free | Starter | `hut` |
| 2 | Farmhouse (minka) | 2 rooms, veranda, tall thatch | 5,000 | Level 5 | `farm` |
| 3 | Lantern cottage | 1 room, red veranda, swept tiled roof | 8,000 | Level 7 | `lantern` |
| 4 | Town house (machiya) | 2 floors, lattice front | 12,000 | Level 10 | `machiya` |
| 5 | Tea house (chashitsu) | 1 room + tiny garden, round window | 20,000 | Level 15 | `tea` |
| 6 | Veranda house | Surprise-house style, 4 red posts, railings | 25,000 | Level 18 | `veranda` |
| 7 | Big house (yashiki) | 4 rooms, gate, veranda | 50,000 | Level 20, all 3 plots (the test build has 3 plots in a row) | `big` |
| 8 | Two-roof pavilion | 2 floors, red balcony | 80,000 | Level 25, all 3 plots | `pavilion` |
| Extra | Storehouse (kura) | More bag space | 3,000 | Any house | `kura` |

Small upgrades between steps: roof colour, wall colour, noren curtain, rooms, decorations. Pictures: `docs/images/village-house-designs.jpg`, `docs/images/village-red-eave-houses.jpg`.

**Plot look (agreed with owner):** natural short grass (no flat green "mat"), no round "dummy" shrubs, real leafy crops in a wooden-edged bed, gravel around the house and a gravel path with stepping stones to a gate, bamboo fence (yotsume-gaki), signboard on a post beside the gate. See `docs/images/village-hut-natural-plot.jpg`.

**Starter plot layout (proposed, 16 m wide × 14 m deep).** Big enough that the hut can grow up to Home 6 without moving, with a farm and trees around it:

| Zone | Size | What goes there |
| --- | --- | --- |
| House and gravel | 9 m × 7.5 m, back middle | Hut now; fits the farmhouse (8.2 × 7.4 m) and up to the veranda house later |
| Back corners | 3.5 m × 7.5 m each side | Storehouse (3.6 × 3.6 m) on one side, a row of tea bushes on the other |
| Farm | 6.5 m × 6.5 m, front left | 6 beds of 1.2 × 3 m in two rows, 0.6 m paths between (Phase 1); more beds later |
| Trees | 6.5 m × 6.5 m, front right | 3 tree spots, 3 m apart: fruit trees or a cherry, maple or pine for looks |
| Path and gate | 1.7 m wide, front middle | Gravel path with stepping stones to the gate and signboard |

**Fruit trees (new).** Bought as saplings, they take a few real days to grow and then fruit again every 2 days. They give players a reason to plan ahead and come back:

| Tree | Season | Grows in | Fruit sells for | Cooks into |
| --- | --- | --- | --- | --- |
| Plum (ume) | Spring | 3 days | 35 | Pickled plums |
| Yuzu | Winter | 4 days | 40 | Yuzu tea |
| Persimmon | Autumn | 4 days | 45 | Dried persimmon |

Bigger plots mean fewer plots fit along the prototype's walking loop: the plots there sit 8 m off the path and need re-spacing before this size can be tried in the prototype.

## Things to collect

River fish (sweetfish, carp, catfish, trout; rare golden koi), sea fish later, forage (mushrooms, bamboo shoots, chestnuts, herbs, stones), decorations (stone lantern, bonsai, bamboo fence, wind chime, paper lanterns, daruma, small torii, koi pond, cherry sapling, bench), one festival decoration per festival, a collection book.

## Village characters

Shopkeeper (general store), carpenter, tea master, old fisherman, shrine keeper, a small animal guide for new players. Original designs; must not resemble characters from other games. Phase 1 needs only the shopkeeper and guide.

## Look, sound, controls

- Same warm night look as the surprise walk, simpler models for cheap phones; only the player's district loads in full.
- Camera behind the player; top-down on your own plot for planting/placing.
- Phone: joystick + tap to use. Desktop: WASD/arrows, mouse to look.
- Avatar: yukata colours, hair, hat.
- Sound: soft koto and flute, water, birds, crickets/frogs at night, festival drums; one mute button.
