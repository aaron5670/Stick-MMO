import type { Pen } from '../../../core/ink.ts'
import { ink } from '../../../core/ink.ts'
import type { Stage } from './stage.ts'

// Paths are local to the trimmed sprite, measured from the middle of its street edge.
const flamingo =
  'M-39 -93C-83 -89 -87 -44 -31 -44C24 -44 24 -85 -14 -92L-22 -105L-16 -104L-14 -96Q-1 -102 -10 -119C-19 -145 -59 -130 -39 -93Z'
const jib = 'M-74 -190L-71 -240H130V-158H60L-4 -178V-126L-19 -126L-24 -130H-49L-53 -126H-62Z'

export function cutout(p: Pen, key: string, w: number) {
  if (key === 'pool' || key === 'yard') {
    const shape = new Path2D(key === 'pool' ? 'M-48 -99V-139H-3V-99L19 -88V-37H-76V-90Z' : jib)
    shape.rect(-w / 2, -300, w, 310)
    p.c.translate(w / 2, 0)
    p.c.clip(shape, 'evenodd')
    p.c.translate(-w / 2, 0)
  }
}
export function machinery(s: Stage, t: number, drift: number) {
  s.stamp('pool', 3302.5, 2075, 2150.2, 270, 160, (p) =>
    p.local(0, 75, () => {
      const { oval, c } = p
      c.save()
      c.clip(new Path2D('M-49 -98V-140H-2V-98L20 -89V-36H-77V-91Z'))
      p.box(-85, -115, 108, 15, '#fccb9a', ink, 1.8)
      p.line('M-47 -111H-4', '#fff0cb', 3)
      p.box(-85, -102, 108, 80, p.gradient(-102, -52, '#0477a4', '#00d7f0'), '')
      for (let i = 0; i < 5; i += 1) {
        p.line(`M-82 ${-93 + i * 16}q11 10 20 1t20 0t20 1t20 1t20 -1`, '#78fcffbb', 1.4)
      }
      c.restore()
      const x = -30 + Math.sin(t * 1.1) * 9 + drift
      const y = -67 + Math.sin(3 * t) * 2
      oval(x, y + 6, 47, 24, '#03518666', '')
      s.effect(p, 'ring', t / 2, x, y + 12, 0.87)
      s.effect(p, 'ring', t / 2 + 0.45, 72, -54, 0.42)
      p.local(x, y, () => {
        c.rotate(Math.sin(2 * t) * 0.065)
        c.translate(30, 67)
        c.clip(new Path2D(flamingo))
        s.art('pool', p)
      })
    })
  )
  s.stamp('jib', 3659.5, 357, 540.2, 330, 184, (p) =>
    p.local(0, 183, () => {
      const a = (1 + Math.sin(t * 1.44)) * 0.098
      p.box(67, -171, 40, 17, '#dd8b16', ink, 2)
      p.local(94, -170, () => {
        p.c.rotate(a)
        p.c.translate(-94, 170)
        p.c.clip(new Path2D(jib))
        s.art('yard', p)
      })
      for (let j = 0; j < 3; j += 1) {
        const v = (t * 0.72 + j * 0.27) % 1
        if (v < 0.44) {
          p.oval(-35 + j * 6, -130 + 80 * v, 3, 2, '#869ba4')
        }
      }
    })
  )
}
