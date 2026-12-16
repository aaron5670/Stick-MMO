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
    [242, 980],
    [465, 1020],
    [638, 1110],
  ],
  [
    [900, 645],
    [1035, 645],
    [1160, 645],
  ],
  [
    [899, 1020],
    [1020, 1020],
    [1160, 1020],
  ],
  [
    [1330, 590],
    [1536, 580],
    [1640, 603],
  ],
  [
    [1760, 630],
    [1840, 585],
    [1910, 692],
  ],
  [
    [1330, 980],
    [1480, 1000],
    [1515, 1080],
  ],
  [
    [1610, 986],
    [1740, 1030],
    [1850, 1060],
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
