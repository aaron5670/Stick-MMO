export async function repeatPress(page, count, press) {
  await press()
  await page.waitForTimeout(160)
  if (count > 1) {
    await repeatPress(page, count - 1, press)
  }
}

// The purple patrol pauses east of the fountain during its first visit.
export async function earnPoint(page) {
  const { width, height } = page.viewportSize()
  const zoom = Math.max(width / 512, height / 366)
  const x = width / 2 + 54 * zoom
  const y = height / 2 - 24 * zoom
  await page.waitForTimeout(1100)
  await repeatPress(page, 4, () => (width < 500 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)))
  await page.locator('.score-button').getByText('1', { exact: true }).waitFor({ timeout: 2000 })
}

export async function checkCrown(page, x, y) {
  await page.waitForFunction(
    ([cx, cy]) => {
      const canvas = document.querySelector('#game canvas')
      const { data } = canvas.getContext('2d').getImageData(cx - 30, cy - 25, 60, 50)
      let gold = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 255 && data[i + 1] === 210 && data[i + 2] === 41) {
          gold += 1
        }
      }
      return gold > 100
    },
    [x, y],
    { timeout: 2000 }
  )
}
