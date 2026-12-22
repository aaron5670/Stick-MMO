import type Phaser from 'phaser'
import type { Point } from '../../core/city/rift-city.ts'
import type { WheelAction } from '../../core/city/roulette.ts'
import { createWheel, nearWheel, rail } from '../../core/city/roulette.ts'
import type { Pen } from '../../core/ink.ts'
import type { CityLink } from '../../core/protocol.ts'
import { panel } from './panel.ts'
import { eyeball } from './wheel.ts'
import './roulette.css'

export function startRoulette(scene: Phaser.Scene, signal: AbortSignal, link?: CityLink) {
  const local = createWheel()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let time = 0
  const prompt = document.createElement('button')
  prompt.className = 'wheel-prompt'
  prompt.hidden = true
  function send(action: WheelAction) {
    if (link?.latest()) {
      link.roulette(action)
    } else {
      local.command(0, action, time)
    }
  }
  const show = panel(scene, send)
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
  function close() {
    prompt.remove()
    prompt.hidden = true
    local.leave(0, time)
    show.close()
  }
  signal.addEventListener('abort', close, { once: true })
  function update(feet: Point, dt: number) {
    time += dt * 1000
    const live = link?.latest()
    if (!live) {
      local.advance(time)
    }
    const v = live?.roulette ?? local.view(0, time)
    const me = v.guests.find((g) => g.id === (live?.id ?? 0))
    prompt.hidden = !!me || !nearWheel(feet)
    if (me) {
      show.update(v, me, reduced.matches ? 0 : time / 1000, reduced.matches)
      return true
    }
    show.close()
    offer(!!live && !live.roulette?.capacity, v.guests.length)
    return false
  }
  function offer(old: boolean, count: number) {
    if (!prompt.hidden) {
      if (!prompt.isConnected) {
        document.body.append(prompt)
      }
      prompt.disabled = old || count >= rail.length
      const seats = `${count}/${rail.length}`
      const label = old ? 'Unavailable' : `${seats}${prompt.disabled ? ' · Full' : ''}`
      prompt.textContent = `${matchMedia('(pointer:coarse)').matches ? '' : '[E] '}Roulette · ${label}`
    }
  }
  function paint(p: Pen) {
    eyeball(p, 422, 477, reduced.matches ? 0 : time / 1000, 125)
    if (prompt.hidden) {
      return
    }
    const pos = p.c.getTransform().transformPoint({ x: 490, y: 524 })
    prompt.style.left = `${Math.max(110, Math.min(p.c.canvas.width - 110, pos.x))}px`
    prompt.style.top = `${Math.max(82, pos.y)}px`
  }
  return { update, paint, close }
}
