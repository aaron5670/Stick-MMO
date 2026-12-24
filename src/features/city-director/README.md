# City Director

[GameScene](../../app/game-scene.ts) injects a fresh director into the standalone adapter. [The room](../../../server/city.ts) owns the online instance. A random 32-bit seed varies each session. Supply the same seed and tick inputs for replay. No timers, event log or player data survive the simulation.

## Places to watch

| Scene         | Movement                                                                                                           | Weight | Cooldown |
| ------------- | ------------------------------------------------------------------------------------------------------------------ | -----: | -------: |
| Stall line    | Three possible places at the fruit stalls east of Station Square. The line advances as the first shopper moves on. |      5 |     72 s |
| Fountain loop | A meeting on the station side, a walk around the east rim and a farewell near the bench.                           |      4 |     66 s |
| Diner outing  | Friends meet at Corner Diner and walk abreast towards the west end of the Strip.                                   |      4 |     84 s |
| Sideline      | Spectators move back and forth along Cliffside Court.                                                              |      3 |     80 s |
| Bridge stroll | A pair leaves the west approach of Red Bridge and pauses midway at the railing.                                    |      3 |     96 s |
| Shift break   | Visitors gather at The Foundry, break by the bench and split towards separate streets.                             |      3 |     85 s |

## Scheduling and extension

The [scheduler](index.ts) samples encounters twice a second. After the opening 30–37 seconds it considers a scene every 8.5–19.5 seconds, skipping 23% of draws. Local heat decays every sample. Quiet streets gain up to twice their original weight over two minutes. A player within 240 pixels multiplies weight by 1.6. Two scenes may coexist when their starts are at least 300 pixels apart. Never repeat the last selection. A disturbance within 94 pixels of a start or a completed neighbouring outing gives the block 26 seconds to settle.

Add a [definition](definitions.ts) with a unique ID, eligible routine IDs, minimum cast, weight, intensity, cooldown in milliseconds and ordered beats. The first beat sets capacity and neighbourhood. Give each beat a clear position per slot and a dwell time. Set greet only for conversational stops. The [lifecycle](lifecycle.ts) staggers travel, waits for the group and varies dwell by 0.8–1.3 times. It disperses after the last beat, a nearby encounter within 82 pixels of a visitor, or 36 seconds. Walkers get another 24 seconds to rejoin. A timeout is a safety limit. Tests require everyone back before it fires.

Use the optional available callback to veto busy walkers. Gang members, defeated walkers and active encounters are already excluded. The release hook hands current feet to encounters. The optional observe callback reports transitions for local tests. The shared ambientUntil field is zero during transit and supplies the shared stop deadline on arrival. The optional ambientTalk flag enables conversation. Check spot claims and pending witness reactions again at recruitment. A distant pair can continue after a third visitor leaves. The painter ignores ambient rows for alerts. No separate event packet or animation is required.

Run `node --test src/features/city-director/director.test.mjs` for three seeded one-hour simulations and interruption cases. Run `REVIEW_CITY=1 REVIEW_ONLINE=1 npm run review` after the project checks. The offline replay fixes the seed at 11 in the recording browser only. The online recording keeps the standard two-player route.
