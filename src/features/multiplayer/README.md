# Multiplayer

[index.ts](index.ts) joins the shared lobby, reports its count and retries after a disconnect. The scene abort signal releases the connection and pending retries. A local HTML file stays offline.

The [shared contract](../../core/protocol.ts) describes the [server state](../../../server/room.ts). Test with `npm run check`, `npm run test:browser` and `npm run test:online`. Two tabs should show **2 online** and closing one should leave **1 online**.

Movement uses one ordered connection. The browser coalesces commands and refreshes held keys every 200 ms. [Frames](frames.ts) apply nearby changes and removals, then interpolate on the render clock. A stalled stream holds the last positions. Leaving clears the buffer. A new connection starts at the server-assigned spawn.

The client shares changes in aim as whole degrees in the existing 20 Hz movement stream. Nearby players see turns interpolated along the shorter arc. Local aim updates immediately.

Check that each tab shows the other player with a mint ring, that walking changes both views, and that closing a tab removes the figure.

The first street snapshot includes a `shots` list, even when empty. Until a room supplies it, shots play locally without sending an unsupported message or showing player hits. Restart an outdated development server to share the effects. The frame buffer keeps recent shots on the walking timeline until the smoke or damage number clears, the player boards or the player leaves view.

Pistol input uses a separate message so movement coalescing cannot replace it. The browser sends at most one request per recovery period. The server independently checks timing. The local player sees the flash and tracer immediately. Their own server echo contributes only contact and reactions. Remote shots play on the same clock as the walkers. Negative source IDs belong to pedestrians. Keep their short shot tails independently of player presence. Each snapshot replaces the nearby reaction list, including when it is absent. The packaged online test checks both players' reactions and verifies rapid clicks keep the same connections.

The local HP and respawn tick follow the same snapshots as movement. Keep the last defeated position until the respawn frame to avoid interpolating across the city. Returning neighbours reappear as new entries.

Pursuit feet interpolate on the same pair of snapshots as nearby players. Search and return cues switch at the authoritative tick. Walkers with no live feet use the ordinary patrol or civilian detour. The room also hides the route of a pursuer who has left the viewer's area.

Nearby witness feet interpolate on the same timeline. Action, emotion and facing change at the authoritative tick. An absent witness list clears the previous one. Crew witnesses use their ordinary route.

An installed game launched without a connection displays Offline and runs the standalone simulation. The connection retries with the existing backoff and switches to the room on a successful join.
