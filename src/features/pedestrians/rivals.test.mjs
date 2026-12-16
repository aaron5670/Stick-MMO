import assert from 'node:assert/strict'
import test from 'node:test'
import { encounters } from '../../core/city/encounters.ts'
import { gangOf } from '../../core/city/gangs.ts'
import { routePosition } from '../../core/city/pedestrians.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'
import { startPedestrians } from './index.ts'

const { nav } = createTravel()
const crosswalk = -27
const foundry = -28
const noPlayers = () => assert.fail('A rival must never be resolved as a player')
const blocked = { ...nav, clear: () => false }

test('Only visible rival patrols start a duel, break it on lost sight and take a breather', () => {
  const crowd = encounters()
  const step = (ms, streets = nav) => crowd.respond(ms, noPlayers, streets)
  step(0)
  assert.deepEqual(crowd.reactions(), [])
  step(7450, blocked)
  assert.deepEqual(crowd.reactions(), [])
  step(7650)
  assert.deepEqual(crowd.reactions(), [
    { id: crosswalk, at: 7650 },
    { id: foundry, at: 7650 },
  ])
  assert.deepEqual(step(7700), [])
  assert.deepEqual(step(7750, blocked), [])
  step(7850)
  assert.deepEqual(crowd.reactions(), [])
})

test('Idle standalone patrols exchange real damage on both sides of the bridge and leave the hero alone', () => {
  const solo = startPedestrians()
  const travel = createTravel(nav)
  const firstHp = new Map([
    [crosswalk, 85],
    [foundry, 86],
    [-29, 81],
    [-26, 81],
  ])
  const hits = new Map()
  for (let ms = 50; ms <= 14_000; ms += 50) {
    const frame = solo.advance(travel, 0.05, [0, 0])
    assert.equal(frame.hp, 100)
    for (const [source, shot] of frame.shots) {
      assert.notEqual(gangOf(source), gangOf(shot.hit))
      if (!hits.has(source)) {
        assert.equal(shot.remainingHp, firstHp.get(source))
        hits.set(source, shot.hit)
      }
    }
  }
  assert.deepEqual(
    hits,
    new Map([
      [crosswalk, foundry],
      [foundry, crosswalk],
      [-29, -26],
      [-26, -29],
    ])
  )
  solo.reset()
  assert.deepEqual(solo.advance(travel, 0.05, [0, 0]).reactions, [])
})

test('Player aggression interrupts a duel and does not leave a rival attacking the new defender', () => {
  for (const attacker of [0, 8]) {
    const crowd = encounters()
    crowd.respond(7550, noPlayers, nav)
    crowd.hit({ at: 7650, hit: crosswalk }, attacker, spawn, nav)
    assert.deepEqual(crowd.reactions(), [{ id: crosswalk, at: 7650, feet: routePosition(crosswalk, 7650) }])
    const replies = crowd.respond(8550, (id) => (id === attacker ? spawn : undefined), nav)
    assert.deepEqual(
      replies.map(([id, shot]) => [id, shot.hit]),
      [[crosswalk, attacker]]
    )
  }
})

test('Backup takes priority over a rivalry without extending an existing player encounter', () => {
  const crowd = encounters()
  const visitor = routePosition(-25, 10_000)
  crowd.respond(9000, noPlayers, nav)
  assert.deepEqual(
    crowd.reactions().map((r) => r.id),
    [-29, -26]
  )
  crowd.hit({ at: 10_050, hit: -25 }, 1, visitor, nav)
  crowd.hit({ at: 10_100, hit: -26 }, 2, visitor, nav)
  assert.deepEqual(crowd.reactions(), [
    { id: -25, at: 10_050, feet: routePosition(-25, 10_050) },
    { id: -26, at: 10_050, feet: routePosition(-26, 10_050) },
  ])
  const releases = crowd.respond(11_200, () => visitor, nav)
  assert.deepEqual(
    releases.map(([id, shot]) => [id, shot.hit]),
    [
      [-25, 1],
      [-26, 1],
    ]
  )
})
