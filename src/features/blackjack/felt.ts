import type { Hand, Seat, TableView } from '../../core/city/blackjack.ts'
import { natural, total } from '../../core/city/blackjack.ts'
import type { Pen } from '../../core/ink.ts'
import { tools } from '../../core/ink.ts'
import { performer, toss } from './cast.ts'
import { confetti, dealer, gas, stage } from './stage.ts'
import { seatState } from './turns.ts'

const ink = '#160f20'
const cream = '#fff5cb'
const gold = '#ffcf61'
const aqua = '#64fbff'
const red = '#ca1237'
const font = 'system-ui'

function card(p: Pen, code: number) {
  const { box, text, c, line, gradient } = p
  box(-32, -42, 66, 94, '#08141d66', '', 0, 7)
  box(-33, -47, 66, 94, gradient(-47, 47, '#ffffff', '#fff1d2'), ink, 2, 7)
  if (code < 0) {
    box(-28, -42, 56, 84, gradient(-42, 42, '#e32848', '#830e3b'), ink, 1, 4)
    for (let i = -3; i <= 3; i += 1) {
      line(`M-28 ${i * 10 - 8}l56 16M-28 ${i * 10 + 8}l56 -16`, '#ffb25a77', 1)
    }
    text('♠', 0, 14, 40, gold)
    return
  }
  const rank = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][code % 13]
  const suit = Math.floor(code / 13)
  const pip = '♠♥♣♦'[suit]
  const color = suit % 2 ? red : ink
  text(pip, 0, 11, 30, color)
  for (let i = 0; i < 2; i += 1) {
    text(rank, -19, -23, rank === '10' ? 18 : 23, color, font)
    text(pip, -20, -7, 15, color)
    c.rotate(Math.PI)
  }
}

function badge(p: Pen, x: number, y: number, label: string, size: number, color: string, fill = ink) {
  p.c.font = `900 ${size}px system-ui`
  const width = p.c.measureText(label).width + size * 1.6
  p.box(x - width / 2, y - size, width, size * 2, fill, color, 1.6, size)
  p.text(label, x, y + size * 0.35, size, color, font)
}

interface Fan {
  age: number
  cards: number[]
  color: string
  count: number
  deal: boolean
  flip?: boolean
  label: string
  order: number
  size: number
  width: number
  x: number
  y: number
}

function fan(p: Pen, f: Fan) {
  const { cards, x, y, size, age } = f
  const gap = Math.min(size * 0.5, (f.width - size * 0.74) / Math.max(1, cards.length - 1))
  const last = cards.length - 1
  let landed = true
  for (const [i, code] of cards.entries()) {
    const delay = f.deal ? (f.order + i * f.count) * 0.16 : 0
    const u = f.deal || i === last ? Math.min(1, (age - delay) / 0.27) : 1
    if (u <= 0) {
      landed = false
      continue
    }
    const flip = f.flip && i === 1
    const travel = flip ? 0 : (1 - u) ** 3
    const dx = (i - last / 2) * gap
    const ox = x + dx
    const oy = y + Math.abs(dx) * 0.08
    const home = p.c.canvas.clientWidth / 2
    p.local(ox + (home - ox) * travel, oy + (p.c.canvas.clientHeight * 0.25 - oy) * travel, () => {
      const k = size / 94
      p.c.rotate((i - last / 2) * 0.07 + travel * 0.65)
      p.c.scale(k * (flip ? Math.abs(2 * u - 1) : 1), k)
      card(p, flip && u < 0.5 ? -1 : code)
    })
    landed &&= u >= 0.7
  }
  if (landed) {
    badge(p, x, y + size * 0.51, f.label, Math.max(12, Math.min(19, size * 0.19)), f.color)
  }
}

function score(hand: Hand, split: boolean) {
  const n = total(hand.cards)
  if (n > 21) {
    return 'BUST'
  }
  if (!split && natural(hand.cards)) {
    return 'BJ'
  }
  return String(n)
}

function betLine(view: TableView, seat: Seat, i: number) {
  if (view.seconds) {
    return seat.hands.length ? 'I deal at zero. No bet, no cards.' : 'Bet before zero or sit this one out.'
  }
  if (view.tier === 1) {
    return 'Champagne’s free. Pants cost extra.'
  }
  if (view.tier === 2) {
    return 'Your yacht or your thong. Pick one.'
  }
  return ['Lose a hand. Strip, asshole.', 'Last guy paid in ass cheeks.', 'No pants. No refunds.'][i]
}

