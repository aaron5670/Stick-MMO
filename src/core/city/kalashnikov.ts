import type { Point } from './rift-city.ts'
import { weaponPickup } from './weapon-pickup.ts'

const spots: Point[] = [
  [250, 650],
  [532, 2040],
  [568, 588],
  [740, 650],
  [2150, 1620],
  [3000, 650],
  [3150, 625],
  [3250, 1020],
  [3530, 680],
  [3580, 2230],
]

export function createKalashnikov(draw?: (limit: number) => number) {
  return weaponPickup(spots, 'akAt', draw)
}
