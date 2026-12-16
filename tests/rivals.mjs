// The white impact poses appear on opposite sides of the south crossing.
// Watch both in a fresh session before sending any player input.
export async function watchRivals(page) {
  function impact(side) {
    return page.waitForFunction(
      (sign) => {
        const canvas = document.querySelector('#game canvas')
        const { width, height } = canvas
        const zoom = Math.max(width / 512, height / 366)
        const x = width / 2 + (sign > 0 ? 14 : -78) * zoom
        const y = height / 2 + 68 * zoom
        const { data } = canvas.getContext('2d').getImageData(x, y, 64 * zoom, 35 * zoom)
        let white = 0
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) {
            white += 1
          }
        }
        return white > 100
      },
      side,
      { timeout: 12_000 }
    )
  }
  await Promise.all([impact(1), impact(-1)])
}
