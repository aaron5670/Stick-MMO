import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { overlap } from '../src/core/city/collision.ts'
import { distance } from '../src/core/city/navigation.ts'
import { cable, spawn } from '../src/core/city/rift-city.ts'
import { createTravel } from '../src/core/city/travel.ts'

function advance(city, ticks) {
  for (let i = 0; i < ticks; i += 1) {
    city.advance()
  }
}

test('A late join and a fresh connection receive the same active witnesses', () => {
  const city = createCity()
  city.join('a')
  advance(city, 22)
  city.fire('a', [54, -24])
  advance(city, 13)
  const scene = city.snapshot('a').witnesses
  assert(scene?.length >= 2)
  for (const key of ['b', 'c']) {
    city.join(key)
    assert.deepEqual(city.snapshot(key).witnesses, scene)
    city.leave(key)
  }
})

test('A full room has 64 distinct walkable spawns, isolated from other rooms', () => {
  const city = createCity()
  const { nav } = createTravel()
  const positions = []
  for (let i = 0; i < 64; i += 1) {
    city.join(String(i))
    const { feet, changed } = city.snapshot(String(i))
    assert(nav.open(feet))
    assert(positions.every((p) => !overlap(feet, p)))
    assert.equal(changed.length, i)
    positions.push(feet)
  }
  const other = createCity()
  other.join('0')
  assert.deepEqual(other.snapshot('0').changed, [])
})

test('Untrusted input cannot set positions, tunnel, speed up movement or board away from a dock', () => {
  const city = createCity()
  city.join('a')
  let seq = 0
  for (const bad of [
    { feet: [670, 556] },
    { axis: [3, 0] },
    { axis: [0, Number.NaN] },
    { path: [[640, 556]], ride: true },
    {
      path: [
        [640, 556],
        [1300, 556],
      ],
      ride: false,
    },
    { path: [[506, 517]], ride: false },
    { path: [[Number.POSITIVE_INFINITY, 556]], ride: false },
    { path: new Array(65).fill([630, 556]), ride: false },
  ]) {
    seq += 1
    city.input('a', { seq, ...bad })
    city.advance()
    assert.deepEqual(city.snapshot('a').feet, spawn)
  }
  for (let i = 0; i < 30; i += 1) {
    seq += 1
    city.input('a', { seq, axis: [1, 1], seconds: 30 })
  }
  city.input('a', { seq: seq - 1, axis: [-1, 0] })
  city.advance()
  assert(Math.abs(distance(city.snapshot('a').feet, spawn) - 6.6) < 0.001)
  advance(city, 20)
  const stopped = city.snapshot('a').feet
  assert(Math.abs(distance(stopped, spawn) - 66) < 0.001)
  advance(city, 10)
  assert.deepEqual(city.snapshot('a').feet, stopped)
})

test('Cursor turns update neighbours without firing or renewing movement', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  city.snapshot('b')
  city.input('a', { look: 180 })
  city.advance()
  const facing = city.snapshot('b')
  assert.equal(facing.changed[0][4], Math.PI)
  assert.equal(facing.shots, undefined)
  assert.deepEqual(city.snapshot('a').feet, spawn)
  for (const look of [181, -181, 0.5, '90', Number.NaN, 180]) {
    city.input('a', { look })
    city.advance()
    assert.deepEqual(city.snapshot('b').changed, [])
  }
  city.input('a', { seq: 1, axis: [0, 1], look: 0 })
  city.advance()
  assert.equal(city.snapshot('b').changed[0][4], 0)
  for (let i = 1; i <= 12; i += 1) {
    city.input('a', { look: i })
    city.advance()
  }
  const stopped = city.snapshot('a')
  assert.equal(stopped.ack, 1)
  assert(Math.abs(distance(stopped.feet, spawn) - 66) < 0.001)
  city.input('a', { look: null })
  city.advance()
  assert.equal(city.snapshot('b').changed[0].length, 4)
})

