import assert from 'node:assert/strict'

export async function play(page) {
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.locator('#start-screen').waitFor({ state: 'detached' })
}

export async function checkStartScreen(page, folder, name, mobile) {
  const button = page.getByRole('button', { name: 'Play', exact: true })
  await button.waitFor()
  assert.equal(await page.getByRole('button').count(), 1)
  assert.equal(await page.locator('aside').isVisible(), false)
  assert.equal(await page.locator('#connection').textContent(), '')

  async function capture(label) {
    const { width, height } = page.viewportSize()
    const box = await button.boundingBox()
    assert.ok(Math.abs(box.x + box.width / 2 - width / 2) < 1)
    assert.ok(box.y > height / 2 && box.y + box.height <= height && box.height >= 44)
    assert.ok(
      await page.evaluate(
        () => document.body.scrollHeight <= innerHeight && document.body.scrollWidth <= innerWidth
      )
    )
    await page.screenshot({ path: `${folder}/start-${label}.png` })
  }

  await capture(name)
  if (mobile) {
    const portrait = page.viewportSize()
    await page.setViewportSize({ width: 874, height: 340 })
    await capture('landscape')
    await page.setViewportSize(portrait)
    await button.tap()
  } else {
    await page.mouse.click(15, 15)
    await button.hover()
    await capture('hover')
    await page.mouse.down()
    await capture('down')
    await page.mouse.up()
  }
  await page.locator('#start-screen').waitFor({ state: 'detached' })
}
