# Pistol

Click or tap anywhere in the city to fire one shot in that direction while walking. The pistol follows the mouse even between shots and while walking in another direction. Both mouse buttons and Space fire along that aim. With no cursor over the city, Space fires facing left or right. The map reserves primary clicks on a nearby cable cabin for boarding. Riding cancels the effect.

Players keep the pistol in hand at rest and in motion until they collect a [Rift Orb](../rift-orb/README.md), a [Kalashnikov](../kalashnikov/README.md), a [Shotgun](../shotgun/README.md) or an [RPG](../rpg/README.md). The orb uses the same controls and contact rules with a 400 ms held interval and its own playback until defeat. Each press starts a two-frame white star on the next rendered frame. The tracer travels for 60 ms, recoil settles in 90 ms and another press is accepted at 100 ms. Hold either mouse button or Space to repeat every 800 ms, matching the [right touch stick](../world-map/README.md#touch-controls). Each shot uses the current aim. Overlapping desktop inputs share one timer until the last input is released. Losing focus, riding or being knocked out cancels the hold. World taps still fire once. A gold line tapers to red behind it, then a cross of sparks breaks into falling chips. Smoke curls upward and brass bounces while the figure recovers. Compare the flash and stagger with the [reference](https://patch-gg.github.io/pixelfx/#moves) in grayscale at street scale.

[GameScene](../../app/game-scene.ts) preloads the sheets and passes the painter into the map. The map draws the arms, raised pistol and hit pose on the existing figures. The [shared timeline](../../core/city/pistol.ts) anchors each shot when it leaves the hand. Contact uses the street mask and nearby figures. Walking pedestrians have 108 HP. A confirmed pistol hit takes 14–27 HP and replaces the normal contact spark with a white flash and a red damage number that arcs above the walker, bounces and fades over 1.05 seconds. At zero HP the walker finishes the stagger, disappears and returns at full health three seconds after the last shot. Offline the browser resolves damage. Online the room confirms it. Stationary figures take no damage. The [encounter simulation](../pedestrians/README.md) handles confirmed walker hits and supplies reply events to the same painter. Pistol hits on players cost 5–10 HP. The pistol, Kalashnikov, Rift Orb and RPG deal full base damage through 85 world pixels. Damage then decreases linearly to half at 180 pixels, rounded to the nearest HP. Measure between the two figures at release, independent of cursor distance. Defender replies and rival hits follow the same rule. The [health display](../player-health/README.md) shows the local loss. Defeat suspends firing until respawn.

## Aim and critical hits

The [hitboxes](../../core/city/hitboxes.ts) use a seven-pixel head radius at 29 pixels above the feet and a 12-pixel-wide body down to the pavement. Gait and recoil do not move these zones. The nearest intersection wins. A tap on an overlapping head and body ray picks the intended zone. Directional fire uses the closer centre line. Check both the tracer and ground cover. Ordinary shots travel past the pointer to weapon range. Rockets retain their aimed detonation distance.

Each confirmed direct headshot has a 10% chance to double the rounded, distance-adjusted loss for a player or walking NPC. The shotgun checks each victim once and RPG splash never rolls. Shotgun base damage falls from full at 40 pixels to half at 120. Only the room or standalone simulation rolls when applying damage. The renderer reads the confirmed outcome.

A white star at the head spreads into a gold ring and falling shards as the CRIT label rises and fades. Reduced motion keeps the label still and omits the burst. Both sheets use the PixelFX version and license below. Export `impacts/crit-hit` with defaults, 216 × 136 frames at 30 fps, using (84, 80) as the star centre. For `ui/crit-number` pack frame 18 for each even value from `10!` through `108!` in ten columns, 152 × 120 per cell. Use `REVIEW_CRITICAL=1 npm run review` for a seeded headshot and body shot at Station Square.

The original 30 fps transparent frames come from [PixelFX](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) under the included [license](LICENSE). We pack the unmodified RGBA bytes from `renderFrames` in row order, using height 21 and skipping unused frames. Glow is baked in. Play the four tracer frames over 60 ms, the sparks over 200 ms after a short impact hold and the flash and smoke over 720 ms. Earlier smoke stays in world space when a new shot starts.

| Sheet  | Effect                    | Seeds in order | Frames per seed | Columns |
| ------ | ------------------------- | -------------- | --------------- | ------- |
| damage | ui/damage-number          | 2              | 33 per value    | 21      |
| flash  | projectiles/muzzle-pistol | 1, 4           | 54              | 12      |
| tracer | projectiles/bullet-tracer | 2              | 4               | 2       |
| spark  | impacts/hit-spark         | 3, 6           | 15              | 6       |

Use `REVIEW_DAMAGE=1 npm run review` to compare both volleys at the south crossing. Pack damage sequences from −27 through −14 in descending damage order.

Follow [verification](../../../AGENTS.md#verify-the-change). Inspect the clips for hand alignment, left and right travel, flash visibility on paving and asphalt, and smoke clearing. Compare both clients during quick follow-up shots in the packaged online test.

## Blood on confirmed hits

A red fan breaks into heavy drops that bounce and spread into a dark, glossy pool. [Playback](blood.ts) starts with the existing hit flash. Only damageable pedestrians and players leave blood. Online the room confirms contact, so the local prediction cannot double the effect. Each client remembers the hits it received in the current scene. Stains stay under walkers at the impact site for ten minutes from contact, including time away from the street. Reloading starts a fresh scene.

[Blood](blood.png) is a custom PixelFX sheet inspired by `status/bleeding` and `nature/acid-splash`. The 112 × 96 frames have pivot (44, 60) and 14 columns. For each direction (horizontal, up, down) and seed (14, 5), play 18 airborne frames and 18 matching ground frames together at 30 fps. Mirror leftward impacts and hold the final ground frame. The sheet uses baked highlights without additive light.

Run `REVIEW_AUDIO=1 npm run review` to see the crew hit and return fire on both screen sizes. Check the stain stays behind when the figures move and the damage numbers remain visible.

## Street audio

The original Option A recording in [street.wav](street.wav) contains six 800 ms stereo slots at 48 kHz. Each slot starts with the dry sound and stores its matching street reflections at 200 ms. Both layers start together at playback, with a shared pitch variation. The standalone build embeds the WAV. Phaser unlocks Web Audio on user input and routes the mix through its master volume.

Play local audio on launch. Play room and standalone NPC releases once on the street clock. Ignore the local echo, old visual tails and shots missed while audio was locked. [The mix](mix.ts) measures world pixels from the listener to the shooter at release. The direct sound reaches −4 dB at 48 pixels, −11 dB at 132 and −20 dB at 240, with softer high frequencies and proportionally wider reflections. It fades out at 320 pixels or when the room stops sharing the shooter. The shared compressor and remote voice limit leave room for local input.

Run `npm run test:browser` and `npm run test:online` to check held inputs, shot timing and release. The online test also checks two-way stereo direction, local and remote shot counts and audible NPC replies on both clients. Use `REVIEW_AUDIO=1 npm run review` for the crew response and quick follow-up shots. The videos capture visuals only.
