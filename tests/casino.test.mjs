import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { createTravel } from '../src/core/city/travel.ts'

test('the room requires the door, cancels fire and isolates indoor movement', () => {
  const city = createCity(11)
  city.join('guest')
  const state = () => city.snapshot('guest')
  city.input('guest', { casino: true })
  assert.equal(state().casino, undefined)
  const path = createTravel().nav.route(state().feet, [317, 966])
  city.input('guest', { seq: 1, path, ride: false })
  for (let i = 0; i < 150; i += 1) {
    city.advance()
  }
  city.fire('guest', [100, 0])
  city.input('guest', { casino: true })
  city.advance()
  assert.deepEqual(state().casino, [830, 840])
  city.fire('guest', [100, 0])
  city.input('guest', { seq: 2, axis: [0, -1], indoor: true })
  city.advance()
  const sample = state()
  assert.ok(sample.casino[1] < 840)
  assert.equal(sample.shots?.length ?? 0, 0)
  assert.deepEqual(sample.feet, [317, 966])
  city.input('guest', { casino: false })
  city.fire('guest', [100, 0])
  city.advance()
  const street = state()
  assert.equal(street.casino, undefined)
  assert.ok(street.shots.some(([id]) => id === street.id))
  city.input('guest', { casino: true })
  city.advance()
  assert.deepEqual(state().casino, [830, 840])
})

test('a seat needs proximity, locks movement and is available again after release or disconnect', () => {
  const city = createCity(11)
  function advance(count) {
    for (let i = 0; i < count; i += 1) {
      city.advance()
    }
  }
  for (const id of ['one', 'two']) {
    city.join(id)
    const path = createTravel().nav.route(city.snapshot(id).feet, [317, 966])
    city.input(id, { seq: 1, path, ride: false })
    advance(150)
    city.input(id, { casino: true })
    city.input(id, { seat: 1 })
    assert.equal(city.snapshot(id).seat, undefined)
    city.input(id, { seq: 2, axis: [1, 0], indoor: true })
    advance(10)
    city.input(id, { seq: 3, axis: [1, 0], indoor: true })
    advance(10)
    city.input(id, { seq: 4, axis: [1, 0], indoor: true })
    advance(9)
    city.input(id, { seq: 5, axis: [0, -1], indoor: true })
    advance(7)
    city.input(id, { seq: 6, axis: [0, 0], indoor: true })
    advance(1)
  }
  const before = city.snapshot('one').casino
  city.input('one', { seat: 1 })
  city.input('two', { seat: 1 })
  city.input('one', { seq: 7, axis: [1, 0], indoor: true })
  advance(8)
  assert.equal(city.snapshot('one').seat, 1)
  assert.equal(city.snapshot('two').seat, undefined)
  assert.equal(city.snapshot('two').guests[0][2], 1)
  assert.deepEqual(city.snapshot('one').casino, before)
  city.input('one', { seat: null })
  city.input('two', { seat: 1 })
  assert.equal(city.snapshot('two').seat, 1)
  city.leave('two')
  city.input('one', { seat: 1 })
  assert.equal(city.snapshot('one').seat, 1)
})
