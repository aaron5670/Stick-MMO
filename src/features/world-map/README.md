# Rift City

[GameScene](../../app/game-scene.ts) calls [startCity](index.ts) once per scene and aborts its listeners, HUD and texture ownership on shutdown. The city runs from the same code in Vite, the standalone file and the ZIP. The [world map](../../../docs/world-map.md) gives landmarks and controls.

## Extending a block

1. Edit [rift-city.ts](../../core/city/rift-city.ts). Coordinates are world pixels, with right increasing x and down increasing y. Put destinations on the pavement. For example, `place('Old Town', 'Corner Diner', 635, 970)` puts the door at (635, 970).
2. Place an existing prop by adding its base to `props`. A building uses its painter key, left edge, street edge, width and solid depth. To introduce new art, add a painter in [buildings](art/buildings.ts) or [street](art/street.ts) and register it in [scenery](art/scenery.ts). Draw at native world size. Check its local frame covers the full artwork. Put ground decoration in [terrain](art/terrain.ts).
3. Give any new prop a ground footprint in [collision.ts](../../core/city/collision.ts). Add fixtures projecting beyond walls, such as the diner tables, to the mask too. Keep cliff edges and bridge data shared with the painter. The first and last cell of every row stay blocked to prevent the search wrapping across the map.
4. Add pedestrian waypoints to `people`. Use multiple points for the opening walk. Single-point entries reserve retired IDs. Give each walking ID a [routine](../pedestrians/README.md#daily-routines) and keep arrival points clear.
5. Run the [root verification steps](../../../README.md#build-and-verification), inspect the affected approaches and add a boundary test that checks the last free world pixel and its blocked neighbour. The tests also flood the city from spawn, check the crossing decks and exercise every pedestrian segment.

## Collision and rendering decisions

- [Phaser pixel-perfect input](https://docs.phaser.io/api-documentation/function/input#CreatePixelPerfectHandler) checks texture alpha at a pointer. A shadow, an awning and a character’s feet have different physical meanings. We use a one-world-pixel occupancy mask for movement. [Arcade body geometry](https://docs.phaser.io/phaser-editor/scene-editor/arcade-physics/arcade-physics-properties) also allows collision dimensions independent of art. Keeping this city's geometry in pure TypeScript lets the tests run without a renderer.
- The player has a fixed ground footprint extending seven pixels left and right and three up and down. Its centre determines the occupied pixel. [Navigation](../../core/city/navigation.ts) checks crossed cell boundaries including corner ties. [Travel](../../core/city/travel.ts) uses the same clearance for direct movement, wall sliding and route smoothing. The selection ring, limb swing and high branches can overlap scenery. A local silhouette preserves visibility behind small props.
- [Camera controls](viewport.ts) keep at most 512 by 366 world pixels in view. The camera follows the player or occupied cabin. The server filters player positions to the surrounding streets. The [Phaser camera guide](https://docs.phaser.io/api-documentation/4.1.0/class/cameras-scene2d-basecamera#renderRoundPixels) describes rounding at integer zoom. The installed Phaser 4.3 Canvas renderer draws sprites separately. Each 256-unit terrain chunk paints one extra unit of its neighbours around each side so fractional transforms cannot expose a gap. Terrain textures are released offscreen. Fixed prop textures are shared across instances.
- [Illustration](illustration.ts) animates the local crowd, cabin, player, path and spray. Players from the room wear mint rings. Their gait follows distance travelled between interpolated frames. The server checks feet against the map and other players. Walking pedestrians follow [shared routes](../../core/city/pedestrians.ts) sampled on the room clock online and scene time offline. They take damage without blocking movement.

The [viewport](viewport.ts) converts mouse motion, clicks and touch taps to offsets from the player’s feet. The camera stays centred on the player, so a stationary cursor keeps the same aim while the legs follow movement. Resizing recomputes the offset. Leaving the canvas or losing focus clears mouse aim and stops held mouse fire. Primary clicks on a cabin at a terminal call the car. Other points go to the [pistol](../pistol/README.md) without interrupting keyboard movement. The local player and nearby players carry the pistol, [Rift Orb](../rift-orb/README.md) or [RPG](../rpg/README.md) while idle and walking. [Pedestrians](../pedestrians/README.md) swing their arms until a hit triggers a sprint, a defender responds or rival patrols meet. The pistol supplies the aim, recoil and reaction poses. The painter uses zero for the local figure, positive room IDs for neighbours and negative indices for pedestrians. Share the hero pose with its silhouette and paint each shot only once.

Pass the same street sample to the [health display](../player-health/README.md) and city painter. During defeat, suspend movement and boarding, hide both the hero and silhouette after the last stagger and follow the active simulation to the new spawn.

[Accessories](art/accessories.ts) follow the head and mirror with the gait. Use the [shared roster](../../core/city/gangs.ts) to assign matching emblems. The Crosswalk Crew wears two gold slashes and the Foundry Crew wears a cyan diamond. Other hats stay unmarked. Each alerted member shows a PixelFX exclamation before raising their arms. The existing flash, tracer and smoke play on each member’s own release, so the pair answers in two distinct beats.

The alert uses the clear frames of [PixelFX ui/exclamation](https://github.com/patch-gg/pixelfx/blob/5294518ce7c72e48b6100a744596e0acf57f2826/src/fx/ui/exclamation.js) under the bundled [MIT notice](../pistol/LICENSE). To reproduce [alert.png](art/alert.png), take odd frames 1 through 41, crop a 56 × 56 square at (14, 2), clear alpha below 22 and round channels to multiples of 16 capped at 255. Pack seven frames per row. Play one frame every 40 ms starting at contact.

A pursuer uses the existing running stride and dust with the defender's arm pose. A white, cyan-edged question mark pops up and bobs during search. It stays upright as the walker turns. The [shared pursuit simulation](../pedestrians/README.md) supplies the search clock and overrides patrol positions through the walk home.

## Street conversations

[Greetings](greetings.ts) translate [activity states](../../core/city/activities.ts) into the expressive poses and facing. A shopper reaches towards the stall, a spectator leans slightly and a waiting visitor looks back. Passing acknowledgements use a short silent wave. Two or three visitors follow the current speaker and take turns speaking, listening and nodding. The [balloon](art/accessories.ts) shows three bouncing dots, then a smile or a musical note above the other walker. Headphones identify the musical reply. Use the same street sample for the gesture and bubble so a late arrival sees the current turn. Keep the drawings on the figure's existing graphics object at foot depth. No additional scene timers or textures are needed.

[Greeting tests](greetings.test.mjs) cover partner selection, timing and interruptions. The [browser checks](../../../tests/greetings.mjs) look for both turns in the opening square. Review the phone framing and make sure the right balloon fits beside the market stall.

[Witnesses](../pedestrians/README.md#personalities-and-witnesses) interrupt greetings through the same stop filter as encounters. Use the familiar running stride and dust for flight, a brief look back for nervous runners and an in-place turn for observers. Reserve the PixelFX alert for direct encounters.

## Expressive pedestrians

[Acting](animation/acting.ts) samples street milliseconds and stable route indices. Hidden figures skip painting. Combat keeps its existing aim, hit and defeat poses. Encounters override gestures. An emotional cue can take precedence over a greeting, which takes precedence over activity and idle poses. Only one gesture controls the arms. An interrupted cue needs a new start time to play again. The return flag has no timestamp, so a defender catches their breath from the first observed return frame.

The app can pass an optional mutable map as `startCity`'s `cues` option. Key it by negative pedestrian ID and update entries in place. For example, set `cues.set(-2, { gesture: 'point', layer: 'social', facing: -1, at: streetMs, duration: 1200 })`. Use the same time base as `view.tick * tickMs`. Layers are `emotion`, `social` and `activity`. Facing applies at rest. Walkers keep their travel direction. The caller owns removal, synchronization and choosing participants. A high five needs two appropriately spaced partners. No new activity selection runs here.

[Gesture keys](animation/gestures.ts) specify lean, dip, head rotation and two outward angles per arm. [Gait](animation/gait.ts) projects alternate contacts along actual travel. Five stride profiles change posture and arm swing without changing speed. The [painter](animation/figure.ts) keeps feet at street depth. Hat rotation follows the head, while shoulder straps and scarf knots pivot lower. [Accents](animation/accents.ts) rise or fall beside the head, then shrink away. The heart, four-point glint and sweat drop use original Canvas shapes. PixelFX status/charmed, status/rage and ui/exclamation were motion references only. The existing alert and its notice are unchanged.

Run `npm run dev` and open `/scripts/npc-preview.html` at the printed local URL. Space pauses, S slows to quarter speed, M mirrors and the arrow keys step by 40 ms. The preview is excluded from production. Run `node --test src/features/world-map/animation/acting.test.mjs` for timing, precedence and contact checks. The offline review watches the square, reloads for a civilian escape, then reloads for the crew pursuit.

## Online movement

[Prediction](prediction.ts) advances keyboard and touch steering on each draw using the same street clearance and movement rules as the room. It checks other players at their latest confirmed positions. The local figure and camera follow the same predicted feet. Every new room sample restores the authoritative position and replays recent steering after the acknowledged tick. Small display corrections ease out without feeding back into the simulation. A stalled stream allows at most 250 ms of additional steering.

The room still controls the route to a cabin, boarding, defeat and respawn. These transitions and reconnects clear prediction. Run `node --test src/features/world-map/prediction.test.mjs` to check steering at 30, 60 and 120 Hz, grouped updates, stops, collisions and stalls.

## Touch controls

[touch.ts](touch.ts) captures each thumb independently on the canvas. Start near either ring to set its centre. Drag at least nine CSS pixels to walk at normal speed or aim along the dotted orange guide. The right stick fires immediately and every 800 ms while aiming, every 400 ms with the Rift Orb, every 200 ms with the Kalashnikov, every 900 ms with the shotgun or every 1,200 ms with the RPG. Each shot uses the latest direction. Releasing or centring the stick stops firing without an extra shot. Turning or quickly re-engaging the stick preserves the cooldown. World taps still use camera coordinates. Rotation, loss of focus, defeat and riding clear both sticks.

Run the browser and online suites in Chromium for simultaneous touches. Inspect the sticks screenshots in both orientations. Use `REVIEW_STICKS=1 npm run review` to compare with the baseline.

Touch screens show only connection status and hide the place label. The cable car button still appears at terminals. The smaller stick artwork keeps the original touch area.

The [casino](../casino/README.md) doors open as a player approaches the Old Town marquee. Walk up through the opening with the keyboard or movement stick to enter. The city suspends street input during the visit.
