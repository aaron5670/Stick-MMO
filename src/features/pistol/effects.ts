import Phaser from 'phaser'
import type { Pose, Shot } from '../../core/city/pistol.ts'
import {
  blastLife,
  flight,
  handHeight,
  hitDamage,
  maxDamage,
  rocketFlight,
  smokeLife,
} from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { equippedWeapon } from '../../core/city/weapon-pickup.ts'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import blood from './blood.png?url'
import { bloodEffects } from './blood.ts'
import critHit from './crit-hit.png?url'
import critNumber from './crit-number.png?url'
import damage from './damage.png?url'
import flash from './flash.png?url'
import spark from './spark.png?url'
import street from './street.wav?url'
import tracer from './tracer.png?url'

const sheets = {
  blood: { url: blood, frameWidth: 112, frameHeight: 96 },
  'crit-hit': { url: critHit, frameWidth: 216, frameHeight: 136 },
  'crit-number': { url: critNumber, frameWidth: 152, frameHeight: 120 },
  damage: { url: damage, frameWidth: 76, frameHeight: 68 },
  flash: { url: flash, frameWidth: 96, frameHeight: 72 },
  tracer: { url: tracer, frameWidth: 200, frameHeight: 40 },
  spark: { url: spark, frameWidth: 136, frameHeight: 80 },
}
type Sheet =
  | keyof typeof sheets
  | 'rift-pulse'
  | 'rift-burst'
  | 'rift-impact'
  | 'rift-damage'
  | 'shotgun-fan'
  | 'ak-fork'
  | 'rpg-rocket'
  | 'rpg-blast'
  | 'rpg-damage'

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
  const duration = shot.rpg || shot.shotgun ? 300 : 180
  if (shot.ak && age < duration) {
    model.angle = shot.angle
    model.lift = 1 - age / duration
    model.kick = 0.46 * Math.max(0, 1 - age / 100)
    return
  }
  if (age >= duration) {
    return
  }
  model.angle = shot.angle
  model.lift = Math.min(1, (duration - age) / 80)
  if (shot.shotgun) {
    model.kick = 1.35 * Math.max(0, 1 - age / 200) ** 2
    return
  }
  if (shot.rpg) {
    model.kick = 1.2 * Math.max(0, 1 - age / 220) ** 2
    return
  }
  model.kick = age < 20 ? 0 : Math.max(0, (90 - age) / 70)
}

function aimPoses(model: (id: number) => Pose, view?: StreetFrame, angle?: number) {
  // Aim follows the cursor even during recoil. Fired tracers keep their original path.
  if (angle !== undefined) {
    model(0).aim = angle
  }
  function equip(id: number, weapon: ReturnType<typeof equippedWeapon>) {
    if (weapon === 'shotgun') {
      model(id).shotgun = true
    } else if (weapon === 'ak') {
      model(id).ak = true
    } else if (weapon === 'rpg') {
      model(id).rpg = true
    } else if (weapon) {
      model(id).orb = true
    }
  }
  if (view) {
    equip(0, equippedWeapon(view))
  }
  for (const [id, , , , look, weapon] of view?.nearby.values() ?? []) {
    equip(id, weapon)
    if (typeof look === 'number') {
      model(id).aim = look
    }
  }
}

