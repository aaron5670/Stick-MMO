# Footsteps

[GameScene](../../app/game-scene.ts) loads [steps.wav](steps.wav) and connects the street sample and pistol playback. The original mono sound bank contains 48 slots of 250 ms each at 32 kHz. Sneakers come first, then crew boots. Each shoe has eight alternating left and right takes for paving, asphalt and the wooden Swing Bridge. Leave the last 20 ms of each slot silent. The standalone build embeds the bank.

[Cadence](cadence.ts) tracks the same world positions as the rendered player, neighbours and pedestrians. The local player uses ID zero. A player travels 10π world pixels per audible beat, about 4.2 beats per second at full speed. NPC strides lengthen with speed. The crowd uses the nearest five moving neighbours inside 150 pixels, including offscreen walkers. Playback softens high frequencies with distance, pans from the listener and lowers NPC volume. Gunshots briefly lower the footstep mix.

No extra messages or timers are needed. Skip stationary actors, passengers, hidden walkers and the defeated player. Discard missing tracks and rebase on a new session, long frame gap or position jump. The scene signal releases the audio graph.

Run the [project checks](../../../AGENTS.md#verify-the-change) and use `npm run test:online` for two connected listeners. Use `REVIEW_AUDIO=1 npm run review` for footsteps during the crew pursuit. The videos record the visuals. Browser tests inspect Web Audio separately.
