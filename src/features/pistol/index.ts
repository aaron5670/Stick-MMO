import type Phaser from 'phaser'
import { walkers } from '../../core/city/pedestrians.ts'
import type { Shot } from '../../core/city/pistol.ts'
import { canFire, handHeight, shoot, shotLife } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { CityLink, PaintPistol, Pistol, Solo, StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import { effects } from './effects.ts'
import { pistolAudio } from './sound.ts'

export { loadPistol } from './effects.ts'

function* onlineTargets(view: StreetFrame, crowd: Point[]): Generator<[number, Point]> {
  if (view.shots) {
    yield* walkers(crowd, view.down)
    for (const [id, x, y, passenger] of view.nearby.values()) {
      if (!passenger) {
        yield [id, [x, y]]
      }
    }
  }
}

export function startPistol(
  scene: Phaser.Scene,
  signal: AbortSignal,
  solo: Pick<Solo, 'hit' | 'targets'>,
  link?: CityLink,
  onShot?: () => void
): Pistol {
  const draw = effects(scene)
  const audio = pistolAudio(scene, signal, onShot)
  const local: Shot[] = []
  let pending: Point | undefined
  let cursor: Point | undefined
  let lastPress = Number.NEGATIVE_INFINITY
  let feet: Point = [0, 0]
  let facing = 1
  let disabled = false
  let shared = false

  function fire(offset: Point) {
    const now = performance.now()
    if (disabled || pending || !canFire(offset, now, lastPress)) {
      return
    }
    lastPress = now
    pending = offset
    if (shared) {
      link?.fire(offset)
    }
  }

  function direction([x, y]: Point): Point {
    const offset: Point = [x, y + handHeight]
    // At the pivot keep the last valid direction instead of flipping.
    return Math.hypot(...offset) < 1 ? (cursor ?? [facing * 150, 0]) : offset
  }

  function track(offset?: Point) {
    cursor = offset && direction(offset)
  }

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'Space' && !e.altKey && !e.ctrlKey && !e.metaKey && e.target === document.body) {
        e.preventDefault()
        if (!e.repeat) {
          fire(cursor ?? [facing * Math.min(150, scene.cameras.main.displayWidth * 0.35), 0])
        }
      }
    },
    { signal }
  )

  function expire(now: number) {
    for (let i = local.length - 1; i >= 0; i -= 1) {
      if (now - local[i].at >= shotLife(local[i])) {
        local.splice(i, 1)
      }
    }
  }

  function updatePlayback(view: StreetFrame, riding: boolean) {
    disabled = riding || view.hp === 0
    const online = view.id !== 0 && !!view.shots
    if (shared !== online || disabled) {
      local.length = 0
      pending = undefined
      lastPress = Number.NEGATIVE_INFINITY
    }
    shared = online
  }

  function aimAngle() {
    return cursor && !disabled ? Math.atan2(cursor[1], cursor[0]) : undefined
  }

  const paint: PaintPistol = (travel, view, crowd) => {
    const now = view.id === 0 ? view.tick * tickMs : performance.now()
    if (travel.feet[0] !== feet[0]) {
      facing = Math.sign(travel.feet[0] - feet[0])
    }
    ;({ feet } = travel)
    updatePlayback(view, travel.riding)
    expire(now)
    if (pending) {
      // Launch on the first frame after input, anchored to the displayed feet.
      const targets = view.id === 0 ? solo.targets(crowd) : onlineTargets(view, crowd)
      const shot = shoot(now, feet, pending, travel.nav.open, targets)
      if (view.id === 0) {
        solo.hit(shot, travel)
      }
      local.push(shot)
      audio?.local()
      facing = Math.sign(pending[0]) || facing
      pending = undefined
    }
    audio?.street(view, travel.riding ? travel.cabin : feet, crowd)
    const angle = aimAngle()
    link?.look(angle)
    const poses = draw(local, now, view, angle)
    for (const id of view.down ?? []) {
      poses.set(id, { hidden: true })
    }
    return poses
  }
  return { fire: (offset) => fire(direction(offset)), paint, track }
}
