# Wheel of Filth

This 18+ game show sits behind reception on the right. Approach the crowned pig and press **E** or tap the prompt. Up to three guests in the same room can play. Each podium has its own colour, ID, stake and result. NPCs fill vacant seats and bet on the same wheel. The standalone game uses the same rules against two NPCs.

## How to play

- Start with 100 play credits. Choose a chip and tap one or more spots. Match the coloured stake markers to the podiums. **Undo** removes your last chip. **Clear** removes all your chips. The round limit is 100. At zero you can claim a free refill. No real money is involved.
- Solo, press **Spin**. With friends, the 15-second clock starts when the second person joins. Everyone can **Lock bets** or **Sit out** to start early. At zero all open bets lock. A round with no human wagers returns to betting. Guests joining during a spin watch until the next round.
- The 54 stops include numbers 1, 2, 5 and 10 plus nine bonus stops. A winning spot returns its stake plus its printed odds or bonus multiplier. The two Lust Boost reels pick one spot and multiply its profit by two or three if it lands. The signed result subtracts all stakes, including losing spots.
- **Tit Toss** flips a two-sided prize coin. **Ball Drop** bounces through eight rows of pins. Both share one outcome. **Booty Call** hides prizes behind twelve targets. **Hell Ride** spins a second wheel under three coloured crowns. Only players on the matching bonus can pick. The show assigns missing choices after ten seconds.
- **Leave show** releases your podium. Before the spin your bets cancel. Afterwards they settle even if you return to the floor. Inactive seats expire after 90 seconds during betting. Credit balances belong to this game and last for the session.

## Ownership and checks

[Shared rules](../../core/city/fortune.ts) own the wheel order, deadlines, bets, NPC choices and payouts. The room or standalone scene supplies time. The canvas animates from remaining spin time and stops on the server’s wedge. Reduced motion keeps the result and timer without sweeping lights or spin animation.

The stage uses the same room clock for the wheel, the bonus choreography and the synthesized Web Audio cues. The four acts take over the wheel area while the podiums and controls stay visible. The host, dancers and audience are drawn locally. Closing the show stops active voices and the entrance tween.

The five local PixelFX sheets use the [bundled license](../pistol/LICENSE). Heart pickup lights the stage, heart lost marks a loss and coin drop celebrates a win. Fire breath powers the stage jets (160 × 116 frames, six columns, 45 frames). Hit spark marks pin and paddle impacts (136 × 80 frames, four columns, 16 frames). Both play at 30 fps with nearest-neighbour scaling.

Run `npm test` for payouts, stale bets, bonus choices, seat lifecycle and room movement. Run `REVIEW_FORTUNE=1 npm run review` for the walk to the wheel and a fixed Booty Call payout in both recording copies when the base includes the show. To check online play, join from three browsers, stake different amounts on the same spot, lock bets and compare the markers, results and balances. Leave one browser during the spin and check the next round.
