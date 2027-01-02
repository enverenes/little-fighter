# Kessai: The Sundered Coast

An original browser fighting game set on the Sundered Coast, inspired by classic arcade brawlers.
TypeScript + HTML5 Canvas, no runtime dependencies. Character sprites are
generated at runtime in an LF2-inspired style: a procedural cel-shaded
model (fixed up-left light source with highlight/shadow edges on every
body part, tapered torso, two-tone hair, detailed faces — per-character
`look` data) is baked into pixel-art frames at half resolution, upscaled
with smoothing off, stepped at 15 fps like a classic sprite sheet, and
cached per (character, state, frame, weapon, palette). External sprite
frames (AI-generated on pixellab.ai or hand-drawn) can override any
(character, state) via the manifest in `src/sprites.ts` — drop PNGs in
`public/sprites/<char>/` and list them; anything missing falls back to
the procedural renderer automatically.

## Run

```bash
npm install
npm run dev
```

Then open http://localhost:5199.

## Desktop app

`npm run desktop:build` packs the story game (`papa.html`) for Windows into `desktop/out`; `node desktop/build.mjs linux` packs
the last build for Linux instead. `node desktop/check.mjs <program>` starts a packed app and checks that it reaches the menu,
plays music, runs a fight, saves and quits. GitHub does the same on a real Windows computer when something in `desktop/` changes.
The saved game is `save.json` in the app's own folder for user data. F11 or Alt+Enter turns the full screen on and off.

## Modes

Story is the main entry, with Online beside it. Choose what to play before choosing a fighter.
Practice and Endless survival are separate from the main journey.

| Mode | What it does |
| --- | --- |
| Story mode (**1**) | Five acts and 20 encounters: rescue friends, choose branching roads and relics, recover at camp, and save the journey. Four bosses unlock permanently. Choose the difficulty, then your fighter. |
| Online arena (**2** or **O**) | Choose a 1v1 duel or 3v3 team battle, then a fighter, then enter matchmaking. |
| Endless survival | A separate survival run with mixed waves, recurring champions and a boss every fifth wave. Set difficulty and arena before choosing a fighter. |
| Practice / Character test (**T**, from menus) | Choose the bot difficulty and arena, then any unlocked fighter. Practice against a still dummy or toggle a sparring bot. HP, MP and ultimate charge refill. Drop any item, reset, or change fighter from the practice toolbar. |

Story sets the arena for each act; clear an area, choose one relic,
and follow the GO arrow (or press Continue). Relics last until the run ends. A defeat returns to
Act 1; defeated boss fighters remain unlocked for future runs and Character test. At camp between acts, choose substantial healing, ultimate charge, or a damage upgrade; all choices restore MP. Continue saved runs from the journey menu; leaving during combat retries the encounter from its entrance with the saved build and resources. Journey and Veteran are available immediately; completing the story unlocks Tempest. See [the full story guide](STORY-MODE.md). Endless ends when you fall and leaves story unlocks intact. Fallen enemies are removed
from tracking maps during long runs. Legacy brawl layouts remain internal simulation options.

The enemy roster has five regular types (Tide Raider, Reef Slinger, Breakwater Brute, Salt
Pikeguard and Cinder Keeper), plus four original bosses: **Morrow**, **Sevrin**, **Veyra**, and **Nacre**.
Bosses have two signature moves, visible attack warnings, and increased pressure below half
health. The five new sheets contain 24 poses each, including dedicated skill sequences.
See [campaign art and generation prompts](public/sprites/enemies/CAMPAIGN-ART.md).
Open `/modes-review.html` on the development server to inspect every enemy animation and run
the browser progression checks (a complete roguelite run, defeat reset, and 20 endless waves).

Arenas: **Sunlit Harbor** (day, default; painted in code in `src/arena-harbor.ts` with a light
sandstone floor so dark fighters read at a glance) and **Moonlit Tidegate** (night).

The camera frames the fight like LF2's close view: it zooms in while fighters are near each other
(up to 1.75x on phones, 1.35x on desktop) and pulls back as they spread, and on phones the arena
fills the whole screen instead of letterboxing. The backing store follows the screen's resolution
so zoomed pixel art stays sharp (`Game.updateCamera()` / `fitBacking()`).

