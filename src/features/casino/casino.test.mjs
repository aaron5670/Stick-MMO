import assert from 'node:assert/strict'
import test from 'node:test'
import { casinoSpeed, lobby, stairFoot, stairTop, stairX, walkCasino } from '../../core/city/casino.ts'

function walk(feet, axis, distance) {
  return walkCasino(feet, axis, distance / casinoSpeed)
}
const up = [0, -1]
const down = [0, 1]

test('the back aisle cannot cut through roulette, reception, slots or the wall', () => {
  assert.ok(walk(lobby, up, 800)[1] >= 655)
  // The wheel is solid here, but the cabinet marquees overhang open floor.
  const [west] = walk([620, 554], [-1, 0], 350)
  const [east] = walk([1000, 554], [1, 0], 350)
  assert.ok(west >= 431 && west < 437)
  assert.ok(east >= 1349)
  for (const [x, limit] of [
    [320, 551],
    [834, 545],
    [1175, 600],
    [1380, 648],
  ]) {
    const [, stop] = walk([x, 375], down, 900)
    assert.ok(stop < limit && stop >= limit - 5)
    assert.ok(walk([x, 375], up, 900)[1] >= stairFoot)
  }
  assert.ok(walk([640, 800], [-1, 0], 350)[0] > 592)
  assert.ok(walk([1130, 875], up, 150)[1] >= 823)
})

test('the champagne tower, ropes, tables and rails stay off limits', () => {
  for (const x of [417, 506, 664, 735, 1000, 1110, 1290]) {
    const [, stop] = walk([x, 74], up, 300)
    const front = x >= 617 && x <= 1041 ? 32.5 : 44.5
    assert.ok(stop >= front && stop < front + 3)
    assert.ok(walk([x, 74], down, 300)[1] <= stairTop)
    assert.ok(walk([x, -148], down, 300)[1] <= -136)
  }
})

for (const side of [-1, 1]) {
  const name = side < 0 ? 'west' : 'east'
  const out = [side, 0]
  const back = [-side, 0]
  const landing = side < 0 ? 192 : 1480
  test(`walk from entry to the VIP lounge and back via the ${name} stairs`, () => {
    let feet = walk(lobby, out, side < 0 ? 210 : 180)
    feet = walk(feet, up, 465)
    feet = walk(feet, out, Math.abs(feet[0] - landing))
    feet = walk(feet, up, 301)
    assert.equal(Math.round(feet[1]), 74)
    feet = walk(feet, back, Math.abs(835 - feet[0]))
    feet = walk(feet, up, 222)
    assert.equal(Math.round(feet[1]), -148)
    assert.equal(Math.round(walk(feet, out, 440)[0]), 835 + side * 440)
    feet = walk(feet, down, 222)
    feet = walk(feet, out, Math.abs(835 - landing))
    feet = walk(feet, down, 301)
    assert.equal(Math.round(feet[1]), 375)
    feet = walk(feet, back, Math.abs(feet[0] - 830))
    assert.equal(Math.round(feet[0]), 830)
  })
  test(`${name} stair treads stay navigable from either edge in both directions`, () => {
    for (const offset of [-51, -48, 0, 48, 51]) {
      let feet = [landing + offset, 370]
      for (const axis of [up, down]) {
        for (let i = 0; i < 24; i += 1) {
          feet = walkCasino(feet, axis, 0.05)
          const [x, y] = feet
          if (y > stairTop && y < stairFoot) {
            assert.ok(Math.abs(Math.min(x, 1672 - x) - stairX(y) - offset * (side < 0 ? 1 : -1)) < 0.001)
          }
        }
        assert.equal(Math.round(feet[1]), axis === up ? 76 : 370)
      }
    }
  })
}

test('walk both ways across the gap between the caution sign and slot stools', () => {
  for (const y of [751, 766, 777]) {
    const east = walk([1010, y], [1, 0], 215)
    assert.ok(Math.abs(east[0] - 1225) < 0.01)
    const west = walk(east, [-1, 0], 215)
    assert.ok(Math.abs(west[0] - 1010) < 0.01)
  }
  const feet = [1168, 765]
  assert.ok(walk(feet, up, 100)[1] < 735)
  assert.ok(walk(feet, down, 100)[1] > 860)
  assert.ok(walk([1131, 765], down, 200)[1] < 797)
})

test('stools block their bases but leave a path between seats and across loose paper', () => {
  for (const [x, y] of [
    [1130, 685],
    [1190, 720],
    [1264, 758],
    [1338, 785],
  ]) {
    const [, stop] = walk([x, y + 65], up, 450)
    assert.ok(stop > y && stop <= y + 24)
  }
  assert.ok(walk([1228, 830], up, 180)[1] < 725)
  assert.ok(walk([1240, 839], [1, 0], 175)[0] > 1414)
})

test('the balcony ends and both sides of the desk stay walkable', () => {
  for (const x of [115, 1557]) {
    assert.ok(walk([x, 75], up, 100)[1] <= 13)
    assert.ok(walk([x, 75], down, 100)[1] <= 90)
  }
  for (const x of [667, 990]) {
    const [, stop] = walk([x, 385], down, 450)
    assert.ok(stop > 830)
  }
})

test('diagonal movement slides along the desk without slipping through its corner', () => {
  const [x, y] = walk([750, 520], [1, 1], 120)
  assert.ok(x > 830 && y >= 541 && y < 545)
  const [left, top] = walk([684, 544], [1, 1], Math.SQRT2)
  assert.equal(left, 685)
  assert.equal(top, 544)
})
