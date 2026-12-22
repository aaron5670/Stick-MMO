import type { Seat, TableView } from '../../core/city/blackjack.ts'
import { natural, total } from '../../core/city/blackjack.ts'

// Seats arrive in play order, even when portrait mode rotates the local player to the front.
export function nextPlayer(v: TableView) {
  const remaining = v.seats.flatMap((s) => s.hands.filter((h) => !h.done).map(() => s.id))
  return remaining[1]
}

export function seatState(v: TableView, seat: Seat) {
  const { hands, id } = seat
  if (v.phase === 'bets') {
    return hands.length ? `BET ${hands[0].bet} ✓` : 'BETTING'
  }
  if (!hands.length) {
    return 'WATCHING'
  }
  if (v.turn === id) {
    return hands.length > 1 ? `HAND ${hands.findIndex((h) => !h.done) + 1}` : 'PLAYING'
  }
  if (hands.some((h) => h.autoStand)) {
    return 'AUTO-STAND'
  }
  if (v.phase === 'deal' || v.phase === 'result') {
    return `BET ${hands.reduce((sum, h) => sum + h.bet, 0)}`
  }
  if (hands.length === 1 && natural(hands[0].cards)) {
    return 'BLACKJACK'
  }
  if (v.phase === 'play' && hands.some((h) => !h.done)) {
    return nextPlayer(v) === id ? 'UP NEXT' : 'WAITING'
  }
  return hands.every((h) => total(h.cards) > 21) ? 'BUST' : 'DONE'
}
