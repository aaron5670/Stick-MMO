import love from '../../core/heart-pickup.png?url'
import type { Pen } from '../../core/ink.ts'
import coins from './coin-drop.png?url'
import fire from './fire-breath.png?url'
import broken from './heart-lost.png?url'
import impact from './hit-spark.png?url'

function sheet(url: string, w: number, h: number, columns: number, frames: number, ox = w / 2, oy = h / 2) {
  const img = new Image()
  img.src = url
  return (p: Pen, x: number, y: number, scale: number, t: number) => {
    if (t < 0 || !img.naturalWidth) {
      return
    }
    const f = Math.floor(t * 30) % frames
    p.c.save()
    p.c.imageSmoothingEnabled = false
    p.c.drawImage(
      img,
      (f % columns) * w,
      Math.floor(f / columns) * h,
      w,
      h,
      x - ox * scale,
      y - oy * scale,
      w * scale,
      h * scale
    )
    p.c.restore()
  }
}
export const hearts = sheet(love, 56, 60, 7, 36)
export const crack = sheet(broken, 96, 88, 7, 46)
export const payout = sheet(coins, 160, 88, 8, 91)

const jet = sheet(fire, 160, 116, 6, 45, 12, 72)
export const spark = sheet(impact, 136, 80, 4, 16, 44, 64)
export function pyro(p: Pen, x: number, y: number, t: number, size: number) {
  p.local(x, y, () => {
    p.c.rotate(-Math.PI / 2)
    jet(p, 0, 0, size, t)
  })
}
