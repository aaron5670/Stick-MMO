# Rift Orb

One violet orb hovers at one of eleven random [street locations](../../core/city/rift-orb.ts). Walk within 16 pixels to equip it. It immediately reappears elsewhere for the next player. Riders, defeated players and current owners leave it in place. Picking up an [RPG](../rpg/README.md) swaps the orb for the launcher and vice versa. Boarding keeps the orb. Defeat or a new session restores the pistol.

Hold either mouse button, Space or the aim stick for a pulse every 400 ms. Single presses keep the [pistol's](../pistol/README.md) recovery and range. Each pulse takes 10–20 HP from a player or 18–36 HP from a walking pedestrian, following the pistol’s distance rule. At close range three pulses defeat a full-health walker. Both simulations collect after damage. The room stamps each shot with the equipped state at release. The collector gets the pickup time for a single chime, ring and name above their head. Nearby players get the held pose even when joining late.

## Art and sound

A violet core contracts in the hand as a white pulse sheds a broken tail, then a white diamond breaks into a violet ring and nine spinning shards on contact. Travel takes 60 ms. The hand flare lasts 180 ms. The custom PixelFX impact plays 12 frames at 30 fps around the center of a 96 × 96 tile. Its baked glow fades as the shards turn to glints. The shared painter pools the sprites, scales scenery impacts to 60% and skips misses. Confirmed walker hits show the damage in violet. Pack 33 frames per value from −36 through −18. Reduced motion shows a single impact frame for 100 ms, holds the pickup still and skips the collection ring, label rise and release flare.

Render [PixelFX](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) with the bundled [MIT notice](../pistol/LICENSE). The transparent sheets include light.

```sh
node tools/render.mjs arcane/arcane-orb --sheet --fps 15
node tools/render.mjs projectiles/plasma-shot pickups/collect-burst --sheet --opts '{"palette":["#140a26","#2b1252","#481c88","#6b2cc0","#9a48ec","#c684ff","#ecc8ff","#ffffff"]}'
```

The two original 32 kHz stereo WAVs contain a rising four-note glass chime and a falling synthesized pulse with a short noise attack. The pulse uses the shared positional mix with its stereo reflections stored at 200 ms.

Run the [project checks](../../../AGENTS.md#verify-the-change), including the packaged online test. Use `REVIEW_ORB=1 npm run review` for the seeded Station Square crossing, pickup and left and right pulses.
