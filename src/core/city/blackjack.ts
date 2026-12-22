import type { Point } from './rift-city.ts'

interface Table {
  credit: number
  name: string
  prompt: Point
  seats: Point[]
  stakes: number[]
}

export const tables: Table[] = [
  {
    name: 'Strip',
    seats: [
      [390, 866],
      [474, 848],
      [560, 834],
    ],
    prompt: [480, 636],
    stakes: [2, 10, 20, 50],
    credit: 100,
  },
  {
    name: 'High Roller',
    seats: [
      [1058, 28],
      [1124, 38],
      [1172, 28],
    ],
    prompt: [1120, -143],
    stakes: [20, 100, 200, 500],
    credit: 1000,
  },
  {
    name: 'Extreme High Roller',
    seats: [
      [1220, 25],
      [1270, 35],
      [1344, 25],
    ],
    prompt: [1283, -143],
    stakes: [200, 1000, 2000, 5000],
    credit: 10_000,
  },
]

// The two balcony tables share an aisle. Use the closest centre in the overlap.
export function nearbyTable([x, y]: Point) {
  if (tables[0].seats.some(([cx, cy]) => y >= cy - 72 && Math.hypot(x - cx, y - cy) <= 94)) {
    return 0
  }
  if (y < 10 || y > 90) {
    return
  }
  const tier = x < (tables[1].prompt[0] + tables[2].prompt[0]) / 2 ? 1 : 2
  if (Math.abs(x - tables[tier].prompt[0]) <= 104) {
    return tier
  }
}

export const turnSeconds = 15
export const betSeconds = 12

export interface Hand {
  autoStand?: boolean
  bet: number
  cards: number[]
  done: boolean
  net?: number
}
export interface Seat {
  chair: number
  hands: Hand[]
  id: number
  stripped: number
}
export interface TableView {
  balance: number
  dealer: number[]
  houseLost: boolean
  houseStripped: number
  phase: 'bets' | 'deal' | 'play' | 'dealer' | 'result'
  round: number
  seats: Seat[]
  seconds: number
  step: number
  tier: number
  turn: number
}
export type Play = 'join' | 'leave' | 'stand' | 'hit' | 'double' | 'split' | 'refill' | number
export interface Decision {
  play: Play
  round: number
  step: number
  tier: number
}

// Each card is suit * 13 + rank, starting with ace. Only the public view uses -1.
export function total(cards: number[]) {
  let sum = 0
  let ace = false
  for (const card of cards) {
    if (card >= 0) {
      ace ||= card % 13 === 0
      sum += Math.min(10, (card % 13) + 1)
    }
  }
  return ace && sum <= 11 ? sum + 10 : sum
}

export function natural(cards: number[]) {
  return cards.length === 2 && total(cards) === 21
}

function settle(hand: Hand, dealer: number[], split: boolean) {
  const value = total(hand.cards)
  const house = total(dealer)
  if (!split && natural(hand.cards)) {
    return natural(dealer) ? 0 : hand.bet * 1.5
  }
  if (value > 21 || natural(dealer)) {
    return -hand.bet
  }
  return house > 21 ? hand.bet : Math.sign(value - house) * hand.bet
}