test('Server steering stops at the cliff, and player footprints block both steering and routes until leave', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  const [[id, x, y]] = city.snapshot('a').changed
  assert.deepEqual(city.snapshot('a').changed, [])
  city.input('a', { seq: 1, path: [[x, y]], ride: false })
  advance(city, 10)
  const blocked = city.snapshot('a')
  assert.equal(blocked.remaining, 0)
  assert(x - blocked.feet[0] >= 14 && x - blocked.feet[0] < 15)
  city.input('a', { seq: 2, axis: [1, 0] })
  advance(city, 6)
  assert(!overlap(city.snapshot('a').feet, [x, y]))
  city.leave('b')
  assert.deepEqual(city.snapshot('a').removed, [id])
  for (let seq = 3; seq < 9; seq += 1) {
    city.input('a', { seq, axis: [1, 0] })
    advance(city, 8)
  }
  assert.equal(Math.round(city.snapshot('a').feet[0]), 807)
})

test('Walking across the bridge removes distant players and sends them again on return', (t) => {
  // Keep both random weapon pickups off this route so the returning walker is unequipped.
  t.mock.method(crypto, 'getRandomValues', (values) => values.fill(1))
  const city = createCity()
  city.join('a')
  city.join('b')
  const [[id]] = city.snapshot('b').changed
  city.input('a', {
    seq: 1,
    path: [
      [608, 645],
      [1035, 645],
    ],
    ride: false,
  })
  advance(city, 100)
  assert.deepEqual(city.snapshot('a').feet, [1035, 645])
  const far = city.snapshot('b')
  assert.deepEqual(far.removed, [id])
  assert.deepEqual(far.changed, [])
  city.input('a', { seq: 2, path: [[608, 645], spawn], ride: false })
  advance(city, 100)
  assert.deepEqual(city.snapshot('b').changed, [[id, ...spawn, false]])
})

test('The room boards and drops off on the shared cabin clock', () => {
  const city = createCity()
  const planner = createTravel()
  city.join('a')
  planner.ride()
  city.input('a', { seq: 1, path: planner.path, ride: true })
  advance(city, 80)
  assert(city.snapshot('a').waiting)
  advance(city, 50)
  assert(city.snapshot('a').riding)
  city.input('a', { seq: 2, axis: [1, 0] })
  advance(city, 80)
  assert.deepEqual(city.snapshot('a').feet, cable.east)
})

test('Each accepted click creates just one shared shot on the next tick, even during movement', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  assert.deepEqual(city.snapshot('a').shots, [])
  assert.deepEqual(city.snapshot('b').shots, [])
  for (const invalid of [null, { hit: 2 }, [0, 0], [Number.NaN, 0], [2000, 0], [1, 1, 1]]) {
    city.fire('a', invalid)
    city.advance()
    assert.equal(city.snapshot('a').shots, undefined)
  }
  city.fire('a', [150, 0])
  city.input('a', { axis: [1, 0], seq: 1 })
  city.advance()
  const a = city.snapshot('a')
  const b = city.snapshot('b')
  assert.equal(a.ack, 1)
  assert.deepEqual(a.shots, b.shots)
  assert.equal(a.shots.length, 1)
  const [[id, shot]] = a.shots
  assert.equal(id, a.id)
  assert.equal(shot.hit, b.id)
  assert.equal(shot.from[0], a.feet[0] + 24)
  assert.equal(city.snapshot('a').shots, undefined)
  for (let i = 0; i < 35; i += 1) {
    city.advance()
    assert.equal(city.snapshot('a').shots, undefined)
    assert.equal(city.snapshot('b').shots, undefined)
  }
  assert.deepEqual(city.snapshot('b').feet, [640, 556])
})

test('The room drops duplicate and early presses and accepts a fresh aim every two ticks', () => {
  const city = createCity()
  city.join('a')
  city.snapshot('a')
  for (let i = 0; i < 12; i += 1) {
    const sign = i % 2 ? -1 : 1
    city.fire('a', [100 * sign, 30])
    city.fire('a', [0, 100])
    city.advance()
    const { shots } = city.snapshot('a')
    assert.equal(shots.length, 1)
    assert.equal(shots[0][1].angle, Math.atan2(30, 100 * sign))
    city.fire('a', [0, 100])
    city.advance()
    assert.equal(city.snapshot('a').shots, undefined)
  }
})

