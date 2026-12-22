import type { FortuneView } from '../../core/city/fortune.ts'
import { names, spinTime, symbols, wedges } from '../../core/city/fortune.ts'
import type { Pen } from '../../core/ink.ts'
import { tools } from '../../core/ink.ts'
import { special } from './bonus.ts'
import { crack, hearts, payout } from './effects.ts'
import { revue } from './revue.ts'
import { crowd, finale, studio } from './studio.ts'

const ink = '#170824'
const gold = '#ffbc2b'
const pink = '#ff2488'
const white = '#fff6cd'
const arc = (2 * Math.PI) / wedges.length
export const colors = ['#4ceaff', '#ff71be', '#b8fc47']
export const enamel = ['#008785', '#c1630a', '#b42565', '#5934ac', '#1867cf', '#aa299d', '#288326', '#cd143b']
function swine(p: Pen, t: number) {
  const { path, oval, line, local, gradient, metal } = p
  const skin = gradient(-65, 67, '#ffcee0', '#ff89a1', '#d82d66')
  const brass = gradient(-89, -41, white, gold, '#ad4306', gold)
  oval(0, 0, 110, 110, gradient(-100, 100, '#320941', '#0f0923', '#6d0c51'), gold, 6)
  for (const side of [-1, 1]) {
    local(0, 0, () => {
      p.c.scale(side, 1)
      path('M-34 -43Q-63 -75 -89 -53L-75 -17L-52 -4Z', skin, ink, 6)
      path('M-71 -48L-54 -37L-66 -28Z', pink, ink, 3)
      oval(-73, -21, 8, 10, '', gold, 5)
    })
  }
  oval(0, 6, 71, 63, skin, ink, 6)
  path('M-43 -41L-54 -83L-21 -64L0 -98L22 -64L55 -82L42 -41Z', brass, ink, 5)
  for (const x of [-53, 0, 53]) {
    metal(x, x ? -82 : -98, 7)
  }
  path('M0 -79L10 -66L0 -55L-10 -66Z', pink, ink, 3)
  line('M-41 -45Q0 -53 42 -45', ink, 12)
  line('M-41 -45Q0 -53 42 -45', gold, 6)
  path('M-70 -29Q-36 -35 0 -25Q38 -36 69 -29L58 -2Q34 17 10 -12L0 -16L-10 -12Q-44 20 -60 -3Z', ink, ink, 4)
  line('M-54 -10l16 -17m-6 19l11 -14M29 -10l15 -17m-5 18l11 -14', '#75ebff', 5)
  path('M-44 24Q7 46 48 13Q37 64 -6 56Q-30 52 -44 24Z', ink, ink, 4)
  path('M-29 31Q6 42 39 22L33 32Q0 49 -24 38Z', white, '')
  path('M16 33L27 29L24 36L15 39Z', gold, '')
  oval(0, 9, 33, 21, gradient(-8, 30, '#ffd3c5', '#ff6089'), ink, 5)
  for (const x of [-12, 12]) {
    oval(x, 10, 5, 9, ink, '')
  }
  line('M-8 26C-19 47 20 47 8 26', '#763719', 6)
  line('M-8 25C-19 46 20 46 8 25', gold, 4)
  line('M32 36L86 52', ink, 18)
  line('M32 36L86 52', '#a55220', 11)
  line('M66 41l-3 10', gold, 6)
  oval(87, 52, 6, 8, '#ff471f', ink, 2)
  oval(88, 51, 3, 5, '#fff78c', '')
  for (let i = 0; i < 5; i += 1) {
    const u = (t * 0.7 + i / 5) % 1
    oval(87 + Math.sin(8 * u) * 6, 44 - u * 56, 2 + u * 7, 4 + u * 8, '#ffe7ff44', '')
  }
  path('M0 79L-35 63L-34 95L0 83L34 95L35 63Z', pink, ink, 5)
  metal(0, 79, 10)
}
// The enamel and labels are stationary relative to the drum. Rasterise once for both cameras.
let disc: HTMLCanvasElement | undefined
function drum(p: Pen, angle: number) {
  if (!disc) {
    disc = document.createElement('canvas')
    disc.width = 1000
    disc.height = 1000
    const brush = tools(disc.getContext('2d') as CanvasRenderingContext2D)
    brush.c.translate(500, 500)
    brush.c.scale(2, 2)
    paintDrum(brush)
  }
  const image = disc
  p.local(0, 0, () => {
    p.c.rotate(angle)
    p.c.drawImage(image, -250, -250, 500, 500)
  })
}
function paintDrum(p: Pen) {
  const { c, path, text, metal } = p
  p.local(0, 0, () => {
    for (const n of wedges) {
      path('M-14.4 -246H14.4L6 -103H-6Z', enamel[n], gold, 1.3)
      metal(14, -243, 3.2)
      p.box(-12, -236, 24, 29, ink, white, 1, 6)
      text(symbols[n], 0, -214, n === 3 ? 17 : 20, white, 'system-ui')
      if (n > 3) {
        p.local(0, -162, () => {
          c.rotate(-Math.PI / 2)
          text(names[n].toUpperCase(), 0, 5, 12, white, 'system-ui')
        })
      } else {
        path('M-8 -192L0 -119L8 -192Z', '#fff2', '')
      }
      c.rotate(arc)
    }
  })
}
function wheel(p: Pen, t: number, angle: number, spinning = false) {
  const { oval, gradient, path } = p
  const trim = gradient(-282, 282, '#fff398', gold, '#ab3a0c', '#ffd047', '#982019')
  oval(0, 8, 283, 283, '#50082b', ink, 9)
  oval(0, 0, 282, 282, trim, white, 3)
  oval(0, 0, 274, 274, '#771335', ink, 5)
  for (let i = 0; i < 56; i += 1) {
    const a = (i * Math.PI) / 28
    const lit = (i + Math.floor(t * 8)) % 4 !== 0
    oval(262 * Math.sin(a), 262 * Math.cos(a), 8, 8, lit ? white : pink, '#4e0824', 2)
  }
  drum(p, angle)
  p.local(0, 0, () => {
    p.c.rotate(Math.sin(3 * t) * 0.055)
    swine(p, t)
  })
  p.local(0, -294, () => {
    if (spinning) {
      p.c.rotate(-0.2 * (1 + Math.sin(angle * wedges.length)))
    }
    path('M-24 0H24L0 55Z', gold, ink, 6)
    path('M-13 8H13L0 42Z', pink, ink, 3)
  })
}
export function floor(p: Pen, t: number, near: boolean) {
  p.local(1010, 227, () => {
    p.c.scale(0.26, 0.26)
    wheel(p, t, t * 0.26)
  })
  for (const x of [917, 1103]) {
    hearts(p, x, 291, 1, t)
  }
  if (near) {
    return
  }
  p.box(930, 297, 160, 28, '#430932', gold, 3, 8)
  p.text('WHEEL OF FILTH', 1010, 317, 16, white, 'system-ui')
}
function onAir(p: Pen, v: FortuneView, t: number, reduce: boolean) {
  const spin = v.phase === 'spinning'
  const u = spin ? 1 - v.remaining / spinTime : 1
  const turn = Math.PI * 8 + (v.from - v.wedge) * arc
  const angle = -v.from * arc + turn * (1 - (1 - u) ** 3)
  const zoom = spin && !reduce ? Math.sin(Math.PI * u) * 0.04 : 0
  p.local(0, -8 + zoom * 255, () => {
    p.c.scale(1.035 + zoom, 1.035 + zoom)
    wheel(p, t, reduce && spin ? -v.from * arc : angle, spin && !reduce)
  })
}
export function artist(canvas: HTMLCanvasElement) {
  canvas.width = 1050
  canvas.height = 960
  const p = tools(canvas.getContext('2d') as CanvasRenderingContext2D)
  p.c.scale(1.5, 1.5)
  p.c.translate(350, 320)
  return (v: FortuneView, t: number, reduce: boolean, id: number) => {
    const me = v.seats.find((s) => s.id === id)
    if (!me) {
      return
    }
    const bonus = v.phase === 'bonus' || v.phase === 'pick'
    const win = v.phase === 'result' && me.net > 0
    p.c.clearRect(-350, -320, 700, 640)
    studio(p, t, bonus, win)
    if (bonus) {
      special(p, v, reduce, me)
    } else {
      onAir(p, v, t, reduce)
    }
    const dance = !reduce && (v.phase === 'bonus' || v.phase === 'spinning' || win)
    revue(p, -1, t, dance)
    revue(p, 1, t, dance)
    crowd(p, t, dance, bonus)
    if (!reduce) {
      effects(p, v, t, me.net)
    }
  }
}
function effects(p: Pen, v: FortuneView, t: number, net: number) {
  if (v.phase === 'result') {
    const elapsed = (5000 - v.remaining) / 1000
    if (net > 0) {
      finale(p, elapsed)
      if (elapsed < 3) {
        payout(p, 0, 164, 3.8, elapsed)
      }
    } else if (net < 0 && elapsed < 1.53) {
      crack(p, 0, 42, 3, elapsed)
    }
  } else if (v.phase === 'betting') {
    for (const side of [-1, 1]) {
      hearts(p, side * 286, -181 + Math.sin(t * 4 + side) * 8, 2, t)
    }
  }
}

