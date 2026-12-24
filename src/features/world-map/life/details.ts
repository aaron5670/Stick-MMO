import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink } from '../../../core/ink.ts'

export function glow({ c, oval }: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, `${color}00`)
  oval(x, y, r, r, g, '')
  oval(x, y, r / 5, r / 5, '#fffbd9', '')
}
export function sparkle(p: Pen, x: number, y: number, t: number) {
  const r = 11 * Math.max(0, Math.sin(t)) ** 8
  if (r < 0.7) {
    return
  }
  p.local(x, y, () => {
    p.c.rotate(t / 2)
    p.path(`M0 ${-r}L2 -2 ${r} 0 2 2 0 ${r} -2 2 ${-r} 0 -2 -2Z`, cream, brass)
  })
}
export function smoke({ oval, c }: Pen, x: number, y: number, t: number, scale = 1) {
  for (let i = 0; i < 6; i += 1) {
    const u = (i / 6 + t * 0.47) % 1
    const r = (3 + u * 10) * scale
    c.save()
    c.globalAlpha = 0.66 * (1 - u)
    oval(x + (u * 26 + Math.sin(9 * u) * 6) * scale, y - u * 65 * scale, r, r * 0.8, '#fff9e2', '#85667466')
    c.restore()
  }
}
export function bulbs(
  p: Pen,
  x: number,
  y: number,
  count: number,
  spacing: number,
  t: number,
  color = '#ffb31e'
) {
  for (let i = 0; i < count; i += 1) {
    const u = x + i * spacing
    const lit = (i + Math.floor(t * 9)) % 5
    if (lit === 0) {
      glow(p, u, y, 11, color)
    } else {
      p.oval(u, y, 2.4, 2.4, lit === 1 ? cream : '#a3411c', ink, 0.5)
    }
  }
}
export function sign(p: Pen, x: number, y: number, label: string, fill = ink) {
  const w = label.length * 6.5 + 10
  p.box(x - w / 2, y - 8, w, 16, fill, brass, 1.4, 2)
  p.text(label, x, y + 3.4, 9, cream)
}
