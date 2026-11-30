[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![make.fun rank](https://make.fun/badge/best-pirate-game-20261130-1000/kaamuhdi/pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![make.fun reward](https://make.fun/badge/best-pirate-game-20261130-1000/kaamuhdi/pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

# Blacktide — Bajak Laut Laut Hitam

Entry for the make.fun bounty **"Make the best pirate game"**
(`best-pirate-game-20261130-1000`): a complete 2D pirate game that runs
offline in a desktop browser from its own static files — no build step,
no network request, no library.

## The game

You captain the black-sailed brig **Blacktide** on a charted sea: latitude
lines, a compass rose, named islands and red X-marks where the treasure
lies. The wind blows from a direction that shifts every few seconds, and
your speed depends on how your heading and your sails answer it — full
sail with the wind at your back is fast; beating into a headwind is slow.
Gold weighs the ship down, so every doubloon you plunder costs a little
speed.

**Redwake sloops** appear on the horizon, close to broadside range and
fire back. Sink one for gold and crew; sink three and the sea is yours.
Sail onto an X-mark to dig up a treasure chest. When your hull gives out,
the Blacktide goes down — and you sail again.

## Controls

- **A / D** (or ← / →) — steer
- **W / S** (or ↑ / ↓) — hoist or strike sail (0–3 levels)
- **SPACE** — fire the port broadside
- **SHIFT** — fire the starboard broadside
- **Q / E** — aim the cannon arc (port / starboard), **F** swaps sides
- **M** — mute, **R** — rematch
- Mouse: click the PORT / STARBOARD GUNS buttons, or the SET SAIL button

Before you fire, the **cannon arc is drawn on the water** — a dashed fan
showing where the shot will fall. Cannon fire is synthesized live with
WebAudio (thunder, splashes, sea swell, coin and bell), with no audio
files.

## How to play

```sh
node serve.ts
# open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

## Layout

```
main.ts            the hand-in program (Node 22, stdlib only)
serve.ts           static server for local playtesting
shots.json         the four deterministic screenshot poses
game/
  index.html       canvas + UI shell
  src/config.js    tuning: ship, cannon, wind, world, crew
  src/random.js    seeded RNG + angle helpers
  src/input.js     keyboard + mouse
  src/ship.js      the Blacktide: sailing, wind, drawing
  src/enemy.js     Redwake sloops: approach, broadside, sinking
  src/cannon.js    broadsides, the arc on the water, balls, hits
  src/world.js     charted sea, islands, treasure, swell
  src/crew.js      crew & cargo panel
  src/audio.js     WebAudio synth: cannon, sea, coin, bell
  src/render.js    particles, wind compass, minimap, screens
  src/shots.js     deterministic ?shot= poses for screenshots
  src/main.js      game loop + state machine
screenshots/      4 real renders of the game (cover: 1-sail.jpg)
```

## Screenshots

Deterministic poses via query string, same frame on every load:

- `?shot=sail` — full sail on the charted sea, crew panel, enemy sails on the horizon, cannon arc on the water
- `?shot=cannon` — broadside in flight, arc, splashes and smoke
- `?shot=start` — title screen
- `?shot=win` — victory screen after the third sinking

License: MIT.
