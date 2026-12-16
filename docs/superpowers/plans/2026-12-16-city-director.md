# City Director Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give solo and multiplayer visitors occasional shared discoveries.

**Architecture:** Inject one director into each simulation. Its only visible output is pedestrian movement and stops.

**Tech Stack:** Node 24, TypeScript, Colyseus, Phaser and Playwright.

**Spec:** [Design](../specs/2026-12-16-city-director-design.md)

## Global Constraints

Local assets, English, no added packages, isolated Phase 6 worktree. Keep gameplay authority in the room online.

## Review Focus

- An unavailable walker during preparation cancels a pair.
- A hit starts at the current feet.
- A distant routine stays hidden.
- A reconnect sees the current group.
- A blocked return takes a walkable path.

### Task 1 — Shared scheduler

- [ ] Exercise seed replay, cancellations, cooldowns, separation and bounded returns in src/features/city-director/director.test.mjs with node --test.
- [ ] Build definitions.ts, lifecycle.ts and index.ts in that folder. Expose cityDirector(options) with step and release. Run 36,000 ticks on the city mask.

### Task 2 — Simulation and visibility

- [ ] Test live handoff, late joins, hidden routes and rejoining in tests/city.test.mjs.
- [ ] Wire server/city.ts and src/app/game-scene.ts through the pedestrian adapter and core encounters. Pass current stops through core pedestrians for existing greetings.
- [ ] Document ownership. Run npm run fix then npm run check and both browser and online suites.

### Task 3 — Replay

- [ ] Adapt scripts/review.mjs to replay two seeded scenes. Repeat checks and inspect desktop and emulated mobile pairs against ba3e8fe.
