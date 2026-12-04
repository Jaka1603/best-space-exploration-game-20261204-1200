# BEACONLIGHT

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Jaka1603/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Jaka1603/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Relight the dead beacons, and the way home charts itself — one light at a time.**

A space exploration game for the make.fun competition
`best-space-exploration-game-20261204-1200`. Pilot the survey skiff
*Kestrel* across the Virelia Reach: five dead beacons, one beside each
planet. The next beacon stays hidden until the last one burns again, so
every relight redraws the route home.

## How to play

Open `game/index.html` in a desktop browser — no build step, no network.

- **W A S D / arrows** — steer and thrust (Newtonian drift, star gravity pulls)
- **S** — brake · **Space** — scan (costs 2 fuel, reveals planets and beacons)
- **E** (hold) — relight a beacon within range (2.5 s channel)
- **M** — mute · **R** — restart

Fuel burns on thrust. Refuel by docking at Haven Ring or solar-scooping
near the star — close to the star is fast fuel and real gravity risk.
Asteroids cost 9 hull on impact. Scan a planet first for +25 points;
relight a beacon for +100 and a chart fragment. Light all five beacons
to chart the way home and win.

## Screenshots

Rendered by the game's own code in demo mode (`?shot=<name>&seed=1`):

1. `1-cover.jpg` — channeling Ember Watch under the lava planet
2. `2-scan.jpg` — scan ring answering, Frost Watch on the chart lane
3. `3-relight.jpg` — mid-channel at Frost Watch, Frost below
4. `4-charted.jpg` — all five lights burning: the way home is charted

## Layout

```
game/
  index.html      shell + HUD
  src/config.js   tuning: palette, scale, costs
  src/random.js   seeded RNG
  src/world.js    star system, planets, beacons, asteroids
  src/ship.js     flight model, gravity, collisions, fuel
  src/scan.js     scan ring + relight channel
  src/render.js   canvas drawing: sky, planets, ship, effects
  src/input.js    keyboard
  src/audio.js    synthesized WebAudio (no audio files)
  src/shots.js    demo-mode autopilot + staged cameras
  src/main.js     game loop, HUD, overlays
main.ts           builds the dossier (vendored make.fun library)
serve.ts          local static server for screenshots/playtests
```

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/dossier.json` (≤ 160 KiB) plus `out/game/` and
`out/screenshots/`. Two runs produce byte-identical dossiers.
