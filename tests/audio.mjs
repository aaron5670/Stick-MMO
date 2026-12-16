import assert from 'node:assert/strict'

// Observe the dry layer before the wide echo and sample the real master output.
// Keep the game's audio graph connected and avoid exposing any test API in it.
export function monitorShots(page) {
  return page.addInitScript(() => {
    const { connect } = AudioNode.prototype
    const outputs = new WeakMap()
    window.steps = []
    window.shots = []
    AudioNode.prototype.connect = function observe(node, ...args) {
      outputs.set(this, node)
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
      if (this instanceof GainNode && node instanceof StereoPannerNode && node.channelCount === 1) {
        window.shots.push({ at: performance.now(), gain: this.gain.value, pan: node.pan.value })
      }
      return connect.call(this, node, ...args)
    }
    const { start } = AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start = function record(...args) {
      const filter = outputs.get(this)
      const stereo = outputs.get(filter)
      if (stereo instanceof StereoPannerNode) {
        const level = outputs.get(stereo)
        const bus = outputs.get(level)
        if (!window.stepMeter) {
          const meter = this.context.createAnalyser()
          meter.fftSize = 16_384
          connect.call(bus, meter)
          const samples = new Float32Array(meter.fftSize)
          window.stepMeter = () => {
            meter.getFloatTimeDomainData(samples)
            return samples.some((sample) => Math.abs(sample) > 0.001)
          }
        }
        window.steps.push({
          slot: Math.round(args[1] * 4),
          pan: stereo.pan.value,
          gain: level.gain.value,
          cutoff: filter.frequency.value,
          bus: bus.gain.value,
        })
      }
      return start.apply(this, args)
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

export async function checkCrowd(page) {
  await page.waitForFunction(() => window.stepMeter?.() && window.steps.some((step) => step.slot >= 24))
  const steps = await page.evaluate(() => window.steps)
  assert(
    steps.some((step) => step.slot < 24),
    'Passing civilian sneakers'
  )
  assert(
    steps.every((step) => step.gain < 0.65),
    'Only NPCs are moving'
  )
}

export async function checkWalk(listener, walker) {
  await walker.keyboard.press('Shift')
  await listener.evaluate(() => {
    window.steps.length = 0
  })
  // The phone predicts its steps before the room has confirmed the full
  // stride. Keep walking west until both listeners have heard two steps.
  await walker.keyboard.down('a')
  try {
    await Promise.all([
      walker.waitForFunction(
        () => window.steps.filter((step) => step.gain === 1).length >= 2 && window.stepMeter()
      ),
      listener.waitForFunction(
        () =>
          window.steps.filter((step) => step.pan < -0.5 && step.slot < 8).length >= 2 && window.stepMeter()
      ),
    ])
  } finally {
    await walker.keyboard.up('a')
  }
  const local = await walker.evaluate(() => window.steps.filter((step) => step.gain === 1))
  assert(local.every((step) => step.slot < 8 && step.pan === 0))
  const remote = await listener.evaluate(() =>
    window.steps.filter((step) => step.pan < -0.5 && step.slot < 8)
  )
  assert(remote[1].gain < remote[0].gain && remote[1].cutoff < remote[0].cutoff)
  console.log('Footsteps passed NPC shoes, local cadence and remote stereo falloff', remote)
}
