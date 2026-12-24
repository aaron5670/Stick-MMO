import { gangOf } from './gangs.ts'
import { distance } from './navigation.ts'
import { awareness, personality, roll } from './personalities.ts'
import type { Point } from './rift-city.ts'
import { people } from './rift-city.ts'
import { routinePosition } from './routines.ts'
import type { Travel } from './travel.ts'
import { approach } from './travel.ts'

type Streets = Pick<Travel['nav'], 'clear' | 'route'>
type Clear = Travel['nav']['clear']
type Choice = 'flee' | 'watch' | 'investigate' | 'yield'
export interface Witness {
  action: 'freeze' | 'watch' | 'flee' | 'investigate' | 'resume'
  at: number
  emotion: 'surprised' | 'nervous' | 'frightened' | 'suspicious' | 'curious' | 'confident' | 'recovering'
  facing?: number
  feet?: Point
  id: number
}

interface Response {
  choice: Choice
  cue: Witness & { feet: Point }
  destination: Point
  end: number
  last?: number
  moveAt: number
  path?: Point[]
  recoverAt: number
  secondary: boolean
  source: Point
}

function decide(id: number, ms: number, intensity: number, visible: boolean, secondary: boolean): Choice {
  const p = personality(id)
  if (gangOf(id)) {
    return 'watch'
  }
  const fear = (1 - p.courage) * p.nervousness * (1 + intensity) * 3
  const interest = visible && !secondary ? p.curiosity ** 2 * (1 + p.aggressiveness + p.patience) : 0
  const watch = 0.15 + p.confidence * (1 - p.curiosity)
  const pick = roll(id, ms + 37) * (fear + interest + watch)
  if (pick < fear) {
    return 'flee'
  }
  return pick < fear + interest ? 'investigate' : 'watch'
}

function refuge(start: Point, danger: Point, clear: Clear) {
  const away = Math.atan2(start[1] - danger[1], start[0] - danger[0])
  for (const length of [82, 48, 24]) {
    for (const turn of [0, 0.65, -0.65, 1.3, -1.3]) {
      const point: Point = [
        start[0] + length * Math.cos(away + turn),
        start[1] + length * Math.sin(away + turn),
      ]
      if (clear(start, point)) {
        return point
      }
    }
  }
  return start
}

function plan(
  id: number,
  ms: number,
  source: Point,
  choice: Choice,
  secondary: boolean,
  clear: Clear
): Response {
  const p = personality(id)
  const at = ms + 80 + 250 * (1 - p.nervousness) + 230 * roll(id, ms + 71)
  const feet = routinePosition(id, at)
  const cue: Response['cue'] = {
    id,
    at,
    feet,
    action: 'freeze',
    emotion: 'surprised',
    facing: Math.sign(source[0] - feet[0]) || 1,
  }
  const hesitate = roll(id, ms + 43) < p.nervousness * 0.55 ? 0 : 250 + 380 * p.patience
  const moveAt = at + (choice === 'flee' ? hesitate : awareness.quietMs)
  const recoverAt = choice === 'watch' ? at + 600 + 950 * p.patience : moveAt + 850
  const end = recoverAt + 350 + 950 * p.nervousness
  const destination =
    choice === 'flee'
      ? refuge(feet, source, clear)
      : approach(feet, source, Math.max(0, Math.min(28, distance(feet, source) - 36)))
  if (choice === 'flee' && destination === feet) {
    return { cue, source, choice: 'watch', moveAt, recoverAt, end, destination, secondary }
  }
  return { cue, source, choice, moveAt, recoverAt, end, destination, secondary }
}

function resume(row: Response, ms: number, dt: number, streets: Streets) {
  const { cue } = row
  cue.action = 'resume'
  cue.emotion = 'recovering'
  cue.facing = undefined
  const home = routinePosition(cue.id, ms)
  if (streets.clear(cue.feet, home)) {
    row.path = undefined
    cue.feet = approach(cue.feet, home, dt * 79)
  } else {
    if (!row.path?.length) {
      row.path = streets.route(cue.feet, home)
    }
    const [next] = row.path
    if (next) {
      cue.feet = approach(cue.feet, next, dt * 79)
      if (cue.feet === next) {
        row.path.shift()
      }
    }
  }
  return ms >= row.end && cue.feet === home
}

function advance(row: Response, ms: number, streets: Streets) {
  const { cue, choice, moveAt, recoverAt, source, destination } = row
  const { id } = cue
  const p = personality(id)
  const dt = Math.min(100, ms - (row.last ?? cue.at)) / 1000
  row.last = ms
  if (gangOf(id)) {
    cue.feet = routinePosition(id, ms)
  }
  if (ms >= recoverAt) {
    return resume(row, ms, dt, streets)
  }
  if (choice === 'yield') {
    cue.feet = approach(cue.feet, destination, dt * 50)
    return false
  }
  if (choice !== 'flee' && ms - cue.at >= 200) {
    cue.action = 'watch'
    cue.emotion = p.confidence > 0.72 ? 'confident' : 'suspicious'
  }
  if (ms < moveAt) {
    if (choice === 'flee' && ms - cue.at > 150) {
      cue.emotion = 'nervous'
    }
    return false
  }
  if (choice === 'flee') {
    cue.action = 'flee'
    cue.emotion = 'frightened'
    const age = ms - moveAt
    cue.facing =
      p.nervousness > 0.65 && age > 480 && age < 675 ? Math.sign(source[0] - cue.feet[0]) : undefined
    cue.feet = approach(cue.feet, destination, dt * 127)
  } else if (choice === 'investigate' && streets.clear(cue.feet, destination)) {
    cue.action = 'investigate'
    cue.emotion = 'curious'
    cue.feet = approach(cue.feet, destination, dt * 35)
  }
  return false
}

