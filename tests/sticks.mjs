import assert from 'node:assert/strict'
import { expectPistol } from './aim.mjs'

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
  await send('touchStart', left)
  await send('touchStart', left, right)
  await send('touchMove', walking, aiming)
  await page.waitForTimeout(340)
  if (file) {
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
  await send('touchStart', right)
  await send('touchMove', aiming)
  await page.waitForTimeout(260)
  await send('touchMove', right)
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
  await send('touchMove', left)
  await page.waitForTimeout(180)
  await send('touchMove', centre)
  await send('touchEnd')
  await page.waitForTimeout(220)
  await send('touchStart', centre)
  await send('touchMove', left)
  await page.waitForTimeout(200)
  await send('touchEnd')
  await session.detach()
}
