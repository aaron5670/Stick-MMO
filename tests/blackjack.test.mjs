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
    const path = createTravel().nav.route(state(id).feet, [2018, 1254])
    city.input(id, { seq: 1, path, ride: false })
    advance(400)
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

test('both balcony dealers host independent games and show occupied chairs across the aisle', () => {
  const city = createCity(11)
  const state = (id) => city.snapshot(id)
  function advance(count) {
    for (let i = 0; i < count; i += 1) {
      city.advance()
    }
  }
  function sit(id, tier) {
    city.join(id)
    const path = createTravel().nav.route(state(id).feet, [2018, 1254])
    let seq = 1
    city.input(id, { seq, path, ride: false })
    advance(400)
    city.input(id, { casino: true })
    const walk = (axis, ticks) => {
      for (let i = 0; i < ticks; i += 1) {
        seq += 1
        city.input(id, { seq, indoor: true, axis })
        city.advance()
      }
    }
    walk([1, 0], 14)
    walk([0, -1], 38)
    walk([1, 0], 39)
    walk([0, -1], 25)
    walk([-1, 0], tier === 1 ? 29 : 16)
    assert.equal(state(id).blackjack.tier, tier)
    city.input(id, { blackjack: { tier: 3 - tier, play: 'join' } })
    assert.ok(!state(id).blackjack.seats.some((s) => s.id === state(id).id))
    city.input(id, { blackjack: { tier, play: 'join' } })
  }
  sit('one', 1)
  sit('two', 2)
  sit('three', 1)
  sit('four', 2)
  const view = (id) => state(id).blackjack
  const bet = (id, tier, play) => city.input(id, { blackjack: { tier, play, round: view(id).round } })
  assert.deepEqual(view('one').seats, view('three').seats)
  assert.deepEqual(view('two').seats, view('four').seats)
  assert.equal(view('one').seats.length, 2)
  assert.equal(view('two').seats.length, 2)
  assert.deepEqual(
    state('one').guests.map((g) => g[3]),
    [
      [1270, 35],
      [1058, 28],
      [1220, 25],
    ]
  )
  bet('one', 2, 200)
  bet('two', 2, 500)
  assert.equal(view('one').balance, 1000)
  assert.equal(view('two').balance, 10_000)
  bet('one', 1, 500)
  bet('three', 1, 20)
  assert.equal(view('one').phase, 'deal')
  assert.equal(view('two').phase, 'bets')
  bet('two', 2, 5000)
  bet('four', 2, 200)
  assert.equal(view('two').phase, 'deal')
  assert.deepEqual(
    ['one', 'two', 'three', 'four'].map((id) => view(id).balance),
    [500, 5000, 980, 9800]
  )
  city.leave('three')
  assert.equal(view('one').seats.length, 1)
  assert.equal(view('four').seats.length, 2)
  assert.equal(view('four').dealer[1], -1)
})
