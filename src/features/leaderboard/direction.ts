import { bearing } from '../../core/city/bearing.ts'
import type { StreetFrame } from '../../core/protocol.ts'

interface Bounds {
  bottom: number
  left: number
  right: number
  top: number
}

export function crownDirection(leader: number | undefined, view: StreetFrame, bounds: Bounds) {
  if (leader === undefined || leader === view.id) {
    return
  }
  const other = view.nearby.get(leader)
  if (!other) {
    return view.distantLeader?.[0] === leader ? view.distantLeader[1] : undefined
  }
  // Wait until the body clears the edge. For a diagonal, use the larger gap.
  const [, x, y] = other
  const dx = Math.min(0, x + 8 - bounds.left) + Math.max(0, x - 8 - bounds.right)
  const dy = Math.min(0, y - bounds.top) + Math.max(0, y - 37 - bounds.bottom)
  return dx || dy ? bearing(dx, dy) : undefined
}
