import { routines } from './destinations.ts'
import { gangOf } from './gangs.ts'
import { personality } from './personalities.ts'
import type { Point } from './rift-city.ts'
import type { Stop } from './routines.ts'

type Clear = (a: Point, b: Point) => boolean
interface Exchange {
  facing: number
  kind: 'talk' | 'acknowledge'
  reply: boolean
  turn: number
}

// Bounded neighbourhood links, friends first. The last seat is optional.
// A visitor on a different itinerary can happen to arrive during the exchange.
const meetings = [
  [-30, -31, -8],
  [-32, -33, -4],
  [-23, -24],
  [-25, -26],
  [-1, -2],
  [-9, -10],
  [-11, -10],
  [-11, -13],
  [-18, -22],
  [-21, -20],
  [-14, -15],
  [-1, -3],
  [-1, -4],
] as const

function neighbours(a: Point, b: Point, clear: Clear) {
  const dx = Math.abs(b[0] - a[0])
  return dx >= 20 && dx <= 58 && Math.abs(a[1] - b[1]) <= 32 && clear(a, b)
}

// Keep shared schedules deterministic for late arrivals.
interface Preferences {
  companion?: number
  quietVisits: number
}
function preferences(id: number): Preferences {
  return {
    quietVisits: Math.round(2 * (1 - personality(id).sociability)),
    companion: routines.get(id)?.partner,
  }
}

function schedule(first: Stop, second: Stop, id: number, other: number) {
  const at = Math.max(first.at, second.at)
  const overlap = Math.min(first.until, second.until) - at
  const gang = gangOf(id)
  const crew = gang && gangOf(other)
  if (!at || overlap < 900 || (crew && gang !== crew)) {
    return
  }
  const visit = first.visit ?? second.visit ?? 0
  // Leave a quiet trip between long conversations. Short encounters get
  // only a nod, and sometimes both visitors simply keep to themselves.
  const familiar = preferences(other).companion === id
  if (!visit && familiar && !crew) {
    return
  }
  const cadence = 1 + Math.max(preferences(id).quietVisits, preferences(other).quietVisits)
  if (visit && (visit - 1) % cadence !== 0) {
    return
  }
  const brief = overlap < (crew ? 2150 : 1450) || (visit > 1 && (visit - id) % (familiar ? 7 : 3) === 0)
  const length = Math.min(overlap, brief ? 860 : 2900)
  return { at, brief, beat: length / (length > 2700 && familiar && !crew ? 3 : 2) }
}

export function greetings(
  ms: number,
  positions: Point[],
  stops: Map<number, Stop>,
  clear: Clear,
  down: number[] = []
) {
  const result = new Map<number, Exchange>()
  const free = (id: number) => !(down.includes(id) || result.has(id)) && stops.has(id)
  const feet = (id: number) => positions[-id - 1]
  function canJoin(guest: number, a: number, b: number, plan: { at: number; beat: number; brief: boolean }) {
    const third = stops.get(guest)
    const end = plan.at + 3 * plan.beat
    return (
      !plan.brief &&
      free(guest) &&
      third &&
      !third.event &&
      third.at <= plan.at + plan.beat &&
      third.until >= end &&
      [a, b].every((id) => (stops.get(id)?.until ?? 0) >= end && neighbours(feet(id), feet(guest), clear))
    )
  }
  eventTurns(ms, stops, clear, result, feet, free)
  for (const [a, b, guest] of meetings) {
    const first = stops.get(a)
    const second = stops.get(b)
    if (first?.event || second?.event || !(first && second && free(a) && free(b))) {
      continue
    }
    const plan = schedule(first, second, a, b)
    if (!(plan && neighbours(feet(a), feet(b), clear))) {
      continue
    }
    const elapsed = (ms - plan.at) / plan.beat
    if (elapsed < 0 || elapsed >= 3) {
      continue
    }
    const [lead, reply] = first.at <= second.at ? [a, b] : [b, a]
    const group: number[] = [lead, reply]
    if (guest && elapsed >= 1 && canJoin(guest, a, b, plan)) {
      group.push(guest)
    }
    if (elapsed >= group.length) {
      continue
    }
    takeTurns(result, group, elapsed, plan.brief, feet)
  }
  return result
}

function takeTurns(
  result: Map<number, Exchange>,
  group: number[],
  elapsed: number,
  brief: boolean,
  feet: (id: number) => Point
) {
  const speaker = group[Math.floor(elapsed)]
  for (const [index, id] of group.entries()) {
    const target = id === speaker ? group[(index + 1) % group.length] : speaker
    result.set(id, {
      kind: brief ? 'acknowledge' : 'talk',
      facing: Math.sign(feet(target)[0] - feet(id)[0]),
      turn: elapsed - index,
      reply: index !== 0,
    })
  }
}

function eventTurns(
  ms: number,
  stops: Map<number, Stop>,
  clear: Clear,
  result: Map<number, Exchange>,
  feet: (id: number) => Point,
  free: (id: number) => boolean
) {
  // The director synchronizes arrivals. Use the same turn clock for its small groups.
  const visitors = [...stops].filter(([, stop]) => stop.event === 'social')
  for (const [id, stop] of visitors) {
    if (!free(id)) {
      continue
    }
    const group = [id]
    for (const [other, candidate] of visitors) {
      if (
        other !== id &&
        free(other) &&
        candidate.at === stop.at &&
        group.every((member) => neighbours(feet(member), feet(other), clear))
      ) {
        group.push(other)
      }
    }
    const elapsed = (ms - stop.at) / Math.min(1400, (stop.until - stop.at) / group.length)
    if (group.length > 1 && elapsed >= 0 && elapsed < group.length) {
      takeTurns(result, group, elapsed, false, feet)
    }
  }
}