function joke(view: TableView, seat: Seat) {
  const i = (view.round - 1) % 3
  switch (view.phase) {
    case 'bets':
      return betLine(view, seat, i)
    case 'deal':
      return 'I shuffle. You undress.'
    case 'play':
      if (view.seconds <= 5) {
        return view.turn === seat.id ? 'Move your ass! You stand at zero.' : `P${view.turn} stands at zero.`
      }
      return view.turn === seat.id
        ? [
            'Hit me harder, you cheap bastard.',
            'Nice tits. Shame about the cards.',
            'Double down or pants down?',
          ][i]
        : `P${view.turn}, hit or stand, wiseass?`
    case 'dealer':
      return 'Time to whip it out.'
    case 'result': {
      const net = profit(seat)
      if (!seat.hands.length) {
        return 'You’re up next, fresh meat.'
      }
      if (net > 0) {
        return view.houseLost
          ? ['Oh, fuck. There goes my tux.', 'Quit staring at my boner.', 'My last fucking tassel!'][
              view.houseStripped - 1
            ]
          : 'Nice win. I’m still dressed.'
      }
      return net
        ? ['Nice ass. Terrible math.', 'Strip, you broke little shit.', 'My condolences to your pants.'][i]
        : 'A push. Blue balls all round.'
    }
    default:
      return ''
  }
}

export function profit(seat: Seat) {
  return seat.hands.reduce((sum, h) => sum + (h.net ?? 0), 0)
}

function speech(p: Pen, w: number, h: number, words: string) {
  const x = h < 440 ? Math.max(w * 0.69, Math.min(w * 0.716, w - 122 - h * 0.25)) : w * 0.79
  const y = h * 0.166
  const width = Math.min(w * 0.37, h * 0.5)
  const size = Math.max(11, Math.min(width * 0.085, h * 0.038, 23))
  const lines = ['']
  p.c.font = `900 ${size}px system-ui`
  for (const word of words.split(' ')) {
    const i = lines.length - 1
    const line = `${lines[i]} ${word}`.trim()
    if (p.c.measureText(line).width > width - 16) {
      lines.push(word)
    } else {
      lines[i] = line
    }
  }
  const height = size * (lines.length * 1.16 + 0.8)
  const left = x - width / 2
  p.box(left, y - height / 2, width, height, cream, ink, 3, 12)
  p.path(`M${left + 3} ${y - 6}l-18 9 18 2`, cream, ink, 3)
  p.line(`M${left + 3} ${y - 5}v8`, cream, 4)
  for (const [i, line] of lines.entries()) {
    p.text(line, x, y + size * ((i - (lines.length - 1) / 2) * 1.16 + 0.35), size, ink, font)
  }
}

function pen(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Blackjack canvas unavailable')
  }
  return tools(context)
}

