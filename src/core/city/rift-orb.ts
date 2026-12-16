import { distance } from './navigation.ts'
import type { Point } from './rift-city.ts'

// Clear walking routes, away from hearts and the Station Square arrival queue.
const spots: Point[] = [
  [600, 650],
  [452, 556],
  [360, 466],
  [298, 645],
  [611, 738],
  [352, 1000],
  [964, 645],
  [1096, 1020],
  [1420, 600],
  [1800, 667],
  [1650, 1020],
]

function randomIndex(limit: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % limit
}

export function createRiftOrb(draw = randomIndex) {
  let index = draw(spots.length)
  return {
    get position() {
      return spots[index]
    },
    collect(ms: number, player: { hp: number; orbAt?: number }, feet?: Point) {
      if (!player.hp) {
        player.orbAt = undefined
      } else if (feet && player.orbAt === undefined && distance(feet, spots[index]) <= 16) {
        player.orbAt = ms
        index = (index + 1 + draw(spots.length - 1)) % spots.length
      }
    },
  }
}
