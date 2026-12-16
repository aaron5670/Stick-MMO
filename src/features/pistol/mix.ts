import type { Shot } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'

// Preview reference distances in world pixels. Interpolate level in dB.
const profile = [
  { distance: 0, db: 0, cutoff: 18_000, echo: 1 },
  { distance: 48, db: -4, cutoff: 12_500, echo: 1.12 },
  { distance: 132, db: -11, cutoff: 4700, echo: 1.62 },
  { distance: 240, db: -20, cutoff: 1950, echo: 2.45 },
  { distance: 320, db: -40, cutoff: 1200, echo: 2.45 },
]

export function shotMix(dx: number, dy: number) {
  const d = Math.hypot(dx, dy)
  const index = profile.findIndex((point) => d < point.distance)
  if (index < 0) {
    return
  }
  const a = profile[index - 1]
  const b = profile[index]
  const t = (d - a.distance) / (b.distance - a.distance)
  const blend = (from: number, to: number) => from + t * (to - from)
  return {
    gain: 10 ** (blend(a.db, b.db) / 20),
    cutoff: blend(a.cutoff, b.cutoff),
    echo: blend(a.echo, b.echo),
    pan: (0.6 * dx) / Math.max(60, d),
  }
}

type Mix = NonNullable<ReturnType<typeof shotMix>>

// Both simulations retain the same shot objects for the lifetime of the smoke.
// Consume each launch once, even when the audio context is still locked.
export function streetShots(play: (mix: Mix, orb?: true) => void) {
  const heard = new WeakSet<Shot>()
  return (view: StreetFrame, listener: Point, crowd: Point[]) => {
    for (const [id, shot] of view.shots ?? []) {
      const age = view.tick * tickMs - shot.at
      if (id === view.id || age < 0 || age > 3 * tickMs || heard.has(shot)) {
        continue
      }
      heard.add(shot)
      const player = view.nearby.get(id)
      const [x, y] = player ? [player[1], player[2]] : (crowd[-id - 1] ?? shot.from)
      const mix = shotMix(x - listener[0], y - listener[1])
      if (mix) {
        play(mix, shot.orb)
      }
    }
  }
}
