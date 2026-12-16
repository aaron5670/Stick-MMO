import type Phaser from 'phaser'
import { cadence } from './cadence.ts'
import steps from './steps.wav?url'

export function loadFootsteps(scene: Phaser.Scene) {
  if ('context' in scene.sound) {
    scene.load.audio('footsteps', steps)
  }
}

export function startFootsteps(scene: Phaser.Scene, signal: AbortSignal) {
  const buffer: AudioBuffer | undefined = scene.cache.audio.get('footsteps')
  if (!(buffer && 'context' in scene.sound)) {
    return
  }
  const { context, destination } = scene.sound
  const bus = context.createGain()
  bus.connect(destination)
  const active = new Set<AudioBufferSourceNode>()
  function silence() {
    for (const source of active) {
      source.stop()
    }
    active.clear()
  }
  window.addEventListener('blur', silence, { signal })
  signal.addEventListener(
    'abort',
    () => {
      silence()
      bus.disconnect()
    },
    { once: true }
  )

  function duck() {
    const now = context.currentTime
    bus.gain.cancelScheduledValues(now)
    bus.gain.setTargetAtTime(0.35, now, 0.005)
    bus.gain.setTargetAtTime(1, now + 0.16, 0.065)
  }

  const update = cadence(({ slot, gain, pan, cutoff }) => {
    if (context.state !== 'running' || document.hidden) {
      return
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = 0.97 + Math.random() * 0.06
    const filter = context.createBiquadFilter()
    filter.frequency.value = Math.min(cutoff, context.sampleRate / 2)
    filter.Q.value = -3
    const stereo = context.createStereoPanner()
    stereo.pan.value = pan
    const level = context.createGain()
    level.gain.value = gain
    source.connect(filter).connect(stereo).connect(level).connect(bus)
    active.add(source)
    source.onended = () => {
      active.delete(source)
      level.disconnect()
    }
    source.start(context.currentTime, slot * 0.25, 0.23)
  })
  return { update, duck }
}
