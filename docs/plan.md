# Otaga Meadows: plan and research

Planning notes for the game, as of 20 Dec 2026. The same plan lives as a Claude doc: https://claude.ai/artifact/4NfdrvuTyHMidtEb3dGczV (owner's account). This file is the copy to keep in the repo.

## The idea

One shared Japanese village on the web. Anyone signs in with Google, gets a small plot, builds a house, farms and trades with everyone else. It starts as a website (three.js), then becomes iOS and Android apps from the same code (Capacitor).

**Daily loop**

1. Sign in and walk to your plot.
2. Water and harvest crops that grew while you were away.
3. Turn crops into goods (tea, rice cakes, pickles) or sell them raw.
4. Sell at the village shop or to other players at the market street.
5. Spend coins on seeds, a bigger house, decorations or the plot next door.
6. Visit friends, join village events, log off until crops are ready.

**What makes it different:** a calm, good-looking Japanese night-and-day village in the browser, no download, real neighbours, a player-run market. The surprise-walk garden (from the websitebuilder project) becomes the village centre.

## What similar games teach us

| Game | What it does | What we take |
| --- | --- | --- |
| Sunflower Land | Browser farming with Google sign-in; expand your own island | Browser + Google sign-in works; land grows by expanding your own plot. Skip its crypto/NFT side. |
| Hay Day | Mobile farm; players sell through a roadside shop. An Oxford researcher called its trading clumsy. | A stall per player works; make trading simple: list item, set price, buyer pays. |
| Palia | Cozy online game, no combat, home plot, farming, cooking, decorating | Skills feed each other. Reviewers disliked that home plots sat alone; ours sit in the shared village. |
| Animal Crossing | Real-time days and seasons, visiting friends | Real-time crops and seasons bring people back daily. |
| Stardew Valley | Farm, crafting, fishing, festivals | Festivals on set days; calm pace. |
| Habbo Hotel | Old browser world, rooms, furniture trading | Rare decorations become trade goods; open chat needs heavy moderation. |

Lessons: land grows by expanding; simple visible market; homes inside the shared world; seasons/festivals/real-time crops; no crypto or real-money trading.

## Features and phases

| Feature | What it is | Phase |
| --- | --- | --- |
| Google sign-in and profile | Sign in, village name, simple avatar | 1 |
| Starter plot | Fenced plot, starter hut, soil beds, path | 1 |
| Farming | Till, plant, water, harvest; real-time growth | 1 |
| Inventory and village shop | Bag; shop sells seeds, buys crops at fixed prices | 1 |
| House styles | Japanese styles (see world.md) | 1 (hut + farmhouse), rest later |
| House upgrades and decorations | Roof/wall colours, noren, lanterns, bonsai, koi pond | 2 |
| Cooking and crafting | Tea, rice cakes, pickles, lanterns | 2 |
| Fishing | Pond and river | 2 |
| Visiting friends | Open a friend's plot by link, leave a gift | 2 |
| Crop-ready alerts | Web push | 2 |
| Seasons | Spring, summer, autumn, winter, each with own crops | 2 |
| Shared live village | See other players move in real time | 3 |
| Buying land | Buy the free plot next to yours | 3 |
| Emotes and quick phrases | Wave, bow, cheer; preset phrases | 3 |
| Village events | Festivals at the stage, fireworks nights | 3 |
| Market street | Player stalls with prices | 4 |
| Village tasks | Shared goals with rewards | 4 |
| Surprise walk gifts | Make a surprise walk for a friend | 4 |
| Animals | Chickens, ducks, cow | Later |
| Text chat | Only after moderation tools | Later |

## Land and village design

- Shared **village centre** (owned by nobody): pond and red bridge, shrine, festival stage, market street, general store, carpenter.
- **Districts** of about 50 plots each around the centre. When a district is ~80% full, the next opens. New players start in the newest district.
- **Plots** on a 1 m grid. Build only inside your border. Buy the plot touching yours to grow, up to 2 x 2.
- **Starter plot size (proposed): 16 m × 14 m (224 m²)**, up from the prototype's 10.4 × 9.1 m (~95 m²). That leaves room around the house for a farm and fruit trees from day one (layout in world.md). At 2 x 2 a player has 32 m × 28 m.
- **Land buying:** first only from the village with coins (centre-adjacent costs more). Later player-to-player sales for coins with a ~5% fee. Never real money.
- **Inactive players:** after ~60 days the plot sleeps (crops wither); after ~180 days the house is packed into storage and the land returns to the village. Must be in the terms.
- Districts also let each phone load only nearby players and houses.

