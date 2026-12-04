# Lumen Drift — a survey run through the Veil Expanse

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/huangyaomian/space-exploration-game-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/huangyaomian/space-exploration-game-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original space exploration game for the [make.fun “Make the best space exploration game” bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Pure static files — no build step, no network, plays offline in desktop Chrome.

## The game

You pilot the survey ship **Kestrel** through a procedurally generated sector,
the **Veil Expanse**. Every site on the map is worth reaching: ore worlds,
a frozen ocean, a fuel cache, a dead ring-city — and something the ring-city
wakes. Fuel is finite and the mission clock is ticking, so every burn is a
decision: push further out for richer finds, or turn back to the fuel cache
before you drift dark.

- **Thrust with inertia and drift** — WASD / arrow keys, the ship glides and
  turns the way a real hull would.
- **Scan to discover** — fly close to a site and press **E** (or click it).
  Each discovery lands in the **discovery log** and changes the route:
  the Verdant Relic wakes a hidden vault world; the Waystation Halo cache
  refuels you; the Ion Tempest drinks your fuel if you stray inside.
- **Win** by surveying every site before the clock runs out; **lose** when
  the clock hits zero or the tanks run dry.
- **HUD** shows the fuel gauge, ore / ice / sample figures, score, survey
  progress, the mission clock, and the discovery log — all in one frame.
- **Sound** is synthesised live with WebAudio: scan blips, discovery
  chimes, a thrust rumble. No audio files, no network.

## How to play

1. Press **Enter** (or click) to launch.
2. **WASD / arrows** — thrust. Let go and the ship drifts.
3. Fly to a planet, press **E** when close (or click the planet) to scan it.
4. Watch the **discovery log** — it tells you what each find changes.
5. Survey all sites before the clock runs out. **R** restarts, **M** mutes.

## Play it

Serve `game/` with any static server and open `game/index.html`. For example,
from this directory:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

No install and no network is needed: every script, style and sound the page
uses lives under `game/`.

## Files

- `game/index.html` — the page (start screen, play screen, end screens)
- `game/styles.css` — page chrome; all in-game art is canvas-drawn
- `game/src/main.js` — the game loop, scanning, win/lose, screenshot presets
- `game/src/world.js` — sector generation: starfield, nebulae, survey sites
- `game/src/ship.js` — ship physics: thrust, drift, fuel burn, storm drain
- `game/src/render.js` — everything drawn: planets, storm, ship, title/end
- `game/src/hud.js` — game state, discovery log, HUD (fuel, resources, clock)
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio-synthesised sound effects
- `game/src/random.js` — seeded RNG so one seed builds the same sector
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real browser renders: title, mid-flight, survey complete

## License

MIT — see [LICENSE](LICENSE).
