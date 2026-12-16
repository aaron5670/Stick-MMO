# Colyseus server

[index.ts](index.ts) serves the standalone game at `/`, exposes `/__healthcheck` and allows join-or-create matchmaking. [room.ts](room.ts) checks browser origins for matchmaking and WebSocket upgrades. There is no account system. Each room keeps an in-memory count of up to 64 connected sessions. A full room results in a separate room.

The [dev script](../scripts/dev.mjs) selects port 2567 or another free port and sets the Vite origin. Restart after server edits. Use `npm run test:online` after building to exercise the [deployment archive](../docs/elastic-beanstalk.md).

[City simulation](city.ts) runs at 20 Hz per room. It consumes the latest sequenced command per session each tick. The server controls time, speed, spawn, boarding and disembarking. Held directions expire after 500 ms without a refresh. Routes are limited to 64 points and 4,096 pixels. The server sweeps every segment from the current feet against the shared mask. It checks other players during movement, stopping blocked routes and sliding keyboard movement where possible.

A 128-pixel grid narrows collision and visibility queries. Each ordered update includes your own state, changes to other walkers within 320 pixels horizontally and 256 vertically, and IDs leaving that area. The schema contains only the count. Rooms share one static map mask per process. Position and visibility state are room-local and disappear on leave. Scaling beyond one server process needs separate matchmaking and routing infrastructure.

The optional `look` field on a movement message accepts integer degrees from −180 to 180 or `null` to clear the pose. Turning alone leaves movement, acknowledgements and shot timing unchanged. Nearby updates include the angle in radians when present.

The first street snapshot includes `shots` even when empty so clients know the room accepts `pistol` messages. Each message carries a finite aim offset. The room accepts one press every two ticks (100 ms), resolves a single shot after movement on the next tick and sends that event once to the shooter and nearby players. Clients retain the short visual tails. The client cannot specify an origin, target ID or timestamp. Riding cancels playback. After resolving all releases for the tick, the room applies 10 HP per hit on a player, including defender replies. Simultaneous hits can defeat both players. Each session receives only its own HP and, while defeated, its respawn tick.

Each room places one [Rift Orb](../src/features/rift-orb/README.md) and moves it immediately on collection. The room alone determines equipment and tags releases on the existing firing channel. Apply pickups after damage so a defeated player loses the orb and cannot claim another until respawn.

At zero HP the room cancels travel and ignores input. Defeated players stop blocking movement and taking hits immediately. Their figures disappear after the final stagger. Three seconds later the room selects vacant pavement at Station Square and restores 100 HP in the same session.

The room samples [shared pedestrian routines](../src/core/city/routines.ts) on the same tick as players. A late joiner derives the current visits from that tick. Ship client and server together when changing destinations or timing. Only the room applies online NPC damage. Confirmed hits carry remaining HP. While defeated walkers are hidden, snapshots include their negative IDs in `down` so new arrivals see the same crowd.

[Encounters](../src/features/pedestrians/README.md) live in the room. Send nearby active reactions with their start time and escape destination or aim. Keep the target selection in the room. Defender shots use negative source IDs and the same once-per-tick delivery as player shots. On a gang hit the shared simulation chooses nearby allies from the [roster](../src/core/city/gangs.ts) using the room clock. Each reply uses the existing shot event. The same simulation pairs nearby rivals without client input. Rival hits reduce walker HP in the simulation. Only positive target IDs enter the room’s player damage count.

During player pursuits the shared simulation supplies current pedestrian feet through the nearby reaction list. A search sends its start time, never the player's last known position. The room uses the same feet for hit checks and gang alerts. If a pedestrian leaves view while their ordinary route is nearby, the viewer's hidden list (`down`) suppresses the absent walker there. This includes timed civilian escapes, where clients calculate the detour from the start time and destination. The [Red Bridge test](../tests/city.test.mjs) checks both viewers when the walker leaves and re-enters range.

The same snapshots carry [civilian witnesses](../src/features/pedestrians/README.md#personalities-and-witnesses) while visible. Use displaced feet for contact and interest filtering. Profiles, decisions and cooldowns stay out of the network stream.

Each room owns one [City Director](../src/features/city-director/README.md). Advance it once after encounters. The same visibility filter hides displaced routine positions and sends nearby visitors in the reaction list. No client command starts events. A fresh snapshot contains the live feet and current greeting deadline even on a late join.

Touch movement shares the keyboard axis command. Accept a unit direction, keyboard diagonals or zero for stop. Travel normalizes the direction and the room sets walking speed.

[Hosted game routes](pwa.ts) add installation metadata to the in-memory HTML and serve the manifest, icons and root service worker from [server/pwa](pwa). Keep these assets in the ZIP and Docker image. The worker refreshes the shell from the network and falls back to Cache Storage offline. The single server generates a fresh version on every start, including deployments. Hosted pages compare it with the uncached /version endpoint on page show, foreground, reconnect and every minute while visible. A changed version reloads the game and resets local play. The worker leaves matchmaking, health checks and sockets alone. Run `npm run test:online` for Chromium installability and offline relaunch checks against the ZIP.
