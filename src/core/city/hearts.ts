import type { Snapshot } from '../protocol.ts'
import { maxHp } from '../protocol.ts'
import { distance } from './navigation.ts'
import type { Point } from './rift-city.ts'

// One heart per stretch of pavement or bridge. Keep the landing spots clear
// of buildings, overhanging scenery and the initial pair of player spawns.
const heartSpots: Point[][] = [
  [
    [720, 556],
    [756, 556],
    [672, 556],
  ],
  [
    [185, 468],
    [304, 486],
    [431, 462],
  ],
  [
    [201, 640],
    [358, 657],
    [522, 631],
  ],
  [
    [382, 2020],
    [820, 2050],
    [638, 2340],
  ],
  [
    [900, 645],
    [1035, 645],
    [1160, 645],
  ],
  [
    [1590, 1300],
    [1970, 1380],
    [2290, 1490],
  ],
  [
    [3030, 590],
    [3236, 580],
    [3340, 603],
  ],
  [
    [3460, 630],
    [3540, 585],
    [3610, 692],
  ],
  [
    [2900, 1980],
    [3320, 1940],
    [3735, 2200],
  ],
  [
    [3310, 986],
    [3440, 1030],
    [3550, 1010],
  ],
]

function randomIndex(limit: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % limit
}

export function createHearts(draw = randomIndex) {
  const slots: { spots: Point[]; index: number; ready: number }[] = heartSpots.map((spots) => ({
    spots,
    index: draw(spots.length),
    ready: 0,
  }))
  function advance(ms: number) {
    for (const slot of slots) {
      if (slot.ready && ms >= slot.ready) {
        const count = slot.spots.length
        slot.index = (slot.index + 1 + draw(count - 1)) % count
        slot.ready = 0
      }
    }
  }
  function collect(ms: number, player: { hp: number; healing?: Snapshot['healing'] }, feet?: Point) {
    // Retain the cue across skipped samples, including when healing fully offsets damage.
    if (player.healing && (!(feet && player.hp) || ms - player.healing.at >= 1900)) {
      player.healing = undefined
    }
    if (!feet || player.hp <= 0 || player.hp >= maxHp) {
      return
    }
    for (const slot of slots) {
      if (!slot.ready && distance(feet, slot.spots[slot.index]) <= 16) {
        const amount = Math.min(30, maxHp - player.hp)
        player.hp += amount
        player.healing = { at: ms, amount }
        slot.ready = ms + 12_000 + draw(12_001)
        return
      }
    }
  }
  function visible(inside: (point: Point) => boolean) {
    const points: Point[] = []
    for (const { spots, index, ready } of slots) {
      if (!ready && inside(spots[index])) {
        points.push(spots[index])
      }
    }
    return points
  }
  return { advance, collect, visible }
}
