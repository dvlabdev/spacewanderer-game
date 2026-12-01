# Planet 2: pitch and plan

Status: **approved 2026-12-01, build in progress** (`src/planets/02-frostbite.wip.js`, left out of `index.html` until its playtest passes). Every name is a placeholder.

**Decisions (2026-12-01):** the gadget is the **Heat Lamp** (not the Flare). **Commander Gleam debuts on the comet** as the owner of the drill; his arc pays off, or turns to redemption, on the storm planet.

**What changed while building:** no gadget-switching system was needed. Each gadget keeps its own key (Space hops, F warms) and its own button on touch. Slippery and thin ice are a layout key (`ice: [{ at, blobs, thin?, floes? }]`), not a prop kind. `frozen` works on any prop, the companion or the rival, and `iceblock` is the new kind. The belly-slide race was left out for now.

Daniele's direction (2026-12-01): planet 2 is the **good second step** after Verdalis, which plays as the tutorial. Theme: **the ice comet**. Keep names as placeholders, and **give no new hint about Lumen's origin yet**.

## Where Verdalis leaves us

- **Ship board:** hull, engine and nav at least patched. Life support patched. **Shields broken.** Gerald the hull whistle may still be with us.
- **Lumen:** the Grabber Beacon was only a copy. The real call comes from "far out past the rings". Every local remembers a different Lumen.
- **Bix's memory 1, "Launch day":** Bix swapped the shiny-boots pilot's name on the form for the hero's. *Why* is still a hole.
- **Krax** may be a friend (`kraxFriend`). **Nibbles** stays with Grob on Verdalis.
- **What the player already knows:** walking and sprinting, pushing crates onto plates, gates, searching, Hop-Boots over a gorge, sneaking past searchlights, a switch-order puzzle, a chase, and a shop.

## The ship route this sets up

| Planet | Repairs here | Needs to reach it |
|---|---|---|
| 1 Verdalis | hull, engine, nav | (start) |
| **2 Frostbite Comet** | **shields** (+ an optional life-support fix) | `reach: { engine: 1, nav: 1 }`, always met after Verdalis |
| 3, a storm planet | (its own) | `reach: { shields: 1 }` |

**Planet 3 is the planet that needs the shields:** a storm world with lightning and ion clouds, the direction Lumen's call comes from. The comet can't be left until shields are at least patched, and that same repair opens the route to planet 3, so there's no dead end.

## Why this is a good second step

Verdalis taught one thing at a time. The comet uses the same skills and **adds one new idea per chapter**. The last puzzles combine new and old:

| Chapter | New idea | Combined with (from Verdalis) |
|---|---|---|
| 1 | Slippery ice: you keep sliding | walking, examining |
| 2 | The Heat Lamp melts frozen things | crates, plates, gates |
| 3 | Crates slide on ice until they hit something | plates, Hop-Boots |
| 4 | Thin ice cracks if you stand still | the companion on plates, sneaking |
| 5 | All of it at once, in a short finale | the chase |

The challenge goes up a little: puzzles take two steps instead of one, and you have to read the ice. It never gets harsher, though. There's still no health, and falling through costs a few glims, never progress.

---

## The episode: "Frostbite Comet" *(placeholder)*

### Pitch
A small icy comet swings past a bright star. Its tail glows with **aurora prisms**, the crystal every shield in the galaxy is tuned with. Round seal-folk live inside a hollow **Ice Cathedral** at the comet's heart. Shield-less, we land hard on the ice. A fussy rival is drilling the comet for prisms, and his drill is cracking the Nooks' home.

### Setting and look
- The **comet surface:** blue-white snowfields, glassy ice rinks, snowdrifts, frozen boulders, steaming vents. A bright star and the comet's own glowing tail hang in the sky (painted in the ground border; no day/night).
- Palette: snow `#eef6ff`, snow shade `#cfe0f2`, ice `#a9dcf5` with white streaks, deep ice `#5fa8d8`, vent steam, and aurora accents of `#7ff5ff` and `#c69bff`.
- **The Ice Cathedral:** a big frozen dome of arches with the village inside (igloo huts, a cocoa stall, a bell tower of icicles).
- **Aurora Fields:** where the tail meets the surface. Prisms poke out of the ice and shimmer.
- **The Frozen Lake:** a wide sheet of thin ice with a little island in the middle.
- **Gleam's drill camp:** a spotless silver ship, a red carpet that keeps getting snowed on, and a big noisy drill.

### The locals: the Nooks *(placeholder)*
Round, soft seal-folk with knitted scarves and tiny flippers. They slide everywhere on their bellies. They use the same blob-body family as the Blibs, with a new `SW.looks.nook` and scarf and earmuff accessories.

