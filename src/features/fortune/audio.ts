import type Phaser from 'phaser'
import type { FortuneView } from '../../core/city/fortune.ts'
import { bonusTime, spinTime, wedges } from '../../core/city/fortune.ts'

// Cue from the room clock. Missed frames must never queue a backlog of clicks.
function pulse(v: FortuneView) {
  if (v.phase === 'spinning') {
    const ticks = 4 * wedges.length + v.from - v.wedge
    return Math.round(ticks * (v.remaining / spinTime) ** 3)
  }
  if (v.phase === 'bonus') {
    const interval = [310, 425, 530, 155][wedges[v.wedge] - 4]
    return Math.floor((bonusTime - v.remaining) / interval)
  }
  if (v.phase === 'betting' && v.remaining <= 5000) {
    return Math.ceil(v.remaining / 1000)
  }
  return 0
}

export function audio(scene: Phaser.Scene) {
  let last = ''
  const voices = new Set<OscillatorNode>()
  function stop() {
    last = ''
    for (const osc of voices) {
      osc.stop()
    }
    voices.clear()
  }
  function play(v: FortuneView, id: number) {
    const { sound } = scene
    if (!('context' in sound) || sound.context.state !== 'running') {
      return
    }
    const beat = pulse(v)
    const key = `${v.round}/${v.phase}/${beat}`
    if (last === key) {
      return
    }
    const fresh = !last.startsWith(`${v.round}/${v.phase}/`)
    last = key
    const ctx = sound.context
    const note = (hz: number, end: number, duration: number, delay = 0, level = 0.07) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const now = ctx.currentTime + delay
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(hz, now)
      osc.frequency.exponentialRampToValueAtTime(end, now + duration)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(level, now + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      osc.connect(gain).connect(sound.destination)
      voices.add(osc)
      osc.onended = () => {
        voices.delete(osc)
        osc.disconnect()
        gain.disconnect()
      }
      osc.start(now)
      osc.stop(now + duration)
    }
    function sting(notes: number[]) {
      for (const [i, n] of notes.entries()) {
        note(n * 0.96, n, 0.39, i * 0.104, 0.1)
        note(n / 2, n / 2, 0.45, i * 0.104, 0.082)
      }
    }
    cue(v, id, beat, fresh, note, sting)
  }
  return { play, stop }
}

function cue(
  v: FortuneView,
  id: number,
  beat: number,
  fresh: boolean,
  note: (hz: number, end: number, duration: number) => void,
  sting: (notes: number[]) => void
) {
  if (v.phase === 'result') {
    const net = v.seats.find((s) => s.id === id)?.net ?? 0
    sting(net > 0 ? [392, 494, 587, 784, 988, 1175] : [294, 277, 262, 165])
  } else if (v.phase === 'bonus') {
    if (fresh) {
      sting([330, 440, 554, 660])
    }
    const pitch = [550, 600 + beat * 60, 180 + beat * 26, 235][wedges[v.wedge] - 4]
    note(pitch, pitch * 0.45, 0.157)
  } else if (v.phase === 'spinning') {
    note(840, 180, 0.055)
    if (fresh) {
      note(120, 670, 0.52)
    }
  } else if (v.phase === 'pick') {
    sting([440, 660, 880])
  } else if (beat) {
    note(560, 550, 0.17)
  } else if (fresh && !v.remaining) {
    sting([392, 494, 587])
  }
}
