import { shotLife } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Neighbour, Snapshot, StreetView } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'

function between(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

function interpolate(row: Neighbour, next: Neighbour, t: number): Neighbour {
  const [x, y] = between([row[1], row[2]], [next[1], next[2]], t)
  const result: Neighbour = [row[0], x, y, row[3]]
  const [, , , , from] = row
  if (from !== undefined) {
    // Take the short arc across the left-facing seam at ±π.
    const delta = (next[4] ?? from) - from
    result.push(from + Math.atan2(Math.sin(delta), Math.cos(delta)) * t)
  }
  return result
}

// Play one tick behind the stream. Advance on the render clock, even when
// packets arrive in bursts. Hold the last verified position on a stalled socket.
export function streetFrames() {
  const frames: StreetView[] = []
  let previous = 0
  let cursor = 0
  function push({ changed, removed, shots: updates, ...state }: Snapshot) {
    const last = frames.at(-1)
    if (last && last.tick >= state.tick) {
      return
    }
    const nearby = new Map(last?.nearby)
    for (const id of removed) {
      nearby.delete(id)
    }
    for (const row of changed) {
      nearby.set(row[0], row)
    }
    // Keep short overlapping tails locally. A missing initial list means an
    // older server that cannot handle single shots.
    const shots = last?.shots?.filter(
      ([id, shot]) =>
        state.tick * tickMs - shot.at < shotLife(shot) &&
        (id < 0 || (id === state.id ? !state.riding : nearby.get(id)?.[3] === false))
    )
    frames.push({ ...state, nearby, shots: updates ? (shots ?? []).concat(updates) : shots })
    if (frames.length > 6) {
      frames.shift()
    }
  }

  function sample(now: number): StreetView | undefined {
    const last = frames.at(-1)
    if (!last) {
      return
    }
    const elapsed = (now - previous) / tickMs
    previous = now
    cursor = Math.max(last.tick - 2, Math.min(last.tick, cursor + elapsed))
    while (frames.length > 1 && frames[1].tick <= cursor) {
      frames.shift()
    }
    const [a, b] = frames
    if (!b || cursor <= a.tick) {
      return a
    }
    const t = (cursor - a.tick) / (b.tick - a.tick)
    const nearby = new Map<number, Neighbour>()
    for (const [id, row] of a.nearby) {
      const next = b.nearby.get(id)
      if (!next || row === next || row[3] !== next[3]) {
        nearby.set(id, row)
      } else {
        nearby.set(id, interpolate(row, next, t))
      }
    }
    const feet = a.riding === b.riding && a.hp !== 0 ? between(a.feet, b.feet, t) : a.feet
    const reactions = a.reactions?.map((row) => {
      if (!row.feet) {
        return row
      }
      const next = b.reactions?.find((other) => other.id === row.id)
      return next?.feet ? { ...row, feet: between(row.feet, next.feet, t) } : row
    })
    const witnesses = a.witnesses?.map((row) => {
      const next = b.witnesses?.find((other) => other.id === row.id)
      return next?.feet && row.feet ? { ...row, feet: between(row.feet, next.feet, t) } : row
    })
    return { ...a, feet, reactions, witnesses, tick: cursor, nearby }
  }
  return { push, sample }
}
