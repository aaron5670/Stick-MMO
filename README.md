# ![Stick MMO](docs/readme/stick-mmo.png)

**A multiplayer browser shooter for up to 64 players per room.** Stand still in Rift City for ten seconds and a street fight might break out without you. Join in, grab a rocket launcher and race to 20 kills before someone else sets off the citywide finale. Or holster your pistol on House Island and try to hit triple sevens at Flush Funds.

**Rift City is an 18+ cartoon satire.** Every vice has a loyalty program and every bad decision comes with a complimentary drink. See the [theme guide](docs/theme.md) for the writing, art and humour behind new features.

[Play locally](#play-locally) · [Controls](#controls) · [Casino](#rift-city-casino) · [Pickups](#street-pickups) · [Build with AI agents](#build-with-ai-agents) · [World map](docs/world-map.md)

## Play locally

You'll need **Node.js 24**, npm and Git. One command starts both the Phaser 4 game and the Colyseus multiplayer server.

```sh
git clone https://github.com/aaron5670/Stick-MMO.git
cd Stick-MMO
npm install
npm run dev
```

Open the **Local** URL printed by Vite and choose **Play**. You're the blue stick figure by the fountain. **Choose Play in a second tab** and watch the online count go up. Look for a mint ring around the other player.

![Live gameplay in Station Square. The blue player fires across the fountain as the Crosswalk Crew walks past.](docs/readme/station-square.gif)

**Want a second player on a phone?** Stop the server, run `npm run dev:lan` and open the **Network** URL on the same trusted Wi-Fi. Vite proxies multiplayer traffic through `/colyseus`. The backend stays on loopback.

## Controls

| Action              | Desktop                                     | Touch                 |
| ------------------- | ------------------------------------------- | --------------------- |
| Move                | WASD or arrow keys                          | Drag the blue stick   |
| Aim and fire        | Point and hold either mouse button or Space | Drag the orange stick |
| Fire once           | Click or press Space                        | Tap the street        |
| Check the standings | Click the trophy                            | Tap the trophy        |

You can aim while running. The [pistol](src/features/pistol/README.md) fires immediately and repeats every 0.8 seconds while held. Release to stop. With the cursor outside the city, Space fires in the direction you face.

## Your first round

1. **Watch the south crossing.** In a fresh session, look for a yellow bandana and a cyan cap about nine seconds in. The two rivals can start a fight even if you're the only player online.
2. **Pick your fight.** Figures without rings are [pedestrians](src/features/pedestrians/README.md). The walker with headphones flees when hit. The red walker with the blue bag fires back. Hit someone wearing twin yellow slashes and the Crosswalk Crew can join the chase.
3. **Lose the tail.** Put the fountain between you and a defender. A white question mark means they're searching your last known position. Slip across Red Bridge or choose **Ride cable car** at a terminal. Escape cancels a pending ride.
4. **Beat the room to 20 kills.** Finishing blows on walkers and players count. You respawn after three seconds with 100 HP, a pistol and your round kills intact. The [leaderboard crown](src/features/leaderboard/README.md) tracks points separately. When someone reaches 20, everyone gets ten seconds of warning before [impact](src/features/rounds/README.md).

## Rift City Casino

Look for the gold pillars under the **CASINO** sign on House Island and step onto the red carpet. The glass doors slide apart. Keep walking up through the opening to enter. The guard sweeps you with a cyan scanner. It turns red. He has a few words about that pistol.

![The guard scans the blue player, who heads past the champagne fountain to Flush Funds and hits triple sevens.](docs/readme/flush-funds.gif)

_Recorded in-game with a jackpot staged for the demo. Two credits in, 500 out._

**Play [Strip Blackjack](src/features/blackjack/README.md).** Turn left at reception. Walk up to the flaming skull, press **E** or tap **Blackjack**, pick a chip and tap **Deal**. Play solo or share the same dealer with two friends. Start with 100 play credits here. Upstairs, the green High Roller table starts you with 1,000 and the red Extreme High Roller table with 10,000. Each dealer runs independent rounds.

**Play [Wheel of Filth](src/features/fortune/README.md) (18+).** Pass reception on the right, head north to the crowned pig and press **E** or tap the prompt. Up to three people in one room can play together. NPCs fill the remaining podiums. Tap a number or bonus to stake play credits. In multiplayer, lock in early or wait for the shared countdown.

**Take a seat.** Turn right at reception. Walk up to any of the five red stools and press **E** or tap **Play slots**. Each seat fits one player. That pink machine spitting out IOUs? That's the printer.

**Play [Flush Funds](src/features/slots/README.md).** You start with 100 credits. Tap **Bet** (B) to cycle through 1, 2, 5, 10 or 25, then hit **Spin** (Space). Match three across the red line. IOUs pay 6×, plungers 12×, pigs 25×, gold toilets 60× and sevens 250×.

**Watch the third reel.** Line up the first two symbols but miss the third, and the machine cuts to **GET STUFFED**. Wins, jackpots and cashing out each get their own cutscene. Tap **Skip** to cut it short.

**Cash out** (Escape) to get back on your feet. Your credits stay in this browser, separate from leaderboard points. They're fictional. Hit zero and **Bailout** gives you another 100.

Meeting friends? Follow the **High Rollers** arrows up either curved staircase, then take the middle stairs to the [VIP lounge](src/features/casino/README.md). Street gunfire can't reach you inside. The round finale can.

## Street pickups

Walk over a weapon to swap it for the one you're holding. The pickup moves to another part of the city.

|                   Pickup                    | What it does                                                                                                                                          |
| :-----------------------------------------: | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
|     ![Shotgun](docs/readme/shotgun.gif)     | [Shotgun](src/features/shotgun/README.md) fires a five-way spread. Get close for the hardest hit.                                                     |
| ![Kalashnikov](docs/readme/kalashnikov.gif) | [Kalashnikov](src/features/kalashnikov/README.md) fires five shots a second while held.                                                               |
|         ![RPG](docs/readme/rpg.gif)         | [RPG](src/features/rpg/README.md) catches nearby targets in the blast. The shooter is safe.                                                           |
|    ![Rift Orb](docs/readme/rift-orb.gif)    | [Rift Orb](src/features/rift-orb/README.md) sends out a violet pulse every 0.4 seconds while held.                                                    |
|       ![Heart](docs/readme/heart.gif)       | [Heart](src/features/hearts/README.md) restores up to 30 [HP](src/features/player-health/README.md). At full health you leave it for the next player. |

Pickup animations from the game's [PixelFX sheets](src/features/pistol/LICENSE).

## Build with AI agents

Start with [AGENTS.md](AGENTS.md) and the [feature placement guide](src/features/README.md). Each feature has a public entry point and a guide. Try tracing the floating heart above from street pickup to shared healing rules.

```sh
npm run context
npm run context -- hearts
node --test "src/features/hearts/**/*.test.mjs"
```

The first command lists owners. The second prints the guide, code paths and focused tests. Substitute another owner like `pedestrians` for chase behavior, `rounds` for the finale, `casino` for the security check and seating, or `slots` for reel logic and cutscenes.

**Try this task with your coding agent** if you want to experiment locally.

> Build new feature — Add a small heart icon next to the existing healing number. Start with `npm run context -- hearts`. Show the icon only while the number is visible. Keep it still with reduced motion. Leave healing amounts and spawn rules unchanged. Follow AGENTS.md and show the result on desktop and mobile.

For your own request, choose **Build new feature**, **Edit feature** or **Delete feature**. Name the behavior, what should stay unchanged and how to tell it works. Include the checks you ran and what you saw in your pull request.

## Development

Use `npm ci` for a clean install from the lockfile. Restart `npm run dev` after server edits.

| Where to start                                                | What lives there                                    |
| ------------------------------------------------------------- | --------------------------------------------------- |
| [GameScene](src/app/game-scene.ts)                            | Phaser scene, input and rendering                   |
| [GameRoom](server/room.ts) · [Server guide](server/README.md) | Colyseus sessions and authoritative simulation      |
| [Shared core](src/core) · [Architecture](ARCHITECTURE.md)     | Rules and contracts shared by the client and server |
| [Game art and UI plan](docs/game-ui-plan.md)                  | Casino mockups and visual references                |

## Install on mobile

Open the hosted game over HTTPS and let it load once online. Tap **Install App** below the connection badge to start installation or see the steps for your phone. The button disappears in the installed app. On Android, open Chrome’s menu and choose **Add to Home screen** then **Install**. On iPhone or iPad, use Safari’s **Share** menu, select **Add to Home Screen**, enable **Open as Web App** when offered and tap **Add**.

Launch from the new icon. The game requests fullscreen in either orientation. Some systems keep the status bar visible. Offline launches use the last cached city. Reconnecting joins a fresh multiplayer session. Installation applies to the production server, including local testing on localhost. The downloadable HTML still runs independently.

## Build and verification

Follow the [verification guide](AGENTS.md#verify-the-change). Review the diff after `fix` and inspect the full `check` output. Repeat both after corrections. Run browser tests for runtime, layout, art or packaging changes, online tests for networking or packaging, and [recordings](#before-and-after-recordings) for visual or gameplay changes.

```sh
npm run fix
npm run check
npx playwright install chromium webkit
npm run test:browser
npm run test:online
```

Install browsers once per Playwright version. Prefix either browser test with `WEBKIT=1` for WebKit. Inspect screenshots under `tmp/screens/` or `tmp/webkit/`. Phone viewports emulate mobile devices.

The check runs lint, both Knip passes, tests and a build. Use `npm run build` for just type checking and packaging.

- Open `dist/stick-mmo.html` directly to play Rift City offline.
- Run `npm start` after building to serve the game and room together at [localhost](http://127.0.0.1:8080/).
- Use [the deployment guide](docs/elastic-beanstalk.md) for `dist/stick-mmo.zip`.

## Before and after recordings

`npm run review` records the offline scene at desktop and mobile sizes in `tmp/review/`. Before the first commit it records the working tree only. After that it compares with local `main` by default. Use `npm run review -- <trusted-ref>` for another local baseline with the same lockfile. The movement review route lives in [review.mjs](scripts/review.mjs).

Use `REVIEW_START=1 npm run review` for the [start screen](src/features/start-screen/README.md) and entry into Station Square.

Use `REVIEW_STICKS=1 npm run review` for two-thumb movement and aim in portrait and landscape alongside held mouse and Space shots on desktop.

Use `REVIEW_BLACKJACK=balcony npm run review` for both high-roller tables or `REVIEW_BLACKJACK=1 npm run review` for a double down, payout, bust and return to the floor. Use `REVIEW_CASINO=1 npm run review` for the security check, casino floor and VIP lounge. Use `REVIEW_SLOTS=1 npm run review` for a full spin and cash-out. Only the temporary recordings use fixed blackjack deals and a triple-seven spin.

Use `REVIEW_FORTUNE=1 npm run review` for the walk to the wheel, bets, spin, bonus pick and payout on desktop and mobile. The recording copy uses a fixed Booty Call spin.

Use `REVIEW_MAP=1 npm run review` to compare street-level walks. The temporary builds start each segment at a known walkable point. The expanded route takes in both bars, West Arch, House Island, the Strip and the trailer park.

Use `REVIEW_MAP=minimap npm run review` for a shorter walk that opens the [minimap](src/features/minimap/README.md) at Station Square and on the far side of the city.

Use `REVIEW_CITY=1 npm run review` for the [City Director](src/features/city-director/README.md) route. The offline camera watches a stall queue and walks south to the canal houses.

Use `REVIEW_ONLINE=1 npm run review` to also record the ZIP with a desktop player and an emulated phone playing together. The offline route includes a disturbance and 42 seconds in Station Square to show the crowd. After The Foundry, a second pass takes the player to Market Row to watch three shoppers meet before the scene reloads for the [pursuit route](tests/pursuit.mjs). Online, the phone stays put while the desktop player walks through the neighbourhood.

Use `REVIEW_MOVEMENT=1 REVIEW_STICKS=1 REVIEW_ONLINE=1 npm run review` for a short Chromium comparison. The phone player walks with the left stick, then the desktop player walks with the keyboard. On each outward walk both clients experience a roughly 250 ms gap in server updates. Compare the moving camera and the mint ring on the other screen with the uninterrupted return walk.
