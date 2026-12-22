import type { Play, Seat, TableView } from '../../core/city/blackjack.ts'
import { betSeconds, canSplit, natural, tables, total, turnSeconds } from '../../core/city/blackjack.ts'
import { profit } from './felt.ts'
import { token } from './stage.ts'
import { nextPlayer } from './turns.ts'

function result(me: Seat) {
  const net = profit(me)
  if (net === 0) {
    return me.hands.length === 1 ? 'Push · Bet returned' : 'Break even'
  }
  const win = me.hands.length === 1 && natural(me.hands[0].cards) ? 'Blackjack' : 'You win'
  const loss = me.hands.every((h) => total(h.cards) > 21) ? 'Bust' : 'House wins'
  return net > 0 ? `${win} +${net}` : `${loss} ${net}`
}

function status(v: TableView, me: Seat) {
  const [hand] = me.hands
  if (v.phase === 'bets') {
    if (hand) {
      return `Bet locked · ${hand.bet}`
    }
    return v.balance < tables[v.tier].stakes[0] ? 'Flat broke?' : 'Choose your bet'
  }
  if (v.phase === 'deal') {
    return 'Dealing…'
  }
  if (v.phase === 'result') {
    return hand ? result(me) : 'Round over'
  }
  if (v.phase === 'dealer') {
    return 'Dealer plays'
  }
  if (v.turn !== me.id) {
    return `P${v.turn}’s turn`
  }
  const index = me.hands.findIndex((h) => !h.done)
  return `Your turn · ${total(me.hands[index].cards)}`
}

function summary(v: TableView, me: Seat) {
  if (v.phase === 'bets') {
    const pending = v.seats.filter((s) => !s.hands.length).map((s) => `P${s.id}`)
    return `Waiting for ${pending.join(' & ')} to bet`
  }
  if (!me.hands.length) {
    return 'Watching this hand · You can bet next round'
  }
  if (v.phase === 'deal') {
    return 'Beat the dealer without going over 21'
  }
  if (v.phase === 'result') {
    const timedOut = me.hands.some((h) => h.autoStand)
    const totals = me.hands.map((h) => total(h.cards)).join(' / ')
    return `${timedOut ? 'Auto-stand · ' : ''}Dealer ${total(v.dealer)}  ·  You ${totals}`
  }
  if (v.phase === 'dealer') {
    return 'Dealer draws to 17'
  }
  const next = nextPlayer(v)
  if (next === me.id) {
    return 'You’re next · Get ready!'
  }
  const who = next === v.turn ? `P${next}’s second hand` : `P${next}`
  const order = next === undefined ? 'Dealer next' : `Next up · ${who}`
  if (me.hands.some((h) => h.autoStand) && me.hands.every((h) => h.done)) {
    return `Time up · You stood · ${order}`
  }
  const waiting = me.hands.some((h) => !h.done) ? 'Waiting your turn' : 'Your hand is done'
  return `${waiting} · ${order}`
}

function button(label: string, action: () => void) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.onclick = action
  return b
}

