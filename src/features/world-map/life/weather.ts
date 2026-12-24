import { canal } from '../../../core/city/districts.ts'
import type { Point } from '../../../core/city/rift-city.ts'
import { props } from '../../../core/city/rift-city.ts'
import { brass, cream, ink } from '../../../core/ink.ts'
import type { Stage } from './stage.ts'

export function wind(x: number, y: number, t: number) {
  const a = t * 1.9 - x / 74 + y / 95
  return Math.sin(a) * 0.48 + Math.sin(a * 0.47) * 0.7 + Math.sin(a * 2.7) * 0.14
}

function sky({ stamp }: Stage, [x, y]: Point, t: number) {
  const row = Math.floor(y / 192)
  for (let j = row - 2; j <= row + 2; j += 1) {
    const far = j % 2 === 0
    const drift = t * (far ? 5 : 12) + Math.sin(j * 19) * 180
    const column = Math.floor((x - drift) / 390)
    for (let i = column - 1; i <= column + 1; i += 1) {
      const a = i * 390 + drift
      const b = j * 192 + Math.sin(i * 9 + j) * 53
      stamp(
        `cloud${j}-${i}`,
        a,
        b,
        -3,
        210,
        100,
        ({ oval, gradient, c }) => {
          if (far) {
            c.scale(0.68, 0.68)
            c.globalAlpha = 0.76
          }
          for (const [u, v, r] of [
            [-50, 9, 45],
            [1, -10, 61],
            [42, 8, 34],
            [80, 11, 19],
          ]) {
            oval(u, v, r, r * 0.54, gradient(v - 18, v + 19, '#fffef4', '#fff3d9', '#c8f6ff'), '')
          }
        },
        true
      )
    }
  }
}

function stream({ stamp, effect }: Stage, t: number) {
  const [left, start, right, end] = canal
  for (const [top, bottom] of [
    [start + 12, 598],
    [691, 988],
    [1055, end],
  ]) {
    stamp(`water${top}`, (left + right) / 2, (top + bottom) / 2, 0, 220, bottom - top, (p) => {
      const { line, local, oval, path } = p
      const h = bottom - top
      for (let i = 0; i < h / 13; i += 1) {
        const y = ((i * 67 + t * 15) % h) - h / 2
        const x = 83 * Math.sin(i * 71) + 7 * Math.cos(y / 16 + t)
        line(`M${x} ${y}q6 -2 12 0h5`, '#d4ffff99', 1.2)
      }
      if (h < 90) {
        return
      }
      const u = 30 * Math.sin(t * 0.48 + top),
        v = ((t * 18 + top) % (h + 80)) - h / 2 - 40
      effect(p, 'ring', t / 2, u, v + 3, 0.44)
      local(u, v, () => {
        oval(0, 0, 10, 5, '#fff9ce', ink, 1.3)
        oval(0, -1, 6, 3, '#ffcb51', ink)
        oval(6, -7, 6, 6, '#ffe637', ink, 1.4)
        path('M10 -8l7 2 -7 2Z', '#fa7124')
        oval(7, -8, 1, 1, ink, '')
      })
      local(-60 + 7 * Math.sin(t), ((t * 27 + top) % (h + 40)) - h / 2 - 20, () => {
        p.c.rotate(t)
        p.box(-5, -7, 10, 14, '#de3541', ink, 1, 2)
        p.line('M-4 -5h8M-4 5h8', cream, 2)
      })
    })
  }
  stamp('cascade', left + 118, end + 40, 0, 108, 88, (p) => {
    for (let i = 0; i < 3; i += 1) {
      p.local(i * 31 - 31, 0, () => {
        p.c.beginPath()
        p.c.rect(-16, -40, 32, 79)
        p.c.clip()
        effect(p, 'fall', t / 2 + i / 3, 0, -3, 1.14)
      })
    }
  })
}
export function weather(s: Stage, focus: Point, t: number) {
  sky(s, focus, t)
  stream(s, t)
  for (const [x, y] of props.tree) {
    if (!s.visible(x, y - 35, 135, 110)) {
      continue
    }
    const phase = (t / 6 + x * 0.37 + y) % 1
    const dx = phase * 70 + wind(x, y, t) * 10
    s.stamp(`leaf${x}-${y}`, x + dx, y - 60 + 65 * phase, y + 0.1, 16, 16, ({ oval, c, line }) => {
      c.rotate(phase * 10)
      c.globalAlpha = Math.min(1, phase * 9, (1 - phase) * 7)
      oval(0, 0, 5, 1.2 + Math.abs(Math.sin(t * 4)) * 1.6, phase > 0.6 ? brass : '#b5db36', '#485723')
      line('M-6 0h7', '#796213')
    })
  }
  for (const [x, y] of [
    [1840, 1800],
    [2260, 1800],
    [604, 2501],
    [3090, 2501],
    [3630, 2501],
    [3249, 1129],
  ]) {
    s.stamp(`drip${x}`, x, y + 40, y + 1, 36, 90, ({ line, oval }) => {
      for (let i = 0; i < 6; i += 1) {
        const a = (t * 1.5 + i * 0.37) % 1
        const u = 6 * Math.sin(i * 43)
        line(`M${u} ${a * 62 - 37}v9`, '#ffffffaa', 1.6)
        oval(u * 1.9, a * 70 - 30, 1.3, 2, '#eeffffcc', '')
      }
    })
  }
}
