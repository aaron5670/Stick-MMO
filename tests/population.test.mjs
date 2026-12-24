import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { gangOf } from '../src/core/city/gangs.ts'
import { distance } from '../src/core/city/navigation.ts'
import { pedestrianPositions, routePosition, walkers } from '../src/core/city/pedestrians.ts'
import { shoot } from '../src/core/city/pistol.ts'
import { offDuty } from '../src/core/city/population.ts'
import { focusHeight, places, spawn, streetScale } from '../src/core/city/rift-city.ts'
import { playerShot } from '../src/core/city/rpg.ts'
import { createTravel } from '../src/core/city/travel.ts'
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

test('All 36 street silhouettes take a real pistol hit and either flee or retaliate in solo play', () => {
  const travel = createTravel()
  const at = 50
  const defenders = new Set([-7, -9, -12, -15, -17, -21, -34, -38, -39, -42, -46])
  const crowd = pedestrianPositions(at)
  for (const [id, feet] of walkers(crowd, offDuty)) {
    const solo = startPedestrians()
    const { nav } = travel
    // Pick a clear firing lane that doesn't hit a passing neighbour first.
    const lanes = [
      [60, 0],
      [-60, 0],
      [0, 60],
      [0, -60],
    ]
    const aim = lanes.find(([x, y]) => {
      const from = [feet[0] - x, feet[1] - y]
      return nav.clear(from, feet) && shoot(at, from, [x, y], nav.open, solo.targets(crowd)).hit === id
    })
    assert(aim, `No firing lane to ${id}`)
    travel.sync([feet[0] - aim[0], feet[1] - aim[1]], 0, false, false, 0)
    const advance = () => solo.advance(travel, 0.05, [0, 0])
    advance()
    const shot = playerShot(at, travel.feet, aim, nav, solo.targets(crowd), {})
    solo.hit(shot, travel)
    assert.equal(shot.hit, id)
    assert.equal(shot.remainingHp, 81, String(id))
    const row = advance().reactions.find((r) => r.id === id)
    assert(row, String(id))
    for (let i = 0; i < 17; i += 1) {
      advance()
    }
    const result = advance()
    if (defenders.has(id) || gangOf(id)) {
      assert(
        result.shots.some(([who, reply]) => who === id && reply.hit === 0),
        String(id)
      )
      assert(result.hp < 100)
    } else {
      assert(row.escape && distance(feet, row.escape) > 15, String(id))
      assert(distance(feet, pedestrianPositions(1000, result.reactions)[-id - 1]) > 15)
    }
  }
})

test('Room shots at displayed House Island walkers confirm damage and interrupt their routines', () => {
  const { nav } = createTravel()
  for (const id of [-34, -35]) {
    const city = createCity()
    city.join('hero')
    const destination = [2110, 1374]
    city.input('hero', { seq: 1, path: nav.route(spawn, destination), ride: false })
    for (let tick = 0; tick < 361; tick += 1) {
      city.advance()
    }
    const view = city.snapshot('hero')
    assert.deepEqual(view.feet, destination)
    const cursor = routePosition(id, 18_000)
    city.fire('hero', { cursor, viewTick: view.tick - 1 })
    city.advance()
    const frame = city.snapshot('hero')
    const [, shot] = frame.shots.find(([who]) => who === frame.id)
    assert.equal(shot.hit, id)
    assert.deepEqual(shot.targetFeet, cursor)
    assert(shot.remainingHp > 0 && shot.remainingHp < 108)
    const reaction = frame.reactions.find((r) => r.id === id)
    assert(reaction)
    assert.equal(!!reaction.escape, id === -35)
  }
})
