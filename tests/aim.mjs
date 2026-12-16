// Sample the steel fill on the rendered pistol, independently of the pose data.
export async function expectPistol(page, x, y) {
  await page.waitForFunction(
    ([cx, cy]) => {
      const canvas = document.querySelector('#game canvas')
      const { data } = canvas.getContext('2d').getImageData(cx - 10, cy - 9, 20, 18)
      let steel = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 103 && data[i + 1] === 113 && data[i + 2] === 138) {
          steel += 1
        }
      }
      return steel > 5
    },
    [x, y],
    { timeout: 2000 }
  )
}
