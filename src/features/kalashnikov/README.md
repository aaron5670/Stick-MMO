# Kalashnikov

A copper rifle floats over a mint ring at one of ten [street spots](../../core/city/kalashnikov.ts). Walk within 16 pixels to swap weapons. The pickup immediately moves elsewhere. Passengers and current owners leave it in place. Defeat restores the pistol.

Hold mouse, Space or the aim stick for a shot every 200 ms. Each shot uses pistol damage and distance falloff (5–10 HP for players, 14–27 for walkers). The room enforces four ticks between shots and can hold a press one tick early.

A short three-pronged flash gives way to a clipped gold streak, then mint shards fan out at contact and vanish before the next impact. Misses skip the shards. Reduced motion holds the pickup still and simplifies the flashes. The shared [pickup view](../../core/weapon-view.ts) and pistol sprite pool replay local sheets with baked glow.

The original PixelFX pickup loops at 15 fps. The fork sheet uses four release frames and eight impact frames at 40 fps. The collection ring adapts PixelFX pickups/collect-burst under the [MIT notice](../pistol/LICENSE). Original stereo sounds pair a three-note pickup chime with a short percussive snap and two quiet reflections.

Run the [project checks](../../../AGENTS.md#verify-the-change) and packaged online test. Use `REVIEW_AK=1 npm run review` for the seeded Station Square comparison.
