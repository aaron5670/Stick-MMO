import type { Scores } from '../src/core/protocol.ts'

export function roomScores() {
  const points = new Map<number, number>()
  let rows: Scores | undefined
  let leader: number | undefined

  function set(id: number, value: number) {
    points.set(id, value)
    rows = undefined
  }

  return {
    join(id: number) {
      set(id, 0)
    },
    leave(id: number) {
      points.delete(id)
      rows = undefined
    },
    npcKill(id: number) {
      set(id, (points.get(id) ?? 0) + 1)
    },
    settle(deaths: Map<number, number>) {
      // A player defeated in this tick cannot carry winnings into the next life.
      for (const [victim, killer] of deaths) {
        const bounty = points.get(victim)
        if (!bounty) {
          continue
        }
        set(victim, 0)
        if (points.has(killer) && !deaths.has(killer)) {
          set(killer, (points.get(killer) ?? 0) + bounty)
        }
      }
    },
    get leader() {
      if (!rows) {
        this.snapshot()
      }
      return leader
    },
    snapshot() {
      if (!rows) {
        rows = Array.from(points)
        // Room IDs increase in join order, so the first maximum wins a tie.
        leader = undefined
        let best = 0
        for (const [id, score] of rows) {
          if (score > best) {
            best = score
            leader = id
          }
        }
      }
      return rows
    },
  }
}