## New player flow

1. Sign in with Google (one starter plot per Google account).
2. Pick a village name and simple look.
3. Choose a plot on a map of the newest district, or "Pick for me" (nearest free plot to the centre). Invite links place you near the friend if a plot is free.
4. Read and sign the **land deed** (see below). The server then claims the plot and saves the signed deed in one transaction. If two players tap the same plot, one gets "Just taken, pick another".
5. Starter home appears: free small hut, lawn, bamboo fence with your name on the gate, one empty bed, seeds and 200 coins.
6. Guided first day: guide walks gate → centre → back, shows the store, planting and watering.
7. One free home move in the first week.

## Land deed: the agreement when you claim a plot

Getting land should feel official, and the rules should be clear from day one. Before a plot is claimed, the player sees a **land deed**: a paper-scroll card they sign with a red hanko-style seal.

**On the deed**

- Deed number, holder's village name, district and plot number, size (16 m × 14 m), date.
- "Granted free by the village of Otaga Meadows."

**What you may do on your land:** build, farm, plant trees and decorate inside the fence; invite visitors; later, sell or swap it to other players for coins (5% fee).

**What you agree to (short and plain)**

1. One free starter plot per Google account.
2. The land is part of the game. You get the right to use it in the game; it is not real property. It can never be bought, sold or swapped for real money, inside or outside the game.
3. Keep it kind: no offensive names, signs or shapes on your plot.
4. Visit your land: after 60 days away the plot sleeps and crops wither. After 180 days the house is packed into storage and the land goes back to the village. If you come back you get a new plot and your house back.
5. The village may move a plot for repairs or village changes, with notice, to one of the same size or better.
6. You are 18 or older.

Below the rules: links to the full terms and privacy notice, an "I have read the rules" tick box, and a **Sign** button that stamps the seal. Nothing is claimed until it is signed.

**After signing:** the deed hangs framed in the house and can be opened from the menu; the holder's name goes on the gate sign. Each extra plot bought gets its own deed; a land sale moves the deed to the new holder.

**On the server:** `deeds/{deedId}` with uid, plotId, district, size, termsVersion, signedName and signedAt (server time), written by a Cloud Function in the same transaction as the plot claim; players can read but never write it. This is also the consent record the DPDP rules need. When the terms change, show what changed and ask to sign again at the next sign-in; the land stays theirs meanwhile.

**Before launch:** a lawyer should check the wording, rule 2 most of all: it is what keeps land and coins clear of the Online Gaming Act.

## Economy

One coin, earned only by playing. Coins must leave the game about as fast as they enter.

- **Taps:** selling to the village shop, daily orders, village tasks, festival rewards.
- **Drains:** seeds, tools, house upgrades, land, stall rent, ~5% fee on player sales and land sales, decorations.
- **Market rules:** server moves item and coins together; shop buy price is the floor; price board shows last sale; rare seasonal items; daily sell limit per account.
- **Real money (optional, later):** cosmetics only. Never converts to coins, land or real money; nothing bought helps you win.
- **Land prices (first guesses):** district edge ~2,000; near district square ~4,000; next to centre/pond ~8,000 coins.
- Watch after launch: total coins, average rice/tea price, coins earned per player per day.
- **Built in the test build (numbers in `src/game/catalog.js`):** start with 200 coins and a few seeds. 5 crops (daikon, eggplant, strawberries, napa cabbage, sweet potatoes), each needs watering (dry soil grows at half speed) and wilts a game day after ripening. Sell to the general store at once at 70% of the fair price (300 a day), or from your own stall (1,500 once) at your own price: villagers buy faster when the price is near the market price, 5% fee. Market prices move a little each day and dip when a lot of one crop is sold. Spend on seeds (4–10), saplings (300–450), furniture (60–800), Plot 13 (2,000) and Plot 14 (2,500). How it is built: `docs/game-structure.md`.

## How it's built

