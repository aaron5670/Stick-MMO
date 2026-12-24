import assert from 'node:assert/strict'
import test from 'node:test'
import { encounters } from '../../core/city/encounters.ts'
import { routePosition } from '../../core/city/pedestrians.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'
import { startPedestrians } from './index.ts'

const { nav } = createTravel()
const flip = -23
const bean = -24

test('Either Crosswalk member can alert their partner without hurting them or calling distant members', () => {
  for (const [victim, partner] of [
    [flip, bean],
    [bean, flip],
  ]) {
    const crowd = encounters()
    const first = { hit: victim, at: 0 }
    crowd.hit(first, 9, spawn, nav)
    assert.equal(first.remainingHp, 81)
    assert.deepEqual(
      crowd.reactions().map((r) => r.id),
      [victim, partner]
    )
    const advance = (ms) => crowd.respond(ms, () => spawn, nav).map(([id, shot]) => [id, shot.hit])
    assert.deepEqual(advance(850), [])
    assert.deepEqual(advance(900), [[victim, 9]])
    const followUp = { hit: partner, at: 1000 }
    crowd.hit(followUp, 10, spawn, nav)
    assert.equal(followUp.remainingHp, 81)
    assert.deepEqual(advance(1150), [[partner, 9]])
    assert.deepEqual(advance(4000), [
      [victim, 9],
      [partner, 9],
    ])
    assert.deepEqual(advance(16_000), [])
    assert(crowd.reactions().every((r) => r.returning))
    crowd.hit({ hit: victim, at: 16_200 }, 10, spawn, nav)
    assert.deepEqual(advance(17_100), [[victim, 10]])
  }
})

test('Standalone encounters count each reply once and search when the player leaves sight', () => {
  const solo = startPedestrians()
  const travel = createTravel(nav)
  const step = () => solo.advance(travel, 0.05, [0, 0])
  solo.hit({ hit: flip, at: 0 }, travel)
  for (let i = 1; i <= 23; i += 1) {
    const { hp } = step()
    assert.equal(hp, 100 - 10 * Number(i >= 18) - 10 * Number(i >= 23))
  }
  travel.sync([485, 470], 1.15, false, false)
  const search = step()
  assert.equal(search.reactions.length, 2)
  assert(search.reactions.every((r) => r.searchAt === 1200 && r.angle === undefined))
  travel.sync(spawn, 1.2, false, false)
  assert(step().reactions.every((r) => r.searchAt === undefined))
  for (let i = 0; i < 14; i += 1) {
    assert.equal(step().hp, 80)
  }
  assert.equal(step().hp, 70)
})

test('A defeated member cannot answer until respawn, even during the last stagger', () => {
  const crowd = encounters()
  for (const at of [0, 100, 200, 300]) {
    crowd.hit({ hit: flip, at }, 1, spawn, nav)
  }
  crowd.hit({ hit: bean, at: 350 }, 1, spawn, nav)
  assert.equal(crowd.reactions().find((r) => r.id === flip).angle, undefined)
  assert.deepEqual(crowd.down(500), [flip])
  assert.deepEqual(
    crowd.reactions().map((r) => r.id),
    [bean]
  )
  assert.deepEqual(
    crowd.respond(1150, () => spawn, nav).map(([id]) => id),
    [bean]
  )
  crowd.down(4100)
  crowd.respond(4100, () => spawn, nav)
  crowd.hit({ hit: bean, at: 4200 }, 1, spawn, nav)
  assert.deepEqual(
    crowd.reactions().map((r) => r.id),
    [bean, flip]
  )
})

test('Foundry members react together and the isolated station patrol stays solo at a distance', () => {
  const crowd = encounters()
  crowd.hit({ hit: -1, at: 0 }, 1, routePosition(-1, 0), nav)
  assert.deepEqual(
    crowd.reactions().map((r) => r.id),
    [-1]
  )
  const visitor = [3300, 645]
  crowd.hit({ hit: -25, at: 0 }, 2, visitor, nav)
  assert.deepEqual(
    crowd.reactions().map((r) => r.id),
    [-1, -25, -26]
  )
  const locate = (id) => (id === 2 ? visitor : undefined)
  assert.deepEqual(
    crowd.respond(1150, locate, nav).map(([id, shot]) => [id, shot.hit]),
    [
      [-25, 2],
      [-26, 2],
    ]
  )
})

test('Proximity uses the struck member at impact and never spreads through a helper', () => {
  // At eight seconds the station walker is near Flip, beyond Bean's radius.
  const crowd = encounters()
  crowd.hit({ hit: bean, at: 8000 }, 1, spawn, nav)
  assert.deepEqual(
    crowd.reactions().map((r) => r.id),
    [bean, flip]
  )
  const group = encounters()
  group.hit({ hit: flip, at: 8000 }, 1, spawn, nav)
  assert.deepEqual(
    group.reactions().map((r) => r.id),
    [flip, bean, -1]
  )
  const replies = []
  for (let ms = 8000; ms <= 9400; ms += 50) {
    for (const [id] of group.respond(ms, () => spawn, nav)) {
      replies.push([ms, id])
    }
  }
  assert.deepEqual(replies, [
    [8900, flip],
    [9150, bean],
    [9400, -1],
  ])
})
