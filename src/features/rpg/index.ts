import Phaser from 'phaser'
import type { Point } from '../../core/city/rift-city.ts'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import blast from './blast.wav?url'
import damage from './damage.png?url'
import burst from './equip.png?url'
import equip from './equip.wav?url'
import launch from './launch.wav?url'
import pickup from './pickup.png?url'
import rocket from './rocket.png?url'
import explosion from './small-explosion.png?url'

const sheets = {
  'rpg-pickup': { url: pickup, frameWidth: 76, frameHeight: 68, endFrame: 29 },
  'rpg-equip': { url: burst, frameWidth: 112, frameHeight: 108, endFrame: 41 },
  'rpg-rocket': { url: rocket, frameWidth: 288, frameHeight: 76, endFrame: 7 },
  'rpg-blast': { url: explosion, frameWidth: 300, frameHeight: 240, endFrame: 29 },
  'rpg-damage': { url: damage, frameWidth: 76, frameHeight: 68, endFrame: 32 },
}

export function loadRpg(scene: Phaser.Scene) {
  for (const [name, { url, ...frames }] of Object.entries(sheets)) {
    scene.load.spritesheet(name, url, frames)
  }
  if ('context' in scene.sound) {
    scene.load.audio('rpg-equip', equip)
    scene.load.audio('rpg-launch', launch)
    scene.load.audio('rpg-blast', blast)
  }
}

export function startRpg(scene: Phaser.Scene) {
  for (const name of Object.keys(sheets)) {
    scene.textures.get(name).setFilter(Phaser.Textures.FilterMode.NEAREST)
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const item = scene.add.image(0, 0, 'rpg-pickup').setDisplayOrigin(38, 57).setVisible(false)
  const shadow = scene.add.ellipse(0, 0, 34, 8, 0x40_17_22, 0.36).setVisible(false)
  const ring = scene.add.image(0, 0, 'rpg-equip').setDisplayOrigin(56, 94).setVisible(false)
  const label = scene.add
    .text(0, 0, 'RPG', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffdf66',
      stroke: '#461828',
      strokeThickness: 3,
      resolution: 3,
    })
    .setOrigin(0.5, 1)
    .setDepth(1402)
    .setVisible(false)
  function place(rpgPickup: Point | undefined, ms: number) {
    item.setVisible(!!rpgPickup)
    shadow.setVisible(!!rpgPickup)
    if (rpgPickup) {
      item
        .setPosition(...rpgPickup)
        .setDepth(rpgPickup[1])
        .setFrame(reduced.matches ? 0 : Math.floor(ms * 0.015) % 30)
      shadow.setPosition(...rpgPickup).setDepth(rpgPickup[1] - 1)
    }
  }
  let last: number | undefined
  return ({ rpgPickup, rpgAt, tick, healing }: StreetFrame, [x, y]: Point, riding: boolean) => {
    const ms = tick * tickMs
    place(rpgPickup, ms)
    const age = rpgAt === undefined ? Number.POSITIVE_INFINITY : Math.max(0, ms - rpgAt)
    if (
      last !== rpgAt &&
      age < 250 &&
      'context' in scene.sound &&
      scene.sound.context.state === 'running' &&
      !document.hidden
    ) {
      scene.sound.play('rpg-equip')
    }
    last = rpgAt
    label.setVisible(!riding && age < 1500)
    ring.setVisible(!riding && age < 1350 && !reduced.matches)
    if (label.visible) {
      const rise = reduced.matches ? 0 : 14 * (1 - (1 - Math.min(1, age / 700)) ** 3)
      label
        .setPosition(Math.round(x), Math.round(y - (healing ? 110 : 78) - rise))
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
