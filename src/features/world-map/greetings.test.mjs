import assert from 'node:assert/strict'
import test from 'node:test'
import { encounters } from '../../core/city/encounters.ts'
import { pedestrianPositions } from '../../core/city/pedestrians.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { greetings } from '../../core/city/social.ts'
import { createTravel } from '../../core/city/travel.ts'

const { nav } = createTravel()
function square(ms, reactions = [], down = [], clear = nav.clear) {
  const stops = new Map()
  const feet = pedestrianPositions(ms, reactions, stops)
  return greetings(ms, feet, stops, clear, down)
}

test('Two walkers meet, face each other, exchange gestures and move on', () => {
  assert.equal(square(1000).size, 0)
  const hello = square(2950)
  const answer = square(4300)
  assert.equal(hello.get(-23).facing, 1)
  assert.equal(hello.get(-24).facing, -1)
  assert(hello.get(-23).turn > 0 && hello.get(-23).turn < 1)
  assert(hello.get(-24).turn < 0)
  assert(answer.get(-23).turn > 1)
  assert(answer.get(-24).turn > 0 && answer.get(-24).turn < 1)
  assert(answer.get(-24).reply)
  assert(!square(5300).has(-23))
  assert(square(10_000).has(-2))
  assert(!square(10_000).has(-10))
  assert.deepEqual(square(2950), hello)
})

test('An encounter, hidden partner or blocked path prevents both halves of a greeting', () => {
  const crowd = encounters()
  crowd.hit({ at: 2900, hit: -23 }, 1, spawn, nav)
  assert.equal(square(2950, crowd.reactions()).size, 0)
  assert.equal(square(2950, [], [-23]).size, 0)
  assert.equal(square(2950, [], [], () => false).size, 0)
  assert(!square(10_000, [{ id: -2, at: 9900, escape: [600, 510] }]).has(-1))
})

test('Rivals cannot socialise and a visitor can only have one conversation at a time', () => {
  const stops = new Map()
  const feet = pedestrianPositions(0)
  for (const [id, x] of [
    [-23, 630],
    [-25, 655],
    [-24, 675],
    [-1, 700],
  ]) {
    stops.set(id, { at: 300, until: 3300 })
    feet[-id - 1] = [x, 520]
  }
  assert.deepEqual([...greetings(1000, feet, stops, nav.clear).keys()], [-23, -24])
})

test('A nearby disturbance interrupts the current greeting without moving crew off patrol', () => {
  const crowd = encounters()
  crowd.hit({ at: 2600 }, 0, spawn, nav)
  assert(square(3200).has(-23))
  crowd.respond(3200, () => spawn, nav)
  const rows = crowd.witnesses()
  assert(!square(3200, rows).has(-23))
  assert.deepEqual(pedestrianPositions(3200, rows)[22], pedestrianPositions(3200)[22])
})
