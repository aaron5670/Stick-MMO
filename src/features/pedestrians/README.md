# Pedestrians

[GameScene](../../app/game-scene.ts) provides the standalone simulation to the map and its target list and hit callback to the pistol. [The adapter](index.ts) advances travel, encounters, local HP and respawn while the room is unavailable. The first online sample clears this state. Online, the [room](../../../server/city.ts) makes every gameplay decision.

## Population

The [roster](../../core/city/population.ts) has 36 walkers in standalone and online play. Joining or leaving never hides a walker. Defeats still remove individuals for three seconds. Retired routes keep their old IDs and stay out of combat and visits.

| District     | Walkers | Where to find them                                                                       |
| ------------ | ------: | ---------------------------------------------------------------------------------------- |
| Old Town     |       8 | Station Square, markets, cable terminal, Red Bridge and the canal bars                   |
| The Works    |       6 | Foundry patrol and rival, cable worker, inspector and Dive Bar regular via the fire bays |
| House Island |       5 | Host, pawn runner, roulette tout, losing VIP and terrace guard                           |
| The Strip    |       6 | Diner and court regulars, bouncer, motel guest and chapel witness                        |
| The Estates  |       5 | Gate attendant, neighbour, pool guest, vendor and rent collector                         |
| Crossings    |       6 | Four couriers on the walks and arches, plus the two roaming rivals                       |

Street shows borrow these same walkers. The cable worker walks on to the impound, the North Walk courier fishes and the diner customer carries the coffee. A shot interrupts the act and uses the existing combat rules.

The inspector, host, bouncer, gate attendant and other defenders retaliate only when hit. The rival crews can fight one another immediately. Run [population tests](../../../tests/population.test.mjs) for roster stability through 64 joins, a one-hour route sample at 30 landmarks and crowd displacement. The arrival test measures routine feet in the camera area. Defeats and temporary outings can change those gaps.

## Daily routines

Ordered trips in [Rift City](../../core/city/rift-city.ts) follow their corners in both directions and pause for two seconds at each end. Staggered starts keep crossings moving. A [shuffled routine](../../core/city/destinations.ts) overrides this default after its opening walk. The walker visits alternate sides of their neighbourhood, choosing among three destinations on each side. Each set of three gets a new order after all its stops have been visited. Walkers linger at destinations and sometimes hesitate mid-trip. The clock, walker ID and visit number determine the choices. A crew partner can share the same sequence with a separate set of feet and a slight delay.

Keep the first departure after the opening walk. Check that the last opening point connects to every near stop, every near stop connects to every far stop, and the interval leaves time to rest at a maximum of 55 pixels per second. [Routine tests](routines.test.mjs) check every link, arrival continuity, variety, spontaneous pauses and partner distance.

Room ticks and offline time use the same [position sampler](../../core/city/routines.ts), including future positions for civilian escapes. Rendering, scene recruitment and crowd movement can request current stops. [Social timing](../../core/city/social.ts) pairs nearby visitors with overlapping stops on clear pavement. An encounter, departure or hidden participant ends the exchange immediately. Ordinary visits add no messages or room state.

During a short online interruption, ordinary walks can advance up to 150 ms past the last confirmed tick. Their clock slows until the street catches up. Encounters, detours and witnesses stay on the confirmed timeline. The room hides the ordinary route while a timed escape is outside the viewer's area, including on Red Bridge.

## Activities and companions

[Activities](../../core/city/activities.ts) use the same feet, tick, reactions and hidden IDs as the street sample. The room controls all travel and availability. Each destination can use nearby scenery within a configured radius. The earliest active visitor claims a place until their gesture ends, they leave or an interruption removes their stop. Overflow visitors try another focus or wait. Capacity counts active visitors, not passing traffic. No reservation survives a sample.

