# Architecture

[main.ts](src/main.ts) boots a resizable Phaser canvas. Its fixed container follows the same viewport as the HUD so rotation keeps the player centred even if dynamic viewport units lag. Installed iPhone apps use the screen height for the current orientation when the viewport stays short after rotation or resume. Browser tabs keep the available viewport height. [GameScene](src/app/game-scene.ts) is the starting scene. Its abort signal ends the multiplayer connection on shutdown or destruction. Wire features together here. Keep new gameplay in [feature folders](src/features/README.md).

[Audio startup](src/app/audio.ts) requests iOS playback mode before Phaser creates the shared Web Audio context. On supported iPhones this allows effects in Silent Mode and may pause other media. GameScene retries interrupted audio on foreground and touch events. Check both effects after locking and reopening the installed app on a real iPhone. The packaged browser test simulates the session and blocked resume.

The [world map](src/features/world-map/README.md) owns controls, scenery, animation and the locked street camera. The [city rules](src/core/city/travel.ts) and [collision mask](src/core/city/collision.ts) run in both environments. Offline play advances locally. Online, the browser predicts local steering against the latest acknowledged position and buffers nearby movement for smooth playback. [The server](server/city.ts) validates routes, simulates movement and controls the cabin.

The [browser connection](src/features/multiplayer/index.ts) loads the SDK only over HTTP or HTTPS. [GameRoom](server/room.ts) sends the room count through Colyseus schema updates and nearby movement through per-session messages. [GameScene](src/app/game-scene.ts) passes a [CityLink](src/core/protocol.ts) to the map. The scene signal releases the map and connection together.

The room and the [standalone simulation](src/features/pedestrians/README.md) share [encounter rules](src/core/city/encounters.ts) and [player damage](src/core/city/player-health.ts). The room owns online health and respawns. The app supplies the standalone target list and hit callback to the pistol and the simulation to the map. Only one simulation drives each frame. [GameScene](src/app/game-scene.ts) passes the [health display](src/features/player-health/index.ts) to the map. One street sample drives movement, hit reactions and the local health bar. The scene signal releases the display and its animations.

[Development](scripts/dev.mjs) uses Vite and a loopback Colyseus server in one Node process. [Packaging](scripts/standalone.mjs) inlines the browser code, styles, SDK and license notices. Keep future resources inline for offline use. The production build uses Phaser with Arcade Physics. The [ZIP builder](scripts/beanstalk.mjs) adds the bundled Node server and nginx configuration.

## Living city

Each room and each standalone scene creates one [director](src/features/city-director/README.md). The encounter simulation advances it after resolving hits and witnesses. Defeat and direct reactions interrupt other actions. Pursuit, search, escape and return own the feet until release. The director checks witness and activity availability before casting and yields the current visitor position on contact. Crew routes remain on their neighbourhood clocks during outings.

[Activities](src/core/city/activities.ts) derive conversations and spot claims from the same clock, stops, hidden IDs and interrupted walkers. Arrived event visitors join this pass. Claims expire with the sample. [Personalities](src/core/city/personalities.ts) supply social cadence, patience, event interest, loyalty and disturbance responses. The [painter](src/features/world-map/README.md) chooses one pose per visible actor and never changes gameplay. See [the room](server/README.md) for visibility and reconnects.

The standalone build embeds emitted PNG sprite sheets at packaging time alongside the lazy SDK. Run the offline browser and packaged online tests after changing asset imports.
