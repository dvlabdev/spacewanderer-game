# Adding a planet

A planet is a single file, `src/planets/NN-name.js`. `NN` sets the episode order. The file calls `SW.planet({...})` with data and a few small story functions. The engine draws, moves, saves and runs the UI. You never edit the engine to add a planet.

## Steps

1. Copy `src/planets/01-verdalis.js` to `src/planets/02-<name>.js`. Keep the outer `{ ... }` block, so the planet's constants stay private.
2. Change `id`, `name`, `title`, `seed` and `globe` (the planet's colours on the title and end screens).
3. Lay out the world (see the reference below), then add people, items and story.
4. Run `node build.js`, then open `index.html`. During work, open `dev.html` instead, which needs no build.
5. Run `npm test`. This runs the episode 1 playthrough, so it catches engine regressions. Copy `tools/playtest.js` and adapt it to your planet.

When a player finishes planet N, the end screen offers "fly on" to planet N+1. Gadgets and reputation come along.

## The two arguments every story function gets

- `s` is this planet's saved state:
  - `s.inv.<item>` counts items.
  - `s.f.<flag>` holds your story flags. Anything JSON-safe works.
  - `s.ch` is the current chapter. `s.t` is time played.
  - `s.f.read_<noteId>`, `s.f.got_<chestId>` and `s.f.seq_<puzzle>` are set by the engine.
- `g` is the game API:

| Call | What it does |
|---|---|
| `g.give(item, n)` / `g.take(item, n)` / `g.has(item, n)` / `g.count(item)` | inventory |
| `g.say(who, pages)` | start a conversation (`g.self` is the player) |
| `g.toast(text)`, `g.float(text, color, at)`, `g.sfx(name)`, `g.shake(n)`, `g.burst(at, color)` | feedback |
| `g.npc(id)`, `g.prop(id)`, `g.nearest(pickupId)`, `g.point(spec)`, `g.ship`, `g.player`, `g.companion`, `g.rival` | look things up |
| `g.setCompanion('lost'/'follow'/'pal'/'home')`, `g.setRival('sleep'/'awake'/'chase'/'home')` | drive the companion and the rival |
| `g.grantGadget(id)`, `g.hasGadget(id)` | gadgets (kept in the profile) |
| `g.rep(n, why)` | reputation (best run per planet counts) |
| `g.missing()` | ship parts still missing, as text |
| `g.inside()` | is the player inside the chasm ring? |
| `g.shop(npc, greeting)` | open that NPC's shop (see `shop:` below) |

## Planet reference

**Positions.** Anywhere a position is needed, you can use:
- a point name: `'village'`
- an offset from a point: `{ at: 'camp', dx: 50, dy: -20 }`
- polar coordinates: `{ at: 'camp', r: 200, a: 1.2 }`, where `a` is in radians
- a distance toward another point: `{ at: 'camp', r: 340, toward: 'crystal' }`
- fixed coordinates: `{ x, y }`

**Layout**

| Key | What it is |
|---|---|
| `size`, `seed` | world size; the seed makes scattering repeatable |
| `points` | named places that the other entries refer to |
| `base` | default ground: colours, `scatter: [[artType, chance, minR, maxR], ...]`, `border` art |
| `regions` | circles with their own ground colours, scatter table, border and `colors: { tree: [...] }` |
| `paths` | dirt paths: `[from, to, bend]` |
| `plazas` | dirt circles at a point, with radius `r` |
| `water` | lakes made of circles (`blobs: [[dx, dy, r]]`), with lily `pads` |
| `chasms` | ring-shaped gorges. Only Hop-Boots cross them. `entry` marks the hop spots |
| `clear` | `[point, radius]` areas kept free of scattered decor |
| `fences` | post rings `{ id, at, r, gate: point, gap? }`. The gap faces `gate`; close it with a `gate` prop |
| `decor` | fixed scenery: `{ type, pos, r }`, or `{ type, at, ring: { r, angles } }` |
| `paintGround(vis)` | optional extra ground painting, such as craters |
| `ambient` | optional effects: `{ type: 'fireflies' \| 'butterflies', at, n, spread }` |
| `mapLabels` | `[text, position]` pairs shown on the map |

**Things**

| Key | What it is |
|---|---|
| `items` | `{ id: { name, icon, col, money?, part?, key? } }`. `money` is the currency (glims). `part` items count for the ship |
| `hud` | the item ids shown in the inventory bar |
| `pickups` | `{ id, look, item, n, near, rad, min, stays?, label?(s), onPick?(s, g) }`. `look` names an art entry (`plate`, `gem`, `berrybush`...) |
| `digs` | spots where a companion with `digs: <glims>` digs up treasure |
| `ship` | `{ pos, parts: { item: count }, canLaunch?(s) -> blockingText, ready }` |
| `npcs` | `{ id, name, pos, look: { col, acc, kid }, style?, wander?: { at, r }, shop? }` |
| `companion` | `{ id, name, style, look, pos, mode, digs?, onTouch(s, g, c) }` |
| `rival` | `{ id, name, style, home, mode, chase: { speed, penalty, timeout, safe: [{ at, r, why, when? }], onEnd(why, s, g) } }` |
| `patrols` | guards with searchlights: `{ around, r, speed, a, cone, spread }`, plus `patrolsOff(s)`, `patrolToss`, `spottedText`, `onSpotted` |
| `props` | interactive objects: `{ id, kind, name, pos, ... }`. Built-in: `note`, `switch` (`group`, `k`, `c`), `chest` (`opens(s)`, `gives`), or any art name. Engine kinds are listed below. `state(s, o)` sets how it looks |
| `puzzles` | `{ group: { code, solved(s), onSolve(s, g), onWrong? } }`. Switches in a group must be pressed in `code` order |

**Engine kinds** (`src/engine/things.js`). Each is used from `props`:

| Kind | Properties | What it does |
|---|---|---|
| `crate` | `r?`, `ex?` | Pushed by walking into it. Presses plates and blocks drone searchlights. Pressing E offers to reset it to where it started, so there are no dead ends |
| `plate` | | Pressed by a crate, the player, or the companion told to sit on it (E) |
| `gate` | `fence`, `plates: [ids]`, `opened`, `ex`, `exOpen` | Closes a fence's gap. Opens for good when all its plates are pressed (flag `open_<id>`) |
| `search` | `art`, `gives: { item: n }`, `found`, `empty` | Rummage once (flag `got_<id>`). Sparkles until searched |
| `sign` | `art`, `solid?` | A landmark you examine. Its text is `talk[id]` |
| `cover` | `r?` | Tall grass. Drones can't see you inside it |
| `pad` | `name: 'Launch pad: <place>'` | Found when you walk near it. Then E travels between found pads |

To add a kind: `SW.kinds.<name> = { verb, reach, canInteract?(o), passive?, init?(o), update?(o, dt), interact?(o), draw(o) }`. Use it in at least three places.

**Pacing tools** built into the engine: Shift to sprint, H for a hint ping (arrow for 7 s, 20 s cooldown; the companion runs ahead), G to toggle the assist arrow, and a map that fills in as you explore. Goals can return `dir: 'text'` to word the hint ping. The arrow is hidden by default, so name landmarks and directions in dialogue.

**Story**

| Key | What it is |
|---|---|
| `intro.lines` | what the ship AI says after the landing (pages; `intro.by: 'self'` makes the hero say it) |
| `chapters` | `[{ title, done(s) }]`. The current chapter is the first one that isn't done |
| `goals(s, g)` | returns `{ t: text, o: target }`, the next objective. First match wins |
| `log(s, g)` | extra quest-log lines: `[text, done]` |
| `talk` | `{ id: (s, g) => pages }` for NPCs, props, notes and the rival. See the pages format in `src/engine/dialog.js` |
| `ending` | `{ title, lines(s), rivalCameo, rivalShout, rivalMiss }`. Shout and miss can be text or `s => text` |
| `ship.launchTalk(s, g)` | pages the ship AI says while installing the parts. A good spot for `g.memory(id)` |

**Art.** Planet-only art goes at the top of the planet file:
- `SW.art.<type> = { draw(d), k, colors }` for scenery and props
- `SW.looks.<style> = (ent, x, y, scale) => {}` for characters
- `SW.acc.<name> = { back, front, noAntennae }` for blib accessories

Follow the style: a thick `OL` outline, flat fills, one highlight, a `shadow()` and a little motion.

## Story and voice

The series story (every planet adds a piece):
- You crashed following the distress call of **Captain Lumen**, a legendary astronaut. Each planet's locals remember Lumen differently (a giant, a fish, someone who owes money). In the end the legend turns out to be invented, so the hero becomes the real one.
- The ship AI, **Bix**, gets a memory back on each planet (`g.memory('<planet id>')`). The thread: Bix chose the hero, not mission control.
- The tone is comedy with a heartfelt core. Villains can be beaten, or redeemed when it serves the story.

How to write it:
- **The hero is mostly quiet.** `{name}` in any text (or `g.hero()`) is the hero's name. Naming at the start is switched off for now (`ASK_NAME` in `src/engine/dialog.js`), so it reads "Wanderer". The hero speaks through short answer choices.
- **Bix carries the comedy and the hints.** Use `{ w: g.ai, t }` in pages. Things you examine are described by Bix by default.
- **Answers can carry a tone:** `{ t, tone: 'kind' | 'cheeky', f }`. Tones are counted in the profile (`g.tone('kind')`) and shown on the end screen. Use 2 or 3 tone choices per planet, and let neither be the "wrong" one.
- After a question, the answer's pages play, then any pages that came after the question.

## Rules that keep the game lean

- Every object is one data entry with a type and properties. If something needs new behaviour, add a reusable kind to the engine and use it in at least three places. Never add a one-off.
- No dead ends. Anything needed can be found again, bought, or is given by the story. Getting caught costs a little, never progress.
- Keep dialogue pages short: two or three lines each.

## Planned next (fits this structure)

**Interaction kinds still to come:** `carry` (fruit, batteries, rocks; pick up and throw), `lever`, `boulder` (fills gaps), and `dig` spots for the player.

**Gadgets.** Each is a `SW.gadgets` entry: scanner, magnet glove, flare.

**Creatures.** These need a `critters` list with behaviours: flee, follow food, sleep.

**UI module.** Journal, Backpack, hand-drawn Map, Ship screen, virtual stick on touch, speech bubbles.

**Ship systems.** Hull, engine, navigation, shields and life support, each broken, patched or upgraded. Each planet needs one system to reach.
