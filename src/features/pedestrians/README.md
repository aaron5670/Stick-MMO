# Pedestrians

[GameScene](../../app/game-scene.ts) provides the standalone simulation to the map and its target list and hit callback to the pistol. [The adapter](index.ts) advances travel, encounters, local HP and respawn while the room is unavailable. The first online sample clears this state. Online, the [room](../../../server/city.ts) makes every gameplay decision.

## Daily routines

Each walking entry in [Rift City](../../core/city/rift-city.ts) has an opening walk and [destinations](../../core/city/destinations.ts) keyed by the same negative ID. The walker visits alternate sides of their neighbourhood, choosing among three destinations on each side. Each set of three gets a new order after all its stops have been visited. Walkers linger at destinations and sometimes hesitate mid-trip. The clock, walker ID and visit number determine the choices. A crew partner can share the same sequence with a separate set of feet and a slight delay.

Keep the first departure after the opening walk. Check that the last opening point connects to every near stop, every near stop connects to every far stop, and the interval leaves time to rest at a maximum of 55 pixels per second. [Routine tests](routines.test.mjs) check every link, arrival continuity, variety, spontaneous pauses and partner distance.

Room ticks and offline time use the same [position sampler](../../core/city/routines.ts), including future positions for civilian escapes. Only rendering requests the current stops. [Greetings](../world-map/greetings.ts) pair nearby visitors with overlapping stops on clear pavement. An encounter, departure or hidden participant ends the exchange immediately. Ordinary visits add no messages or room state.

## Encounters

- [City routes](../../core/city/rift-city.ts) have stable negative IDs equal to minus their one-based position in `people`. Single-point figures stay peaceful. Keep route order stable when adding a walker.
- [Encounter rules](../../core/city/encounters.ts) select solo defenders and gang members by route ID. Other walkers flee.
- A hit on a civilian starts a four-second detour. The runner briefly recoils, sprints to open pavement, pauses and returns to the moving route. Both legs must clear the street mask. Clients sample the detour from its start time and destination.
- A defender can respond after 900 ms. The opening pair is 1.1 seconds apart, with 1.85 seconds between later replies. The defender commits to a direction shortly before each release, so a change of direction can dodge a hit. Only the original attacker can take damage.

## Pursuit and escape

[Defenders](../../core/city/pursuit.ts) leave their ordinary patrol after a player hit. Individual speeds and patience vary by route ID. Solo defenders follow for up to 5.5–8.2 seconds within 320 world pixels of the encounter start. Crews follow for up to 13–15.7 seconds within 580 pixels. Helpers start later and stop farther back. Further hits do not reset the clock.

A blocked street or a gap over 230 pixels starts a search. The walker pauses, visits the last sighting and explores nearby open ground for about three to five seconds in total. The player must come back into clear view within 155 pixels to restart pursuit. Reacquisition delays the next reply. Losing the trail, reaching a limit, boarding, leaving or player defeat clears the target. The defender walks back to its moving route and can respond to a new hit on the way. Only obstructed destinations need a planned path. The ordinary patrol resumes at contact without a position jump.

The simulation shares live feet, search start and return status with the renderer. Targets and search destinations remain private. All hits, alerts and final staggers use the current feet. Remaining HP follows the existing pedestrian damage and respawn rules.

## Street gangs

The [roster](../../core/city/gangs.ts) groups stable route IDs. The Crosswalk Crew has a pair in Station Square and a third member patrolling past Central Station. The Foundry Crew walks east of Red Bridge. Append walking routes to `people`, add their IDs to one roster and give the group a matching [outfit set](../world-map/art/accessories.ts). Paired arrivals begin at 24 world pixels per second, then share a visit schedule.

Each confirmed player hit, including a final hit, alerts available members of the same gang within 96 world pixels of the struck walker's feet. Check proximity at the time of the hit. Helpers cannot relay the alert, switch between players or extend an existing timer. Each helper checks range and sight to the attacker independently. Replies start 250 ms apart in roster order. A confirmed hit costs 10 HP.

## Neighbourhood walks

After six visits, [crew walks](../../core/city/crew-walks.ts) take over from the first shuffle. Watch the Station Square partners head west at 35 seconds and meet near Market Row around 62 seconds. The industrial pair heads towards the scrapyard at 45 seconds. The two out-of-town walkers cross Red Bridge on foot to return home. Later a Foundry visitor walks out via Swing Bridge and back via Red Bridge.

[Territories](../../core/city/territories.ts) uses the roster name and route IDs. Tune home centres, familiarity radius, tension, quiet time, walking duration and visit frequency there. The approach brings members to a common clock. Group size comes from how many routes share a hangout window. Give friends different feet and vary their spacing. Keep each ten-second leg clear and below 500 pixels. End approach, local and optional away routes at the same anchor. Local circuits can run backwards. The away trip replaces every Nth circuit for designated visitors. Test the handoff and all legs with [territory tests](territories.test.mjs).

Room time determines the walk and overlapping stops. The existing greeting, interruption, pursuit, return and respawn rules operate on that same sample. No additional room messages or per-tick route planning are needed. If adding activities, use the existing stops and exclude active or defeated walkers.

## Rival patrols

Two more members approach the south crossing from opposite directions. A Crosswalk visitor patrols near the Foundry. The [rivalry scan](../../core/city/rivalries.ts) checks available crew members every 200 ms. Two walkers from different crews can pair within 88 world pixels on a clear street. Both walkers show the existing alert. Some pass without engaging after 1.35 seconds. Familiarity at the midpoint raises tension gradually near home. Each meeting quiets the participants and the surrounding 132 pixels for 10 to 24 seconds. These limits apply only to rival meetings. Player hits still take priority.

Rivals keep their four-second response window, staggered by 250 ms. They target only each other. Each hit takes 27 walker HP and uses the existing defeat and return cycle. A duel ends early on lost sight, separation or defeat. NPC hits cannot summon reinforcements. A player hit takes priority and cancels both sides of any duel involving the victim or a responding helper.

## Verification

Run the [project checks](../../../AGENTS.md#verify-the-change), including the packaged online test and `REVIEW_ONLINE=1 npm run review`. Check [gang tests](gangs.test.mjs) for proximity and the [packaged check](../../../tests/online.mjs) for attacker and bystander HP. Watch the south crossing without input for ten seconds in a fresh room. Both rivals should flash and show damage while the player stays at 100 HP. See the [rival tests](rivals.test.mjs) for interruptions and lost sight. In Station Square, hit the purple walker with yellow slashes and watch the orange partner join. Run south and break sight around the fountain. Check the [pursuit tests](pursuit.test.mjs) for escape, dodging and the walk home. Compare the mint walker with headphones near the stalls and the red walker with a blue bag on the south crossing. Check the alert, sprint, delayed reply, player health and return to normal walking. The [simulation tests](encounters.test.mjs) cover both responses and the [city tests](../../../tests/city.test.mjs) cover bystanders and late arrivals.
