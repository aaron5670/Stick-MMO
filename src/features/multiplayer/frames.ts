import { shotLife } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Neighbour, Snapshot, StreetView } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import { historyMs, playback } from './playback.ts'

function between(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

function interpolate(row: Neighbour, next: Neighbour, t: number): Neighbour {
  const [x, y] = between([row[1], row[2]], [next[1], next[2]], t)
  const result: Neighbour = [...row]
  result[1] = x
  result[2] = y
  const [, , , , from] = row
  if (typeof from === 'number') {
    // Take the short arc across the left-facing seam at ±π.
    const delta = (next[4] ?? from) - from
    result[4] = from + Math.atan2(Math.sin(delta), Math.cos(delta)) * t
  }
  return result
}

// Merge every ordered delta before trimming history. The local player can
// reconcile against the newest state while neighbours share delayed playback.
export function streetFrames() {
  const frames: StreetView[] = []
  const clock = playback()
  const latest = () => frames.at(-1)
  function push({ changed, removed, shots: updates, ...state }: Snapshot, now: number) {
    const last = latest()
    if (last && last.tick >= state.tick) {
      return
    }
    clock.arrive(state.tick, now)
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
    // Several acknowledgements may arrive within one render frame. Replay
    // starts when this command took effect, not when it was first drawn.
    const ackTick = last && last.ack === state.ack ? last.ackTick : state.tick
    frames.push({ ...state, ackTick, nearby, shots: updates ? (shots ?? []).concat(updates) : shots })
    if (frames.length > 1 + historyMs / tickMs) {
      frames.shift()
    }
  }

  function sample(now: number): StreetView | undefined {
    if (!frames.length) {
      return
    }
    const { cursor, routineMs } = clock.sample(now)
    while (frames.length > 1 && frames[1].tick <= cursor) {
      frames.shift()
    }
    const [a, b] = frames
    if (!b || cursor <= a.tick) {
      return routineMs > a.tick * tickMs ? { ...a, routineMs } : a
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
    return { ...a, feet, reactions, witnesses, tick: cursor, routineMs, nearby }
  }
  return { push, sample, latest }
}
