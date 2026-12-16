import type { Point } from './rift-city.ts'

export interface Shot {
  angle: number
  at: number
  contact: boolean
  from: Point
  hit?: number
  orb?: true
  remainingHp?: number
  rpg?: true
  splash?: Shot[]
  to: Point
  variant: number
}

export interface Pose {
  aim?: number
  angle?: number
  flash?: boolean
  hidden?: boolean
  kick?: number
  lift?: number
  orb?: true
  rpg?: true
  stagger?: number
}

export const handHeight = 21
const rocketInterval = 1200
export const rocketFlight = 140
export const blastLife = 1000
export function shotIntervalMs(orbAt?: number, rpgAt?: number) {
  if (rpgAt !== undefined) {
    return rocketInterval
  }
  return orbAt === undefined ? 800 : 400
}
const recovery = 100
export const reach = 24
export const flight = 60
export const smokeLife = 720
export function shotLife(shot: Shot) {
  if (shot.rpg) {
    return rocketFlight + Math.max(blastLife, 1050)
  }
  return shot.remainingHp === undefined ? smokeLife : flight + 1050
}
export const range = 180

export function canFire(aim: Point, now: number, last = Number.NEGATIVE_INFINITY, rocket = false) {
  const length = Math.hypot(...aim)
  return length >= 1 && length <= 1024 && now - last >= (rocket ? rocketInterval : recovery)
}

// Sample the shared street mask at ground level,
// while drawing the same line at the height of the hands.
export function shoot(
  at: number,
  origin: Point,
  aim: Point,
  open: (p: Point) => boolean,
  actors: Iterable<[number, Point]>,
  orbAt?: number
): Shot {
  const length = Math.hypot(...aim)
  const dx = aim[0] / length
  const dy = aim[1] / length
  const point = (d: number): Point => [origin[0] + dx * d, origin[1] + dy * d]
  let end = Math.min(range, Math.max(reach + 1, length))
  let hit: number | undefined
  let contact = length <= range
  for (const [id, feet] of actors) {
    const x = feet[0] - origin[0]
    const y = feet[1] - origin[1]
    const along = x * dx + y * dy
    if (along > 0 && along < end + 6 && Math.abs(x * dy - y * dx) < 8) {
      end = Math.max(1, along - 6)
      hit = id
      contact = true
    }
  }
  for (let d = 1; d <= end; d += 1) {
    if (!open(point(d))) {
      end = d
      hit = undefined
      contact = true
      break
    }
  }
  return {
    at,
    ...(orbAt === undefined ? {} : { orb: true as const }),
    angle: Math.atan2(dy, dx),
    from: point(Math.min(end, reach)),
    to: point(end),
    hit,
    contact,
    variant: Math.floor(at / recovery) % 2,
  }
}
