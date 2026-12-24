import { groundMask } from './collision.ts'
import { casinoDoor } from './districts.ts'
import { createNavigation } from './navigation.ts'
import type { Point } from './rift-city.ts'
import { streetSpeed } from './rift-city.ts'
import { steer } from './travel.ts'

// Coordinates stay anchored to the entrance. Higher decks extend above the original plate.
export const lobby: Point = [830, 840]
const centre = 835
export const casinoSpeed = 245
// Project both maps at the same walking speed in screen pixels.
export const casinoUnits = casinoSpeed / streetSpeed

export function nearCasino(x: number, y: number) {
  return Math.abs(x - casinoDoor[0]) <= 36 && y >= casinoDoor[1] && y <= casinoDoor[1] + 44
}

// Leave room for both feet between the open panels. The wall stops the toes at four pixels past the facade.
export function atCasino([x, y]: Point) {
  return Math.abs(x - casinoDoor[0]) <= 23 && y >= casinoDoor[1] && y <= casinoDoor[1] + 5
}

export const balconyLift = 360
export const vipLift = 420
export const stairTop = 90
export const stairFoot = 322
// Both the painted treads and collision use this centre line, mirrored on the east.
export function stairX(y: number) {
  return 192 - 48 * Math.sin((Math.PI * (y - stairTop)) / (stairFoot - stairTop))
}

// Keep paper on the floor walkable. Each stool blocks only its own base.
export const slotSeats: Point[] = [
  [1130, 675],
  [1190, 708],
  [1264, 744],
  [1338, 771],
  [1411, 802],
]
// Floor anchors differ from the seat positions used by the sitting animation.
export const stoolBases: Point[] = [
  [390, 881],
  [474, 863],
  [560, 849],
  [1130, 690],
  [1190, 723],
  [1264, 764],
  [1338, 791],
  [1411, 826],
]

// The nearest stool owns the overlap. Exclude the rear aisle and the far side of the sign.
export function nearbySeat([x, y]: Point) {
  let nearest: number | undefined
  let distance = 77
  for (const [index, [sx, sy]] of slotSeats.entries()) {
    const gap = Math.hypot(x - sx, y - sy)
    if (y >= sy - 16 && gap < distance) {
      nearest = index
      distance = gap
    }
  }
  return nearest
}

// Unroll the curved staircases for collision. A vertical input keeps the same
// distance from the handrail, including when a step crosses either landing.
const size = { width: 1672, height: 941 + vipLift }
function bend(x: number, y: number) {
  if (y <= stairTop || y >= stairFoot) {
    return 0
  }
  return (stairX(y) - 192) * (x < centre ? 1 : -1)
}

function casinoNavigation() {
  const { cells, rect, block } = groundMask(size, casinoUnits)
  function floor(left: number, top: number, right: number, bottom: number) {
    rect(1, left, top + vipLift, right, bottom + vipLift)
  }
  function base(left: number, top: number, right: number, bottom: number) {
    block(left, top + vipLift, right, bottom + vipLift)
  }
  // Each cross section describes the actual floor contact before foot clearance.
  function rows(...sections: [y: number, left: number, right: number][]) {
    for (let i = 1; i < sections.length; i += 1) {
      const [top, l, r] = sections[i - 1]
      const [bottom, x, end] = sections[i]
      for (let y = top; y <= bottom; y += 1) {
        const t = (y - top) / (bottom - top)
        base(Math.round(l + t * (x - l)), y, Math.round(r + t * (end - r)), y)
      }
    }
  }
  floor(314, -158, 1358, -136)
  floor(801, -136, 869, 10)
  floor(85, 10, 1587, stairTop)
  for (const x of [192, 1480]) {
    floor(x - 51, stairTop, x + 51, stairFoot)
  }
  for (let x = 30; x <= size.width - 30; x += 1) {
    const edge = Math.min(x, size.width - x)
    floor(
      x,
      edge < 141 ? 334 : stairFoot,
      x,
      Math.floor(Math.min(905, 699 + edge * 0.72, 836 + edge * 0.137))
    )
  }
  // Balcony furniture, champagne bucket and rope ends.
  base(338, -10, 488, 39)
  base(491, 9, 515, 39)
  base(630, -10, 787, 26)
  base(883, -10, 1028, 26)
  for (const x of [1120, 1283]) {
    base(x - 67, -10, x + 67, 38)
  }
  // Reception wall, planters and curved desk.
  base(698, 551, 960, 590)
  for (const x of [702, 956]) {
    base(x - 19, 572, x + 19, 606)
  }
  rows([587, 745, 916], [611, 729, 929], [634, 730, 928], [649, 784, 874])
  // Roulette ropes and the angled card table.
  rows([557, 227, 409], [584, 158, 491], [638, 124, 521], [672, 104, 540], [740, 104, 540], [762, 162, 352])
  rows([734, 484, 568], [761, 327, 586], [804, 268, 578], [822, 272, 537], [862, 277, 431], [870, 332, 357])
  // The two banks step down towards the right. Paper and overhanging signs cast no shadow on navigation.
  rows(
    [606, 1110, 1170],
    [627, 1087, 1260],
    [649, 1087, 1316],
    [660, 1114, 1316],
    [661, 1156, 1316],
    [681, 1156, 1316],
    [682, 1217, 1316],
    [708, 1217, 1271]
  )
  rows(
    [654, 1322, 1490],
    [679, 1297, 1608],
    [740, 1299, 1611],
    [745, 1327, 1611],
    [746, 1377, 1611],
    [770, 1377, 1600],
    [771, 1460, 1599],
    [801, 1495, 1570]
  )
  base(1109, 803, 1152, 817)
  for (const [x, y] of stoolBases) {
    base(x - 14, y - 5, x + 14, y + 3)
  }
  return createNavigation(size, cells)
}
let navigation: ReturnType<typeof casinoNavigation> | undefined

export function walkCasino(start: Point, axis: Point, dt: number): Point {
  if (!(axis[0] || axis[1])) {
    return start
  }
  navigation ??= casinoNavigation()
  const distance = casinoSpeed * dt
  const steps = Math.max(1, Math.ceil(distance / 3))
  const [x, y] = start
  let feet: Point = [x - bend(x, y), y + vipLift]
  for (let i = 0; i < steps; i += 1) {
    feet = steer(navigation.clear, feet, axis, distance / steps)
  }
  const height = feet[1] - vipLift
  return [feet[0] + bend(feet[0], height), height]
}
