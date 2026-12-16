# Stick MMO

Explore **Rift City** in Phaser 4. Walk with WASD or the arrow keys. On touchscreens, drag the blue stick to walk and the orange stick to aim and fire. The first shot fires immediately, then every 0.8 seconds. Release or centre the stick to stop. Escape cancels a pending ride. Choose **Ride cable car** at a terminal to cross the rift.

Move the mouse to aim independently of walking. Click either mouse button or press **Space** to [shoot](src/features/pistol/README.md) toward the cursor. Hold to fire immediately and every 0.8 seconds until you release. Without a mouse over the city, **Space** fires in the direction you face. Nearby players see your aim and shots.

The camera follows the blue player at street scale. Open the same server in a second tab or on a phone to play together. Nearby players have mint rings. Figures without rings are pedestrians. The counter shows everyone in your room, up to 64 players. Each new session starts in Station Square.

Your [health bar](src/features/player-health/README.md) starts at 100 HP. Each confirmed hit from a player or defender costs 10 HP. At zero you return to Station Square after three seconds with full health.

Give Station Square a few seconds. Two friends with matching caps stop by the fountain, wave and trade a smile. Watch the walker with headphones for a musical reply. Across the city, walkers choose different stops around their neighbourhoods, pause along the way and move on.

[Walking pedestrians](src/features/pedestrians/README.md) react when hit, even offline. In Station Square, the mint walker with headphones runs away. The red walker with a blue shoulder bag on the south crossing fights back. Defenders chase you through the streets. A white question mark means they lost sight of you and are checking the last place they saw you. Keep moving away or stay hidden until they give up. Stationary figures stay peaceful.

Watch for matching marks on headwear. In Station Square, look for the twin yellow slashes of the **Crosswalk Crew** on Flip's cap and Bean's beanie. The **Foundry Crew** wears cyan diamonds. Hit a member and nearby members of that gang fight back, one after another. They only target the attacker. Crews pursue farther and longer than solo defenders. Try putting the fountain between you and the crew or escaping across Red Bridge.

Leave the controls alone for about nine seconds in a fresh session. At the south crossing in Station Square, a yellow walker in a bandana and a cyan walker in a cap will spot each other and trade hits. A second patrol can clash near the Foundry. You can watch safely, even as the only player online. Hitting a participant interrupts the duel and calls nearby teammates.

Explore [Rift City in the world map guide](docs/world-map.md) and see the [game art and UI plan](docs/game-ui-plan.md) for the casino mockups and analysis of all ten reference images.

## Install on mobile

Open the hosted game over HTTPS and let it load once online. Tap **Install App** below the connection badge to start installation or see the steps for your phone. The button disappears in the installed app. On Android, open Chrome’s menu and choose **Add to Home screen** then **Install**. On iPhone or iPad, use Safari’s **Share** menu, select **Add to Home Screen**, enable **Open as Web App** when offered and tap **Add**.

Launch from the new icon. The game requests fullscreen in either orientation. Some systems keep the status bar visible. Offline launches use the last cached city. Reconnecting joins a fresh multiplayer session. Installation applies to the production server, including local testing on localhost. The downloadable HTML still runs independently.

## Development

Use Node.js 24 and npm. Run `npm ci` once on a fresh checkout, then `npm run dev`. Use the Local URL printed by Vite. Restart the command after editing the server.

For a phone on trusted Wi-Fi, run `npm run dev:lan` and open the Network URL. Vite proxies matchmaking and WebSocket traffic under `/colyseus`. The backend stays on loopback. Keep the default command for local-only work.

Start in [GameScene](src/app/game-scene.ts) and [GameRoom](server/room.ts). See [architecture](ARCHITECTURE.md) and [feature placement](src/features/README.md). Use **Build new feature**, **Edit feature** or **Delete feature** for game changes. Run `npm run context` for the owner list.

## Deploy with Coolify

Choose the Dockerfile build pack, base directory `/` and `/Dockerfile`. Set the HTTPS domain and expose internal port `8080` without a host port mapping. Keep one replica. The same Node process serves the game, matchmaking and WebSockets. Redeploying resets in-memory rooms.

Keep Docker build caching enabled. The image builds the client and server directly, skipping ZIP creation. Run the checks below before pushing. After deployment verify `/__healthcheck` and open two tabs to confirm the online count increases.

## Build and verification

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

Use `REVIEW_STICKS=1 npm run review` for two-thumb movement and aim in portrait and landscape alongside held mouse and Space shots on desktop.

Use `REVIEW_CITY=1 npm run review` for the [City Director](src/features/city-director/README.md) route. The offline camera watches a stall queue and follows a diner group towards the casino.

Use `REVIEW_ONLINE=1 npm run review` to also record the ZIP with a desktop player and an emulated phone playing together. The offline route includes a disturbance and 42 seconds in Station Square to show the crowd. After The Foundry, a second pass takes the player to Market Row to watch three shoppers meet before the scene reloads for the [pursuit route](tests/pursuit.mjs). Online, the phone stays put while the desktop player walks through the neighbourhood.

Use `REVIEW_MOVEMENT=1 REVIEW_STICKS=1 REVIEW_ONLINE=1 npm run review` for a short Chromium comparison. The phone player walks with the left stick, then the desktop player walks with the keyboard. On each outward walk both clients experience a roughly 250 ms gap in server updates. Compare the moving camera and the mint ring on the other screen with the uninterrupted return walk.
