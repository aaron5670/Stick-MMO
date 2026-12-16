import assert from 'node:assert/strict'
import test from 'node:test'
import { encounters } from '../../core/city/encounters.ts'
import { distance } from '../../core/city/navigation.ts'
import { pedestrianPositions, routePosition } from '../../core/city/pedestrians.ts'
import { personality } from '../../core/city/personalities.ts'
import { people, spawn } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'
import { witnesses } from '../../core/city/witnesses.ts'

const { nav } = createTravel()
test('Profiles are stable, varied within types and bounded', () => {
  const profiles = people.map((_, i) => personality(-i - 1))
  assert.equal(new Set(profiles.map((p) => p.kind)).size, 10)
  assert.equal(new Set(profiles.map((p) => p.courage)).size, people.length)
  for (const [i, p] of profiles.entries()) {
    assert.equal(personality(-i - 1), p)
    const { kind, ...traits } = p
    assert(kind)
    assert.equal(Object.keys(traits).length, 8)
    assert(Object.values(traits).every((v) => v >= 0 && v <= 1))
  }
})

test('Station Square witnesses react at different times and recover', () => {
  const crowd = encounters()
  crowd.hit({ at: 1150 }, 0, spawn, nav)
  const seen = new Map()
  for (let ms = 1150; ms <= 8150; ms += 50) {
    crowd.respond(ms, () => spawn, nav)
    for (const row of crowd.witnesses()) {
      assert(ms > 1150)
      if (!seen.has(row.id)) {
        seen.set(row.id, ms)
      }
    }
  }
  assert(new Set(seen.values()).size >= 2)
  assert.deepEqual(crowd.witnesses(), [])
})

test('A direct hit takes over at the displaced feet, even around a corner', () => {
  const crowd = encounters()
  const origin = [489, 1020]
  crowd.hit({ at: 1700 }, 0, origin, nav)
  for (let t = 1700; t <= 2900; t += 50) {
    crowd.respond(t, () => origin, nav)
  }
  let previous = crowd.witnesses().find((row) => row.id === -11).feet
  crowd.hit({ at: 2900, hit: -11 }, 0, origin, nav)
  assert(!crowd.witnesses().some((row) => row.id === -11))
  for (let t = 2900; t <= 6900; t += 25) {
    const next = pedestrianPositions(t, crowd.reactions()).at(10)
    assert(nav.clear(previous, next))
    assert(distance(previous, next) < 6)
    previous = next
  }
  assert.deepEqual(previous, routePosition(-11, 6900))
})

test('One event produces a sprint, a quiet approach and a watch without recruiting distant patrols', () => {
  const crowd = encounters()
  crowd.hit({ at: 1000 }, 0, spawn, nav)
  const actions = new Set()
  const emotions = new Set()
  for (let t = 1000; t < 5000; t += 50) {
    crowd.respond(t, () => spawn, nav)
    for (const row of crowd.witnesses()) {
      assert(![-25, -26, -29].includes(row.id))
      if (row.action === 'investigate') {
        assert(t >= row.at + 1350)
      }
      actions.add(row.action)
      emotions.add(row.emotion)
    }
  }
  assert.deepEqual(actions, new Set(['freeze', 'flee', 'watch', 'investigate', 'resume']))
  for (const emotion of ['surprised', 'curious', 'recovering', 'frightened']) {
    assert(emotions.has(emotion))
  }
})

test('Further disturbances cancel curiosity without restarting the reaction', () => {
  const crowd = encounters()
  let onset
  for (let t = 1000; t < 5000; t += 50) {
    if (t === 1000 || t === 1850) {
      crowd.hit({ at: t }, 0, spawn, nav)
    }
    crowd.respond(t, () => spawn, nav)
    const watcher = crowd.witnesses().find((row) => row.id === -7)
    if (watcher) {
      onset ??= watcher.at
      assert.equal(watcher.at, onset)
      assert.notEqual(watcher.action, 'investigate')
    }
  }
  assert(onset)
})

test('A visible runner can alert a neighbour beyond hearing, but secondary flight cannot relay', () => {
  const source = [390, 430]
  const ambient = witnesses(() => true)
  ambient.notice(0, source, nav.clear)
  assert(distance(routePosition(-33, 0), source) > 165)
  for (let t = 0; t <= 1100; t += 50) {
    ambient.step(t, nav)
  }
  assert(ambient.sample().some((row) => row.id === -33))
  const indirect = witnesses(() => true)
  indirect.notice(0, routePosition(-2, 0), nav.clear, true)
  let fled = false
  for (let t = 0; t < 2500; t += 50) {
    indirect.step(t, nav)
    for (const row of indirect.sample()) {
      assert(distance(routePosition(row.id, 0), routePosition(-2, 0)) <= 76)
      fled ||= row.action === 'flee'
    }
  }
  assert(fled)
  const blocked = witnesses(() => true)
  blocked.notice(0, source, () => false, true)
  blocked.step(700, nav)
  assert.deepEqual(blocked.sample(), [])
})

test('Repeated incidents across the city stay on pavement and release every temporary detour', () => {
  const ambient = witnesses(() => true)
  let last = pedestrianPositions(0)
  for (let t = 50; t <= 180_000; t += 50) {
    if (t % 500 === 0 && t < 165_000) {
      ambient.notice(t, routePosition(-1 - ((t / 500) % people.length), t), nav.clear)
    }
    ambient.step(t, nav)
    const rows = ambient.sample()
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length)
    const now = pedestrianPositions(t, rows)
    for (const [i, p] of now.entries()) {
      assert(distance(last[i], p) < 9)
      assert(nav.open(p))
    }
    last = now
  }
  assert.deepEqual(ambient.sample(), [])
})
