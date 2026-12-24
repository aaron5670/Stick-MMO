import { bounds } from '../src/core/city/rift-city.ts'

// Steer by the visible minimap marker. Frame drops during a busy street scene
// can leave a fixed-duration key press on the wrong side of a lamp or bridge.
export async function walkTo(page, key, coordinate) {
  const horizontal = key === 'a' || key === 'd'
  const axis = horizontal ? '--x' : '--y'
  const target = (100 * coordinate) / (horizontal ? bounds.width : bounds.height)
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(
      (goal) => {
        const map = document.querySelector('.minimap .map-surface')
        const position = Number.parseFloat(map.style.getPropertyValue(goal.axis))
        return goal.increasing ? position >= goal.target : position <= goal.target
      },
      { axis, target, increasing: key === 'd' || key === 's' },
      { timeout: 10_000 }
    )
  } finally {
    await page.keyboard.up(key)
  }
}

export async function reachTerminal(page) {
  // Follow the eastern edge of Station Square north to the dock.
  await walkTo(page, 'd', 805)
  await page.keyboard.down('ArrowUp')
  await page.getByRole('button', { name: 'Ride cable car' }).waitFor({ timeout: 5000 })
  await page.keyboard.up('ArrowUp')
}
