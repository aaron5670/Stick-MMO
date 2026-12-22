import type { WheelView } from '../../core/city/roulette.ts'
import { color, pockets, spinMs } from '../../core/city/roulette.ts'
import type { Pen } from '../../core/ink.ts'
import { tools } from '../../core/ink.ts'
import sprite from './eyeball.png?url'

const eye = new Image()
eye.src = sprite
const ink = '#19091f'
const gold = '#ffc23f'
const ivory = '#fff4bc'
const tau = Math.PI * 2
const arc = tau / 37
export function eyeball(p: Pen, x: number, y: number, t: number, size: number) {
  if (!eye.naturalWidth) {
    return
  }
  const i = Math.floor(t * 30) % 96
  p.c.imageSmoothingEnabled = false
  p.c.drawImage(
    eye,
    (i % 11) * 96,
    Math.floor(i / 11) * 108,
    96,
    108,
    x - size / 2,
    y - size * 0.5,
    size,
    size * 1.125
  )
}
function devil(p: Pen, t: number, win: boolean) {
  const { path, oval, line, local } = p
  oval(0, 0, 131, 131, p.gradient(-130, 130, '#fa0077', '#64003d', '#220f32'), ink, 6)
  for (const side of [-1, 1]) {
    local(0, 0, () => {
      p.c.scale(side, 1)
      path('M-42 -53 Q-105 -54 -76 -116 Q-77 -78 -20 -84Z', '#fa1248', ink, 6)
      line('M-72 -86Q-66 -73 -51 -71', '#ffac51', 4)
    })
  }
  path('M-90 12Q0 68 90 12Q0 168 -90 12Z', ink, ink, 7)
  for (let i = -3; i <= 3; i += 1) {
    const x = i * 21
    const y = 41 - x * x * 0.0034
    path(`M${x - 10} ${y}l10 23 10 -23Z`, ivory, ink, 1)
  }
  local(0, Math.sin(t * 7) * 4, () => {
    path('M-20 79Q-6 63 18 73Q25 124 -2 115Q-18 113 -20 79Z', '#ff3683', ink, 5)
    line('M0 79L2 98', '#b20a55', 4)
  })
  eyeball(p, 0, -24, t, win ? 245 : 214)
}
function rotor(p: Pen, angle: number) {
  p.local(0, 0, () => {
    p.c.rotate(angle)
    for (const n of pockets) {
      const fill = { green: '#008864', red: '#df0a3b', black: '#191024' }[color(n)]
      p.path('M-19 -225H19L11 -135H-11Z', fill, gold, 1.8)
      p.text(String(n), 0, -189, 21, '#fff', 'system-ui')
      p.line('M-14 -176H14', gold, 2)
      p.c.rotate(arc)
    }
  })
}
export function artist(canvas: HTMLCanvasElement) {
  canvas.width = 540
  canvas.height = 540
  const p = tools(canvas.getContext('2d') as CanvasRenderingContext2D)
  const { c, oval, metal, gradient } = p
  c.translate(270, 270)
  const rim = gradient(-245, 245, '#fff299', '#d66b0b', '#fff7ad', '#ac4312', '#ffda47')
  return (v: WheelView, t: number, reduce: boolean, outcome: number) => {
    c.clearRect(-270, -270, 540, 540)
    const progress = v.result < 0 ? 0 : Math.min(1, 1 - (v.remaining - 4000) / spinMs)
    const u = reduce && v.spinning ? 0 : progress
    const target = -pockets.indexOf(Math.max(0, v.result)) * arc
    const start = -pockets.indexOf(v.history[0] ?? 0) * arc
    const angle = start + (tau * 3 + target - start) * (1 - (1 - u) ** 3)
    oval(0, 5, 257, 257, '#580d36', ink, 10)
    oval(0, 0, 251, 251, rim, ivory, 4)
    oval(0, 0, 230, 230, '#521420', ink, 5)
    for (let i = 0; i < 48; i += 1) {
      const a = (i * tau) / 48
      const lit = (i + Math.floor(t * 7)) % 4 === 0
      oval(Math.sin(a) * 241, Math.cos(a) * 241, 7, 7, lit ? '#ff167e' : ivory, '#a04717', 2)
    }
    rotor(p, angle)
    devil(p, t, outcome > 0)
    p.path('M-22 -264H22L0 -222Z', '#2fffe4', ink, 6)
    if (v.result >= 0 && !(reduce && v.spinning)) {
      const a = tau * 6 * (1 - u) ** 2
      const radius = 154 + Math.min(1, (1 - u) * 3) * 60 + Math.sin(u * 85) * 8 * (1 - u)
      const x = Math.sin(a) * radius
      const y = -Math.cos(a) * radius
      metal(x, y, 16)
      oval(x, y, 12, 12, 'white', ink, 2)
      oval(x, y, 7, 7, '#2bfcca', ink, 2)
      oval(x, y, 3, 4, ink, '')
    }
    reaction(p, outcome, t, v.remaining)
  }
}
function reaction(p: Pen, outcome: number, t: number, remaining: number) {
  const { c, metal } = p
  if (outcome < 0) {
    p.local(0, 0, () => {
      c.rotate(Math.sin(t * 10) * 0.13)
      p.box(-99, -27, 198, 54, '#fc124c', ink, 6, 9)
      p.text('BALLS UP!', 0, 12, 35, ivory, 'system-ui')
    })
  }
  if (outcome > 0) {
    const age = 1 - remaining / 4000
    for (let i = 0; i < 32; i += 1) {
      const a = i * 2.4
      const r = age * (500 + i * 10)
      metal(Math.cos(a) * r, Math.sin(a) * r + 300 * age ** 2, 9)
    }
  }
}
