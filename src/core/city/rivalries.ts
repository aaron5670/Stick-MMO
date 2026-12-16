import { familiarity } from './crew-walks.ts'
import { gangMembers, gangOf } from './gangs.ts'
import { distance } from './navigation.ts'
import { personality } from './personalities.ts'
import { routePosition } from './pedestrians.ts'
import type { Point } from './rift-city.ts'
import { territories } from './territories.ts'

const noticeRadius = 88
const scanMs = 200
const cooldownMs = 10_000

function meeting(first: number, second: number, feet: Point, ms: number) {
  let chance = 18
  let quietMs = cooldownMs
  for (const id of [first, second]) {
    const gang = gangOf(id)
    if (!gang) {
      continue
    }
    const district = territories[gang.name]
    const local = familiarity(id, feet)
    chance += district.tension * local * personality(id).loyalty
    quietMs = Math.max(quietMs, cooldownMs + (district.quietMs - cooldownMs) * local)
  }
  // Bucket by time so minor tick differences don't reroll a meeting.
  const seed = (Math.floor(ms / 5000) * 7919 - first * 104_729 - second * 3571 + 19) % 65_521
  return { observe: ((seed * seed) % 65_521) % 100 >= chance, until: ms + quietMs }
}

// Each simulation samples only idle crew members. Reserve both participants
// together so a third walker can't join or restart a fight on the same pass.
export function rivalries() {
  const ready = new Map<number, number>()
  const quiet = new Map<number, { feet: Point; until: number }>()
  let nextScan = 0

  return function scan(
    ms: number,
    available: (id: number) => boolean,
    clear: (a: Point, b: Point) => boolean,
    start: (first: number, second: number, observe: boolean) => void
  ) {
    if (ms < nextScan) {
      return
    }
    nextScan = ms + scanMs
    for (const [id, area] of quiet) {
      if (area.until <= ms) {
        quiet.delete(id)
      }
    }
    const waiting: [number, Point][] = []
    for (const id of gangMembers()) {
      if (!available(id) || ms < (ready.get(id) ?? 0)) {
        continue
      }
      const feet = routePosition(id, ms)
      if (inQuietArea(feet, quiet.values())) {
        continue
      }
      const index = waiting.findIndex(
        ([candidate, point]) =>
          gangOf(candidate) !== gangOf(id) && distance(feet, point) <= noticeRadius && clear(feet, point)
      )
      if (index < 0) {
        waiting.push([id, feet])
        continue
      }
      const [[other, otherFeet]] = waiting.splice(index, 1)
      const center: Point = [(feet[0] + otherFeet[0]) / 2, (feet[1] + otherFeet[1]) / 2]
      const { observe, until } = meeting(other, id, center, ms)
      ready.set(id, until)
      ready.set(other, until)
      quiet.set(id, { feet: center, until })
      start(other, id, observe)
    }
  }
}

function inQuietArea(feet: Point, areas: Iterable<{ feet: Point }>) {
  for (const area of areas) {
    if (distance(feet, area.feet) < noticeRadius * 1.5) {
      return true
    }
  }
  return false
}
