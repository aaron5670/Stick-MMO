import type Phaser from 'phaser'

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

export function recoverAudio(
  { context, destination }: Phaser.Sound.WebAudioSoundManager,
  signal: AbortSignal
) {
  if (!ios) {
    return
  }
  // WebKit can leave resume() pending after a joystick drag. A native button
  // gives the player a tap target that won't also fire or move the character.
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'resume-audio'
  button.textContent = 'Tap for sound'
  button.hidden = true
  document.body.append(button)

  function resume() {
    if (signal.aborted || document.hidden || context.state === 'closed') {
      return
    }
    requestPlayback()
    if (context.state !== 'running') {
      context.resume().catch(() => undefined)
    }
  }

  // Check independently of resume promises and repeated touches. Even a
  // "running" context can have a frozen render clock (WebKit bug 263627).
  let previous = context.currentTime
  let restarted = false
  function checkClock() {
    if (document.hidden || context.state === 'closed') {
      return
    }
    const now = context.currentTime
    const moving = context.state === 'running' && now > previous
    previous = now
    button.hidden = moving
    if (moving) {
      restarted = false
    } else if (context.state === 'running' && !restarted) {
      restarted = true
      context
        .suspend()
        .then(resume)
        .catch(() => undefined)
    }
  }

  // Start a source inside the tap itself, even when WebKit reports running.
  button.addEventListener(
    'click',
    () => {
      const source = context.createBufferSource()
      source.buffer = context.createBuffer(1, 1, context.sampleRate)
      source.connect(destination)
      source.start()
    },
    { signal }
  )

  const timer = window.setInterval(checkClock, 500)
  signal.addEventListener(
    'abort',
    () => {
      window.clearInterval(timer)
      button.remove()
    },
    { once: true }
  )
  const options = { signal, capture: true, passive: true }
  for (const event of ['touchstart', 'touchend', 'pointerup', 'click', 'pageshow', 'focus']) {
    window.addEventListener(event, resume, options)
  }
  document.addEventListener('visibilitychange', resume, options)
}
