import type { Pen } from '../../core/ink.ts'

const ink = '#15071f'
const red = '#ff126c'
const cream = '#ffdbf0'
const gold = '#ffbd30'

// Each figure turns at the waist, keeping the rear heel and pole fixed.
export function revue(p: Pen, side: number, t: number, dance: boolean) {
  const { local, line, oval, path, text, c, gradient } = p
  const beat = t * (dance ? 10 : 4) + side
  const rock = Math.sin(beat)
  const dip = dance ? 10 * (0.5 + 0.5 * Math.sin(beat * 2)) : 0
  const kick = dance ? Math.max(0, Math.sin(t * 5 + side)) ** 4 : 0
  local(side * 280, 220, () => {
    c.scale(-side * 1.14, 1.14)
    oval(0, 51, 60, 14, ink, gold, 4)
    line('M-34 -107V44', ink, 12)
    line('M-34 -107V44', gold, 7)
    line('M-36 -107V44', cream, 2)
    p.metal(-34, -108, 9)
    for (const dir of [-1, 1]) {
      const legLift = dir > 0 ? kick : 0
      const knee = dir * (24 + dip * 0.7) + rock * 6
      const thigh = 8 - legLift * 28
      // Keep the tip of the lifted boot outside the two 100× pockets.
      const foot = dir * 19 + legLift * 19
      const heel = 43 - legLift * 82
      const leg = `M${dir * 9 + rock * 8} ${-11 + dip}L${knee} ${thigh}L${foot} ${heel}`
      line(leg, ink, 18)
      line(leg, '#ec97bc', 10)
      line(`M${knee} ${thigh + 3}L${foot} ${heel}l${dir * 9} 2`, ink, 15)
      line(`M${knee - 6} ${thigh + 4}h12`, red, 4)
    }
    line(`M-8 ${-47 + dip}L-27 -57L-34 -76M12 ${-49 + dip}L33 -40L44 ${-63 + rock * 11}`, ink, 9)
    oval(-34, -76, 7, 9, ink, '')
    local(44, -68 + rock * 11, () => {
      c.rotate(0.3 + rock * 0.4)
      line('M0 10V-13', ink, 6)
      if (side < 0) {
        oval(0, -20, 11, 15, ink, gold, 2)
        text('♥', 0, -15, 14, red)
      } else {
        line('M0 9L0 -22', ink, 10)
        line('M0 9L0 -22', cream, 6)
        oval(0, -5, 9, 8, cream, ink, 3)
      }
    })
    local(rock * 8, dip + rock * rock * 4, () => {
      const skin = gradient(-45, 6, cream, '#f993c6')
      path('M-17 -49Q-9 -32 -19 -20Q-35 5 -3 4L1 0Q31 14 21 -15Q11 -34 17 -49Z', skin, ink, 4)
      path('M-20 -21Q0 -11 20 -21L0 -5Z', red, ink, 3)
      if (side > 0) {
        line('M0 -7V0', ink, 3)
        text('♥', 12, -3, 14, red)
        path('M-18 -47H16L11 -25H-11Z', ink, ink, 3)
        line('M-6 -43l12 6 -12 7M6 -43l-12 6 12 7', red, 2)
      } else {
        oval(-17, -9, 7, 8, cream, ink, 3)
        for (const x of [-9, 9]) {
          oval(x, -43, 12, 11, ink, ink, 2)
          text('★', x, -39, 12, gold)
        }
      }
    })
    local(-rock * 5, -74 + dip + rock * 4, () => {
      c.rotate(rock * 0.18)
      if (side > 0) {
        path('M-19 -5Q-39 -27 -22 -45Q-25 -22 0 -18Q24 -22 21 -44Q37 -25 19 -3Z', red, ink, 4)
      } else {
        path('M-15 -12Q-33 -61 -13 -50Q-7 -47 0 -20Q8 -61 19 -49Q27 -39 10 -8Z', cream, ink, 4)
        line('M-10 -23l-5 -18M8 -24l7 -17', red, 5)
      }
      oval(0, 0, 25, 24, gradient(-22, 24, '#fff', cream, '#dc77b9'), ink, 4)
      oval(22, 9, 6, 8, '', gold, 3)
      line('M-19 -9Q-14 3 -5 -6M5 -6Q13 3 19 -10M-12 -4l-6 2M13 -4l6 2', ink, 4)
      path('M-12 5Q0 10 13 3Q2 26 -12 5Z', ink, ink, 3)
      oval(5, 14, 6, 8, red, ink, 2)
    })
  })
}
