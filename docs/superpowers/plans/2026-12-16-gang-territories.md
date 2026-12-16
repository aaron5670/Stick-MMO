# Gang Territories Implementation Plan

**Goal** Give the two crews recognisable home routines and occasional, local disagreements.

**Architecture** Extend the shared random-access routine sampler. Staggered rendezvous preserve late joins and allow different companions without streaming steering updates. Live followers would need extra state and pathfinding. The room and standalone adapter already own encounter interruptions.

**Stack** Node 24, TypeScript, Phaser 4, Colyseus, npm. Use the Phase 9 brief and the pedestrian guide. Keep civilians, controls, health, visuals and protocol unchanged.

## Review focus

Check the sixth-stop handoff, bridge edges, partner spacing, interruption during observation and late arrivals during cooldown.

- [ ] In src/features/pedestrians/territories.test.mjs sample every roster member across multiple trips. Check street clearance, continuity, home bias, solo time and reunions. Add src/core/city/territories.ts for home areas and destinations and crew-walks.ts for route sampling from routines.ts. Keep the existing 55 px/s cap and Stop contract.
- [ ] Exercise visible and blocked meetings, withdrawal, local quiet time and player priority. Extend rivalries.ts and encounters.ts using existing reactions and the 200 ms scan. Run node --test src/features/pedestrians/*.test.mjs.
- [ ] Document tuning in the pedestrian guide. Extend scripts/review.mjs to watch Station Square and The Works. Run npm run fix, inspect changes, run npm run check, npm run test:browser, npm run test:online and REVIEW_ONLINE=1 npm run review against ba3e8fe. Inspect stills and both device pairs.
