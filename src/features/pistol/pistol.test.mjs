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
      const fire = (id) => shoot(0, [0, 0], [300, 0], open, [[id, [distance, 0]]], { orbAt: equipped })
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

test('Head, chest and leg clicks follow the visible figure in both directions', () => {
  for (const [id, x] of [
    [1, 100],
    [-1, -100],
  ]) {
    const aim = (y) => shoot(0, [0, 0], [x, y], open, [[id, [x, 0]]])
    assert.equal(aim(-12).hit, id)
    assert.equal(aim(-12).headshot, true)
    assert.equal(aim(-16).hit, undefined)
    for (const y of [0, 8, 18]) {
      assert.equal(aim(y).hit, id)
      assert.equal(aim(y).headshot, undefined)
    }
    assert.equal(aim(24).hit, undefined)
  }
  for (const y of [-100, 100]) {
    const fire = (height) => shoot(0, [0, 0], [0, y - height], open, [[1, [0, y]]])
    assert.equal(fire(8).headshot, true)
    assert.equal(fire(0).hit, 1)
    assert.equal(fire(0).headshot, undefined)
  }
})

test('Shots continue beyond a short cursor and a nearer head intercepts a body shot', () => {
  const targets = [
    [1, [40, 10]],
    [2, [100, 0]],
  ]
  for (const order of [targets, targets.toReversed()]) {
    const shot = shoot(0, [0, 0], [15, 0], open, order)
    assert.equal(shot.hit, 1)
    assert.equal(shot.headshot, true)
    assert.deepEqual(shot.to, [40, 0])
  }
  const cover = ([, y]) => y < 87
  const blocked = shoot(0, [0, 0], [0, 100], cover, [[1, [0, 100]]], { clear: (_, to) => cover(to) })
  assert.equal(blocked.hit, undefined)
  assert.equal(blocked.headshot, undefined)
})

test('Only confirmed headshots double rounded damage, including distant hits and lethal NPC hits', (t) => {
  const roll = t.mock.method(Math, 'random', () => 0)
  for (const [weapon, near, far, walker] of [
    [{}, 20, 10, 54],
    [{ ak: true }, 20, 10, 54],
    [{ orb: true }, 40, 20, 72],
    [{ shotgun: true }, 80, 40, 108],
    [{ rpg: true }, 80, 40, 108],
  ]) {
    const player = { hp: 100 }
    const hit = { ...shoot(0, [0, 0], [32, -8], open, [[1, [32, 0]]]), ...weapon }
    assert.equal(hit.critical, undefined)
    takeHit(player, hit, 1)
    assert.equal(player.hp, 100 - near)
    assert.equal(shotLife(hit), hit.rpg ? 1190 : 1110)
    const distant = { hp: 100 }
    takeHit(distant, { ...weapon, headshot: true, hitDistance: hit.shotgun ? 120 : 180 }, 1)
    assert.equal(distant.hp, 100 - far)
    const npc = { ...shoot(0, [0, 0], [32, -8], open, [[-1, [32, 0]]]), ...weapon }
    pedestrianHealth().apply(npc)
    assert.equal(npc.remainingHp, 108 - walker)
  }
  const ordinary = { hp: 100 }
  takeHit(ordinary, shoot(0, [0, 0], [32, 0], open, [[1, [32, 0]]]), 1)
  assert.equal(ordinary.hp, 90)
  assert.equal(roll.mock.callCount(), 15)
})
