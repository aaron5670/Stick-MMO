import type Phaser from 'phaser'
import type { Point } from '../../core/city/rift-city.ts'
import { bounds } from '../../core/city/rift-city.ts'
import sheet from '../../core/heart-pickup.png?url'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import heal from './heal.png'

export function loadHearts(scene: Phaser.Scene) {
  scene.load.spritesheet('heart-heal', heal, { frameWidth: 80, frameHeight: 104, endFrame: 57 })
  scene.load.spritesheet('heart-pickup', sheet, { frameWidth: 56, frameHeight: 60, endFrame: 35 })
}

export function startHearts(scene: Phaser.Scene) {
  const pool: Phaser.GameObjects.Image[] = []
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const bloom = scene.add
    .image(0, 0, 'heart-heal')
    .setOrigin(0.5, 92 / 104)
    .setVisible(false)
  const label = scene.add
    .text(0, 0, '', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#78ffb4',
      stroke: '#062b25',
      strokeThickness: 3,
      resolution: 3,
    })
    .setOrigin(0.5, 1)
    .setDepth(bounds.height + 1)
    .setVisible(false)
  return ({ hearts = [], tick, healing }: StreetFrame, [px, py]: Point) => {
    let count = 0
    for (const [x, y] of hearts) {
      pool[count] ??= scene.add.image(0, 0, 'heart-pickup').setOrigin(0.5, 52 / 60)
      const frame = reduced.matches ? 0 : (Math.floor((tick * tickMs * 30) / 1000) + x + y) % 36
      pool[count].setVisible(true).setPosition(x, y).setDepth(y).setFrame(frame)
      count += 1
    }
    for (let i = count; i < pool.length; i += 1) {
      pool[i].setVisible(false)
    }

    label.setVisible(!!healing)
    bloom.setVisible(!!healing && !reduced.matches)
    if (!healing) {
      return
    }
    const age = Math.max(0, tick * tickMs - healing.at)
    const rise = reduced.matches ? 0 : 22 * (1 - (1 - Math.min(1, age / 950)) ** 3)
    label
      .setText(`+${healing.amount} HP`)
      .setPosition(Math.round(px), Math.round(py - 55 - rise))
      .setAlpha(Math.min(1, Math.max(0, (1900 - age) / 400)))
    if (!reduced.matches) {
      bloom
        .setPosition(Math.round(px), Math.round(py))
        .setDepth(py + 2)
        .setFrame(Math.min(57, Math.floor((age * 30) / 1000)))
    }
  }
}
