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

// These actors stay with their props. Only the street simulation owns targetable pedestrians.
export function attendant(
  p: Pen,
  x: number,
  y: number,
  hat: string,
  stride: number,
  reach: number,
  side = 1
) {
  p.local(x, y, () => {
    p.c.scale(side, 1)
    p.oval(1, 0, 11, 3, shadow, '')
    const bob = 2 * stride * stride
    const d = `M0 ${-23 - bob}v12L${-5 + stride * 5} 0M0 ${-11 - bob}L${6 - stride * 5} ${-bob}M0 -21l-8 6 3 5M1 -20L12 ${-17 - reach}`
    p.line(d, '#170f1c', 3)
    p.c.translate(0, -bob)
    p.oval(1, -29, 8, 8, cream, ink, 2)
    p.oval(5, -30, 1.3, 1.6, ink, '')
    p.line('M3 -26h3', ink, 1.1)
    p.path('M-8 -32Q-8 -42 1 -41Q10 -41 9 -34L14 -32Z', hat, ink, 1.6)
    p.line('M-5 -36q2 -3 5 -3', cream, 1.5)
    p.box(-5, -23, 10, 5, hat, ink, 1, 2)
  })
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