To add a visit, give the routine a clear destination, configure its focus and capacity in the spot list and check the route tests. Paired walkers share shuffled choices with staggered departures and separate lanes. Optional dwell ranges allow longer breaks within the existing speed limit. Meeting links list two familiar neighbours and optionally a third visitor. All three require pairwise clearance. Preferences set the number of quiet trips. Keep new links local and put companions first.

In a fresh city watch the Crosswalk pair, then look north towards the station entrance at 10–13 seconds. At Market Row watch the shoppers meet at 7–10 seconds. [Activity tests](activities.test.mjs) exercise interruption, capacity, variety and one simulated hour. [Room tests](../../../tests/activities.test.mjs) check late arrivals and reconnects.

## Personalities and witnesses

[Profiles](../../core/city/personalities.ts) assign every route a stable temperament with eight traits and a small individual variation. Keep route IDs stable. Calling `personality(id)` requires a negative pedestrian ID. Trait values range from zero to one. Crew membership takes precedence over the local profile cycle.

[Witnesses](../../core/city/witnesses.ts) evaluate nearby disturbances in the shared encounter simulation. A shot is audible within 135 pixels or visible within 165. A visible runner can cause one secondary response within 76 pixels. Secondary witnesses cannot pass it on. The room combines bursts within 36 pixels over 200 ms. Each witness commits to one choice and has a 2.2 second cooldown after recovery. New noise can cancel a cautious approach. No timers run in the renderer.

The optional street sample `witnesses` contains current action, emotion, start time, facing and any displaced feet. Absence means relaxed unless an encounter owns the actor. Remove observers from active stops before pairing greetings. Idle crews keep patrol positions, and active encounters always win. Use the existing navigation mask to rejoin moving routes. A hit during a detour starts from the actual feet and can include intermediate return points around an obstruction.

In a fresh square, click empty pavement just left of the player. Compare the mint headphones, the red walker on the crossing and the crew by the market. Check [personality tests](personalities.test.mjs) and compare both cameras with `REVIEW_ONLINE=1 npm run review`.

The [City Director](../city-director/README.md) temporarily supplies live feet instead of routine positions. On interruption, release the visitor before resolving the response. A displaced civilian sprints from those feet and uses the existing walk home after pausing at refuge.

## Encounters

- [City routes](../../core/city/rift-city.ts) have stable negative IDs equal to minus their one-based position in `people`. Single-point entries reserve retired IDs and never appear in the city. Keep route order stable when adding a walker.
- [Encounter rules](../../core/city/encounters.ts) select solo defenders and gang members by route ID. Other walkers flee.
- A hit on a civilian starts a four-second detour. The runner briefly recoils, sprints to open pavement, pauses and returns to the moving route. Both legs must clear the street mask. Clients sample the detour from its start time and destination.
- A defender can respond after 900 ms. The opening pair is 1.1 seconds apart, with 1.85 seconds between later replies. The defender commits to a direction shortly before each release, so a change of direction can dodge a hit. Only the original attacker can take damage.

## Pursuit and escape

[Defenders](../../core/city/pursuit.ts) leave their ordinary patrol after a player hit. Individual speeds and patience vary by route ID. Solo defenders follow for up to 5.5–8.2 seconds within 320 world pixels of the encounter start. Crews follow for up to 13–15.7 seconds within 580 pixels. Helpers start later and stop farther back. Further hits do not reset the clock.

A blocked street or a gap over 230 pixels starts a search. The walker pauses, visits the last sighting and explores nearby open ground for about three to five seconds in total. The player must come back into clear view within 155 pixels to restart pursuit. Reacquisition delays the next reply. Losing the trail, reaching a limit, boarding, leaving or player defeat clears the target. The defender walks back to its moving route and can respond to a new hit on the way. Only obstructed destinations need a planned path. The ordinary patrol resumes at contact without a position jump.