test('Walking NPC damage is shared, stops at zero and resets after respawn', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  for (let tick = 1; tick <= 92; tick += 1) {
    if ([4, 8, 12, 16, 20, 92].includes(tick)) {
      city.fire('a', [tick === 92 ? -38 : 50, 63])
    }
    city.advance()
    const a = city.snapshot('a')
    const b = city.snapshot('b')
    assert.deepEqual(a.shots, b.shots)
    assert.deepEqual(a.down, b.down)
    if (tick >= 20 && tick < 76) {
      assert(a.down.includes(-7))
    } else {
      assert(!a.down.includes(-7))
    }
    if (tick === 20) {
      assert.equal(a.shots[0][1].hit, undefined)
    } else if (tick % 4 === 0 && (tick <= 16 || tick === 92)) {
      const [[, shot]] = a.shots
      assert.equal(shot.hit, -7)
      assert.equal(shot.remainingHp, tick === 92 ? 81 : 108 - (tick / 4) * 27)
    }
  }
})

test('Close pistol hits cost 10 HP, defeat suspends controls, then the room finds free pavement', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  const target = city.snapshot('b')
  assert.equal(target.hp, 100)
  city.snapshot('a')
  for (let n = 1; n <= 10; n += 1) {
    city.fire('a', [100, 0])
    city.advance()
    const hit = city.snapshot('b')
    assert.equal(hit.hp, 100 - n * 10)
    assert.equal(hit.shots[0][1].hit, target.id)
    assert.equal(city.snapshot('b').hp, hit.hp)
    assert.equal(city.snapshot('a').hp, 100)
    if (n < 10) {
      city.advance()
    }
  }
  const defeated = city.snapshot('b')
  assert.equal(defeated.respawnTick, defeated.tick + 60)
  city.input('b', { seq: 1, axis: [1, 0], hp: 100 })
  city.fire('b', [-100, 0])
  city.advance()
  assert.equal(city.snapshot('b').shots, undefined)
  // Aim through the defeated player's legs, clear of the patrol behind.
  city.fire('a', [40, 12])
  city.advance()
  assert.equal(city.snapshot('a').shots[0][1].hit, undefined)
  advance(city, 2)
  assert.deepEqual(city.snapshot('a').removed, [target.id])
  city.join('c')
  assert.deepEqual(city.snapshot('c').feet, target.feet)
  advance(city, 55)
  assert.equal(city.snapshot('b').hp, 0)
  assert.deepEqual(city.snapshot('b').feet, target.feet)
  city.advance()
  const back = city.snapshot('b')
  assert.equal(back.hp, 100)
  assert.equal(back.respawnTick, undefined)
  assert.equal(back.id, target.id)
  assert(distance(back.feet, spawn) < 80)
  assert(!overlap(back.feet, target.feet))
  assert(!overlap(back.feet, spawn))
  assert(city.snapshot('a').changed.some(([id]) => id === target.id))
  city.fire('b', [100, 0])
  city.advance()
  assert.equal(city.snapshot('b').shots[0][0], target.id)
})

test('Simultaneous hits are independent of join order, including a double defeat', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  for (let n = 0; n < 10; n += 1) {
    city.fire('a', [100, 0])
    city.fire('b', [-100, 0])
    advance(city, 2)
  }
  assert.equal(city.snapshot('a').hp, 0)
  assert.equal(city.snapshot('b').hp, 0)
  advance(city, 59)
  assert.equal(city.snapshot('a').hp, 100)
  assert.equal(city.snapshot('b').hp, 100)
  assert(!overlap(city.snapshot('a').feet, city.snapshot('b').feet))
})

