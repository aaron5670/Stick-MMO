import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { createTravel } from '../src/core/city/travel.ts'

test('three room guests must walk to the same wheel, stay put while playing and release podiums on exit', () => {
  const city = createCity(11)
  const view = (id) => city.snapshot(id)
  const send = (id, fortune) => city.input(id, { fortune })
  function visit(id) {
    city.join(id)
    const path = createTravel().nav.route(view(id).feet, [2018, 1254])
    let seq = 1
    city.input(id, { seq, path, ride: false })
    for (let i = 0; i < 400; i += 1) {
      city.advance()
    }
    city.input(id, { casino: true })
    send(id, 'join')
    assert.ok(!view(id).fortune.seats.some((s) => s.id === view(id).id))
    function walk(axis, ticks) {
      for (let i = 0; i < ticks; i += 1) {
        seq += 1
        city.input(id, { seq, indoor: true, axis })
        city.advance()
      }
    }
    walk([1, 0], 14)
    walk([0, -1], 38)
    send(id, 'join')
    const feet = view(id).casino
    walk([0, 1], 5)
    assert.deepEqual(view(id).casino, feet)
  }
  const guests = ['a', 'b', 'c']
  guests.forEach(visit)
  const show = () => view('a').fortune
  assert.deepEqual(
    show().seats.map((s) => s.id),
    guests.map((id) => view(id).id)
  )
  const { round } = show()
  for (const id of guests) {
    send(id, { round, move: { spot: 5, chip: 5 } })
    send(id, { round, move: 'ready' })
  }
  assert.equal(show().phase, 'spinning')
  assert.deepEqual(view('c').fortune, show())
  assert.equal(show().balance, 95)
  city.leave('b')
  assert.equal(show().seats[1].id, -2)
  city.input('c', { casino: false })
  assert.equal(show().seats[2].id, -3)
  assert.equal(view('c').fortune, undefined)
  send('a', 'leave')
  assert.ok(show().seats.every((s) => s.id < 0))
})
