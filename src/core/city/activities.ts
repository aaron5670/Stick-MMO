import { routines } from './destinations.ts'
import type { Reaction } from './pedestrians.ts'
import { personality } from './personalities.ts'
import type { Point } from './rift-city.ts'
import { cable, fountain, people, props } from './rift-city.ts'
import type { Stop } from './routines.ts'
import { greetings } from './social.ts'

type Pastime = 'browse' | 'rest' | 'watch' | 'inspect' | 'wait'
interface Spot {
  capacity: number
  focus: Point
  kind: Pastime
  radius: number
}
function spot(kind: Pastime, focus: Point, radius: number, capacity = 1): Spot {
  return { kind, focus, radius, capacity }
}
const spots = [
  spot('inspect', [2018, 1250], 145),
  spot('browse', [2404, 1310], 110),
  spot('watch', [2018, 1510], 215, 2),
  spot('wait', [406, 1965], 215),
  spot('inspect', [842, 1930], 150),
  spot('watch', [1215, 1965], 250),
  spot('wait', [3376, 1790], 130),
  spot('watch', [3302, 2096], 220, 2),
  spot('rest', [3000, 2070], 180),
  spot('inspect', [3650, 2150], 135),
  spot('wait', [2850, 955], 108),
  spot('wait', [1227, 954], 100),
  spot('wait', cable.west, 55),
  spot('watch', fountain, 108, 2),
  spot('wait', [519, 414], 75, 2),
  spot('browse', props.stall[3], 84),
  spot('browse', props.stall[0], 95),
  spot('browse', props.stall[1], 70),
  spot('browse', props.stall[2], 70),
  spot('inspect', props.flowers[2], 60),
  spot('inspect', props.flowers[1], 65),
  spot('wait', [332, 2240], 92),
  spot('wait', [635, 2240], 85),
  spot('watch', [525, 2422], 100, 2),
  spot('rest', props.bench[2], 90),
  spot('watch', [1035, 615], 210, 2),
  spot('watch', [1035, 1034], 225, 2),
  spot('wait', cable.east, 60),
  spot('rest', props.bench[3], 85),
  spot('inspect', [3240, 548], 110, 2),
  spot('inspect', [3512, 540], 116),
  spot('rest', props.tree[10], 75),
  spot('rest', props.bench[0], 75),
]

export interface Activity {
  facing: number
  focus?: Point
  kind: Pastime | 'talk' | 'acknowledge' | 'walkTogether'
  reply?: boolean
  turn: number
}

// Bind destinations once. A stop owns a position on its existing walkable
// route. A spot limits how many of those visitors can use its focus at once.
const nearby = new Map<string, Spot[]>()
for (const [i, trip] of people.entries()) {
  const plan = routines.get(-i - 1)
  for (const p of plan ? [...plan.near, ...plan.far] : trip) {
    const distance = (s: Spot) => Math.hypot(s.focus[0] - p[0], s.focus[1] - p[1])
    nearby.set(
      p.join(),
      spots.filter((s) => distance(s) <= s.radius).sort((a, b) => distance(a) - distance(b))
    )
  }
}

function claim(choices: Spot[], seed: number, claims: Map<Spot, number>) {
  const preferred = choices[seed % choices.length]
  const chosen =
    (claims.get(preferred) ?? 0) < preferred.capacity
      ? preferred
      : choices.find((s) => (claims.get(s) ?? 0) < s.capacity)
  if (chosen) {
    claims.set(chosen, (claims.get(chosen) ?? 0) + 1)
  }
  return { chosen, preferred }
}

function visits(ms: number, stops: Map<number, Stop>, positions: Point[], result: Map<number, Activity>) {
  const claims = new Map<Spot, number>()
  for (const [id, { at, until, event, visit }] of [...stops].sort((a, b) => a[1].at - b[1].at)) {
    if (!(visit || event) || result.has(id)) {
      continue
    }
    const point = positions[-id - 1]
    const choices = event
      ? spots.filter((s) => Math.hypot(s.focus[0] - point[0], s.focus[1] - point[1]) <= s.radius)
      : nearby.get(point.join())
    if (!choices?.length) {
      continue
    }
    const seed = (visit ?? Math.floor(at / 1000)) * 37 - id * 13
    const delay = seed % 4 === 0 ? 320 : 80
    const duration = Math.min(
      until - at - delay,
      1050 + 850 * personality(id).patience + ((seed * 79) % 2100)
    )
    const turn = (ms - at - delay) / duration
    if (duration < 600 || turn < 0 || turn >= 1) {
      continue
    }
    const { chosen, preferred } = claim(choices, seed, claims)
    const { focus } = chosen ?? preferred
    result.set(id, {
      kind: chosen?.kind ?? 'wait',
      focus: chosen?.focus,
      turn,
      facing: Math.sign(focus[0] - point[0]) || 1,
    })
  }
}

export function activities(
  ms: number,
  positions: Point[],
  stops: Map<number, Stop>,
  clear: (a: Point, b: Point) => boolean,
  unavailable: number[] = []
) {
  const available = unavailable.length ? new Map(stops) : stops
  for (const id of unavailable) {
    available.delete(id)
  }
  const result = new Map<number, Activity>(greetings(ms, positions, available, clear))
  visits(ms, available, positions, result)
  for (const [id, plan] of routines) {
    const friend = plan.partner
    if (
      !friend ||
      ms < plan.depart ||
      stops.has(id) ||
      stops.has(friend) ||
      unavailable.includes(id) ||
      unavailable.includes(friend)
    ) {
      continue
    }
    const a = positions[-id - 1]
    const b = positions[-friend - 1]
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 66 || !clear(a, b)) {
      continue
    }
    const elapsed = (ms - plan.depart) % plan.interval
    const turn = (elapsed - 350) / 750
    const wave = Math.floor((ms - plan.depart) / plan.interval) % 3 === 1 && turn > 0 && turn < 1
    result.set(id, { kind: wave ? 'acknowledge' : 'walkTogether', facing: Math.sign(b[0] - a[0]) || 1, turn })
    result.set(friend, { kind: 'walkTogether', facing: Math.sign(a[0] - b[0]) || 1, turn })
  }
  return result
}

// Travelling visitors, encounters and witnesses cannot start ordinary activities.
// A visitor who arrived at a beat can use the same places as other pedestrians.
export function unavailableIds(down: Iterable<number>, rows: Reaction[]) {
  const ids = [...down]
  for (const row of rows) {
    if (!row.ambientUntil) {
      ids.push(row.id)
    }
  }
  return ids
}
