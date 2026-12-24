import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink, shadow } from '../../../core/ink.ts'

export function ease(t: number) {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}
export function arm(p: Pen, x: number, y: number, u: number, v: number, color = cream) {
  const d = `M${x} ${y}Q${x} ${v + 3} ${u} ${v}`
  p.line(d, ink, 6)
  p.line(d, color, 3)
  p.oval(u, v, 5, 4, color, ink, 1.4)
  p.oval(u + 2, v - 3, 2, 2, color)
}

export function receipt(p: Pen, x: number, y: number, h: number) {
  if (h < 1) {
    return
  }
  p.box(x - 8, y, 16, h, '#ffffea', ink, 1.2)
  for (let i = 4; i < h - 2; i += 4) {
    p.line(`M${x - 5} ${y + i}h${i % 12 ? 10 : 6}`, i % 12 ? ink : '#db173b', 1.2)
  }
}
export function cart(p: Pen, x: number, y: number) {
  p.oval(x, y, 19, 3, shadow, '')
  p.box(x - 18, y - 8, 36, 5, brass, ink, 1.5, 2)
  for (const i of [-11, 11]) {
    p.oval(x + i, y - 3, 4, 4, '#aaaac5', ink, 2)
  }
}
