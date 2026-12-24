import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { distance } from '../src/core/city/navigation.ts'
import { pedestrianPositions, routePosition, walkers } from '../src/core/city/pedestrians.ts'
import { offDuty } from '../src/core/city/population.ts'
import { focusHeight, places, spawn, streetScale } from '../src/core/city/rift-city.ts'
import { startPedestrians } from '../src/features/pedestrians/index.ts'

const positions = pedestrianPositions(0)
function present(down) {
  return Array.from(walkers(positions, down), ([id]) => id)
}
test('Solo and all 64 seats share the same 36 walking IDs through joins and departures', () => {
  const city = createCity()
  const ids = present(offDuty)
  assert.equal(ids.length, 36)
  assert.deepEqual(
    Array.from(startPedestrians().targets(positions), ([id]) => id),
    ids
  )
  for (let n = 1; n <= 64; n += 1) {
    city.join(String(n))
    city.advance()
    assert.deepEqual(present(city.snapshot('1').down), ids)
    assert.deepEqual(present(city.snapshot(String(n)).down), ids)
  }
  for (let n = 64; n > 1; n -= 1) {
    city.leave(String(n))
    assert.deepEqual(present(city.snapshot('1').down), ids)
  }
})

test('All 30 arrival views get traffic, with short gaps at the five hubs', () => {
  const hubs = new Set(['Station Square', 'Casino', 'Corner Diner', 'The Foundry', 'Infinity Pool'])
  const samples = Array.from({ length: 3600 }, (_, i) =>
    Array.from(walkers(pedestrianPositions(i * 1000), offDuty), ([, p]) => p)
  )
  for (const [w, h] of [
    [1152, 768],
    [393, 852],
  ]) {
    const zoom = streetScale(w, h)
    for (const {
      door: [x, y],
      name,
    } of places) {
      let gap = 0
      let longest = 0
      for (const sample of samples) {
        const occupied = sample.some(
          ([a, b]) => Math.abs(a - x) <= w / (2 * zoom) && Math.abs(b - y + focusHeight) <= h / (2 * zoom)
        )
        gap = occupied ? 0 : gap + 1
        longest = Math.max(longest, gap)
      }
      assert(longest <= (hubs.has(name) ? 12 : 40), `${name} at ${w}px empty for ${longest}s`)
    }
  }
})

test('Four nearby players send idle bystanders aside. Three keep the street on its normal route', () => {
  function observe(count) {
    const city = createCity(11)
    for (let i = 0; i < count; i += 1) {
      city.join(String(i))
    }
    for (let i = 0; i < 110; i += 1) {
      city.advance()
    }
    return city.snapshot('0').witnesses?.find((w) => w.emotion === 'curious' && w.action === 'watch')
  }
  assert.equal(observe(3), undefined)
  const move = observe(4)
  assert(move?.feet)
  assert(distance(move.feet, spawn) > distance(routePosition(move.id, move.at), spawn) + 30)
})
