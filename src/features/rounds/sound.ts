// The first ten seconds contain the siren and descent. Start the second
// region only when the street sample confirms impact, even on a stalled link.
export function finaleSound(
  context: AudioContext,
  destination: AudioNode,
  clip: AudioBuffer,
  signal: AbortSignal
) {
  let source: AudioBufferSourceNode | undefined
  let blast = false
  let started = 0
  function stop() {
    source?.stop()
    source?.disconnect()
    source = undefined
  }
  signal.addEventListener('abort', stop, { once: true })
  return (elapsed?: number) => {
    if (elapsed === undefined || context.state !== 'running') {
      stop()
      return
    }
    const impact = elapsed >= 0
    const offset = Math.max(0, 10 + elapsed)
    const end = impact ? clip.duration : 10
    if (offset >= end) {
      stop()
      return
    }
    // Keep the explosion tail continuous even if street playback briefly slows.
    if (source && impact === blast && (impact || Math.abs(context.currentTime - started - offset) < 0.35)) {
      return
    }
    stop()
    source = context.createBufferSource()
    source.buffer = clip
    source.connect(destination)
    blast = impact
    started = context.currentTime - offset
    source.start(0, offset, end - offset)
  }
}
