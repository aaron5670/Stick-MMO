import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'
import { expectPistol } from './aim.mjs'
import { monitorShots } from './audio.mjs'
import { checkCrown, earnPoint } from './crown.mjs'
import { desktopFire } from './desktop-fire.mjs'
import { watchGreeting } from './greetings.mjs'
import { reachTerminal } from './keyboard.mjs'
import { checkCabinMap, checkMapWhileWalking, checkMinimap } from './minimap.mjs'
import { watchRivals } from './rivals.mjs'
import { checkStartScreen, play } from './start-screen.mjs'
import { shotgunStick, sticks } from './sticks.mjs'

const remoteView = /zoom|entire city/iu
const browser = await (process.env.WEBKIT ? webkit : chromium).launch()
const folder = process.env.WEBKIT ? 'tmp/webkit' : 'tmp/screens'
const url = pathToFileURL(resolve('dist/stick-mmo.html')).href
function centered({ width, height }) {
  const element = document.querySelector('canvas')
  if (element.width !== width || element.height !== height) {
    return false
  }
  const context = element.getContext('2d')
  const [r, g, b] = context.getImageData(width / 2, height / 2 - 24, 1, 1).data
  return r < 30 && g > 110 && b > 240
}

async function checkCamera(page, canvas, viewport, isMobile) {
  const x = viewport.width / 2
  const y = viewport.height / 2
  assert(await page.evaluate(centered, viewport), 'Blue player should be in the centre at street scale')
  if (isMobile) {
    async function rotate(size) {
      await page.setViewportSize(size)
      // Resizing clears the canvas until Phaser paints its next frame.
      await page.waitForFunction(centered, size, { timeout: 2000 })
      assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, ...size })
    }
    await rotate({ width: 852, height: 393 })
    await rotate(viewport)
  }
  assert.equal(await page.getByRole('button', { name: remoteView }).count(), 0)
  await page.mouse.move(x, y)
  if (isMobile && process.env.WEBKIT) {
    // Playwright mobile WebKit has no mouse.wheel protocol command.
    await canvas.dispatchEvent('wheel', { clientX: x, clientY: y, deltaY: 2000 })
  } else {
    await page.mouse.wheel(0, 2000)
  }
  await page.mouse.down()
  await page.mouse.move(x + 150, y + 150, { steps: 5 })
  await page.mouse.up()
  if (isMobile) {
    await canvas.evaluate((element) => {
      const finger = (type, id, fingerX) =>
        element.dispatchEvent(
          new PointerEvent(type, {
            pointerType: 'touch',
            pointerId: id,
            clientX: fingerX,
            clientY: 240,
            isPrimary: id === 1,
          })
        )
      finger('pointerdown', 1, 20)
      finger('pointerdown', 2, 330)
      finger('pointermove', 1, 140)
      finger('pointermove', 2, 190)
      finger('pointerup', 1, 140)
      finger('pointerup', 2, 190)
    })
  }
  await page.waitForTimeout(300)
  assert(await page.evaluate(centered, viewport), 'Dragging and scrolling must not reveal the city')
}
// Inspect pixels across both chunk joins where there should be unbroken asphalt.
// The odd viewport makes both the centre and the camera scale fractional.
async function checkSeams(page, canvas) {
  await page.setViewportSize({ width: 1507, height: 1091 })
  await page.waitForTimeout(300)
  const samples = await canvas.evaluate((element) => {
    const context = element.getContext('2d')
    const zoom = element.height / 366
    const roadY = Math.floor(element.height / 2 + (664 - 537) * zoom)
    // Sample unlit stone, clear of the lamp glow centred at (782, 525).
    const pavingX = Math.floor(element.width / 2 + (752 - 600) * zoom)
    const pavingY = Math.floor(element.height / 2 + (512 - 537) * zoom)
    const paving = [...context.getImageData(pavingX, pavingY - 3, 1, 7).data]
    const road = [512, 768].map((worldX) => {
      const x = Math.floor(element.width / 2 + (worldX - 600) * zoom)
      return [...context.getImageData(x - 3, roadY, 7, 1).data]
    })
    return { paving, road }
  })
  for (let i = 4; i < samples.paving.length; i += 4) {
    assert.deepEqual(samples.paving.slice(i, i + 4), samples.paving.slice(0, 4), 'Sky seam in the paving')
  }
  for (const row of samples.road) {
    assert.deepEqual(row, Array.from({ length: 7 }, () => [69, 65, 74, 255]).flat(), 'Sky seam in the road')
  }
}
async function pistol(page, name, isMobile) {
  assert.equal(await page.getByRole('button', { name: 'Fire' }).count(), 0)
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game canvas')
    return canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2 - 24, 1, 1).data[2] > 240
  })
  if (isMobile) {
    await page.touchscreen.tap(345, 417)
  } else {
    await page.mouse.move(260, 355)
    await expectPistol(page, 595, 355)
    await page.mouse.move(890, 105)
    await expectPistol(page, 672, 323)
    await page.screenshot({ path: `${folder}/aim-${name}.png` })
    await page.mouse.click(975, 355)
  }
  // The gold streak crosses bare pavement to the right of the hero.
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('#game canvas')
      const { width, height } = canvas
      const scale = Math.max(width / 512, height / 366)
      const { data } = canvas
        .getContext('2d')
        .getImageData(width / 2 + scale * 24, height / 2 - 12, scale * 29, 20)
      let hot = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 255 && data[i + 1] > 240 && data[i + 2] > 210) {
          hot += 1
        }
      }
      return hot > 12
    },
    undefined,
    { timeout: 400 }
  )
  await page.screenshot({ path: `${folder}/pistol-${name}.png` })
  assert.equal(await page.locator('.location span').getAttribute('aria-busy'), 'false')
}
async function checkHealth(page) {
  const meter = page.getByRole('meter', { name: 'Health' })
  assert.equal(await meter.textContent(), '100/100')
  const box = await meter.boundingBox()
  const status = await page.locator('aside').boundingBox()
  assert(box.x > status.x + status.width && box.x + box.width <= page.viewportSize().width)
  assert.equal(await meter.evaluate((node) => getComputedStyle(node).pointerEvents), 'none')
}

