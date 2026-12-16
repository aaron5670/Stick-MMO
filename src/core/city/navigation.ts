import { makeWalkable } from './collision.ts'
import type { Point } from './rift-city.ts'

export function distance(a: Point, b: Point) {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}

export function createNavigation(size: { width: number; height: number }, mask: Uint8Array) {
  const stride = size.width
  let queue: Int32Array
  // Store a direction per cell instead of a full predecessor index.
  let previous: Int8Array
  const offsets = [-1, 1, -stride, stride]
  const reverse = [1, 0, 3, 2]
  const open = makeWalkable(size, mask)
  function index([x, y]: Point) {
    return Math.round(y) * stride + Math.round(x)
  }
  function point(id: number): Point {
    return [id % stride, Math.floor(id / stride)]
  }

  // Snap near misses on touch screens, but never send a tap in the sky across town.
  function nearest(p: Point, radius: number): Point | undefined {
    if (open(p)) {
      return p
    }
    let best: Point | undefined
    let min = radius
    const x = Math.round(p[0])
    const y = Math.round(p[1])
    for (let dx = -Math.floor(radius); dx <= radius; dx += 1) {
      for (let dy = -Math.floor(radius); dy <= radius; dy += 1) {
        const sample: Point = [x + dx, y + dy]
        const d = distance(p, sample)
        if (d <= min && open(sample)) {
          best = sample
          min = d
        }
      }
    }
    return best
  }

  function crossing(cell: number, end: number, origin: number, delta: number) {
    if (cell === end) {
      return Number.POSITIVE_INFINITY
    }
    return (cell + Math.sign(delta) / 2 - origin) / delta
  }

  // Traverse cell boundaries exactly. At a corner both side cells must be clear,
  // otherwise interpolation (or cancelling a walk there) can place feet in a wall.
  function clear(a: Point, b: Point) {
    if (!(open(a) && open(b))) {
      return false
    }
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const sx = Math.sign(dx)
    const sy = Math.sign(dy)
    let x = Math.round(a[0])
    let y = Math.round(a[1])
    const endX = Math.round(b[0])
    const endY = Math.round(b[1])
    while (x !== endX || y !== endY) {
      const crossX = crossing(x, endX, a[0], dx)
      const crossY = crossing(y, endY, a[1], dy)
      if (crossX === crossY && !(mask[y * stride + x + sx] && mask[(y + sy) * stride + x])) {
        return false
      }
      x += Number(crossX <= crossY) * sx
      y += Number(crossY <= crossX) * sy
      if (!mask[y * stride + x]) {
        return false
      }
    }
    return true
  }

  // Walk the shortest connected chain back from the target. Remove grid turns
  // only when the entire replacement segment still lies on the pavement.
  function unwind(start: number, from: Point, to: Point) {
    const chain = [to]
    for (let cell = index(to); cell !== start; cell += offsets[previous[cell]]) {
      chain.push(point(cell))
    }
    chain.push(point(start))
    const result: Point[] = []
    let current = from
    let limit = chain.length - 1
    while (limit >= 0) {
      let next = Math.max(0, limit - 256)
      while (next < limit && !clear(current, chain[next])) {
        next += 1
      }
      current = chain[next]
      result.push(current)
      limit = next - 1
    }
    return result
  }

  function route(from: Point, to: Point): Point[] {
    if (!(open(from) && open(to))) {
      return []
    }
    if (clear(from, to)) {
      return [to]
    }
    const start = index(from)
    const goal = index(to)
    // Allocate once per shared mask, only on the first obstructed route.
    queue ??= new Int32Array(mask.length)
    previous ??= new Int8Array(mask.length)
    previous.fill(-1)
    previous[start] = 0
    queue[0] = start
    let tail = 1
    for (let head = 0; head < tail; head += 1) {
      const cell = queue[head]
      if (cell === goal) {
        return unwind(start, from, to)
      }
      for (let i = 0; i < offsets.length; i += 1) {
        const next = cell + offsets[i]
        if (mask[next] && previous[next] === -1) {
          previous[next] = reverse[i]
          queue[tail] = next
          tail += 1
        }
      }
    }
    return []
  }
  return { open, nearest, route, clear }
}
