# Multiplayer

[index.ts](index.ts) joins the shared lobby, reports its count and retries after a disconnect. The scene abort signal releases the connection and pending retries. A local HTML file stays offline.

The [shared contract](../../core/protocol.ts) describes the [server state](../../../server/room.ts). Test with `npm run check`, `npm run test:browser` and `npm run test:online`. Two tabs should show **2 online** and closing one should leave **1 online**.

Movement uses one ordered connection. Send steering immediately when the 20 Hz budget allows, coalesce changes between sends and refresh held input every 200 ms. [Frames](frames.ts) merge every nearby change and removal before trimming history. The local player reconciles against the newest state. Keep the first tick of each acknowledgement even if several updates arrive together.

[Playback](playback.ts) draws neighbours and active encounters about 100 ms behind the incoming stream. Uneven arrivals increase that target up to 150 ms. Adjust playback speed gradually to avoid skipping ahead on a burst. If the buffer empties, hold the last confirmed positions. Only ordinary pedestrian routes may keep advancing for up to another 150 ms. A resumed tab can rejoin recent history directly. Leaving clears the buffer and a new connection starts at its assigned spawn.

Run `node --test src/features/multiplayer/*.test.mjs` for burst recovery at 30, 60 and 120 FPS, jitter and long stalls. Use `REVIEW_MOVEMENT=1 REVIEW_STICKS=1 REVIEW_ONLINE=1 npm run review` to compare a simulated delivery gap from both cameras.

The client shares changes in aim as whole degrees in the existing 20 Hz movement stream. Nearby players see turns interpolated along the shorter arc. Local aim updates immediately.

Check that each tab shows the other player with a mint ring, that walking changes both views, and that closing a tab removes the figure.

The first street snapshot includes a `shots` list, even when empty. Until a room supplies it, shots play locally without sending an unsupported message or showing player hits. Restart an outdated development server to share the effects. The frame buffer keeps recent shots on the walking timeline until the smoke or damage number clears, the player boards or the player leaves view.

Pistol input uses a separate message so movement coalescing cannot replace it. The browser sends at most one request per recovery period. Send the cursor in world coordinates relative to the hand-height plane and the last displayed tick. The room checks timing and [samples recent positions](../../../server/shot-history.ts) for moving targets. Only confirmed impacts carry critical damage. The local player sees the flash and tracer immediately. Their own server echo contributes only contact and reactions. Remote shots play on the same clock as the walkers. Negative source IDs belong to pedestrians. Keep their short shot tails independently of player presence. Each snapshot replaces the nearby reaction list, including when it is absent. The packaged online test checks both players' reactions and verifies rapid clicks keep the same connections.

The [Rift Orb](../rift-orb/README.md), [Kalashnikov](../kalashnikov/README.md), [Shotgun](../shotgun/README.md) and [RPG](../rpg/README.md) pickup positions and local equip times follow the street clock. The sixth neighbour field is `true` for the orb, `ak` for the Kalashnikov, `shotgun` for the shotgun or `rpg` for the launcher, with a null angle for idle hands. Keep this field through interpolation until the next confirmed update. The shot itself carries the release effect and sound choice through a later defeat.

The local HP and respawn tick follow the same snapshots as movement. Keep the last defeated position until the respawn frame to avoid interpolating across the city. Returning neighbours reappear as new entries.

Pursuit feet interpolate on the same pair of snapshots as nearby players. Search and return cues switch at the authoritative tick. Walkers with no live feet use the ordinary patrol or civilian detour. The room also hides the route of a pursuer who has left the viewer's area.

Nearby witness feet interpolate on the same timeline. Action, emotion and facing change at the authoritative tick. An absent witness list clears the previous one. Crew witnesses use their ordinary route.

An installed game launched without a connection displays Offline and runs the standalone simulation. The connection retries with the existing backoff and switches to the room on a successful join.

Casino seat requests bypass steering coalescing. The room returns the local seat and occupied guest seats in indoor snapshots. See [Flush Funds](../slots/README.md).

[Blackjack](../blackjack/README.md) decisions bypass movement coalescing. Send the displayed round and decision step. Render the latest indoor state so an interpolated view never reopens a finished turn.

[Roulette](../roulette/README.md) sends a replacement ticket on each chip placement or undo. Ready locks the ticket. All clients see the same seat colours, stakes and spin deadline. The shared round, result and remaining time drive each client’s animation.

[Wheel of Filth](../fortune/README.md) sends join and leave directly. Chip changes, locking and bonus picks carry the round number. Each podium shows stakes and status from the latest room state. The room supplies the shared countdown, wheel position and bonus result. A late arrival watches until betting reopens.