export function controls(dialog: HTMLDialogElement, send: (play: Play) => void) {
  let tier = -1
  let { stakes } = tables[0]
  let selected = 10
  let confirmUntil = 0
  let risk = false
  const exit = button('Leave table', () => {
    if (risk && performance.now() >= confirmUntil) {
      confirmUntil = performance.now() + 3000
    } else {
      send('leave')
      confirmUntil = 0
    }
  })
  exit.className = 'bj-exit'
  const rail = document.createElement('footer')
  const cash = document.createElement('strong')
  const coin = document.createElement('canvas')
  coin.width = 56
  coin.height = 56
  const ctx = coin.getContext('2d')
  const balance = document.createElement('b')
  cash.append(coin, balance)
  const message = document.createElement('div')
  message.className = 'bj-status'
  message.setAttribute('role', 'status')
  const clock = document.createElement('small')
  const countdown = document.createElement('b')
  const caption = document.createElement('span')
  clock.append(caption, countdown)
  const meter = document.createElement('div')
  meter.className = 'bj-meter'
  const hint = document.createElement('div')
  hint.className = 'bj-hint'
  hint.setAttribute('role', 'status')
  const buttons = document.createElement('div')
  buttons.className = 'bj-actions'
  const chips = stakes.map((n, i) => {
    const chip = button(String(n), () => {
      selected = stakes[i]
    })
    chip.className = 'bj-chip'
    return chip
  })
  const deal = button('Deal', () => send(selected))
  const refill = button('Bailout +100', () => send('refill'))
  const hit = button('Hit', () => send('hit'))
  const stand = button('Stand', () => send('stand'))
  const double = button('Double', () => send('double'))
  const split = button('Split', () => send('split'))
  hit.className = 'bj-primary'
  deal.className = 'bj-primary'
  const actions = [hit, stand, double, split]
  buttons.append(...chips, deal, refill, ...actions)
  rail.append(meter, cash, message, clock, buttons, hint)
  dialog.append(exit, rail)
  let last = ''
  function changeTable(index: number) {
    tier = index
    ;({ stakes } = tables[tier])
    ;[, selected] = stakes
    dialog.dataset.tier = String(tier)
    refill.textContent = `Bailout +${tables[tier].credit}`
    for (const [i, chip] of chips.entries()) {
      chip.textContent = String(stakes[i])
      chip.setAttribute('aria-label', `Bet ${stakes[i]}`)
    }
    last = ''
  }
  function update(v: TableView, me: Seat, t: number) {
    if (tier !== v.tier) {
      changeTable(v.tier)
    }
    risk = !!me.hands.length && v.phase !== 'bets' && v.phase !== 'result'
    const warning = risk && performance.now() < confirmUntil
    if (ctx) {
      ctx.clearRect(0, 0, 56, 56)
      token(ctx, 28, 28, 1, t)
    }
    const key = [
      v.phase,
      v.round,
      v.step,
      v.turn,
      v.seconds,
      v.balance,
      v.seats.map((s) => [s.id, s.hands.length]),
      me.id,
      selected,
      warning,
    ].join('/')
    if (last === key) {
      return
    }
    last = key
    exit.textContent = warning ? 'Forfeit bet?' : 'Leave table'
    balance.textContent = String(v.balance)
    cash.setAttribute('aria-label', `${v.balance} credits`)
    const label = status(v, me)
    if (message.textContent !== label) {
      message.textContent = label
    }
    showClock(v)
    dialog.classList.toggle('bj-turn', v.turn === me.id)
    showActions(v, me)
    dialog.dataset.phase = v.phase
    dialog.dataset.seat = String(me.chair + 1)
  }
  function showClock(v: TableView) {
    const playing = v.phase === 'play'
    const betting = v.phase === 'bets' && v.seconds > 0
    const timed = playing || betting
    const duration = playing ? turnSeconds : betSeconds
    meter.hidden = !timed
    meter.classList.toggle('bj-draining', timed && v.seconds < duration)
    meter.style.transform = `scaleX(${Math.min(1, v.seconds / duration)})`
    rail.classList.toggle('bj-urgent', timed && v.seconds <= 5)
    const action = playing ? 'Auto-stand' : 'Deal in'
    caption.textContent = timed ? action : 'Seated'
    countdown.textContent = timed ? `${v.seconds}s` : `${v.seats.length} / 3`
  }
  function showActions(v: TableView, me: Seat) {
    const bets = v.phase === 'bets' && !me.hands.length
    const broke = v.balance < stakes[0]
    if (bets && v.balance < selected) {
      ;[selected] = stakes
    }
    for (const [i, chip] of chips.entries()) {
      chip.hidden = !bets || broke
      chip.disabled = v.balance < stakes[i]
      chip.setAttribute('aria-pressed', String(stakes[i] === selected))
    }
    deal.hidden = !bets || broke
    deal.textContent = `Deal · ${selected}`
    refill.hidden = !(bets && broke)
    const hand = me.hands.find((h) => !h.done)
    const turn = v.turn === me.id
    for (const b of actions) {
      b.hidden = !turn
    }
    double.hidden = !(turn && hand?.cards.length === 2)
    double.disabled = v.balance < (hand?.bet ?? 0)
    split.hidden = !(turn && hand && canSplit(me, hand))
    split.disabled = double.disabled
    buttons.hidden = !(turn || bets)
    hint.hidden = !buttons.hidden
    if (!hint.hidden) {
      const detail = summary(v, me)
      if (hint.textContent !== detail) {
        hint.textContent = detail
      }
    }
  }
  return { update, exit }
}