export function felt(canvas: HTMLCanvasElement) {
  const p = pen(canvas)
  const background = document.createElement('canvas')
  const art = pen(background)
  let tier = -1
  let round = 0
  let width = 0
  let height = 0
  const ages = new Map<number, string>()
  const changed = new Map<number, number>()
  function age(key: number, cards: number[], t: number) {
    const signature = cards.join(',')
    if (ages.get(key) !== signature) {
      ages.set(key, signature)
      changed.set(key, t)
    }
    return t - (changed.get(key) ?? t)
  }
  return (v: TableView, me: Seat, t: number, elapsed: number, reduce: boolean) => {
    if (tier !== v.tier || round !== v.round) {
      ;({ round } = v)
      ages.clear()
      changed.clear()
    }
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const tall = h > w * 1.08
    const pixel = Math.min(2, window.devicePixelRatio)
    if (tier !== v.tier || w !== width || h !== height) {
      ;({ tier } = v)
      width = w
      height = h
      for (const layer of [p, art]) {
        layer.c.canvas.width = w * pixel
        layer.c.canvas.height = h * pixel
        layer.c.scale(pixel, pixel)
        layer.c.lineJoin = 'round'
        layer.c.lineCap = 'round'
      }
      stage(art, w, h, tall, tier)
    }
    p.c.clearRect(0, 0, w, h)
    p.c.drawImage(background, 0, 0, w, h)
    const playing = v.seats.filter((s) => s.hands[0]?.cards.length)
    const count = playing.length + 1
    const deal = v.phase === 'deal'
    const size = Math.max(40, Math.min(w * (tall ? 0.245 : 0.14), h * (tall ? 0.14 : 0.18), 138))
    const frame = { p, w, h, v, me, t, elapsed, reduce, tall, size, count, playing, deal, age }
    if (!reduce && v.phase === 'result' && profit(me) > 0 && elapsed < 3.4) {
      confetti(p.c, w / 2, h * 0.58, Math.min(w / 200, h / 140), elapsed)
    }
    showHouse(frame)
    for (const chair of [0, 1, 2]) {
      showSeat(frame, chair)
    }
  }
}
interface Frame {
  age: (key: number, cards: number[], t: number) => number
  count: number
  deal: boolean
  elapsed: number
  h: number
  me: Seat
  p: Pen
  playing: Seat[]
  reduce: boolean
  size: number
  t: number
  tall: boolean
  v: TableView
  w: number
}
function showHouse({ p, w, h, v, me, t, elapsed, reduce, tall, size, count, deal, age }: Frame) {
  const reach = deal && !reduce ? Math.sin((Math.min(elapsed, 0.32 * count) * Math.PI) / 0.16) ** 2 : 0
  dealer(p, w / 2, h * 0.27, Math.min(h / 292, w / 291), reduce ? 0 : t, reach, v.houseStripped, v.tier)
  if (v.houseLost && !reduce && elapsed < 1.6) {
    p.local(w / 2, h * 0.27, () => {
      const k = Math.min(h / 340, w / 420)
      p.c.scale(-k, k)
      toss(p, v.houseStripped, elapsed)
    })
  }
  speech(p, w, h, joke(v, me))
  const dealerAge = age(-1, v.dealer, t)
  if (v.dealer.length) {
    fan(p, {
      cards: v.dealer,
      x: w / 2,
      y: h * 0.414,
      width: w * 0.53,
      size,
      age: reduce ? 10 : dealerAge,
      deal,
      order: count - 1,
      count,
      flip: v.phase === 'dealer' && v.dealer.length === 2,
      label: `DEALER  ${total(v.dealer)}`,
      color: gold,
    })
  } else {
    for (const side of [-1, 1]) {
      p.local(w / 2 + side * size * 0.2, h * 0.394, () => {
        p.c.rotate(side * 0.18)
        p.c.scale(size / 110, size / 110)
        card(p, -1)
      })
    }
    badge(p, w / 2, h * 0.495, 'DEALER', Math.max(11, size * 0.16), gold)
  }
  if (tall) {
    p.text('BLACKJACK PAYS 3:2   •   STAND ON 17', w / 2, h * 0.322, Math.min(13, w * 0.031), cream, font)
  }
}

