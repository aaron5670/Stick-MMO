// Degrees from vertical down, measured outwards on each side. Rotating
// fixed-length segments keeps the wrist on an arc through the transitions.
type Key = readonly [
  lean: number,
  dip: number,
  tilt: number,
  left: number,
  foreLeft: number,
  right: number,
  foreRight: number,
]
export const keys = {
  blind: [0, 1, 6, 73, 184, 73, 184],
  wave: [1, 0, -8, 34, 8, 71, 148],
  goodbye: [-2, 0, 9, 47, -28, 94, 135],
  talk: [2, 1, -6, 38, 77, 50, 118],
  listen: [3, 1, 13, 22, -9, 24, 4],
  nod: [2, 1, 10, 26, 2, 34, -8],
  shake: [-1, 0, -7, 44, -34, 44, -34],
  laugh: [-3, 1, -16, 45, -54, 40, -60],
  point: [3, 0, 5, 39, -22, 91, 93],
  shrug: [0, 1, 12, 56, 126, 56, 126],
  highFive: [3, -1, -9, 46, 16, 93, 128],
  stretch: [-2, -1, -12, 107, 141, 103, 140],
  adjust: [1, 1, 10, 83, 171, 26, 7],
  scratch: [-2, 0, -12, 90, 163, 42, -39],
  watch: [3, 2, 18, 28, -79, 62, -78],
  fold: [-1, 0, -8, 36, -86, 23, -83],
  hips: [0, 0, -6, 60, -52, 60, -52],
  tap: [-2, 0, -5, 57, -50, 21, 4],
  inspect: [6, 3, 14, 34, 12, 43, -35],
  look: [-3, 0, -13, 28, 5, 16, 14],
  surprise: [-5, 2, -14, 66, 122, 54, 138],
  fear: [-3, 1, -19, 52, 124, 62, 107],
  confused: [-2, 1, 19, 44, 106, 77, 161],
  frustrated: [-2, 1, 11, 31, -88, 23, -86],
  relief: [-2, 2, -12, 30, 7, 30, 7],
  excited: [1, -1, -8, 86, 139, 94, 133],
  exhausted: [7, 4, 17, 31, 4, 29, -7],
  rest: [3, 3, 11, 39, -16, 36, -21],
} as const satisfies Record<string, Key>

export type Gesture = keyof typeof keys

export function ease(t: number) {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}
