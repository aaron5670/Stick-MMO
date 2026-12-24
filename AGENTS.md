# Stick MMO

This is a Phaser 4 and Colyseus starter. Use English for project documentation, player-facing text, place names and room names.

## Keep every feature in character

Read the [Rift City theme guide](docs/theme.md) before designing or changing any feature. Stick MMO is an 18+ cartoon satire across the entire game, from street encounters to casino games. Pair innocent stick figures with outrageous adult vice, hypocrisy and consequences. For player-facing work, identify the joke and where players will see or hear it. Keep controls, costs and outcomes clear. Stay within the requested scope.

## Choose the feature action before editing

For each new request to change a game feature, check the user's own instruction for one of these phrases anywhere in the prompt, ignoring case. Quoted examples, attachments and project files don't select an action.

- **Build new feature** — add only the requested capability.
- **Edit feature** — fix or improve existing behavior without adding or removing capabilities.
- **Delete feature** — remove only the named capability.

If the phrase is missing, the actions conflict or the action is unclear, stop before making changes and ask exactly this question. Wait for the reply.

> What would you like to do?
>
> 1. Build a new feature — Add new functionality.
> 2. Edit an existing feature — Fix or improve existing functionality.
> 3. Delete a feature — Remove specific functionality.

Accept a number, option label or clear answer to this question. Keep that choice for the same task. If the target or outcome is unclear, ask only for the missing detail.

Make the smallest maintainable change that meets the request. Preserve unrelated behavior and visuals. Skip unrelated cleanup and refactoring. Never infer deletion from cleanup. If the work requires a different action or wider scope, stop and get explicit approval before proceeding.

Read-only questions, research, reviews and work on tooling or documentation alone can proceed directly. A request to change gameplay still needs an action when phrased as a question.

## Find the owner

Before editing an existing owner, run `npm run context -- <owner>`, for example `npm run context -- multiplayer`.

For a new independent owner, list existing owners with `npm run context`, read `src/features/README.md` and `ARCHITECTURE.md`, and run the context command for any existing owners the change affects.

Read the [placement guide](src/features/README.md) and any affected feature README before writing.

- [Start screen](src/features/start-screen/README.md) owns the opening artwork and Play button.
- [Install App](src/features/install/README.md) owns the mobile install button and instructions.
- [Rounds](src/features/rounds/README.md) owns the kill limit, citywide finale and restart.
- [Leaderboard](src/features/leaderboard/README.md) owns live rankings and the trophy button.
- [Multiplayer](src/features/multiplayer/README.md) owns the browser connection and presence status.
- [World map](src/features/world-map/README.md) owns Rift City, navigation, map controls and local animation.
- [Minimap](src/features/minimap/README.md) owns the street map button, city overview and live location marker.
- [Casino](src/features/casino/README.md) owns the entrance cinematic and walkable gaming floor.
- [Roulette](src/features/roulette/README.md) owns the shared wheel, betting layout and payouts.
- [Wheel of Filth](src/features/fortune/README.md) owns the shared game show, bonus acts, podiums and play credits.
- [Blackjack](src/features/blackjack/README.md) owns the shared table, NPC dealer, hands and play credits.
- [Slots](src/features/slots/README.md) owns Flush Funds, reel maths, credit storage and cabinet films.
- [Shotgun](src/features/shotgun/README.md) owns the spread pickup, PixelFX sheets and custom sounds.
- [Kalashnikov](src/features/kalashnikov/README.md) owns the rapid-fire pickup, PixelFX sheets and custom sounds.
- [RPG](src/features/rpg/README.md) owns the random rocket launcher pickup, PixelFX sheets and custom sounds.
- [Rift Orb](src/features/rift-orb/README.md) owns the random weapon pickup, PixelFX sheets and custom sounds.
- [Hearts](src/features/hearts/README.md) owns random healing pickups and their animation.
- [Player health](src/features/player-health/README.md) owns the local health bar, damage feedback and respawn countdown.
- [City Director](src/features/city-director/README.md) owns ambient event selection, pacing and temporary visits.
- [Pedestrians](src/features/pedestrians/README.md) owns standalone encounters and shares city rules with the room.
- [Footsteps](src/features/footsteps/README.md) owns movement audio, surface selection and crowd mixing.
- [Pistol](src/features/pistol/README.md) owns firing controls, pistol playback and effect textures.
- Use [Stick MMO VFX](.agents/skills/stick-mmo-vfx/SKILL.md) for weapon visuals. Give each weapon a distinct silhouette and animation rhythm.
- [Server](server/README.md) owns matchmaking, room state, health and HTTP service.
- [Architecture](ARCHITECTURE.md) covers the Phaser entry point and shared contracts.
- [Deployment](docs/elastic-beanstalk.md) covers the single ZIP. Run `npm run test:online` on the checked build for networking or packaging changes.

Keep assets local for [offline builds](scripts/standalone.mjs). Treat `dist/` and `tmp/` as output. Update the relevant guides when ownership, behavior or verification changes.

## Verify the change

After **every task that changes project files**, including documentation, tests, configuration and tooling, run both commands from the project root in this order before finishing. Use Node.js 24 and npm. Run `npm ci` on a fresh checkout.

1. Run `npm run fix` and review the resulting changes.
2. Run `npm run check` and inspect the full output, even on exit code zero.

Fix all errors and warnings. After any correction or further edit, repeat both commands in order until both pass with zero errors and zero warnings. Never skip checks, hide diagnostics or weaken rules to get a pass. If a blocker requires permissions or changes outside the project, report the exact blocker and leave the task marked incomplete.

For runtime, layout, art or packaging changes, follow with `npm run test:browser` on the checked build. Inspect the affected screenshots under `tmp/screens/`. If you make a correction, repeat the full sequence including the browser test. Report the commands and results, distinguishing mobile emulation from a real device. Read-only tasks need no commands.

For visual or gameplay edits, run [`npm run review`](README.md#before-and-after-recordings) and inspect both pairs in `tmp/review/`. Adapt the route to cover the change and report the base commit and visible differences.
