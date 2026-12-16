import { overlap } from '../../core/city/collision.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Travel } from '../../core/city/travel.ts'
import { createTravel } from '../../core/city/travel.ts'
import type { StreetView } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'

interface Steering {
  at: number
  axis: Point
  seq: number
  tick?: number
}

const horizon = 250
const idle: Point = [0, 0]

// Keep simulation and visual correction separate. Never feed an eased position
// back into collision checks or the next replay.
export function movementPrediction(nav: Travel['nav']) {
  const history: Steering[] = []
  const neighbours: Point[] = []
  const available = (p: Point) => neighbours.every((other) => !overlap(p, other))
  const simulated = createTravel(nav, undefined, available)
  let lastTick = -1
  let received = 0
  let previous = 0
  let offset: Point = idle

  function reset() {
    lastTick = -1
    history.length = 0
    offset = idle
  }

  function acknowledge(latest: StreetView) {
    const [old] = history
    while (history.length > 1 && history[1].seq <= latest.ack) {
      history.shift()
    }
    const [current] = history
    if (current?.seq !== latest.ack || current.tick !== undefined) {
      return
    }
    current.tick = latest.ackTick ?? latest.tick
    // A held direction is refreshed every 200 ms. Ease out differences in
    // refresh timing so the player doesn't accelerate at each acknowledgement.
    if (
      old !== current &&
      old.tick !== undefined &&
      old.axis[0] === current.axis[0] &&
      old.axis[1] === current.axis[1]
    ) {
      const expected = old.at + (current.tick - old.tick) * tickMs
      current.at = expected + (current.at - expected) / 8
    }
  }

  function replay(latest: StreetView, now: number) {
    neighbours.length = 0
    for (const [, x, y, riding] of latest.nearby.values()) {
      if (!riding) {
        neighbours.push([x, y])
      }
    }
    simulated.sync(latest.feet, 0, false, false)
    // The room consumes the latest command each tick and keeps its direction
    // between refreshes. The acknowledgement already includes one full step.
    acknowledge(latest)
    let from = now - horizon
    for (const [i, command] of history.entries()) {
      if (command.tick === undefined) {
        from = Math.max(from, command.at)
      } else {
        from = Math.max(from, command.at + (latest.tick - command.tick + 1) * tickMs)
      }
      const end = history[i + 1]?.at ?? now
      if (end > from) {
        simulated.advance((end - from) / 1000, command.axis)
      }
    }
  }

  function display(elapsed: number) {
    const { feet } = simulated
    const error = Math.hypot(...offset)
    if (error < 0.1) {
      offset = idle
      return feet
    }
    // Ease small corrections over 70 ms. Cap larger ones at 60 world pixels/s.
    const decay = Math.max(Math.exp(-elapsed / 70), 1 - (elapsed * 0.06) / error)
    const dx = offset[0] * decay
    const dy = offset[1] * decay
    const point: Point = [feet[0] + dx, feet[1] + dy]
    if (!(nav.clear(feet, point) && available(point))) {
      offset = idle
      return feet
    }
    offset = [dx, dy]
    return point
  }

  function sample(latest: StreetView, now: number, axis: Point, seq: number) {
    const gap = (latest.tick - lastTick) * tickMs
    if (gap < 0 || gap > 1000 || (gap > 0 && now - previous > 500)) {
      reset()
    }
    const elapsed = lastTick < 0 ? 0 : Math.min(tickMs, now - previous)
    if (seq && history.at(-1)?.seq !== seq) {
      history.push({ at: now - elapsed, axis, seq })
      while (history.length > 1 && history[1].at <= now - horizon) {
        history.shift()
      }
    }
    const step = Math.min(elapsed, received + horizon - previous)
    if (step > 0) {
      simulated.advance(step / 1000, axis)
    }
    if (latest.tick !== lastTick) {
      const before = simulated.feet
      replay(latest, now)
      if (lastTick >= 0) {
        offset = [offset[0] + before[0] - simulated.feet[0], offset[1] + before[1] - simulated.feet[1]]
      }
      lastTick = latest.tick
      received = now
    }
    previous = now
    return display(elapsed)
  }
  return { sample, reset }
}
