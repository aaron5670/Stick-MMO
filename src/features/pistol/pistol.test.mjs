import assert from 'node:assert/strict'
import test from 'node:test'
import { pedestrianHealth } from '../../core/city/pedestrians.ts'
import { canFire, shoot, shotLife } from '../../core/city/pistol.ts'

import { takeHit } from '../../core/city/player-health.ts'

const open = () => true

test('Damage follows the target at release for both weapons, independent of aim length', () => {
  for (const [distance, pistol, orb] of [
    [10, [10, 27], [20, 36]],
    [85, [10, 27], [20, 36]],
    [132.5, [8, 20], [15, 27]],
    [180, [5, 14], [10, 18]],
    [185, [5, 14], [10, 18]],
  ]) {
    for (const [equipped, [playerLoss, walkerLoss]] of [
      [undefined, pistol],
      [0, orb],
    ]) {
      const fire = (id) => shoot(0, [0, 0], [300, 0], open, [[id, [distance, 0]]], equipped)
      const player = { hp: 100 }
      const hit = fire(1)
      assert.equal(hit.hit, 1)
      takeHit(player, hit, 1)
      assert.equal(player.hp, 100 - playerLoss)
      const walker = fire(-1)
      pedestrianHealth().apply(walker)
      assert.equal(walker.remainingHp, 108 - walkerLoss)
    }
  }
})

test('One immediate shot per press with independent direction and a 100 ms recovery', () => {
  const aim = [150, 0]
  assert(canFire(aim, 0))
  const first = shoot(0, [30, 60], aim, open, [])
  assert.equal(first.at, 0)
  assert.deepEqual(first.from, [54, 60])
  assert(!canFire(aim, 99, first.at))
  assert(canFire(aim, 100, first.at))
  const next = shoot(100, [80, 60], [-100, 0], open, [])
  assert.deepEqual(next.from, [56, 60])
  assert.deepEqual(first.from, [54, 60])
})

test('Visual contact follows the closest figure or scenery, with no sparks on a long miss', () => {
  const aim = [-250, 0]
  const targets = [
    [3, [40, 60]],
    [4, [65, 60]],
    [5, [70, 80]],
  ]
  const release = (mask, actors) => shoot(0, [100, 60], aim, mask, actors)
  assert.equal(release(open, targets).hit, 4)
  assert.equal(release(open, targets.toReversed()).hit, 4)
  const blocked = release(([x]) => x > 84, targets)
  assert.equal(blocked.hit, undefined)
  assert.deepEqual(blocked.to, [84, 60])
  assert.equal(blocked.contact, true)
  assert.equal(release(open, []).contact, false)
})

test('Offline damage applies only to walking pedestrians and retains the full number animation', () => {
  const health = pedestrianHealth()
  for (const hit of [undefined, 1, -3, -1]) {
    const shot = { hit, at: 100 }
    health.apply(shot)
    assert.equal(shot.remainingHp, hit === -1 ? 81 : undefined)
    assert.equal(shotLife(shot), hit === -1 ? 1110 : 720)
  }
})
