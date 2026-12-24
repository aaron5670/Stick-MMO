import assert from 'node:assert/strict'
import test from 'node:test'
import { familiarity } from '../../core/city/crew-walks.ts'
import { encounters } from '../../core/city/encounters.ts'
import { gangMembers, gangOf } from '../../core/city/gangs.ts'
import { distance } from '../../core/city/navigation.ts'
import { routePosition } from '../../core/city/pedestrians.ts'
import { territories } from '../../core/city/territories.ts'
import { createTravel } from '../../core/city/travel.ts'

const { nav } = createTravel()
test('Both visitors come home and crews split and meet again on open streets', () => {
  for (const id of gangMembers()) {
    let home = 0
    let alone = false
    let reunited = false
    let previous = routePosition(id, 34_000)
    for (let ms = 34_100; ms <= 900_000; ms += 100) {
      const feet = routePosition(id, ms)
      assert(
        distance(previous, feet) <= 5.51 && nav.clear(previous, feet),
        `${id} at ${ms} from ${previous} to ${feet}`
      )
      previous = feet
      if (ms < 120_000) {
        continue
      }
      if (gangOf(id).name === 'Crosswalk Crew' ? feet[0] < 830 : feet[0] > 2602) {
        home += 1
      }
      const gap = Math.min(
        ...gangOf(id)
          .members.filter((other) => other !== id)
          .map((other) => distance(feet, routePosition(other, ms)))
      )
      if (gap > 120) {
        alone = true
      }
      if (alone && gap < 60) {
        reunited = true
      }
    }
    assert(home > 5400, String(id))
    if (![-23, -24, -25, -26].includes(id)) {
      assert(reunited, String(id))
    }
  }
})

test('Familiarity fades at the edges and neither bridge belongs to a crew', () => {
  for (const id of gangMembers()) {
    const district = territories[gangOf(id).name]
    for (const p of district.home) {
      assert.equal(familiarity(id, p), 1)
    }
    for (const y of [645, 1020]) {
      assert.equal(familiarity(id, [1035, y]), 0)
    }
  }
  assert(familiarity(-23, [220, 465]) > familiarity(-23, [150, 465]))
  assert.equal(familiarity(-23, [1540, 566]), 0)
  assert.equal(familiarity(-25, [600, 556]), 0)
})

const peaceful = () => assert.fail('A passing player should never be targeted')
test('An industrial standoff clears without damage, stays quiet and yields to a player encounter', () => {
  const crowd = encounters()
  const other = encounters()
  for (const simulation of [crowd, other]) {
    simulation.respond(32_850, peaceful, nav)
    assert.deepEqual(
      simulation.reactions().map((r) => r.id),
      [-29, -26]
    )
  }
  other.hit({ at: 32_900, hit: -29 }, 3, [3340, 642], nav)
  assert.deepEqual(
    other.reactions().map((r) => r.id),
    [-29]
  )
  for (let ms = 32_900; ms <= 44_400; ms += 50) {
    assert.deepEqual(crowd.respond(ms, peaceful, nav), [])
    if (ms >= 34_200) {
      assert.deepEqual(crowd.reactions(), [])
    }
  }
})

test('Hour-long idle simulation has quiet spells, rival meetings and no route searches', () => {
  const crowd = encounters()
  const streets = { ...nav, route: () => assert.fail('Routine pathfinding') }
  let fights = 0
  let reactions = 0
  for (let ms = 50; ms <= 3_600_000; ms += 50) {
    crowd.down(ms)
    const shots = crowd.respond(ms, peaceful, streets)
    fights += shots.length
    reactions += crowd.reactions().filter((r) => r.at === ms).length
  }
  assert(fights > 0 && fights < 500)
  assert(reactions > 20 && reactions < 300)
})

test('A faster friend waits on different pavement and the pair can be sampled out of order', () => {
  for (const id of [-23, -25]) {
    let waiting = false
    let together = false
    const late = routePosition(id, 895_250)
    for (let ms = 115_000; ms < 355_000; ms += 100) {
      const stops = new Map()
      const a = routePosition(id, ms, stops)
      const b = routePosition(id - 1, ms, stops)
      const gap = distance(a, b)
      assert(gap >= 16 && gap <= 96)
      if (stops.size === 1) {
        waiting = true
      }
      if (waiting && stops.size === 2 && gap < 58 && nav.clear(a, b)) {
        together = true
      }
    }
    assert(together)
    assert.deepEqual(routePosition(id, 895_250), late)
  }
})

test('Longer away trips never reverse a home circuit between two stops', () => {
  // The Foundry visitor takes sixteen stops away and eight at home.
  for (const id of gangMembers()) {
    let previous = routePosition(id, 35_000)
    for (let ms = 45_000; ms <= 7_200_000; ms += 10_000) {
      const feet = routePosition(id, ms)
      assert(nav.clear(previous, feet), `${id} at ${ms} from ${previous} to ${feet}`)
      previous = feet
    }
  }
})
