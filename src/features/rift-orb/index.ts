import Phaser from 'phaser'
import type { Point } from '../../core/city/rift-city.ts'
import { bounds } from '../../core/city/rift-city.ts'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import orb from './arcane-orb.png?url'
import burst from './collect-burst.png?url'
import damage from './damage-36.png?url'
import equip from './equip.wav?url'
import impact from './impact.png?url'
import bolt from './plasma-shot.png?url'
import pulse from './pulse.wav?url'

export function loadRiftOrb(scene: Phaser.Scene) {
  scene.load.spritesheet('rift-orb', orb, { frameWidth: 136, frameHeight: 112, endFrame: 35 })
  scene.load.spritesheet('rift-burst', burst, { frameWidth: 112, frameHeight: 108, endFrame: 41 })
  scene.load.spritesheet('rift-pulse', bolt, { frameWidth: 144, frameHeight: 60, endFrame: 23 })
  scene.load.spritesheet('rift-impact', impact, { frameWidth: 96, frameHeight: 96, endFrame: 11 })
  scene.load.spritesheet('rift-damage', damage, { frameWidth: 76, frameHeight: 68 })
  if ('context' in scene.sound) {
    scene.load.audio('rift-equip', equip)
    scene.load.audio('rift-pulse', pulse)
  }
}

export function startRiftOrb(scene: Phaser.Scene) {
  for (const key of ['rift-orb', 'rift-burst', 'rift-pulse', 'rift-impact', 'rift-damage']) {
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST)
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  // Keep the glass readable over bright crossings and pale paving.
  const core = scene.add.circle(0, 0, 9, 0x48_1c_88).setStrokeStyle(1.5, 0x14_0a_26).setVisible(false)
  const pickup = scene.add.image(0, 0, 'rift-orb').setDisplayOrigin(68, 104).setScale(0.5).setVisible(false)
  const shadow = scene.add.ellipse(0, 0, 26, 7, 0x2b_12_52, 0.42).setVisible(false)
  const ring = scene.add.image(0, 0, 'rift-burst').setDisplayOrigin(56, 94).setVisible(false)
  const label = scene.add
    .text(0, 0, 'Rift Orb', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ecc8ff',
      stroke: '#2b1252',
      strokeThickness: 3,
      resolution: 3,
    })
    .setOrigin(0.5, 1)
    .setDepth(bounds.height + 1)
    .setVisible(false)
  function place(orbPickup: Point | undefined, ms: number) {
    core.setVisible(!!orbPickup)
    pickup.setVisible(!!orbPickup)
    shadow.setVisible(!!orbPickup)
    if (orbPickup) {
      core.setPosition(orbPickup[0], orbPickup[1] - 26).setDepth(orbPickup[1] - 0.1)
      pickup
        .setPosition(...orbPickup)
        .setDepth(orbPickup[1])
        .setFrame(reduced.matches ? 0 : Math.floor(ms * 0.015) % 36)
      shadow.setPosition(...orbPickup).setDepth(orbPickup[1] - 1)
    }
  }
  let last: number | undefined
  return ({ orbPickup, tick, orbAt, healing }: StreetFrame, [x, y]: Point, riding: boolean) => {
    const ms = tick * tickMs
    place(orbPickup, ms)
    const age = orbAt === undefined ? Number.POSITIVE_INFINITY : Math.max(0, ms - orbAt)
    if (
      last !== orbAt &&
      age < 250 &&
      'context' in scene.sound &&
      scene.sound.context.state === 'running' &&
      !document.hidden
    ) {
      scene.sound.play('rift-equip')
    }
    last = orbAt
    label.setVisible(!riding && age < 1500)
    ring.setVisible(!riding && age < 1350 && !reduced.matches)
    if (label.visible) {
      const rise = reduced.matches ? 0 : 14 * (1 - (1 - Math.min(1, age / 700)) ** 3)
      label
        .setPosition(Math.round(x), Math.round(y - (healing ? 94 : 57) - rise))
        .setAlpha(Math.min(1, (1500 - age) / 350))
    }
    if (ring.visible) {
      ring
        .setPosition(Math.round(x), Math.round(y))
        .setDepth(y + 2)
        .setFrame(Math.floor(age * 0.03))
    }
  }
}
