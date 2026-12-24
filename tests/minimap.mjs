import assert from 'node:assert/strict'
import { bounds, cable, spawn } from '../src/core/city/rift-city.ts'

async function marker(surface, [x, y]) {
  const box = await surface.boundingBox()
  const dot = await surface.locator('.map-dot').boundingBox()
  assert(Math.abs(dot.x + dot.width / 2 - box.x - (box.width * x) / bounds.width) < 1)
  assert(Math.abs(dot.y + dot.height / 2 - box.y - (box.height * y) / bounds.height) < 1)
}

export async function checkMinimap(page, folder, name, mobile) {
  const button = page.getByRole('button', { name: 'Open city map' })
  const panel = page.getByRole('dialog', { name: 'Rift City' })
  const preview = button.locator('.map-surface')
  const map = panel.locator('.map-surface')
  const viewport = page.viewportSize()
  const box = await button.boundingBox()
  assert(box.width >= 48 && box.height >= 48)
  await marker(preview, spawn)
  if (mobile) {
    await button.tap()
  } else {
    await button.click()
  }
  await panel.getByText('Station Square').waitFor()
  await page.keyboard.down('d')
  await page.waitForTimeout(300)
  await marker(map, spawn)
  await page.screenshot({ path: `${folder}/minimap-${name}.png` })
  if (mobile) {
    await page.setViewportSize({ width: 568, height: 320 })
    await marker(map, spawn)
    const rect = await panel.boundingBox()
    assert(rect.y >= 0 && rect.y + rect.height <= 320)
    await page.screenshot({ path: `${folder}/minimap-landscape.png` })
    await panel.getByRole('button', { name: 'Close city map' }).tap()
    await page.setViewportSize(viewport)
  } else {
    await page.keyboard.press('Escape')
  }
  await panel.waitFor({ state: 'hidden' })
  await page.keyboard.up('d')
  await marker(preview, spawn)
}

export async function checkCabinMap(page) {
  await page.getByRole('button', { name: 'Open city map' }).tap()
  const panel = page.getByRole('dialog', { name: 'Rift City' })
  await panel.getByText('Cable Car', { exact: true }).waitFor({ timeout: 3000 })
  await panel.getByText('East Cable Car', { exact: true }).waitFor({ timeout: 8000 })
  await marker(panel.locator('.map-surface'), cable.east)
  await page.touchscreen.tap(6, 6)
  await panel.waitFor({ state: 'hidden' })
}

// Keep the first thumb down while the second opens the map.
export async function checkMapWhileWalking(page) {
  const session = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const walking = { id: 1, x: 90, y: 722 }
  const tap = { id: 2, x: 54, y: 72 }
  const dot = page.locator('.minimap .map-dot')
  const start = await dot.boundingBox()
  await send('touchStart', { ...walking, y: 686 })
  await send('touchMove', walking)
  await page.waitForTimeout(300)
  await send('touchStart', walking, tap)
  await send('touchEnd', tap)
  await page.locator('.city-plan[open]').waitFor({ timeout: 2000 })
  const stopped = await dot.boundingBox()
  assert(stopped.y > start.y)
  assert.equal(await page.locator('.stick.active').count(), 0)
  await page.waitForTimeout(300)
  assert.deepEqual(await dot.boundingBox(), stopped)
  await send('touchEnd')
  await session.detach()
  await page.touchscreen.tap(6, 6)
  await page.locator('.city-plan').waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => window.shots.filter((shot) => shot.gain === 1).length), 0)
}
