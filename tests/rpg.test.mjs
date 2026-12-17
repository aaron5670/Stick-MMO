import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { playerShot } from '../src/core/city/rpg.ts'
import { createTravel } from '../src/core/city/travel.ts'
import { respawnTicks } from '../src/core/protocol.ts'
import { startPedestrians } from '../src/features/pedestrians/index.ts'

test('Standalone RPG splash scores both walkers once and reset clears equipment', (t) => {
  t.mock.method(crypto, 'getRandomValues', (a) => a.fill(44))
  const travel = createTravel()
  const scores = []
  const solo = startPedestrians(undefined, (points) => scores.push(points))
  const sample = () => solo.advance(travel, 0.05, [0, 0])
  const first = sample().rpgPickup
  travel.sync(first, 0, false, false)
  const view = sample()
  assert.equal(view.rpgAt, 100)
  assert.notDeepEqual(view.rpgPickup, first)
  for (const at of [100, 1300]) {
    const shot = playerShot(
      at,
      travel.feet,
      [100, 0],
      travel.nav,
      [
        [-1, [600, 556]],
        [-2, [600, 570]],
      ],
      view
    )
    solo.hit(shot, travel)
    const hp = at === 100 ? 54 : 0
    assert.equal(shot.remainingHp, hp)
    assert.equal(shot.splash[0].remainingHp, hp)
  }
  assert.deepEqual(scores, [1, 2])
  assert.equal(sample().kills, 2)
  solo.reset()
  assert.equal(solo.advance(createTravel(), 0.05, [0, 0]).rpgAt, undefined)
})

test('The room shares one rocket and blast, enforces cooldown and restores the pistol on respawn', (t) => {
  t.mock.method(crypto, 'getRandomValues', (a) => a.fill(44))
  const city = createCity(3)
  for (const name of ['a', 'b', 'c']) {
    city.join(name)
  }
  const first = city.snapshot('a').rpgPickup
  assert.deepEqual(city.snapshot('b').rpgPickup, first)
  city.input('a', { seq: 1, path: [first], ride: false })
  city.input('c', { seq: 1, path: [[630, 532]], ride: false, rpgAt: 1 })
  for (let i = 0; i < 13; i += 1) {
    city.advance()
  }
  assert(city.snapshot('a').rpgAt > 0)
  assert.equal(city.snapshot('c').rpgAt, undefined)
  assert.equal(city.snapshot('b').changed.find(([id]) => id === 1)[5], 'rpg')
  city.join('late')
  assert.equal(city.snapshot('late').changed.find(([id]) => id === 1)[5], 'rpg')
  city.leave('late')
  city.fire('a', [150, 0])
  city.advance()
  const peer = city.snapshot('b')
  // The direct target is 110 pixels away and the splash target is roughly 103 pixels away.
  assert.equal(peer.hp, 65)
  assert.equal(city.snapshot('c').hp, 64)
  assert.equal(city.snapshot('a').hp, 100)
  assert.equal(peer.shots.length, 1)
  assert.equal(peer.shots[0][1].rpg, true)
  assert.equal(peer.shots[0][1].splash[0].hit, 3)
  assert.equal(city.snapshot('b').shots, undefined)
  city.advance()
  city.fire('a', [150, 0])
  city.advance()
  assert.equal(city.snapshot('b').hp, 65)
  // Arrive two ticks early. The next launch still occurs exactly 24 ticks after the first.
  for (let i = 0; i < 19; i += 1) {
    city.advance()
  }
  city.fire('a', [150, 0])
  city.advance()
  city.advance()
  assert.equal(city.snapshot('b').hp, 65)
  city.advance()
  const second = city.snapshot('b')
  assert.equal(second.hp, 30)
  assert.equal(second.shots[0][1].at - peer.shots[0][1].at, 1200)
  // Step below the alerted crew so they do not intercept the return shots.
  city.input('b', { seq: 1, axis: [0, 1] })
  city.advance()
  city.advance()
  city.input('b', { seq: 2, axis: [0, 0] })
  for (let i = 0; i < 12; i += 1) {
    city.fire('b', [-110, 0])
    city.advance()
    city.advance()
  }
  const lost = city.snapshot('a')
  assert.equal(lost.hp, 0)
  assert.equal(lost.rpgAt, undefined)
  for (let i = 0; i < respawnTicks; i += 1) {
    city.advance()
  }
  city.fire('a', [150, 0])
  city.advance()
  const fresh = city.snapshot('a')
  assert.equal(fresh.hp, 100)
  assert.equal(fresh.shots[0][1].rpg, undefined)
})
