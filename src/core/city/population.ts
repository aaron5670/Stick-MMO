import { people } from './rift-city.ts'

// Stable route IDs. A player joining one street never removes someone on another.
const shifts = {
  oldTown: [-23, -24, -2, -7, -8, -14, -15, -16],
  works: [-25, -26, -17, -18, -21, -29],
  house: [-34, -35, -36, -37, -38],
  strip: [-9, -11, -12, -39, -40, -41],
  estates: [-42, -43, -44, -45, -46],
  crossings: [-47, -48, -49, -50, -27, -28],
}
const roster = new Set(Object.values(shifts).flat())
export const offDuty = people.flatMap((trip, i) => (trip.length > 1 && !roster.has(-i - 1) ? [-i - 1] : []))
