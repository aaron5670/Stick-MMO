# Civilian reactions implementation plan

**Goal** Give one incident several locally believable outcomes.
**Architecture** Extend the shared pedestrian encounter owner and existing street snapshots.
**Tech stack** Node 24, TypeScript, Colyseus, Phaser and npm.
**Spec** [Witnesses](../specs/2026-12-16-witnesses-design.md)

## Global constraints

English only. No new dependencies, persistent history, new message types or changes to crew rules.

## Review focus

Blocked paths, repeated noise, interrupted greetings, mid-flight hits and late arrivals.

## Tasks

- [ ] In src/features/pedestrians/personalities.test.mjs check variation and staggered reactions. Run node --test on that file before implementing personality(id) in src/core/city/personalities.ts.
- [ ] Check occlusion, recovery, propagation and interruptions. Add witnesses() in src/core/city/witnesses.ts and wire encounters.ts to current feet. Verify with npm test.
- [ ] Check shared snapshots in tests/city.test.mjs. Carry optional witnesses through protocol.ts, server/city.ts, the offline adapter, frames.ts and illustration.ts. Check greeting interruption and rejoining.
- [ ] Document tuning and adapt scripts/review.mjs and tests/online.mjs for the square. Run fix, check, browser, online and review against ba3e8fe. Inspect recordings.
