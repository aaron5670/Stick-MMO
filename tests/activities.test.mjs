import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { activities, unavailableIds } from '../src/core/city/activities.ts'
import { pedestrianHealth, pedestrianPositions } from '../src/core/city/pedestrians.ts'
import { createTravel } from '../src/core/city/travel.ts'
import { tickMs } from '../src/core/protocol.ts'

const { nav } = createTravel()
function view({ tick, reactions = [], witnesses = [], down = [] }) {
  const stops = new Map()
  const ms = tick * tickMs
  const rows = reactions.concat(witnesses)
  const feet = pedestrianPositions(ms, rows, stops)
  return activities(ms, feet, stops, nav.clear, unavailableIds(down, rows))
}
test('A late arrival and a reconnect see the same station speaker as the original viewer', () => {
  const city = createCity()
  city.join('first')
  for (let ms = 0; ms < 10_800; ms += tickMs) {
    city.advance()
  }
  city.join('late')
  const initial = view(city.snapshot('first'))
  assert.equal(initial.get(-32).kind, 'talk')
  assert.deepEqual(view(city.snapshot('late')), initial)
  city.leave('late')
  for (let i = 0; i < 8; i += 1) {
    city.advance()
  }
  city.join('again')
  const next = view(city.snapshot('again'))
  assert.deepEqual(next, view(city.snapshot('first')))
  assert(next.get(-32).turn > initial.get(-32).turn)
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

test('A late observer sees the same fountain conversation, which yields to a witness reaction', () => {
  const city = createCity(44)
  city.join('first')
  for (let ms = 0; ms < 60_000; ms += tickMs) {
    city.advance()
    const frame = city.snapshot('first')
    const visitors = frame.reactions?.filter((r) => r.ambientTalk)
    if (!visitors?.length) {
      continue
    }
    const pair = visitors.filter((r) => view(frame).get(r.id)?.kind === 'talk')
    if (pair.length !== 2) {
      continue
    }
    city.join('late')
    const late = view(city.snapshot('late'))
    for (const { id } of pair) {
      assert.deepEqual(late.get(id), view(frame).get(id))
    }
    const [speaker, listener] = pair
    const interrupted = view({ ...frame, reactions: [], witnesses: [speaker] })
    assert(!interrupted.has(speaker.id))
    assert.notEqual(interrupted.get(listener.id)?.kind, 'talk')
    return
  }
  assert.fail('No visible fountain conversation')
})
