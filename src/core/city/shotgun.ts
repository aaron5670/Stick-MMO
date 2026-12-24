import { distance } from './navigation.ts'
import type { Shot } from './pistol.ts'
import { shoot, shotgunRange } from './pistol.ts'
import type { Point } from './rift-city.ts'
import { weaponPickup } from './weapon-pickup.ts'

const spots: Point[] = [
  [220, 2040],
  [327, 2310],
  [810, 650],
  [635, 590],
  [1740, 1310],
  [3300, 640],
  [3050, 2250],
  [3430, 970],
  [3800, 1980],
  [120, 650],
]

export function createShotgun(draw?: (limit: number) => number) {
  return weaponPickup(spots, 'shotgunAt', draw)
}

// Resolve the centre first. A blocked ray ends at the obstacle even if another
// ray already hit that actor. Only the first hit per actor causes a reaction.
export function spread(
  at: number,
  origin: Point,
  aim: Point,
  open: (p: Point) => boolean,
  targets: Iterable<[number, Point]>,
  clear?: (a: Point, b: Point) => boolean
): Shot {
  const actors = Array.from(targets).filter(([, feet]) => distance(origin, feet) <= shotgunRange)
  const direction = Math.atan2(aim[1], aim[0])
  const ray = (offset: number) => {
    const angle = direction + offset
    const shot = shoot(
      at,
      origin,
      offset === 0 ? aim : [shotgunRange * Math.cos(angle), shotgunRange * Math.sin(angle)],
      open,
      actors,
      { limit: shotgunRange, clear }
    )
    shot.shotgun = true
    shot.contact = shot.hit !== undefined || !open(shot.to)
    return shot
  }
  const shot = ray(0)
  const seen = new Set([shot.hit])
  const ends: Point[] = []
  const splash: Shot[] = []
  for (const offset of [-0.14, 0.14, -0.28, 0.28]) {
    const pellet = ray(offset)
    ends.push(pellet.to)
    if (pellet.hit !== undefined && !seen.has(pellet.hit)) {
      seen.add(pellet.hit)
      splash.push(pellet)
    }
  }
  shot.pellets = ends
  if (splash.length) {
    shot.splash = splash
  }
  return shot
}
