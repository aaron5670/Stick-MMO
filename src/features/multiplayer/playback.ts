import { tickMs } from '../../core/protocol.ts'

export const historyMs = 1000
const routineLeadMs = 3 * tickMs

// All times here are milliseconds. Only differences between local arrival
// times matter. The server and browser clocks don't need a common origin.
export function playback() {
  let received: number | undefined
  let anchor = 0
  let previous: number | undefined
  let newest = 0
  let jitter = 0
  let cursor = 0
  let routineMs = 0

  function arrive(tick: number, now: number) {
    const time = tick * tickMs
    if (received === undefined) {
      anchor = now
      cursor = time - 2 * tickMs
      routineMs = cursor
    } else {
      const interval = time - newest
      const variation = Math.abs(now - received - interval)
      jitter += (Math.min(variation, 2 * tickMs) - jitter) / 8
      // An early packet can improve the clock estimate immediately. Filter
      // late arrivals so one delayed packet doesn't shift the whole street.
      const expected = anchor + interval
      anchor = Math.min(now, expected + (now - expected) / 8)
    }
    received = now
    newest = time
  }

  function sample(now: number) {
    // Keep two ticks in reserve, rising to three on uneven connections.
    const delay = 2 * tickMs + Math.min(tickMs, Math.max(0, jitter - 5) * 3)
    const target = newest - delay + (now - anchor)
    const elapsed = previous === undefined ? Number.POSITIVE_INFINITY : Math.max(0, now - previous)
    previous = now
    if (elapsed >= 500 || newest - cursor > historyMs) {
      // Rejoin a recent pair after backgrounding instead of replaying old streets.
      cursor = Math.min(newest, Math.max(cursor, target))
      routineMs = Math.max(routineMs, cursor, Math.min(newest + routineLeadMs, target))
    } else {
      // Correct drift over several frames. A burst never forces a multi-tick step.
      const error = target - (cursor + elapsed)
      const speed = 1 + Math.max(-0.08, Math.min(0.12, error / 400))
      const dt = Math.min(80, elapsed)
      const step = dt * speed
      // Known patrol routes can outlive the last sample briefly. Let the
      // confirmed clock catch up without ever rewinding those pedestrians.
      const walk = routineMs > cursor ? dt * 0.95 : step
      cursor = Math.min(newest, cursor + step)
      routineMs = Math.max(cursor, Math.min(newest + routineLeadMs, routineMs + walk))
    }
    return { cursor: cursor / tickMs, routineMs }
  }
  return { arrive, sample }
}
