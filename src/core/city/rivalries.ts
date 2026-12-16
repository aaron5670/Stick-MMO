import { gangMembers, gangOf } from './gangs.ts'
import { distance } from './navigation.ts'
import { routePosition } from './pedestrians.ts'
import type { Point } from './rift-city.ts'

const noticeRadius = 88
const scanMs = 200
const cooldownMs = 10_000

// Each simulation samples only idle crew members. Reserve both participants
// together so a third walker can't join or restart a fight on the same pass.
export function rivalries() {
  const ready = new Map<number, number>()
  let nextScan = 0

  return function scan(
    ms: number,
    available: (id: number) => boolean,
    clear: (a: Point, b: Point) => boolean,
    start: (first: number, second: number) => void
  ) {
    if (ms < nextScan) {
      return
    }
    nextScan = ms + scanMs
    const waiting: [number, Point][] = []
    for (const id of gangMembers()) {
      if (!available(id) || ms < (ready.get(id) ?? 0)) {
        continue
      }
      const feet = routePosition(id, ms)
      const index = waiting.findIndex(
        ([candidate, point]) =>
          gangOf(candidate) !== gangOf(id) && distance(feet, point) <= noticeRadius && clear(feet, point)
      )
      if (index < 0) {
        waiting.push([id, feet])
        continue
      }
      const [[other]] = waiting.splice(index, 1)
      ready.set(id, ms + cooldownMs)
      ready.set(other, ms + cooldownMs)
      start(other, id)
    }
  }
}
