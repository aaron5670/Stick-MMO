import type { Play, Seat, TableView } from '../../core/city/blackjack.ts'
import { canSplit, natural, tables, total } from '../../core/city/blackjack.ts'
import { profit } from './felt.ts'
import { token } from './stage.ts'

function result(me: Seat, bust: boolean) {
  const net = profit(me)
  if (net === 0) {
    return me.hands.length === 1 ? 'Push · Bet returned' : 'Break even'
  }
  const win = me.hands.length === 1 && natural(me.hands[0].cards) ? 'Blackjack' : 'You win'
  const loss = bust ? 'Bust' : 'House wins'
  return net > 0 ? `${win} +${net}` : `${loss} ${net}`
}

function status(v: TableView, me: Seat) {
  const [hand] = me.hands
  if (v.phase === 'bets') {
    if (hand) {
      return 'Bet locked · Waiting for bets'
    }
    return v.balance < tables[v.tier].stakes[0] ? 'Flat broke?' : 'Choose your bet'
  }
  if (!hand) {
    return 'You’re in next round'
  }
  if (v.phase === 'deal') {
    return 'Dealing…'
  }
  const bust = me.hands.every((h) => total(h.cards) > 21)
  if (v.phase === 'result') {
    return result(me, bust)
  }
  if (v.phase === 'dealer') {
    return 'Dealer plays'
  }
  if (v.turn === me.id) {
    const index = me.hands.findIndex((h) => !h.done)
    return `${me.hands.length === 1 ? 'Your turn' : `Hand ${index + 1}`}  ·  ${total(me.hands[index].cards)}`
  }
  const who = v.seats.find((s) => s.id === v.turn)
  return `${bust ? 'Bust · ' : ''}Seat ${(who?.chair ?? 0) + 1} plays`
}

function summary(v: TableView, me: Seat) {
  if (v.phase === 'bets') {
    return 'Cards fly when everyone bets or the timer runs out'
  }
  if (!me.hands.length) {
    return 'Watch this hand · Bets reopen after payouts'
  }
  if (v.phase === 'deal') {
    return 'Beat the dealer without going over 21'
  }
  if (v.phase === 'result') {
    return `Dealer ${total(v.dealer)}  ·  You ${me.hands.map((h) => total(h.cards)).join(' / ')}  ·  Next hand soon`
  }
  if (v.phase === 'dealer') {
    return 'Dealer draws to 17'
  }
  const other = v.seats.find((s) => s.id === v.turn)
  return `P${v.turn} is playing  ·  Bet ${other?.hands.reduce((sum, h) => sum + h.bet, 0)}`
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
  message.setAttribute('role', 'status')
  const clock = document.createElement('small')
  const hint = document.createElement('div')
  hint.className = 'bj-hint'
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
  rail.append(cash, message, clock, buttons, hint)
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
      v.seats.length,
      me.chair,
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
    clock.textContent = v.seconds ? `${v.seconds}s` : `${v.seats.length} / 3 seated`
    showActions(v, me)
    dialog.dataset.phase = v.phase
    dialog.dataset.seat = String(me.chair + 1)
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
    hint.textContent = summary(v, me)
  }
  return { update, exit }
}
