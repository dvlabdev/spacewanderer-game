# Space Wanderer

A cartoon space adventure that runs in one HTML file. You're an astronaut wandering the galaxy to become a hero.
Each planet is a self-contained 15–30 minute episode with puzzles, sneaking, gadgets and choices. There's no combat.

**Play:** open `index.html` in any modern browser (desktop or phone). No install, no server.

| Key | Action |
|---|---|
| WASD / arrows | walk (on touch: drag anywhere for a stick, or tap where to go) |
| E / Enter | talk, use, examine (or tap the thing) |
| Space | use gadget (Hop-Boots) |
| Tab | open the book: Journal, Backpack, Map, Ship (game pauses) |
| J / B / M / P | jump straight to the Journal / Backpack / Map / Ship page |
| Q | quest log |
| H / G | hint ping / assist arrow |
| X | sound on/off |

## Project layout

```
index.html              <- the built game (one file, commit it)
dev.html                <- loads the source files directly: edit, refresh, no build
build.js                <- node build.js : src -> index.html + dev.html
src/template.html       <- the page shell
src/engine/             <- shared by every planet
  core.js               canvas, math, seeded random, synthesized sound, registries (SW.*)
  draw.js               drawing primitives + shared art (trees, rocks, blibs, astronaut, ship...)
  world.js              builds a world from a planet description; ground painter; collisions
  dialog.js             conversations (pages, choices, typewriter)
  hud.js                inventory, quest log, objective banner, buttons, toasts
  ui.js                 the book (Journal, Backpack, hand-drawn Map, Ship), touch stick, speech bubbles
  gadgets.js            gadgets that carry over between planets (Hop-Boots)
  dev.js                dev mode (off unless the URL has ?dev): test panel, cheats, sandbox map
  game.js               state machine, saves, the planet API (`game.*`), update + draw loop
src/planets/
  01-verdalis.js        Episode 1: The Shipwreck of Verdalis (data + small story scripts)
tools/playtest.js       headless playthrough (needs Playwright): npm test
tools/devtest.js        dev mode smoke test: npm run devtest
docs/ADDING_A_PLANET.md how to add an episode
```

## Design pillars

1. One planet, one story: each planet is a self-contained 15–30 minute episode.
2. Charm over complexity.
3. Brains and nerve, not fists: puzzles, sneaking, gadgets, choices. No health and no game over.
4. Gadgets are progression and carry over between planets.
5. Reputation follows you between planets.
6. Lean by design: a small engine, and each planet is pure data. All art is drawn in code, with no libraries and no image files.
7. Always readable: three-quarter top-down view, clear goals, no dead ends.

## Saves

All saves are in `localStorage`:
- `spacewanderer.profile` holds gadgets, reputation per planet and finished planets. It carries over between planets.
- `spacewanderer.planet.<id>` holds progress on one planet. It autosaves every 3 seconds and is cleared at takeoff.

## Dev mode (for testing)

Open `index.html?dev` (or `dev.html?dev`). It is off without `?dev`, so players never see it.
- **`** (backquote) or the red DEV badge opens the panel. **Alt + click** teleports.
- The panel can start any planet or the hidden **Sandbox** (a small map with every engine kind), skip the intro, jump to a chapter, teleport to points, pads, people and props, change items, gadgets and story flags, set the companion and rival, damage or repair ship systems, and toggle ghost (drones ignore you), no-clip and game speed.
- From the console or a test: `SW.dev.tp('village')`, `SW.dev.give('glims', 50)`, `SW.dev.preset(2)`, `SW.dev.sandbox()`, `SW.dev.ship('engine', 0)`.
- Chapter jumps come from `SW.devPresets.<planetId>` (Verdalis's are in `src/engine/dev.js`).