Online: choose a fighter and enter the **1v1** or **3v3** pool.
3v3 means six simultaneous human players, split into two teams. No room codes.
Run `npm run server` locally. A public WSS endpoint is required for phone players
on different networks. See [MATCHMAKING.md](MATCHMAKING.md).

## Android / iOS phone apps

The game now includes native Android and iOS projects, a captured eight-way thumbstick,
combined multitouch actions, one-tap specials, an accessible phone HUD, pause/resume,
first-fight coaching, saved control preferences, and native haptics.

See [PHONE.md](PHONE.md) for phone controls, native build commands, regression tests,
and the remaining physical-device release checklist. Use `?touch` in a desktop browser
preview to exercise the phone layout.

## Characters

Defined in `src/characters.ts` — stats plus a **kit** of three command moves
(D►A, D▲A, D►J) and an ultimate. Each fighter has LF2-style signature mechanics;
the world effects (pulls, burning floor, geysers, clones) live in `src/skills.ts`:

- **Ronin** — wandering swordsman. Iai Slash (dash through, target thrown back), Parry Stance (counter), Shadow Step (blink behind + strike, 60 MP).
- **Kaito** — storm runner. Storm Darts (hold attack for a volley of up to 6 darts), Sky Slash (launcher), Cyclone (travelling tornado that drags enemies in; hold attack to spin longer, ends in a launch).
- **Bastion** — ironclad champion. Furnace Rush (armored charge that leaves burning floor), Earthbreaker (radius slam), Ironclad Reversal (absorb a hit, radial blast).
- **Kade** — rushdown brawler. Falcon Dive (hop + diving strike), Hundred Fangs (flurry into a launch; keep attacking to extend), Falcon Spirit (a falcon that hunts the nearest enemy and strikes twice).
- **Sora** — quiet current. Tide Mirror (two allied water bots pursue and attack enemies for 6 s, strike for half, break on one hit), Frost Geyser (an ice column erupts under the enemy ahead and launches), Jade Pulse (freezing shot).
- **Isana** — the leviathan hunter, a harpooner with long reach. Harpoon Line (D►A, 26 MP: the harpoon flies down the lane on a rope; a clean hit hooks the rival and hauls it straight into her grab, where Strike / Throw take over; guarded, armored or missed, it comes back), Whalefall (D▲A, 30 MP: vault and plunge, knocks down everyone within 95 of the landing, works from the air), Keelbreaker (D►J, 22 MP: plants her harpoon and snaps a barbed water blade upward; launches enemies up to 108 units ahead, can be guarded, and leaves her rear exposed). Ultimate **Undertow**: casts a harpoon line and hauls a breaking tidal surge across the 440 units ahead of her; anyone behind her is safe.

Ronin, Kaito, Bastion and Kade started from LuizMelo's CC0 packs. Isana is drawn by a pixel rig in `tools/isana/` (see Code map). See `CREDITS.md` for art attribution. New sheet-based characters: slice strips with
`tools/slice-sheet.py <sheet.png> public/sprites/<char>/<state> <frameW>`, add the frame
counts to `public/sprites/manifest.json`, and map missing states via aliases in `src/sprites.ts`.

Commands are three quick taps: defend, then a direction, then attack (A)
or jump (J = your jump key). If both players pick the same character,
player 2 gets an alternate palette.

## Controls

Solo:

| Key | Action |
| --- | --- |
| Arrow keys | Move (up/down changes depth lane) |
| Double-tap ← / → | Run |
| A | Attack (tap repeatedly to chain; a stunned or guard-broken rival in reach enables the finisher) |
| S | Jump (A in air for jump attack) |
| D | Guard: LF2's quick timed block. A tap raises it for about 0.4 s and blocks attacks from the front; every blocked hit restarts the window, so tap just before the hit (phone: tap GUARD) |
| Walk or run into a dizzy opponent | Grab: A strikes (the third knocks down), S throws toward the held direction (forward if none); the held fighter taps buttons or flicks the stick to break free. On phones the Attack/Jump buttons relabel to STRIKE/THROW while holding |
| D, ◄/►, A | Energy blast (costs 30 MP) — three quick taps in order; holding D also works, and the tapped direction is where it fires |
| Run + D | Roll: slips through attacks for most of its length (phone: stick in the run ring + GUARD) |
| S while knocked flying | Air recovery: flip and land on your feet (not right after the hit, not when thrown) |
| ▲/▼ during a jump | Drift across the depth lanes |
| Specials mid-jump or out of a punch | Air-capable specials (shots, dashes, rising slashes, flurries, dives) fire in the air; any special cancels a punch that is already out |
| A after a shot / during a flurry | Fire again for half the MP (up to 2 more), or add strikes to a multi-hit (5 MP each, up to 3) |
| Hold A during Storm Darts / Cyclone | Keep throwing darts (5 MP each) or keep spinning (MP drains while held) |

