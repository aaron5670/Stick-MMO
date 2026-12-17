import { intersect } from './hitboxes.ts'
import type { Point } from './rift-city.ts'
import type { Equipment } from './weapon-pickup.ts'

export interface Shot {
  ak?: true
  angle: number
  at: number
  contact: boolean
  critical?: true
  from: Point
  headshot?: true
  hit?: number
  hitDistance?: number
  orb?: true
  pellets?: Point[]
  remainingHp?: number
  rpg?: true
  shotgun?: true
  splash?: Shot[]
  targetFeet?: Point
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

export { handHeight } from './hitboxes.ts'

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
  return shot.remainingHp === undefined && !shot.splash && !shot.critical ? smokeLife : flight + 1050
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
  const damage = Math.round(maxDamage(shot, target) * (1 - progress / 2))
  return shot.critical ? damage * 2 : damage
}

// Only the simulation applying HP loss rolls. Prediction and rendering stay deterministic.
export function resolveDamage(shot: Shot, target: 'player' | 'walker') {
  if (shot.headshot && Math.random() < 0.1) {
    shot.critical = true
  }
  return hitDamage(shot, target)
}

export function canFire(aim: Point, now: number, last = Number.NEGATIVE_INFINITY, previous?: Shot) {
  const interval = previous?.ak ? akInterval : recovery
  const delay = previous?.shotgun ? shotgunInterval : interval
  const length = Math.hypot(...aim)
  return length >= 1 && length <= 1024 && now - last >= (previous?.rpg ? rocketInterval : delay)
}

function nearestHit(
  origin: Point,
  aim: Point,
  dx: number,
  dy: number,
  end: number,
  actors: Iterable<[number, Point]>
) {
  let nearest: (ReturnType<typeof intersect> & { id: number; feet: Point; distance: number }) | undefined
  for (const [id, feet] of actors) {
    const x = feet[0] - origin[0]
    const y = feet[1] - origin[1]
    const distance = Math.hypot(x, y)
    if (x * dx + y * dy <= 0 || distance > range + 6) {
      continue
    }
    const zone = intersect(x, y, dx, dy, aim)
    if (zone.entry > end) {
      continue
    }
    if (!nearest || zone.entry < nearest.entry || (zone.entry === nearest.entry && id < nearest.id)) {
      nearest = { id, feet, distance, ...zone }
    }
  }
  return nearest
}

export function shoot(
  at: number,
  origin: Point,
  aim: Point,
  open: (p: Point) => boolean,
  actors: Iterable<[number, Point]>,
  {
    orbAt,
    limit = range,
    clear,
  }: { orbAt?: number; limit?: number; clear?: (a: Point, b: Point) => boolean } = {}
): Shot {
  const length = Math.hypot(...aim)
  const dx = aim[0] / length
  const dy = aim[1] / length
  const point = (d: number): Point => [origin[0] + dx * d, origin[1] + dy * d]
  const target = nearestHit(origin, aim, dx, dy, limit, actors)
  const end = target ? Math.max(1, Math.min(limit, target.impact)) : limit
  const shot: Shot = {
    at,
    ...(orbAt === undefined ? {} : { orb: true as const }),
    angle: Math.atan2(aim[1], aim[0]),
    from: point(Math.min(end, reach)),
    to: point(end),
    contact: !!target,
    variant: Math.floor(at / recovery) % 2,
  }
  for (let d = 1; d <= end; d += 1) {
    if (!open(point(d))) {
      shot.from = point(Math.min(d, reach))
      shot.to = point(d)
      shot.contact = true
      return shot
    }
  }
  // A tall silhouette may project over a wall even with a clear tracer.
  if (target && (!clear || clear(origin, target.feet))) {
    shot.hit = target.id
    shot.hitDistance = target.distance
    shot.targetFeet = target.feet
    if (target.headshot) {
      shot.headshot = true
    }
  }
  return shot
}
