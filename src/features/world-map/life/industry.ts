import { buildings } from '../../../core/city/districts.ts'
import type { Point } from '../../../core/city/rift-city.ts'
import { brass, cream, ink } from '../../../core/ink.ts'
import { glow, sign, smoke } from './details.ts'
import { arm, cart, ease, receipt } from './props.ts'
import type { Stage } from './stage.ts'

function overtime(s: Stage, t: number) {
  const a = t % 10
  const worker = s.performer(-21, 3155, 550, 108)
  if (worker && a > 3 && a < 4) {
    s.stamp('bang', worker[0], worker[1] - 49, worker[1] + 1, 52, 32, (p) => sign(p, 0, 0, 'OOPS'))
  }
  s.stamp('safety', 3155, 527, 550, 162, 100, (p) => {
    const bang = ease((a - 3) * 6) - ease(a - 3.5)
    const hide = ease(a - 6) - ease(a - 9)

    p.line('M10 26V-8', ink, 4)
    p.local(10, -1, () => {
      p.c.scale(1 - Math.sin(hide * Math.PI) * 0.97, 1)
      sign(p, 0, 0, hide > 0.5 ? 'HIRING' : `DAYS SAFE ${a < 3.12 ? 1 : 0}`, '#1c483f')
    })
    p.box(39, -45 + bang * 30, 19, 17, '#8095a1', ink, 2)
    if (bang > 0.5) {
      glow(p, 47, 0, 20, '#ffb819')
    }
  })
  s.stamp('evidence', 3624, 405, 540.4, 110, 104, (p) => {
    const rise = (1 + Math.sin(t * 1.44)) * 0.5
    if (rise < 0.25) {
      return
    }
    p.c.translate(-6 * rise, 26 - 34 * rise)
    p.c.scale(1, ease((rise - 0.25) * 3))
    p.path('M-25 3l14 -9 16 4 9 -5 12 14 -14 5 -33 -1Z', '#d4e4ea', ink, 2)
    p.line('M-19 4l16 2 14 -4 9 2', '#155aae', 3)
    p.box(-9, -12, 16, 6, '#dd2927', ink, 1.5, 2)
    glow(p, 0, -10, 14, Math.sin(t * 9) > 0 ? '#279aff' : '#ff2521')
  })
  const cook = s.performer(-18, 3203, 954, 100)
  if (cook) {
    s.stamp('lunch', cook[0] + 13, cook[1] - 20, cook[1] + 1, 28, 30, (p) => {
      p.box(-9, -4, 18, 8, '#eb7026', ink, 1.6, 4)
      p.line('M-6 -2l-2 4m7 -4l-2 4m7 -4l-2 4', ink, 1)
    })
  }
  s.stamp('grill', 3203, 938, 956, 176, 112, (p) => {
    const phase = (t + (3020 % 7)) % 11
    const grab = ease(phase - 0.3) - ease(phase - 2)
    const x = -35 + grab * 53
    p.line('M27 21l8 -20 9 20', ink, 3)
    p.path('M20 -5h30q-16 30 -30 0Z', '#d93830', ink, 2)

    if (phase < 3 || phase > 6) {
      const u = phase >= 2 && phase < 3 ? x + 12 : 34
      p.box(u - 10, -12, 20, 7, '#eb7026', ink, 1.6, 4)
      p.line(`M${u - 5} -11l-2 4m7 -4 -2 4m7 -4 -2 4`, ink, 1)
      smoke(p, u, -13, t, 0.6)
    }
  })
  s.stamp('spring', 3250, 1135, 1111, 106, 108, (p) => {
    const phase = t % 7
    const lift = ease(phase - 1) - ease(phase - 5)
    if (phase < 2) {
      p.oval(-4, phase * 18 - 26, 5, 6, '#697c24')
    }
    if (lift > 0) {
      const x = 48 - lift * 48
      arm(p, 45, -28, x + 5, 16)
      p.box(x - 7, 1, 14, 26, phase < 2 ? '#aae8ff' : '#8aa13f', ink, 1.5, 3)
      p.box(x - 4, -4, 8, 6, '#0ebfd0')
      if (phase > 2.3) {
        p.path(`M${x - 6} 18l6 -11 6 11Z`, cream)
        sign(p, x, 36, 'PURE')
      }
    }
  })
}
function estates(s: Stage, t: number, [x, y]: Point) {
  const guard = s.performer(-42, 3426, 1787, 92)
  s.stamp('check', 3426, 1787, 1792, 180, 154, (p) => {
    const a = t % 10
    const open = guard ? ease(a - 1) - ease(a - 4) : 1
    p.local(8, 14, () => {
      p.c.rotate(open * 1.4)
      p.box(-46, -3, 46, 6, '#ed4541')
      p.line('M-39 -2l4 4m8 -4 4 4m8 -4 4 4', cream, 3)
    })
    const v = 40 - 65 * ease((a - 2) / 2)
    p.c.globalAlpha = 1 - ease(a - 5) + ease(a - 9)
    cart(p, -13, v)
    p.local(-13, v - 12, () => {
      p.c.rotate(0.35)
      p.box(-4, -23, 8, 21, '#227437')
      p.box(-3, -29, 6, 9, brass)
    })
    p.path(`M-25 ${v - 22}h24l-4 14h-16Z`, '#9ccfde', ink, 1.5)
  })
  for (const [key, u, v, w] of buildings) {
    if (key === 'laundry') {
      s.stamp(`cash${u}`, u + w / 2, v - 42, v + 0.3, 144, 72, (p) => {
        const a = (t + u) % 12
        const flip = ease(a - 3) - ease((a - 6) * 3)
        if (!flip) {
          return
        }
        p.c.scale(flip, flip)
        for (let i = -2; i <= 2; i += 1) {
          p.local(i * 17, 0, () => {
            p.c.rotate(0.25 * Math.sin(t * 5 + i))
            p.box(-7, -9, 14, 20, '#9be29b', '#19442d', 1.6)
            p.text('$', 0, 4, 12, '#205834')
          })
        }
        if (a > 5.3) {
          arm(p, 58, 18, 40 * flip, 3)
        }
      })
    }
    if (key === 'birds' && Math.hypot(x - u - w / 2, y - v) < 165) {
      s.stamp(`spy${u}`, u + w / 2, v - 20, v + 0.3, 104, 96, (p) => {
        const a = t % 6
        for (const i of [-1, 1]) {
          const seek = ease(a - i * 0.4)
          const dx = i * 12 + Math.sign(x - u - w / 2) * seek * 7
          const dy = i * 5 - 9
          p.line(`M${i * 12} 4L${dx} ${dy}`, '#ee387f', 4)
          p.oval(dx, dy, 6, 5, '#ff79a2')
          p.oval(dx + 3, dy, 3, 3, '#5eebff', ink, 2)
          if (i === 1 && a > 1.3 && a < 1.6) {
            glow(p, dx, dy, 16, '#fffaca')
          }
        }
        if (a > 1.5) {
          receipt(p, 20, 0, 33 * ease((a - 1.5) * 2))
          if (a > 2) {
            sign(p, 20, 23, 'FINE', '#ae2630')
          }
        }
      })
    }
  }
}
export function sideline(s: Stage, t: number, feet: Point) {
  overtime(s, t)
  estates(s, t, feet)
  const close = Math.hypot(feet[0] - 2018, feet[1] - 1250) < 118
  s.stamp('paddle', 1950, 1234, 1250.4, 100, 82, (p) => {
    arm(p, -32, 7, 0, 8)
    p.line('M0 9V-10', ink, 3)
    if (close) {
      p.c.translate(Math.sin(t * 8) * 3, 0)
      p.path('M-18 -14H7V-20L24 -8 7 4V-2H-18Z', brass, ink, 2)
    } else {
      sign(p, 0, -9, 'STOP', '#c22529')
    }
  })
}