Basic attacks buffer one follow-up tap, including taps during wind-up or hitstop.
Follow-ups alternate the two strikes and can start halfway through recovery;
each strike retains its full wind-up and contact window. The finisher takes its
full recovery before another string can start. On keyboard, holding attack alone
does not repeat basics; touch controls repeat while the Attack button is held.

Knocked-down fighters stay protected for 36 ticks on the floor, the full 16-tick
get-up animation, and 12 ticks after standing (about 1.07 seconds at 60 Hz).
Starting an attack drops standing protection. Protected bodies do not consume a
melee swing, so it can connect if protection ends during its active window.
Bots make one reaction-block decision per incoming wind-up, with the selected
difficulty's reaction delay and block chance.

Versus: P1 uses WASD to move, F attack, G jump, H defend. P2 uses arrows
to move, `,` attack, `.` jump, `/` defend. Same combos and commands.

## Sprite art (PixelLab)

Both characters have full AI-generated sprite sets under `public/sprites/`
(16 base states each + bat swing). `public/sprites/manifest.json` lists
frame counts; `src/sprites.ts` stretches one-shot animations over each
state's duration, borrows frames for states without art (throw ← jab,
pickup ← reversed get-up) and draws held weapons at per-state hand anchors.
Mirror matches recolor clothes/hair while keeping skin tones.

Generate more with `tools/pixellab.mjs` (see Code map). Weapon animations
should use v3 custom mode with the weapon in the prompt — the model draws
it into the frames.

## Presentation

- Responsive, accessible DOM menus in `src/ui.ts` and `src/ui.css`: clickable game modes,
  keyboard navigation, animated fighter previews, stats, move recipes, and two-player locking.
- The menu showcase uses the existing CC0 character frames in a procedural moonlit scene,
  with stable frame origins, idle loops, attack previews, lanterns, mist, and embers.
  Menu animation respects the system's reduced-motion preference.
- Idle, walk, and run clips use the original in-between frames at twice the sampling rate
  while retaining their existing cycle lengths and gameplay timing.
- Battle presentation includes a cool coastal palette, warm lantern lighting, a restyled HUD,
  and an energy-aware signature-move guide. Music and fullscreen have visible menu controls.
- Online queue dialogs isolate keyboard input from combat and restore focus on close.

