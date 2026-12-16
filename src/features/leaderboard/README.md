# Leaderboard

Tap the trophy to see the current room, including players outside the camera and those waiting to respawn. Equal scores share a rank. The highlighted row uses your room number. The game continues while the list is open.

[Room scoring](../../../server/scores.ts) awards one point for the final hit on an NPC. A surviving player who defeats another player takes their current points. Death always resets the score, including simultaneous defeats. Leaving removes the entry. Offline play counts local NPC kills for one life and never uploads them.

Run `npm run test:browser`, `npm run test:online` and `REVIEW_SCORES=1 REVIEW_ONLINE=1 npm run review` for the trophy, dialog and live membership.