test('A solo defender responds only to the attacker and the same room sees the response once', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  const a = city.snapshot('a')
  city.fire('a', [57, 63])
  city.advance()
  assert.equal(city.snapshot('b').reactions[0].id, -7)
  advance(city, 10)
  city.join('c')
  assert(Number.isFinite(city.snapshot('c').reactions[0].angle))
  advance(city, 8)
  const hit = city.snapshot('a')
  assert.equal(hit.hp, 90)
  assert.equal(hit.shots[0][0], -7)
  assert.equal(hit.shots[0][1].hit, a.id)
  assert.deepEqual(city.snapshot('b').shots, hit.shots)
  assert.equal(city.snapshot('b').hp, 100)
  assert.equal(city.snapshot('a').shots, undefined)
  city.leave('a')
  city.advance()
  assert(city.snapshot('b').reactions.every((r) => r.returning && r.angle === undefined))
  advance(city, 90)
  assert.equal(city.snapshot('b').hp, 100)
})

test('Nearby clients see both gang replies exactly once and only the attacker loses health', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  const attacker = city.snapshot('a').id
  city.fire('a', [81, -34])
  city.advance()
  assert.equal(city.snapshot('a').shots[0][1].hit, -23)
  assert.deepEqual(
    city.snapshot('b').reactions.map((r) => r.id),
    [-23, -24]
  )
  advance(city, 10)
  city.join('c')
  assert(city.snapshot('c').reactions.every((r) => Number.isFinite(r.angle)))
  for (const [ticks, id, hp] of [
    [8, -23, 90],
    [5, -24, 80],
  ]) {
    advance(city, ticks)
    const result = city.snapshot('a')
    assert.equal(result.hp, hp)
    assert.deepEqual(
      result.shots.map(([source, shot]) => [source, shot.hit]),
      [[id, attacker]]
    )
    for (const viewer of ['b', 'c']) {
      const frame = city.snapshot(viewer)
      assert.equal(frame.hp, 100)
      assert.deepEqual(frame.shots, result.shots)
      assert.equal(city.snapshot(viewer).shots, undefined)
    }
  }
  city.leave('a')
  city.advance()
  assert(city.snapshot('b').reactions.every((r) => r.returning && r.angle === undefined))
})

test('One idle online player sees a rivalry, late arrivals share hits and a defeated walker returns', () => {
  const city = createCity()
  city.join('a')
  let joined = false
  let downAt
  const hits = []
  for (let tick = 1; tick <= 620; tick += 1) {
    city.advance()
    const frame = city.snapshot('a')
    assert.equal(frame.hp, 100)
    if (joined) {
      const other = city.snapshot('b')
      assert.equal(other.hp, 100)
      assert.deepEqual(other.shots, frame.shots)
      assert.deepEqual(other.down, frame.down)
      assert.deepEqual(other.reactions, frame.reactions)
    }
    if (frame.shots?.length) {
      const [[source, shot]] = frame.shots
      hits.push([source, shot.hit, shot.remainingHp])
      assert.equal(city.snapshot('a').shots, undefined)
      if (!joined) {
        city.join('b')
        joined = true
        assert.deepEqual(city.snapshot('b').reactions, frame.reactions)
      }
      if (!shot.remainingHp) {
        downAt = tick
        assert.equal(frame.reactions, undefined)
      }
    }
    if (downAt) {
      const hidden = tick >= downAt + 4 && tick < downAt + 60
      assert.equal(frame.down?.includes(-28) ?? false, hidden)
    }
  }
  assert.deepEqual(hits, [
    [-27, -28, 85],
    [-28, -27, 86],
    [-27, -28, 70],
    [-28, -27, 72],
    [-27, -28, 43],
    [-28, -27, 45],
    [-27, -28, 16],
    [-28, -27, 18],
    [-27, -28, 0],
  ])
})

