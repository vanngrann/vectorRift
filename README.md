# Vector Rift

A neon twin-stick arena shooter in curved spacetime. Shards charge a bar and every full bar banks a card pick. When the sector's guardian falls you spend them: three cards each, keep one. Nothing interrupts the fight. After the fifth sector the rift loops, faster and tougher. Plain HTML, CSS and JavaScript with no build step.

![Gameplay](images/screenshot.png)

## Running it

Any static server works: VS Code's **Live Server**, `npx serve .` or `python -m http.server`. Double-clicking `index.html` also works, though browsers load audio from disk a little less reliably.

## How a run works

- **Sectors end when the enemies do**: each sector releases a set number of enemies (`QUOTA` in `js/director.js`), then waits for the field to be cleared before the guardian arrives. The bar at the top shows how much of the sector is destroyed. Clear the field early and the next group arrives sooner. When only a few remain, arrows at the screen edge point to them; after 25 seconds of stragglers the sector moves on anyway.
- **Guardian weak spots**: each guardian can only be hurt in certain places, marked by a turning white reticle, and the places change with each form. Shots that hit armour are swallowed with a clink. Bombs and singularities ignore armour.
  - *Warden*: break all six plates, then the core.
  - *Hive*: the orbiting drones are indestructible shields; shoot between them. Form 2 adds a second, counter-turning ring and throws three drones at a time at you like boomerangs (their slots stand open while they are away).
  - *Coil*: form 1 one serpent, hurt on the glowing scales along its body. Form 2 it tears into two serpents that come at you from opposite sides and keep apart; each is hurt only on the scale its pulse is passing, and each has half the bar as its own health (kill one and the bar shows only the survivor). Form 3 a three-headed hydra that roots on one side of the arena: it charges three parallel beams that drift together, spits volleys, then moves to another side. While the beams are on, everything outside the two outer beams is electrified to the walls, so the only safe ground is the two lanes between them. Hurt only down an open mouth, from the front (`HYDRA` in `js/bosses.js`).
  - *Prism*: beams and electricity, with crystals that leave the body. Attacks rotate per form: *laser*, *sweep* (beams turn fast and reverse), *field* (corner crystals are thrown to where you stand and string a live electric triangle that turns and creeps after you), *spokes* (lightning from the body to its three inner points as they wheel round it) and *nova* (shock rings with one gap). Form 1 laser, field; form 2 sweep, field; form 3 adds spokes; form 4 adds nova. Weak spots: form 1 any corner crystal, form 2 only the lit one, form 3 the inner points, form 4 the core during any attack. Crystals count wherever they are.
  - *Null*: form 1 anywhere; form 2 a turning half shield; form 3 two shield arcs; form 4 the orbiting scythes; form 5 the eye, while it is open.
- **Charge bar** (under the score): every shard fills it. Each full bar adds a diamond beside it, one banked pick.
- **Between sectors**: the guardian's draft, then one draft per banked pick. `1` `2` `3`, click, or tap.
- **Guardian draft**: each guardian offers powers you don't own yet (Aegis, Missiles, Dash, Tail gun, Wingman) or a spare hull.
- **Depth**: sectors keep counting past 05. Each loop raises enemy speed, wave size, shield chance and guardian health.
- **Ships**: reach depth 02, 04 and 06 to unlock Lance, Swarm and Glass. Each starts with a different kit; Glass has one life and double score.
- **Continues**: from sector 03 on, losing your last life offers a restart of that sector for 25% of your score. One in sector 03, two in 04, three in 05, reset each sector (`CONTINUE_COST` in `js/game.js`).
- **Achievements**: 27 of them, from the trophy chip on the title screen or the trophy button in the pause menu. Unlocks pop up as small toasts and never pause play. Progress is saved in the browser.
- **Arena**: an Arena chip appears on the title screen once the fifth guardian is defeated, with a one-time "Arena unlocked" notice. It uses the ship selected on the title screen. No continues; nothing in it counts towards achievements.
  - **Custom**: choose one or two guardians and set their health (25-200% of campaign health) and speed, your lives, and how many upgrade picks you start with. Settings are remembered.
  - **Survival**: waves of enemies with no guardian; each wave ends when its enemies are destroyed. The arena cycles through the colour wheel. Each wave ends on "WAVE n COMPLETE", then the banked cards (plus a guardian draft every second wave), then "WAVE n START". Nothing about a wave is fixed: each one rolls its own enemy types, how common each is, which group attacks can happen, how many enemies and how fast (`rollMix` in `js/rush.js`); only the overall difficulty follows the wave number. The arena's look and music are random too. Every fifth wave is a storm: the arena quakes and one to three hazards appear, drawn at random from six (`HAZARDS` in `js/rush.js`) and never the same set twice running: lightning pylons, a turning lighthouse beam, walls of light with one gap, strikes from above, gravity wells, and a wandering ring of safe ground. Each hazard also rolls its own numbers, and each shows itself for a moment before it can hurt you. Most waves saved.
  - **Gauntlet**, **Duo**, **Onslaught**: shown as locked "???" tiles until Completionist. Gauntlet is all five guardians in order; Duo is three rounds of two at once, paired at random (80% health each); Onslaught is the gauntlet on loop until you fall.
