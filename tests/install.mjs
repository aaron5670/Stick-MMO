import assert from 'node:assert/strict'
import { play } from './start-screen.mjs'

export async function emulateIOS(page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile Safari/604.1',
    })
  })
}

async function nativePrompt(page, outcome) {
  const prevented = await page.evaluate((choice) => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.prompt = () => {
      document.body.dataset.prompt = choice
      return Promise.resolve({ outcome: choice })
    }
    return !window.dispatchEvent(event)
  }, outcome)
  assert(prevented)
  await page.getByRole('button', { name: 'Install App' }).tap()
  // The fixed game fills the viewport even when the body has no layout height.
  await page.locator(`body[data-prompt="${outcome}"] #game canvas`).waitFor()
}

export async function checkButton(page) {
  const install = page.getByRole('button', { name: 'Install App' })
  await install.waitFor()
  await page.screenshot({ path: 'tmp/screens/install-phone.png' })
  await nativePrompt(page, 'dismissed')
  await install.tap()
  await page.getByRole('dialog').getByText('Chrome', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Got it' }).tap()
  await nativePrompt(page, 'accepted')
  await install.waitFor({ state: 'hidden' })

  await emulateIOS(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.reload()
  await play(page)
  await install.tap()
  await page.getByRole('dialog').getByText('Open as Web App').waitFor()
  await page.locator('dialog img').evaluate((icon) => icon.decode())
  await page.screenshot({ path: 'tmp/screens/install-ios.png' })
  await page.setViewportSize({ width: 568, height: 320 })
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'tmp/screens/install-ios-landscape.png' })
  await page.getByRole('button', { name: 'Got it' }).tap()
  await page.screenshot({ path: 'tmp/screens/install-landscape.png' })
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await install.waitFor({ state: 'hidden' })
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.reload()
  await play(page)
  await page.locator('canvas').waitFor()
  assert(await install.isHidden())
}
