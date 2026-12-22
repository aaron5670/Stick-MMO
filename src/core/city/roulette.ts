import type { Point } from './rift-city.ts'

export const pockets = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22,
  18, 29, 7, 28, 12, 35, 3, 26,
]
export const groups = ['1–18', 'Even', 'Red', 'Black', 'Odd', '19–36']
export const chips = [1, 5, 10, 25]
export const rail: Point[] = [
  [526, 682],
  [512, 635],
  [481, 590],
  [428, 562],
]
export function nearWheel([x, y]: Point) {
  return rail.some(([a, b]) => Math.hypot(x - a, y - b) < 102) && y < 750
}
export function color(n: number) {
  if (!n) {
    return 'green'
  }
  return pockets.indexOf(n) % 2 ? 'red' : 'black'
}
// Allocate one stable ticket ID per physical line or corner, independent of screen rotation.
export const inside: number[][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 1, 2, 3],
]
for (let n = 1; n <= 36; n += 1) {
  if (n % 3) {
    inside.push([n, n + 1])
  }
  if (n <= 33) {
    inside.push([n, n + 3])
    if (n % 3) {
      inside.push([n, n + 1, n + 3, n + 4])
    }
  }
}
export const firstInside = 46
const spinInterval = 30_000

// Returns the stake-inclusive multiplier. Outside spots follow the numbered pockets.
export function pays(spot: number, n: number) {
  if (spot < 37) {
    return spot === n ? 36 : 0
  }
  if (spot >= firstInside) {
    const numbers = inside[spot - firstInside]
    return numbers?.includes(n) ? 36 / numbers.length : 0
  }
  if (!n) {
    return 0
  }
  if (spot < 40) {
    return Math.floor((n - 1) / 12) === spot - 37 ? 3 : 0
  }
  return [n <= 18, n % 2 === 0, color(n) === 'red', color(n) === 'black', n % 2 === 1, n >= 19][spot - 40]
    ? 2
    : 0
}
export type Ticket = [number, number][]
export type WheelAction = 'join' | 'leave' | 'refill' | { round: number; ticket: Ticket; ready?: boolean }
export function stake(ticket: Ticket) {
  return ticket.reduce((sum, [, amount]) => sum + amount, 0)
}
function valid(value: unknown): value is Ticket {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    value.every(
      (pair) =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        Number.isInteger(pair[0]) &&
        pair[0] >= 0 &&
        pair[0] < firstInside + inside.length &&
        Number.isSafeInteger(pair[1]) &&
        pair[1] > 0
    )
  )
}
interface Guest {
  chair: number
  id: number
  net: number
  ready: boolean
  ticket: Ticket
}
function draw() {
  const random = new Uint32Array(1)
  do {
    crypto.getRandomValues(random)
  } while (random[0] >= Math.floor(2 ** 32 / 37) * 37)
  return random[0] % 37
}
export const spinMs = 4800
export function createWheel(random = draw) {
  const guests: Guest[] = []
  const wallets = new Map<number, number>()
  const expiry = new Map<number, number>()
  const history: number[] = []
  let round = 1
  let result = -1
  let until = 0
  const seated = (id: number) => guests.find((g) => g.id === id)
  const balance = (id: number) => wallets.get(id) ?? 100
  function spin(now: number) {
    const number = random()
    result = number
    until = now + spinMs + 4000
    for (const guest of guests) {
      const { id, ticket } = guest
      const paid = ticket.reduce((sum, [spot, amount]) => sum + amount * pays(spot, number), 0)
      guest.net = paid - stake(ticket)
      wallets.set(id, balance(id) + paid)
    }
  }
  function leave(id: number, now: number) {
    const guest = seated(id)
    if (!guest) {
      return
    }
    guests.splice(guests.indexOf(guest), 1)
    expiry.delete(id)
    if (result >= 0) {
      return
    }
    wallets.set(id, balance(id) + stake(guest.ticket))
    if (guests.length < 2) {
      until = 0
    }
    startIfReady(now)
  }
  function startIfReady(now: number) {
    if (guests.length && guests.every((g) => g.ready)) {
      if (guests.length === 1 && !guests[0].ticket.length) {
        guests[0].ready = false
        return
      }
      spin(now)
    }
  }
  function advance(now: number) {
    for (const [id, end] of expiry) {
      if (now >= end && !(until && seated(id)?.ticket.length)) {
        leave(id, now)
      }
    }
    if (!until || now < until) {
      return
    }
    if (result < 0) {
      spin(now)
      return
    }
    history.unshift(result)
    history.length = Math.min(6, history.length)
    for (const g of guests) {
      if (g.ticket.length) {
        expiry.set(g.id, now + 90_000)
      }
      g.ticket = []
      g.ready = false
      g.net = 0
    }
    result = -1
    // Include the animation and reveal in the 30 seconds between shared spins.
    until = guests.length > 1 ? now + spinInterval - spinMs - 4000 : 0
    round += 1
  }
  function join(id: number, now: number, action: unknown) {
    if (action !== 'join') {
      return
    }
    const chair = rail.findIndex((_, i) => !guests.some((g) => g.chair === i))
    if (chair >= 0) {
      guests.push({ id, chair, ticket: [], net: 0, ready: false })
      if (guests.length === 2 && result < 0) {
        until = now + spinInterval
      }
      expiry.set(id, now + 90_000)
    }
  }
  function command(id: number, action: unknown, now: number) {
    if (action === 'leave') {
      leave(id, now)
      return
    }
    const guest = seated(id)
    if (!guest) {
      join(id, now, action)
      return
    }
    if (result >= 0 || guest.ready || (until && now >= until)) {
      return
    }
    if (action === 'refill' && !balance(id) && !guest.ticket.length) {
      wallets.set(id, 100)
      return
    }
    if (
      !action ||
      typeof action !== 'object' ||
      !('round' in action) ||
      action.round !== round ||
      ('ready' in action && typeof action.ready !== 'boolean') ||
      !('ticket' in action) ||
      !valid(action.ticket)
    ) {
      return
    }
    const cost = stake(action.ticket)
    const ready = !('ready' in action) || action.ready === true
    const available = balance(id) + stake(guest.ticket)
    if (cost > available || cost > 100 || (ready && !cost && guests.length === 1)) {
      return
    }
    guest.ticket = structuredClone(action.ticket)
    wallets.set(id, available - cost)
    expiry.set(id, now + 90_000)
    guest.ready = ready
    startIfReady(now)
  }
  function view(id: number, now: number) {
    const remaining = Math.max(0, until - now)
    const spinning = result >= 0 && remaining > 4000
    return {
      capacity: rail.length,
      round,
      result,
      remaining,
      spinning,
      history: history.slice(),
      balance: balance(id) - (spinning ? stake(seated(id)?.ticket ?? []) + (seated(id)?.net ?? 0) : 0),
      guests: guests.map((g) => ({ ...g, net: spinning ? 0 : g.net })),
    }
  }
  function disconnect(id: number, now: number) {
    leave(id, now)
    wallets.delete(id)
  }
  return { advance, command, view, seated, leave, disconnect }
}
export type WheelView = ReturnType<ReturnType<typeof createWheel>['view']>
