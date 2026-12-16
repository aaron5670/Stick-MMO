import type Phaser from 'phaser'
import type { Shot } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { shotMix, streetShots } from './mix.ts'

export function pistolAudio(scene: Phaser.Scene, signal: AbortSignal, onShot?: () => void) {
  const clip: AudioBuffer | undefined = scene.cache.audio.get('pistol')
  if (!(clip && 'context' in scene.sound)) {
    return
  }
  const buffer = clip
  const pulse: AudioBuffer | undefined = scene.cache.audio.get('rift-pulse')
  const scatter: AudioBuffer | undefined = scene.cache.audio.get('shotgun-fire')
  const rifle: AudioBuffer | undefined = scene.cache.audio.get('ak-fire')
  const rocket: AudioBuffer | undefined = scene.cache.audio.get('rpg-launch')
  const explosion: AudioBuffer | undefined = scene.cache.audio.get('rpg-blast')
  const { context, destination } = scene.sound
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -5
  limiter.knee.value = 2
  limiter.ratio.value = 16
  limiter.attack.value = 0.002
  limiter.release.value = 0.1
  limiter.connect(destination)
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
      limiter.disconnect()
    },
    { once: true }
  )

  const local = shotMix(0, 0)
  let take = 0
  function play({ gain, cutoff, echo, pan }: NonNullable<typeof local>, sample?: AudioBuffer) {
    if (!sample || sample !== explosion) {
      onShot?.()
    }
    const start = context.currentTime
    const rate = 0.985 + Math.random() * 0.03
    const offset = sample ? 0 : take * 0.8
    take = (take + 1 + Math.floor(Math.random() * 5)) % 6
    function layer(at: number, duration: number, volume: number, balance: number) {
      const source = context.createBufferSource()
      source.buffer = sample ?? buffer
      source.playbackRate.value = rate
      const filter = context.createBiquadFilter()
      filter.frequency.value = Math.min(cutoff, context.sampleRate / 2)
      filter.Q.value = -3
      const level = context.createGain()
      level.gain.value = volume
      const stereo = context.createStereoPanner()
      if (at === 0) {
        stereo.channelCountMode = 'explicit'
        stereo.channelCount = 1
      }
      stereo.pan.value = balance
      source.connect(filter).connect(level).connect(stereo).connect(limiter)
      active.add(source)
      source.onended = () => {
        active.delete(source)
        stereo.disconnect()
      }
      source.start(start, offset + at, duration)
    }
    if (sample && sample === explosion) {
      layer(0, sample.duration, gain, pan)
      return
    }
    // Leave a short guard between the dry crack and its wider street reflections.
    layer(0, 0.19, gain, pan)
    layer(0.2, sample && sample === rifle ? 0.29 : 0.59, gain * echo, pan * 0.4)
  }

  function clipFor(shot: Shot) {
    if (shot.shotgun) {
      return scatter
    }
    if (shot.ak) {
      return rifle
    }
    if (shot.rpg) {
      return rocket
    }
    return shot.orb ? pulse : undefined
  }

  return {
    blast([x, y]: Point, [u, v]: Point) {
      const mix = shotMix(x - u, y - v)
      if (explosion && mix && context.state === 'running' && !document.hidden && active.size < 32) {
        play(mix, explosion)
      }
    },
    local(shot: Shot) {
      if (local && !document.hidden && (context.state === 'running' || !active.size)) {
        play(local, clipFor(shot))
      }
    },
    street: streetShots((mix, shot) => {
      if (context.state === 'running' && !document.hidden && active.size < 32) {
        play(mix, clipFor(shot))
      }
    }),
  }
}
