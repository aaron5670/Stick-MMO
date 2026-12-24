import { distance } from '../../core/city/navigation.ts'
import { routePosition } from '../../core/city/pedestrians.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Travel } from '../../core/city/travel.ts'
import { approach } from '../../core/city/travel.ts'
import type { CityEvent } from './definitions.ts'

type Streets = Pick<Travel['nav'], 'clear' | 'route'>
interface Visitor {
  depart: number
  feet: Point
  id: number
  path: Point[]
  slot: number
}

// Try local corners before falling back to the full street planner.
const corners: Point[] = [
  [604, 565],
  [580, 621],
  [616, 455],
  [514, 610],
  [442, 566],
  [722, 620],
  [3022, 635],
  [3040, 570],
  [2982, 568],
  [3090, 568],
  [394, 469],
  [628, 500],
  [505, 2360],
  [3180, 620],
  [606, 452],
  [411, 459],
  [409, 570],
  [785, 645],
  [1260, 645],
  [785, 1020],
  [1260, 1020],
  [536, 2360],
  [631, 2360],
  [798, 632],
  [2982, 710],
  [2995, 974],
  [3498, 975],
  [3498, 646],
  [3448, 2015],
  [3458, 2185],
  [3140, 2010],
  [3140, 2200],
]
function detour(from: Point, to: Point, nav: Streets) {
  const budget = distance(from, to) + 280
  const local = corners.filter((p) => distance(from, p) + distance(p, to) < budget)
  const exits = local.filter((p) => nav.clear(p, to))
  let best = budget
  let path: Point[] = []
  for (const a of local) {
    if (!nav.clear(from, a)) {
      continue
    }
    for (const b of exits) {
      const length = distance(from, a) + distance(a, b) + distance(b, to)
      if (length < best && nav.clear(a, b)) {
        best = length
        path = a === b ? [a] : [a, b]
      }
    }
  }
  return path.length ? path : nav.route(from, to)
}

function walk(visitor: Visitor, to: Point, amount: number, nav: Streets) {
  const { feet } = visitor
  if (nav.clear(feet, to)) {
    visitor.path.length = 0
  } else if (!visitor.path.length) {
    visitor.path = detour(feet, to, nav)
  }
  const next = visitor.path[0] ?? to
  const point = approach(feet, next, amount)
  if (nav.clear(feet, point)) {
    visitor.feet = point
    if (point === next) {
      visitor.path.shift()
    }
  }
  return visitor.feet === to
}

export function outing(event: CityEvent, ids: number[], start: number, tempo: number) {
  const visitors = ids.map<Visitor>((id, slot) => ({
    id,
    slot,
    feet: routePosition(id, start),
    path: [],
    depart: start + slot * 550,
  }))
  let last = start
  let beat = 0
  let arrived = 0
  let until = 0
  let returning = 0
  function disperse(ms: number) {
    if (returning) {
      return
    }
    returning = ms
    for (const visitor of visitors) {
      visitor.path.length = 0
      visitor.depart = ms + visitor.slot * 440
    }
  }
  function walkHome(ms: number, dt: number, nav: Streets) {
    for (const visitor of [...visitors]) {
      if (ms >= visitor.depart && walk(visitor, routePosition(visitor.id, ms), dt * 74, nav)) {
        visitors.splice(visitors.indexOf(visitor), 1)
      }
    }
    return !visitors.length || ms - returning >= 24_000
  }
  function advance(ms: number, nav: Streets) {
    const dt = (ms - last) / 1000
    last = ms
    if (ms - start >= 36_000 || visitors.length < event.minimum) {
      disperse(ms)
    }
    if (returning) {
      return walkHome(ms, dt, nav)
    }
    if (until && ms >= until) {
      beat += 1
      until = 0
      if (beat === event.beats.length) {
        disperse(ms)
        return false
      }
    }
    if (!until) {
      gather(ms, dt, nav)
    }
    return false
  }
  function gather(ms: number, dt: number, nav: Streets) {
    const stage = event.beats[beat]
    let together = true
    for (const visitor of visitors) {
      if (ms < visitor.depart) {
        visitor.feet = routePosition(visitor.id, ms)
        together = false
      } else if (!walk(visitor, stage.slots[visitor.slot], dt * 51, nav)) {
        together = false
      }
    }
    if (together && !until) {
      arrived = ms
      until = ms + stage.wait * tempo
    }
  }
  function rows() {
    const social = !returning && until && event.beats[beat].greet
    const line = !returning && until ? event.beats[beat].line : undefined
    return visitors.map(({ id, feet, slot }) => ({
      ...(line?.[0] === slot ? { line: line[1] } : {}),
      id,
      feet,
      at: !returning && until ? arrived : start,
      ambientUntil: returning ? 0 : until,
      ...(social ? { ambientTalk: true } : {}),
    }))
  }
  return { event, visitors, advance, rows, disperse, returning: () => !!returning }
}
