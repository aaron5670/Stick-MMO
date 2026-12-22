import type Phaser from 'phaser'
import type { FortuneAction, FortuneView } from '../../core/city/fortune.ts'
import { createFortune, nearFortune } from '../../core/city/fortune.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Pen } from '../../core/ink.ts'
import type { CityLink } from '../../core/protocol.ts'
import { artist, floor } from './art.ts'
import { controls } from './panel.ts'
import './show.css'

function audio(scene: Phaser.Scene) {
  let last = ''
  return (v: FortuneView) => {
    const { sound } = scene
    const beat = v.phase === 'spinning' ? Math.floor((v.remaining / 550) ** 2) : 0
    const key = `${v.round}/${v.phase}/${beat}`
    if (last === key || !('context' in sound) || sound.context.state !== 'running') {
      return
    }
    last = key
    const ctx = sound.context
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const now = ctx.currentTime
    const rise = v.phase === 'bonus' || v.phase === 'result'
    const length = beat ? 0.065 : 0.35
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(beat ? 230 : 470, now)
    osc.frequency.exponentialRampToValueAtTime(rise ? 1400 : 130, now + length)
    gain.gain.setValueAtTime(0.1, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
    osc.connect(gain).connect(sound.destination)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
    }
    osc.start()
    osc.stop(now + length)
  }
}
export function startFortune(scene: Phaser.Scene, signal: AbortSignal, link?: CityLink) {
  const local = createFortune()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let time = 0
  const prompt = document.createElement('button')
  prompt.className = 'fortune-prompt'
  prompt.hidden = true
  const d = document.createElement('dialog')
  d.className = 'fortune'
  d.setAttribute('aria-label', 'Wheel of Filth')
  d.innerHTML = `<header><h1>Wheel <i>of</i> <em>Filth</em></h1><div class="ff-count"></div><button>Leave show</button></header>
 <section><canvas></canvas><q></q></section>
 <main><div class="ff-display"><div class="ff-boost"></div><div class="ff-history"></div></div>
 <div class="ff-seats"></div>
 <div class="ff-turn"><h2 role="status"></h2><time></time></div><small></small></main>`
  const canvas = d.querySelector('canvas') as HTMLCanvasElement
  const draw = artist(canvas)
  const sound = audio(scene)
  const zoom = { value: 1 }
  function send(action: FortuneAction) {
    if (link?.latest()) {
      link.fortune(action)
    } else {
      local.command(0, action, time)
    }
  }
  const show = controls(d, send)
  const exit = d.querySelector('button') as HTMLButtonElement
  exit.onclick = () => send('leave')
  d.oncancel = (e) => {
    e.preventDefault()
    exit.click()
  }
  prompt.onclick = () => send('join')
  window.addEventListener(
    'keydown',
    (e) => {
      if (!prompt.hidden && e.code === 'KeyE' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
        prompt.click()
      }
    },
    { signal }
  )
  function hide() {
    if (!d.open) {
      return
    }
    scene.tweens.killTweensOf(zoom)
    d.close()
    d.remove()
  }
  function close() {
    prompt.remove()
    prompt.hidden = true
    local.leave(0, time)
    hide()
  }
  signal.addEventListener('abort', close, { once: true })
  function open() {
    if (d.open) {
      return
    }
    document.body.append(d)
    d.showModal()
    d.focus()
    zoom.value = reduced.matches ? 1 : 0.6
    if (!reduced.matches) {
      scene.tweens.add({ targets: zoom, value: 1, duration: 480, ease: 'Back.easeOut' })
    }
  }
  function update(feet: Point, dt: number) {
    time += dt * 1000
    const live = link?.latest()
    if (!live) {
      local.advance(time)
    }
    const v = live?.fortune ?? local.view(0, time)
    const id = live?.id ?? 0
    const me = v.seats.some((s) => s.id === id)
    prompt.hidden = me || !nearFortune(feet)
    if (me) {
      open()
      show(v, id, !!live)
      sound(v)
      canvas.style.transform = `scale(${zoom.value})`
      draw(v, reduced.matches ? 0 : time / 1000, reduced.matches, id)
      return true
    }
    hide()
    if (!prompt.hidden) {
      offer(v, !!live && !live.fortune)
    }
    return false
  }
  function offer(v: FortuneView, old: boolean) {
    if (!prompt.isConnected) {
      document.body.append(prompt)
    }
    const count = v.seats.filter((s) => s.id >= 0).length
    prompt.disabled = old || count === 3
    const label = prompt.disabled ? 'Full' : `${count}/3`
    prompt.textContent = `${matchMedia('(pointer:coarse)').matches ? '' : '[E] '}Wheel of Filth 18+ · ${link?.latest() ? label : 'Solo'}`
  }
  function paint(p: Pen) {
    floor(p, reduced.matches ? 0 : time / 1000, !prompt.hidden)
    if (prompt.hidden) {
      return
    }
    const pos = p.c.getTransform().transformPoint({ x: 1010, y: 132 })
    prompt.style.left = `${Math.max(140, Math.min(p.c.canvas.width - 140, pos.x))}px`
    prompt.style.top = `${Math.max(80, pos.y)}px`
  }
  return { update, paint, close }
}
