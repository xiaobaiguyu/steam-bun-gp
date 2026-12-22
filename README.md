# STEAM BUN GP — Lantern Night Circuit

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/xiaobaiguyu/steam-bun-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/xiaobaiguyu/steam-bun-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Eight steamer-basket karts. One lantern-lit night circuit. Three laps.**

A complete kart racer in a single chase view: a starting grid under the
countdown, seven rival racers holding their lines through S-curves and
hills, floating item crates on the racing line, drift-charge boosts,
offroad rumble, a checkered finish under its arch — and a results board
when you cross it. It runs offline in a desktop browser from static
files — no build step, no libraries, no network requests, every sound
synthesised with WebAudio.

## The race

- **Grid & laps** — 8 karts, 3 laps of the Lantern Night Circuit, live
  position and lap counters, a progress ribbon with every kart on it.
- **Item crates** — grab a `?` crate for a **chili boost**, a **dumpling
  shield** that shrugs off bumps, or a **lantern firework** that startles
  the rival ahead. Odds lean toward whoever needs help.
- **Drift** — hold Shift while steering to charge blue, then gold sparks;
  release for the boost. Grass and lantern poles slow you down.
- **Rivals** — Miso, Pepper, Nori, Plum, Sesame, Ginger and Tofu lean
  into curves, lift for the hard ones and keep the pack honest.

## How to play

- **W / ↑** drive · **S / ↓** brake · **A D / ← →** steer
- **Shift / Space** drift (release to boost) · **E** use item
- **Mouse** steers by leaning to a side; **click** uses your item
- **R** restart · **M** mute

## Run it

```sh
node serve.ts          # http://localhost:8080
```

Screenshot scenes: `?shot=cover|grid|item|finish`.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/styles.css` — the page shell around the race canvas
- `game/src/track-circuit.js` — the Lantern Night Circuit: curves, hills, crates
- `game/src/race-state.js` — grid, laps, position and finish bookkeeping
- `game/src/kart-physics.js` — driving, drift charge, bumps, lap crossing
- `game/src/rival-racers.js` — the seven AI karts and their racing lines
- `game/src/item-boxes.js` — item crates and the three items they hand out
- `game/src/road-renderer.js` — the chase camera: night sky and pseudo-3D road
- `game/src/kart-sprites.js` — steamer karts, lanterns, stalls, finish arch
- `game/src/hud-overlay.js` — position/lap counters, item slot, results
- `game/src/input-controller.js` — keyboard and mouse, both first-class
- `game/src/audio-synth.js` — engine, chimes and fanfare, all synthesised
- `game/src/main.js` — the race loop and the screenshot scenes
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
