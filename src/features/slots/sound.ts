import type Phaser from 'phaser'
import type { Film } from './film.ts'

const tunes = {
  cash: [784, 988, 1175, 1568],
  miss: [330, 294, 277, 138],
  win: [523, 659, 784, 1047, 1319, 1568],
  jackpot: [523, 659, 784, 1047, 1319, 1568, 2093, 1568, 2093],
}

export function score(scene: Phaser.Scene) {
  const { sound } = scene
  const voices = new Set<OscillatorNode>()
  function note(hz: number, end: number, duration: number, delay = 0) {
    if (!('context' in sound) || sound.context.state !== 'running') {
      return
    }
    const ctx = sound.context
    const wave = ctx.createOscillator()
    const gain = ctx.createGain()
    const at = ctx.currentTime + delay
    wave.type = 'triangle'
    wave.frequency.setValueAtTime(hz, at)
    wave.frequency.exponentialRampToValueAtTime(end, at + duration)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(0.14, at + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    wave.connect(gain).connect(sound.destination)
    voices.add(wave)
    wave.onended = () => {
      voices.delete(wave)
      wave.disconnect()
      gain.disconnect()
    }
    wave.start(at)
    wave.stop(at + duration)
  }
  function stop() {
    for (const wave of voices) {
      wave.stop()
    }
    voices.clear()
  }
  return {
    note,
    stop,
    play(kind: Film) {
      note(190, 38, 0.44)
      for (const [i, hz] of tunes[kind].entries()) {
        note(hz, kind === 'miss' ? hz * 0.68 : hz, 0.45, i * 0.115)
      }
    },
  }
}
