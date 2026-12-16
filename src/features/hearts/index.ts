import type Phaser from 'phaser'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import sheet from './heart-pickup.png?inline'

export function loadHearts(scene: Phaser.Scene) {
  scene.load.spritesheet('heart-pickup', sheet, { frameWidth: 56, frameHeight: 60, endFrame: 35 })
}

export function startHearts(scene: Phaser.Scene) {
  const pool: Phaser.GameObjects.Image[] = []
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  return ({ hearts = [], tick }: StreetFrame) => {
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
  }
}
