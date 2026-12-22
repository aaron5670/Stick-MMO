# Start screen

[StartScene](index.ts) opens on each page load. Click or tap **Play**, or focus the button with Tab and press Enter or Space. The button locks while GameScene loads. Only GameScene starts the simulation and connects to the room. The opening screen is removed once the city is ready.

The [markup](../../../index.html) keeps the native button separate from the [artwork](art). [CSS](start.css) selects the standard, portrait or panoramic plaza, positions the balcony cutout and animates the spotlights and smoke. The standard plaza also backs [Strip Blackjack](../blackjack/README.md) through the shared `--rift-plaza` CSS variable. Reduced motion keeps the scene still. The [Play sprite](art/play.svg) has four 320 × 116 frames from top to bottom in idle, hover, down and disabled order. Keep the WebP plates and cutout embedded by [standalone packaging](../../../scripts/standalone.mjs).

Run `npm run test:browser` for the [viewport and input checks](../../../tests/start-screen.mjs) and `npm run test:online` for room membership before and after Play. Compare both recordings with `REVIEW_START=1 npm run review`.

## Motion

[PixelFX](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) supplies the seven transparent WebP loops under the [bundled MIT notice](../pistol/LICENSE). [Effect positions](effects.css) use the plaza's dimensions so the scene can crop at the edges without moving the effects off their targets. Keep each plate's coordinates together.

| Layer           | PixelFX source                        | Playback                                                        |
| --------------- | ------------------------------------- | --------------------------------------------------------------- |
| Rift            | arcane/portal                         | Magenta rim, 25 fps, clear centre for the falling player        |
| Torch           | fire/torch                            | Flame above the bracket, 20 fps, mirrored across the stairs     |
| Strike and loot | impacts/blunt-hit and spawn/coin-drop | Hit at 640 ms, eleven coins at 760 ms, repeat every 6.8 seconds |
| Overload        | lightning/zap-hit                     | Slot bank discharge at 3.34 seconds, repeat every 6.8 seconds   |
| Swoon           | status/charmed                        | Hearts without the stock actor, 15 fps                          |
| Burst           | explosions/firework-burst             | Gold fireworks over the skyline every 8.6 seconds               |

To preview the source frames in a PixelFX checkout, run `node tools/render.mjs arcane/portal --sheet` with the effect ID above. Use the clear frames for export. The one-shot layers include transparent holds for the pauses between events. Removing the opening screen also removes all animation layers.
