import type { Point } from '../../../core/city/rift-city.ts'

// A chapter waits for its audience, even across a casino visit. Never skip a scene offscreen.
const routes = {
  newlywed: [
    [-41, 1145, 1971],
    [-37, 2100, 1263],
    [-35, 2342, 1322],
    [-37, 2100, 1263],
    [-44, 3064, 1920],
  ],
  vendor: [
    [-8, 289, 528],
    [-17, 3550, 270],
    [-21, 3526, 554],
    [-8, 289, 528],
  ],
  sponsor: [
    [-34, 1875, 1268],
    [-36, 1990, 1450],
    [-34, 1878, 1292],
    [-34, 1875, 1268],
  ],
} as const
export type Role = keyof typeof routes
export function chapters(role: Role) {
  const route = routes[role]
  let index = 0
  let start: number | undefined
  let last = 0
  let waiting = false
  return (
    t: number,
    [x, y]: Point,
    performer: (id: number, x: number, y: number, radius: number) => Point | undefined
  ) => {
    if (t < last) {
      start = undefined
      waiting = false
      index = 0
    }
    last = t
    const [id, u, v] = route[index]
    const distance = Math.hypot(u - x, v - y)
    if (waiting) {
      if (distance > 180) {
        waiting = false
      }
      return
    }
    if (distance > 172 || (start === undefined && distance > 133)) {
      start = undefined
      return
    }
    const actor = performer(id, u, v, 170)
    if (!actor || Math.hypot(actor[0] - x, actor[1] - y) > 185) {
      start = undefined
      return
    }
    start ??= t
    const age = t - start
    if (age >= 4) {
      index = (index + 1) % route.length
      waiting = index === 0 || (role === 'sponsor' && index === 3)
      start = undefined
      return
    }
    return { index, age, u: actor[0], v: actor[1] }
  }
}
