import { crewWalk } from './crew-walks.ts'
import type { Routine } from './destinations.ts'
import { routines } from './destinations.ts'
import { gangOf } from './gangs.ts'
import { distance } from './navigation.ts'
import type { Point } from './rift-city.ts'
import { people } from './rift-city.ts'
import { approach } from './travel.ts'

export interface Stop {
  at: number
  event?: 'social' | 'visit'
  until: number
  visit?: number
}

// Random access by visit number keeps the room, offline simulation and late
// arrivals in step. No mutable random stream, pathfinding or visit history.
function variety(id: number, visit: number) {
  const n = (visit * 7919 - id * 104_729) % 65_521
  return (n * n) % 65_521
}

function destination(plan: Routine, id: number, visit: number) {
  const choices = visit % 2 ? plan.near : plan.far
  // Walk each side in shuffled groups. Vary the starting point and direction
  // while guaranteeing every destination gets a turn before the next shuffle.
  const turn = Math.floor((visit - 1) / 2)
  const round = Math.floor(turn / choices.length)
  const seed = variety(plan.partner ?? id, 2 * round + (visit % 2))
  const start = round ? seed % choices.length : 0
  const step = seed % 2 ? 1 : choices.length - 1
  return choices[(start + turn * step) % choices.length]
}

function outing(plan: Routine, id: number, origin: Point, ms: number, stops?: Map<number, Stop>) {
  const elapsed = ms - plan.depart
  const visit = Math.floor(elapsed / plan.interval) + 1
  const time = elapsed % plan.interval
  const from = visit === 1 ? origin : destination(plan, id, visit - 1)
  const to = destination(plan, id, visit)
  const seed = variety(plan.partner ?? id, visit)
  const [base, spread] = plan.dwell ?? [1600, 1050]
  const dwell = base + (seed % spread)
  const length = distance(from, to)
  // Leave enough walking time to respect the speed limit, even with a pause.
  const minimum = (1000 * length) / 55
  const duration = Math.max(plan.interval - dwell, minimum)
  if (time >= duration) {
    stops?.set(id, { visit, at: ms - time + duration, until: ms - time + plan.interval })
    return to
  }
  const pause = visit > 1 && seed % 4 === 0 && duration - 1100 > minimum ? 550 + (seed % 550) : 0
  const walking = duration - pause
  const stop = walking * (0.25 + (seed / 65_521) * 0.5)
  if (time >= stop && time < stop + pause) {
    stops?.set(id, { at: ms - time + stop, until: ms - time + stop + pause })
  }
  const progress = (time - Math.min(pause, Math.max(0, time - stop))) / walking
  return approach(from, to, length * progress)
}

// A crossing has ordered corners. Compile both directions once, with a pause
// only at the two ends so nobody stops in the middle of a narrow deck.
function returnTrip(id: number, trip: Point[]) {
  const speed = id === -16 || id === -15 ? 52 : 38 + (-id % 5) * 3
  const path = trip.concat(trip.slice(0, -1).reverse())
  let period = 0
  const legs = path.slice(1).map((to, i) => {
    const from = path[i]
    const start = period
    const arrival = start + (distance(from, to) * 1000) / speed
    period = arrival + (to === trip[0] || to === trip.at(-1) ? 2000 : 0)
    return { from, to, start, arrival, end: period }
  })
  const offset = id === -15 ? 0 : -id * 7000
  return (ms: number, stops?: Map<number, Stop>) => {
    const time = (ms + offset) % period
    const leg = legs.find((l) => time < l.end) ?? legs[0]
    if (time >= leg.arrival) {
      stops?.set(id, {
        at: ms - time + leg.arrival,
        until: ms - time + leg.end,
        visit: Math.floor((ms + offset) / period) * 2 + (leg.to === trip[0] ? 2 : 1),
      })
      return leg.to
    }
    return approach(leg.from, leg.to, ((time - leg.start) * speed) / 1000)
  }
}

const routes = people.map((trip, i) => {
  const id = -i - 1
  const plan = routines.get(id)
  if (!plan && trip.length > 1) {
    return returnTrip(id, trip)
  }
  const speed = gangOf(id) ? 24 : 28 + (i % 5) * 7
  const lengths = trip.slice(1).map((p, j) => distance(trip[j], p))
  const length = lengths.reduce((sum, n) => sum + n, 0)
  const origin = trip.at(-1) ?? trip[0]
  // Finish the first shuffle before meeting the rest of the crew.
  const handoff = plan ? plan.depart + 6 * plan.interval : 0
  const walk = plan && gangOf(id) ? crewWalk(id, handoff, destination(plan, id, 6)) : undefined
  return (ms: number, stops?: Map<number, Stop>) => {
    if (plan && ms >= plan.depart) {
      if (walk && ms >= handoff) {
        return walk(ms, stops)
      }
      return outing(plan, id, origin, ms, stops)
    }
    let along = (ms / 1000) * speed
    for (const [j, segment] of lengths.entries()) {
      if (along < segment) {
        return approach(trip[j], trip[j + 1], along)
      }
      along -= segment
    }
    if (trip.length === 1) {
      return origin
    }
    stops?.set(id, { at: (length * 1000) / speed, until: plan?.depart ?? Number.POSITIVE_INFINITY })
    return origin
  }
})

export function routinePosition(id: number, ms: number, stops?: Map<number, Stop>) {
  return routes[-id - 1](ms, stops)
}
