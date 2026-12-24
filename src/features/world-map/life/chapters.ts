import type { Point } from '../../../core/city/rift-city.ts'

// A chapter waits for its audience, even across a casino visit. Never skip a scene offscreen.
const routes = {
  newlywed: [
    [1145, 1971],
    [2100, 1263],
    [2342, 1322],
    [2100, 1263],
    [3064, 1920],
  ],
  vendor: [
    [289, 528],
    [3550, 270],
    [3526, 554],
    [289, 528],
  ],
  sponsor: [
    [1875, 1268],
    [1990, 1450],
    [1878, 1292],
    [1875, 1268],
  ],
} as const
export type Role = keyof typeof routes
export function chapters(role: Role) {
  const route = routes[role]
  let index = 0
  let start: number | undefined
  let last = 0
  let waiting = false
  return (t: number, [x, y]: Point) => {
    if (t < last) {
      start = undefined
      waiting = false
      index = 0
    }
    last = t
    const [u, v] = route[index]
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
    start ??= t
    const age = t - start
    if (age >= 4) {
      index = (index + 1) % route.length
      waiting = index === 0 || (role === 'sponsor' && index === 3)
      start = undefined
      return
    }
    return { index, age, u, v }
  }
}
