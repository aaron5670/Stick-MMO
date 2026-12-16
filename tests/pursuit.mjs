// Take the same route through Station Square on both review builds.
export async function fleeSquare(page) {
  async function walk(key, ms) {
    await page.keyboard.down(key)
    await page.waitForTimeout(ms)
    await page.keyboard.up(key)
  }
  await page.waitForTimeout(420)
  await walk('s', 1150)
  await walk('a', 940)
  await walk('w', 820)
  await walk('a', 940)
  await walk('w', 1200)
  await page.waitForTimeout(5200)
}
