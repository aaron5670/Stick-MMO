import assert from 'node:assert/strict'
import test from 'node:test'
import { routines } from '../../core/city/destinations.ts'
import { distance } from '../../core/city/navigation.ts'
import { pedestrianPositions, routePosition } from '../../core/city/pedestrians.ts'
import { people } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'

const { nav } = createTravel()

test('Ordered trips return on clear pavement and shuffled routines reach all six stops', () => {
  for (const [i, trip] of people.entries()) {
    const id = -i - 1
    const plan = routines.get(id)
    if (!plan && trip.length > 1) {
      const ends = new Set()
      let last = routePosition(id, 0)
      for (let ms = 50; ms <= 90_000; ms += 50) {
        const feet = routePosition(id, ms)
        assert(nav.clear(last, feet) && distance(last, feet) <= 2.76, `${id} at ${ms}`)
        if (feet === trip[0] || feet === trip.at(-1)) {
          ends.add(feet)
        }
        last = feet
      }
      assert.equal(ends.size, 2)
      continue
    }
    if (!plan) {
      assert.deepEqual(routePosition(id, 300_000), trip[0])
      continue
    }
    const { depart, interval, near, far } = plan
    const origin = trip.at(-1)
    assert.deepEqual(routePosition(id, depart - 0.1), origin)
    assert.deepEqual(routePosition(id, depart), origin)
    for (const a of near) {
      for (const b of [origin, ...far]) {
        assert(nav.clear(a, b), `Walker ${id} cannot travel from ${a} to ${b}`)
        assert(distance(a, b) <= (55 * (interval - 1400)) / 1000)
      }
    }
    const visits = Array.from({ length: 6 }, (_, n) => routePosition(id, depart + (n + 1) * interval - 50))
    assert.deepEqual(new Set(visits), new Set([...near, ...far]))
    assert.equal(new Set(visits).size, 6)
  }
})

test('Schedules vary, pause along the way and can be sampled out of order without replaying a room', () => {
  const stops = new Map()
  const pauses = new Set()
  const late = pedestrianPositions(431_250)
  let previous = pedestrianPositions(0)
  for (let ms = 100; ms <= 180_000; ms += 100) {
    const points = pedestrianPositions(ms, [], stops)
    for (const [i, feet] of points.entries()) {
      assert(distance(previous[i], feet) <= 5.61)
      const stop = stops.get(-i - 1)
      if (stop && stop.until - stop.at < 1100 && stop.until - stop.at >= 550 && stop.at <= ms - 100) {
        assert(distance(previous[i], feet) < 0.000_01)
        pauses.add(-i - 1)
      }
    }
    previous = points
  }
  assert(pauses.size >= 10)
  assert.deepEqual(pedestrianPositions(431_250), late)
  for (const [id, { depart, interval }] of routines) {
    const destinations = Array.from({ length: 18 }, (_, i) =>
      routePosition(id, depart + interval * (i + 1) - 1)
    )
    assert.notDeepEqual(destinations.slice(0, 12), destinations.slice(6))
  }
})

test('Crew partners stay in alert range while visiting different spots', () => {
  for (const [leader, partner] of [
    [-23, -24],
    [-25, -26],
  ]) {
    for (let ms = 0; ms < 360_000; ms += 100) {
      const gap = distance(routePosition(leader, ms), routePosition(partner, ms))
      assert(gap >= 16 && gap <= 96)
    }
  }
})

test('The casino host covers both the entrance and the pawn route between visits', () => {
  for (const point of [
    [1890, 1325],
    [2140, 1370],
  ]) {
    let gap = 0
    for (let ms = 0; ms < 120_000; ms += 250) {
      const host = routePosition(-34, ms)
      gap = distance(host, point) < 120 && nav.clear(host, point) ? 0 : gap + 250
      assert(gap < 22_000, `No host near ${point} for ${gap} ms`)
    }
  }
})
