# Balls Out Roulette

Walk left from reception, then up beside blackjack to the giant wheel. Tap **Roulette** or press **E**. Each room has four seats. Your seat, chips and stakes share one colour. The other players’ chips appear as they bet. Smaller dots mark additional players on the same spot.

Choose a chip, then press and slide to preview the numbers and payout. Release to place the chip, or slide off the board to cancel. A tap places it directly. The board rotates in portrait so the same numbers always share lines and corners.

| Placement   | Numbers covered                               | Profit on a win |
| ----------- | --------------------------------------------- | --------------- |
| Centre      | One number                                    | 35:1            |
| Line        | Two neighbours, including zero with 1, 2 or 3 | 17:1            |
| Gold corner | Four neighbours                               | 8:1             |
| 0–3         | Zero and the first three numbers              | 8:1             |
| Dozen       | Twelve numbers                                | 2:1             |
| Outside     | Eighteen numbers, excluding zero              | 1:1             |

Each player has 100 fictional roulette credits, separate from blackjack. Refill at zero. Chips reserve credits immediately, up to 100 per round. **Undo** takes back the last chip. Leaving before a spin refunds the ticket. After the spin starts, the server settles each ticket once even if you leave. The balance updates at reveal. Idle spots expire after 90 seconds.

- **Solo** waits for **Spin**.
- **Multiplayer** starts a shared 30-second clock when the second player joins. At zero all placed chips play, even without pressing **Ready**. Consecutive spins are 30 seconds apart including the animation and reveal.
- **Ready** locks your chips. **Sit out** counts as ready without a bet. The wheel spins early when everyone is ready. Joining during a spin lets you watch until bets reopen.

The [rules](../../core/city/roulette.ts) run in the room or offline. The eye is a local PixelFX critters/eyeball sheet under the [bundled license](../pistol/LICENSE). The chip landing animation respects reduced motion.

Use `REVIEW_ROULETTE=multiplayer npm run review -- 87fc207` to compare desktop and emulated mobile betting, waiting, spin and payouts with a scripted opponent in temporary builds. For online checks, compare the chip colours and stakes on two clients, try Undo, wait for a timed spin, then ready both players for an early spin.
