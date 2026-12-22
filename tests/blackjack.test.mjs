import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { createTravel } from '../src/core/city/travel.ts'

test('the room requires approach, locks seated guests and frees their chairs', () => {
  const city = createCity(11)
  const state = (id) => city.snapshot(id)
  const join = (id) => city.input(id, { blackjack: { play: 'join' } })
  function advance(n) {
    for (let i = 0; i < n; i += 1) {
      city.advance()
    }
  }
  for (const id of ['a', 'b']) {
    city.join(id)
    const path = createTravel().nav.route(state(id).feet, [317, 954])
    city.input(id, { seq: 1, path, ride: false })
    advance(150)
    city.input(id, { casino: true })
    join(id)
    assert.ok(!state(id).blackjack.seats.some((s) => s.id === state(id).id))
    for (const seq of [2, 3]) {
      city.input(id, { seq, indoor: true, axis: [-1, 0] })
      advance(10)
    }
    join(id)
    join(id)
    const feet = state(id).casino
    city.input(id, { seq: 4, indoor: true, axis: [1, 0] })
    advance(8)
    assert.deepEqual(state(id).casino, feet)
  }
  assert.deepEqual(
    state('a').blackjack.seats.map((s) => s.chair),
    [0, 1]
  )
  for (const id of ['a', 'b']) {
    const { round, step } = state(id).blackjack
    city.input(id, { blackjack: { play: id === 'a' ? 10 : 20, round, step } })
  }
  advance(1)
  const a = state('a').blackjack
  const b = state('b').blackjack
  assert.deepEqual(a.seats, b.seats)
  assert.equal(a.dealer[1], -1)
  assert.equal(a.balance, 90)
  assert.equal(b.balance, 80)
  city.leave('b')
  assert.equal(state('a').blackjack.seats.length, 1)
  city.input('a', { casino: false })
  assert.equal(state('a').blackjack, undefined)
  city.input('a', { casino: true })
  assert.deepEqual(state('a').blackjack.seats, [])
})
