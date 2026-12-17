import type { Pen } from '../../core/ink.ts'
import { brass, cream } from '../../core/ink.ts'

export function glow({ c, oval }: Pen, x: number, y: number, r: number, color = '#ff9c28') {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, `${color}aa`)
  light.addColorStop(1, `${color}00`)
  oval(x, y, r, r, light, '')
}

export function fan({ local, line, c, path }: Pen, x: number, y: number) {
  local(x, y, () => {
    for (let i = -4; i <= 4; i += 1) {
      c.save()
      c.rotate(i * 0.28)
      const h = 55 - Math.abs(i) * 4
      path(`M0 0L-5 -${h}Q0 -${h + 4} 5 -${h}Z`, '#884021', brass, 1.3)
      line(`M0 -5V-${h - 2}`, cream, 1)
      c.restore()
    }
    path('M0 -12L9 0L0 12L-9 0Z', '#ee2233', brass, 1.5)
    line('M-6 0H6M0 -8V8', cream, 0.8)
  })
}
