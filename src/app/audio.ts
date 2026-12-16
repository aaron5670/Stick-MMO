const ios = 'standalone' in navigator || /iPhone|iPad|iPod/u.test(navigator.userAgent)

// Request media playback before Phaser creates its shared AudioContext.
// WebKit's default ambient session follows the iPhone's Silent Mode switch.
export function requestPlayback() {
  if (!ios) {
    return
  }
  try {
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }
    if (audioSession && audioSession.type !== 'playback') {
      audioSession.type = 'playback'
    }
  } catch {
    // Older WebKit versions can refuse the session change. Keep normal Web Audio.
  }
}

export function recoverAudio(context: AudioContext, signal: AbortSignal) {
  if (!ios) {
    return
  }
  let timer: number | undefined
  function checkClock() {
    window.clearTimeout(timer)
    const start = context.currentTime
    // WebKit can report "running" while the render clock is frozen (bug 263627).
    timer = window.setTimeout(() => {
      if (signal.aborted || document.hidden || context.state !== 'running' || context.currentTime !== start) {
        return
      }
      context
        .suspend()
        .then(() => {
          if (!(signal.aborted || document.hidden)) {
            return context.resume()
          }
        })
        .catch(() => undefined)
    }, 300)
  }

  function resume() {
    if (document.hidden || context.state === 'closed') {
      return
    }
    requestPlayback()
    // WebKit can also report "interrupted" after the app loses focus.
    if (context.state === 'running') {
      checkClock()
    } else {
      // A foreground event may lack user activation. Retry inside the next gesture.
      context
        .resume()
        .then(checkClock)
        .catch(() => undefined)
    }
  }

  const options = { signal, capture: true, passive: true }
  window.addEventListener('touchstart', resume, options)
  window.addEventListener('touchend', resume, options)
  window.addEventListener('pageshow', resume, options)
  window.addEventListener('focus', resume, options)
  document.addEventListener('visibilitychange', resume, options)
}
