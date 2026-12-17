import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'

function crossing() {
  const city = createCity()
  city.join('a')
  city.join('b')
  city.advance()
  city.input('b', { seq: 1, axis: [0, 1] })
  for (let i = 0; i < 3; i += 1) {
    city.advance()
  }
  return city
}

test('Moving shooters hit the interpolated position shown between two room ticks', () => {
  const city = crossing()
  city.input('a', { seq: 1, axis: [0, -1] })
  city.fire('a', { cursor: [640, 559.3], viewTick: 1.5, hit: -1, critical: true })
  city.advance()
  const a = city.snapshot('a')
  const b = city.snapshot('b')
  assert.deepEqual(a.shots, b.shots)
  const [[, shot]] = a.shots
  assert.equal(shot.hit, b.id)
  assert.deepEqual(shot.targetFeet, [640, 559.3])
  assert.equal(shot.angle, Math.atan2(559.3 - a.feet[1], 40))
  assert.equal(b.hp, 90)
  assert.equal(shot.critical, undefined)
  assert.ok(b.feet[1] > 580)
})

test('A stale view cannot reach the old position and malformed shots never queue', () => {
  const city = crossing()
  for (const viewTick of [Number.NaN, Number.POSITIVE_INFINITY, -1, 100]) {
    city.fire('a', { cursor: [640, 556], viewTick })
  }
  city.advance()
  city.advance()
  city.fire('a', { cursor: [640, 556], viewTick: 1 })
  city.advance()
  const b = city.snapshot('b')
  assert.equal(b.hp, 100)
  assert.notEqual(b.shots[0][1].hit, b.id)
})

test('The room rolls once per direct headshot, echoes the same result and ignores client damage', (t) => {
  const city = createCity()
  city.join('a')
  city.join('b')
  const roll = t.mock.method(Math, 'random', () => 0.0999)
  city.fire('a', { cursor: [640, 546], viewTick: 0 })
  city.advance()
  const b = city.snapshot('b')
  assert.deepEqual(b.shots, city.snapshot('a').shots)
  assert.equal(b.shots[0][1].critical, true)
  assert.equal(b.hp, 80)
  assert.equal(roll.mock.callCount(), 1)
  city.advance()
  roll.mock.mockImplementation(() => 0.1)
  city.fire('a', { cursor: [640, 546], viewTick: 2, critical: true })
  city.advance()
  const next = city.snapshot('b')
  assert.equal(next.shots[0][1].headshot, true)
  assert.equal(next.shots[0][1].critical, undefined)
  assert.equal(next.hp, 70)
  assert.equal(roll.mock.callCount(), 2)
})
