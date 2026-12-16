import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { gangOf } from '../src/core/city/gangs.ts'
import { pedestrianPositions, walkers } from '../src/core/city/pedestrians.ts'
import { absentWalkers } from '../src/core/city/population.ts'
import { startPedestrians } from '../src/features/pedestrians/index.ts'

const positions = pedestrianPositions(0)
function present(down) {
  return Array.from(walkers(positions, down), ([id]) => id)
}
test('Joining and leaving replace one walker per player while keeping both patrol pairs', () => {
  const city = createCity()
  const initial = present(absentWalkers(0))
  assert.equal(initial.length, 15)
  const groups = [initial]
  for (let n = 1; n <= 16; n += 1) {
    city.join(String(n))
    const ids = present(city.snapshot('1').down)
    assert.equal(ids.length, Math.max(4, 15 - n))
    assert(ids.every((id) => groups[n - 1].includes(id)))
    for (const name of ['Crosswalk Crew', 'Foundry Crew']) {
      assert(ids.filter((id) => gangOf(id)?.name === name).length >= 2)
    }
    city.advance()
    assert.deepEqual(present(city.snapshot(String(n)).down), ids)
    groups.push(ids)
  }
  for (let n = 16; n > 1; n -= 1) {
    city.leave(String(n))
    assert.deepEqual(present(city.snapshot('1').down), groups[n - 1])
  }
  const solo = startPedestrians()
  assert.deepEqual(
    Array.from(solo.targets(positions), ([id]) => id),
    groups[1]
  )
})
