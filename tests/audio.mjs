import assert from 'node:assert/strict'

// Observe the dry layer before the wide echo and sample the real master output.
// Keep the game's audio graph connected and avoid exposing any test API in it.
export function monitorShots(page) {
  return page.addInitScript(() => {
    const { connect } = GainNode.prototype
    window.shots = []
    GainNode.prototype.connect = function observe(node, ...args) {
      if (node === this.context.destination) {
        const meter = this.context.createAnalyser()
        meter.fftSize = 16_384
        connect.call(this, meter)
        const samples = new Float32Array(meter.fftSize)
        window.audible = () => {
          meter.getFloatTimeDomainData(samples)
          return samples.some((v) => Math.abs(v) > 0.01)
        }
      }
      if (node instanceof StereoPannerNode && node.channelCount === 1) {
        window.shots.push({ gain: this.gain.value, pan: node.pan.value })
      }
      return connect.call(this, node, ...args)
    }
  })
}

export async function clearShots(page) {
  await page.evaluate(() => {
    window.shots.length = 0
  })
}

export async function checkExchange(page, direction, local, remote) {
  const shots = await page.evaluate(() => window.shots)
  assert.equal(shots.filter(({ gain }) => gain === 1).length, local, 'One local sound per accepted press')
  // The two spawns are 40 pixels apart. Ignore the ongoing duel further south.
  const neighbours = shots.filter(({ gain }) => Math.abs(gain - 0.681) < 0.001)
  assert.equal(neighbours.length, remote, 'One sound per nearby player shot, no replay of buffered frames')
  assert(neighbours.every(({ pan }) => Math.sign(pan) === direction))
}

export async function checkReplies(page, count) {
  await page.waitForFunction(
    (expected) => window.shots.filter(({ gain }) => gain < 1).length >= expected && window.audible(),
    count,
    { timeout: 1500 }
  )
}
