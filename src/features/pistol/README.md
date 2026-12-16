# Pistol

Click or tap anywhere in the city to fire one shot in that direction while walking. The pistol follows the mouse even between shots and while walking in another direction. Both mouse buttons and Space fire along that aim. With no cursor over the city, Space fires facing left or right. The map reserves primary clicks on a nearby cable cabin for boarding. Riding cancels the effect.

Players keep the pistol in hand at rest and in motion. Each press starts a two-frame white star on the next rendered frame. The tracer travels for 60 ms, recoil settles in 90 ms and another press is accepted at 100 ms. Hold either mouse button or Space to repeat every 800 ms, matching the [right touch stick](../world-map/README.md#touch-controls). Each shot uses the current aim. Overlapping desktop inputs share one timer until the last input is released. Losing focus, riding or being knocked out cancels the hold. World taps still fire once. A gold line tapers to red behind it, then a cross of sparks breaks into falling chips. Smoke curls upward and brass bounces while the figure recovers. Compare the flash and stagger with the [reference](https://patch-gg.github.io/pixelfx/#moves) in grayscale at street scale.

[GameScene](../../app/game-scene.ts) preloads the sheets and passes the painter into the map. The map draws the arms, raised pistol and hit pose on the existing figures. The [shared timeline](../../core/city/pistol.ts) anchors each shot when it leaves the hand. Contact uses the street mask and nearby figures. Walking pedestrians have 108 HP. A confirmed hit takes 27 HP and replaces the normal contact spark with a white flash and a red −27 that arcs above the walker, bounces and fades over 1.05 seconds. At zero HP the walker finishes the stagger, disappears and returns at full health three seconds after the last shot. Offline the browser resolves damage. Online the room confirms it. Stationary figures take no damage. The [encounter simulation](../pedestrians/README.md) handles confirmed walker hits and supplies reply events to the same painter. Hits on players cost 10 HP each. The [health display](../player-health/README.md) shows the local loss. Defeat suspends firing until respawn.

The original 30 fps transparent frames come from [PixelFX](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) under the included [license](LICENSE). We pack the unmodified RGBA bytes from `renderFrames` in row order, using height 21 and skipping unused frames. Glow is baked in. Play the four tracer frames over 60 ms, the sparks over 200 ms after a short impact hold and the flash and smoke over 720 ms. Earlier smoke stays in world space when a new shot starts.

| Sheet  | Effect                    | Seeds in order | Frames per seed | Columns |
| ------ | ------------------------- | -------------- | --------------- | ------- |
| damage | ui/damage-number          | 2              | 33              | 6       |
| flash  | projectiles/muzzle-pistol | 1, 4           | 54              | 12      |
| tracer | projectiles/bullet-tracer | 2              | 4               | 2       |
| spark  | impacts/hit-spark         | 3, 6           | 15              | 6       |

Follow [verification](../../../AGENTS.md#verify-the-change). Inspect the clips for hand alignment, left and right travel, flash visibility on paving and asphalt, and smoke clearing. Compare both clients during quick follow-up shots in the packaged online test.

## Street audio

The original Option A recording in [street.wav](street.wav) contains six 800 ms stereo slots at 48 kHz. Each slot starts with the dry sound and stores its matching street reflections at 200 ms. Both layers start together at playback, with a shared pitch variation. The standalone build embeds the WAV. Phaser unlocks Web Audio on user input and routes the mix through its master volume.

Play local audio on launch. Play room and standalone NPC releases once on the street clock. Ignore the local echo, old visual tails and shots missed while audio was locked. [The mix](mix.ts) measures world pixels from the listener to the shooter at release. The direct sound reaches −4 dB at 48 pixels, −11 dB at 132 and −20 dB at 240, with softer high frequencies and proportionally wider reflections. It fades out at 320 pixels or when the room stops sharing the shooter. The shared compressor and remote voice limit leave room for local input.

Run `npm run test:browser` and `npm run test:online` to check held inputs, shot timing and release. The online test also checks two-way stereo direction, local and remote shot counts and audible NPC replies on both clients. Use `REVIEW_AUDIO=1 npm run review` for the crew response and quick follow-up shots. The videos capture visuals only.