// At this distance both patrol routes are offscreen. The marked heads
// must have followed the player south from Station Square.
async function pursuit(page, name, isMobile) {
  await page.reload()
  await play(page)
  await page.getByText('Offline', { exact: true }).waitFor()
  await page.waitForTimeout(1150)
  const { width, height } = page.viewportSize()
  const zoom = Math.max(width / 512, height / 366)
  const x = width / 2 + 54 * zoom
  const y = height / 2 - 24 * zoom
  if (isMobile) {
    await page.touchscreen.tap(x, y)
  } else {
    await page.mouse.click(x, y)
  }
  await page.waitForTimeout(420)
  await page.keyboard.down('s')
  await page.waitForTimeout(1600)
  await page.keyboard.up('s')
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('#game canvas')
      const { data } = canvas.getContext('2d').getImageData(0, 60, canvas.width, canvas.height / 2 - 60)
      let purple = 0
      let orange = 0
      for (let i = 0; i < data.length; i += 4) {
        const rgb = data[i] * 65_536 + data[i + 1] * 256 + data[i + 2]
        purple += Number(rgb === 0xc3_70_ff)
        orange += Number(rgb === 0xff_9f_24)
      }
      return purple > 40 && orange > 40
    },
    undefined,
    { timeout: 2000 }
  )
  await page.screenshot({ path: `${folder}/chase-${name}.png` })
}

async function verify(name, viewport, isMobile) {
  const page = await browser.newPage({ viewport, isMobile, hasTouch: isMobile, offline: true })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (request.url() !== url && !request.url().startsWith('data:')) {
      errors.push(request.url())
    }
  })
  page.on('websocket', (socket) => errors.push(socket.url()))
  await page.goto(url)
  await checkStartScreen(page, folder, name, isMobile)
  await page.getByText('Offline', { exact: true }).waitFor({ timeout: 10_000 })
  const canvas = page.locator('#game canvas')
  assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, ...viewport })
  await checkHealth(page)
  await page.screenshot({ path: `${folder}/offline-${name}.png` })
  assert.equal(await page.locator('.city summary, .city nav').count(), 0)
  assert.equal(await page.locator('.map-hint').count(), 1)
  assert.equal(await page.locator('aside > span').isVisible(), !isMobile)
  assert.equal(await page.locator('.location').isVisible(), !isMobile)
  await checkMinimap(page, folder, name, isMobile)
  const trophy = page.locator('.score-button')
  if (isMobile) {
    await trophy.tap()
  } else {
    await trophy.click()
  }
  await page.getByRole('dialog').waitFor()
  assert.equal(await page.locator('.leaderboard li').textContent(), '#1You0')
  await page.screenshot({ path: `${folder}/ranking-${name}.png` })
  await page.getByRole('button', { name: 'Close leaderboard' }).click()
  await watchGreeting(page)
  await page.screenshot({ path: `${folder}/greeting-${name}.png` })
  await watchRivals(page)
  await checkHealth(page)
  await page.screenshot({ path: `${folder}/rivals-${name}.png` })
  await pistol(page, name, isMobile)
  await checkCamera(page, canvas, viewport, isMobile)
  await page.waitForTimeout(1700)
  if (isMobile) {
    await reachTerminal(page)
    await page.getByRole('button', { name: 'Ride cable car' }).tap()
    await page
      .locator('.location')
      .getByText('Cable Car', { exact: true })
      .waitFor({ state: 'attached', timeout: 12_000 })
    await checkCabinMap(page)
    await page
      .locator('.location')
      .getByText('East Cable Car', { exact: true })
      .waitFor({ state: 'attached', timeout: 8000 })
    await page.setViewportSize({ width: 667, height: 320 })
    await page.waitForTimeout(350)
    assert(
      await page.evaluate(
        () => document.body.scrollHeight <= innerHeight && document.body.scrollWidth <= innerWidth
      )
    )
    await checkHealth(page)
    await page.screenshot({ path: `${folder}/cable-landscape.png` })
  } else {
    await checkSeams(page, canvas)
    await tourStreets(page)
  }
  await page.setViewportSize(viewport)
  await page.reload()
  await play(page)
  await page.getByText('Offline', { exact: true }).waitFor()
  await earnPoint(page)
  await checkCrown(page, viewport.width / 2, viewport.height / 2 - 115)
  await page.screenshot({ path: `${folder}/crown-${name}.png` })
  await pursuit(page, name, isMobile)
  if (!(isMobile && process.env.WEBKIT)) {
    await monitorShots(page)
    await page.reload()
    await play(page)
    await page.getByText('Offline', { exact: true }).waitFor()
  }
  if (!isMobile) {
    await desktopFire(page)
  } else if (!process.env.WEBKIT) {
    await sticks(page, `${folder}/sticks-portrait.png`)
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(350)
    await sticks(page, `${folder}/sticks-landscape.png`)
    await shotgunStick(page, `${folder}/shotgun-mobile.png`)
    await page.reload()
    await play(page)
    await page.locator('.minimap').waitFor()
    await checkMapWhileWalking(page)
  }
  assert.deepEqual(errors, [])
  await page.close()
}

