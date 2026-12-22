import { balconyLift, vipLift } from '../../core/city/casino.ts'
import sheet from './champagne.png?url'

const bubbles = new Image()
bubbles.src = sheet
const highlights = [
  [835, 85],
  [817, 163],
  [634, 157],
  [674, 260],
  [995, 265],
  [948, 148],
] as const

export function brassGlint(c: CanvasRenderingContext2D, frame: number, x: number, y: number, size: number) {
  if (bubbles.naturalWidth) {
    c.drawImage(
      bubbles,
      (frame % 7) * 96 + 36,
      Math.floor(frame / 7) * 120 + 95,
      24,
      24,
      x - size / 2,
      y - size / 2,
      size,
      size
    )
  }
}

// Every 96 × 120 frame packs the champagne cascade above a reusable brass glint.
export function champagne(c: CanvasRenderingContext2D, seconds: number) {
  if (!bubbles.naturalWidth) {
    return
  }
  const frame = Math.floor(seconds * 18) % 36
  const x = (frame % 7) * 96
  const y = Math.floor(frame / 7) * 120
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(bubbles, x, y + 15, 96, 12, 336, 254 - balconyLift, 192, 8)
  c.drawImage(bubbles, x, y + 27, 96, 67, 336, 262 - balconyLift, 192, 134)
  const [gx, gy] = highlights[Math.floor(seconds / 2) % highlights.length]
  brassGlint(c, frame, gx, gy - (gy < 240 ? vipLift : balconyLift), 36)
  c.restore()
}
