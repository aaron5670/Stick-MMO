import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { createTravel } from '../src/core/city/travel.ts'
import { startPedestrians } from '../src/features/pedestrians/index.ts'

test('Standalone equips the shotgun, moves its pickup and resets on leaving', (t) => {
  t.mock.method(crypto, 'getRandomValues', (a) => a.fill(43))
  const solo = startPedestrians()
  const travel = createTravel()
  const sample = () => solo.advance(travel, 0.05, [0, 0])
  const first = sample().shotgunPickup
  travel.sync(first, 0, false, false)
  const view = sample()
  assert.equal(view.shotgunAt, 100)
  assert.notDeepEqual(view.shotgunPickup, first)
  solo.reset()
  assert.equal(solo.advance(createTravel(), 0.05, [0, 0]).shotgunAt, undefined)
})

test('Room announces the shotgun and delivers one event per 18 ticks even when pressed early', (t) => {
  t.mock.method(crypto, 'getRandomValues', (a) => a.fill(43))
  const city = createCity(3)
  city.join('a')
  city.join('b')
  const first = city.snapshot('a').shotgunPickup
  assert.deepEqual(city.snapshot('b').shotgunPickup, first)
  city.input('a', { seq: 1, path: [first], ride: false })
  for (let i = 0; i < 17; i += 1) {
    city.advance()
  }
  assert(city.snapshot('a').shotgunAt > 0)
  assert.equal(city.snapshot('b').changed.find(([id]) => id === 1)[5], 'shotgun')
  city.join('late')
  assert.equal(city.snapshot('late').changed.find(([id]) => id === 1)[5], 'shotgun')
  city.leave('late')
  const shots = []
  for (let i = 0; i < 19; i += 1) {
    city.fire('a', [10, -68])
    city.advance()
    const peer = city.snapshot('b')
    for (const [id, shot] of peer.shots ?? []) {
      if (id === 1) {
        assert.equal(shot.shotgun, true)
        assert.equal(shot.hit, 2)
        shots.push(i)
      }
    }
  }
  assert.deepEqual(shots, [0, 18])
  assert.equal(city.snapshot('b').hp, 20)
})
