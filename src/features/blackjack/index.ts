import type Phaser from 'phaser'
import type { Play, Seat } from '../../core/city/blackjack.ts'
import { createBlackjack, nearbyTable, tables } from '../../core/city/blackjack.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Pen } from '../../core/ink.ts'
import type { CityLink } from '../../core/protocol.ts'
import { controls } from './controls.ts'
import { felt, profit } from './felt.ts'
import { floor } from './stage.ts'
import './table.css'

function audio(scene: Phaser.Scene) {
  const { sound } = scene
  return (hz: number, end: number, duration = 0.11) => {
    if (!('context' in sound) || sound.context.state !== 'running') {
      return
    }
    const ctx = sound.context
    const wave = ctx.createOscillator()
    const gain = ctx.createGain()
    const at = ctx.currentTime
    wave.type = 'triangle'
    wave.frequency.setValueAtTime(hz, at)
    wave.frequency.exponentialRampToValueAtTime(end, at + duration)
    gain.gain.setValueAtTime(0.085, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    wave.connect(gain).connect(sound.destination)
    wave.onended = () => {
      wave.disconnect()
      gain.disconnect()
    }
    wave.start(at)
    wave.stop(at + duration)
  }
}

export function startBlackjack(scene: Phaser.Scene, signal: AbortSignal, link?: CityLink) {
  const solo = createBlackjack()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const prompt = document.createElement('button')
  prompt.type = 'button'
  prompt.className = 'bj-prompt'
  prompt.hidden = true
  const dialog = document.createElement('dialog')
  dialog.className = 'blackjack'
  const canvas = document.createElement('canvas')
  canvas.tabIndex = -1
  dialog.append(canvas)
  const show = felt(canvas)
  const note = audio(scene)
  let time = 0
  let feet: Point = [0, 0]
  let view = solo.view(0, feet, 0)
  let since = 0
  let previous = ''
  let beat = -1
  const zoom = { value: 0.86 }
  function send(play: Play) {
    if (!scene.sys.isActive()) {
      return
    }
    const decision = { play, tier: view.tier, round: view.round, step: view.step }
    if (link?.latest()) {
      link.blackjack(decision)
    } else {
      solo.command(0, feet, decision, time * 1000)
    }
  }
  const bar = controls(dialog, send)
  prompt.onclick = () => send('join')
  dialog.oncancel = (event) => {
    event.preventDefault()
    bar.exit.click()
  }
  window.addEventListener(
    'keydown',
    (event) => {
      if (
        !prompt.hidden &&
        event.code === 'KeyE' &&
        !event.repeat &&
        !(event.ctrlKey || event.metaKey || event.altKey)
      ) {
        prompt.click()
      }
    },
    { signal }
  )
  function hide() {
    scene.tweens.killTweensOf(zoom)
    dialog.close()
    dialog.remove()
    previous = ''
  }
  function close() {
    prompt.hidden = true
    prompt.remove()
    solo.leave(0, time * 1000)
    if (dialog.open) {
      hide()
    }
  }
  signal.addEventListener('abort', close, { once: true })

  function present(me: Seat) {
    if (!dialog.open) {
      dialog.setAttribute('aria-label', `${tables[view.tier].name} Blackjack`)
      document.body.append(dialog)
      dialog.showModal()
      canvas.focus({ preventScroll: true })
      zoom.value = reduced.matches ? 1 : 0.86
      if (!reduced.matches) {
        scene.tweens.add({ targets: zoom, value: 1, duration: 350, ease: 'Cubic.easeOut' })
      }
    }
    const elapsed = playSound(me)
    canvas.style.transform = `scale(${zoom.value})`
    show(view, me, time, elapsed, reduced.matches)
    bar.update(view, me, reduced.matches ? 0 : time)
  }
  function cue(me: Seat) {
    if (view.phase === 'result') {
      note(380, profit(me) > 0 ? 1440 : 78, 0.48)
    } else if (view.turn === me.id) {
      note(480, 1080, 0.22)
    } else if (view.phase === 'play' || view.phase === 'dealer') {
      note(700, 180)
    }
  }
  function playSound(me: Seat) {
    const state = [view.phase, view.step, view.dealer.length].join('/')
    if (previous !== state) {
      since = time
      previous = state
      beat = -1
      cue(me)
    }
    const elapsed = time - since
    if (view.phase === 'deal' && beat !== Math.floor(elapsed / 0.16)) {
      beat = Math.floor(elapsed / 0.16)
      if (beat < 2 * (1 + view.seats.filter((s) => s.hands.length).length)) {
        note(930, 180, 0.07)
      }
    }
    return elapsed
  }

  function update(position: Point, dt: number) {
    feet = position
    time += dt
    const live = link?.latest()
    if (!live) {
      solo.advance(time * 1000)
    }
    const snapshot = live?.blackjack
    const outdated = !!live && snapshot?.tier === undefined
    view = snapshot && !outdated ? snapshot : solo.view(0, feet, time * 1000)
    const me = view.seats.find((seat) => seat.id === (live?.id ?? 0))
    prompt.hidden = !!me || nearbyTable(feet) !== view.tier
    if (me) {
      present(me)
      return true
    }
    if (dialog.open) {
      hide()
    }
    if (!prompt.hidden) {
      offer(outdated)
    }
    return false
  }
  function offer(outdated: boolean) {
    if (!prompt.isConnected) {
      document.body.append(prompt)
    }
    prompt.disabled = view.seats.length >= tables[view.tier].seats.length || outdated
    const prefix = matchMedia('(pointer:coarse)').matches ? '' : '[E] '
    const title = view.tier ? tables[view.tier].name : 'Blackjack'
    const count = prompt.disabled ? 'Full' : `${view.seats.length}/3`
    prompt.textContent = outdated ? 'Table closed' : `${prefix}${title} · ${count}`
  }
  function paint(p: Pen) {
    floor(p, reduced.matches ? 0 : time)
    if (!prompt.hidden) {
      const [x, y] = tables[view.tier].prompt
      const anchor = p.c.getTransform().transformPoint({ x, y })
      const edge = prompt.offsetWidth / 2 + 6
      prompt.style.left = `${Math.max(edge, Math.min(p.c.canvas.width - edge, anchor.x))}px`
      const top = view.tier && anchor.y < 60 ? p.c.canvas.height - 80 : Math.max(83, anchor.y)
      prompt.style.top = `${top}px`
    }
  }
  return { close, update, paint }
}
