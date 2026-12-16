import type { Point } from './rift-city.ts'
import { weaponPickup } from './weapon-pickup.ts'

const spots: Point[] = [
  [250, 650],
  [532, 1020],
  [568, 588],
  [740, 650],
  [720, 1020],
  [1300, 650],
  [1450, 625],
  [1550, 1020],
  [1830, 680],
  [1880, 1020],
]

export function createKalashnikov(draw?: (limit: number) => number) {
  return weaponPickup(spots, 'akAt', draw)
}
