import assert from 'node:assert/strict'
import test from 'node:test'
import { cityMask } from '../../core/city/collision.ts'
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
    [spawn, ground(1540, 566), ground(1035, 645)],
    [ground(789, boardwalk), ground(1310, boardwalk), ground(1035, boardwalk)],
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
  for (const p of [fountain, ground(962, 840), ground(300, 805), [-1, 12], ground(1512, 477)]) {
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
      [1652, 752],
      [1652, 751],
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
      [1850, 731],
      [1850, 730],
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
      [1035, 1005],
      [1035, 1006],
    ],
    [
      [1035, 1035],
      [1035, 1034],
    ],
    [
      [79, 311],
      [79, 312],
    ],
    [
      [1950, 1108],
      [1950, 1107],
    ],
    [
      [553, 600],
      [553, 599],
    ],
    [
      [595, 959],
      [595, 960],
    ],
    [
      [525, 1085],
      [525, 1084],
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
})

test('Station Square approaches Red Bridge on the crossing clear of the planter and lamp', () => {
  const city = createTravel()
  assert(city.walk([1035, 645]))
  assert.deepEqual(city.path, [
    [608, 645],
    [1035, 645],
  ])
})
