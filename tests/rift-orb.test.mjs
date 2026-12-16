import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { createTravel } from '../src/core/city/travel.ts'
import { respawnTicks } from '../src/core/protocol.ts'
import { startPedestrians } from '../src/features/pedestrians/index.ts'

test('The offline street equips on contact, moves the orb and starts a fresh life on reset', (t) => {
  t.mock.method(crypto, 'getRandomValues', (values) => values.fill(0))
  const solo = startPedestrians()
  const travel = createTravel()
  const sample = () => solo.advance(travel, 0.05, [0, 0])
  const first = sample().orbPickup
  travel.sync(first, 0, true, false)
  assert.equal(sample().orbAt, undefined)
  travel.sync(first, 0, false, false)
  const view = sample()
  assert.equal(view.orbAt, 150)
  assert.notDeepEqual(view.orbPickup, first)
  assert.equal(sample().orbAt, 150)
  solo.reset()
  assert.equal(solo.advance(createTravel(), 0.05, [0, 0]).orbAt, undefined)
})

test('The room owns orb placement, shot identity, visibility and loss on defeat', (t) => {
  t.mock.method(crypto, 'getRandomValues', (values) => values.fill(0))
  const city = createCity()
  city.join('a')
  city.join('b')
  const first = city.snapshot('a').orbPickup
  assert.deepEqual(city.snapshot('b').orbPickup, first)
  city.input('a', { seq: 1, path: [first], ride: false })
  city.input('b', { seq: 1, path: [[640, 650]], ride: false, orbAt: 1 })
  for (let i = 0; i < 15; i += 1) {
    city.advance()
  }
  const owner = city.snapshot('a')
  const peer = city.snapshot('b')
  assert(owner.orbAt > 0)
  assert.notDeepEqual(owner.orbPickup, first)
  assert.deepEqual(peer.orbPickup, owner.orbPickup)
  assert.equal(peer.orbAt, undefined)
  assert.deepEqual(peer.changed, [[1, 600, 650, false, null, true]])
  city.join('late')
  assert.equal(city.snapshot('late').changed.find(([id]) => id === 1)[5], true)
  city.leave('late')
  city.fire('a', [90, 0])
  city.advance()
  const hit = city.snapshot('b')
  assert.equal(hit.hp, 90)
  assert.equal(hit.shots[0][1].orb, true)
  assert.equal(city.snapshot('b').shots, undefined)
  for (let i = 0; i < 10; i += 1) {
    city.advance()
    city.fire('b', [-90, 0])
    city.advance()
  }
  const defeated = city.snapshot('a')
  assert.equal(defeated.hp, 0)
  assert.equal(defeated.orbAt, undefined)
  assert.equal(city.snapshot('b').changed[0][5], undefined)
  for (let i = 0; i < respawnTicks; i += 1) {
    city.advance()
  }
  assert.equal(city.snapshot('a').hp, 100)
  city.fire('a', [90, 0])
  city.advance()
  assert.equal(city.snapshot('a').shots[0][1].orb, undefined)
})
