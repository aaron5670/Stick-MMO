import assert from 'node:assert/strict'
import test from 'node:test'
import { cityMask } from '../../core/city/collision.ts'
import { encounters } from '../../core/city/encounters.ts'
import { createNavigation, distance } from '../../core/city/navigation.ts'
import { pedestrianPositions } from '../../core/city/pedestrians.ts'
import { bounds, spawn } from '../../core/city/rift-city.ts'

import { createTravel } from '../../core/city/travel.ts'
import { startPedestrians } from './index.ts'

const nav = createNavigation(bounds, cityMask())

test('Headphones flee over open pavement and rejoin the ordinary route without jumping', () => {
  const crowd = encounters()
  const [, origin] = pedestrianPositions(1200)
  crowd.hit({ hit: -2, at: 1200 }, 3, spawn, nav)
  let last = origin
  for (let ms = 1200; ms <= 5500; ms += 50) {
    const [, runner] = pedestrianPositions(ms, crowd.reactions())
    assert(nav.clear(last, runner))
    assert(distance(last, runner) < 10)
    if (ms === 2200) {
      assert(distance(runner, spawn) > distance(origin, spawn) + 35)
    }
    assert.deepEqual(
      crowd.respond(ms, () => spawn, nav),
      []
    )
    last = runner
  }
  assert.deepEqual(crowd.reactions(), [])
  assert.deepEqual(last, pedestrianPositions(5500)[1])
})

test('A defender waits, reacts only to its attacker and forgets the encounter', () => {
  const crowd = encounters()
  const target = (id) => (id === 9 ? spawn : undefined)
  const advance = (ms) => crowd.respond(ms, target, nav)
  assert.deepEqual(advance(0), [])
  crowd.hit({ hit: -7, at: 0 }, 9, spawn, nav)
  assert.deepEqual(advance(150), [])
  assert.equal(crowd.reactions()[0].angle, undefined)
  assert.deepEqual(advance(500), [])
  assert(Number.isFinite(crowd.reactions()[0].angle))
  const [[defender, shot]] = advance(950)
  assert.equal(defender, -7)
  assert.equal(shot.hit, 9)
  assert.deepEqual(advance(951), [])
  assert.equal(advance(5000)[0][1].hit, 9)
  assert.deepEqual(advance(8250), [])
  assert.equal(crowd.reactions()[0].returning, true)
  for (let ms = 8300; ms <= 11_000; ms += 50) {
    assert(!advance(ms).some(([id]) => id === -7))
  }
  assert(!crowd.reactions().some(({ id }) => id === -7))
})

test('Stationary, defeated and disengaged walkers never return fire', () => {
  for (const point of [undefined, [1000, 1000]]) {
    const crowd = encounters()
    crowd.hit({ hit: -3, at: 0 }, 3, spawn, nav)
    assert.deepEqual(crowd.reactions(), [])
    crowd.hit({ hit: -7, at: 0 }, 3, spawn, nav)
    assert.deepEqual(
      crowd.respond(1000, () => point, nav),
      []
    )
    const [walker] = crowd.reactions()
    assert.equal(walker.angle, undefined)
    assert.equal(point ? walker.searchAt : walker.returning, point ? 1000 : true)
  }
  const crowd = encounters()
  for (const at of [0, 150, 300, 450]) {
    crowd.hit({ hit: -7, at }, 1, spawn, nav)
  }
  assert.deepEqual(
    crowd.respond(1000, () => spawn, nav),
    []
  )
  assert.deepEqual(crowd.down(1000), [-7])
  assert.deepEqual(crowd.reactions(), [])
})

test('A defeated runner finishes the stagger on the detour and returns on the route', () => {
  const crowd = encounters()
  for (const at of [1200, 1400, 1600, 1800]) {
    crowd.hit({ hit: -2, at }, 1, spawn, nav)
  }
  assert.deepEqual(crowd.down(1900), [])
  assert(crowd.reactions()[0].escape)
  assert.deepEqual(crowd.down(2000), [-2])
  assert.deepEqual(crowd.reactions(), [])
  assert.deepEqual(crowd.down(4800), [])
  const shot = { hit: -2, at: 4900 }
  crowd.hit(shot, 1, spawn, nav)
  assert.equal(shot.remainingHp, 81)
})

test('Standalone play applies damage once and discards local encounters on connection', () => {
  const solo = startPedestrians()
  const travel = createTravel(nav)
  const step = () => solo.advance(travel, 0.05, [0, 0])
  step()
  solo.hit({ hit: -7, at: 50 }, travel)
  for (let n = 1; n < 18; n += 1) {
    assert.equal(step().hp, 100)
  }
  assert.equal(step().hp, 90)
  assert.equal(step().hp, 90)
  solo.reset()
  const frame = step()
  assert.equal(frame.hp, 100)
  assert.deepEqual(frame.shots, [])
  assert.deepEqual(frame.reactions, [])
})

test('Standalone defeat locks movement for three seconds and respawns at Station Square', () => {
  const solo = startPedestrians()
  const travel = createTravel(nav)
  const crossing = [600, 639]
  travel.sync(crossing, 0, false, false)
  // Stay within sight through repeated encounters. The fourth hit defeats the walker.
  for (const hp of [70, 50, 20, 20]) {
    const frame = solo.advance(travel, 0.05, [0, 0])
    solo.hit({ hit: -7, at: frame.tick * 50 }, travel)
    for (let i = 0; i < 80; i += 1) {
      solo.advance(travel, 0.05, [0, 0])
    }
    assert.equal(solo.advance(travel, 0.05, [0, 0]).hp, hp)
  }
  const next = solo.advance(travel, 0.05, [0, 0])
  solo.hit({ hit: -7, at: next.tick * 50 }, travel)
  for (let i = 1; i <= 40; i += 1) {
    const frame = solo.advance(travel, 0.05, [0, 0])
    assert.equal(frame.hp, 20 - 10 * Number(i >= 18) - 10 * Number(i >= 40))
  }
  for (let i = 0; i < 59; i += 1) {
    assert.equal(solo.advance(travel, 0.05, [1, 0]).hp, 0)
    assert.deepEqual(travel.feet, crossing)
  }
  assert.equal(solo.advance(travel, 0.05, [0, 0]).hp, 100)
  assert.deepEqual(travel.feet, spawn)
})

test('Offline contact excludes stationary figures and skips the final stagger', () => {
  const solo = startPedestrians()
  const travel = createTravel(nav)
  const positions = pedestrianPositions(0)
  const targets = new Map(solo.targets(positions))
  assert(!targets.has(-3))
  assert(targets.has(-7))
  for (const at of [0, 100, 200, 300]) {
    solo.hit({ hit: -7, at }, travel)
  }
  assert(!new Map(solo.targets(positions)).has(-7))
})
