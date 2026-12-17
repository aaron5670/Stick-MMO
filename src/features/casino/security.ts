import type Phaser from 'phaser'
import type { Pen } from '../../core/ink.ts'
import { brass, cream } from '../../core/ink.ts'
import { fan, glow } from './room.ts'

const black = '#090d18'
export const duration = 7
function ease(t: number) {
  const n = Math.max(0, Math.min(1, t))
  return n * n * (3 - 2 * n)
}

export function walker(p: Pen, x: number, y: number, color: string, stride: number, arms = 0) {
  const { oval, line, local } = p
  local(x, y, () => {
    oval(0, 0, 13, 4, '#1c10295e', '')
    line(
      `M0 -34V-18L${-6 - stride} 0M0 -18L${6 + stride} 0M${-9 - arms * 7} ${-17 - arms * 22 + stride}L0 -30L${9 + arms * 7} ${-17 - arms * 22 - stride}`,
      black,
      2.7
    )
    oval(0, -42, 10, 10, color, black, 2)
  })
}

function guard(p: Pen, t: number) {
  const { line, oval, box, path, local, c, metal } = p
  const check = ease((t - 1.1) * 1.6) - ease((t - 3.1) * 2)
  const point = ease((t - 3.45) * 3) - ease((t - 5.45) * 3)
  const scan = ease((t - 1.65) / 1.35)
  local(366 + 45 * ease(t - 5.7), 238, () => {
    oval(0, 0, 23, 5, '#0006', '')
    line('M-12 0L-8 -1L0 -25L10 -1H14M0 -25V-47M1 -40L17 -31L9 -21', black, 5)
    path('M-8 -44H8L7 -25H-7Z', black, black)
    path('M-5 -44L0 -34L5 -44Z', '#d2e5e9', black, 0.6)
    path('M0 -43L2 -38L0 -32L-2 -38Z', '#ba1839', '')
    metal(5, -38, 2)
    local(0, -56 + 2 * Math.sin(t * 3) * point, () => {
      oval(0, 0, 13, 13, '#dc9a56', black, 2)
      path('M-16 -9L-11 -18L11 -17L15 -7H-18Z', black, black)
      line('M-12 -11H12', brass, 1.4)
      metal(-2, -14, 2)
      box(-14, -4, 23, 7, black, black, 1, 3)
      line('M-10 -2h4M-2 -2h6', '#74cbd3', 1)
      oval(-5, 7, 3, 0.8 + point * (1 + Math.sin(24 * t)), black, '')
      box(10, -5, 5, 10, black, brass, 0.7, 2)
      line('M12 5Q11 12 4 14', black, 1.5)
    })
    const x = -12 - 36 * check - 23 * point
    const y = -18 - check * (37 - 38 * scan) - point * 22
    line(`M-4 -41L${x * 0.6} ${y * 0.6 - 9}L${x} ${y}`, black, 5)
    if (point > 0.4) {
      line(`M${x} ${y}l-9 -3`, black, 2.5)
    }
    if (check > 0.01) {
      local(x, y, () => {
        c.rotate((1 - check) * 1.6)
        box(-20, -3, 23, 6, black, '#778ea0', 1, 2)
        box(-19, -2, 9, 4, scan > 0.95 ? '#ff3b34' : '#4dfaff', '')
      })
    }
  })
  if (check > 0.96) {
    const h = 183 + 38 * scan
    glow(p, 278, h, 30, scan > 0.95 ? '#ff3030' : '#36dcff')
    line(`M253 ${h}h51`, scan > 0.95 ? '#ff5754' : '#afffff', 1.8)
  }
}

