import assert from 'node:assert/strict'
import test from 'node:test'
import { encounters } from '../../core/city/encounters.ts'
import { gangOf } from '../../core/city/gangs.ts'
import { distance } from '../../core/city/navigation.ts'
import { routePosition } from '../../core/city/pedestrians.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'
import { events } from './definitions.ts'
import { cityDirector } from './index.ts'

const { nav } = createTravel()
const near = (p) => distance(p, spawn) < 240
const ambient = (r) => r.ambientUntil !== undefined
function tick(crowd, ms) {
  crowd.down(ms)
  crowd.respond(ms, () => spawn, nav)
  return crowd.street(ms, nav, near)
}

function monitor() {
  const active = new Map()
  const counts = {}
  const ready = new Map()
  const used = new Set()
  const starts = []
  let peak = 0
  let interrupted = 0
  function observe(id, phase, ms, cast) {
    const event = events.find((e) => e.id === id)
    if (phase === 'travel') {
      assert(ms >= (ready.get(id) ?? 0))
      assert.notEqual(starts.at(-1)?.id, id)
      for (const other of active.values()) {
        assert(distance(event.beats[0].slots[0], other.event.beats[0].slots[0]) >= 300)
      }
      active.set(id, { event, ms })
      peak = Math.max(peak, active.size)
      assert(peak <= 2)
      starts.push({ id, ms, cast })
      counts[id] = (counts[id] ?? 0) + 1
      for (const visitor of cast) {
        used.add(visitor)
      }
    } else if (phase === 'done') {
      assert.deepEqual(cast, [], 'Every visitor must rejoin before timeout')
      assert(ms - active.get(id).ms <= 60_000)
      active.delete(id)
      ready.set(id, ms + event.cooldown)
    } else if (phase === 'interrupt') {
      interrupted += 1
    }
  }
  function report() {
    assert.equal(active.size, 0)
    assert.equal(Object.keys(counts).length, events.length)
    assert(interrupted > 0)
    const gaps = starts.slice(1).map(({ ms }, i) => ms - starts[i].ms)
    return {
      counts,
      peak,
      interrupted,
      used: used.size,
      starts: starts.length,
      assignments: starts.flatMap((s) => s.cast).length,
      minGap: Math.min(...gaps),
      maxGap: Math.max(...gaps),
    }
  }
  return { observe, report }
}

for (const seed of [42, 11, 38]) {
  test(`One hour with live rivalries keeps visits continuous and exclusive (seed ${seed})`, () => {
    const { observe, report } = monitor()
    let accepting = true
    const crowd = encounters(cityDirector({ seed, observe, available: () => accepting }))
    let participants = 0
    let previous = new Map()
    const costs = []
    for (let ms = 50; ms <= 3_660_000; ms += 50) {
      accepting = ms <= 3_600_000
      const begin = performance.now()
      const rows = tick(crowd, ms)
      costs.push(performance.now() - begin)
      const ids = [...rows, ...crowd.witnesses()].map((row) => row.id)
      assert.equal(new Set(ids).size, ids.length)
      const current = new Map()
      for (const { id, feet } of rows.filter(ambient)) {
        assert(!gangOf(id) && nav.open(feet))
        current.set(id, feet)
      }
      participants = Math.max(participants, current.size)
      for (const id of new Set([...previous.keys(), ...current.keys()])) {
        const from = previous.get(id) ?? routePosition(id, ms - 50)
        const to = current.get(id) ?? routePosition(id, ms)
        assert(distance(from, to) < 4.5, JSON.stringify({ id, ms, from, to }))
      }
      previous = current
    }
    assert.equal(previous.size, 0)
    costs.sort((a, b) => a - b)
    console.log({
      ...report(),
      participants,
      meanMs: costs.reduce((a, b) => a + b) / costs.length,
      p99Ms: costs[Math.floor(costs.length * 0.99)],
      maxMs: costs.at(-1),
    })
  })
}

test('Selection replays from a seed, respects a one-event cap and avoids reserved walkers', () => {
  function run(seed) {
    const trace = []
    const busy = new Map([[-7, 1]])
    const director = cityDirector({
      seed,
      limit: 1,
      available: (id) => id !== -8,
      observe: (id, phase, ms, cast) => trace.push({ id, phase, ms, cast }),
    })
    for (let ms = 50; ms <= 240_000; ms += 50) {
      const rows = director.step(ms, nav, [{ id: -14, at: 0, returning: true }], busy, near)
      assert(rows.length <= 3)
      assert(!rows.some((r) => [-7, -8, -14].includes(r.id)))
    }
    return trace
  }
  assert.deepEqual(run(12), run(12))
  assert.notDeepEqual(run(12), run(21))
})

test('Losing the cast during preparation cancels without reserving anyone', () => {
  const phases = []
  const director = cityDirector({
    seed: 11,
    available: () => !phases.length,
    observe: (_, phase) => phases.push(phase),
  })
  for (let ms = 50; ms <= 60_000; ms += 50) {
    assert.deepEqual(director.step(ms, nav, [], new Map(), near), [])
  }
  assert.deepEqual(phases, ['prepare', 'cancel'])
})

for (const id of [-2, -7]) {
  test(`Visitor ${id} yields immediately to a player encounter at the visible feet`, () => {
    const log = []
    const crowd = encounters(
      cityDirector({ seed: 38, observe: (event, phase, ms) => log.push({ event, phase, ms }) })
    )
    let rows = []
    for (let ms = 50; ms <= 45_000; ms += 50) {
      rows = tick(crowd, ms)
    }
    const { feet } = rows.find((r) => r.id === id)
    assert(distance(feet, routePosition(id, 45_000)) > 10)
    crowd.hit({ at: 45_000, hit: id }, 0, spawn, nav)
    const reaction = crowd.reactions().find((r) => r.id === id)
    assert.deepEqual(reaction.feet, feet)
    assert.equal(!!reaction.escape, id === -2)
    assert.equal(log.at(-1).phase, 'interrupt')
    for (let ms = 45_050; ms <= 71_000; ms += 50) {
      rows = tick(crowd, ms)
      assert(!rows.some((r) => ambient(r) && [-2, -7, -8].includes(r.id) && ms > 58_000))
    }
    assert(!rows.some((r) => r.id === id))
  })
}
