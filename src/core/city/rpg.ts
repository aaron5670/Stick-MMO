import { distance } from './navigation.ts'
import type { Shot } from './pistol.ts'
import { range, reach, shoot } from './pistol.ts'
import type { Point } from './rift-city.ts'
import { spread } from './shotgun.ts'
import type { Travel } from './travel.ts'
import type { Equipment } from './weapon-pickup.ts'
import { weaponPickup } from './weapon-pickup.ts'

const blastRadius = 34
export const rocketReach = range + blastRadius

const spots: Point[] = [
  [675, 647],
  [252, 463],
  [403, 650],
  [415, 2290],
  [530, 556],
  [1094, 645],
  [2280, 1360],
  [3090, 996],
  [3410, 620],
  [3490, 2140],
]

export function createRpg(draw?: (limit: number) => number) {
  return weaponPickup(spots, 'rpgAt', draw)
}

// Keep one release for playback, with a separate hit record for each nearby actor.
export function contacts(shot: Shot) {
  return shot.splash ? [shot, ...shot.splash] : [shot]
}

export function playerShot(
  at: number,
  origin: Point,
  aim: Point,
  nav: Travel['nav'],
  targets: Iterable<[number, Point]>,
  equipment: Equipment
): Shot {
  if (equipment.shotgunAt !== undefined) {
    return spread(at, origin, aim, nav.open, targets, nav.clear)
  }
  if (equipment.rpgAt === undefined) {
    const shot = shoot(at, origin, aim, nav.open, targets, { orbAt: equipment.orbAt, clear: nav.clear })
    if (equipment.akAt !== undefined) {
      shot.ak = true
    }
    return shot
  }
  const actors = Array.from(targets)
  const limit = Math.min(range, Math.max(reach + 1, Math.hypot(...aim)))
  const shot = shoot(at, origin, aim, nav.open, actors, { limit, clear: nav.clear })
  shot.rpg = true
  shot.contact = true
  // A wall contact is the first blocked pixel. Keep the blast on the open side.
  const dx = Math.cos(shot.angle)
  const dy = Math.sin(shot.angle)
  if (!nav.open(shot.to)) {
    shot.to = [shot.to[0] - dx, shot.to[1] - dy]
  }
  const splash: Shot[] = []
  for (const [hit, feet] of actors) {
    if (hit === shot.hit || distance(shot.to, feet) > blastRadius || !nav.clear(shot.to, feet)) {
      continue
    }
    const angle = Math.atan2(feet[1] - shot.to[1], feet[0] - shot.to[0])
    splash.push({
      ...shot,
      headshot: undefined,
      targetFeet: feet,
      hit,
      hitDistance: distance(origin, feet),
      angle,
      to: [feet[0] - 6 * Math.cos(angle), feet[1] - 6 * Math.sin(angle)],
    })
  }
  if (splash.length) {
    shot.splash = splash
  }
  return shot
}
