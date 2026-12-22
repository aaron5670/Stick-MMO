# Strip Blackjack

Walk left from reception to the flaming skull. Press **E** or tap **Blackjack**. The first player takes the middle chair. Two more can join. Portrait view puts your own chair at the bottom and keeps the seat numbers. Mint green marks the current turn.

Choose 2, 10, 20 or 50 credits and press **Deal**. The first bet starts a 12-second window. The NPC deals as soon as everyone has bet, immediately for a solo player. Late arrivals watch until the next round. A player with no bet sits out. Idle seats expire after 90 seconds without playing.

- **Hit** takes another card. **Stand** ends your hand. Each decision has a 20-second limit, then the hand stands.
- **Double** matches the original bet and takes one final card. **Split** matches the bet on a pair of the same rank, once. Split aces get one card each.
- The dealer checks for blackjack and stands on soft 17. A two-card blackjack pays 3:2 before splits. Other wins pay even money. Ties return the bet. Signed results show net credits.
- **Leave table** or Escape refunds an undealt bet. Confirm to forfeit a live hand. Each session starts with 100 fictional credits separate from slots and street points. Below two credits, **Bailout** adds 100.

[Shared rules](../../core/city/blackjack.ts) run in the room online and in the scene offline. Each deal shuffles a fresh deck. Only the simulation changes balances. Round and step numbers reject stale bets and repeated decisions. A disconnect releases the seat immediately.

A net loss costs your punk one layer per round, even if you split. When the players together make a net profit, the dealer also strips. A tie costs no clothes. The third loss brings out the censor bar, then the outfit resets for the next round. Performers dance on vacant stools without placing bets.

The dealer reaches across the brass rail as each card flies out. The hole card turns edge-on before revealing its face. Winning hands fire twin paper bursts behind the cards. The 30 fps PixelFX sheets use critters/flying-skull, pickups/coin-spin, ui/confetti and a green spawn/poof with the [bundled license](../pistol/LICENSE). Reduced motion freezes the cast and coin and omits the zoom, flying clothes, gas, card travel and confetti.

Run the project checks, browser and online tests, then `REVIEW_BLACKJACK=1 npm run review`. The temporary recording doubles 11 into 21 against 17 for a balance of 140, then hits 14, busts and checks the remaining 120. See both pairs in `tmp/review/` and the blackjack screenshots in `tmp/screens/`. To check online, seat two clients before betting and compare hands, active player and results. Close the active client and check that play continues.
