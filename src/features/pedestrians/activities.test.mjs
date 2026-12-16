import assert from 'node:assert/strict'
import test from 'node:test'
import { activities } from '../../core/city/activities.ts'
import { overlap } from '../../core/city/collision.ts'
import { routines } from '../../core/city/destinations.ts'
import { distance } from '../../core/city/navigation.ts'
import { pedestrianPositions } from '../../core/city/pedestrians.ts'
import { createTravel } from '../../core/city/travel.ts'

const { nav } = createTravel()
test('Companions walk on separate lanes and reach the market independently', () => {
  const stops = new Map()
  const feet = pedestrianPositions(9400, [], stops)
  assert(stops.has(-30))
  assert(stops.has(-31))
  assert(stops.has(-8))
  assert(nav.clear(feet[7], feet[30]))
  assert(nav.clear(feet[29], feet[30]))
  for (let ms = 0; ms < 3_600_000; ms += 50) {
    const points = pedestrianPositions(ms)
    for (const i of [29, 31]) {
      assert(distance(points[i], points[i + 1]) >= 18)
    }
  }
})

function sample(ms, reactions = [], down = [], clear = nav.clear) {
  const stops = new Map()
  const points = pedestrianPositions(ms, reactions, stops)
  return activities(ms, points, stops, clear, [...down, ...reactions.map((r) => r.id)])
}
test('A third shopper joins after the opening, takes a turn, then leaves', () => {
  const first = sample(7750)
  assert.equal(first.get(-30).kind, 'talk')
  assert.equal(first.get(-31).kind, 'talk')
  assert.notEqual(first.get(-8)?.kind, 'talk')
  const joined = sample(9600)
  for (const id of [-30, -31, -8]) {
    assert.equal(joined.get(id).kind, 'talk')
  }
  assert(joined.get(-8).turn > 0 && joined.get(-8).turn < 1)
  assert.notEqual(sample(10_450).get(-30)?.kind, 'talk')
  assert.notEqual(sample(15_000).get(-30)?.kind, 'talk')
  assert.deepEqual(sample(9600), joined)
})

test('A stall serves one shopper, then the waiting shopper when the first becomes unavailable', () => {
  const stops = new Map([
    [-30, { at: 100, until: 3000, visit: 2 }],
    [-31, { at: 150, until: 3000, visit: 2 }],
  ])
  const points = pedestrianPositions(9400)
  const busy = activities(800, points, stops, nav.clear)
  assert.equal(busy.get(-30).kind, 'browse')
  assert.equal(busy.get(-31).kind, 'wait')
  const released = activities(800, points, stops, nav.clear, [-30])
  assert(!released.has(-30))
  assert.equal(released.get(-31).kind, 'browse')
  assert.equal(activities(3100, points, stops, nav.clear).has(-31), false)
})
test('Interrupted groups stop, including when a guest is separated by scenery', () => {
  for (const r of [
    { id: -31, at: 9300, escape: [180, 470] },
    { id: -31, at: 9000, feet: [250, 471], returning: true },
  ]) {
    const interrupted = sample(9600, [r])
    assert(!interrupted.has(-31))
    assert.notEqual(interrupted.get(-30)?.kind, 'talk')
    assert.notEqual(interrupted.get(-8)?.kind, 'talk')
  }
  assert.notEqual(sample(9600, [], [], (a, b) => b[0] !== 275 && nav.clear(a, b)).get(-8)?.kind, 'talk')
  assert(!sample(5100, [{ id: -31, at: 5000, feet: [180, 470] }]).has(-30))
})

test('Activity variety and bounded work over an hour of city time', () => {
  const kinds = new Set()
  let count = 0
  const start = performance.now()
  for (let ms = 0; ms < 3_600_000; ms += 100) {
    const current = sample(ms)
    for (const state of current.values()) {
      kinds.add(state.kind)
    }
    count += current.size
  }
  assert.deepEqual(
    kinds,
    new Set(['talk', 'walkTogether', 'watch', 'browse', 'inspect', 'rest', 'wait', 'acknowledge'])
  )
  assert(count / 36_000 < 16)
  console.log('36000 activity samples (ms)', Math.round(performance.now() - start))
})

test('New activity positions leave room for every other destination', () => {
  for (const [id, plan] of routines) {
    if (!plan.dwell) {
      continue
    }
    for (const [other, route] of routines) {
      if (id === other) {
        continue
      }
      for (const a of [...plan.near, ...plan.far]) {
        for (const b of [...route.near, ...route.far]) {
          assert(!overlap(a, b), `${id} at ${a} overlaps ${other} at ${b}`)
        }
      }
    }
  }
})