function observe(id: number, ms: number, source: Point, clear: Clear, secondary: boolean) {
  const radius = secondary ? awareness.runnerRadius : awareness.radius
  const feet = routinePosition(id, ms)
  const gap = distance(source, feet)
  if (gap > radius) {
    return
  }
  const visible = clear(feet, source)
  if (!visible && (secondary || gap > 135)) {
    return
  }
  const p = personality(id)
  const intensity = 1 - gap / radius
  const attention =
    intensity + p.nervousness * 0.4 + p.curiosity * 0.25 + (secondary ? p.sociability : p.loyalty) * 0.25
  if (attention < 0.24 + roll(id, ms) * 0.32 + (secondary ? 0.25 : 0)) {
    return
  }
  const choice = decide(id, ms, intensity, visible, secondary)
  return plan(id, ms, source, choice, secondary, clear)
}

// New noise cancels a cautious approach. Never restart a response or extend its deadline.
function interrupt(row: Response, source: Point, ms: number) {
  if (
    row.choice !== 'investigate' ||
    ms >= row.recoverAt ||
    distance(row.cue.feet, source) >= awareness.radius
  ) {
    return
  }
  row.choice = 'watch'
  row.recoverAt = Math.min(row.recoverAt, Math.max(ms, row.cue.at) + 500)
  row.end = row.recoverAt + 600
}

export function witnesses(available: (id: number) => boolean) {
  const busy = new Map<number, Response>()
  const ready = new Map<number, number>()
  // Coalesce bursts in the same patch of street, while allowing simultaneous distant events.
  let recent: { at: number; point: Point }[] = []
  function duplicate(ms: number, source: Point) {
    recent = recent.filter((event) => ms - event.at < awareness.scanMs)
    if (recent.some((event) => distance(source, event.point) < 36)) {
      return true
    }
    recent.push({ at: ms, point: source })
    return false
  }
  function notice(ms: number, source: Point, clear: Clear, secondary = false) {
    if (!secondary && duplicate(ms, source)) {
      return
    }
    for (let i = 0; i < people.length; i += 1) {
      const id = -i - 1
      if (people[i].length === 1 || !available(id) || ms < (ready.get(id) ?? 0)) {
        continue
      }
      const row = busy.get(id)
      if (row) {
        if (!secondary) {
          interrupt(row, source, ms)
        }
        continue
      }
      const response = observe(id, ms, source, clear, secondary)
      if (response) {
        busy.set(id, response)
      }
    }
  }
  // Step out of the crowd at a natural pause. Use the same live feet,
  // interruption and return path as an eyewitness, without relaying panic.
  function giveSpace(ms: number, center: Point, clear: Clear) {
    const stops = new Map()
    for (let i = 0; i < people.length; i += 1) {
      const id = -i - 1
      if (people[i].length < 2 || gangOf(id) || !available(id) || busy.has(id) || ms < (ready.get(id) ?? 0)) {
        continue
      }
      const position = routinePosition(id, ms, stops)
      if (!stops.has(id) || distance(position, center) > 185) {
        continue
      }
      const destination = refuge(position, center, clear)
      if (destination === position) {
        continue
      }
      busy.set(id, {
        choice: 'yield',
        cue: { id, feet: position, at: ms, action: 'watch', emotion: 'curious' },
        source: center,
        destination,
        secondary: true,
        moveAt: ms,
        recoverAt: ms + 3500,
        end: ms + 3900,
      })
    }
  }
  function step(ms: number, streets: Streets) {
    const latest = recent.at(-1)
    if (latest && ms - latest.at >= awareness.scanMs) {
      recent = []
    }
    for (const [id, row] of busy) {
      if (!available(id)) {
        busy.delete(id)
        continue
      }
      if (ms < row.cue.at) {
        continue
      }
      const previous = row.cue.action
      if (advance(row, ms, streets)) {
        busy.delete(id)
        ready.set(id, ms + awareness.cooldownMs)
      } else if (!row.secondary && previous !== 'flee' && row.cue.action === 'flee') {
        notice(ms, row.cue.feet, streets.clear, true)
      }
    }
  }
  function feet(id: number, ms: number) {
    const row = busy.get(id)
    return !gangOf(id) && row?.last !== undefined && ms >= row.cue.at ? row.cue.feet : undefined
  }
  function sample() {
    const result: Witness[] = []
    for (const { cue, last } of busy.values()) {
      if (last !== undefined) {
        result.push({ ...cue, feet: gangOf(cue.id) ? undefined : cue.feet })
      }
    }
    return result
  }
  return {
    giveSpace,
    reserved: (id: number) => busy.has(id),
    notice,
    step,
    feet,
    sample,
    cancel: (id: number) => busy.delete(id),
  }
}
