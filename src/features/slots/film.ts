import type { Pen } from '../../core/ink.ts'
import { symbol } from './art.ts'

export type Film = 'jackpot' | 'win' | 'miss' | 'cash'

const ink = '#240c20'
const cream = '#fff8c6'
const red = '#e41435'

function receipt(p: Pen, amount: number, t: number) {
  const { box, line, text, local, c } = p
  const y = Math.round(-85 * Math.max(0, 1 - t * 3) ** 2)
  local(0, y, () => {
    box(-83, -75, 166, 135, cream, ink, 3, 3)
    text('RIFT CITY CASINO', 0, -50, 15, ink, 'Georgia')
    line('M-65 -41H65', ink)
    text('CREDITS SAVED', 0, -23, 12, ink)
    text(String(amount), 0, 1, 24, ink, 'monospace')
    if (t > 0.34) {
      c.rotate(-0.08)
      box(-66, 11, 132, 34, cream, red, 3)
      text('STILL BROKE', 0, 34, 17, red)
    }
  })
}

export function film(p: Pen, kind: Film, t: number, amount: number) {
  const { c, local, box, path, text, oval } = p
  const cash = kind === 'cash'
  const miss = kind === 'miss'
  const color = miss ? red : '#ffc438'
  box(1, 1, 306, 298, '#13051b', '', 0, 16)
  box(1, 1, 306, 298, '', color, 2, 16)
  local(154, 108, () => {
    c.save()
    c.beginPath()
    c.roundRect(-148, -102, 296, 180, 12)
    c.clip()
    c.rotate(t * (miss ? -1 : 0.58))
    for (let i = 0; i < 20; i += 1) {
      c.rotate(Math.PI / 10)
      path('M0 0L-14 -200H14Z', miss ? '#8f1735' : '#723623', '')
    }
    c.restore()
    if (cash) {
      receipt(p, amount, t)
      return
    }
    // Hold on impact before the porcelain throne takes off.
    const impact = Math.max(0, t - 0.16)
    const y = miss ? Math.abs(Math.sin(impact * 7)) * 10 : Math.sin(impact * 6) * 6
    local(0, Math.round(y), () => {
      const size = 2.65 + 0.65 * Math.max(0, 1 - impact * 6)
      c.scale(size, size)
      symbol(p, miss ? 2 : 3)
      if (!miss) {
        oval(6, -6, 9, 3, '#472120', '')
        for (let i = 0; i < 8; i += 1) {
          const u = (impact * 1.5 + i * 0.13) % 1
          const x = 6 + Math.sin(i * 4) * u * 24
          oval(x, -7 - 20 * u, 2, 2.7, color, ink, 0.5)
        }
      }
    })
  })
  const title = { cash: 'CASHED OUT', miss: 'GET STUFFED', win: 'HOLY CRAP!', jackpot: 'JACKPOT!' }[kind]
  text(title, 154, 215, 29, color, 'Georgia')
  const sub = miss ? 'Two out of three pays jack.' : `+${amount} CREDITS`
  text(cash ? 'Keep the change, big shot.' : sub, 154, 239, 17, cream)
  box(101, 249, 106, 44, '#4e1932', color, 2, 8)
  text('SKIP  ›', 154, 277, 16, cream)
}
