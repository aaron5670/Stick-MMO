import assert from 'node:assert/strict'
import { expectPistol } from './aim.mjs'
import { clearShots } from './audio.mjs'
import { play } from './start-screen.mjs'

function localShots(page) {
  return page.evaluate(() => window.shots.filter(({ gain }) => gain === 1).map(({ at }) => at))
}

export async function sticks(page, file) {
  const session = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const { width, height } = page.viewportSize()
  const landscape = width > height
  const x = landscape ? 108 : 90
  const y = height - (landscape ? 112 : 158)
  const left = { id: 1, x, y }
  const right = { id: 2, x: width - x, y }
  const walking = { ...left, x: x + 18, y: y + 39 }
  const aiming = { ...right, x: right.x - 48 }
  if (file) {
    await clearShots(page)
  }
  await send('touchStart', left)
  await send('touchStart', left, right)
  await send('touchMove', walking, aiming)
  await page.waitForTimeout(340)
  if (file) {
    assert.equal((await localShots(page)).length, 1, 'Fire before the thumb lifts')
    assert.equal(await page.locator('.stick.active').count(), 2)
    assert.equal(await page.locator('.aim-guide').getAttribute('hidden'), null)
    await expectPistol(page, width / 2 - 18 * Math.max(1.95, height / 366), height / 2 - 4)
    await page.screenshot({ path: file })
  }
  await send('touchEnd', aiming)
  await page.waitForTimeout(160)
  if (file) {
    assert.equal(await page.locator('.move.active').count(), 1)
    assert.equal(await page.locator('.aim.active').count(), 0)
  }
  await send('touchEnd')
  await page.waitForTimeout(850)
  if (file) {
    assert.equal((await localShots(page)).length, 1, 'Release stops fire without another shot')
    await clearShots(page)
  }
  await send('touchStart', right)
  await send('touchMove', aiming)
  await page.waitForTimeout(350)
  // Turn once, then hold still across two more shots.
  await send('touchMove', { ...aiming, y: y - 28 })
  await page.waitForTimeout(1500)
  await send('touchMove', right)
  await page.waitForTimeout(900)
  if (file) {
    const times = await localShots(page)
    assert.equal(times.length, 3, 'Centring stops the held stick')
    for (const [i, at] of times.slice(1).entries()) {
      // The dry audio layer starts on the first frame after the trigger.
      const interval = at - times[i]
      assert(interval >= 730 && interval < 1000, `Expected 800 ms between shots, got ${interval} ms`)
    }
    console.log('Joystick shot intervals (ms)', times[1] - times[0], times[2] - times[1])
  }
  await send('touchEnd')
  if (file) {
    assert.equal(await page.locator('.stick.active').count(), 0)
  }
  await session.detach()
}

// At the second spawn the first player is directly to the left.
export async function releaseLeft(page) {
  const session = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const centre = { id: 1, x: 300, y: 680 }
  const left = { ...centre, x: 245 }
  await send('touchStart', centre)
  // A small centre wobble must not fire.
  await send('touchMove', { ...centre, x: centre.x - 5 })
  await page.waitForTimeout(180)
  await send('touchMove', centre)
  await send('touchEnd')
  await page.waitForTimeout(220)
  await send('touchStart', centre)
  await send('touchMove', left)
  await send('touchEnd')
  await session.detach()
}

// Seed 43 places the shotgun diagonally below Station Square.
export async function shotgunStick(page, file) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    const draw = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (values) =>
      values instanceof Uint32Array && values.length === 1 ? values.fill(43) : draw(values)
  })
  await page.reload()
  await play(page)
  await page.getByText('Offline', { exact: true }).waitFor()
  await page.waitForTimeout(500)
  const session = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const point = (x, y) => ({ id: 1, x, y })
  await send('touchStart', point(90, 686))
  await send('touchMove', point(125, 721))
  await page.waitForTimeout(375)
  await send('touchEnd')
  await page.waitForTimeout(450)
  await send('touchStart', point(300, 686))
  await send('touchMove', point(246, 686))
  await page.waitForTimeout(60)
  await page.screenshot({ path: file })
  await page.waitForTimeout(1920)
  await send('touchEnd')
  await page.waitForTimeout(960)
  const times = await localShots(page)
  assert.equal(times.length, 3, 'A held shotgun fires three times and stops on release')
  for (const [i, at] of times.slice(1).entries()) {
    const interval = at - times[i]
    assert(interval >= 850 && interval < 1050, `Expected 900 ms between shotgun blasts, got ${interval} ms`)
  }
  await session.detach()
}
