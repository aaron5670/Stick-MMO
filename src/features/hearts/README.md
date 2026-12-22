# Heart pickups

Walk within 16 world pixels of a heart to recover 30 HP, capped at 100. Full-health players, defeated players and cable car riders leave hearts in place. Each of ten areas starts with one randomly placed heart. A collected heart returns at another spot in that area after 12–24 seconds.

[Shared rules](../../core/city/hearts.ts) run after damage in the [room](../../../server/city.ts) and [standalone simulation](../pedestrians/index.ts). Each street sample replaces the visible list. Online, the room awards each heart once.

The [shared sprite sheet](../../core/heart-pickup.png) also lights the casino wheel. The glossy heart hovers over its shadow, beats twice and sheds tiny hearts. Reduced motion holds the first frame. The scene owns the image pool. Render [PixelFX heart-pickup](https://github.com/patch-gg/pixelfx/blob/main/src/fx/pickups/heart-pickup.js) with `node tools/render.mjs pickups/heart-pickup --sheet`. Keep the first 36 frames at 56 × 60, pivot (28, 52), 30 fps. The [MIT notice](../pistol/LICENSE) ships with the game.

Run the project checks, both browser suites and `REVIEW_HEARTS=1 npm run review` to see the player take damage and walk east through a heart.

## Recovery feedback

On pickup, mint petals open at the player's feet and a ring rises into sparkling hearts. The collector sees the actual HP restored above their head. Reduced motion keeps the number still and skips the bloom. The room or standalone simulation records the amount after damage and before any further hits. The cue follows the displayed feet for 1.9 seconds and clears on defeat or boarding.

Export [PixelFX holy/heal](https://github.com/patch-gg/pixelfx/blob/main/src/fx/holy/heal.js) with an empty mask to omit the stock character. The 58 frames use an 80 × 104 canvas, pivot (40, 92) and 30 fps.

```sh
node tools/render.mjs holy/heal --no-actor --sheet --opts '{"actor":{"x":0,"y":0,"mask":{"w":0,"h":0,"data":[]}},"palette":["#092c2b","#075337","#009561","#00b666","#19df84","#55ffaf","#c0ffda","#ffffff"]}'
```
