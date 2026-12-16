import type Phaser from 'phaser'
import type { Actor } from './acting.ts'
import { ease } from './gestures.ts'

// Small marks beside the head, clear of the alert and conversation lane.
export function accent(g: Phaser.GameObjects.Graphics, a: Actor, x: number, y: number) {
  const { gesture, t } = a
  const sweat = gesture === 'exhausted'
  if (!(sweat || gesture === 'laugh' || gesture === 'excited' || gesture === 'highFive')) {
    return
  }
  const p = (t - 0.26) / 0.56
  if (p <= 0 || p >= 1) {
    return
  }
  const scale = ease(p * 5) * ease((1 - p) * 3)
  g.save()
    .translateCanvas(Math.round(x - 14), Math.round(y - 5 + (sweat ? 10 : -7) * p))
    .scaleCanvas(scale, scale)
  // Reuse the silhouette for the dark rim and the smaller colour inset.
  const heart = gesture === 'laugh'
  const bright = heart ? 0xff_65_92 : 0xff_dc_41
  const colour = sweat ? 0x62_de_ff : bright
  shape(g.fillStyle(0x20_1d_36), sweat, heart)
  shape(g.scaleCanvas(0.65, 0.65).fillStyle(colour), sweat, heart)
  g.fillStyle(0xff_ff_ff).fillRect(heart ? -3 : -1, heart ? -2 : -1, 2, 2)
  g.restore()
}

function shape(g: Phaser.GameObjects.Graphics, sweat: boolean, heart: boolean) {
  if (sweat) {
    g.fillTriangle(-3, 1, 0, -5, 3, 1).fillCircle(0, 1, 3)
  } else if (heart) {
    g.fillCircle(-2, -1, 3).fillCircle(2, -1, 3).fillTriangle(-5, 0, 5, 0, 0, 5)
  } else {
    g.fillRect(-2, -5, 4, 10).fillRect(-5, -2, 10, 4)
  }
}
