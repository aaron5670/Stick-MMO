import { tables } from '../../core/city/blackjack.ts'
import type { Pen } from '../../core/ink.ts'
import { finger } from './cast.ts'
import coin from './coin-spin.png?url'
import paper from './confetti.png?url'
import skull from './flying-skull.png?url'
import smoke from './poof.png?url'

const ink = '#170c1a'
const gold = '#ffce61'
const cream = '#fff4c9'

function sheet(url: string, w: number, h: number, columns: number, frames: number) {
  const img = new Image()
  img.src = url
  return (c: CanvasRenderingContext2D, x: number, y: number, scale: number, t: number) => {
    if (!img.naturalWidth) {
      return
    }
    const frame = Math.floor(t * 30) % frames
    c.save()
    c.imageSmoothingEnabled = false
    c.drawImage(
      img,
      (frame % columns) * w,
      Math.floor(frame / columns) * h,
      w,
      h,
      Math.round(x - (scale * w) / 2),
      Math.round(y - (scale * h) / 2),
      w * scale,
      h * scale
    )
    c.restore()
  }
}

export const gas = sheet(smoke, 112, 92, 7, 49)
export const confetti = sheet(paper, 200, 140, 9, 103)
export const token = sheet(coin, 56, 56, 7, 48)
const head = sheet(skull, 96, 132, 10, 72)

function regalia(p: Pen, tier: number) {
  if (tier === 1) {
    p.path('M-14 -39H14L11 -31H4L0 -36L-4 -31H-11Z', '#022525', gold, 1.3)
    p.line('M-10 -34l3 -3M6 -34l3 -3', '#64ffd9', 1.8)
  } else if (tier === 2) {
    p.path(
      'M-12 -45L-16 -60L-7 -53L0 -65L7 -53L16 -60L12 -45Z',
      p.gradient(-62, -45, cream, gold, '#e57612'),
      ink,
      1.8
    )
    p.line('M-11 -48H11', cream, 1.5)
    p.path('M0 -56L4 -51L0 -46L-4 -51Z', '#ff004f', ink, 1.2)
  }
}

export function dealer(
  p: Pen,
  x: number,
  y: number,
  size: number,
  t: number,
  reach: number,
  level = 0,
  tier = 0
) {
  const { c, local, line, path, box, gradient } = p
  local(x, y, () => {
    c.scale(size, size)
    path('M-29 1L-25 -14Q0 -32 25 -14L29 1Z', level ? cream : gradient(-20, 0, '#ff1497', '#640a57'), ink, 2)
    if (level < 2) {
      path('M-12 -19L0 3L12 -19Z', cream, ink, 1)
    }
    for (const side of [-1, 1]) {
      local(0, 0, () => {
        c.scale(side, 1)
        if (level === 0) {
          path('M-11 -22L-19 -14L-13 -12L-17 -10L0 2Z', '#350f32', ink, 1)
        }
        if (level < 2) {
          path('M0 -12L-8 -16V-8Z', '#ff2a50', ink, 1)
        }
        if (level >= 2) {
          line('M-16 -13L-2 -10M-16 -8L-2 -5M-16 -3L-2 0', ink, 2)
          p.text('★', -12, -5, 11, '#ff138f')
        }
        gesture(p, side, t, reach, level)
      })
    }
    if (level === 3) {
      box(-24, -11, 48, 13, ink, gold, 1)
      p.text('CENSORED', 0, -1, 7, cream, 'system-ui')
    }
    head(c, 0, -44, 1, t)
    regalia(p, tier)
  })
}

const feltColors = [
  ['#782267', '#421447', '#170929'],
  ['#088e77', '#044946', '#021723'],
  ['#bf1841', '#710e32', '#23061e'],
]

function balcony(p: Pen, tier: number, t: number) {
  const {
    name,
    prompt: [x],
    stakes,
  } = tables[tier]
  const [light, dark] = feltColors[tier]
  const y = -94
  dealer(p, x, -23, 0.77, t + tier, 0, 0, tier)
  p.box(x - 74, y - 16, 148, 32, p.gradient(y - 16, y + 16, light, dark), ink, 4, 8)
  p.box(x - 74, y - 16, 148, 32, '', gold, 1.6, 8)
  p.text(name.toUpperCase(), x, y - 2, tier === 1 ? 13 : 10.4, cream, 'system-ui')
  p.text(`♦  ${stakes[0]} – ${stakes.at(-1)}  ♦`, x, y + 10, 10, gold, 'system-ui')
  for (const side of [-1, 1]) {
    p.oval(x + side * 66, y + 6, 2.4, 2.4, Math.sin(t * 4 + side) > 0 ? cream : gold, ink, 0.5)
  }
}

export function floor(p: Pen, t: number) {
  balcony(p, 1, t)
  balcony(p, 2, t)
  const { oval, gradient, line } = p
  dealer(p, 428, 730, 0.86, t, 0)
  line('M474 834V863', ink, 9)
  oval(476, 864, 23, 6, '#24091455', '')
  oval(474, 861, 16, 6, gradient(855, 867, '#fffdae', '#fda624', '#a95316'), ink, 2)
  line('M474 834V860', gold, 5)
  line('M473 838V860', '#fff9c2', 1.6)
  oval(474, 837, 21, 12, '#69021c', ink, 2)
  oval(474, 833, 21, 10, gradient(823, 843, '#dc1b32', '#870219'), '#ffb32a', 1.5)
}

