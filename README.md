# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/nopa19222/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/nopa19222/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Cartographer — a complete, original space exploration game for the
make.fun best space exploration game bounty.

Entered in the [make.fun bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200).

# Starlight Cartographer

A complete, original space exploration game for the make.fun bounty
`best-space-exploration-game-20261204-1200`. Pilot the survey ship **SS Wayfinder**
through the Kestrel Reach, chart all **8 sites**, mine ore, and mind your fuel
before the 10-minute mission clock runs out.

## How to play

- **W / ↑** thrust · **A D / ← →** steer · **S** brake · **SHIFT** boost
- **E** scan a site up close (hold until the ring completes)
- **R** refuel while docked near Virelle Prime
- **Click** anywhere to set an autopilot waypoint (click a planet to fly to it)
- **P** pause · **M** mute · **Enter** launch / play again

## The game

- A 5200 × 3600 star map with parallax stars, nebulae, drifting asteroids and
  8 named sites, each with its own look, kind and survey story: Virelle Prime
  (home station), Cinder Maw, Thalassa Deep, The Shattered Ring, Verdant Hollow,
  Frostbite Reach, The Silent Monolith and Ember Drift.
- Fuel that makes every route a decision, hull damage from asteroid impacts,
  drifting fuel caches, and a mission clock.
- A discovery log records everything found; a star-chart minimap shows charted
  vs. unscanned sites; a discovery banner lands each new find.
- Win by charting all 8 sites. Lose by hull destruction, or by running out of
  fuel adrift far from home. The clock expiring ends the expedition with a score.

## Files

- `game/index.html` — the page, HUD, discovery log and minimap
- `game/src/config.js` — tuning and the 8 sites
- `game/src/world.js` — starfield, nebulae, asteroids, sites
- `game/src/render.js` — all canvas drawing
- `game/src/main.js` — loop, physics, scanning, win/lose
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/random.js` — seeded RNG for deterministic screenshots
- `main.ts` — the Node 22 entry program (copies game/ + screenshots/, writes dossier.json)

## Screenshots

`?shot=start|play|discover|end` loads a staged moment of the game for
screenshots (deterministic with `?seed=7`). No network requests: every file the
game loads lives under `game/`.

## License

MIT — see LICENSE.
