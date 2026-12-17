import type { Point } from './rift-city.ts'
import {
  avenue,
  boardwalk,
  bollards,
  bounds,
  buildings,
  eastEdge,
  fountain,
  islands,
  props,
  westEdge,
} from './rift-city.ts'

// World pixels occupied by the planted feet, independent of stride, shadows or selection ring.
const footX = 7
const footY = 3
export const footprint = { width: 2 * footX, height: 2 * footY }
export function overlap(a: Point, b: Point) {
  return Math.abs(a[0] - b[0]) < footprint.width && Math.abs(a[1] - b[1]) < footprint.height
}

// Offsets from the ground anchor. Branches, lamp tops and awnings can overhang the pavement.
const bases: Record<keyof typeof props, readonly [left: number, top: number, right: number, bottom: number]> =
  {
    stall: [-37, -10, 31, 1],
    lamp: [-8, -4, 8, 1],
    bench: [-21, -7, 26, 3],
    flowers: [-25, -8, 20, 1],
    tree: [-5, -4, 5, 1],
    tower: [-27, -12, 27, 1],
  }

export function groundMask({ width, height }: typeof bounds, scale = 1) {
  const padX = Math.round(footX * scale)
  const padY = Math.round(footY * scale)
  const cells = new Uint8Array(width * height)
  function rect(value: number, x1: number, y1: number, x2: number, y2: number) {
    for (let y = Math.max(1, y1); y <= Math.min(height - 2, y2); y += 1) {
      cells.fill(value, y * width + Math.max(1, x1), y * width + Math.min(width - 1, x2 + 1))
    }
  }
  function block(x1: number, y1: number, x2: number, y2: number) {
    rect(0, x1 - padX, y1 - padY, x2 + padX, y2 + padY)
  }
  return { cells, rect, block }
}

export function cityMask() {
  const { cells, rect, block } = groundMask(bounds)
  // Inset cliff edges by the feet. Extend the deck openings into both pavements.
  for (const [x, w, top, bottom] of islands) {
    rect(1, x + 16 + footX, top + 18 + footY, x + w - 16 - footX, bottom - 22 - footY)
  }
  rect(1, westEdge - 16 - footX, avenue - 33 + footY, eastEdge + 16 + footX, avenue + 33 - footY)
  rect(1, westEdge - 16 - footX, boardwalk - 17 + footY, eastEdge + 16 + footX, boardwalk + 17 - footY)
  for (const [, x, y, w, h] of buildings) {
    block(x, y - h, x + w, y)
  }
  for (const [kind, points] of Object.entries(props)) {
    const [l, t, r, b] = bases[kind as keyof typeof props]
    for (const [x, y] of points) {
      block(x + l, y + t, x + r, y + b)
    }
  }
  for (const [x, y] of bollards) {
    block(x, y - 2, x + 4, y + 2)
  }
  block(1740, 379, 1756, 454)
  block(523, 1088, 527, 1094)
  for (const x of [595, 674]) {
    block(x - 8, 949, x + 8, 956)
  }
  // The fountain rim projects as an ellipse. Dilate each occupied row by the foot rectangle.
  const [cx, cy] = fountain
  for (let dy = -34; dy <= 34; dy += 1) {
    const reach = Math.floor(76 * Math.sqrt(1 - (dy / 34) ** 2))
    block(cx - reach, cy + dy - 6, cx + reach, cy + dy + 2)
  }
  return cells
}

export function makeWalkable(size: { width: number; height: number }, cells: Uint8Array) {
  return ([x, y]: Point) => {
    const col = Math.round(x)
    const row = Math.round(y)
    return (
      col >= 0 && col < size.width && row >= 0 && row < size.height && cells[row * size.width + col] === 1
    )
  }
}
