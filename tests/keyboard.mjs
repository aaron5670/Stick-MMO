export async function reachTerminal(page) {
  // Follow the eastern edge of Station Square north to the dock.
  await page.keyboard.down('d')
  await page.waitForTimeout(2300)
  await page.keyboard.up('d')
  await page.keyboard.down('ArrowUp')
  await page.getByRole('button', { name: 'Ride cable car' }).waitFor({ timeout: 5000 })
  await page.keyboard.up('ArrowUp')
}
