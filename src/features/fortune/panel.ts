import type { FortuneAction, FortuneView } from '../../core/city/fortune.ts'
import { chips, names, spinTime, stake, symbols, wedges } from '../../core/city/fortune.ts'
import { colors, enamel, portrait } from './art.ts'

type Guest = FortuneView['seats'][number]
type Move = Exclude<FortuneAction, string>['move']
const hints = [
  'Pays 1:1',
  'Pays 2:1',
  'Pays 5:1',
  'Pays 10:1',
  'Flip a coin',
  'Drop a ball',
  'Pick a butt',
  'Pick a crown',
]
function control(label: string, action: () => void) {
  const b = document.createElement('button')
  b.textContent = label
  b.setAttribute('aria-label', label)
  b.onclick = action
  return b
}
function role(v: FortuneView, s: Guest) {
  if (v.phase === 'betting') {
    return s.ready ? 'Locked' : 'Betting'
  }
  if (!stake(s.bets)) {
    return 'Watching'
  }
  if (v.phase === 'result') {
    return s.paid ? 'Paid out' : 'Wiped out'
  }
  if (v.phase === 'spinning') {
    return 'In play'
  }
  if (!s.bets[wedges[v.wedge]]) {
    return 'Watching'
  }
  if (s.pick >= 0) {
    return wedges[v.wedge] === 6 ? `Butt #${s.pick + 1}` : `${['Pink', 'Gold', 'Ice'][s.pick]} ♛`
  }
  return v.phase === 'pick' ? 'Picking' : 'Bonus'
}
function net(n: number) {
  return n > 0 ? `+${n}` : String(n)
}
function podium(index: number) {
  const card = document.createElement('div')
  card.style.setProperty('--team', colors[index])
  const avatar = document.createElement('canvas')
  avatar.className = 'ff-avatar'
  avatar.width = 96
  avatar.height = 96
  const name = document.createElement('b')
  const amount = document.createElement('strong')
  const state = document.createElement('span')
  state.className = 'ff-role'
  card.append(avatar, name, amount, state)
  function update(v: FortuneView, id: number) {
    const s = v.seats[index]
    const mine = s.id === id
    const npc = s.id < 0
    portrait(avatar, index, npc)
    name.textContent = mine ? `YOU · ${s.name}` : `${s.name} · ${npc ? 'NPC' : 'LIVE'}`
    amount.textContent = v.phase === 'result' ? net(s.net) : `◉ ${stake(s.bets)}`
    state.textContent = role(v, s)
    card.dataset.active = String(v.phase === 'result' ? s.net > 0 : mine)
  }
  return { card, update }
}
function cue(v: FortuneView, s: Guest) {
  const hit = wedges[v.wedge]
  if (v.phase === 'betting') {
    if (s.ready) {
      return 'Locked · Waiting for players'
    }
    return stake(s.bets) ? `Your bet · ${stake(s.bets)}` : 'Place your bets'
  }
  if (v.phase === 'spinning') {
    return 'Bets closed · Spinning'
  }
  if (v.phase === 'result') {
    const result = stake(s.bets) ? `Net ${net(s.net)}` : 'Watching'
    const rate = s.paid ? ` ${s.paid / s.bets[hit] - 1}×` : ''
    return `${names[hit]}${rate} · ${result}`
  }
  if (!s.bets[hit]) {
    return `${names[hit]} · Watching`
  }
  if (v.phase === 'pick') {
    return s.pick < 0 ? hints[hit] : 'Pick locked'
  }
  return `${names[hit]} · You’re in!`
}
function guidance(v: FortuneView, s: Guest) {
  if (v.phase === 'betting') {
    if (s.ready) {
      return 'Round starts when everyone locks or time runs out'
    }
    return v.remaining
      ? 'Tap spots to bet · Bets lock automatically at zero'
      : 'Choose a chip and tap any number or bonus · 100 max'
  }
  if (v.phase === 'spinning') {
    return 'Match the Lust Boost to multiply your profit'
  }
  if (v.phase === 'result') {
    return `Bet ${stake(s.bets)} · Returned ${s.paid} · Next round soon`
  }
  if (v.phase === 'bonus' && wedges[v.wedge] === 7 && s.pick >= 0) {
    return `Your crown · ${['Pink', 'Gold', 'Ice'][s.pick]}`
  }
  if (v.phase === 'pick') {
    return 'Bonus bettors choose now · Random pick at zero'
  }
  return ['Heads or tails?', 'One ball. Nine holes.', 'Cheeks of fortune!', 'Which crown takes the throne?'][
    wedges[v.wedge] - 4
  ]
}
function quip(v: FortuneView) {
  if (v.phase === 'result') {
    return 'Was it as quick for you as it was for me?'
  }
  if (v.phase === 'spinning') {
    return 'Round and round she fucking goes!'
  }
  if (v.phase !== 'betting') {
    return [
      'Heads I win. Tails you strip.',
      'My balls finally dropped!',
      'Slap an ass. Win some cash.',
      'All hail the kink!',
    ][wedges[v.wedge] - 4]
  }
  return [
    'My safe word is BANKRUPT.',
    'I’m Sir Loin. Grab my wheel, you filthy animals.',
    'Keep your hands where I can feel them.',
  ][v.round % 3]
}
function spotButton(i: number, bet: () => void) {
  const button = control(names[i], bet)
  button.style.setProperty('--paint', enamel[i])
  button.innerHTML = `<b>${i > 3 ? symbols[i] : ''} ${names[i]}</b><span>${hints[i]}</span><div></div>`
  const rail = button.querySelector('div') as HTMLDivElement
  const markers = colors.map((color) => {
    const chip = document.createElement('i')
    chip.style.background = color
    rail.append(chip)
    return chip
  })
  function update(v: FortuneView, locked: boolean) {
    button.disabled = locked
    button.classList.toggle('hit', v.phase !== 'betting' && v.phase !== 'spinning' && wedges[v.wedge] === i)
    for (const [j, s] of v.seats.entries()) {
      markers[j].hidden = !s.bets[i]
      markers[j].textContent = String(s.bets[i])
      markers[j].title = `${s.name} · ${s.bets[i]}`
    }
  }
  return { button, update }
}
function choices(send: (move: Move) => void) {
  const board = document.createElement('div')
  board.className = 'ff-picks'
  let stamp = ''
  function update(v: FortuneView, s: Guest) {
    const hit = wedges[v.wedge]
    board.hidden = !(v.phase === 'pick' || (v.phase === 'bonus' && hit === 6))
    if (board.hidden) {
      return
    }
    const key = `${v.round}/${v.phase}/${s.pick}`
    if (stamp === key) {
      return
    }
    stamp = key
    board.dataset.ride = String(hit === 7)
    const buttons = Array.from({ length: hit === 7 ? 3 : 12 }, (_, i) => {
      const label = hit === 7 ? ['Pink', 'Gold', 'Ice'][i] : `Booty ${i + 1}`
      const b = control(label, () => send({ pick: i }))
      b.disabled = !s.bets[hit] || s.pick >= 0 || v.phase !== 'pick'
      b.classList.toggle('picked', s.pick === i)
      if (hit === 7) {
        b.style.color = ['#ff69ca', '#ffe260', '#5bfaff'][i]
        b.textContent = `♛ ${label}`
      } else if (v.phase === 'bonus') {
        b.textContent = `${v.prizes[i]}×`
      } else {
        b.innerHTML = `<i></i>${i + 1}`
      }
      return b
    })
    board.replaceChildren(...buttons)
  }
  return { board, update }
}
function reels(d: HTMLDialogElement) {
  const boost = d.querySelector('.ff-boost') as HTMLElement
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const spot = document.createElement('b')
  const multiplier = document.createElement('b')
  boost.append('Lust Boost', spot, multiplier)
  return (v: FortuneView) => {
    const t = v.phase === 'spinning' && !reduce.matches ? spinTime - v.remaining : spinTime
    const n = t < 1650 ? Math.floor(t / 95) % names.length : v.hot
    const m = t < 2400 ? 2 + (Math.floor(t / 140) % 2) : v.boost
    const label = names[n] ?? '?'
    const power = v.hot < 0 ? '×?' : `×${m}`
    if (spot.textContent !== label) {
      spot.textContent = label
      spot.style.background = enamel[n] ?? '#310821'
    }
    if (multiplier.textContent !== power) {
      multiplier.textContent = power
    }
    boost.classList.toggle('match', v.phase !== 'spinning' && v.hot === wedges[v.wedge])
  }
}
function display(d: HTMLDialogElement) {
  const history = d.querySelector('.ff-history') as HTMLElement
  return (v: FortuneView) => {
    history.replaceChildren(
      'Last',
      ...Array.from({ length: 6 }, (_, i) => {
        const n = v.history[i]
        const b = document.createElement('b')
        b.style.background = enamel[n] ?? '#412349'
        b.textContent = symbols[n] ?? '–'
        b.title = names[n] ?? ''
        return b
      })
    )
  }
}
function betting(main: HTMLElement, send: (m: Move) => void) {
  const grid = document.createElement('div')
  grid.className = 'ff-grid'
  const wallet = document.createElement('div')
  wallet.className = 'ff-wallet'
  const cash = document.createElement('strong')
  let chip = 5
  const spots = names.map((_, i) => spotButton(i, () => send({ spot: i, chip })))
  grid.append(...spots.map((s) => s.button))
  const buttons = chips.map((n) =>
    control(String(n), () => {
      chip = n
      select()
    })
  )
  function select() {
    for (const [i, b] of buttons.entries()) {
      b.setAttribute('aria-pressed', String(chip === chips[i]))
    }
  }
  wallet.append(cash, ...buttons)
  const row = document.createElement('div')
  row.className = 'ff-row'
  const undo = control('Undo', () => send('undo'))
  const clear = control('Clear', () => send('clear'))
  const ready = control('Spin', () => send('ready'))
  ready.className = 'ff-gold'
  const refill = control('Free refill', () => send('refill'))
  row.append(undo, clear, ready, refill)
  main.append(grid, wallet, row)
  return (v: FortuneView, s: Guest, count: number) => {
    const total = stake(s.bets)
    const open = v.phase === 'betting'
    const left = open ? v.balance - total : v.balance
    const limit = Math.min(100 - total, left)
    cash.textContent = `Credits ◉ ${left}`
    if (chip > limit && limit > 0) {
      chip = 1
    }
    select()
    for (const [i, b] of buttons.entries()) {
      b.setAttribute('aria-label', `Chip ${chips[i]}`)
      b.disabled = !open || s.ready || chips[i] > limit
    }
    for (const spot of spots) {
      spot.update(v, !open || s.ready || limit < chip)
    }
    const active = open && !s.ready
    undo.disabled = !(active && total)
    clear.disabled = undo.disabled
    refill.hidden = !active || !!v.balance
    ready.hidden = !refill.hidden
    ready.disabled = !active || (!total && count === 1)
    ready.textContent = readyLabel(count, total, s, open)
    ready.setAttribute('aria-label', ready.textContent)
  }
}
function readyLabel(count: number, total: number, s: Guest, open: boolean) {
  if (!open || s.ready) {
    return 'Locked'
  }
  if (count === 1) {
    return 'Spin'
  }
  return total ? 'Lock bets' : 'Sit out'
}
export function controls(d: HTMLDialogElement, send: (m: FortuneAction) => void) {
  const main = d.querySelector('main') as HTMLElement
  const message = d.querySelector('h2') as HTMLElement
  const subtitle = d.querySelector('small') as HTMLElement
  const quote = d.querySelector('q') as HTMLElement
  const timer = d.querySelector('time') as HTMLElement
  const roster = d.querySelector('.ff-count') as HTMLElement
  const seats = [0, 1, 2].map(podium)
  d.querySelector('.ff-seats')?.append(...seats.map((s) => s.card))
  let round = 0
  let cached = ''
  const move = (m: Move) => send({ round, move: m })
  const picks = choices(move)
  main.append(picks.board)
  const updateBets = betting(main, move)
  const updateDisplay = display(d)
  const roll = reels(d)
  return (v: FortuneView, id: number, online: boolean) => {
    ;({ round } = v)
    roll(v)
    timer.textContent = v.remaining ? `${Math.ceil(v.remaining / 1000)}s` : ''
    const key = JSON.stringify([v.round, v.phase, v.seats, v.balance, id, online])
    if (cached === key) {
      return
    }
    cached = key
    const me = v.seats.find((s) => s.id === id)
    if (!me) {
      return
    }
    const humans = v.seats.filter((s) => s.id >= 0).length
    roster.textContent = online ? `${humans}/3 online · ${3 - humans} NPC` : 'Solo · 2 NPCs'
    d.dataset.phase = v.phase
    d.dataset.round = String(round)
    d.dataset.hit = String(wedges[v.wedge])
    message.textContent = cue(v, me)
    subtitle.textContent = guidance(v, me)
    quote.textContent = quip(v)
    for (const s of seats) {
      s.update(v, id)
    }
    updateDisplay(v)
    picks.update(v, me)
    updateBets(v, me, humans)
  }
}
