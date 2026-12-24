import assert from 'node:assert/strict'
import test from 'node:test'
import { cityMask } from '../../core/city/collision.ts'
import { bridges, buildings, casinoDoor, wheel } from '../../core/city/districts.ts'
import { createNavigation, distance } from '../../core/city/navigation.ts'
import {
  boardwalk,
  bounds,
  cable,
  fountain,
  ground,
  people,
  places,
  spawn,
  streetSpeed,
} from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'

const nav = createNavigation(bounds, cityMask())
const idle = [0, 0]
test('Every landmark connects to the square, with walkable segments in either direction', () => {
  for (const { door, name } of places) {
    for (const [a, b] of [
      [spawn, door],
      [door, spawn],
    ]) {
      const path = nav.route(a, b)
      assert.deepEqual(path.at(-1), b, name)
      let last = a
      for (const p of path) {
        assert(nav.clear(last, p), name)
        last = p
      }
    }
  }
  for (const p of people.flat()) {
    assert(nav.open(p))
  }
})
test('Routes use the actual decks of both bridges and stay off the fountain, roofs and sky', () => {
  for (const [from, to, deck] of [
    [spawn, ground(1250, 645), ground(930, 645)],
    [ground(789, boardwalk), ground(1310, boardwalk), ground(930, boardwalk)],
  ]) {
    const city = createTravel()
    assert(city.walk(from))
    city.advance(20, idle)
    assert(city.walk(to))
    let closest = Number.POSITIVE_INFINITY
    for (let i = 0; i < 1000; i += 1) {
      city.advance(1 / 50, idle)
      assert(nav.open(city.feet), city.feet.join(','))
      closest = Math.min(closest, distance(deck, city.feet))
    }
    assert(closest < 24)
    assert.deepEqual(city.feet, to)
  }
  for (const p of [
    fountain,
    ground(962, 840),
    wheel,
    ground(1730, 730),
    ground(300, 805),
    [-1, 12],
    ground(3240, 477),
  ]) {
    assert.equal(nav.open(p), false)
    assert.deepEqual(nav.route(spawn, p), [])
  }
})
test('Keyboard steering cancels the route and cannot jump the rift after a delay', () => {
  const city = createTravel()
  city.walk(cable.west)
  city.advance(2, [1, 0])
  assert.equal(city.path.length, 0)
  assert(nav.open(city.feet))
  assert(city.feet[0] < 830)
})
test('The cabin boards at the requested dock and disembarks on connected ground in both directions', () => {
  const city = createTravel()
  for (const target of [cable.east, cable.west]) {
    city.ride()
    let rode = false
    for (let i = 0; i < 1000; i += 1) {
      city.advance(0.02, idle)
      if (city.riding) {
        rode = true
        assert.equal(city.walk(spawn), false)
      }
    }
    assert(rode)
    assert.deepEqual(city.feet, target)
    assert(nav.route(target, spawn).length)
  }
})

test('All pedestrian trips stay on public ground', () => {
  for (const trip of people) {
    for (const [index, p] of trip.entries()) {
      if (index) {
        assert(nav.clear(trip[index - 1], p), p.join(','))
      }
    }
  }
})
test('No line of sight between two diagonal cells squeezed between buildings', () => {
  const gap = createNavigation(
    { width: 20, height: 20 },
    Uint8Array.from({ length: 400 }, (_, i) => Number(i % 21 === 0 && i !== 0 && i !== 399))
  )
  assert(!gap.clear([4, 4], [8, 8]))
  assert.deepEqual(gap.route([4, 4], [8, 8]), [])
})

