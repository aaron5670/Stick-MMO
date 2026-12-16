import assert from 'node:assert/strict'
import test from 'node:test'
import { createHearts } from '../../core/city/hearts.ts'
import { distance } from '../../core/city/navigation.ts'
import { pedestrianHealth } from '../../core/city/pedestrians.ts'
import { shotIntervalMs } from '../../core/city/pistol.ts'
import { createRiftOrb } from '../../core/city/rift-orb.ts'
import { createTravel } from '../../core/city/travel.ts'

test('All orb spots are reachable and clear of every heart', () => {
  const travel = createTravel()
  const hearts = [0, 1, 2].flatMap((i) => createHearts(() => i).visible(() => true))
  const spots = new Set()
  for (let i = 0; i < 11; i += 1) {
    const { position } = createRiftOrb(() => i)
    assert(travel.nav.open(position))
    assert(travel.walk(position))
    assert(hearts.every((heart) => distance(heart, position) > 32))
    spots.add(position.join(','))
  }
  assert.equal(spots.size, 11)
})

test('One living walker wins a contested orb, which immediately moves and skips current owners', () => {
  const orb = createRiftOrb((limit) => limit - 1)
  const first = orb.position
  const player = { hp: 100 }
  const other = { hp: 0 }
  orb.collect(0, other, first)
  orb.collect(0, player, undefined)
  orb.collect(0, player, [first[0] + 17, first[1]])
  assert.equal(orb.position, first)
  orb.collect(50, player, [first[0] + 16, first[1]])
  const second = orb.position
  assert.notDeepEqual(second, first)
  other.hp = 100
  orb.collect(50, other, first)
  orb.collect(100, player, second)
  orb.collect(150, player, undefined)
  assert.equal(orb.position, second)
  assert.equal(other.orbAt, undefined)
  assert.equal(player.orbAt, 50)
  assert.equal(shotIntervalMs(player.orbAt), 400)
  player.hp = 0
  orb.collect(200, player, second)
  assert.equal(player.orbAt, undefined)
  assert.equal(shotIntervalMs(player.orbAt), 800)
  orb.collect(250, other, second)
  assert.equal(other.orbAt, 250)
})

test('Three pulses defeat a walker and mixed damage stops at zero after respawn', () => {
  const health = pedestrianHealth()
  function hit(at, orb) {
    const shot = { at, hit: -1, orb }
    health.apply(shot)
    return shot.remainingHp
  }
  assert.deepEqual([hit(0, true), hit(400, true), hit(800, true)], [72, 36, 0])
  assert.deepEqual(health.down(1000), [-1])
  assert.deepEqual(health.down(3800), [])
  assert.deepEqual([hit(3800), hit(4600), hit(5400), hit(5800, true)], [81, 54, 27, 0])
  assert.deepEqual(health.down(6000), [-1])
})
