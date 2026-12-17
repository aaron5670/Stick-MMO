import assert from 'node:assert/strict'
import test from 'node:test'
import { createHearts } from '../../core/city/hearts.ts'
import { createKalashnikov } from '../../core/city/kalashnikov.ts'
import { distance } from '../../core/city/navigation.ts'
import { canFire, hitDamage, shotIntervalMs, shotLife } from '../../core/city/pistol.ts'
import { createRiftOrb } from '../../core/city/rift-orb.ts'
import { createRpg } from '../../core/city/rpg.ts'
import { createShotgun, spread } from '../../core/city/shotgun.ts'
import { createTravel } from '../../core/city/travel.ts'

test('All ten shotgun spots are reachable and separate from other pickups', () => {
  const travel = createTravel()
  const other = Array.from({ length: 11 }, (_, i) => createRiftOrb(() => i).position)
  for (let i = 0; i < 10; i += 1) {
    other.push(createKalashnikov(() => i).position)
    other.push(createRpg(() => i).position)
  }
  for (const i of [0, 1, 2]) {
    other.push(...createHearts(() => i).visible(() => true))
  }
  for (let i = 0; i < 10; i += 1) {
    const p = createShotgun(() => i).position
    assert(travel.nav.open(p) && travel.walk(p))
    assert(other.every((q) => distance(p, q) > 32))
    other.push(p)
  }
})
test('Swapping with other pickups, defeat and recovery', () => {
  const gun = createShotgun(() => 0)
  const player = { hp: 100 }
  for (const swap of [createRpg(), createKalashnikov(), createRiftOrb()]) {
    const p = gun.position
    gun.collect(0, player, p)
    assert.equal(player.shotgunAt, 0)
    assert.equal(player.akAt, undefined)
    assert.equal(player.rpgAt, undefined)
    assert.equal(player.orbAt, undefined)
    assert.notDeepEqual(gun.position, p)
    const next = gun.position
    gun.collect(1, player, next)
    assert.equal(gun.position, next)
    swap.collect(2, player, swap.position)
    assert.equal(player.shotgunAt, undefined)
  }
  gun.collect(3, player, gun.position)
  player.hp = 0
  gun.collect(4, player)
  assert.equal(player.shotgunAt, undefined)
  assert.equal(shotIntervalMs({ shotgunAt: 0 }), 900)
  assert(!canFire([1, 0], 899, 0, { shotgun: true }))
  assert(canFire([1, 0], 900, 0, { shotgun: true }))
})

test('Five independent paths stop at cover, share a release and never double-count a target', () => {
  const actors = [
    [1, [37, -14]],
    [2, [90, 26]],
    [3, [90, -26]],
    [4, [90, 0]],
  ]
  const volley = spread(0, [0, 0], [1, 0], ([x, y]) => x < 60 || y >= 0, actors)
  assert.equal(volley.pellets.length, 4)
  assert.equal(volley.hit, 1)
  assert.deepEqual(
    volley.splash.map(({ hit }) => hit),
    [2]
  )
  assert.equal(hitDamage(volley, 'walker'), 54)
  assert.equal(hitDamage(volley, 'player'), 40)
  assert.equal(shotLife(volley), 1110)
})

test('Off-centre hits survive a centre miss, with distance falloff and a hard cutoff', () => {
  const shot = spread(0, [0, 0], [500, 0], () => true, [
    [1, [121, 0]],
    [2, [115, 33]],
  ])
  assert.equal(shot.contact, false)
  assert.deepEqual(shot.to, [120, 0])
  assert.equal(shot.splash.length, 1)
  const [side] = shot.splash
  assert.equal(side.hit, 2)
  assert.equal(hitDamage(side, 'walker'), 27)
  assert.equal(hitDamage(side, 'player'), 20)
  assert.equal(shotLife(shot), 1110)
})
