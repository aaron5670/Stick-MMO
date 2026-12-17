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
  c.drawImage(bubbles, x + 36, y + 95, 24, 24, gx - 18, gy - 18 - (gy < 240 ? vipLift : balconyLift), 36, 36)
  c.restore()
}
