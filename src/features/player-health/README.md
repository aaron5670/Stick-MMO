# Player health

[GameScene](../../app/game-scene.ts) connects this screen-space HUD to the map's existing street sample. The [room](../../../server/city.ts) owns damage, defeat and respawn. The [display](display.ts) compares confirmed HP values, so repeated frames never replay a hit. It combines losses between frames and trusts the room clock for the three-second countdown. Standalone play uses the [local simulation](../pedestrians/README.md) for damage and respawn. Older rooms without HP default to 100 HP.

The ten segments each represent 10 HP. A hit changes the number immediately. The bar jolts, the heart pops and each lost segment flashes white, sheds chips and drains after a short hold. Below 25 HP the heart pulses. Reduced motion keeps the number and skips the jolt, pulse and chip animation. The HUD ignores pointer input and is removed on scene abort.

[PixelFX health-bar-hit](https://github.com/patch-gg/pixelfx/blob/5294518ce7c72e48b6100a744596e0acf57f2826/src/fx/ui/health-bar-hit.js) supplies the heart and impact frames under the [MIT notice](../pistol/LICENSE) already included in the standalone file. The frame and fill stay live so the bar never folds away.

- `heart.png` uses the 13 × 12 HEART sprite and default heart palette.
- `hit.png` packs frames 7–38 at 30 fps in one row. Render with seed 3 from 0.5 to 0.4, retaining only bits, sparks and the moving edge with its glint. Crop each transparent frame at (47, 0) to 64 × 64. Clear alpha below 8 and round channels to the nearest multiple of 16, clamped to 255.

Run the [project checks](../../../AGENTS.md#verify-the-change), including `npm run test:online` and `REVIEW_ONLINE=1 npm run review`. Inspect the desktop and phone health captures, the last hit, the countdown and the return to Station Square.

Touch screens use a compact meter with the same ten segments and numeric value. Partial healing clears damage effects even on segments that remain empty.
