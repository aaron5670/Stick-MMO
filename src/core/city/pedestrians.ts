import { distance } from './navigation.ts'
import type { Shot } from './pistol.ts'
import { flight } from './pistol.ts'
import type { Point } from './rift-city.ts'
import { people } from './rift-city.ts'
import type { Stop } from './routines.ts'
import { routinePosition as routePosition } from './routines.ts'
import { approach } from './travel.ts'

export interface Reaction {
  // Zero while travelling, otherwise the shared greeting stop deadline.
  ambientUntil?: number
  angle?: number
  at: number
  escape?: Point
  feet?: Point
  id: number
  returning?: boolean
  searchAt?: number
}

// Fleeing civilians use a timed detour. Defenders supply live feet while
// pursuing, searching and walking back to their moving patrol.
export const returnMs = 4000
export const sprintMs = 950
export { routinePosition as routePosition } from './routines.ts'

export function escapeFeet(start: Point, refuge: Point, age: number) {
  return approach(start, refuge, distance(start, refuge) * Math.max(0, (age - 150) / (sprintMs - 150)))
}

function detour(ms: number, id: number, at: number, refuge: Point) {
  const age = ms - at
  if (age <= sprintMs) {
    return escapeFeet(routePosition(id, at), refuge, age)
  }
  const end = routePosition(id, at + returnMs)
  return approach(refuge, end, distance(refuge, end) * Math.max(0, (age - 1500) / (returnMs - 1500)))
}

export function pedestrianPositions(ms: number, reactions?: Reaction[], stops?: Map<number, Stop>) {
  stops?.clear()
  const positions = people.map((_, i) => routePosition(-i - 1, ms, stops))
  for (const { id, at, feet, ambientUntil, escape: refuge } of reactions ?? []) {
    stops?.delete(id)
    if (ambientUntil && ms < ambientUntil) {
      stops?.set(id, { at, until: ambientUntil })
    }
    if (feet) {
      positions[-id - 1] = feet
    } else if (refuge && ms >= at && ms < at + returnMs) {
      positions[-id - 1] = detour(ms, id, at, refuge)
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
    const remaining = (health.get(id) ?? 108) - 27
    health.set(id, remaining)
    shot.remainingHp = remaining
    if (!remaining) {
      defeated.set(id, shot.at)
    }
  }
  return { apply, down, defeated }
}