function checkpoint(p: Pen, t: number) {
  const { box, line, oval, gradient, c, local } = p
  box(0, 0, 640, 360, gradient(0, 360, '#050816', '#10534b', '#080b19'), '')
  for (let x = 50; x < 640; x += 60) {
    box(x, 45, 56, 186, '#072c2b', '#a67836', 1.5)
  }
  for (const x of [225, 415]) {
    glow(p, x, 155, 90)
    box(x - 6, 116, 12, 74, cream, brass, 2, 6)
  }
  glow(p, 278, 207, 69, '#56bbab')
  glow(p, 366, 203, 72, '#eaa44a')
  fan(p, 320, 143)
  box(0, 239, 640, 125, gradient(239, 360, '#7c4138', '#100d20'), '')
  for (const x of [145, 210, 430, 495]) {
    line(`M${x} 239l${(x - 320) * 1.4} 121`, brass, 2)
  }
  for (let i = 0; i < 42; i += 1) {
    const x = 150 + ((i * 97) % 340)
    const y = 245 - ((i * 71 + t * 12) % 167)
    oval(x, y, 0.58, 0.58, '#ffe58f88', '')
  }
  const approach = ease(t / 1.2)
  const x = 278 - 62 * (1 - approach) + 42 * ease(t - 5.7)
  const arms = ease((t - 0.85) * 2) - ease((t - 3.05) * 2)
  walker(p, x, 238, '#148bff', Math.sin(t * 14) * (1 - approach) * 4, arms)
  local(x + 6, 218, () => {
    c.rotate(0.23)
    box(-3, -2, 7, 11, '#552721', black, 1, 1)
    if (t < 5.4) {
      line('M0 0v-5h-5', '#253544', 3)
    }
    line('M-3 1h7', brass, 1)
  })
  guard(p, t)
}

export function film(p: Pen, t: number, w: number, h: number) {
  const close = t >= 3.35 && t < 5.8
  const detail = t >= 2.78 && t < 3.35
  let zoom = 1 + ease(t / 3) * 0.33 - ease(t - 5.8) * 0.32
  if (close) {
    zoom = 1.62
  }
  if (detail) {
    zoom = 3.4
  }
  const scale = Math.min(w / 252, h / 182) * zoom
  const { c } = p
  c.save()
  c.translate(w * 0.5, h * 0.48)
  c.scale(scale, scale)
  if (detail) {
    c.translate(-293, -218)
  } else if (close) {
    c.translate(-338, -192)
  } else {
    c.translate(-312, -204)
  }
  checkpoint(p, t)
  c.restore()
  const shade = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * 0.84)
  shade.addColorStop(0, '#0000')
  shade.addColorStop(1, '#02040ccf')
  p.box(0, 0, w, h, shade, '')
  c.globalAlpha = 1 - ease(t * 3) + ease((t - 6.35) * 2)
  p.box(0, 0, w, h, black, '')
  c.globalAlpha = 1
  if (t < 1.6) {
    return 'Arms up.'
  }
  if (t < 3.35) {
    return 'Checking for weapons…'
  }
  if (t < 5.8) {
    return 'Keep your weapons in your holster.'
  }
  return 'You’re clear.'
}

export function score(scene: Phaser.Scene) {
  const { sound } = scene
  if (!('context' in sound)) {
    return
  }
  const ctx = sound.context
  const master = ctx.createGain()
  master.connect(sound.destination)
  function tone(at: number, hz: number, end: number, length: number, volume: number) {
    const wave = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = ctx.currentTime + at
    wave.type = 'triangle'
    wave.frequency.setValueAtTime(hz, start)
    wave.frequency.exponentialRampToValueAtTime(end, start + length)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    wave.connect(gain).connect(master)
    wave.start(start)
    wave.stop(start + length)
  }
  for (const at of [0, 0.45, 0.9, 1.35, 3.35, 4.25, 5.15, 5.8]) {
    tone(at, 143, 39, 0.8, 0.29)
    tone(at, 73, 55, 1.65, 0.16)
  }
  tone(1.55, 1450, 270, 1.6, 0.105)
  for (const at of [2.91, 3.07]) {
    tone(at, 920, 920, 0.15, 0.11)
  }
  tone(5.35, 2300, 160, 0.12, 0.19)
  tone(5.46, 710, 80, 0.14, 0.23)
  for (const hz of [440, 554, 659, 880]) {
    tone(5.85 + hz / 2400, hz, hz, 0.85, 0.08)
  }
  return () => master.disconnect()
}
