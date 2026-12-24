import assert from 'node:assert/strict'
import test from 'node:test'
import { chapters as createChapters } from './chapters.ts'

function chapters(role) {
  const step = createChapters(role)
  return (time, feet) => step(time, feet, (_id, x, y) => [x, y])
}

test('The newlywed comes back to the casino with one chip, then turns up at the trailer', () => {
  const next = chapters('newlywed')
  const chapel = [1215, 1988],
    casino = [2018, 1308],
    pawn = [2404, 1332],
    home = [3162, 1950]
  assert.equal(next(2, casino), undefined)
  assert.equal(next(3, chapel).index, 0)
  assert.equal(next(4, casino), undefined)
  assert.equal(next(50, chapel).age, 0)
  next(54, chapel)
  assert.equal(next(200, casino).index, 1)
  next(204, casino)
  assert.equal(next(205, casino), undefined)
  assert.equal(next(220, pawn).index, 2)
  next(224, pawn)
  assert.equal(next(250, casino).index, 3)
  next(254, casino)
  assert.equal(next(300, home).index, 4)
  assert.equal(next(0, chapel).index, 0)
})
test('Finishing a story requires leaving before seeing the opening again', () => {
  const step = chapters('vendor')
  const market = [250, 520]
  for (const [index, feet] of [market, [3510, 290], [3560, 556], market].entries()) {
    assert.equal(step(index * 10, feet).index, index)
    step(index * 10 + 4, feet)
  }
  assert.equal(step(100, market), undefined)
  step(102, [600, 556])
  assert.equal(step(110, market).index, 0)
})
test('The sponsor returns in a barrel and changes the advice on the leaflet', () => {
  const next = chapters('sponsor')
  const door = [1900, 1320]
  for (const [index, feet] of [door, [1940, 1450], door, door].entries()) {
    if (index === 3) {
      assert.equal(next(14.5, door), undefined)
      next(14.8, [2160, 1320])
    }
    assert.equal(next(5 * index, feet).index, index)
    next(5 * index + 4, feet)
  }
})

test('A street story follows the targetable walker and stops when combat takes over', () => {
  const next = createChapters('newlywed')
  const door = [1215, 1988]
  const actor = (id) => (id === -41 ? [1230, 2003] : undefined)
  assert.deepEqual(next(1, door, actor), { index: 0, age: 0, u: 1230, v: 2003 })
  assert.equal(
    next(2, door, () => undefined),
    undefined
  )
  assert.equal(next(7, door, actor).age, 0)
})
