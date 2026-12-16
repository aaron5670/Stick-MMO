import assert from 'node:assert/strict'
import test from 'node:test'
import { createHearts } from '../../core/city/hearts.ts'
import { createTravel } from '../../core/city/travel.ts'

test('Every heart location is reachable from Station Square', () => {
  const travel = createTravel()
  const spots = [0, 1, 2].flatMap((index) => createHearts(() => index).visible(() => true))
  assert.equal(new Set(spots.map((point) => point.join(','))).size, 30)
  for (const point of spots) {
    assert(travel.nav.open(point))
    assert(travel.walk(point))
  }
})

test('Only injured walkers collect once and the heart returns elsewhere', () => {
  const hearts = createHearts()
  const all = () => hearts.visible(() => true)
  const [p] = all()
  for (const hp of [0, 100]) {
    const player = { hp }
    hearts.collect(0, player, p)
    assert.equal(player.hp, hp)
  }
  const player = { hp: 40 }
  hearts.collect(0, player, undefined)
  hearts.collect(0, player, [p[0] + 17, p[1]])
  assert.equal(player.hp, 40)
  hearts.collect(0, player, p)
  hearts.collect(0, player, p)
  assert.equal(player.hp, 70)
  assert.deepEqual(player.healing, { at: 0, amount: 30 })
  hearts.collect(1900, player, p)
  assert.equal(player.healing, undefined)
  hearts.advance(11_999)
  assert.equal(all().length, 10 - 1)
  hearts.advance(24_000)
  assert.equal(all().length, 10)
  assert(!all().includes(p))
})
