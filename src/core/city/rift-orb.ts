import type { Point } from './rift-city.ts'
import { weaponPickup } from './weapon-pickup.ts'

// Clear walking routes, away from hearts and the Station Square arrival queue.
const spots: Point[] = [
  [600, 650],
  [452, 556],
  [360, 466],
  [298, 645],
  [611, 738],
  [1220, 2140],
  [964, 645],
  [2060, 1360],
  [3120, 600],
  [3500, 667],
  [3380, 2210],
]

export function createRiftOrb(draw?: (limit: number) => number) {
  return weaponPickup(spots, 'orbAt', draw)
}
