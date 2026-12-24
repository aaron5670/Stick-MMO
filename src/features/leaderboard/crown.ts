import Phaser from 'phaser'
import type { Point } from '../../core/city/rift-city.ts'
import { bounds } from '../../core/city/rift-city.ts'
import type { StreetFrame } from '../../core/protocol.ts'

export function floatingCrown(scene: Phaser.Scene, getLeader: () => number | undefined) {
  const rim = 0x26_17_18
  const gold = 0xff_d2_29
  const shine = 0xff_f4_aa
  const shape = [
    new Phaser.Math.Vector2(-9, -4),
    new Phaser.Math.Vector2(-4, 0),
    new Phaser.Math.Vector2(0, -7),
    new Phaser.Math.Vector2(4, 0),
    new Phaser.Math.Vector2(9, -4),
    new Phaser.Math.Vector2(7, 6),
    new Phaser.Math.Vector2(-7, 6),
  ]
  const crown = scene.add
    .graphics()
    .setDepth(bounds.height + 1)
    .setVisible(false)
  crown.fillStyle(gold).fillPoints(shape, true)
  crown.fillStyle(0xed_8c_0c).fillTriangle(9, -4, 7, 6, 2, 6).fillRect(-7, 3, 14, 3)
  crown.fillStyle(shine).fillRect(-7, 2, 14, 1).fillTriangle(-3, 0, 0, -6, 0, 0)
  crown.lineStyle(1.6, rim).strokePoints(shape, true)
  for (const { x, y } of [shape[0], shape[2], shape[4]]) {
    crown.fillStyle(gold).fillCircle(x, y, 1.7).lineStyle(1.2, rim).strokeCircle(x, y, 1.7)
    crown.fillStyle(shine).fillCircle(x - 0.4, y - 0.5, 0.65)
  }
  crown.fillStyle(rim).fillCircle(0, 2.5, 2.3).fillStyle(0xff_44_51).fillCircle(0, 2.5, 1.4)
  const bob = { lift: 0 }
  scene.tweens.add({ targets: bob, lift: 3, duration: 850, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 })

  return (view: StreetFrame, feet: Point, riding: boolean) => {
    const leader = getLeader()
    const local = leader === view.id
    const other = leader === undefined ? undefined : view.nearby.get(leader)
    if (local && !riding && view.hp !== 0) {
      // Leave space for the hero's cyan marker even when aiming straight up.
      crown.setVisible(true).setPosition(feet[0], feet[1] - 65 - bob.lift)
    } else if (other && !other[3]) {
      crown.setVisible(true).setPosition(other[1], other[2] - 54 - bob.lift)
    } else {
      crown.setVisible(false)
    }
  }
}