- **Daily run**: the Daily chip on the title screen starts a campaign on that day's shared seed, so the wave pattern and card rolls are the same for everyone that day (where enemies appear still follows your position). No continues. Today's best shows on the chip.
- **Settings**: the gear on the title screen or in the pause menu. Music and effects volume, screen-shake strength, reduced flashes, controller rumble. Saved in the browser.
- **Destroyed by**: the game-over screen shows the enemy, guardian or hazard that landed the final hit.
- **Rumble**: controllers pulse on bombs, deaths, guardian transformations and storm quakes (Chrome and Edge; other browsers ignore it).
- **Hidden rewards**: six surprises that are never listed in the game. Each appears with a small white toast when earned and is permanent. They live in the `PERKS` table in `js/achievements.js`:
  - *Afterglow* (8 achievements): a light trail behind the ship.
  - *Gilded Hull* (16 achievements): gold hull and trail.
  - *Prismatic Hull* (Completionist): colour-cycling hull, trail and shots.
  - *Nova* (defeat the Null): a rare white pickup joins the drops; 12 seconds of wide, fast, piercing, ricocheting fire.
  - *Wing Pair* (2,500 lifetime kills): the Wingman card brings two wingmen.
  - *Veteran's Kit* (25 runs): every run starts with a spare bomb and singularity.
- **Testing**: in the browser console, `VR_unlockAll()` grants every achievement (opening Boss Rush) and `VR_resetAch()` clears them.
- **Game over**: `Space`, `Enter` or `R` starts the next run immediately.

Tuning lives in three places: `js/economy.js` (shard values, level curve, upgrade numbers), `js/draft.js` (cards, weights, ships) and the `LEVELS` table in `js/core.js`.

## Files

| File | What it holds |
|---|---|
| `js/sound-manifest.js` | Every sound and music track: key, file path, volume, label |
| `js/core.js` | Constants, helpers, sector definitions, canvas setup |
| `js/audio.js` | Audio engine: plays your files, falls back to built-in synth; music loads per sector |
| `js/space.js` | Spacetime curvature field, deep-space backdrop, WebGL lensing, grid |
| `js/particles.js` | Particles and parallax stars |
| `js/state.js` | Game state and the player object |
| `js/economy.js` | Shard drops, charge bar, upgrade numbers |
| `js/input.js` | Keyboard, mouse, touch and gamepad |
| `js/enemies.js` | Enemy roster, shields, damage, scoring |
| `js/powerups.js` | Timed pickups and their icons |
| `js/director.js` | Wave spawning and pacing per sector |
| `js/bosses.js` | The five guardians |
| `js/player.js` | Weapons, beam, black holes, death, bombs |
| `js/allies.js` | The wingman |
| `js/abilities.js` | Guardian powers in play |
| `js/draft.js` | Cards, the draft overlay, ship frames |
| `js/rush.js` | Arena modes (custom fights, survival, boss rush), two-guardian fights, arena menu |
| `js/extras.js` | Settings panel, controller rumble, daily run, "destroyed by" |
| `js/achievements.js` | Achievement list, unlock hooks, lifetime stats, toasts, the achievements screen |
| `js/game.js` | Game flow, menus, main update step |
| `js/render.js` | Rendering, glow compositing, HUD |
| `js/main.js` | Frame loop, adaptive resolution, startup |

The scripts share one global scope and must stay in the order listed in `index.html`.

## Replacing sounds

Every sound is listed in `js/sound-manifest.js` with a key, a file path, a volume and a label. To use your own:

1. Save your file over the placeholder with the same name, for example `audio/sfx/shoot.wav`. Music ships as Ogg Vorbis (`audio/music/*.ogg`) to keep the download small.
2. Or put it anywhere and change that entry's `file` (`.wav`, `.mp3` and `.ogg` all work).
3. Adjust `vol` (0 to 1) if it's too loud or quiet. The current values match the placeholder files, which are normalized.

If a file is missing or fails to load, the game plays its built-in synth version of that sound, so you can replace them one at a time. The placeholders were rendered from that same synth.

Notes:
- `beam` is played as a seamless loop while the beam fires, so use a loopable sound.
- Music tracks loop forever; any length works.
- `shoot`, `enemy_hit`, `shard` and similar rapid sounds are rate-limited, so very short files work best.

### Sound effects