- **Lore** lives in `src/characters.ts` (`WORLD` + each fighter's `lore`): The Sundered Coast, the
  Tidebrand, the Kessai Tidegate arena, per-fighter bios, quotes, intro/rivalry/win/lose lines.
- **Audio** is sample-based (`src/audio.ts`): `tools/audio-gen.py sfx` synthesizes layered effects with
  numpy; recorded audio lives in `public/audio/performed/`: Kenney CC0 announcer and impacts
  (`tools/import-performed-audio.py`) and one spoken incantation per ultimate (`<id>_ultimate.mp3`,
  `tools/incantations.py`: Kokoro TTS via `tools/kokoro-lines.mjs`, then per-character echo/reverb/
  shimmer; Ronin, Kaito and Kade’s synthetic ultimate calls are disabled; their ultimates use sound effects only pending recorded actors). Picking a fighter gets a short bark from a real actor (`<id>_quote`, Dillon Becker's Super
  Dialogue Audio Pack, CC BY 4.0 — `tools/voice-barks.py`). Win/lose lines stay text only, and fighters don't
  grunt or yell when attacking or getting hit — the impact sounds carry that.
  Old `say` TTS dialogue is not loaded. Missing SFX fall back to the procedural synth in `src/sfx.ts`.
- **Effects** are derived from state changes in `Game.observeFx()` every drawn frame — on the host and
  on the online guest alike: move callouts, start rings, slash arcs (`ARC_SHAPES`), tinted
  afterimages (`def.fx`), dust, hit bursts, weighted hitstop (`HITSTOP`), trauma screen shake, KO
  flash + slow motion + zoom, damage-lag HP bars.
- Title screen (`phase: 'title'`), round intro with announcer, KO screen with quotes + winner pose, guard pose with barrier arc.
- **Music** is procedural WebAudio (`src/music.ts`): a 150 BPM fight loop whose lead enters when a fighter is low, and a slow title loop. Press **M** to toggle.
- On touch devices the three skill pills perform the D►dir►A/S sequences with one tap.

## Items

Items drop into the arena every few seconds (`src/weapons.ts`). Press attack on one to pick it up;
getting knocked down drops it with whatever durability or drink is left.

- **Bat, knife** (light): attack swings (the knife is quicker and shorter). Attack while running or in
  the air throws it; thrown weapons bounce off and can be picked up again. Every connected swing
  wears it down until it breaks.
- **Bottle**: attack throws it; it shatters on impact.
- **Stone, crate** (heavy): carried overhead — slow walk, no running, jumping or specials. Attack
  throws it for big damage; the crate breaks, the stone lands.
- **Milk, beer**: attack drinks it sip by sip (milk heals HP and restores the recoverable cap, beer
  restores MP). A hit interrupts the drink and the bottle keeps what is left.

On phones the ATTACK button relabels to SWING / THROW / DRINK for what you hold. Items are local
only (character test and story); online matches have none.

## Resources, elements and bots

- **Health** regenerates slowly up to the dark-red part of the bar: 35% of each hit is recoverable.
- **MP** refills slowly at full health and faster the more you are hurt (LF2), plus a little per point
  of damage dealt (max 3 per hit).
- **Juggles**: a body still falling takes up to three more hits at 70% damage, then nothing lands.
- **Elements**: Kaito's Flame Dart sets the target on fire (knockdown, damage while down); Sora's Jade
  Pulse freezes it in ice — tap buttons to crack it sooner; the next hit shatters it for extra damage.
- **Shots**: an attack's active blade sends an enemy shot back at its caster; opposing shots cancel.
- **Bot difficulty**: Easy / Normal / Hard / Crazy, picked on the solo fighter select or in settings.

## Code map

- `src/ui.ts` / `src/ui.css` — responsive menu interface and animated character showcase
- `src/main.ts` — bootstrap + fixed-timestep 60 Hz game loop
- `src/input.ts` — per-player keymaps, double-tap and D>dir>trigger command detection
- `src/characters.ts` — character definitions (stats + move kits)
- `src/fighter.ts` — fighter state machine, attack data, physics, damage
- `src/ai.ts` — sparring-bot brain
- `src/game.ts` — modes, character select, world update, hit resolution, camera, HUD
- `src/render.ts` — sprite baker / external sprite blitting, background, effects
- `src/sprites.ts` — loads `public/sprites/manifest.json` (external frame sets)
- `src/sfx.ts` — procedural WebAudio sound effects
- `src/matchmaking.ts` / `server/` — queue transport, matchmaking and authoritative matches; `src/net.ts` retains legacy snapshot types and transport
- `src/touch.ts` — on-screen touch controls (synthesizes key events)
- `tools/pixellab.mjs` — PixelLab API automation (needs `PIXELLAB_TOKEN` in `.env`):
  `balance`, `list <id>`, `animate <id> <char> <state> <template|v3:text>`,
  `pull <id> <char> <state> <zipFolder>`, `sync <id> <char>`
- `tools/batch-*.sh` — one-shot scripts that generate a character's full move set
- `tools/isana/` — Isana's art, rendered from a 2-D pixel rig: `poses.py` (every pose), `body.py` / `rig.py` (shapes, cel shading, outline), `leviathan.py` (the ultimate's whale), `build.py` (writes `public/sprites/isana/atlas.png` + `atlas.json` and `src/isana-frames.ts`), `portrait.py`, `gallery.py` (GIF previews), `voice.py` / `sfx.py` (incantation and ultimate layers, reusing `tools/incantations.py` and `tools/combat-audio.py` helpers without touching other fighters' files). Rebuild after editing a pose: `python3 tools/isana/build.py`
- `src/isana-sprites.ts` / `src/isana-art.ts` — loads Isana's atlas (clips, item grips) and draws the harpoon line and the leviathan; the harpoon itself flies, hooks and hauls in `src/projectiles.ts` (shared with the online server)

Bastion’s third skill is **Ironclad Reversal** (45 MP): brace for 0.6 seconds; absorbing one hit triggers an armored, close-range shockwave on both sides. If nobody attacks, the stance expires without a blast.

### Pickup and story enemy prototype

Pickups ease into the reach over 12 ticks and lift the item from its ground position. A fresh
attack, jump, command or guard press during the pickup is buffered; held movement resumes
when the lift finishes. Heavy items still prevent jumping. Interruption clears the queued action.
The local preview at `/pickup-review.html` compares every fighter, item and standing/running scoop.

`src/story-enemies.ts` defines the first enemy family and encounter titles. Raiders close in,
slingers hold a firing lane and throw stones, and brutes have more health,
slower movement and deliberate unarmed punches. Minions cannot use hero ultimates, and melee minions cannot cast specials.
Enemies engage independently and can attack together, without crowd attack limits. Story adds tied-up friends who join your team when freed and travel between areas; see `src/story-allies.ts`. Dedicated original 16-pose sheets
live in `public/sprites/enemies/`, with the generation prompts in its README. `src/enemy-sprites.ts`
registers idle, movement, attacks, guard, damage and recovery at a consistent body scale. Secondary
jump/grab poses reuse the first-pass frames. The narrative campaign now has 20 encounters, route decisions and character scenes; see [STORY-MODE.md](STORY-MODE.md).
`/modes-review.html` previews each enemy in both directions and runs browser integration checks
for all five character tests, 20 wave transitions, cleanup, and end-of-run results.

Item artwork lives in `src/item-art.ts`: tapered wood, a clean steel knife silhouette, faceted
stone and smaller bottles/crates, all with a defined grip origin. `src/item-grips.ts` records
hand centres per character and displayed frame. The renderer places the object on that socket
and redraws the fingers over the grip. Heavy objects rest on the palm. Use `/item-review.html`
to inspect the actual renderer with every item, movement/attack pose and both facing directions;
`/grip-review.html` is the hand-registration sheet for future sprite revisions.

### Sevrin, the Stillhand

Sevrin guards the Act III foundry and appears at Endless wave 20, then every 20 waves.
Defeating him in Story permanently unlocks a balanced playable version. His original pressure
mechanics are Fault Needle (a travelling ground seam), Vice Meridian (closing depth jaws),
Backpressure (a vulnerable retreat that leaves an armed tripwire), and Zero Hour (a contracting
diamond perimeter). Each has fixed, visible marks and jump/positioning escapes.
Three replacement RGBA sheets supply 96 new poses: eight-frame walk/run cycles, separate jab,
elbow and finisher animations, eight frames per skill/ultimate, and jump/roll/recovery poses.
A separate 32-frame ability atlas animates serrated cuts, closing bronze jaws, the tripwire
burst and the contracting cage, with fixed anchors, a 12-color native palette and depth sorting.
The loader preserves fixed ground origins and isolates touching silhouettes. Gait cadence stays
stable, and authored rolls render directly. Eight sound effects layer CC0 Kenney samples with
original synthesis, plus four original Kokoro voice lines.
Open `/boss-review.html?boss=sevrin` to fight him, or `/sevrin-review.html` to review all
animations and sounds. Asset specs, imagegen prompts and audio provenance live in
`public/sprites/sevrin/README.md`.

## Combat feel

Fresh attack, jump and skill inputs wait up to six simulation ticks (100 ms) near the end of landing or recovery. A direction pressed with a basic attack aims its startup; a queued follow-up turns at the next strike, with facing locked during contact. Light hits and blocks pause for four ticks; heavies, launchers and finishers retain longer hitstop.

Basic attack animation uses the authored follow-through and recoil keys, accelerating recovery poses when a combo is queued. Local movement interpolates between 60 Hz updates without changing collision timing or blurring sprite pixels. Camera punches, flashes and effect lifetimes use elapsed time at any refresh rate. Sword arcs use softer transparency and smaller contact stars.

Bots commit to short attack strings: Easy usually one strike, Normal two, Hard and Crazy two or three. They stop extending a string when the rival leaves reach, and pause after it ends. `feel-review.html` previews the ten fighters' contact and recoil poses in the actual renderer.
