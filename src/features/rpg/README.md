# RPG

One rocket launcher floats at one of ten [street locations](../../core/city/rpg.ts), clear of hearts and the [Rift Orb](../rift-orb/README.md). Walk within 16 pixels to collect it. The launcher moves immediately to another location. Current owners, passengers and defeated players leave it in place. The most recent weapon pickup replaces the previous one. Boarding keeps it. Defeat or a new session restores the pistol.

Mouse, Space and touch share a 1.2 second recovery after each rocket. One release explodes on contact or at the end of its path. Players lose 20–40 HP and walking pedestrians lose 27–54 HP. Measure from the shooter to each target at release, including splash hits. Damage stays at full strength through 85 world pixels, drops linearly to half at 180 and stays there beyond that distance. The blast reaches 34 world pixels across open pavement. The shooter is excluded. The standalone simulation and room resolve the same targets on release. Extra hits travel with the original event, so each victim gets one reaction and the blast plays once.

## Art and sound

A gold glint crosses a floating olive launcher. The player braces as a bright orange rocket trails smoke for 140 ms, then a white flash rolls into a fireball and fading embers. Reduced motion holds the pickup still, skips the collection ring and shows one short impact frame.

The local [PixelFX](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) sheets include baked light under the [MIT notice](../pistol/LICENSE). The custom pickup loops 30 frames at 15 fps. The gold collection ring and gold damage numbers use pickups/collect-burst and ui/damage-number. Pack 33 frames per value from −54 through −27. The flight uses the first eight frames of projectiles/rocket. The blast uses the first 30 frames of explosions/small-explosion sampled at 24 fps and played at 30 fps, fading the last twelve.

Three original 32 kHz stereo WAVs provide a rising pickup chord, a falling launch note with a rising whistle and street reflections, and a low impact with a noise tail. The launch uses the existing street mix. The impact plays at the confirmed endpoint.

Run the [project checks](../../../AGENTS.md#verify-the-change), including the packaged online test. Use `REVIEW_RPG=1 npm run review` for a seeded pickup west of Station Square followed by three launches.
