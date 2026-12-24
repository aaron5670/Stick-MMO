import type Phaser from 'phaser'
import type { Reaction, StreetLine } from '../../../core/city/pedestrians.ts'
import type { Point } from '../../../core/city/rift-city.ts'
import type { Cue } from './acting.ts'
import type { Gesture } from './gestures.ts'

const lines: Record<StreetLine, [string, Gesture]> = {
  bet: ['$20 says we win.', 'excited'],
  hoop: ['You paid the ref?', 'point'],
  ref: ['Both teams did.', 'shrug'],
  hello: ['Free hugs!', 'wave'],
  wallet: ['My wallet?!', 'surprise'],
  tip: ['Thanks for the tip!', 'goodbye'],
  helmets: ['Hard hats on!', 'adjust'],
  drinks: ['Safety first. Shots next.', 'point'],
  watch: ['Solid gold, baby!', 'watch'],
  pawn: ['I’ll give you $6.', 'shrug'],
  time: ['Got the time?', 'confused'],
  vows: ['That’s not your wife.', 'point'],
  bribe: ['$50 for your silence?', 'shrug'],
  blind: ['I saw nothing.', 'blind'],
  rent: ['VIP lounger. $80.', 'hips'],
  chair: ['Where’s my seat?', 'frustrated'],
  flamingo: ['Flamingo outbid you.', 'laugh'],
}

// Only allocate text for a visible speaker. The same row controls both the
// gesture and its bubble, so interruption and late arrival need no timers.
export function streetLine(scene: Phaser.Scene) {
  let label: Phaser.GameObjects.Text | undefined
  let bubble: Phaser.GameObjects.Graphics | undefined
  return (ms: number, [x, y]: Point, row?: Reaction): Cue | undefined => {
    label?.setVisible(false)
    bubble?.setVisible(false)
    if (!(row?.line && row.ambientUntil) || ms < row.at || ms >= row.ambientUntil) {
      return
    }
    const [text, gesture] = lines[row.line]
    const camera = scene.cameras.main
    const dx = camera.midPoint.x - x
    if (
      Math.abs(dx) > camera.displayWidth / 2 ||
      Math.abs(camera.midPoint.y - y) > camera.displayHeight / 2
    ) {
      return
    }
    label ??= scene.add
      .text(0, 0, '', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#182439',
        resolution: 3,
      })
      .setOrigin(0.5)
    bubble ??= scene.add.graphics()
    label.setText(text)
    const w = label.width + 14
    const limit = Math.max(0, (camera.displayWidth - w) / 2 - 4)
    const cx = camera.midPoint.x - Math.max(-limit, Math.min(limit, dx))
    const tip = Math.max(-w / 2 + 9, Math.min(w / 2 - 9, x - cx))
    bubble
      .clear()
      .setVisible(true)
      .setPosition(cx, y - 60)
      .setDepth(y + 6)
      .fillStyle(0x10_0f_19)
      .fillRoundedRect(-w / 2, -10, w, 20, 7)
      .fillTriangle(tip - 6, 7, tip + 6, 7, tip, 16)
      .fillStyle(0xff_f9_e6)
      .fillRoundedRect(2 - w / 2, -8, w - 4, 16, 5)
      .fillTriangle(tip - 4, 6, tip + 4, 6, tip, 13)
    label
      .setVisible(true)
      .setPosition(cx, y - 60)
      .setDepth(y + 7)
    return { gesture, layer: 'emotion', at: row.at, duration: row.ambientUntil - row.at }
  }
}
