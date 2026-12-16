import Phaser from 'phaser'
import type { Pose, Shot } from '../../core/city/pistol.ts'
import { flight, handHeight, hitDamage, maxDamage, smokeLife } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import blood from './blood.png?url'
import { bloodEffects } from './blood.ts'
import damage from './damage.png?url'
import flash from './flash.png?url'
import spark from './spark.png?url'
import street from './street.wav?url'
import tracer from './tracer.png?url'

const sheets = {
  blood: { url: blood, frameWidth: 112, frameHeight: 96 },
  damage: { url: damage, frameWidth: 76, frameHeight: 68 },
  flash: { url: flash, frameWidth: 96, frameHeight: 72 },
  tracer: { url: tracer, frameWidth: 200, frameHeight: 40 },
  spark: { url: spark, frameWidth: 136, frameHeight: 80 },
}
type Sheet = keyof typeof sheets | 'rift-pulse' | 'rift-burst' | 'rift-impact' | 'rift-damage'

export function loadPistol(scene: Phaser.Scene) {
  if ('context' in scene.sound) {
    scene.load.audio('pistol', street)
  }
  for (const [name, { url, frameWidth, frameHeight }] of Object.entries(sheets)) {
    scene.load.spritesheet(name, url, { frameWidth, frameHeight })
  }
}

const sparkLife = 200

function pose(shot: Shot, age: number, model: Pose) {
  if (age >= 180) {
    return
  }
  model.angle = shot.angle
  model.lift = Math.min(1, (180 - age) / 80)
  model.kick = age < 20 ? 0 : Math.max(0, (90 - age) / 70)
}

function aimPoses(model: (id: number) => Pose, view?: StreetFrame, angle?: number) {
  // Aim follows the cursor even during recoil. Fired tracers keep their original path.
  if (angle !== undefined) {
    model(0).aim = angle
  }
  if (view?.orbAt !== undefined) {
    model(0).orb = true
  }
  for (const [id, , , , look, orb] of view?.nearby.values() ?? []) {
    if (orb) {
      model(id).orb = true
    }
    if (typeof look === 'number') {
      model(id).aim = look
    }
  }
}

