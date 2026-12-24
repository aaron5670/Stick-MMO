import { bridges, buildings, canal, islands, palms, ropes, wheel } from './districts.ts'
import type { Point } from './rift-city.ts'
import { bollards, bounds, fountain, props } from './rift-city.ts'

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

function land({ rect, block }: ReturnType<typeof groundMask>) {
  for (const [left, top, right, bottom, bevel] of islands) {
    for (let y = top + footY; y <= bottom - footY; y += 1) {
      const inset = footX + Math.max(0, bevel + footY - Math.min(y - top, bottom - y))
      rect(1, left + inset, y, right - inset, y)
    }
  }
  block(...canal)
  // Extend along the direction of travel so the whole footprint can pass a threshold.
  for (const [, x, y, endX, endY, r] of bridges) {
    if (y === endY) {
      rect(1, x - footX, y - r + footY, endX + footX, y + r - footY)
    } else {
      rect(1, x - r + footX, y - footY, x + r - footX, endY + footY)
    }
  }
}

export function cityMask() {
  const mask = groundMask(bounds)
  land(mask)
  const { cells, block } = mask
  for (const [key, x, y, w, h] of buildings) {
    if (key === 'gate') {
      block(x, y - 20, x + 66, y)
      block(x + w - 66, y - 20, x + w, y)
    } else if (key === 'pool') {
      basin([x + w / 2, y - 54], w / 2, 54)
    } else {
      block(x, y - h, x + w, y)
    }
  }
  for (const [x, y, span] of ropes) {
    block(Math.min(x, x + span) - 5, y - 2, Math.max(x, x + span) + 5, y + 2)
  }
  for (const [x, y] of palms) {
    block(x - 18, y - 16, x + 18, y)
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
  block(523, 2378, 527, 2384)
  // Dilate the curved water edges by the foot rectangle.
  function basin([cx, cy]: Point, rx: number, ry: number) {
    for (let dy = -ry; dy <= ry; dy += 1) {
      const reach = Math.floor(rx * Math.sqrt(1 - (dy / ry) ** 2))
      block(Math.floor(cx - reach), cy + dy, Math.ceil(cx + reach), cy + dy)
    }
  }
  for (const [cx, cy] of [fountain, wheel]) {
    for (let dy = -34; dy <= 34; dy += 1) {
      const reach = Math.floor(76 * Math.sqrt(1 - (dy / 34) ** 2))
      block(cx - reach, cy + dy - 6, cx + reach, cy + dy + 2)
    }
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
