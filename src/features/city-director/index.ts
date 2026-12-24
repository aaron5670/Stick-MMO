import { activities, unavailableIds } from '../../core/city/activities.ts'
import { gangOf } from '../../core/city/gangs.ts'
import { distance } from '../../core/city/navigation.ts'
import type { Reaction } from '../../core/city/pedestrians.ts'
import { pedestrianPositions, routePosition } from '../../core/city/pedestrians.ts'
import { personality } from '../../core/city/personalities.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Travel } from '../../core/city/travel.ts'
import type { CityEvent } from './definitions.ts'
import { events } from './definitions.ts'
import { outing } from './lifecycle.ts'

type Nearby = (point: Point) => number
type Phase = 'prepare' | 'travel' | 'cancel' | 'interrupt' | 'done'
interface Options {
  available?: (id: number) => boolean
  limit?: number
  observe?: (id: string, phase: Phase, ms: number, cast: number[]) => void
  seed?: number
}
const anchor = (event: CityEvent) => event.beats[0].slots[0]
const adjacent = (a: CityEvent, b: CityEvent) => distance(anchor(a), anchor(b)) < 300
const pacing = { opening: 30_000, interval: 8500, jitter: 11_000, skip: 0.23, recovery: 26_000 }

export function cityDirector({
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
  limit = 2,
  available = () => true,
  observe,
}: Options = {}) {
  let state = seed
  function random() {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296
    return state / 4_294_967_296
  }
  const running = new Set<ReturnType<typeof outing>>()
  const blocks = events.map((event) => ({ event, ready: 0, heat: 0, quiet: 0 }))
  let next = pacing.opening + random() * 7000
  let sample = 0
  let last: CityEvent | undefined
  let pending: { event: CityEvent; at: number; deadline: number } | undefined

  function cool(event: CityEvent, ms: number, duration: number) {
    for (const block of blocks) {
      if (adjacent(block.event, event)) {
        block.ready = Math.max(block.ready, ms + (block.event === event ? duration : pacing.recovery))
        block.heat = event.intensity
        block.quiet = ms
      }
    }
  }
  function disturbance(feet: Point, ms: number, radius = 82) {
    for (const block of blocks) {
      if (distance(feet, anchor(block.event)) < 94) {
        block.ready = Math.max(block.ready, ms + pacing.recovery)
        block.heat = 3
        block.quiet = ms
      }
    }
    for (const trip of running) {
      if (!trip.returning() && trip.visitors.some((v) => distance(v.feet, feet) < radius)) {
        trip.disperse(ms)
        observe?.(
          trip.event.id,
          'interrupt',
          ms,
          trip.visitors.map((v) => v.id)
        )
      }
    }
  }
  function release(id: number, ms: number) {
    for (const trip of running) {
      const visitor = trip.visitors.find((v) => v.id === id)
      if (visitor) {
        trip.visitors.splice(trip.visitors.indexOf(visitor), 1)
        // Distant companions may finish together. A nearby disturbance or
        // too few remaining visitors still ends the outing.
        if (trip.visitors.length < trip.event.minimum && !trip.returning()) {
          trip.disperse(ms)
          observe?.(
            trip.event.id,
            'interrupt',
            ms,
            trip.visitors.map((v) => v.id)
          )
        }
        disturbance(visitor.feet, ms)
        return visitor.feet
      }
    }
  }
  // Check every stop, including the far end of an outing. A busy room can
  // still have a lone guest at the other end of the city.
  function density(event: CityEvent, near: Nearby) {
    return Math.max(...event.beats.map((beat) => near(beat.slots[0])))
  }
  function fight(ms: number, feet: Point) {
    for (const block of blocks) {
      if (block.event.beats.some((beat) => distance(beat.slots[0], feet) < 240)) {
        block.ready = Math.max(block.ready, ms + 15_000)
      }
    }
    disturbance(feet, ms, 240)
  }
  function eligible(event: CityEvent, free: (id: number) => boolean) {
    if (event.ordered && !free(event.pool[0])) {
      return []
    }
    return event.pool.filter(free)
  }
  function occupied(event: CityEvent, count: number) {
    if (count >= 4) {
      return true
    }
    for (const trip of running) {
      if (adjacent(trip.event, event)) {
        return true
      }
      if (
        count >= 2 &&
        trip.visitors.some((v) => event.beats.some((beat) => distance(v.feet, beat.slots[0]) < 480))
      ) {
        return true
      }
    }
    return false
  }
  function choose(ms: number, near: Nearby, free: (id: number) => boolean) {
    next = ms + pacing.interval + random() * pacing.jitter
    if (running.size >= limit || random() < pacing.skip) {
      return
    }
    const { candidates, total } = weightedEvents(ms, near, free)
    const draw = random() * total
    const selected = candidates.find((c) => draw < c.total)
    if (selected) {
      pending = { event: selected.event, at: ms + 900 + random() * 1700, deadline: ms + 7000 }
      observe?.(selected.event.id, 'prepare', ms, [])
    }
  }
  function weightedEvents(ms: number, near: Nearby, free: (id: number) => boolean) {
    const candidates: { event: CityEvent; total: number }[] = []
    let total = 0
    let priority = -1
    for (const { event, ready, heat, quiet } of blocks) {
      if (event === last || ready > ms || eligible(event, free).length < event.minimum) {
        continue
      }
      const count = density(event, near)
      const waiting = count ? ms - quiet : -1
      if (occupied(event, count) || waiting < priority) {
        continue
      }
      if (waiting > priority) {
        candidates.length = 0
        total = 0
        priority = waiting
      }
      const rest = 1 + Math.min(1, (ms - quiet) / 120_000)
      total += (event.weight * rest * (count === 1 ? 1.6 : 1)) / (1 + heat * event.intensity)
      candidates.push({ event, total })
    }
    return { candidates, total }
  }
  function recruit(event: CityEvent, ms: number, count: number, free: (id: number) => boolean) {
    const capacity = count >= 2 ? 2 : event.beats[0].slots.length
    const size = event.minimum + Math.floor(random() * (capacity - event.minimum + 1))
    const pool = eligible(event, free).map((id, slot) => ({
      id,
      rank: event.ordered
        ? slot
        : distance(routePosition(id, ms), anchor(event)) +
          random() * 240 -
          60 * (personality(id).curiosity + personality(id).sociability),
    }))
    const ids = pool
      .sort((a, b) => a.rank - b.rank)
      .slice(0, size)
      .map((v) => v.id)
    if (
      occupied(event, count) ||
      ids.length < event.minimum ||
      blocks.some((b) => b.event === event && b.ready > ms)
    ) {
      cool(event, ms, pacing.recovery)
      observe?.(event.id, 'cancel', ms, [])
      return
    }
    running.add(outing(event, ids, ms, 0.8 + random() * 0.5))
    last = event
    observe?.(event.id, 'travel', ms, ids)
  }
  function sampleActivity(ms: number, reactions: Reaction[], near: Nearby) {
    if (ms >= sample) {
      sample = ms + 500
      for (const block of blocks) {
        block.heat *= 0.986
        if (density(block.event, near) >= 4) {
          block.ready = Math.max(block.ready, ms + 15_000)
        }
      }
      for (const r of reactions) {
        if (!r.returning) {
          disturbance(r.feet ?? routePosition(r.id, ms), ms)
        }
      }
    }
  }
  function advance(ms: number, nav: Travel['nav'], busy: (id: number) => boolean) {
    for (const trip of running) {
      for (const v of [...trip.visitors]) {
        if (busy(v.id)) {
          release(v.id, ms)
        } else if (!available(v.id)) {
          trip.disperse(ms)
        }
      }
      if (trip.advance(ms, nav)) {
        running.delete(trip)
        cool(trip.event, ms, trip.event.cooldown)
        observe?.(
          trip.event.id,
          'done',
          ms,
          trip.visitors.map((v) => v.id)
        )
      }
    }
  }
  function owns(id: number) {
    for (const trip of running) {
      if (trip.visitors.some((v) => v.id === id)) {
        return true
      }
    }
    return false
  }
  function invite(
    ms: number,
    nav: Travel['nav'],
    reactions: Reaction[],
    defeated: ReadonlyMap<number, number>,
    near: Nearby,
    free: (id: number) => boolean
  ) {
    if (!pending || ms < pending.at) {
      return
    }
    const { event, deadline } = pending
    const count = density(event, near)
    const stops = new Map()
    const rows = reactions.concat(Array.from(running).flatMap((t) => t.rows()))
    const positions = pedestrianPositions(ms, rows, stops)
    const claims = activities(ms, positions, stops, nav.clear, unavailableIds(defeated.keys(), rows))
    const ready = (id: number) => free(id) && !claims.has(id)
    // Let a shopper finish a short stop. Never reserve or pull anyone out of a conversation.
    if (
      count < 4 &&
      ms < deadline &&
      eligible(event, free).length >= event.minimum &&
      eligible(event, ready).length < event.minimum
    ) {
      pending.at = ms + 250
      return
    }
    recruit(event, ms, count, ready)
    pending = undefined
  }
  function step(
    ms: number,
    nav: Travel['nav'],
    reactions: Reaction[],
    defeated: ReadonlyMap<number, number>,
    near: Nearby,
    reserved?: (id: number) => boolean
  ) {
    const busy = (id: number) => defeated.has(id) || reactions.some((r) => r.id === id)
    const free = (id: number) => available(id) && !(gangOf(id) || busy(id) || reserved?.(id) || owns(id))
    sampleActivity(ms, reactions, near)
    advance(ms, nav, busy)
    invite(ms, nav, reactions, defeated, near, free)
    if (!pending && ms >= next) {
      choose(ms, near, free)
    }
    return Array.from(running).flatMap((t) => t.rows())
  }
  return { step, release, owns, fight }
}
