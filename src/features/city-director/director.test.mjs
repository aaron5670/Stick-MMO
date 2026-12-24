import assert from 'node:assert/strict'
import test from 'node:test'
import { encounters } from '../../core/city/encounters.ts'
import { gangOf } from '../../core/city/gangs.ts'
import { distance } from '../../core/city/navigation.ts'
import { routePosition } from '../../core/city/pedestrians.ts'
import { offDuty } from '../../core/city/population.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'
import { events } from './definitions.ts'
import { cityDirector } from './index.ts'

const { nav } = createTravel()
const near = (p) => Number(distance(p, spawn) < 240)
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
    const director = cityDirector({ seed, observe, available: () => accepting })
    const crowd = encounters(director)
    let fight = true
    let participants = 0
    let previous = new Map()
    const costs = []
    for (let ms = 50; ms <= 3_660_000; ms += 50) {
      accepting = ms <= 3_600_000
      const begin = performance.now()
      const rows = tick(crowd, ms)
      // Interrupt an actual visit, independent of where the roving rivals meet.
      const visitor = rows.find((row) => row.ambientUntil > ms)
      if (fight && visitor) {
        director.fight(ms, visitor.feet)
        fight = false
      }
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

test('A crowd by the casino leaves the pool scene available to its lone player', () => {
  const starts = []
  const director = cityDirector({
    seed: 38,
    observe: (id, phase, ms, cast) => {
      if (phase === 'travel') {
        starts.push({ id, ms, cast })
      }
    },
  })
  const nearPlayer = (p) => (distance(p, [2200, 1360]) < 240 ? 6 : Number(distance(p, [3380, 2180]) < 240))
  for (let ms = 50; ms <= 120_000; ms += 50) {
    director.step(ms, nav, [], new Map(), nearPlayer)
  }
  assert.equal(starts[0].id, 'pool-membership')
  assert.deepEqual(starts[0].cast, [-42, -43])
  assert(!starts.some((s) => s.id === 'borrowed-time'))
})

test('Preparation yields to a sudden crowd or PvP. A busy street gets at least 15 quiet seconds', () => {
  for (const cause of ['crowd', 'fight']) {
    const trace = []
    const director = cityDirector({ seed: 38, observe: (id, phase, ms) => trace.push({ id, phase, ms }) })
    for (let ms = 50; ms <= 160_000; ms += 50) {
      if (cause === 'fight' && ms === 33_000) {
        director.fight(ms, [2110, 1360])
      }
      const count = cause === 'crowd' && ms >= 33_000 && ms <= 80_000 ? 4 : 1
      director.step(ms, nav, [], new Map(), (p) => (distance(p, [2110, 1360]) < 240 ? count : 0))
    }
    const casino = trace.filter((s) => s.id === 'borrowed-time')
    assert.deepEqual(
      casino.slice(0, 2).map((s) => s.phase),
      ['prepare', 'cancel']
    )
    assert(casino.find((s) => s.phase === 'travel')?.ms >= (cause === 'crowd' ? 95_000 : 48_000))
  }
})

test('Two or three nearby players see no more than two participants in a scene', () => {
  for (const count of [2, 3]) {
    const groups = []
    const director = cityDirector({
      seed: 38,
      observe: (_, phase, _ms, cast) => {
        if (phase === 'travel') {
          groups.push(cast)
        }
      },
    })
    for (let ms = 50; ms <= 300_000; ms += 50) {
      director.step(ms, nav, [], new Map(), () => count)
    }
    assert(groups.length >= 5)
    assert(groups.every((group) => group.length === 2))
  }
})

test('Solo district visits deliver the story in order with the right speakers and live positions', () => {
  for (const [point, seed, script] of [
    [spawn, 38, ['hello', 'wallet', 'tip']],
    [[2140, 1370], 38, ['watch', 'pawn', 'time']],
    [[920, 2050], 38, ['vows', 'bribe', 'blind']],
    [[3380, 2180], 38, ['rent', 'chair', 'flamingo']],
    [[3200, 630], 1, ['helmets', 'drinks']],
  ]) {
    const crowd = encounters(cityDirector({ seed }), offDuty)
    const lines = new Map()
    for (let ms = 50; ms <= 90_000; ms += 50) {
      crowd.down(ms)
      crowd.respond(ms, () => point, nav)
      for (const row of crowd.street(ms, nav, (p) => Number(distance(p, point) < 240))) {
        if (!script.includes(row.line)) {
          continue
        }
        assert(row.ambientUntil > ms && nav.open(row.feet))
        lines.set(row.line, row.id)
      }
    }
    assert.deepEqual([...lines.keys()], script)
    if (script[0] === 'watch') {
      assert.deepEqual([...lines.values()], [-37, -35, -37])
    }
    if (script[0] === 'helmets') {
      assert.equal(lines.get('helmets'), -21)
    }
  }
})