The simulation shares live feet, search start and return status with the renderer. Targets and search destinations remain private. Online player shots use [recent visible feet](../../../server/shot-history.ts) for hit testing. Alerts and final staggers use current feet. Direct headshots follow the [shared critical hit rule](../pistol/README.md#aim-and-critical-hits). Remaining HP follows the existing pedestrian damage and respawn rules.

## Street gangs

The [roster](../../core/city/gangs.ts) groups stable route IDs. The Crosswalk Crew has a pair in Station Square and a visiting rival in The Works. The Foundry Crew walks east of North Walk. Append walking routes to `people`, add their IDs to one roster and give the group a matching [outfit set](../world-map/art/accessories.ts). Paired arrivals begin at 24 world pixels per second, then share a visit schedule.

Each confirmed player hit, including a final hit, alerts available members of the same gang within 96 world pixels of the struck walker's feet. Check proximity at the time of the hit. Helpers cannot relay the alert, switch between players or extend an existing timer. Each helper checks range and sight to the attacker independently. Replies start 250 ms apart in roster order. A confirmed hit costs 5–10 HP depending on distance.

## Neighbourhood walks

After six visits, [crew walks](../../core/city/crew-walks.ts) take over from the first shuffle. Watch the Station Square partners head west at 35 seconds and meet near Market Row around 62 seconds. The industrial pair heads towards the scrapyard at 45 seconds. Visiting crew members use North Walk between Old Town and The Works. Their longer trips run every sixth circuit.

[Territories](../../core/city/territories.ts) uses the roster name and route IDs. Tune home centres, familiarity radius, tension, quiet time, walking duration and visit frequency there. The approach brings members to a common clock. Group size comes from how many routes share a hangout window. Give friends different feet and vary their spacing. Keep each ten-second leg clear and below 500 pixels. End approach, local and optional away routes at the same anchor. Local circuits can run backwards. The away trip replaces every Nth circuit for designated visitors. Test the handoff and all legs with [territory tests](territories.test.mjs).

Room time determines the walk and overlapping stops. The existing greeting, interruption, pursuit, return and respawn rules operate on that same sample. No additional room messages or per-tick route planning are needed. If adding activities, use the existing stops and exclude active or defeated walkers.

## Rival patrols

Two more members approach the south crossing from opposite directions. A Crosswalk visitor patrols near the Foundry. The [rivalry scan](../../core/city/rivalries.ts) checks available crew members every 200 ms. Two walkers from different crews can pair within 88 world pixels on a clear street. Both walkers show the existing alert. Some pass without engaging after 1.35 seconds. Familiarity at the midpoint raises tension gradually near home. Each meeting quiets the participants and the surrounding 132 pixels for 10 to 24 seconds. These limits apply only to rival meetings. Player hits still take priority.

Rivals keep their four-second response window, staggered by 250 ms. They target only each other. Each hit takes 14–27 walker HP based on distance and uses the existing defeat and return cycle. A duel ends early on lost sight, separation or defeat. NPC hits cannot summon reinforcements. A player hit takes priority and cancels both sides of any duel involving the victim or a responding helper.

## Verification

Run the [project checks](../../../AGENTS.md#verify-the-change), including the packaged online test and `REVIEW_ONLINE=1 npm run review`. Check [gang tests](gangs.test.mjs) for proximity and the [packaged check](../../../tests/online.mjs) for attacker and bystander HP. Watch the south crossing without input for ten seconds in a fresh room. Both rivals should flash and show damage while the player stays at 100 HP. See the [rival tests](rivals.test.mjs) for interruptions and lost sight. In Station Square, hit the purple walker with yellow slashes and watch the orange partner join. Run south and break sight around the fountain. Check the [pursuit tests](pursuit.test.mjs) for escape, dodging and the walk home. Compare the mint walker with headphones near the stalls and the red walker with a blue bag on the south crossing. Check the alert, sprint, delayed reply, player health and return to normal walking. The [simulation tests](encounters.test.mjs) cover both responses and the [city tests](../../../tests/city.test.mjs) cover bystanders and late arrivals.
