import type { Point } from './rift-city.ts'

export const podiums: Point[] = [
  [950, 357],
  [1010, 370],
  [1070, 357],
]
export function nearFortune([x, y]: Point) {
  return y >= 320 && y < 450 && Math.abs(x - 1010) < 142
}
export const names = ['1', '2', '5', '10', 'Tit Toss', 'Ball Drop', 'Booty Call', 'Hell Ride']
export const symbols = ['1', '2', '5', '10', '♥', '●', '★', '♛']
export const chips = [1, 5, 10, 25]
export const spinTime = 4800
export const bonusTime = 4200
export const wedges = [
  0, 1, 0, 2, 0, 4, 1, 0, 3, 0, 1, 5, 0, 2, 0, 1, 0, 6, 1, 0, 2, 1, 0, 4, 0, 1, 3, 0, 2, 7, 0, 1, 0, 2, 1, 4,
  0, 3, 0, 1, 0, 6, 1, 0, 2, 0, 1, 5, 0, 1, 0, 2, 0, 4,
]
const bots = ['Big Deb', 'DJ Rash', 'Stank']
const blank = () => names.map(() => 0)
export const stake = (bets: number[]) => bets.reduce((sum, n) => sum + n, 0)
type Phase = 'betting' | 'spinning' | 'pick' | 'bonus' | 'result'
interface Seat {
  bets: number[]
  id: number
  name: string
  net: number
  paid: number
  pick: number
  ready: boolean
}
function seat(index: number, id = -index - 1): Seat {
  return { id, name: id < 0 ? bots[index] : `P${id}`, bets: blank(), ready: false, pick: -1, net: 0, paid: 0 }
}
type Move = 'ready' | 'undo' | 'clear' | 'refill' | { spot: number; chip: number } | { pick: number }
export type FortuneAction = 'join' | 'leave' | { round: number; move: Move }
function valid(value: unknown, limit: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < limit
}
export function createFortune(random = Math.random) {
  const seats = podiums.map((_, i) => seat(i))
  const departed = new Map<number, Seat>()
  const balances = new Map<number, number>()
  const history: number[] = []
  const stack: number[][] = podiums.map(() => [])
  const expiry = new Map<number, number>()
  const draw = (n: number) => Math.floor(random() * n)
  const seated = (id: number) => seats.find((s) => s.id === id)
  const humans = () => seats.filter((s) => s.id >= 0)
  const balance = (id: number) => balances.get(id) ?? 100
  let round = 1
  let phase: Phase = 'betting'
  let deadline = 0
  let from = 0
  let wedge = 0
  let hot = -1
  let boost = 1
  let path: number[] = []
  let prizes: number[] = []
  const hit = () => wedges[wedge]
  const choices = () => (hit() === 6 ? 12 : 3)
  function enter(next: Phase, now: number, ms: number) {
    phase = next
    deadline = ms ? now + ms : 0
  }
  function npc(index: number) {
    const s = seat(index)
    s.bets[draw(4)] = 5
    s.bets[4 + draw(4)] = 1
    s.ready = true
    seats[index] = s
  }
  function reset(now: number) {
    round += 1
    hot = -1
    boost = 1
    path = []
    prizes = []
    for (const [i, s] of seats.entries()) {
      stack[i] = []
      if (s.id < 0) {
        npc(i)
      } else {
        seats[i] = seat(i, s.id)
      }
    }
    enter('betting', now, humans().length > 1 ? 15_000 : 0)
  }
  function spin(now: number) {
    if (!humans().some((s) => stake(s.bets))) {
      reset(now)
      return
    }
    from = wedge
    wedge = draw(wedges.length)
    hot = draw(names.length)
    boost = draw(5) === 0 ? 3 : 2
    for (const s of seats) {
      s.ready = true
      if (s.id >= 0) {
        const amount = stake(s.bets)
        balances.set(s.id, balance(s.id) - amount)
      }
    }
    enter('spinning', now, spinTime)
  }
  function sync(now: number) {
    if (phase !== 'betting') {
      return
    }
    const players = humans()
    if (players.length && players.every((s) => s.ready)) {
      spin(now)
    } else if (players.length < 2) {
      deadline = 0
    } else if (!deadline) {
      deadline = now + 15_000
    }
  }
  function join(id: number, now: number) {
    if (seated(id)) {
      return
    }
    const i = seats.findIndex((s) => s.id < 0)
    if (i < 0) {
      return
    }
    if (!humans().length && phase === 'betting') {
      for (const n of seats.keys()) {
        npc(n)
      }
    }
    seats[i] = seat(i, id)
    stack[i] = []
    expiry.set(id, now + 90_000)
    sync(now)
  }
  function leave(id: number, now: number) {
    const i = seats.findIndex((s) => s.id === id)
    if (i < 0) {
      return
    }
    expiry.delete(id)
    const current = seats[i]
    if (phase !== 'betting' && phase !== 'result' && stake(current.bets)) {
      departed.set(id, current)
    }
    if (phase === 'betting') {
      npc(i)
    } else {
      seats[i] = seat(i)
    }
    if (humans().length || departed.size) {
      sync(now)
    } else {
      reset(now)
    }
  }
  function disconnect(id: number, now: number) {
    leave(id, now)
    departed.delete(id)
    balances.delete(id)
  }
  function pay(now: number) {
    const spot = hit()
    for (const s of [...seats, ...departed.values()]) {
      const base = spot < 4 ? Number(names[spot]) : prizes[path[s.pick] ?? path.at(-1) ?? 0]
      s.paid = s.bets[spot] * (1 + base * (hot === spot ? boost : 1))
      s.net = s.paid - stake(s.bets)
      if (s.id >= 0) {
        balances.set(s.id, balance(s.id) + s.paid)
      }
    }
    departed.clear()
    history.unshift(spot)
    history.length = Math.min(6, history.length)
    enter('result', now, 5000)
  }
  function bonus(now: number) {
    if (hit() >= 6) {
      for (const s of [...seats, ...departed.values()]) {
        if (s.bets[hit()] && s.pick < 0) {
          s.pick = draw(choices())
        }
      }
    }
    if (hit() === 4) {
      prizes = [3 + draw(8), 10 + draw(12)]
      path = [draw(2)]
    } else if (hit() === 5) {
      prizes = [100, 50, 24, 12, 8, 12, 24, 50, 100]
      path = [0]
      for (let i = 0; i < 8; i += 1) {
        path.push(path[i] + draw(2))
      }
    } else if (hit() === 6) {
      prizes = Array.from({ length: 12 }, () => [5, 8, 10, 12, 15, 20, 25, 30, 40, 60][draw(10)])
      path = prizes.map((_, i) => i)
    } else {
      prizes = [10, 20, 50, 15, 40, 100, 25, 50, 15, 200, 30, 10]
      const stop = draw(12)
      path = [stop, (stop + 4) % 12, (stop + 8) % 12]
    }
    enter('bonus', now, bonusTime)
  }
  function land(now: number) {
    if (hit() < 4) {
      pay(now)
    } else if ((hit() === 6 || hit() === 7) && humans().some((s) => s.bets[hit()])) {
      enter('pick', now, 10_000)
    } else {
      bonus(now)
    }
  }
  function advance(now: number) {
    if (phase === 'betting') {
      for (const [id, end] of expiry) {
        if (now >= end && phase === 'betting') {
          leave(id, now)
        }
      }
    }
    if (!deadline || now < deadline) {
      return
    }
    switch (phase) {
      case 'betting':
        spin(now)
        break
      case 'spinning':
        land(now)
        break
      case 'pick':
        bonus(now)
        break
      case 'bonus':
        pay(now)
        break
      case 'result':
        reset(now)
        break
      default:
        break
    }
  }
  function putChip(s: Seat, spot: unknown, chip: unknown, now: number) {
    if (!valid(spot, names.length) || typeof chip !== 'number' || !chips.includes(chip)) {
      return
    }
    if (stake(s.bets) + chip > Math.min(100, balance(s.id))) {
      return
    }
    s.bets[spot] += chip
    stack[seats.indexOf(s)].push(spot, chip)
    expiry.set(s.id, now + 90_000)
  }
  function edit(s: Seat, m: unknown, now: number) {
    const undo = stack[seats.indexOf(s)]
    const total = stake(s.bets)
    if (m === 'ready' && (total || humans().length > 1)) {
      s.ready = true
      sync(now)
    } else if (m === 'refill' && !balance(s.id)) {
      balances.set(s.id, 100)
    } else if (m === 'undo' && undo.length) {
      const chip = undo.pop() ?? 0
      const spot = undo.pop() ?? 0
      s.bets[spot] -= chip
    } else if (m === 'clear') {
      s.bets = blank()
      undo.length = 0
    } else if (m && typeof m === 'object' && 'spot' in m && 'chip' in m) {
      putChip(s, m.spot, m.chip, now)
    }
  }
  function choose(s: Seat, m: unknown, now: number) {
    if (
      !s.bets[hit()] ||
      s.pick >= 0 ||
      !m ||
      typeof m !== 'object' ||
      !('pick' in m) ||
      !valid(m.pick, choices())
    ) {
      return
    }
    s.pick = m.pick
    if (humans().every((p) => !p.bets[hit()] || p.pick >= 0)) {
      bonus(now)
    }
  }
  function command(id: number, input: unknown, now: number) {
    if (input === 'join') {
      return join(id, now)
    }
    if (input === 'leave') {
      return leave(id, now)
    }
    const s = seated(id)
    if (
      !(s && input) ||
      typeof input !== 'object' ||
      !('round' in input) ||
      input.round !== round ||
      !('move' in input)
    ) {
      return
    }
    if (phase === 'betting' && !s.ready) {
      edit(s, input.move, now)
    }
    if (phase === 'pick') {
      choose(s, input.move, now)
    }
  }
  function view(id: number, now: number) {
    return {
      phase,
      round,
      from,
      wedge,
      hot,
      boost,
      path,
      prizes,
      history: [...history],
      balance: balance(id),
      remaining: Math.max(0, deadline - now),
      seats: seats.map(({ id: player, name, bets, ready, pick, paid, net }) => ({
        id: player,
        name,
        bets: [...bets],
        ready,
        pick,
        paid,
        net,
      })),
    }
  }
  return { command, view, seated, advance, leave, disconnect }
}
export type FortuneView = ReturnType<ReturnType<typeof createFortune>['view']>
