// One centre line. Each stop on each physical strip is equally likely.
// 0 = IOU, 1 = plunger, 2 = pig, 3 = golden toilet, 4 = seven.
export const strips = [
  [4, 0, 1, 2, 0, 3, 1, 0, 2, 1, 0, 3, 2, 0, 1, 0],
  [4, 2, 0, 1, 3, 0, 1, 0, 2, 0, 1, 3, 0, 2, 0, 1],
  [4, 1, 0, 3, 2, 0, 1, 0, 2, 3, 0, 1, 0, 2, 1, 0],
]
export const prizes = [6, 12, 25, 60, 250]
export const bets = [1, 2, 5, 10, 25]
export const initial = { balance: 100, bet: 1, stops: [0, 1, 3] }
export type Wallet = typeof initial

export function restore(raw: string | null): Wallet {
  try {
    const value = JSON.parse(raw ?? 'null')
    if (
      Number.isSafeInteger(value?.balance) &&
      value.balance >= 0 &&
      value.balance <= Number.MAX_SAFE_INTEGER - 6250 &&
      bets.includes(value.bet) &&
      Array.isArray(value.stops) &&
      value.stops.length === 3 &&
      value.stops.every((stop: number) => Number.isInteger(stop) && stop >= 0 && stop < 16)
    ) {
      return value
    }
  } catch {
    return initial
  }
  return initial
}

export function spin(wallet: Wallet, random: Uint8Array) {
  const { balance, bet } = wallet
  if (balance < bet || !bets.includes(bet)) {
    return
  }
  const stops = strips.map((strip, i) => random[i] % strip.length)
  const [a, b, c] = stops.map((stop, i) => strips[i][stop])
  const payout = a === b && b === c ? prizes[a] * bet : 0
  const next = { balance: balance - bet + payout, bet, stops }
  return { next, payout, near: !payout && a === b, jackpot: payout > 0 && a === 4 }
}
