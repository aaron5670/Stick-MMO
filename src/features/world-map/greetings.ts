import { gangOf } from '../../core/city/gangs.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Stop } from '../../core/city/routines.ts'

export interface Greeting {
  facing: number
  reply: boolean
  turn: number
}

function neighbours(a: Point, b: Point) {
  const dx = Math.abs(b[0] - a[0])
  return dx >= 20 && dx <= 58 && Math.abs(a[1] - b[1]) <= 26
}

function exchange(ms: number, first: Stop, second: Stop, id: number, other: number): number | undefined {
  const start = Math.max(first.at, second.at)
  const length = Math.min(2900, Math.min(first.until, second.until) - start)
  const elapsed = ms - start
  if (!start || length < 1450 || elapsed < 0 || elapsed >= length) {
    return
  }
  // Partners travel together, so save their exchanges for longer stops.
  const gang = gangOf(id)
  const partner = gangOf(other)
  if (gang && partner && (gang !== partner || length < 2150)) {
    return
  }
  return (elapsed * 2) / length
}

// Match only overlapping visits. No timer survives an interruption or needs
// to be replayed when another player enters the square.
export function greetings(
  ms: number,
  positions: Point[],
  stops: Map<number, Stop>,
  clear: (a: Point, b: Point) => boolean,
  down: number[] = []
) {
  const pairs = new Map<number, Greeting>()
  for (const id of down) {
    stops.delete(id)
  }
  for (const [id, first] of stops) {
    if (pairs.has(id)) {
      continue
    }
    const a = positions[-id - 1]
    for (const [other, second] of stops) {
      if (other >= id || pairs.has(other)) {
        continue
      }
      const b = positions[-other - 1]
      const turn = exchange(ms, first, second, id, other)
      if (turn === undefined || !neighbours(a, b) || !clear(a, b)) {
        continue
      }
      const facing = Math.sign(b[0] - a[0])
      const reply = first.at > second.at
      pairs.set(id, { facing, reply, turn: turn - Number(reply) })
      pairs.set(other, { facing: -facing, reply: !reply, turn: turn - Number(!reply) })
      break
    }
  }
  return pairs
}
