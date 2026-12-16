import type { Point } from './rift-city.ts'
import type { Equipment } from './weapon-pickup.ts'

export interface Shot {
  ak?: true
  angle: number
  at: number
  contact: boolean
  from: Point
  hit?: number
  hitDistance?: number
  orb?: true
  pellets?: Point[]
  remainingHp?: number
  rpg?: true
  shotgun?: true
  splash?: Shot[]
  to: Point
  variant: number
}

export interface Pose {
  aim?: number
  ak?: true
  angle?: number
  flash?: boolean
  hidden?: boolean
  kick?: number
  lift?: number
  orb?: true
  rpg?: true
  shotgun?: true
  stagger?: number
}

export const handHeight = 21
const shotgunInterval = 900
export const shotgunRange = 120
const akInterval = 200
const rocketInterval = 1200
export const rocketFlight = 140
export const blastLife = 1000
export function shotIntervalMs({ orbAt, rpgAt, akAt, shotgunAt }: Equipment = {}) {
  if (shotgunAt !== undefined) {
    return shotgunInterval
  }
  if (akAt !== undefined) {
    return akInterval
  }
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
  return shot.remainingHp === undefined && !shot.splash ? smokeLife : flight + 1050
}
export const range = 180
const closeRange = 85

const pistolDamage = { player: 10, walker: 27 }
const heavyDamage = { player: 40, walker: 54 }
const orbDamage = { player: 20, walker: 36 }

export function maxDamage(shot: Shot, target: 'player' | 'walker') {
  if (shot.rpg || shot.shotgun) {
    return heavyDamage[target]
  }
  return (shot.orb ? orbDamage : pistolDamage)[target]
}

export function hitDamage(shot: Shot, target: 'player' | 'walker') {
  const { hitDistance = 0 } = shot
  const start = shot.shotgun ? 40 : closeRange
  const end = shot.shotgun ? shotgunRange : range
  const progress = Math.max(0, Math.min(1, (hitDistance - start) / (end - start)))
  return Math.round(maxDamage(shot, target) * (1 - progress / 2))
}

export function canFire(aim: Point, now: number, last = Number.NEGATIVE_INFINITY, previous?: Shot) {
  const interval = previous?.ak ? akInterval : recovery
  const delay = previous?.shotgun ? shotgunInterval : interval
  const length = Math.hypot(...aim)
  return length >= 1 && length <= 1024 && now - last >= (previous?.rpg ? rocketInterval : delay)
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
  let hitDistance: number | undefined
  let contact = length <= range
  for (const [id, feet] of actors) {
    const x = feet[0] - origin[0]
    const y = feet[1] - origin[1]
    const along = x * dx + y * dy
    if (along > 0 && along < end + 6 && Math.abs(x * dy - y * dx) < 8) {
      end = Math.max(1, along - 6)
      hit = id
      hitDistance = Math.hypot(x, y)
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
    hitDistance: hit === undefined ? undefined : hitDistance,
    contact,
    variant: Math.floor(at / recovery) % 2,
  }
}
