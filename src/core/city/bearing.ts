export type Bearing = 'north' | 'east' | 'south' | 'west'

export function bearing(dx: number, dy: number): Bearing {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'west' : 'east'
  }
  return dy < 0 ? 'north' : 'south'
}
