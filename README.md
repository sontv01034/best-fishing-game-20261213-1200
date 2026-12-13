# Lantern Tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sontv01034/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sontv01034/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One evening at Gullmere Pier. Cast into golden water, read the surge before
it snaps your line, and sell the day at the stall — earn **680 coins** between
17:00 and 21:00, before the lanterns take the pier.

Built for the make.fun bounty
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).
Everything is original: the pier, the ten invented species, the art (canvas
paths, no sprites) and the sound (synthesised waves, plips and reel clicks,
no audio files).

## Play

```sh
node serve.ts        # then open http://localhost:8080/
```

Or serve `game/` with any static HTTP server and open `game/index.html`.
No build step, no network requests, keyboard and mouse.

## How to fish

1. **Pick a spot** — `1` Shallows (quick, small), `2` Kelp Bed (patient,
   better prices), `3` Deep Channel (strong fish, rare visitors). Spots and
   the hour both matter: golden hour, dusk and lantern dark each wake a
   different crowd.
2. **Hold SPACE or the mouse** to charge the cast, release to throw. Power
   chooses where the bobber lands; a better rod stretches the whole range.
3. **Watch the bobber.** A nibble is a tease. When it plunges and `!`
   flashes, press at once to hook — early scares the fish, late loses it.
4. **Read the fish.** Hold to reel while it drifts calm. When it gathers
   and **SURGE** flashes, ease off: reeling into a surge spikes line
   tension and snaps the line. Lean with `A`/`D` (or the mouse) against
   its run to shave tension.
5. **Sell and upgrade.** Every catch pays at the stall the moment it lands,
   and the day log keeps the running worth. Spend on rod, reel, line,
   pier lantern and better bait — each rung changes the cast itself.
6. **Beat the dark.** Ten species from Pebble Minnow to the Aurora
   Sovereign, which only rises under lantern light. `L` log, `B` stall,
   `H` help, `X` reel in, `R` new evening, `M` mute.

## Layout

- `game/index.html` + `game/style.css` — page and chrome
- `game/src/config.js` — species, spots, bait, gear, the evening clock
- `game/src/fishing.js` — cast, bite and the read-the-fish reel fight
- `game/src/economy.js` — the stall, the log, the collection
- `game/src/render.js` — sky, water, pier, angler, meters
- `game/src/fish-art.js` — every fish drawn from its body plan and pattern
- `game/src/ui.js` — HUD, log, shop, catch card, verdict
- `game/src/audio.js` — synthesised waves and reel clicks
- `game/src/shots.js` — deterministic screenshot poses (`?shot=hooked` etc.)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — pocket static server for play-testing

MIT licensed; see `LICENSE`.