function position({ w, h, me, tall, size }: Frame, chair: number) {
  const mine = chair === me.chair
  const spot = tall ? (chair - me.chair + 4) % 3 : chair
  const center = spot === 1
  const x = w * (0.5 + (spot - 1) * (tall ? 0.242 : 0.316))
  const front = tall ? Math.min(0.84, 0.92 - 50 / h) : Math.min(0.75, 0.91 - 46 / h)
  const side = tall ? front - 0.226 : 0.69
  const y = h * (center ? front : side)
  const portion = center ? 0.92 : 0.455
  const span = w * (tall ? portion : 0.29)
  const cardSize = Math.min(size * (tall && !mine ? 0.67 : 1), h * (tall ? 0.135 : 0.18))

  return { x, y, span, cardSize }
}
function showSeat(frame: Frame, chair: number) {
  const { p, v, me, h } = frame
  const { x, y, span, cardSize } = position(frame, chair)
  const seat = v.seats.find((s) => s.chair === chair)
  const mine = me.chair === chair
  const active = seat?.id === v.turn
  const color = mine ? aqua : gold
  const labelSize = Math.max(11, Math.min(18, h * 0.029, span * 0.077))
  const tint = seat ? color : '#a7cfc0'
  const hands = seat?.hands ?? []
  if (active) {
    const pulse = frame.reduce ? 0 : Math.sin(frame.t * 5) * 2
    const radius = cardSize * 0.62 + 4
    p.oval(x, y, span * 0.49, radius + pulse, '#baff5126', '#c6ff54', 2.5)
  }
  p.c.save()
  if (!seat) {
    p.c.globalAlpha = 0.35
  }
  cast(frame, chair, seat)
  p.c.restore()
  if (hands[0]?.cards.length) {
    showHands(frame, hands, chair, active, color)
  }
  const number = seat?.id ? `P${seat.id}` : ''
  const subject = mine ? `YOU ${number}`.trim() : number
  const name = seat ? `${active ? '▶ ' : ''}${subject} · ${seatState(v, seat)}` : 'OPEN SEAT'
  p.c.font = `900 ${labelSize}px system-ui`
  const size = Math.min(labelSize, (labelSize * span) / (p.c.measureText(name).width + labelSize * 2))
  const baseline = Math.min(
    h - labelSize - 10,
    y + cardSize * 0.54 + labelSize + Math.max(14, cardSize * 0.21)
  )
  badge(p, x, baseline, name, size, active ? ink : tint, active ? '#c6ff54' : ink)
}

function showHands(frame: Frame, hands: Hand[], chair: number, active: boolean, color: string) {
  const { p, age, t, reduce, deal, playing, count } = frame
  const pos = position(frame, chair)
  const { y, cardSize } = pos
  const x = pos.x + pos.span * 0.115
  const span = pos.span * 0.74
  for (const [i, hand] of hands.entries()) {
    const a = age(chair * 2 + i, hand.cards, t)
    const split = hands.length === 2
    const current = active && hands.find((item) => !item.done) === hand
    const { net } = hand
    const label = net === undefined ? score(hand, split) : (net > 0 ? '+' : '') + net
    const center = x + ((i - (hands.length - 1) / 2) * span) / 2
    const size = cardSize * (split ? 0.74 : 1)
    if (current) {
      const top = y - size * 0.52 - 5 + (reduce ? 0 : Math.sin(t * 5) * 2)
      p.path(`M${center - 10} ${top - 10}h20l-10 12Z`, '#c6ff54', ink, 2)
    }
    fan(p, {
      cards: hand.cards,
      x: center,
      y,
      width: span / hands.length - 6,
      size,
      age: reduce ? 10 : a,
      deal,
      order: playing.findIndex((s) => s.chair === chair),
      count,
      label,
      color: current ? '#b4ff51' : color,
    })
  }
}

function cast(frame: Frame, chair: number, seat?: Seat) {
  const { p, t, reduce, h, elapsed, v } = frame
  const pos = position(frame, chair)
  const playing = !!seat?.hands[0]?.cards.length
  const lost = !!seat && profit(seat) < 0
  const x = playing ? pos.x - pos.span * 0.36 : pos.x
  const size = Math.min(pos.span / (playing ? 280 : 116), h / (frame.tall ? 670 : 440))
  const y = pos.y + pos.cardSize * 0.08
  p.oval(x, y + size * 41, 46 * size, 9 * size, '#250926', '#e88b44', 1.5)
  p.oval(x, y + size * 38, 46 * size, 9 * size, '#ae146c', '#ff78dd', 1.5)
  const clock = reduce ? 0 : t
  const moment = reduce ? 5 : elapsed
  performer(p, { x, y, size, chair, level: seat?.stripped, t: clock, lost, elapsed: moment })
  if (seat && playing && (v.phase === 'play' || v.phase === 'dealer')) {
    const wager = seat.hands.reduce((sum, hand) => sum + hand.bet, 0)
    const amount = String(wager)
    const fontSize = Math.min(15, (pos.span / (amount.length + 2.8)) * 0.4)
    badge(p, x, y + size * 37, `♦ ${amount}`, fontSize, ink, gold)
  }
  if (lost && moment < 1.6) {
    gas(p.c, x, y - size * 15, size * 1.6, moment)
  }
  if (seat && v.phase === 'result' && lost) {
    badge(p, x, y - size * 61, 'STRIP!', Math.max(9, Math.min(14, size * 12)), '#ff87c6')
  }
}
