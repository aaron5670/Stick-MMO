import type { Point } from './rift-city.ts'

// Match the standing figure. Keep the zones stable through gait, recoil and stagger.
export const handHeight = 21
export const headHeight = 29
const headOffset = headHeight - handHeight
const radius = 7

function interval(low: number, high: number, direction: number) {
  if (direction === 0) {
    return [low <= 0 && high >= 0 ? 0 : Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY]
  }
  return direction > 0 ? [low / direction, high / direction] : [high / direction, low / direction]
}

// The tracer is drawn one hand height above its ground coordinates. Project
// each figure into that same plane and compare ray entry distances, not centres.
export function intersect(x: number, y: number, dx: number, dy: number, aim: Point) {
  const [left, right] = interval(x - 6, x + 6, dx)
  const [top, bottom] = interval(y - 2, y + handHeight, dy)
  const start = Math.max(left, top, 0)
  const body = start <= Math.min(right, bottom) ? start : Number.POSITIVE_INFINITY
  const cy = y - headOffset
  const along = x * dx + cy * dy
  const headGap = Math.abs(x * dy - cy * dx)
  const chord = radius ** 2 - headGap ** 2
  const head = chord >= 0 && along > 0 ? Math.max(0, along - Math.sqrt(chord)) : Number.POSITIVE_INFINITY
  // Looking straight up or down can put both zones on the same ray.
  // A click on the figure specifies which one the player was aiming at.
  const aimedHead = Math.hypot(aim[0] - x, aim[1] - cy) <= radius
  const aimedBody = Math.abs(aim[0] - x) <= 6 && aim[1] >= y - 2 && aim[1] <= y + handHeight
  // For a directional shot, a grazing head edge must not turn a line
  // through the centre of the chest into a headshot.
  const closerToHead = body === Number.POSITIVE_INFINITY || headGap < Math.abs(x * dy - y * dx)
  const headshot = aimedHead || (!aimedBody && head !== Number.POSITIVE_INFINITY && closerToHead)
  return { entry: Math.min(head, body), headshot, impact: headshot ? along : body }
}
