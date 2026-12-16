import assert from 'node:assert/strict'
import { clearShots } from './audio.mjs'

export async function desktopFire(page, verify = true) {
  const y = page.viewportSize().height / 2 - 5
  await page.keyboard.press('Shift')
  async function check(input, count) {
    await page.waitForTimeout(900)
    if (!verify) {
      return
    }
    const times = await page.evaluate(() => window.shots.filter(({ gain }) => gain === 1).map(({ at }) => at))
    assert.equal(times.length, count, `${input} should repeat while held and stop on release`)
    const intervals = times.slice(1).map((at, i) => at - times[i])
    for (const ms of intervals) {
      assert(ms >= 730 && ms < 1000, `Expected 800 ms between ${input} shots, got ${ms} ms`)
    }
    console.log(input, 'shot intervals (ms)', ...intervals)
    await clearShots(page)
  }
  if (verify) {
    await clearShots(page)
  }
  await page.mouse.move(345, y)
  await page.mouse.down()
  await page.waitForTimeout(350)
  await page.mouse.move(930, y)
  await page.waitForTimeout(1500)
  await page.mouse.up()
  await check('Left mouse', 3)

  await page.keyboard.down('Space')
  await page.waitForTimeout(350)
  await page.keyboard.down('Space')
  await page.waitForTimeout(700)
  await page.keyboard.up('Space')
  await check('Space', 2)

  // Adding a second input must neither add a shot nor restart the timer.
  await page.mouse.down({ button: 'right' })
  await page.waitForTimeout(1050)
  await page.keyboard.down('Space')
  await page.waitForTimeout(200)
  await page.mouse.up({ button: 'right' })
  await page.waitForTimeout(600)
  await page.keyboard.up('Space')
  await check('Right mouse to Space', 3)
}
