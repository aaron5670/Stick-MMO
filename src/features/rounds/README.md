# Rounds

The first player to land 20 finishing hits on NPCs or other players wins. Round kills survive death and are separate from transferable leaderboard points. The trophy shows your progress. The [room](../../../server/city.ts) resolves NPC kills first, then player deaths in release order. The first crossing locks the winner even if they leave. The standalone simulation uses the same [round clock](../../core/city/round.ts).

Every street sample carries the winner and both deadlines during the finale, independent of visibility. Ten seconds of warning precede impact. Everyone including passengers and late arrivals stays down until ten seconds after impact. Reset points, kills and equipment and scatter the players around random landmark doors with the room's vacancy checks.

A gold payload drops through the hazard stripes into a white core, a dust ring and a rising cloud with drifting embers. The screen overlay follows the street clock across camera movement. Reduced motion keeps the result and clock without the shake or animated explosion.

[PixelFX](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) supplies the cloud under the bundled [MIT notice](../pistol/LICENSE). Run `node tools/render.mjs explosions/nuke --fps 15 --sheet` there and scale the PNG to 2640 × 2496 with nearest sampling. Use 136 frames, 11 columns and the original baked glow.

Run `npm run test:online` and `REVIEW_ROUND=1 npm run review`. The latter seeds 19 kills only in a temporary standalone copy. Check both recordings for the final hit, warning, impact, result and return to play.

[Finale audio](sound.ts) plays the original stereo `finale.wav` through the shared Phaser output at the same level across the map. The siren starts ten seconds before impact and the falling whistle joins for the last 2.8 seconds. Impact starts a separate seven-second blast and echo region. Joining late or unlocking audio seeks to the current street time. Verify both sides of the map with audio enabled and check that joining during the cloud skips the opening blast.