export function effects(scene: Phaser.Scene, blast?: (at: Point, listener: Point) => void) {
  const heard = new WeakSet<Shot>()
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
      .setAlpha(1)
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

  function rocket(shot: Shot, age: number) {
    if (age >= rocketFlight) {
      return
    }
    const {
      from: [x, y],
      to: [u, v],
      angle,
    } = shot
    const t = 0.06 + (0.94 * age) / rocketFlight
    const z = y + (v - y) * t
    const tail = Math.min(252, Math.ceil((t * Math.hypot(u - x, v - y)) / 0.65) + 16)
    sprite(
      'rpg-rocket',
      Math.floor((8 * age) / rocketFlight),
      x + (u - x) * t,
      z - handHeight,
      252,
      42,
      z + 2
    )
      .setScale(0.65)
      .setRotation(angle)
      .setCrop(252 - tail, 0, 36 + tail, 76)
  }

  function explosion(shot: Shot, since: number, listener: Point) {
    if (!heard.has(shot)) {
      heard.add(shot)
      if (since < 150) {
        blast?.(shot.to, listener)
      }
    }
    if (since >= blastLife || !visible(shot.to)) {
      return
    }
    const [x, y] = shot.to
    if (reducedMotion.matches) {
      if (since < 150) {
        sprite('rpg-blast', 6, x, y - 5, 150, 196, y + 3).setScale(0.35)
      }
      return
    }
    const frame = Math.floor((since * 30) / blastLife)
    sprite('rpg-blast', frame, x, y - 5, 150, 196, y + 3).setScale(0.6)
  }

  function drawFlash(shot: Shot, age: number) {
    const {
      from: [x, y],
      angle,
      variant,
    } = shot
    const sign = Math.cos(angle) < 0 ? -1 : 1
    if (!visible(shot.from)) {
      return
    }
    if (shot.ak) {
      if (age >= 100) {
        return
      }
      sprite('ak-fork', reducedMotion.matches ? 1 : Math.floor(age / 25), x, y - handHeight, 32, 32, y + 2)
        .setRotation(angle)
        .setScale(reducedMotion.matches ? 0.35 : 0.75)
      return
    }
    const flashFrame = Math.floor((54 * age) / smokeLife)
    const image = sprite('flash', 54 * variant + flashFrame, x, y - handHeight, 44, 66 - handHeight, y + 2)
    if (flashFrame < 2) {
      image.setRotation(angle).setScale(1, sign)
    } else {
      // Let the hit pose read through lingering smoke at close range.
      image.setScale(sign, 1).setDepth(y - 0.5)
    }
  }

  function launch(shot: Shot, age: number, model: Pose) {
    if (age < 0 || age >= smokeLife) {
      return
    }
    pose(shot, age, model)
    if (shot.rpg) {
      rocket(shot, age)
      return
    }
    if (shot.orb) {
      pulse(shot, age)
      return
    }
    if (shot.shotgun) {
      shotgunFlash(shot, age)
    } else {
      drawFlash(shot, age)
    }
    streak(shot, shot.to, age)
    for (const end of shot.pellets ?? []) {
      streak(shot, end, age)
    }
  }

  function shotgunFlash(shot: Shot, age: number) {
    if (!visible(shot.from)) {
      return
    }
    const [x, y] = shot.from
    const frame = Math.floor(age / 20)
    const sign = Math.cos(shot.angle) < 0 ? -1 : 1
    if (reducedMotion.matches) {
      if (frame < 3) {
        sprite('shotgun-fan', 1, x, y - handHeight, 44, 61, y + 2)
          .setScale(0.52)
          .setRotation(shot.angle)
      }
      return
    }
    const fan = sprite('shotgun-fan', frame, x, y - handHeight, 44, 61, y + 2)
    if (frame < 3) {
      fan.setRotation(shot.angle).setScale(1, sign)
    } else {
      fan.setScale(sign, 1).setDepth(y - 0.5)
    }
  }

  function streak(shot: Shot, [u, v]: Point, age: number) {
    const [x, y] = shot.from
    const since = age - flight
    if (since < 0) {
      const angle = Math.atan2(v - y, u - x)
      const t = 0.15 + 0.85 * (age / flight)
      const length = Math.hypot(u - x, v - y)
      if (length < 3) {
        return
      }
      const tail = Math.min(shot.ak || shot.shotgun ? 36 : 184, Math.ceil(t * length))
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
    const sheet = shot.orb ? 'rift-damage' : 'damage'
    const sequence = maxDamage(shot, 'walker') - hitDamage(shot, 'walker')
    sprite(
      shot.rpg || shot.shotgun ? 'rpg-damage' : sheet,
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

  function rifleImpact(shot: Shot, since: number) {
    if (since >= 200) {
      return
    }
    const {
      to: [x, y],
      angle,
    } = shot
    sprite(
      'ak-fork',
      reducedMotion.matches ? 5 : 4 + Math.floor(since / 25),
      x,
      y - handHeight,
      32,
      32,
      y + 3
    )
      .setRotation(angle)
      .setScale(shot.hit === undefined || reducedMotion.matches ? 0.44 : 0.78)
  }

  function criticalImpact(shot: Shot, since: number) {
    const [x, y] = shot.to
    const [cx, ground] = shot.targetFeet ?? shot.to
    const reduced = reducedMotion.matches
    const sign = Math.cos(shot.angle) < 0 ? -1 : 1
    if (!reduced && since < 900) {
      sprite('crit-hit', Math.floor(since * 0.03), x, y - handHeight, 84, 80, ground + 6).setScale(
        sign * 0.65,
        0.65
      )
    }
    const lane = damageRow(shot)
    const loss = hitDamage(shot, shot.remainingHp === undefined ? 'player' : 'walker')
    const rise = reduced ? 0 : 10 * (1 - (1 - Math.min(1, since / 280)) ** 3)
    const scale = reduced ? 0.5 : 0.56 + 0.18 * Math.max(0, 1 - since / 120)
    // The local health loss popup occupies the right side of the screen.
    const side = lane % 2 === 0 ? -1 : 1
    const top = ground - 54 - rise - Math.floor(lane / 2) * 28
    sprite('crit-number', (loss - 10) / 2, cx + side * 16, top, 76, 60, ground + 7)
      .setScale(scale)
      .setAlpha(Math.min(1, (1050 - since) / 200))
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
    if (shot.critical) {
      criticalImpact(shot, since)
      return
    }
    if (shot.orb) {
      orbImpact(shot, since)
    } else if (shot.ak) {
      rifleImpact(shot, since)
    }
    if (shot.remainingHp !== undefined) {
      drawDamage(shot, since)
      return
    }
    const age = Math.max(0, since - 16)
    if (shot.ak || shot.orb || shot.rpg || age >= sparkLife) {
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

  return (local: Shot[], now: number, listener: Point, view?: StreetFrame, angle?: number) => {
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
    function react(shot: Shot, since: number, own: boolean) {
      splashes.hit(shot, clock - since)
      impact(shot, since, own)
      if (shot.hit !== undefined && since < 120) {
        const target = model(shot.hit)
        target.flash ||= since < 60
        target.stagger = Math.cos(shot.angle) * 4 * (1 - since / 120)
      }
    }
    function contact(shot: Shot, age: number, own: boolean) {
      const since = age - (shot.rpg ? rocketFlight : flight)
      if (since < 0) {
        return
      }
      if (shot.rpg) {
        explosion(shot, since, listener)
      }
      if (shot.contact) {
        react(shot, since, own)
      }
      for (const hit of shot.splash ?? []) {
        react(hit, since, false)
      }
    }
    for (const shot of local) {
      const age = now - shot.at
      launch(shot, age, model(0))
      if (!(view?.shots && view.id !== 0)) {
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