function marquee(p: Pen, x: number, y: number, scale: number, tier: number) {
  const { c, box, gradient, oval, text } = p
  p.local(x, y, () => {
    c.rotate(-0.055)
    c.scale(scale, scale)
    box(-152, -50, 304, 100, '#340b23', ink, 10, 24)
    box(-152, -53, 304, 100, gradient(-52, 46, '#ffce42', '#ad5213', '#ffbd2c'), cream, 2, 24)
    box(-140, -42, 280, 78, gradient(-40, 38, '#a91546', '#450c32'), ink, 4, 14)
    for (let i = -6; i <= 6; i += 1) {
      for (const row of [-47, 41]) {
        oval(i * 21, row, 3.8, 3.8, cream, '#b06910', 1)
      }
    }
    const name = tables[tier].name.toUpperCase()
    const title = tier === 2 ? name : `★  ${name}  ★`
    text(title, 0, -14, [29, 23, 19][tier], '#ffdb68', 'system-ui')
    c.font = '900 43px system-ui'
    c.textAlign = 'center'
    c.lineWidth = 7
    c.strokeStyle = ink
    c.strokeText('BLACKJACK', 0, 24, 259)
    c.fillStyle = gradient(-9, 24, '#fff', '#fff6bd', '#ffb43c')
    c.fillText('BLACKJACK', 0, 22, 259)
  })
}

function chips(p: Pen, x: number, y: number, size: number) {
  p.local(x, y, () => {
    p.c.scale(size, size)
    for (const [j, paint] of ['#ee3458', '#734beb', '#0eb992'].entries()) {
      const dx = (j - 1) * 35
      for (let i = 0; i < [5, 8, 4][j]; i += 1) {
        const dy = -i * 5
        p.oval(dx, dy, 18, 8, paint, ink, 2)
        p.line(`M${dx - 12} ${dy + 3}v3m10 -1v3m11 -4v3`, cream, 4)
        p.oval(dx, dy - 3, 17, 7, paint, ink, 1)
        p.oval(dx, dy - 3, 11, 4, '', cream, 1)
      }
    }
  })
}

// The backdrop, carved rail, inset felt and signage only change on resize.
export function stage(p: Pen, w: number, h: number, tall: boolean, tier: number) {
  const { c, line, oval, box, gradient, text } = p
  const rim = h * 0.27
  const s = Math.min(w / 1040, h / 560)
  box(0, 0, w, h, gradient(0, rim, '#46002614', '#fc00922e', '#25042b99'), '')
  const felt = c.createRadialGradient(w / 2, h * 0.54, 0, w / 2, h * 0.58, Math.max(w * 0.6, h * 0.68))
  const [light, mid, dark] = feltColors[tier]
  felt.addColorStop(0, light)
  felt.addColorStop(0.64, mid)
  felt.addColorStop(1, dark)
  const rail = `M-20 ${rim + h * 0.08} Q${w / 2} ${rim - h * 0.08} ${w + 20} ${rim + h * 0.08} V${h + 20} H-20Z`
  p.path(rail, felt, ink, 30 * s)
  line(rail, gold, 24 * s)
  line(rail, '#782923', 17 * s)
  line(rail, '#301421', 10 * s)
  for (let i = 0; i < 42; i += 1) {
    const u = i / 41
    const x = u * (w + 40) - 20
    const y = rim + h * 0.08 * (2 * u - 1) ** 2
    oval(x, y, 3.8 * s, 3.8 * s, cream, '#ff931f', 1)
  }
  for (const sign of [-1, 1]) {
    const spacing = Math.max(23, 36 * s)
    for (let x = -h; x < w + h; x += spacing) {
      line(`M${x} ${h * 0.36}l${sign * h * 0.54} ${h * 0.64}`, '#ff99ee0d', 1)
    }
  }
  const scale = tall ? Math.min(w / 860, h / 590) : s
  marquee(p, w * 0.21, rim * 0.55, scale, tier)
  for (const side of [-1, 1]) {
    const x = w / 2 + side * w * 0.32
    chips(p, x, rim + h * (h < 320 ? 0.116 : 0.145), scale * 1.14)
    if (!tall) {
      text(
        side < 0 ? 'BLACKJACK PAYS 3:2' : 'DEALER STANDS ON 17',
        x,
        rim + h * 0.197,
        Math.max(10, 15 * s),
        '#e0ca80',
        'system-ui'
      )
    }
    const edge = w / 2 + side * w * 0.493
    for (let i = 0; i < 6; i += 1) {
      oval(edge, h * (0.42 + 0.1 * i), 4 * s, 4 * s, gold, ink, 1)
    }
  }
  const arc = `M0 ${h * 0.49}Q${w / 2} ${h * (tall ? 0.58 : 0.76)} ${w} ${h * 0.49}`
  line(arc, '#edc76466', 2)
  p.local(0, 6, () => line(arc, '#edc76444', 1))
  box(0, h - 6, w, 7, gradient(h - 6, h, '#7b3410', '#ffe789', '#b97127'), '')
}

function gesture(p: Pen, side: number, t: number, reach: number, level: number) {
  const { line, box, oval } = p
  if (side === 1) {
    const lifted = -16 + Math.sin(t * 5) * 4 + reach * 9
    const arm = `M-23 -10L-42 0L-40 ${lifted}`
    line(arm, ink, 11)
    line(arm, level ? cream : '#b30661', 7)
    finger(p, -40, lifted, 1.55)
    return
  }
  const hand = -36 + reach * 26
  const arm = `M-23 -10L-42 0L${hand} ${3 + reach * 5}`
  line(arm, ink, 11)
  line(arm, level ? cream : '#b30661', 7)
  box(hand - 4, reach * 5 - 2, 10, 8, cream, ink, 1, 2)
  for (let i = 0; i < 4; i += 1) {
    oval(hand - 3 + i * 2.7, reach * 5 + 5, 1.45, 3 - (i % 2), '#ffecbb', ink, 0.8)
  }
}
