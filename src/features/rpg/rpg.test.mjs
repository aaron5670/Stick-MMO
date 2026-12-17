import assert from 'node:assert/strict'
import test from 'node:test'
import { createHearts } from '../../core/city/hearts.ts'
import { distance } from '../../core/city/navigation.ts'
import { canFire, hitDamage, shotIntervalMs, shotLife } from '../../core/city/pistol.ts'
import { createRiftOrb } from '../../core/city/rift-orb.ts'
import { contacts, createRpg, playerShot } from '../../core/city/rpg.ts'
import { createTravel } from '../../core/city/travel.ts'

test('Every RPG spot is reachable, separate from the orb and clear of all heart locations', () => {
  const travel = createTravel()
  const other = Array.from({ length: 11 }, (_, i) => createRiftOrb(() => i).position)
  for (const i of [0, 1, 2]) {
    other.push(...createHearts(() => i).visible(() => true))
  }
  const positions = new Set()
  for (let i = 0; i < 10; i += 1) {
    const { position } = createRpg(() => i)
    assert(travel.nav.open(position))
    assert(travel.walk(position))
    assert(other.every((p) => distance(position, p) > 32))
    positions.add(position.join(','))
  }
  assert.equal(positions.size, 10)
})

test('One collection moves the RPG, swaps equipment and lasts until defeat or another pickup', () => {
  const rpg = createRpg(() => 0)
  const orb = createRiftOrb(() => 0)
  const first = rpg.position
  const owner = { hp: 100, orbAt: 1 }
  const other = { hp: 0 }
  rpg.collect(1, other, first)
  rpg.collect(2, owner, undefined)
  rpg.collect(3, owner, [first[0] + 17, first[1]])
  assert.equal(rpg.position, first)
  other.hp = 100
  rpg.collect(4, owner, [first[0] + 16, first[1]])
  rpg.collect(4, other, first)
  assert.equal(other.rpgAt, undefined)
  assert.equal(owner.orbAt, undefined)
  assert.equal(owner.rpgAt, 4)
  assert.notDeepEqual(first, rpg.position)
  const next = rpg.position
  rpg.collect(5, owner, next)
  rpg.collect(6, owner, undefined)
  assert.equal(rpg.position, next)
  assert.equal(owner.rpgAt, 4)
  orb.collect(7, owner, orb.position)
  assert.equal(owner.rpgAt, undefined)
  assert.equal(owner.orbAt, 7)
  rpg.collect(8, owner, next)
  owner.hp = 0
  rpg.collect(9, owner, undefined)
  assert.equal(owner.rpgAt, undefined)
})

test('A rocket produces one direct hit and a bounded blast with clear sight, even on a long shot', () => {
  const nav = { open: ([x]) => x < 100, clear: (_a, [x]) => x < 100 }
  const launch = (targets) => playerShot(0, [0, 0], [300, 0], nav, targets, { rpgAt: 0 })
  const shot = launch([
    [1, [90, 0]],
    [-1, [84, 34]],
    [2, [84, 35]],
    [3, [104, 0]],
  ])
  assert.deepEqual(
    contacts(shot).map((hit) => hit.hit),
    [1, -1]
  )
  assert(contacts(shot).every((hit) => hit.rpg && hit.contact))
  assert.equal(shotLife(shot), 1190)
  const wall = launch([
    [1, [90, 17]],
    [2, [109, 0]],
  ])
  assert.deepEqual(wall.to, [99, 0])
  assert.deepEqual(
    wall.splash.map((hit) => hit.hit),
    [1]
  )
  const far = playerShot(0, [0, 0], [300, 0], { open: () => true }, [], { rpgAt: 0 })
  assert.deepEqual(far.to, [180, 0])
  assert(far.contact)
  assert.equal(shotIntervalMs({ rpgAt: 0 }), 1200)
  assert(!canFire([1, 0], 1199, 0, { rpg: true }))
  assert(canFire([1, 0], 1200, 0, { rpg: true }))
})

test('RPG damage uses each target’s distance from the shooter, including splash beyond range', () => {
  const nav = { open: () => true, clear: () => true }
  const fire = (targets) => playerShot(0, [0, 0], [300, 0], nav, targets, { rpgAt: 0 })
  for (const [separation, player, walker] of [
    [85, 40, 54],
    [132.5, 30, 41],
    [180, 20, 27],
  ]) {
    const shot = fire([[1, [separation, 0]]])
    assert.equal(hitDamage(shot, 'player'), player)
    assert.equal(hitDamage(shot, 'walker'), walker)
  }
  const blast = fire([
    [-1, [150, 15.4]],
    [-2, [200, 12]],
  ])
  assert.equal(blast.hit, undefined)
  assert.deepEqual(
    blast.splash.map((hit) => hitDamage(hit, 'walker')),
    [35, 27]
  )
})

test('Only a direct rocket strike can be a headshot, never the surrounding blast', () => {
  const nav = { open: () => true, clear: () => true }
  const shot = playerShot(
    0,
    [0, 0],
    [90, -10],
    nav,
    [
      [1, [90, 0]],
      [-1, [98, 10]],
    ],
    { rpgAt: 0 }
  )
  assert.equal(shot.headshot, true)
  assert.equal(shot.splash[0].hit, -1)
  assert.equal(shot.splash[0].headshot, undefined)
})