async function tourStreets(page) {
  async function walk(key, ms) {
    await page.keyboard.down(key)
    await page.waitForTimeout(ms)
    await page.keyboard.up(key)
  }
  async function east(place, file, delay = 0) {
    await page.keyboard.down('d')
    await page.locator('.location span').filter({ hasText: place }).waitFor({ timeout: 10_000 })
    await page.waitForTimeout(delay)
    await page.keyboard.up('d')
    await page.screenshot({ path: `${folder}/${file}.png` })
  }
  async function restart() {
    await page.reload()
    await play(page)
    await page.getByText('Offline', { exact: true }).waitFor()
    await page.waitForTimeout(500)
  }
  await walk('s', 680)
  await east('Red Bridge', 'red-bridge', 550)
  await restart()
  await reachTerminal(page)
  await page.getByRole('button', { name: 'Ride cable car' }).click()
  async function location(name) {
    await page
      .locator('.location')
      .getByText(name, { exact: true })
      .waitFor({ state: 'attached', timeout: 12_000 })
  }
  await location('Cable Car')
  await location('East Cable Car')
  await walk('s', 4350)
  await east('Mill Street', 'mill-street', 600)
  // Follow the canal wall to its southern limit to align with each crossing.
  async function canalEnd() {
    await restart()
    await walk('d', 2100)
    await walk('s', 4650)
  }
  await canalEnd()
  await walk('w', 510)
  await east('Swing Bridge', 'swing-bridge', 550)
  await canalEnd()
  await walk('a', 660)
  await walk('s', 1670)
  await east('West Arch', 'west-arch', 2000)
  await east('Casino', 'casino', 2700)
}

async function checkInstalledViewport() {
  // Model a launch one status bar short, followed by delayed viewport changes.
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
    screen: { width: 402, height: 874 },
    viewport: { width: 874, height: 340 },
    offline: true,
  })
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto(url)
  await page.locator('#start-screen button:enabled').waitFor()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.getByText('Offline', { exact: true }).waitFor()
  const canvas = page.locator('#game canvas')
  async function checkVisible(width, height, name) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(centered, { width, height }, { timeout: 2000 })
    assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, width, height })
    const labels = await page
      .locator('.stick strong')
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().bottom))
    assert.equal(labels.length, 2)
    assert.ok(labels.every((bottom) => bottom > 0 && bottom <= height))
    await page.screenshot({ path: `${folder}/installed-${name}.png` })
  }
  assert.equal(await page.locator('html').evaluate((root) => root.offsetHeight), 340)
  await checkVisible(874, 340, 'launch')
  await checkVisible(874, 402, 'landscape')
  await checkVisible(393, 793, 'short-portrait')
  await checkVisible(393, 852, 'portrait')
  await checkVisible(852, 334, 'short-landscape')
  await checkVisible(852, 393, 'rotated')
  await page.close()
}

try {
  await checkInstalledViewport()
  await verify('desktop', { width: 1280, height: 720 }, false)
  await verify('mobile', { width: 390, height: 844 }, true)
  console.log('Standalone Phaser canvas passed offline on desktop and emulated mobile')
} finally {
  await browser.close()
}
