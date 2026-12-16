// Look for the moving blue dots followed by the yellow smile, at two
// distinct positions above the Crosswalk partners in the opening square.
export async function watchGreeting(page) {
  function balloon(offset, colour) {
    return page.waitForFunction(
      ([x, rgb]) => {
        const canvas = document.querySelector('#game canvas')
        const { width, height } = canvas
        const zoom = Math.max(width / 512, height / 366)
        const { data } = canvas
          .getContext('2d')
          .getImageData(width / 2 + (x - 10) * zoom, height / 2 - 66 * zoom, 20 * zoom, 20 * zoom)
        let count = 0
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] * 65_536 + data[i + 1] * 256 + data[i + 2] === rgb) {
            count += 1
          }
        }
        return count > 40
      },
      [offset, colour],
      { timeout: 6500 }
    )
  }
  await balloon(48, 0x19_46_68)
  await balloon(65, 0xff_c7_3d)
  await page.waitForTimeout(360)
}