| Group | Key | File | Plays when |
|---|---|---|---|
| Player | `shoot` | `audio/sfx/shoot.wav` | Player fires a volley (Standard, Spread, Rapid) |
| Player | `beam` | `audio/sfx/beam.wav` | Beam weapon hum. Loops while the beam is firing |
| Player | `bounce` | `audio/sfx/bounce.wav` | A bouncing bullet ricochets off a wall or target |
| Player | `bomb` | `audio/sfx/bomb.wav` | Bomb detonates |
| Player | `black_hole` | `audio/sfx/black_hole.wav` | Black hole deployed |
| Player | `black_hole_end` | `audio/sfx/black_hole_end.wav` | Black hole collapses |
| Player | `shield_up` | `audio/sfx/shield_up.wav` | Shield picked up and raised |
| Player | `shield_break` | `audio/sfx/shield_break.wav` | Shield absorbs a hit and breaks |
| Player | `player_death` | `audio/sfx/player_death.wav` | Player ship destroyed |
| Player | `respawn` | `audio/sfx/respawn.wav` | Player ship respawns |
| Pickups | `shard` | `audio/sfx/shard.wav` | Multiplier shard collected |
| Pickups | `powerup` | `audio/sfx/powerup.wav` | Weapon or modifier power-up collected |
| Pickups | `extra_life` | `audio/sfx/extra_life.wav` | Extra life earned (score milestone) |
| Enemies | `enemy_spawn` | `audio/sfx/enemy_spawn.wav` | A wave of enemies warps in |
| Enemies | `enemy_hit` | `audio/sfx/enemy_hit.wav` | Shot lands on an enemy without killing it |
| Enemies | `enemy_kill` | `audio/sfx/enemy_kill.wav` | Small enemy destroyed |
| Enemies | `enemy_kill_big` | `audio/sfx/enemy_kill_big.wav` | Large or armored enemy destroyed |
| Enemies | `enemy_shot` | `audio/sfx/enemy_shot.wav` | An enemy or guardian fires a bullet |
| Enemies | `enemy_shield_hit` | `audio/sfx/enemy_shield_hit.wav` | A shielded enemy's ring takes a hit |
| Enemies | `enemy_shield_break` | `audio/sfx/enemy_shield_break.wav` | A shielded enemy's ring shatters |
| Enemies | `deflect` | `audio/sfx/deflect.wav` | Phalanx deflects a shot off its front |
| Enemies | `armor_crack` | `audio/sfx/armor_crack.wav` | Juggernaut loses an armor plate |
| Enemies | `armor_block` | `audio/sfx/armor_block.wav` | Shot blocked by armor (guardian plates, serpent tails) |
| Enemies | `singularity_collapse` | `audio/sfx/singularity_collapse.wav` | A gravity well overloads and bursts |
| Guardians | `boss_warning` | `audio/sfx/boss_warning.wav` | Warning siren before a guardian arrives |
| Guardians | `boss_arrive` | `audio/sfx/boss_arrive.wav` | Guardian slams into the arena |
| Guardians | `boss_hit` | `audio/sfx/boss_hit.wav` | Guardian core takes damage |
| Guardians | `boss_part_destroyed` | `audio/sfx/boss_part_destroyed.wav` | Guardian plate or drone destroyed, Prism splits |
| Guardians | `boss_laser` | `audio/sfx/boss_laser.wav` | Prism fires its lasers |
| Guardians | `boss_lunge` | `audio/sfx/boss_lunge.wav` | Coil lunges |
| Guardians | `boss_pulse` | `audio/sfx/boss_pulse.wav` | Null emits a shockwave ring |
| Guardians | `boss_explosion` | `audio/sfx/boss_explosion.wav` | Chain explosions as a guardian dies |
| Guardians | `boss_destroyed` | `audio/sfx/boss_destroyed.wav` | Final guardian explosion |
| Interface | `sector_clear` | `audio/sfx/sector_clear.wav` | Sector cleared jingle |
| Interface | `ui_select` | `audio/sfx/ui_select.wav` | Menu button pressed |

### Music

| Key | File | Plays during |
|---|---|---|
| `title` | `audio/music/title.ogg` | Title screen |
| `sector1` | `audio/music/sector1.ogg` | Sector 1 (Perimeter) gameplay loop |
| `sector2` | `audio/music/sector2.ogg` | Sector 2 (Foundry) gameplay loop |
| `sector3` | `audio/music/sector3.ogg` | Sector 3 (Nest) gameplay loop |
| `sector4` | `audio/music/sector4.ogg` | Sector 4 (Fracture) gameplay loop |
| `sector5` | `audio/music/sector5.ogg` | Sector 5 (Null) gameplay loop |
| `boss1` | `audio/music/boss1.ogg` | Sector 1 guardian fight loop (Warden) |
| `boss2` | `audio/music/boss2.ogg` | Sector 2 guardian fight loop (The Hive) |
| `boss3` | `audio/music/boss3.ogg` | Sector 3 guardian fight loop (Coil) |
| `boss4` | `audio/music/boss4.ogg` | Sector 4 guardian fight loop (Prism) |
| `boss5` | `audio/music/boss5.ogg` | Sector 5 guardian fight loop (Null) |

## Controls

| Action | Keyboard / mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD | Left stick | Left stick |
| Aim and fire | Hold mouse, or arrow keys | Right stick | Right stick |
| Bomb | Space, E, or right-click | A or a shoulder button | Amber button |
| Black hole | Q, F, or middle-click | X or Y | Violet button |
| Dash (once drafted) | Shift | B | DASH button |
| Pick a card | 1 2 3, or arrows + Enter | Left/right + A | Tap |
| Pause | Esc or P | Start | Pause button |
| Mute | M | | Speaker button |
"# vectorRift" 