export function effects(scene: Phaser.Scene) {
  const splashes = bloodEffects()
  const pool: Phaser.GameObjects.Image[] = []
  let used = 0
  let shaken: Shot | undefined
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  for (const name of Object.keys(sheets)) {
    scene.textures.get(name).setFilter(Phaser.Textures.FilterMode.NEAREST)
  }

  function sprite(name: Sheet, index: number, x: number, y: number, ox: number, oy: number, z: number) {
    const image = pool[used] ?? scene.add.image(0, 0, name)
    pool[used] = image
    used += 1
    return image
      .setTexture(name, index)
      .setDisplayOrigin(ox, oy)
      .setPosition(Math.round(x), Math.round(y))
      .setVisible(true)
      .setScale(1)
      .setRotation(0)
      .setCrop()
      .setDepth(z)
  }

  function visible([x, y]: Point) {
    const camera = scene.cameras.main
    return (
      Math.abs(x - camera.midPoint.x) < camera.displayWidth / 2 + 92 &&
      Math.abs(y - camera.midPoint.y) < camera.displayHeight / 2 + 100
    )
  }

  function drawBlood(feet: Point, sign: number, ground: number, air?: number) {
    if (!visible(feet)) {
      return
    }
    const [x, y] = feet
    sprite('blood', ground, x, y, 44, 60, 0).setScale(sign, 1)
    if (air !== undefined) {
      sprite('blood', air, x, y, 44, 60, y + 4).setScale(sign, 1)
    }
  }

  function pulse(shot: Shot, age: number) {
    const {
      from: [x, y],
      to: [u, v],
      angle,
      variant,
    } = shot
    if (age < 180 && visible(shot.from) && !reducedMotion.matches) {
      sprite('rift-burst', Math.floor(age / 6), x, y - handHeight, 56, 64, y + 2).setScale(0.36)
    }
    if (age >= flight) {
      return
    }
    const t = 0.12 + (0.88 * age) / flight
    const z = y + (v - y) * t
    const tail = Math.min(108, Math.ceil(t * Math.hypot(u - x, v - y)))
    sprite(
      'rift-pulse',
      12 * variant + Math.floor((12 * age) / flight),
      x + (u - x) * t,
      z - handHeight,
      108,
      30,
      z + 2
    )
      .setRotation(angle)
      .setCrop(108 - tail, 0, 36 + tail, 60)
  }

  function launch(shot: Shot, age: number, model: Pose) {
    if (age < 0 || age >= smokeLife) {
      return
    }
    pose(shot, age, model)
    if (shot.orb) {
      pulse(shot, age)
      return
    }
    const {
      from: [x, y],
      to: [u, v],
      angle,
      variant,
    } = shot
    const sign = Math.cos(angle) < 0 ? -1 : 1
    if (visible(shot.from)) {
      const flashFrame = Math.floor((54 * age) / smokeLife)
      const image = sprite('flash', 54 * variant + flashFrame, x, y - handHeight, 44, 66 - handHeight, y + 2)
      if (flashFrame < 2) {
        image.setRotation(angle).setScale(1, sign)
      } else {
        // Let the hit pose read through lingering smoke at close range.
        image.setScale(sign, 1).setDepth(y - 0.5)
      }
    }
    const since = age - flight
    if (since < 0) {
      const t = 0.15 + 0.85 * (age / flight)
      const length = Math.hypot(u - x, v - y)
      if (length < 3) {
        return
      }
      const tail = Math.min(184, Math.ceil(t * length))
      const z = y + (v - y) * t
      sprite('tracer', Math.floor((4 * age) / flight), x + (u - x) * t, z - handHeight, 184, 19, z + 2)
        .setRotation(angle)
        .setCrop(184 - tail, 0, 16 + tail, 40)
    }
  }

  // Keep the number in its original row when an older hit fades.
  const lanes = new WeakMap<Shot, number>()
  const rows = new Map<number, number>()
  function damageRow(shot: Shot) {
    if (shot.hit === undefined) {
      return 0
    }
    const lane = lanes.get(shot) ?? rows.get(shot.hit) ?? 0
    lanes.set(shot, lane)
    rows.set(shot.hit, lane + 1)
    return lane
  }

  function drawDamage(shot: Shot, since: number) {
    const {
      angle,
      to: [x, y],
    } = shot
    const lane = damageRow(shot)
    // Alternate sides so a burst below the shooter leaves their face clear.
    const below = Math.sin(angle) > 0.75
    const side = lane % 2 === 0 ? 1 : -1
    const left = x + side * (below ? 38 : 20) - 10
    const top = y - (below ? 21 : 36) - Math.floor(lane / 2) * 23
    const sequence = maxDamage(shot, 'walker') - hitDamage(shot, 'walker')
    sprite(
      shot.orb ? 'rift-damage' : 'damage',
      sequence * 33 + Math.floor(since * 0.03),
      left,
      top,
      30,
      52,
      y + 5
    )
  }

  function orbImpact(shot: Shot, since: number) {
    const reduced = reducedMotion.matches
    if (since >= (reduced ? 100 : 400)) {
      return
    }
    const [x, y] = shot.to
    const frame = reduced ? 3 : Math.floor(since * 0.03)
    sprite('rift-impact', frame, x, y - handHeight, 48, 48, y + 3)
      .setScale(shot.hit === undefined ? 0.6 : 1)
      .setRotation(shot.angle)
  }

  function impact(shot: Shot, since: number, local: boolean) {
    const {
      angle,
      variant,
      to: [x, y],
    } = shot
    if (!visible(shot.to)) {
      return
    }
    if (shot.orb) {
      orbImpact(shot, since)
    }
    if (shot.remainingHp !== undefined) {
      drawDamage(shot, since)
      return
    }
    const age = Math.max(0, since - 16)
    if (shot.orb || age >= sparkLife) {
      return
    }
    const sign = Math.cos(angle) < 0 ? -1 : 1
    const index = 15 * variant + Math.floor((15 * age) / sparkLife)
    const image = sprite('spark', index, x, y - handHeight, 44, 64 - handHeight, y + 3)
    if (age < 40) {
      image.setRotation(angle).setScale(1, sign)
    } else {
      image.setScale(sign, 1)
    }
    if (local && since < 50 && shaken !== shot && !reducedMotion.matches) {
      shaken = shot
      const camera = scene.cameras.main
      camera.shake(45, 0.65 / Math.max(camera.width, camera.height))
    }
  }

  return (local: Shot[], now: number, view?: StreetFrame, angle?: number) => {
    // Real elapsed time keeps stains from outliving ten minutes when a tab sleeps.
    const clock = performance.now()
    rows.clear()
    used = 0
    const poses = new Map<number, Pose>()
    function model(id: number) {
      const key = id === view?.id ? 0 : id
      const value = poses.get(key) ?? {}
      poses.set(key, value)
      return value
    }
    function contact(shot: Shot, age: number, own: boolean) {
      const since = age - flight
      if (!shot.contact || since < 0) {
        return
      }
      splashes.hit(shot, clock - since)
      impact(shot, since, own)
      if (shot.hit !== undefined && since < 120) {
        const target = model(shot.hit)
        target.flash ||= since < 60
        target.stagger = Math.cos(shot.angle) * 4 * (1 - since / 120)
      }
    }
    for (const shot of local) {
      const age = now - shot.at
      launch(shot, age, model(0))
      if (!view?.shots || view.id === 0) {
        contact(shot, age, true)
      }
    }
    // The local launch already played. Only the room can confirm an online hit.
    if (view?.shots) {
      for (const [id, shot] of view.shots) {
        const age = view.tick * tickMs - shot.at
        if (id !== view.id) {
          launch(shot, age, model(id))
        }
        contact(shot, age, id === view.id)
      }
    }
    splashes.paint(clock, drawBlood)
    aimPoses(model, view, angle)
    for (let i = used; i < pool.length; i += 1) {
      pool[i].setVisible(false)
    }
    return poses
  }
}
