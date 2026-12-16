import assert from 'node:assert/strict'
import test from 'node:test'
import { encounters } from '../../core/city/encounters.ts'
import { distance } from '../../core/city/navigation.ts'
import { pedestrianPositions, routePosition } from '../../core/city/pedestrians.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'
import { startPedestrians } from './index.ts'

const { nav } = createTravel()

test('Crews follow past the old range, give up across Red Bridge and walk home on clear ground', () => {
  const travel = createTravel(nav)
  const solo = startPedestrians()
  solo.hit({ hit: -23, at: 0 }, travel)
  let previous = pedestrianPositions(0)
  let turned = false
  let maxX = 0
  for (let ms = 50; ms <= 18_000; ms += 50) {
    const input = ms <= 700 ? [0, 1] : [1, 0]
    const frame = solo.advance(travel, 0.05, input)
    const points = pedestrianPositions(ms, frame.reactions)
    for (const index of [22, 23]) {
      assert(nav.clear(previous[index], points[index]))
      assert(distance(previous[index], points[index]) <= 6.2)
      maxX = Math.max(maxX, points[index][0])
    }
    previous = points
    const crew = frame.reactions.filter((r) => r.feet)
    if (ms === 5000) {
      assert.equal(crew.length, 2)
      assert(crew.every((r) => r.feet[0] > 900 && !r.returning))
    }
    if (crew.some((r) => r.returning)) {
      turned = true
    }
    if (ms === 18_000) {
      assert.equal(crew.length, 0)
      assert(frame.hp > 0)
    }
  }
  assert(turned)
  assert(maxX < 1300)
})

test('Unseen movements behind the fountain cannot steer the search or cause damage', () => {
  function hiddenWalk(hidden) {
    const crowd = encounters()
    crowd.hit({ at: 0, hit: -23 }, 1, spawn, nav)
    const trace = []
    for (let ms = 50; ms <= 8200; ms += 50) {
      const shots = crowd.respond(ms, () => (ms <= 1100 ? spawn : hidden), nav)
      if (ms > 1100) {
        assert(!shots.some(([, shot]) => shot.hit === 1))
        const patrol = crowd.reactions().filter((r) => r.feet)
        assert(patrol.every((r) => r.angle === undefined))
        trace.push(patrol)
      }
    }
    return trace
  }
  const trail = hiddenWalk([395, 514])
  assert.deepEqual(trail, hiddenWalk([482, 450]))
  assert(trail[0].every((r) => r.searchAt === 1150))
  assert(trail.some((group) => group.some((r) => distance(r.feet, spawn) < 3)))
  assert(trail.some((group) => group.length === 2 && group.every((r) => r.returning)))
  assert.deepEqual(trail.at(-1), [])
})

test('Turning during the final windup can dodge a reply without cancelling pursuit', () => {
  const crowd = encounters()
  crowd.hit({ hit: -7, at: 0 }, 9, spawn, nav)
  for (let ms = 50; ms < 900; ms += 50) {
    crowd.respond(ms, () => spawn, nav)
  }
  const [[id, shot]] = crowd.respond(900, () => [578, 556], nav)
  assert.equal(id, -7)
  assert.equal(shot.hit, undefined)
  assert(Number.isFinite(crowd.reactions()[0].angle))
})

test('Defeated pursuers hold their real position during stagger and respawn on patrol', () => {
  const crowd = encounters()
  crowd.hit({ hit: -7, at: 0 }, 3, spawn, nav)
  for (let ms = 50; ms <= 1100; ms += 50) {
    crowd.respond(ms, () => spawn, nav)
  }
  const [walker] = crowd.reactions()
  assert(distance(walker.feet, routePosition(-7, 1100)) > 10)
  for (const at of [1100, 1200, 1300]) {
    crowd.hit({ hit: -7, at }, 3, spawn, nav)
  }
  assert.deepEqual(pedestrianPositions(1400, crowd.reactions())[6], walker.feet)
  assert.deepEqual(crowd.down(1500), [-7])
  assert.deepEqual(crowd.down(4300), [])
  assert.deepEqual(pedestrianPositions(4300, crowd.reactions())[6], routePosition(-7, 4300))
})
