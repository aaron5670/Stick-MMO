import type Phaser from 'phaser'
import { distance } from '../../core/city/navigation.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { closestPlace, createTravel } from '../../core/city/travel.ts'
import type { CityLink, Footsteps, Pistol, Solo, StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import type { Cue } from './animation/acting.ts'
import alertSheet from './art/alert.png?inline'
import { scenery } from './art/scenery.ts'
import { paintCity } from './illustration.ts'
import { lockCamera } from './viewport.ts'
import './map.css'

export function loadCity(scene: Phaser.Scene) {
  scene.load.spritesheet('pedestrian-alert', alertSheet, { frameWidth: 56, frameHeight: 56 })
}

function icon(path: string) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>`
}

const pin = icon('M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0')
function controls() {
  const hud = document.createElement('section')
  hud.className = 'city'
  hud.setAttribute('aria-label', 'Rift City map')
  hud.innerHTML = `
 <div class="location">${pin}<span></span><button type="button" hidden>Ride cable car</button></div>
 <div class="map-hint">WASD or arrows to walk · Click or tap to shoot</div>`
  document.body.append(hud)
  const location = hud.querySelector('span')
  const hint = hud.querySelector('.map-hint')
  if (!(location && hint)) {
    throw new Error('Missing map controls')
  }
  const [ride] = hud.querySelectorAll('button')
  return { hud, location, hint, ride }
}

function keyboard(signal: AbortSignal, cancel: () => void) {
  const pressed = new Set<string>()
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return
      }
      if (event.key === 'Escape') {
        cancel()
      }
      pressed.add(event.key.toLowerCase())
    },
    { signal }
  )
  window.addEventListener('keyup', (event) => pressed.delete(event.key.toLowerCase()), { signal })
  window.addEventListener('blur', () => pressed.clear(), { signal })
  const down = (key: string, arrow: string) => Number(pressed.has(key) || pressed.has(`arrow${arrow}`))
  return (): Point => [down('d', 'right') - down('a', 'left'), down('s', 'down') - down('w', 'up')]
}

interface CityFeatures {
  cues?: ReadonlyMap<number, Cue>
  footsteps?: Footsteps
  link?: CityLink
  pistol: Pistol
  showHealth: (view: StreetFrame) => void
  solo: Solo
}

export function startCity(
  scene: Phaser.Scene,
  signal: AbortSignal,
  { pistol, link, solo, showHealth, cues, footsteps }: CityFeatures
) {
  const render = scenery(scene, signal)
  const travel = createTravel()
  const paint = paintCity(scene, travel, pistol.paint, footsteps)
  const ui = controls()
  const { follow, touch } = lockCamera(scene, signal, tap, pistol, ui.hud)
  let online = false
  let knockedOut = false
  let pending = 0
  let lastAxis: Point = [0, 0]
  let refresh = 0
  function callCar() {
    if (!knockedOut && travel.terminal && travel.ride() && online && link) {
      pending = link.send({ path: travel.path.slice(), ride: true })
      lastAxis = [0, 0]
    }
    ui.hint.remove()
  }
  function tap(offset: Point, primary: boolean) {
    const p: Point = [travel.feet[0] + offset[0], travel.feet[1] + offset[1]]
    if (primary && travel.terminal && distance([travel.cabin[0], travel.cabin[1] + 24], p) < 32) {
      callCar()
      return
    }
    pistol.fire(offset)
  }
  const axis = keyboard(signal, () => {
    travel.stop()
    if (online && link) {
      pending = link.send({ axis: [0, 0] })
    }
  })
  ui.ride.onclick = callCar
  function step(now: number, dt: number, input: Point) {
    const view = link?.sample()
    if (!(view && link)) {
      online = false
      lastAxis = [0, 0]
      return solo.advance(travel, dt, input)
    }
    if (!online) {
      solo.reset()
      travel.stop()
      pending = 0
      online = true
    }
    if (view.hp === 0) {
      lastAxis = [0, 0]
      travel.stop()
      pending = 0
    } else if (distance(input, lastAxis) || ((input[0] || input[1]) && now >= refresh)) {
      pending = link.send({ axis: input })
      lastAxis = input
      refresh = now + 200
      travel.stop()
    }
    travel.sync(
      view.feet,
      (view.tick * tickMs) / 1000,
      view.riding,
      view.waiting,
      view.ack >= pending ? view.remaining : undefined
    )
    return view
  }

  function update(time: number, delta: number) {
    const dt = Math.min(delta, 80) / 1000
    const input = touch.axis() ?? axis()
    if (input[0] || input[1]) {
      ui.hint.remove()
    }
    const view = step(time, dt, input)
    knockedOut = view.hp === 0
    touch.suspend(knockedOut || travel.riding)
    showHealth(view)
    const focus = travel.riding ? travel.cabin : travel.feet
    follow(focus)
    paint(dt, render(focus), view, cues)
    let { name } = closestPlace(travel.feet)
    if (travel.riding) {
      name = 'Cable Car'
    }
    if (travel.waiting) {
      name = 'Waiting for cabin…'
    }
    if (ui.location.textContent !== name) {
      ui.location.textContent = name
    }
    const hidden = knockedOut || !travel.terminal || travel.waiting || travel.riding
    if (ui.ride.hidden !== hidden) {
      ui.ride.hidden = hidden
    }
    const busy = String(!!travel.path.length || travel.waiting || travel.riding)
    if (ui.location.ariaBusy !== busy) {
      ui.location.ariaBusy = busy
    }
  }
  scene.events.on('update', update)
  signal.addEventListener(
    'abort',
    () => {
      scene.events.off('update', update)
      ui.hud.remove()
    },
    { once: true }
  )
}
