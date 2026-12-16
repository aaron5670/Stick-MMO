import type { Point } from './rift-city.ts'
import { weaponPickup } from './weapon-pickup.ts'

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

export function createRiftOrb(draw?: (limit: number) => number) {
  return weaponPickup(spots, 'orbAt', draw)
}
