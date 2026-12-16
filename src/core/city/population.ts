import { people } from './rift-city.ts'

// Keep the two patrol pairs first. Joining removes one walker from the end.
const roster = [-23, -24, -25, -26, -7, -2, -1, -27, -28, -14, -32, -33, -8, -29, -21]
const routes = people.flatMap((trip, i) => (trip.length > 1 ? [-i - 1] : []))

export function absentWalkers(players: number) {
  const present = roster.slice(0, Math.max(4, roster.length - players))
  return routes.filter((id) => !present.includes(id))
}
