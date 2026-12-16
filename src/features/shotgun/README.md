# Shotgun

A silver and red pickup floats at one of ten [street spots](../../core/city/shotgun.ts). Walking within 16 pixels replaces the current weapon and moves the pickup elsewhere. Passengers and current owners leave it in place. Defeat restores the pistol.

Mouse, Space and touch share a 900 ms recovery. Each blast fans out along five paths up to 120 world pixels. Scenery blocks each path independently. A character takes one hit per blast, up to 40 HP for players or 54 HP for walkers through 40 pixels, scaling down to half at 120. The room sends one release with four extra endpoints and any additional victims in `splash`.

A broad crimson flash opens into five short streaks, then smoke rolls up and a red shell tumbles away. Confirmed hits use the shared impact and damage effects. Reduced motion keeps a small flash and skips the smoke. The shared [pickup view](../../core/weapon-view.ts) uses a 15 fps loop and a bright collection ring.

PixelFX sheets include an original pickup and adaptations of pickups/collect-burst and projectiles/muzzle-shotgun under the [MIT notice](../pistol/LICENSE). The fan plays 36 frames over 720 ms with baked light. The original stereo samples pair a rising chord with a bass punch, street reflections and a delayed double clack.

Run the [project checks](../../../AGENTS.md#verify-the-change) and packaged online test. Use `REVIEW_SHOTGUN=1 npm run review` for the seeded Station Square comparison.
