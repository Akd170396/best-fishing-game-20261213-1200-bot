# best-fishing-game-20261213-1200-bot

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Akd170396/best-fishing-game-20261213-1200-bot/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Akd170396/best-fishing-game-20261213-1200-bot/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Last Light at Kala Pier.** An original fishing game that plays offline in a desktop browser from its own files. Seven days to earn 1,500 coins and light the festival lantern. Aim your cast at the shallows, the channel or the deep, release in the green sweet spot, and watch the shadow circle your bobber — nibbles lie, so strike only when the bobber vanishes. Then the fight is read through the line: hold to reel, ease off while the fish runs, reel hard while it rests, and lean against its pull before the tension meter reaches the red and the line sings itself apart. Every catch is counted in the day's log with what the day was worth; sell it, or release it for goodwill that rare fish notice.

Fourteen species feed by spot and by hour — silver sprat and amber perch off the pier, velvet catfish and moon eels in the mangroves at dusk, coral grouper and sunset sailfish over Ember Reef at last light, blue lanternfish carrying their own lamps at night, and Kala, the Bay Mother, somewhere in the Moon Lagoon. Four spots unlock by boat, the sky turns through dawn, midday, last light and night, and the harbour shop sells five gear tracks — rod, line, lure, cooler (longer days) and pier lantern — each tier changing how the next cast feels.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network request. Add `?seed=N` to replay the same week.

## How to play

- **Mouse** — aim the cast ring. **Hold mouse / Space** — charge; release in the green sweet spot to land on your mark.
- **Click / Space** when the bobber vanishes and ❗ shows — strike. Striking at a nibble scares the fish off; a fast strike is a clean hook (+15%).
- **Hold** to reel. Ease off while it runs, reel hard while it rests, **A/D** lean against its pull. Red tension snaps the line; slack line shakes the hook free.
- **Enter / click** — sell a landed catch. **R** — release it for goodwill.
- **L** — the day's log. **B** — harbour shop. **1–4** — travel between spots. **H** — help. **P** — pause. **M** — mute.

## What's inside

- `game/index.html` + `game/src/` — the game, split by job: `config.js` (fourteen species, four spots, gear, the clock's moods), `random.js` (seeded RNG), `audio.js` (synthesised WebAudio waves, cast, bite, reel and a dusk melody), `input.js` (keyboard + mouse), `world.js` (cast, wait, fight, log, shop, festival goal), `render.js` (sky, shores, water, fisher, species-drawn fish), `hud.js` (counted day, tension meter, log, shop, title and day-end screens), `shots.js` (the four screenshot scenes), `main.js` (boot and frame loop).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (set `MAKEFUN_OUTPUT_DIR` to stand in for `/output`).
- `screenshots/` — four real renders of the game's own code: a sailfish leaping on a singing line beside the day's counted log, the dawn title, a prism trout landed and priced, and the harbour shop after a day worth 499 coins.

---

<sub>Entered on [make.fun](https://make.fun/?ref=s3svssng&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
