import { gangOf } from './gangs.ts'
import { distance } from './navigation.ts'
import type { Point } from './rift-city.ts'
import { territories } from './territories.ts'
import { approach } from './travel.ts'

const windowMs = 10_000

export function crewWalk(id: number, handoff: number, origin: Point) {
  const gang = gangOf(id)
  if (!gang) {
    return
  }
  const district = territories[gang.name]
  const walk = district.walks[id]
  if (!walk) {
    return
  }
  // Meet on a common clock without cutting the opening visit short.
  const start = Math.ceil((handoff - windowMs / 2) / windowMs) * windowMs + windowMs / 2
  const { local, away, approach: arrival } = walk
  const homeSlots = local.length * (district.visitEvery - 1)
  const cycle = homeSlots + (away?.length ?? local.length)
  function stop(index: number): Point {
    if (index < 0) {
      return origin
    }
    if (index < arrival.length) {
      return arrival[index]
    }
    const slot = (index - arrival.length) % cycle
    if (away && slot >= homeSlots) {
      return away[slot - homeSlots]
    }
    const leg = slot % local.length
    // Count whole circuits. The away walk can have more legs than a home walk.
    const trips = Math.floor((index - arrival.length) / cycle)
    const round = trips * district.visitEvery + Math.floor(slot / local.length)
    // Sometimes take the same circuit in reverse, meeting at the same anchor.
    const reverse = ((round * 7919) % 65_521) % 3 === 1
    return local[reverse ? (2 * local.length - 2 - leg) % local.length : leg]
  }
  return (ms: number, stops?: Map<number, { at: number; until: number }>) => {
    if (ms < start) {
      return origin
    }
    const index = Math.floor((ms - start) / windowMs)
    const at = start + index * windowMs
    const from = stop(index - 1)
    const to = stop(index)
    const length = distance(from, to)
    const seed = ((index + 1) * 7919 - id * 104_729) % 65_521
    const delay = seed % 320
    const duration = Math.max((length * 1000) / 55, district.walkingMs + (seed % 480))
    const elapsed = ms - at - delay
    if (elapsed >= duration) {
      stops?.set(id, { at: at + delay + duration, until: at + windowMs })
      return to
    }
    return approach(from, to, (length * Math.max(0, elapsed)) / duration)
  }
}

// Familiarity fades away from the hangouts. Crossing a district edge
// changes neither walkability nor a peaceful player's standing.
export function familiarity(id: number, feet: Point) {
  const gang = gangOf(id)
  if (!gang) {
    return 0
  }
  const { home, radius } = territories[gang.name]
  return home.reduce((best, p) => Math.max(best, 1 - distance(p, feet) / radius), 0)
}
