# Flush Funds

Enter the Old Town casino, walk right and approach one of the five red stools. Tap **Play slots** or press E. The IOU printer to the right has no reels. The room grants one visitor per stool, stops movement and shows the seated pose to nearby guests. Cashing out returns you to the walkable position you came from.

Tap **Bet** (B) to cycle 1, 2, 5, 10 or 25 credits. **Spin** (Space) draws once. Match three across the centre line to win. IOUs pay 6×, plungers 12×, pigs 25×, gold toilets 60× and sevens 250×. The payout includes the stake. At zero, **Bailout** restores 100 free credits. **Cash out** (Escape) leaves the machine. Tap **Skip**, Enter or Escape during a film to end it early.

[Round logic](round.ts) maps three independent random bytes to 16 stops per strip. The fictional wallet starts at 100 credits and belongs to this browser origin. Every accepted draw saves its final balance, bet and stops together before playback. No animation callback can spend or award credits. Storage failures fall back to memory. Credits have no monetary value and stay separate from room scores.

[Casino](../casino/seats.ts) owns the prompt, seat and floor projection. The close-up uses the main Phaser camera, a live floor texture, nine reusable symbol images under a GeometryMask and five pooled effect sprites. The custom PixelFX sheets run at 30 fps. Brake sparks fan out from the reel lip in 80 × 64 frames. The 128 × 128 coin burst opens on a white cross and expands into a brass ring. See the [bundled license](../pistol/LICENSE). Reduced motion holds the bulbs and film art still and cuts directly between stops.

Run the project checks, browser and online tests, then `REVIEW_SLOTS=1 npm run review`. The temporary review starts at the marquee, seeds three sevens in the recording only and checks that a two-credit spin finishes at 598. See `tmp/screens/slots-*.png` and both pairs under `tmp/review/`.
