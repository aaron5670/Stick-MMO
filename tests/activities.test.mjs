import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { activities } from '../src/core/city/activities.ts'
import { pedestrianHealth, pedestrianPositions } from '../src/core/city/pedestrians.ts'
import { createTravel } from '../src/core/city/travel.ts'
import { tickMs } from '../src/core/protocol.ts'

const { nav } = createTravel()
function view({ tick, reactions = [], down = [] }) {
  const stops = new Map()
  const ms = tick * tickMs
  const feet = pedestrianPositions(ms, reactions, stops)
  return activities(ms, feet, stops, nav.clear, [...down, ...reactions.map((r) => r.id)])
}
test('A late arrival and a reconnect see the same station speaker as the original viewer', () => {
  const city = createCity()
  city.join('first')
  for (let ms = 0; ms < 12_000; ms += tickMs) {
    city.advance()
  }
  city.join('late')
  const initial = view(city.snapshot('first'))
  assert.equal(initial.get(-4).kind, 'talk')
  assert.deepEqual(view(city.snapshot('late')), initial)
  city.leave('late')
  for (let i = 0; i < 8; i += 1) {
    city.advance()
  }
  city.join('again')
  const next = view(city.snapshot('again'))
  assert.deepEqual(next, view(city.snapshot('first')))
  assert(next.get(-4).turn > initial.get(-4).turn)
})
test('Defeat releases the conversation and respawn allows the next walk', () => {
  const health = pedestrianHealth()
  for (let i = 0; i < 4; i += 1) {
    health.apply({ hit: -31, at: 8000 + i * 200 })
  }
  const hidden = view({ tick: 9600 / tickMs, down: health.down(9600) })
  assert(!hidden.has(-31))
  assert.notEqual(hidden.get(-30)?.kind, 'talk')
  const back = view({ tick: 12_000 / tickMs, down: health.down(12_000) })
  assert.equal(back.get(-31).kind, 'walkTogether')
})
