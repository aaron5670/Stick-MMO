import assert from 'node:assert/strict'
import test from 'node:test'
import { createHearts } from '../../core/city/hearts.ts'
import { createKalashnikov } from '../../core/city/kalashnikov.ts'
import { distance } from '../../core/city/navigation.ts'
import { canFire, shotIntervalMs } from '../../core/city/pistol.ts'
import { createRiftOrb } from '../../core/city/rift-orb.ts'
import { createRpg } from '../../core/city/rpg.ts'
import { createTravel } from '../../core/city/travel.ts'

test('All ten Kalashnikov spots are reachable and separate from other pickups', () => {
  const travel = createTravel()
  const other = Array.from({ length: 11 }, (_, i) => createRiftOrb(() => i).position)
  for (let i = 0; i < 10; i += 1) {
    other.push(createRpg(() => i).position)
  }
  for (const i of [0, 1, 2]) {
    other.push(...createHearts(() => i).visible(() => true))
  }
  for (let i = 0; i < 10; i += 1) {
    const p = createKalashnikov(() => i).position
    assert(travel.nav.open(p) && travel.walk(p))
    assert(other.every((q) => distance(p, q) > 32))
    other.push(p)
  }
})
test('Swapping with other pickups, defeat and recovery', () => {
  const rifle = createKalashnikov(() => 0)
  const player = { hp: 100 }
  for (const swap of [createRpg(), createRiftOrb()]) {
    const p = rifle.position
    rifle.collect(0, player, p)
    assert.equal(player.akAt, 0)
    assert.equal(player.rpgAt, undefined)
    assert.equal(player.orbAt, undefined)
    assert.notDeepEqual(rifle.position, p)
    const next = rifle.position
    rifle.collect(1, player, next)
    assert.equal(rifle.position, next)
    swap.collect(2, player, swap.position)
    assert.equal(player.akAt, undefined)
  }
  rifle.collect(3, player, rifle.position)
  player.hp = 0
  rifle.collect(4, player)
  assert.equal(player.akAt, undefined)
  assert.equal(shotIntervalMs(undefined, undefined, 0), 200)
  assert(!canFire([1, 0], 199, 0, false, true))
  assert(canFire([1, 0], 200, 0, false, true))
})