function shuffled() {
  const deck = Array.from({ length: 52 }, (_, i) => i)
  const draws = crypto.getRandomValues(new Uint32Array(52))
  for (let i = 51; i > 0; i -= 1) {
    const j = Math.floor((draws[i] / 2 ** 32) * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function canSplit(seat: Seat, hand: Hand) {
  return seat.hands.length === 1 && hand.cards.length === 2 && hand.cards[0] % 13 === hand.cards[1] % 13
}

// One instance per room or standalone scene. Only this clock advances play and transfers chips.
function createTable(shuffle: () => number[], tier: number) {
  const { stakes, credit, seats: chairs } = tables[tier]
  const wallets = new Map<number, number>()
  const seats: Seat[] = []
  const idle = new Map<number, number>()
  let dealer: number[] = []
  let houseStripped = 0
  let houseLost = false
  let deck: number[] = []
  let phase: TableView['phase'] = 'bets'
  let deadline = 0
  let round = 1
  let step = 0
  let turn = -1
  const balance = (id: number) => wallets.get(id) ?? credit
  const seated = (id: number) => seats.find((s) => s.id === id)
  const draw = () => deck.pop() as number

  function reset(now: number) {
    dealer = []
    phase = 'bets'
    deadline = 0
    turn = -1
    round += 1
    houseLost = false
    if (!seats.length || houseStripped === 3) {
      houseStripped = 0
    }
    for (const seat of seats) {
      if (seat.hands.length) {
        idle.set(seat.id, now + 90_000)
      }
      if (seat.stripped === 3) {
        seat.stripped = 0
      }
      seat.hands = []
    }
  }
  function next(now: number) {
    step += 1
    const nextSeat = seats.find((s) => s.hands.some((h) => !h.done))
    if (nextSeat && !natural(dealer)) {
      phase = 'play'
      turn = nextSeat.id
      deadline = now + turnSeconds * 1000
    } else {
      phase = 'dealer'
      turn = -1
      deadline = now + 850
    }
  }
  function deal(now: number) {
    const hands = seats.flatMap((s) => s.hands)
    if (!hands.length) {
      deadline = 0
      return
    }
    deck = shuffle()
    for (let pass = 0; pass < 2; pass += 1) {
      for (const hand of hands) {
        hand.cards.push(draw())
        hand.done = natural(hand.cards)
      }
      dealer.push(draw())
    }
    phase = 'deal'
    deadline = now + 600 + (hands.length + 1) * 320
  }
  function dealerPlay(now: number) {
    const live = seats.some((s) =>
      s.hands.some((h) => total(h.cards) <= 21 && (s.hands.length > 1 || !natural(h.cards)))
    )
    if (live && total(dealer) < 17) {
      dealer.push(draw())
      deadline = now + 800
      return
    }
    let winnings = 0
    for (const seat of seats) {
      let net = 0
      for (const hand of seat.hands) {
        hand.net = settle(hand, dealer, seat.hands.length > 1)
        wallets.set(seat.id, balance(seat.id) + hand.bet + hand.net)
        net += hand.net
      }
      if (net < 0) {
        seat.stripped += 1
      }
      winnings += net
    }
    houseLost = winnings > 0
    if (houseLost) {
      houseStripped += 1
    }
    phase = 'result'
    deadline = now + 4000
  }
  function leave(id: number, now: number) {
    const seat = seated(id)
    if (!seat) {
      return
    }
    seats.splice(seats.indexOf(seat), 1)
    idle.delete(id)
    if (phase === 'bets' && seat.hands.length) {
      wallets.set(id, balance(id) + seat.hands[0].bet)
    }
    if (!seats.some((s) => s.hands.length)) {
      reset(now)
    } else if (phase === 'bets' && seats.every((s) => s.hands.length)) {
      deal(now)
    } else if (turn === id) {
      next(now)
    }
  }
  function advance(now: number) {
    for (const [id, expiry] of idle) {
      if (now >= expiry && !seated(id)?.hands.length) {
        leave(id, now)
      }
    }
    if (!deadline || now < deadline) {
      return
    }
    switch (phase) {
      case 'bets':
        deal(now)
        break
      case 'deal':
        next(now)
        break
      case 'play': {
        const hand = seated(turn)?.hands.find((h) => !h.done)
        if (hand) {
          hand.autoStand = true
          hand.done = true
        }
        next(now)
        break
      }
      case 'dealer':
        dealerPlay(now)
        break
      case 'result':
        reset(now)
        break
      default:
        break
    }
  }
  function bet(seat: Seat, play: unknown, now: number) {
    const { id, hands } = seat
    const cash = balance(id)
    if (hands.length) {
      return
    }
    if (play === 'refill' && cash < stakes[0]) {
      wallets.set(id, cash + credit)
    } else if (typeof play === 'number' && stakes.includes(play) && cash >= play) {
      wallets.set(id, cash - play)
      hands.push({ bet: play, cards: [], done: false })
      deadline ||= now + betSeconds * 1000
      if (seats.every((s) => s.hands.length)) {
        deal(now)
      }
    }
  }
  function act(seat: Seat, play: unknown, now: number) {
    const hand = seat.hands.find((h) => !h.done)
    if (!hand) {
      return
    }
    const cash = balance(seat.id)
    const funded = hand.cards.length === 2 && cash >= hand.bet
    if (play === 'stand') {
      hand.done = true
    } else if (play === 'hit' || (play === 'double' && funded)) {
      if (play === 'double') {
        wallets.set(seat.id, cash - hand.bet)
        hand.bet *= 2
      }
      hand.cards.push(draw())
      hand.done = play === 'double' || total(hand.cards) >= 21
    } else if (play === 'split' && funded && canSplit(seat, hand)) {
      wallets.set(seat.id, cash - hand.bet)
      const [a, b] = hand.cards
      seat.hands = [a, b].map((card) => {
        const cards = [card, draw()]
        return { cards, bet: hand.bet, done: card % 13 === 0 || total(cards) === 21 }
      })
    } else {
      return
    }
    next(now)
  }
  function command(id: number, value: unknown, now: number) {
    if (!value || typeof value !== 'object' || !('play' in value)) {
      return
    }
    const { play } = value
    const seat = seated(id)
    if (play === 'join' && !seat && seats.length < chairs.length) {
      const chair = [1, 0, 2].find((i) => !seats.some((s) => s.chair === i)) as number
      seats.push({ id, chair, hands: [], stripped: 0 })
      seats.sort((a, b) => a.chair - b.chair)
      idle.set(id, now + 90_000)
    } else if (play === 'leave') {
      leave(id, now)
    } else if (seat && 'round' in value && value.round === round) {
      if (phase === 'bets') {
        bet(seat, play, now)
      } else if (phase === 'play' && id === turn && 'step' in value && value.step === step) {
        act(seat, play, now)
      }
    }
  }
  function view(id: number, now: number): TableView {
    const hidden = phase === 'deal' || phase === 'play'
    return {
      tier,
      balance: balance(id),
      houseStripped,
      houseLost,
      dealer: hidden ? [dealer[0], -1] : dealer.slice(),
      seats: structuredClone(seats),
      phase,
      round,
      step,
      turn,
      seconds: Math.max(0, Math.ceil((deadline - now) / 1000)),
    }
  }
  function disconnect(id: number, now: number) {
    leave(id, now)
    wallets.delete(id)
  }
  return { advance, command, disconnect, leave, seated, view }
}

// A session may sit at only one table. Validate both the physical location and
// the decision's destination, since different dealers can share a round number.
export function createBlackjack(shuffle = shuffled) {
  const games = tables.map((_, tier) => createTable(shuffle, tier))
  const current = (id: number) => games.findIndex((game) => game.seated(id))
  function command(id: number, feet: Point, value: unknown, now: number) {
    if (!value || typeof value !== 'object') {
      return
    }
    const tier = nearbyTable(feet)
    const target = 'tier' in value ? value.tier : 0
    if (tier === undefined || target !== tier) {
      return
    }
    const active = current(id)
    if (active < 0 || active === tier) {
      games[tier].command(id, value, now)
    }
  }
  function chair(id: number) {
    const tier = current(id)
    const seat = games[tier]?.seated(id)
    return seat && tables[tier].seats[seat.chair]
  }
  return {
    command,
    chair,
    seated: (id: number) => current(id) >= 0,
    view(id: number, feet: Point, now: number) {
      const active = current(id)
      return games[active >= 0 ? active : (nearbyTable(feet) ?? 0)].view(id, now)
    },
    advance(now: number) {
      for (const game of games) {
        game.advance(now)
      }
    },
    leave(id: number, now: number) {
      games[current(id)]?.leave(id, now)
    },
    disconnect(id: number, now: number) {
      for (const game of games) {
        game.disconnect(id, now)
      }
    },
  }
}
