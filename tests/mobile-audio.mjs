import assert from 'node:assert/strict'
import { monitorShots } from './audio.mjs'
import { emulateIOS } from './install.mjs'
import { sticks } from './sticks.mjs'

export async function checkMobileAudio(browser, origin) {
  const page = await browser.newPage({
    viewport: { width: 852, height: 393 },
    isMobile: true,
    hasTouch: true,
  })
  await emulateIOS(page)
  await monitorShots(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
    Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } })
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.initialType = navigator.audioSession.type
        window.audio = this
      }

      get state() {
        return window.stalled ? 'running' : super.state
      }

      suspend() {
        window.stalled = false
        return super.suspend()
      }

      resume() {
        if (window.blocked && window.event?.type !== 'touchstart') {
          return Promise.reject(new Error('Touch required'))
        }
        return super.resume()
      }
    }
  })
  try {
    await page.goto(origin)
    await page.locator('.move').waitFor()
    assert.equal(await page.evaluate(() => window.initialType), 'playback')
    await sticks(page)
    await page.waitForFunction(() => window.audio.state === 'running')
    // Phaser already unlocked. Simulate iOS refusing automatic resumes on return.
    await page.evaluate(async () => {
      window.blocked = true
      await window.audio.suspend()
      navigator.audioSession.type = 'auto'
      window.steps.length = 0
      window.shots.length = 0
      window.dispatchEvent(new Event('pageshow'))
    })
    assert.deepEqual(await page.evaluate(() => [navigator.audioSession.type, window.audio.state]), [
      'playback',
      'suspended',
    ])
    await sticks(page)
    await page.waitForFunction(
      () =>
        window.audio.state === 'running' &&
        window.steps.some((step) => step.gain === 1) &&
        window.shots.some((shot) => shot.gain === 1) &&
        window.audible(),
      undefined,
      { timeout: 3000 }
    )
    // Freeze the real render clock while WebKit still reports a running context.
    await page.evaluate(async () => {
      window.blocked = false
      await window.audio.suspend()
      window.frozenAt = window.audio.currentTime
      window.stalled = true
      window.dispatchEvent(new Event('pageshow'))
    })
    await page.waitForFunction(() => window.audio.currentTime > window.frozenAt, undefined, {
      timeout: 2000,
    })
    console.log('Stalled iOS audio clock recovered')
    console.log('Touch-only recovery passed with simulated iOS audio session and real Web Audio')
  } finally {
    await page.close()
  }
}
