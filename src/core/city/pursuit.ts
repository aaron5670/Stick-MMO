import { gangOf } from './gangs.ts'
import { distance } from './navigation.ts'
import type { Reaction } from './pedestrians.ts'
import { routePosition } from './pedestrians.ts'
import type { Point } from './rift-city.ts'
import type { Travel } from './travel.ts'
import { approach } from './travel.ts'

type Streets = Pick<Travel['nav'], 'clear' | 'route'>
const sight = 230

// Pick a short, walkable leg from the last sighting. The hidden player's
// position is deliberately unavailable here. Partners check different sides.
function investigate(from: Point, heading: number, side: number, streets: Streets) {
  for (const turn of [0.65, -0.65, 1.4, -1.4, 2.4, -2.4]) {
    const angle = heading + turn * side
    const to: Point = [from[0] + Math.cos(angle) * 55, from[1] + Math.sin(angle) * 55]
    if (streets.clear(from, to)) {
      return to
    }
  }
  return from
}

// One temporary detour per provoked defender. Only feet and visible cues
// leave the simulation. A return trip carries no reference to the attacker.
export function pursuit(id: number, at: number, home: Point, sighting: Point, delay: number) {
  const gang = gangOf(id)
  const variant = -id % 4
  const speed = (gang ? 111 : 99) + variant * 4
  const expires = at + (gang ? 13_000 : 5500) + variant * 900
  const leash = gang ? 580 : 320
  const searchMs = (gang ? 3900 : 2800) + variant * 260
  const stop = 41 + variant * 2 + delay / 8
  const reaction: Reaction & { feet: Point } = { id, at, feet: home }
  let last = at
  let seen = sighting
  let heading = Math.atan2(seen[1] - home[1], seen[0] - home[0])
  let path: Point[] = []
  let probeAt = 0
  let side = delay ? -1 : 1

  // Only plan around a corner when the destination changes. Direct pursuit
  // and each visible shortcut use the cheaper street segment check.
  function walk(to: Point, amount: number, streets: Streets) {
    const { feet } = reaction
    if (streets.clear(feet, to)) {
      path.length = 0
    } else if (!path.length) {
      path = streets.route(feet, to)
    }
    const next = path[0] ?? to
    const point = approach(feet, next, amount)
    if (streets.clear(feet, point)) {
      reaction.feet = point
      if (point === next) {
        path.shift()
      }
    }
  }

  function search(ms: number, dt: number, streets: Streets) {
    reaction.searchAt ??= ms
    if (ms - reaction.searchAt < 280) {
      return
    }
    if (distance(reaction.feet, seen) > 1) {
      walk(seen, dt * (probeAt ? 49 : 85), streets)
    } else if (!probeAt) {
      probeAt = ms + 380
    } else if (ms >= probeAt) {
      seen = investigate(reaction.feet, heading, side, streets)
      side *= -1
      probeAt = ms + 1550
    }
  }

  function returnHome(ms: number, dt: number, streets: Streets) {
    if (!reaction.returning) {
      reaction.returning = true
      reaction.searchAt = undefined
      path.length = 0
    }
    const patrol = routePosition(id, ms)
    walk(patrol, 79 * dt, streets)
    return reaction.feet === patrol ? 'home' : 'return'
  }

  function step(ms: number, player: Point | undefined, streets: Streets) {
    const dt = Math.min(100, ms - last) / 1000
    last = ms
    const { feet, searchAt } = reaction
    const lost = searchAt !== undefined && ms - searchAt >= searchMs
    if (!player || lost || ms >= expires || distance(home, feet) >= leash) {
      return returnHome(ms, dt, streets)
    }
    const gap = distance(feet, player)
    if (gap > (searchAt === undefined ? sight : 155) || !streets.clear(feet, player)) {
      search(ms, dt, streets)
      return 'search'
    }
    if (distance(seen, player) > 0) {
      heading = Math.atan2(player[1] - seen[1], player[0] - seen[0])
    }
    seen = player
    reaction.searchAt = undefined
    probeAt = 0
    path.length = 0
    if (ms >= at + 240 + delay && gap > stop) {
      reaction.feet = approach(feet, player, Math.min(gap - stop, dt * speed))
    }
    return 'chase'
  }

  return { reaction, step, resumeMs: 500 + delay }
}