- **Game:** three.js + Vite (React optional for menus). Districts load one at a time, LOD for far ones.
- **Sign-in:** Firebase Authentication with Google (free to 50,000 monthly active users).
- **Saved world:** Firestore: `players`, `plots`, `inventory`, `market`, `trades` (log). Clients read their own data; security rules block writing coins/items.
- **Game rules on the server:** Cloud Functions for harvest, buy, sell, trade, buy land. Crop growth checked by server time.
- **Live players (Phase 3):** Colyseus (open-source Node.js server), one room per district, checks the Google token. Positions stay in memory, never in Firestore.
- **Apps later:** Capacitor wrap of the web game.

Architecture rule: **every coin change goes through the server, never the player's phone.**

## Running costs (estimates)

| Daily players | Firestore | Functions | Hosting | Live server | Total / month |
| --- | --- | --- | --- | --- | --- |
| 100 | free | free | free | ~$15 | ~$15 |
| 1,000 | ~$4 | free | $0–12 | ~$15 | ~$20–30 |
| 10,000 | ~$45 | ~$5 + run time | $15–135 | ~$45–90 | ~$110–280 |

Assumes ~50 actions/player/day (2 writes + 4 reads each) and ~3 MB download unless cached. Prices: Firestore reads $0.03 / writes $0.09 per 100k after free quota; Functions free to 2M/month then $0.40/M; Hosting free to 360 MB/day then $0.15/GB; Colyseus Cloud from $15/month per location. Keep low: browser caching, batch saves, live server only for shared village, budget alert.

## Legal and safety (research, not legal advice; get a lawyer before charging money)

- **Promotion and Regulation of Online Gaming Act, 2025 (India):** bans online money games (paying money or "other stakes" hoping to win money/enrichment). "Other stakes" includes coins/credits/tokens convertible to money. Cosmetic, non-tradeable items look unlikely to be affected; bought coins are likely fine only if they can't be withdrawn, converted or resold.
- **Therefore:** no cash-out ever; no buying coins that can buy land or be traded; no loot boxes; ban real-money trading of accounts/coins/land.
- **DPDP Act and Rules 2025:** under-18s are children; verifiable parental consent needed. Most duties start ~May 2027. Start 18+ only; collect only name, email, game data; privacy notice; account deletion.
- **App stores (later):** Apple may require Sign in with Apple next to Google; in-app digital sales usually must use store billing.
- **Safety:** name filter, report/block, emotes before chat, simple admin page.

## Build phases

| Phase | Weeks (rough, one developer + Claude) | Contents | Check before next |
| --- | --- | --- | --- |
| 1 My plot | 6–8 | Google sign-in, starter plot + house, real-time farming, village shop, saved online | Testers come back 3 days in a row |
| 2 Home life | 4–6 | Cooking, fishing, decorations, visit by link, gifts, seasons, alerts | Players visit each other |
| 3 Village | 8–10 | See players live, districts, buy land, emotes, festivals | 50 players per district run smooth |
| 4 Market | 6–8 | Market stalls, price board, village tasks, surprise walk gifts | Prices stay steady for a month |
| Apps | 3–4 | iOS and Android via Capacitor | |

**Phase 1 in detail:** Firebase Blaze + Google sign-in + security rules; one district from the garden (centre + ~20 plots); starter plot with one house style and 6 beds; 5 crops with server-checked growth; bag, shop, coins; test on 3 phones (cheap Android, mid Android, iPhone) with 20 testers.

## Decisions still open

- [x] Game name: **Otaga Meadows**
- [ ] Starter plot size: 16 m × 14 m proposed (prototype has 10.4 × 9.1 m)
- [ ] Land deed wording (lawyer check)
- [ ] Address: own domain vs sub-address (e.g. meadows.otaga.in)
- [ ] Money: free with cosmetics later, fully free, or one-time price
- [ ] Age: 18+ at launch, or parental consent from day one
- [ ] Look: realistic night garden vs lighter style for cheap phones
- [ ] Day and night: real time, always night, or player's choice
- [x] Avatar in Phase 1: yes, a simple villager with the camera behind; first person as an option
- [x] Home interiors: Phase 1 one basic room (bed, chest, framed deed); full decorating in Phase 2
- [ ] Starting crops (5–8)
- [ ] First house styles
- [ ] Languages (English only, or Hindi/Malayalam too)
- [ ] Who builds and runs it, who handles reports