export function portrait(canvas: HTMLCanvasElement, index: number, npc: boolean) {
  const p = tools(canvas.getContext('2d') as CanvasRenderingContext2D)
  const { c, line, path, oval } = p
  c.resetTransform()
  c.clearRect(0, 0, 96, 96)
  c.translate(48, 58)
  const paint = colors[index]
  if (index === 2) {
    path('M-23 -7Q-45 -38 -28 -52Q-27 -25 0 -23Q29 -26 26 -52Q46 -37 22 -6Z', paint, ink, 5)
  } else if (npc) {
    path('M-28 -8Q-45 -65 -21 -52L0 -12Q13 -67 30 -55Q43 -43 23 -6Z', paint, ink, 5)
    line('M-24 -44L-15 -25M23 -44L14 -23', pink, 6)
  } else {
    path('M-30 1L-46 -25L-25 -18L-34 -43L-11 -28L-5 -54L7 -32L27 -49L23 -26L42 -31L25 0Z', paint, ink, 4)
  }
  oval(0, 0, 31, 32, p.gradient(-30, 32, '#fff', '#ffecff', paint), ink, 5)
  oval(-31, 8, 5, 8, '', gold, 4)
  if (npc) {
    line('M-23 -9Q-14 3 -6 -9M6 -9Q15 3 23 -10', ink, 5)
    path('M-13 6Q0 13 14 5Q2 33 -13 6Z', ink, ink, 3)
    oval(4, 17, 6, 8, pink, ink, 2)
  } else {
    path('M-31 -11H31L23 2Q14 9 2 -6H-3Q-16 11 -24 2Z', ink, ink, 3)
    line('M-18 0l6 -8M11 0l6 -8', paint, 3)
    line('M-8 13Q2 19 18 7', ink, 4)
  }
}
