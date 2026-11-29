# Space Wanderer

A cartoon space adventure that runs in one HTML file. You're an astronaut wandering the galaxy to become a hero.
Each planet is a self-contained 15–30 minute episode with puzzles, sneaking, gadgets and choices. There's no combat.

**Play:** open `index.html` in any modern browser (desktop or phone). No install, no server.

| Key | Action |
|---|---|
| WASD / arrows | walk (or tap where to go) |
| E / Enter | talk, use, examine (or tap the thing) |
| Space | use gadget (Hop-Boots) |
| M | map |
| Q | quest log |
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
  hud.js                inventory, quest log, objective banner, toasts, map
  gadgets.js            gadgets that carry over between planets (Hop-Boots)
  game.js               state machine, saves, the planet API (`game.*`), update + draw loop
src/planets/
  01-verdalis.js        Episode 1: The Shipwreck of Verdalis (data + small story scripts)
tools/playtest.js       headless playthrough (needs Playwright): npm test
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
