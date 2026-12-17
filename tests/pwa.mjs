import assert from 'node:assert/strict'
import { checkButton } from './install.mjs'
import { play } from './start-screen.mjs'

export async function checkInstall(browser, origin) {
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  context.setDefaultTimeout(10_000)
  const page = await context.newPage()
  await page.goto(origin)
  await play(page)
  await page.getByText('2 online', { exact: true }).waitFor()
  const session = await context.newCDPSession(page)
  await session.send('Page.enable')
  const { data, errors } = await session.send('Page.getAppManifest')
  assert.deepEqual(errors, [])
  const manifest = JSON.parse(data)
  assert.equal(manifest.display, 'fullscreen')
  assert.equal(manifest.start_url, '/')
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  const icons = [apple, ...manifest.icons.map((icon) => icon.src)]
  const sizes = await page.evaluate(
    (urls) =>
      Promise.all(
        urls.map(async (url) => {
          const image = new Image()
          image.src = url
          await image.decode()
          return [image.naturalWidth, image.naturalHeight]
        })
      ),
    icons
  )
  assert.deepEqual(
    sizes,
    [180, 192, 512, 512].map((size) => [size, size])
  )
  await page.waitForFunction(
    async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated'
  )
  const install = await session.send('Page.getInstallabilityErrors')
  assert.deepEqual(install.installabilityErrors, [])
  await session.detach()
  await checkButton(page)
  const versionResponse = await context.request.get(`${origin}/version`)
  assert.equal(versionResponse.headers()['cache-control'], 'no-store')
  const { version } = await versionResponse.json()
  const selector = 'meta[name="game-version"]'
  assert.equal(await page.locator(selector).getAttribute('content'), version)
  // Simulate an older deployment retained for offline launch.
  await page.evaluate(async (current) => {
    const cache = await caches.open('stick-mmo-shell')
    const response = await cache.match('/')
    const html = (await response.text()).replace(current, 'old-release')
    await cache.put('/', new Response(html, { headers: { 'Content-Type': 'text/html' } }))
  }, version)
  await page.close()
  await context.addInitScript(() => {
    const media = window.matchMedia.bind(window)
    window.matchMedia = (query) => media(query.includes('display-mode: fullscreen') ? 'all' : query)
  })
  await context.setOffline(true)
  try {
    const offline = await context.newPage()
    const response = await offline.goto(origin)
    assert(response.fromServiceWorker())
    await play(offline)
    await offline.getByText('Offline', { exact: true }).waitFor()
    await offline.locator('#game canvas').waitFor()
    assert(await offline.getByRole('button', { name: 'Install App' }).isHidden())
    await offline.screenshot({ path: 'tmp/screens/pwa-offline.png' })
    assert.equal(await offline.locator(selector).getAttribute('content'), 'old-release')
    await context.setOffline(false)
    await offline.locator(`${selector}[content="${version}"]`).waitFor({ state: 'attached' })
    await play(offline)
    await offline.getByText('2 online', { exact: true }).waitFor()
  } finally {
    await context.close()
  }
  console.log('Installability, icons, offline relaunch and return to multiplayer passed')
}
