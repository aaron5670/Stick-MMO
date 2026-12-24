# Minimap

The upper-left map keeps north up like the street camera. A blue dot with a white ring follows the same predicted feet or occupied cabin. Tap for five district labels, the nearest landmark name, the cable line and the main buildings. The casino bought a bigger drawing, as the footer admits. Its door stays at the correct position.

[GameScene](../../app/game-scene.ts) connects the HUD to the [street controller](../world-map/index.ts). Opening the dialog clears both sticks, held keys and firing. A cable trip continues and the city stays live. Close with ×, the backdrop or Escape. Defeat, the finale and casino entry dismiss the map. The scene signal releases both elements.

[The painter](../world-map/art/plan.ts) uses the same [districts](../../core/city/districts.ts) and local artwork as the streets. It draws a small preview once and the detailed plan on first open. Both use the full world bounds. Keep the labels clear of crossings when moving districts.

Run `npm run test:browser` for [position, rotation and input checks](../../../tests/minimap.mjs) and `REVIEW_MAP=minimap npm run review` for desktop and phone recordings. Inspect the hosted Install App layout with `npm run test:online`.
