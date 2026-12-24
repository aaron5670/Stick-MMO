# Feature placement

Apply the [Rift City theme guide](../../docs/theme.md) to every feature. When planning player-facing work, pick a target for the satire and a detail that sells the joke in play. Check it at gameplay size.

Run `npm run context` to list features. For an existing feature, read its guide with `npm run context -- multiplayer` or substitute its folder name.

- **Build new feature** — Give independent behavior a folder under `src/features/` containing `index.ts`, a README and focused tests. Link its README in [AGENTS.md](../../AGENTS.md).
- **Edit feature** — Keep the implementation and its tests in the owning folder. Import other features only through their public entries from [the app](../app).
- **Delete feature** — Remove only the requested behavior and its exclusive callers, files and guide links.

Keep shared contracts in [core](../core), server code in [server](../../server) and cross-feature tests in [tests](../../tests). Use explicit `.ts` imports for Node. See [architecture](../../ARCHITECTURE.md).
