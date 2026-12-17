import type { Point } from '../src/core/city/rift-city.ts'
import { tickMs } from '../src/core/protocol.ts'

// One shared window covers the 100–150 ms playback delay plus delivery jitter.
// Only the room writes positions. The caller still filters for live targets.
const windowTicks = 250 / tickMs

export function shotHistory() {
  const frames = new Map<number, Map<number, Point>>()

  function record(tick: number, targets: Iterable<[number, Point]>) {
    frames.set(tick, new Map(targets))
    frames.delete(tick - windowTicks)
  }

  function sample(id: number, current: Point, viewTick?: number): Point {
    if (viewTick === undefined) {
      return current
    }
    const tick = Math.floor(viewTick)
    const a = frames.get(tick)?.get(id)
    const b = frames.get(tick + 1)?.get(id) ?? current
    if (!a) {
      return current
    }
    const t = viewTick - tick
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
  }
  return { record, sample }
}