| Who | Role | Their Lumen |
|---|---|---|
| **Granny Floe** | village elder, keeper of the Cathedral bells | "Lumen? Came through on a sled pulled by forty stars. Didn't stop for cocoa. Rude." |
| **Mitt** | trader at the cocoa stall (the shop); buys snowpearls, sells handy things | "Lumen ordered a cocoa once and never paid. Or was that you?" |
| **Brr** | grumpy ice-fisher on the Frozen Lake *(scenery only: no fishing mechanic)*, knows the thin ice | "Never seen Lumen. Never seen a warm day either. Both are rumours." |
| **Pip-Pip** and **Slush** | kids, belly-slide racers | "Lumen is a SNOWMAN. A huge one. With a carrot." |

**Reputation carries over:** with a good Verdalis run, Granny Floe has heard of you ("Sky-visitor who switched off the Junk King's beacon? Sit, have cocoa."). If `kraxFriend`, Mitt sells a "Junk King™ spoon" Krax mailed in as a peace offering. Small lines only, with no branches.

### Companion: Pebble *(placeholder)*
A Nook chick who wants to be an explorer. You find it stuck on a little iceberg.
- Uses the existing companion behaviour: follows, **sits on plates**, **digs** up buried glims (here they're frozen into the snow).
- **New twist, no new code:** Pebble is light enough to cross thin ice safely. It runs ahead on the Frozen Lake along the safe route, using the hint run-ahead. Following Pebble is the gentle answer to the thin-ice puzzle.
- **Heartfelt beat:** Pebble wants to come along to the stars. At the end you tell it the comet needs explorers too (kind) or promise a postcard (cheeky). Either way, Granny Floe makes Pebble "Official Comet Explorer". Companions don't travel.

### Rival: Commander Gleam *(placeholder)*
**The shiny-boots pilot from Bix's first memory**, the one whose name Bix swapped out. He's chasing Lumen's call too and wants the glory. Vain, theatrical, hates the cold. He's never cruel. He just doesn't look at what he breaks.
- **Beat 1 (arrival):** his drones roll out a red carpet; it's snowed on in seconds. Bix: "I know those boots." Gleam: "YOU. The understudy." He's drilling for aurora prisms for *his* shields.
- **Beat 2 (the drill):** his drill shakes the comet, and cracks spread toward the Cathedral. He also bags the big prism the Nooks were saving. His camp is guarded by **Polish-bots** (the existing `patrols` with searchlights).
- **Beat 3 (the finale):** you shut the drill down. The ice under his camp splits, and his ship starts drifting off on an ice floe. You save him by sliding a crate to bridge the crack, or by melting a path with the Heat Lamp. Choice:
  - *kind:* "We both want to find Lumen. Fly safe." He gives back the prism and salutes stiffly. Sets `gleamRespect`.
  - *cheeky:* "Your carpet's wet, Commander." He gives it back anyway, sulking.
- He flies off first, toward the storm planet. He's the recurring rival, with a slow redemption across the series. Krax keeps only his spoon cameo.

### The new gadget: Heat Lamp *(placeholder)*
**Story:** Granny Floe lends it once you've helped warm up the village bell tower. "Lumen never came back for it. You might as well."

**What it does:** Press the gadget key to warm the spot in front of you for a moment, with a soft orange cone and drip particles. Any **frozen** thing within ~90 px melts.

**What it unlocks here:**
1. **Frozen gates and ice walls**: melt them to open new paths.
2. **Frozen crates**: frozen crates can't be pushed. Melt them, then push them (and on ice, they slide).
3. **Frozen bells and switches** for the Cathedral bell puzzle.
4. **Items frozen in blocks** (snowpearls, glims, a part).
5. **The finale:** melting a path, or the drill's frozen off-switch.

**Across the series:** dry out damp fuses on the storm planet, light dark caves later, and warm frozen mechanisms. It pairs with the Hop-Boots and doesn't overlap them.

**Gadget switching:** with two gadgets, Space uses the *selected* one. You switch with `1`/`2`, a small HUD chip on touch, or on the Backpack page.

### Fixing the shields
- **Ship parts here:** `prism` (the big aurora prism, taken back from Gleam) and `emitter` (a Shield Emitter frozen in an old Star Post wreck on the lake island; you reach it by crossing the thin ice and melting it free).
- `repairs.shields: { parts: { prism: 1, emitter: 1 }, fix: { snowpearl: 3 } }`
  - **Quick patch:** "Shields up! They sparkle a bit. And sneeze. Shields can sneeze now." Level 1, enough for the storm planet.
  - **Proper fix:** three snowpearls (found frozen around the map, or bought from Mitt). "Pearl-tuned. Smooth as a frozen pond. Not the cracked kind." Level 2.
- **Optional:** `repairs.life: { parts: {}, fix: { cocoa: 2 } }`. "Life support now smells of cocoa. You're welcome." Life is already patched, so only the proper fix is offered.
- `reach: { engine: 1, nav: 1 }` for the comet. Planet 3 gets `reach: { shields: 1 }`.

### Bix's memory 2: "The night shift" *(Ship page)*
Unlocked at launch, as on Verdalis (`g.memory('frostbite')`).

> Hangar 9, late. Everyone else had gone home. One mechanic stayed, oiled Bix's squeaky hatch, ate cold noodles on the wing and said "goodnight, ship" every single night. Nobody else ever said goodnight.

Launch talk: "That was you. You said goodnight. ...So when they picked a pilot, I made sure it was you." That's half of Bix's answer. The rest stays a hole for later planets. This memory is about Bix and the hero, not about Lumen.

### How the Lumen thread moves (lightly, no new hint)
- **More versions of the legend:** Lumen with a sled of forty stars (Granny Floe), the unpaid cocoa (Mitt), "a rumour" (Brr), a giant snowman (the kids). These are Journal entries, as on Verdalis.
- **Gleam's motive:** he wants to "rescue Lumen and get the medal". He's as clueless about who Lumen is as everyone else.
- **Bix at launch:** "The call's louder out here. It's coming from past the storms. Let's go." It only points to planet 3, with no reveal about who's behind the call.

### Puzzles (brains, no fists)
1. **The bell tower** *(main, ch. 2)*: three bells are frozen solid. Melt them, then ring them in the order of Granny Floe's lullaby. The kids keep humming it wrong, and Bix can count the notes. This uses the existing `switch` puzzle plus `frozen` props.
2. **The Rink** *(main, ch. 3)*: a crate-on-ice puzzle. Melt two frozen crates and push them. They slide until they hit a snowdrift or a boulder. Get one onto each plate to open the ice gate to the Aurora Fields. You can melt snowdrifts to change where crates stop, and a crate can always be reset (existing rule), so there's no dead end.
3. **The Frozen Lake** *(main, ch. 4)*: thin ice. Stand still on it for more than a moment and it cracks, and you fall through. Cross by following Pebble's safe route or by reading the cracks yourself. On the island, melt the emitter out of the Star Post wreck.
4. **The drill camp** *(main, ch. 5)*: sneak past Polish-bots, using frozen crates you melt and push as cover (crates block searchlights, an existing rule). Melt the drill's frozen off-switch, then bridge the crack to Gleam's floe.
5. **Optional: belly-slide race:** race Pip-Pip and Slush down the ice slope through flags. Winning gives a snowpearl and a reputation point.
6. **Optional: frozen treasures:** 6 snowpearls and some glims frozen in blocks around the map. Pebble digs up a few more.

### Danger without combat
- **Thin ice** *(new kind)*: cracks appear while you stand on it, so there's always a warning. If you fall through, you splash back to the last solid ground, shiver, and lose 2 glims. The ice refreezes after a few seconds.
- **Slippery ice** *(new ground)*: not dangerous in itself, but it carries you past where you meant to stop, toward thin ice or a drone's light. Snow and drifts give grip.
- **Polish-bots** (existing patrols): getting spotted means you're "escorted" out of the camp and your helmet gets polished.
- **One short chase** (existing rival chase): Gleam chases you after you grab the prism. The Cathedral counts as the safe zone.
- There are no timers and no falling hazards. That's deliberate, to keep the step up gentle and the engine lean.

### Chapters (aimed at ~20 minutes)
| # | Title | What happens | Done when |
|---|---|---|---|
| 1 | **Touchdown on ice** (~3 min) | We skid to a stop on the comet (no shields!). Learn to slide and stop on snow. Find the Ice Cathedral and meet Granny Floe. Gleam lands with a soggy fanfare. | Met Granny Floe and Gleam |
| 2 | **The frozen bells** (~4 min) | The drill has iced up the bell tower. Rescue Pebble from an iceberg. Granny Floe lends the **Heat Lamp**. Melt and ring the bells. | Bells rung |
| 3 | **The Rink** (~4 min) | Slide crates onto the plates to open the way to the Aurora Fields. Gleam has bagged the big prism. | Ice gate open |
| 4 | **Across the Frozen Lake** (~4 min) | Cross the thin ice with Pebble. Melt the **emitter** out of the old wreck on the island. | Has the emitter |
| 5 | **Stop the drill** (~5 min) | Sneak into the drill camp and melt the off-switch. The ice splits. Grab the **prism**, then a short chase. Bridge the crack to save Gleam (choice). Fix the shields, launch, memory 2. | Launch |

### Rough map (about 2800 × 2000, a little smaller than Verdalis)

```
 N
 +------------------------------------------------------------------+
 |  Aurora Fields (prisms, snowpearls)        steaming vents          |
 |       ^                                                           |
 |   [ice gate]                                                      |
 |   THE RINK (crate-on-ice puzzle)       Gleam's drill camp          |
 |                                        (silver ship, drill,        |
 |                                         Polish-bots, red carpet)   |
 |                                               | crack line         |
 |        +---- ICE CATHEDRAL ----+              v                    |
 |        | village, cocoa stall, |    ~~~~~~~~~~~~~~~~~~~~~~         |
 |        | Granny Floe, bell     |    ~  FROZEN LAKE (thin)  ~       |
 |        | tower                 |    ~      [island:        ~       |
 |        +-----------------------+    ~   Star Post wreck]   ~       |
 |                                     ~~~~~~~~~~~~~~~~~~~~~~         |
 |  [Our ship: skid marks]   belly-slide slope      Pebble's iceberg  |
 +------------------------------------------------------------------+
```

- The Cathedral sits in the middle-west, with snow paths out to the ship (south-west), the Rink (north) and the lake (east).
- The Rink is the only way to the Aurora Fields, through an ice gate opened by plates.
- The drill camp sits north-east, above the lake. Its cracks run down toward the Cathedral, so you can see the threat.
- A small ice gorge (an existing `chasm`) by the drill camp uses the Hop-Boots: a reminder that old gadgets still matter.
- Launch pads: ship, Cathedral, Rink, lake shore, camp edge.

### Engine additions needed (kept lean)
Three new things plus small support. Each is reusable and follows the "three uses" rule.

| Addition | Where | Used here by | Later planets |
|---|---|---|---|
| **Slippery ground** (an `ice` flag on regions or blob areas: the player and pushed crates keep momentum with low friction) | world.js (area lookup), game.js (player movement), things.js (crate slide) | the Rink, the lake, open ice fields | ice caves, polished floors, oil slicks |
| **Heat Lamp** gadget + the **`frozen` kind** (a block that melts into what it holds: a crate, switch, item or open path) | gadgets.js, things.js | gates, crates, bells, treasure blocks, drill switch | damp fuses, sealed doors, frozen machines |
| **`thinice` kind** (cracks over ~1 s while you stand on it, then drops you back to the last safe spot, minus glims; refreezes) | things.js | the Frozen Lake, Rink edges, drill camp | crumbling bridges, rotten planks, cloud platforms |
| **Gadget switching** (selected gadget, keys 1/2, HUD chip, Backpack select) | gadgets.js, hud.js, ui.js | Hop-Boots + Heat Lamp | every planet from here on |
| **Series flags in the profile** (`g.saga(key, value)`, e.g. `kraxFriend`, `gleamRespect`) | game.js | Krax's spoon, Gleam's attitude | every cameo from here on |
| New icons: `lamp`, `prism`, `emitter`, `snowpearl`, `cocoa` | draw.js `icon()` | items | |
| Planet art: snowdrift, ice boulder, igloo, Cathedral arch, vent, prism crystal, drill, Gleam's ship, Nook look, Gleam look, Pebble look | top of the planet file | | |
| `SW.devPresets.frostbite` (one per chapter) + a copied playtest | dev.js, tools/ | testing | |

Not needed: a tile-based sliding system, falling hazards, darkness or lighting, critter AI, health, combat, day/night or fishing. The belly-slide race reuses slippery ground plus `search`-style flag pickups for the gates.

### Build order (once approved)
1. Engine: slippery ground (player and crates) in the dev sandbox. This is the riskiest bit, so tune the feel first.
2. Engine: the `frozen` and `thinice` kinds, the Heat Lamp and gadget switching, each added to the sandbox.
3. The `02-frostbite.js` layout, art and NPCs, then the story chapter by chapter, with dev presets as we go.
4. The playtest walkthrough and a balance pass (aim for ~20 min). Update docs/ADDING_A_PLANET.md with the new kinds.

### Open questions for Daniele
1. Is the **Heat Lamp** the right gadget? The alternative is a **Flare** that lights dark ice caves, but that needs a darkness and lighting system, which is more engine work.
2. Should **Commander Gleam** debut here, or stay a one-planet rival and debut on the storm planet?
3. All names stay placeholders for now: Frostbite Comet, the Nooks, Granny Floe, Mitt, Brr, Pebble, Commander Gleam, Heat Lamp.