test('Street view stays local at every aspect ratio, including ultrawide and portrait', async () => {
  const { streetScale } = await import('../../core/city/rift-city.ts')
  for (const [w, h] of [
    [2560, 720],
    [1280, 720],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    const zoom = streetScale(w, h)
    assert(w / zoom <= 512 && h / zoom <= 366)
    assert(zoom * 36 >= 70)
  }
})

test('Foot clearance switches at the next world pixel on each type of boundary', () => {
  for (const [blocked, free] of [
    [
      [3352, 752],
      [3352, 751],
    ],
    [
      [112, 421],
      [111, 421],
    ],
    [
      [391, 581],
      [391, 580],
    ],
    [
      [3560, 752],
      [3560, 751],
    ],
    [
      [506, 556],
      [506, 557],
    ],
    [
      [1035, 614],
      [1035, 615],
    ],
    [
      [1035, 676],
      [1035, 675],
    ],
    [
      [1035, 995],
      [1035, 996],
    ],
    [
      [1035, 1045],
      [1035, 1044],
    ],
    [
      [212, 107],
      [212, 108],
    ],
    [
      [3800, 1088],
      [3800, 1087],
    ],
    [
      [553, 600],
      [553, 599],
    ],
    [
      [405, 1968],
      [405, 1969],
    ],
    [
      [525, 2375],
      [525, 2374],
    ],
  ]) {
    assert(!nav.open(blocked), blocked.join(','))
    assert(nav.open(free), free.join(','))
  }
})
test('Steering into the station stops at the wall and diagonal input slides along it', () => {
  const city = createTravel()
  city.walk(ground(519, 431))
  city.advance(3, idle)
  city.advance(1, [0, -1])
  assert.equal(Math.round(city.feet[1]), 418)
  assert.equal(city.feet[0], 519)
  city.advance(0.3, [1, -1])
  assert(city.feet[0] > 540)
  assert.equal(Math.round(city.feet[1]), 418)
})
test('Each walkable pixel belongs to the same connected city', () => {
  const cells = cityMask()
  const queue = new Int32Array(cells.length)
  queue[0] = spawn[0] + spawn[1] * bounds.width
  cells[queue[0]] = 0
  let tail = 1
  const offsets = [1, -1, bounds.width, -bounds.width]
  for (let i = 0; i < tail; i += 1) {
    for (const offset of offsets) {
      const next = queue[i] + offset
      if (cells[next]) {
        queue[tail] = next
        tail += 1
        cells[next] = 0
      }
    }
  }
  assert.equal(cells.indexOf(1), -1)
  assert.equal(bounds.width * bounds.height, 4 * 2048 * 1280)
  assert(tail >= 4 * 842_747, 'At least four times the original free foot positions')
})

test('Station Square approaches Red Bridge on the crossing clear of the planter and lamp', () => {
  const city = createTravel()
  assert(city.walk([1035, 645]))
  assert.deepEqual(city.path, [
    [608, 645],
    [1035, 645],
  ])
})

test('Every crossing has a continuous deck with passing space and solid side rails', () => {
  for (const [kind, x, y, u, v, r] of bridges) {
    const horizontal = y === v
    const across = (offset) =>
      horizontal
        ? [
            [x, y + offset],
            [u, v + offset],
          ]
        : [
            [x + offset, y],
            [u + offset, v],
          ]
    for (const offset of [-15, 0, 15]) {
      const [a, b] = across(offset)
      assert(nav.clear(a, b) && nav.clear(b, a), `${kind} ${a} to ${b}`)
    }
    const point = (offset) =>
      horizontal ? [x + Math.floor((u - x) / 3), y + offset] : [x + offset, y + Math.floor((v - y) / 2)]
    const edge = r - (horizontal ? 3 : 7)
    for (const side of [1, -1]) {
      assert(nav.open(point(edge * side)))
      assert(!nav.open(point((edge + 1) * side)))
    }
  }
})

test('All building fronts, the trailer gate and the casino carpet are accessible', () => {
  for (const [name, x, y, w] of buildings) {
    assert(nav.open([x + w / 2, y + 12]), `${name} at ${x}`)
    if (name !== 'gate') {
      assert(!nav.open([x + w / 2, y - 5]), name)
    }
  }
  // These are direct approaches from the cable stop, the trailer gate and the road crossings.
  assert(nav.clear(cable.east, [2996, boardwalk]))
  assert(nav.clear([3376, 1600], [3376, 1980]))
  for (const [x, y] of [
    [405, 1969],
    [830, 1934],
    [1210, 1969],
  ]) {
    assert(nav.clear([x, 2040], [x, y]))
  }
  assert(nav.clear([casinoDoor[0], 1380], [casinoDoor[0], casinoDoor[1] + 4]))
})

// Test each straight leg with no planner fallback. A single reachable entrance
// cannot substitute for an unbroken circuit on both sides of a block.
const circuits = {
  'Old Town': [
    [150, 645],
    [100, 645],
    [100, 176],
    [240, 176],
    [240, 135],
    [1410, 135],
    [1410, 285],
    [1468, 285],
    [1468, 645],
    [1410, 645],
    [1410, 1020],
    [150, 1020],
  ],
  'The Works': [
    [2686, 645],
    [2686, 133],
    [3930, 133],
    [3930, 645],
    [3930, 1020],
    [2686, 1020],
  ],
  'House Island': [
    [1750, 1350],
    [1750, 904],
    [2310, 904],
    [2310, 1360],
    [2380, 1360],
    [2380, 1630],
    [1750, 1630],
  ],
  'The Strip': [
    [158, 1700],
    [1410, 1700],
    [1410, 2040],
    [158, 2040],
  ],
  'The Estates': [
    [2660, 1980],
    [3980, 1980],
    [3980, 2190],
    [2660, 2190],
  ],
  'West landing': [
    [200, 1220],
    [720, 1220],
    [720, 1430],
    [200, 1430],
  ],
  'East landing': [
    [3376, 1220],
    [3896, 1220],
    [3896, 1430],
    [3376, 1430],
  ],
  'Outer circuit': [
    [200, 645],
    [3946, 645],
    [3946, 1020],
    [3896, 1020],
    [3896, 1670],
    [3980, 1670],
    [3980, 2190],
    [2660, 2190],
    [2660, 2140],
    [1000, 2140],
    [1000, 2040],
    [200, 2040],
  ],
}
for (const [name, loop] of Object.entries(circuits)) {
  test(`${name} can be walked clockwise and counterclockwise`, () => {
    for (const path of [loop, loop.toReversed()]) {
      const city = createTravel(nav, path.at(-1))
      for (const target of path) {
        const from = city.feet
        assert(nav.clear(from, target), `${name} ${from} to ${target}`)
        const axis = target.map((n, i) => Math.sign(n - from[i]))
        city.advance(distance(from, target) / streetSpeed, axis)
        assert(distance(city.feet, target) < 0.001)
      }
    }
  })
}
