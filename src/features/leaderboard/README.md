# Leaderboard

Tap the trophy to see the current room, including players outside the camera and those waiting to respawn. Equal scores share a rank. The highlighted row uses your room number. The game continues while the list is open.

The first player in the standings with a positive score wears a [floating crown](crown.ts). The lower player number wins a tie. Every client follows the same leader, using predicted local feet or interpolated neighbour positions. Hide the crown while the leader is riding or outside the street view. Run `REVIEW_CROWN=1 REVIEW_ONLINE=1 npm run review` for both perspectives and the transfer on defeat.

The [gold arrow](direction.ts) appears on the edge the leader has cleared. It ignores taps and disappears when the player returns to view. Beyond the nearby player list the room supplies a cardinal direction. Verify both cameras with `REVIEW_ARROW=1 REVIEW_ONLINE=1 npm run review`.

[Room scoring](../../../server/scores.ts) awards one point for the final hit on an NPC. A surviving player who defeats another player takes their current points. Death always resets the score, including simultaneous defeats. Leaving removes the entry. Offline play counts local NPC kills for one life and never uploads them.

Run `npm run test:browser`, `npm run test:online` and `REVIEW_SCORES=1 REVIEW_ONLINE=1 npm run review` for the trophy, dialog and live membership.
