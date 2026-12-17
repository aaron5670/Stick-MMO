import { balconyLift, vipLift } from '../../core/city/casino.ts'
import type { Pen } from '../../core/ink.ts'
import { walker } from './security.ts'

const black = '#090812'
const pink = '#ff86bf'
const mint = '#89e9b3'
const amber = '#ffc637'
const violet = '#c894ff'

function guest(p: Pen, x: number, y: number, color: string, size: number, t: number, stride = 0, cheer = 0) {
  p.local(x, y, () => {
    const breath = Math.sin(t * 2 + x) * 0.012
    p.c.scale(size, size * (1 + breath))
    walker(p, 0, 0, color, stride, cheer)
  })
}

function staff(p: Pen, x: number, y: number, color: string, t: number, shades = false) {
  const { local, line, oval, path, box } = p
  local(x, y, () => {
    p.c.scale(shades ? 1.38 : 1.13, shades ? 1.38 : 1.13)
    const nod = Math.sin(t * 2 + x)
    line('M-6 0L0 -16L6 0M-9 -16L0 -28L9 -16', black, 3)
    path('M-5 -30H5L4 -14H-4Z', black, black)
    path('M-3 -29L0 -21L3 -29Z', '#fff2c8', black, 0.5)
    oval(nod, -37 + nod, 9, 9, color, black, 2)
    if (shades) {
      box(-9 + nod, -40 + nod, 18, 5, black, black, 1, 2)
      line('M-6 -38h4M2 -38h3', '#988c96', 0.8)
      line('M-8 -22L7 -17M8 -22L-7 -17', black, 3)
    }
  })
}

// The tables hide the seated players' legs. Their hands follow the deal.
function seated({ local, oval, line }: Pen, x: number, y: number, color: string, t: number) {
  const lean = Math.sin(t * 1.6 + x)
  local(x, y, () => {
    line(`M0 0L${lean * 3} -18M-10 0L0 -12L12 ${-4 + 4 * lean}`, black, 3)
    oval(lean * 3, -23 + lean, 11, 11, color, black, 2)
  })
}

function rope(p: Pen, x: number, y: number, width: number) {
  p.local(x, y, () => {
    const cord = `M0 -34q${width / 2} 30 ${width} 0`
    p.line(cord, black, 5)
    p.line(cord, '#cc1034', 3)
    for (const dx of [0, width]) {
      p.oval(dx, 0, 9, 3, amber, black, 1.3)
      p.line(`M${dx} 0v-34`, black, 5)
      p.line(`M${dx} 0v-34`, amber, 3)
      p.metal(dx, -34, 5)
    }
  })
}

function balcony(p: Pen, t: number) {
  rope(p, 696, 383, 83)
  rope(p, 885, 383, 83)
  p.local(0, balconyLift - vipLift, () => {
    rope(p, 665, 220, 68)
    staff(p, 770, 222, pink, t)
    staff(p, 899, 222, pink, t)
  })
  staff(p, 792 + 6 * Math.sin(t * 0.62), 388, '#949097', t, true)
  guest(p, 310, 385, pink, 1.21, t, 0, 0.7 + Math.sin(3 * t) * 0.3)
  guest(p, 549, 362, amber, 1.2, t, 0, 0.65)
  const sway = Math.sin(t * 0.54)
  guest(p, 586 + 48 * sway, 390, pink, 1.08, t, Math.sin(t * 10) * 3 * Math.cos(t * 0.54))
  for (const x of [1120, 1282]) {
    seated(p, x, 337, mint, t)
    seated(p, x - 62, 355, amber, t)
    seated(p, x + 62, 355, pink, t)
    seated(p, x - 16, 383, violet, t)
  }
}

function surprise(p: Pen, x: number, y: number, amount: number) {
  if (amount <= 0) {
    return
  }
  p.local(x, y, () => {
    p.c.globalAlpha = amount
    p.line('M-15 -4l-4 -9M-6 -7l1 -9M4 -5l6 -7', '#fff6cb', 3)
  })
}

export function crowd(p: Pen, t: number) {
  p.local(0, -balconyLift, () => balcony(p, t))
  seated(p, 837, 574, mint, t)
  seated(p, 428, 730, mint, t)
  seated(p, 382, 822, pink, t)
  seated(p, 557, 788, amber, t)
  const curse = Math.sin(Math.max(0, Math.min(Math.PI, ((t % 8) - 5.06) * 3.2)))
  guest(p, 598, 804 - curse * 10, violet, 1.38, t, 0, curse)
  surprise(p, 598, 736 - curse * 10, curse)
  guest(p, 69, 716, pink, 1.24, t, 0, 0.56 + curse * 0.4)
  surprise(p, 69, 651, curse)
  const win = Math.max(0, Math.min(1, 1.6 - Math.abs((t % 8) - 2.4) * 2))
  guest(p, 1065, 766 - 8 * win, pink, 1.35, t, 0, win)
  surprise(p, 1065, 696 - 8 * win, win)
  // A couple circulates either side of reception. Pause and wave at the turn.
  for (const side of [-1, 1]) {
    const phase = t * 0.53 + side
    const wave = Math.cos(phase)
    const stride = 3 * Math.sin(t * 10) * wave
    const y = 630 + Math.sin(phase) * 63
    guest(
      p,
      827 + side * (188 + wave * 19),
      y,
      side < 0 ? '#ffbf69' : '#ef7267',
      1.25,
      t,
      stride,
      Math.max(0, -wave) ** 8 * 0.55
    )
  }
  guest(p, 568 + 17 * Math.sin(t * 0.42), 475, pink, 1.05, t, Math.sin(9 * t) * 3 * Math.cos(t * 0.42))
  guest(p, 1050, 571, violet, 1.08, t)
}
