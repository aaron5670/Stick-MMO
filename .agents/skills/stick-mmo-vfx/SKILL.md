---
name: stick-mmo-vfx
description: Design, implement or review distinct PixelFX-style weapon effects for Stick MMO. Use for character poses, muzzle flashes, trails, impacts, smoke, lighting and multiplayer visual feedback in Rift City.
---

# Stick MMO weapon effects

Follow [AGENTS.md](../../../AGENTS.md) for action selection, ownership and verification. Keep research read-only. For visual work, preserve the requested gameplay, existing stick figures and city art. Check which game events actually exist before designing an integration.

## Give each weapon its own visual identity

Find the closest existing effect in the game and compare at normal play size. Write one sentence describing how the new effect reads from release to fade. Record the decisions with the owning feature so the next weapon has something concrete to compare against.

| Design choice | What to specify per weapon |
| --- | --- |
| Silhouette | The shape visible on the first bright frame and the character pose that sells it |
| Rhythm | Anticipation, release, brief holds, recovery and fade relative to game events |
| Travel | Head shape, trail width, breaks, taper and how the trail ends at contact |
| Contact | Different cues for confirmed hit, scenery, shield and miss where supported |
| Aftermath | Smoke curl, sparks, falling fragments, echoes or a clean cut to silence |
| Light and cost | Color ramp, glow radius, overlap limits and the detail to drop first under load |

Share drawing and playback code. Vary shape and timing as well as color. Compare unlabeled clips in grayscale, including a crowded scene. If they look interchangeable, change the silhouette or motion. Keep the defining cue when reducing detail.

Example directions for fictional game effects, independent of gameplay balance:

- **Ember** opens with an uneven white star, draws a broken gold streak, then leaves one curling gray wisp. A confirmed hit splinters into short amber rays.
- **Prism** opens with two offset diamonds, leaves a thin segmented line and closes with a shrinking geometric ring. The line disappears cleanly between pulses.
- **Tide** starts with a swelling crescent. A string of bubbles contracts toward the leading edge and a low ripple spreads from contact.

## Study and preview PixelFX

Use the [gallery](https://patch-gg.github.io/pixelfx/) to compare motion and the [catalog](https://github.com/patch-gg/pixelfx/blob/main/docs/CATALOG.md) to find components. For original effects, consult [authoring](https://github.com/patch-gg/pixelfx/blob/main/docs/AUTHORING.md) and the local PixelFX skill when available. The skill and the renderer are separate. Check for an existing [PixelFX checkout](https://github.com/patch-gg/pixelfx) with `tools/render.mjs`. Keep tool paths out of game imports.

For an authorized preview, set `OUT` to an absolute directory under this repo's `tmp/` and run these commands from the PixelFX checkout. Substitute the current effect IDs as needed.

```sh
node tools/list.mjs tracer
node tools/render.mjs moves/pistol-shots --all --sheet --out "$OUT"
node tools/act.mjs moves/pistol-shots --zoom 1 --out "$OUT/acted.png"
node tools/check.mjs moves/pistol-shots projectiles/muzzle-pistol projectiles/bullet-tracer impacts/hit-spark
```

Inspect the consecutive frames, acted strip and playback. Compare at full speed and quarter speed. Check warnings even when the tool passes. Use a fixed seed and step for comparisons, then test other seeds for clipping. Refine the weakest frame and replay the whole sequence.

### Reference case

[The pistol demo](https://github.com/patch-gg/pixelfx/blob/5294518ce7c72e48b6100a744596e0acf57f2826/src/fx/moves/pistol-shots.js) chains a two-frame flash, sparks, bouncing casing and smoke with a moving tracer and a separate hit spark. The stock performance adds pose changes, target flash, stagger, shake and recovery.

- The effects-only sheet has 79 frames at 30 fps, 378 × 76 each, pivot (111, 72), four columns and one unused cell. Use the metadata frame count. The acted preview includes extra time for poses and hit holds.
- The demo uses a fixed target 180 pixels to the right. The sample anchor at x = 160 places it outside a 320-pixel frame. Measure bounds on both sides when mirroring. The gallery and CLI can composite edge light differently, so compare like exports.
- The tested move mirrors horizontally but ignores the parent angle. Rotate the individual directional elements. Keep rising smoke, falling debris and ground light aligned with the world. Read `actTiming(mod)` for timing data. The demo's fixed choreography is only a visual reference.

## Fit Rift City

- **Pose and depth.** [The figure painter](../../../src/features/world-map/illustration.ts) positions characters by their feet and mirrors them while walking. Derive a visible hand anchor from the current pose and facing. Attach the release flash there, then let existing trails and debris stay in world space. Keep walking, selection rings and overhead markers legible. Respect scenery depth and avoid duplicating effects on the obscured-player silhouette. Use the stick figure's own mask for body flashes.
- **Pixel grid.** [Phaser Canvas](../../../src/main.ts) uses [variable camera zoom](../../../src/features/world-map/viewport.ts). Start with one art pixel per world unit. Use nearest filtering on effect textures, preserve the pivot and snap the final rendered anchor consistently with the character. Keep simulation coordinates precise. Check for shimmer during fractional zoom and movement.
- **Color and light.** Keep sharp stepped colors, a brief white core and translucent smoke. Test over pavement `#f2d5be` and asphalt `#45414a`. Preserve a darker edge on bright ground. Use normal alpha for color and a separate additive pass for live light. A transparent sheet already contains glow. Avoid adding it twice.
- **Playback.** Prefer cached local frames for repeated bursts and live drawing for paths that change. For live PixelFX, use seconds, advance each instance once per effect step, clear each shared buffer once per redraw and draw back and front layers around the actor. Retire completed effects, stop loops and release resources on scene shutdown. Profile simultaneous bursts, cull offscreen work and reduce secondary particles before the primary cue. Preserve [offline packaging](../../../scripts/standalone.mjs) and applicable [notices](https://github.com/patch-gg/pixelfx/blob/main/NOTICE.md).
- **Multiplayer.** Check [the protocol](../../../src/core/protocol.ts) and [interpolated movement](../../../src/features/multiplayer/frames.ts). The original 20 Hz movement stream coalesces commands. One-shot events can be lost there. For networked effects, use authoritative outcomes and deduplicate local and echoed events by ID. Align remote cues with the displayed timeline. A seed can reproduce variation locally. Keep cosmetic hit holds and shake local so input, movement and the server continue. Flag missing event support before expanding scope.

## Prove the result

Follow the repository checks linked above. Adapt the review route to show the closest comparison effect alongside the new one. Check stationary and moving poses, supported directions, near and far contacts, misses, occlusion, camera edges, overlapping effects and cleanup after interruption. For multiplayer work, verify both clients see each event once, including during delayed delivery and reconnect. Report what was measured, what differs visually and which devices or network conditions remain untested.
