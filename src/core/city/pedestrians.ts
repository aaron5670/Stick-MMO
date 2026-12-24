import { distance } from './navigation.ts'
import type { Shot } from './pistol.ts'
import { flight, resolveDamage } from './pistol.ts'
import type { Point } from './rift-city.ts'
import { people } from './rift-city.ts'
import type { Stop } from './routines.ts'
import { routinePosition as routePosition } from './routines.ts'
import { approach } from './travel.ts'

// Only the cue travels in snapshots. Copy and acting stay in the street renderer.
export type StreetLine =
  | 'bet'
  | 'hoop'
  | 'ref'
  | 'hello'
  | 'wallet'
  | 'tip'
  | 'helmets'
  | 'drinks'
  | 'watch'
  | 'pawn'
  | 'time'
  | 'vows'
  | 'bribe'
  | 'blind'
  | 'rent'
  | 'chair'
  | 'flamingo'

export interface Reaction {
  // Zero while travelling, otherwise the shared stop deadline.
  ambientTalk?: boolean
  ambientUntil?: number
  angle?: number
  at: number
  escape?: Point
  feet?: Point
  id: number
  line?: StreetLine
  returning?: boolean
  searchAt?: number
  start?: Point
  via?: Point[]
}

// Fleeing civilians use a timed detour. Defenders supply live feet while
// pursuing, searching and walking back to their moving patrol.
export const returnMs = 4000
export const sprintMs = 950
export { routinePosition as routePosition } from './routines.ts'

export function escapeFeet(start: Point, refuge: Point, age: number) {
  return approach(start, refuge, distance(start, refuge) * Math.max(0, (age - 150) / (sprintMs - 150)))
}

function detour(ms: number, row: Reaction, refuge: Point) {
  const { id, at, start = routePosition(id, at), via } = row
  const age = ms - at
  if (age <= sprintMs) {
    return escapeFeet(start, refuge, age)
  }
  const end = routePosition(id, at + returnMs)
  const progress = Math.max(0, (age - 1500) / (returnMs - 1500))
  if (!via?.length) {
    return approach(refuge, end, distance(refuge, end) * progress)
  }
  let remaining = via.reduce((sum, p, i) => sum + distance(via[i - 1] ?? refuge, p), 0) * progress
  let from = refuge
  for (const point of via) {
    const length = distance(from, point)
    if (remaining < length) {
      return approach(from, point, remaining)
    }
    remaining -= length
    from = point
  }
  return end
}

export function pedestrianPositions(
  ms: number,
  reactions?: Reaction[],
  stops?: Map<number, Stop>,
  routineMs = ms
) {
  stops?.clear()
  const positions = people.map((_, i) => routePosition(-i - 1, routineMs, stops))
  for (const row of reactions ?? []) {
    const { id, at, feet, ambientUntil, escape: refuge } = row
    stops?.delete(id)
    if (ambientUntil && ms < ambientUntil) {
      stops?.set(id, { at, until: ambientUntil, event: row.ambientTalk ? 'social' : 'visit' })
    }
    if (feet) {
      positions[-id - 1] = feet
    } else if (refuge && ms >= at && ms < at + returnMs) {
      positions[-id - 1] = detour(ms, row, refuge)
    } else if (routineMs !== ms) {
      positions[-id - 1] = routePosition(id, ms)
    }
  }
  return positions
}

export function* walkers(positions: Point[], down: number[] = []): Generator<[number, Point]> {
  for (const [i, position] of positions.entries()) {
    const id = -i - 1
    if (people[i].length > 1 && !down.includes(id)) {
      yield [id, position]
    }
  }
}

export function pedestrianHealth() {
  const health = new Map<number, number>()
  const defeated = new Map<number, number>()

  function down(now: number) {
    const ids: number[] = []
    for (const [id, at] of defeated) {
      if (now >= at + 3000) {
        defeated.delete(id)
        health.delete(id)
      } else if (now >= at + flight + 120) {
        ids.push(id)
      }
    }
    return ids
  }

  function apply(shot: Shot) {
    const id = shot.hit
    if (!id || id >= 0 || defeated.has(id) || people[-id - 1].length === 1) {
      return
    }
    const remaining = Math.max(0, (health.get(id) ?? 108) - resolveDamage(shot, 'walker'))
    health.set(id, remaining)
    shot.remainingHp = remaining
    if (!remaining) {
      defeated.set(id, shot.at)
    }
  }
  return { apply, down, defeated }
}
