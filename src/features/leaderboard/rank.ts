import type { Scores } from '../../core/protocol.ts'

export function standings(scores: Scores) {
  let rank = 0
  return [...scores]
    .sort(([a, x], [b, y]) => y - x || a - b)
    .map(([id, points], index, rows) => {
      if (rows[index - 1]?.[1] !== points) {
        rank = index + 1
      }
      return { id, points, rank }
    })
}
