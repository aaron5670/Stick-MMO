# Strip Blackjack

Walk to a flaming skull. Press **E** or tap the table prompt. Each NPC dealer runs a separate game for up to three players.

| Table               | Location                                   | Bets                     | Starting credits |
| ------------------- | ------------------------------------------ | ------------------------ | ---------------- |
| Strip Blackjack     | Left of reception                          | 2, 10, 20, 50            | 100              |
| High Roller         | Left of the two balcony tables, green felt | 20, 100, 200, 500        | 1,000            |
| Extreme High Roller | Right balcony table, red felt              | 200, 1,000, 2,000, 5,000 | 10,000           |

Take either side staircase to the balcony and follow the carpet to the right. Between the two dealers the nearer table owns the prompt. Leave your current seat before switching tables.

The first player takes the middle chair. Two more can join. Portrait view puts your own chair at the bottom. Online, **You** includes your player number so everyone can refer to the same person. Vacant stools fade. The footer names players still choosing a bet and shows when the dealer will deal.

A pulsing lime ring surrounds the active player. An arrow marks the exact hand and a rising chime signals your decision. The gold diamond shows the wager, the number under the cards shows the score. **Up next** follows the remaining hands in play order. Watching players can bet when the next round starts.

Choose a chip and press **Deal**. The first bet starts a 12-second window. The NPC deals as soon as everyone has bet, immediately for a solo player. Late arrivals watch until the next round. A player with no bet sits out. Idle seats expire after 90 seconds without playing.

- **Hit** takes another card. **Stand** ends your hand. Each decision gets 15 seconds. The clock turns orange for the last five. At zero the server marks that hand **Auto-stand** and passes to the next unfinished hand or the dealer.
- **Double** matches the original bet and takes one final card. **Split** matches the bet on a pair of the same rank, once. Split aces get one card each.
- The dealer checks for blackjack and stands on soft 17. A two-card blackjack pays 3:2 before splits. Other wins pay even money. Ties return the bet. Signed results show net credits.
- **Leave table** or Escape refunds an undealt bet. Confirm to forfeit a live hand. Each table keeps a separate fictional balance for the session. Below the table minimum, **Bailout** adds the starting amount for that table.

[Shared rules](../../core/city/blackjack.ts) run in the room online and in the scene offline. Each deal shuffles a fresh deck. Only the simulation changes balances. Round and step numbers reject stale bets and repeated decisions. A disconnect releases the seat immediately.

A net loss costs your punk one layer per round, even if you split. When the players together make a net profit, the dealer also strips. A tie costs no clothes. The third loss brings out the censor bar, then the outfit resets for the next round. Performers dance on vacant stools without placing bets.

The dealer reaches across the brass rail as each card flies out. The hole card turns edge-on before revealing its face. Winning hands fire twin paper bursts behind the cards. The 30 fps PixelFX sheets use critters/flying-skull, pickups/coin-spin, ui/confetti and a green spawn/poof with the [bundled license](../pistol/LICENSE). Reduced motion freezes the cast and coin and omits the zoom, flying clothes, gas, card travel and confetti.

Run the project checks, browser and online tests, then `REVIEW_BLACKJACK=1 npm run review`. The temporary recording doubles 11 into 21 against 17 for a balance of 140, then hits 14, busts and checks the remaining 120. Run `REVIEW_BLACKJACK=balcony npm run review` for the east stairs, a 5,000-credit double at Extreme High Roller and a 500-credit bust at High Roller. Run `REVIEW_BLACKJACK=multiplayer npm run review` to compare both builds with the same scripted second player who bets late and times out. See both pairs in `tmp/review/` and the blackjack screenshots in `tmp/screens/`. To check online, seat two clients before betting and compare hands, active player and results. Close the active client and check that play continues.
