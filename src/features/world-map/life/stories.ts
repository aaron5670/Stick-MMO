import type { Point } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink } from '../../../core/ink.ts'
import type { Role } from './chapters.ts'
import { chapters } from './chapters.ts'
import { glow, sign, sparkle } from './details.ts'
import { arm, ease, receipt } from './props.ts'
import type { Stage } from './stage.ts'

function ring(p: Pen, x: number, y: number, t: number) {
  p.oval(x, y, 8, 8, '', ink, 5)
  p.oval(x, y, 8, 8, '', brass, 3)
  p.path(`M${x} ${y - 6}l-6 -6 3 -3h6l3 3Z`, '#9bfbff', ink, 1.3)
  sparkle(p, x, y - 13, t * 4)
}
function newlywed(p: Pen, i: number, t: number) {
  const swap = ease(t - 1)
  p.path('M-16 -40l-17 32 19 -6Z', '#fff7f9de', '#b96c87')
  if (i === 4) {
    p.box(0, -16, 28, 18, '#c35273', ink, 2, 2)
    p.line('M8 -16v-6h10v6', ink, 2)
    sign(p, 3, -58, 'JUST DIVORCED', '#902047')
  } else if (i === 2) {
    p.box(25, -12, 27, 13, '#992242', brass, 1.6, 3)
    arm(p, 53, -24, 39 - 35 * swap, -16)
    ring(p, 38 * swap, -22 - 17 * Math.sin(Math.PI * swap), t)
    p.oval(39 - 35 * swap, -16, 5, 5, '#c51634', cream, 2)
    if (t > 2) {
      sign(p, 38, -52, 'NEW')
    }
  } else if (i === 0 || i === 1) {
    ring(p, 2, -27, t)
    if (i === 1 && t > 1) {
      sign(p, 16, -61, 'ALL IN')
    }
  } else {
    const y = -18 - 32 * Math.sin(Math.PI * swap)
    p.oval(3 + 33 * swap, y, 6, 6, '#cf2033', cream, 2)
    if (t > 2) {
      sign(p, 16, -60, 'BUST')
    }
  }
}
function vendor(p: Pen, i: number, t: number) {
  const run = i === 1
  const x = -12
  const hide = ease(t - 1)
  if (run) {
    arm(p, 57, -22, 32, -20, '#333a72')
    p.oval(30, -20, 6, 6, '', ink, 2)
    glow(p, x + 35, -18, 14, Math.sin(t * 7) > 0 ? '#266fff' : '#eb1837')
  } else if (i === 3) {
    p.path('M-8 -28q-8 -4 -9 4l9 -2 9 2q-2 -8 -9 -4Z', ink)
  }
  const v = i === 2 ? hide : 0
  p.local(x + 15 + v * 28, -22 + v * 19, () => {
    p.c.rotate(v * 5)
    p.box(-5, -10, 10, 19, '#348455', ink, 1.6, 2)
    p.box(-3, -16, 6, 6, brass)
    p.box(-5, -6, 10, 10, cream)
    p.text('X', 0, 2, 9, ink)
  })
  if (i === 2) {
    p.box(27, -7, 31, 9, '#82797b', ink, 2)
    p.box(27, -52 + 36 * hide, 31, 12, brass, ink, 2)
    if (t > 2) {
      sign(p, 3, -59, 'NO EVIDENCE')
    }
  } else if (!run) {
    sign(p, 4, -58, i === 0 ? 'DETOX' : 'NEW OWNER', '#155b39')
  }
}
function sponsor(p: Pen, i: number, t: number) {
  const x = -12
  if (i === 2) {
    p.box(x - 13, -25, 26, 23, '#a85a30', ink, 2, 5)
    p.line(`M${x - 12} -20h24m-24 13h24`, ink, 3)
  } else if (i === 1) {
    p.metal(15, -24, 6)
    if (t > 1.3) {
      sign(p, 0, -58, 'ONE SPIN')
    }
  } else {
    receipt(p, 13, -30, 18)
    sign(p, 0, -58, i === 0 ? 'QUIT TODAY' : 'QUIT TOMORROW', '#423166')
  }
}
export function stories() {
  const cast = { newlywed, vendor, sponsor }
  const colours = { newlywed: '#ef649a', vendor: '#54c86d', sponsor: '#8165db' }
  const actors = (Object.keys(cast) as Role[]).map((role) => ({
    role,
    draw: cast[role],
    step: chapters(role),
  }))
  return (s: Stage, t: number, feet: Point) => {
    for (const { role, draw, step } of actors) {
      const scene = step(t, feet, s.performer)
      if (!scene) {
        continue
      }
      const { u, v, index, age } = scene
      s.stamp(role, u + 12, v - 30, v + 1, 190, 108, (p) => {
        p.c.translate(0, 30)
        p.c.globalAlpha = ease(age * 5) - ease((age - 3.5) * 2)
        p.path('M-20 -35q7 -12 16 0l6 2h-22Z', colours[role], ink, 1.5)
        draw(p, index, age)
      })
    }
  }
}