test('A chase follows the attacker across Red Bridge, hides the vacant patrol and rejoins in view', () => {
  const city = createCity()
  city.join('runner')
  city.join('observer')
  city.fire('runner', [81, -34])
  city.advance()
  for (let tick = 1; tick <= 340; tick += 1) {
    if (tick === 1 || tick === 15 || tick % 5 === 0) {
      city.input('runner', { seq: tick, axis: tick <= 14 ? [0, 1] : [1, 0] })
    }
    city.advance()
    const origin = city.snapshot('observer')
    const runner = city.snapshot('runner')
    assert.equal(origin.hp, 100)
    if (tick === 35) {
      city.join('arrival')
      const newcomer = city.snapshot('arrival')
      assert.deepEqual(newcomer.reactions, runner.reactions)
      assert(newcomer.reactions.every((r) => r.feet[1] > 590 && !('target' in r)))
      city.leave('arrival')
    }
    if (tick === 110) {
      assert(origin.down.includes(-23) && origin.down.includes(-24))
      assert(!origin.reactions?.some((r) => r.feet))
      assert.equal(runner.reactions.length, 2)
      assert(runner.reactions.every((r) => r.feet[0] > 950))
    }
    if (tick === 150) {
      assert(runner.reactions.some((r) => r.returning))
    }
    if (tick === 340) {
      assert(runner.hp > 0)
      assert(!origin.down?.includes(-23))
      assert(!origin.down?.includes(-24))
      assert(!origin.reactions?.some((r) => r.feet))
    }
  }
})

test('A civilian fleeing across Red Bridge stays hidden until the detour returns to view', () => {
  const city = createCity(52)
  city.join('bridge')
  city.join('east')
  city.input('bridge', {
    seq: 1,
    path: [
      [608, 645],
      [1160, 645],
      [1160, 655],
    ],
    ride: false,
  })
  city.input('east', {
    seq: 1,
    path: [
      [640, 655],
      [1280, 655],
    ],
    ride: false,
  })
  advance(city, 119)
  city.fire('bridge', [-120, 0])
  const detour = (view) => view.reactions?.find((row) => row.id === -14)
  for (let tick = 120; tick <= 154; tick += 1) {
    city.advance()
    const bridge = city.snapshot('bridge')
    const east = city.snapshot('east')
    const walker = detour(bridge)
    assert(walker?.escape && !walker.feet)
    assert(!bridge.down?.includes(-14))
    // The usual route remains visible from the east bank throughout the detour.
    const hidden = tick >= 137 && tick <= 153
    assert.equal(east.down?.includes(-14) ?? false, hidden, `east bank at tick ${tick}`)
    assert.deepEqual(detour(east), hidden ? undefined : walker)
  }
})

test('Late and returning players see the same ambient feet as the first player', () => {
  // Both visitors are inside the two spawns’ shared visibility area.
  const city = createCity(38)
  city.join('first')
  const visitors = (key) => city.snapshot(key).reactions?.filter((row) => row.ambientUntil !== undefined)
  for (let tick = 0; tick < 12_000; tick += 1) {
    city.advance()
    if (visitors('first')?.length >= 2) {
      city.join('late')
      assert.deepEqual(visitors('late'), visitors('first'))
      city.leave('late')
      advance(city, 10)
      city.join('late')
      assert(visitors('first')?.length)
      assert.deepEqual(visitors('late'), visitors('first'))
      return
    }
  }
  assert.fail('No scene near the square')
})

test('A floating stick steers between keyboard directions at the same walking speed', () => {
  const city = createCity()
  city.join('phone')
  const {
    feet: [x, y],
  } = city.snapshot('phone')
  city.input('phone', { seq: 1, axis: [0.6, 0.8] })
  city.advance()
  const {
    feet: [a, b],
  } = city.snapshot('phone')
  assert(Math.abs(a - x - 3.96) < 0.001)
  assert(Math.abs(b - y - 5.28) < 0.001)
})

test('Both clients see one shared pickup disappear and only the collector heals', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  const [point] = city.snapshot('a').hearts
  assert.deepEqual(city.snapshot('b').hearts[0], point)
  city.fire('a', [100, 0])
  city.advance()
  assert.equal(city.snapshot('b').hp, 90)
  city.input('b', { seq: 1, path: [point], ride: false })
  advance(city, 20)
  assert.equal(city.snapshot('b').hp, 100)
  assert.equal(city.snapshot('b').healing.amount, 10)
  assert.equal(city.snapshot('a').healing, undefined)
  for (const client of ['a', 'b']) {
    assert(!city.snapshot(client).hearts.includes(point))
  }
})
