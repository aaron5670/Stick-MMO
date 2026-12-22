# Balls Out Roulette

Walk left from reception, then up beside blackjack to the giant wheel. Tap **Roulette** or press **E**. Four players share one European single-zero wheel per room. On mobile the grid wraps into six columns.

Select a chip and tap one or more numbers, dozens or outside bets. Undo removes the last chip. Lock commits the ticket (up to 100 credits). Coloured dots show other players’ bets. Each session has 100 fictional roulette credits, separate from blackjack. Refill at zero.

The first ticket starts a 15-second countdown. When everyone locks, the wheel spins immediately. Arrive during the spin to watch until the next round. Leaving before the spin refunds a ticket. Once the wheel starts, the server settles each ticket exactly once, even if you leave the table. The balance updates at reveal. Idle spots expire after 90 seconds.

The [rules](../../core/city/roulette.ts) run in the room or offline. Straight bets pay 35:1, dozens 2:1, and outside bets 1:1. Zero wins only on zero. The eye is a local PixelFX critters/eyeball sheet under the [bundled license](../pistol/LICENSE).

Use `REVIEW_ROULETTE=1 npm run review -- 0f8391c` to check the approach, mixed bets, spin, reveal and exit on desktop and emulated mobile.
