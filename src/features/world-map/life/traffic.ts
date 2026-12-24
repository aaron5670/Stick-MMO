import type { Point } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink, shadow } from '../../../core/ink.ts'
import { circuit } from './circuit.ts'
import { glow } from './details.ts'
import type { Stage } from './stage.ts'

const fleet = [
  [circuit(150, 645, 1410, 1020), 24, 'BEER', 'CAB'],
  [circuit(2686, 645, 3946, 1020), 21, 'FUZZ', 'CASH'],
  [circuit(158, 1700, 1410, 2040), 27, 'HITCHED', 'VICE'],
] as const
const paint = {
  BEER: '#c34129',
  CAB: '#ffb915',
  FUZZ: '#4b79c9',
  CASH: '#37996a',
  HITCHED: '#fff3ee',
  VICE: '#d32674',
}
function car(p: Pen, kind: keyof typeof paint, t: number, a: number, braking: boolean) {
  const { c, box, line, oval } = p
  const side = Math.abs(Math.cos(a))
  const color = paint[kind]
  const w = 17 + side * (kind === 'HITCHED' ? 26 : 18)
  const up = Math.sin(a) < -0.5
  oval(0, 0, w + 3, 7, shadow, '')
  c.scale(Math.cos(a) < 0 ? -1 : 1, 1)
  if (kind === 'HITCHED' && side > 0.7) {
    for (const i of [1, -1]) {
      const v = 4 * i + Math.sin(22 * t + i) * 2
      line(`M${-w} -9l-17 ${v + 7}`, ink)
      box(-w - 20, v - 5, 8, 7, '#b4d7e3', ink, 1.3, 1)
    }
  }
  c.translate(0, Math.sin(t * 18) * 0.9)
  box(-w + 4, -34, w * 2 - 15, 23, color, ink, 2, 6)
  box(-w + 8, -31, w * 2 - 23, 13, p.gradient(-31, -18, '#11304c', '#62caff'), ink, 1.7, 3)
  line(`M${-w + 13} -21l6 -8m0 8 6 -8`, '#defaff', 1.7)
  if (side > 0.6) {
    line('M-3 -31v12', ink, 3)
  }
  box(-w, -18, w * 2, 16, color, ink, 2, 4)
  line(`M${-w + 4} -14h${w * 2 - 8}`, cream, 1.3)
  box(-w - 2, -7, 2 * w + 4, 5, '#c7c7cd', ink, 1.5, 2)
  for (const i of [-1, 1]) {
    const x = i * (w - 10)
    oval(x, -4, 6, 6, '#3f3747', ink, 2)
    oval(x, -4, 3, 3, '#ccc')
    line(`M${x} -4l${3 * Math.cos(t * 18)} ${3 * Math.sin(t * 18)}`, ink, 1.2)
    const rear = side > 0.6 ? i < 0 : up
    const u = i * (w - 4)
    box(u - 3, -14, 6, 6, rear ? '#f32235' : cream, ink, 1, 1)
    if (braking && rear) {
      glow(p, u, -11, 11, '#ff161d')
    }
  }
  c.scale(Math.cos(a) < 0 ? -1 : 1, 1)
  roof(p, kind, t)
}
function roof(p: Pen, kind: keyof typeof paint, t: number) {
  const { box } = p
  if (kind === 'FUZZ') {
    box(-10, -39, 19, 6, '#c33232')
    box(0, -39, 9, 6, '#166eff')
    glow(p, Math.sin(t * 8) > 0 ? 4 : -5, -37, 11, Math.sin(t * 8) > 0 ? '#4799ff' : '#ff3434')
  } else {
    box(-19, -42, 38, 10, ink, brass, 1, 2)
    p.text(kind, 0, -34, 8, cream)
  }
}
export function traffic(s: Stage, t: number, [x, y]: Point) {
  for (const [route, seconds, first, second] of fleet) {
    for (const kind of [first, second]) {
      const { x: u, y: v, a } = route(t / seconds + (kind === first ? 0.12 : 0.62))
      const gap = Math.hypot(u - x, v - y)
      s.stamp(kind, u, v - 18, 1, 134, 76, (p) => {
        p.c.translate(0, 18)
        p.c.globalAlpha = Math.min(1, 0.32 + gap / 95)
        car(p, kind, t, a, gap < 98)
      })
    }
  }
}
