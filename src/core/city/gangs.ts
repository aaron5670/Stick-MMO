// Stable pedestrian IDs from Rift City. Membership is shared by the room,
// standalone encounters and outfit selection, independent of head colour.
interface Gang {
  members: readonly number[]
  name: 'Crosswalk Crew' | 'Foundry Crew'
}

const gangs: Gang[] = [
  { name: 'Crosswalk Crew', members: [-23, -24, -1, -27, -29] },
  { name: 'Foundry Crew', members: [-25, -26, -28] },
]

const roster = new Map<number, Gang>()
for (const gang of gangs) {
  for (const id of gang.members) {
    roster.set(id, gang)
  }
}

export function gangOf(id: number) {
  return roster.get(id)
}

export function gangMembers() {
  return roster.keys()
}
