import type Phaser from 'phaser'
import { distance } from '../../core/city/navigation.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { closestPlace, createTravel } from '../../core/city/travel.ts'
import type { CityLink, Footsteps, Pistol, Solo, StreetFrame, StreetView } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import type { Cue } from './animation/acting.ts'
import alertSheet from './art/alert.png'
import { loadDistricts } from './art/buildings.ts'
import { cityPlan } from './art/plan.ts'
import { scenery } from './art/scenery.ts'
import { paintCity } from './illustration.ts'
import { crossings } from './life/crossings.ts'
import { sideline } from './life/industry.ts'
import { landmarks } from './life/landmarks.ts'
import { reactions } from './life/reactions.ts'
import { shows } from './life/shows.ts'
import { stage } from './life/stage.ts'
import { stories } from './life/stories.ts'
import streetSheet from './life/street.png'
import { traffic } from './life/traffic.ts'
import { weather } from './life/weather.ts'
import { movementPrediction } from './prediction.ts'
import { lockCamera } from './viewport.ts'
import './map.css'

export function loadCity(scene: Phaser.Scene) {
  loadDistricts(scene)
  scene.load.image('street-fx', streetSheet)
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
 <div class="map-hint">WASD or arrows to walk · Hold mouse or Space to shoot</div>`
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
  return {
    axis: (): Point => [down('d', 'right') - down('a', 'left'), down('s', 'down') - down('w', 'up')],
    clear: () => pressed.clear(),
  }
}

interface CityFeatures {
  casino: {
    approachDoor: (dt: number, position: Point, input: Point, view: StreetFrame) => void
    update: (dt: number, input: Point, walkIn: (progress: number) => void) => boolean
  }
  cues?: ReadonlyMap<number, Cue>
  footsteps?: Footsteps
  link?: CityLink
  minimap: (
    draw: (detailed: boolean) => HTMLCanvasElement,
    onOpen: () => void
  ) => {
    open: boolean
    update: (point?: Point, name?: string) => void
  }
  pistol: Pistol
  showAk: (view: StreetFrame, feet: Point, riding: boolean) => void
  showCrown: (view: StreetFrame, feet: Point, riding: boolean) => void
  showHealth: (view: StreetFrame) => void
  showHearts: (view: StreetFrame, feet: Point) => void
  showOrb: (view: StreetFrame, feet: Point, riding: boolean) => void
  showRpg: (view: StreetFrame, feet: Point, riding: boolean) => void
  showShotgun: (view: StreetFrame, feet: Point, riding: boolean) => void
  solo: Solo
}

export function startCity(
  scene: Phaser.Scene,
  signal: AbortSignal,
  {
    casino,
    minimap,
    pistol,
    link,
    solo,
    showCrown,
    showHealth,
    showHearts,
    showOrb,
    showAk,
    showShotgun,
    showRpg,
    cues,
    footsteps,
  }: CityFeatures
) {
  const render = scenery(scene, signal)
  const life = stage(scene, signal)
  const react = reactions()
  const story = stories()
  const travel = createTravel()
  const prediction = movementPrediction(travel.nav)
  const { paint, walkIn } = paintCity(scene, travel, pistol.paint, footsteps)
  const ui = controls()
  const { follow, touch } = lockCamera(scene, signal, board, pistol, ui.hud)
  let alarm = false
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
  function board(offset: Point) {
    const p: Point = [travel.feet[0] + offset[0], travel.feet[1] + offset[1]]
    if (travel.terminal && distance([travel.cabin[0], travel.cabin[1] + 24], p) < 32) {
      callCar()
      return true
    }
    return false
  }
  const { axis, clear } = keyboard(signal, () => {
    travel.stop()
    if (online && link) {
      lastAxis = [0, 0]
      pending = link.send({ axis: lastAxis })
    }
  })
  const map = minimap(
    (detailed) => cityPlan(scene, detailed),
    () => {
      clear()
      touch.update(true, {})
      pistol.holster()
    }
  )
  ui.ride.onclick = callCar
  function localFeet(view: StreetView, latest: StreetView, now: number) {
    // Keep boarding, the cabin and the respawn transition on the street clock.
    // Only ordinary steering can move ahead of confirmed positions.
    if (
      view.hp === 0 ||
      latest.hp === 0 ||
      view.riding ||
      latest.riding ||
      travel.path.length ||
      travel.waiting ||
      view.remaining
    ) {
      prediction.reset()
      return latest.hp === 0 ? latest.feet : view.feet
    }
    return prediction.sample(latest, now, lastAxis, pending)
  }
  function step(now: number, dt: number, input: Point) {
    const view = link?.sample()
    const latest = link?.latest()
    if (!(view && latest && link)) {
      online = false
      lastAxis = [0, 0]
      return solo.advance(travel, dt, input)
    }
    if (!online) {
      solo.reset()
      travel.stop()
      prediction.reset()
      pending = 0
      online = true
    }
    if (view.hp === 0 || latest.hp === 0) {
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
      localFeet(view, latest, now),
      (view.tick * tickMs) / 1000,
      view.riding,
      view.waiting,
      view.ack >= pending ? view.remaining : undefined
    )
    return view
  }

  function update(time: number, delta: number) {
    const dt = Math.min(delta, 80) / 1000
    if (casino.update(dt, axis(), walkIn)) {
      map.update()
      touch.update(true, {})
      lastAxis = [0, 0]
      prediction.reset()
      return
    }
    const input = touch.axis() ?? axis()
    if (input[0] || input[1]) {
      ui.hint.remove()
    }
    const view = step(time, dt, input)
    knockedOut = view.hp === 0
    touch.update(knockedOut || travel.riding || map.open, view)
    showHealth(view)
    showCrown(view, travel.feet, travel.riding)
    showHearts(view, travel.feet)
    showOrb(view, travel.feet, travel.riding)
    showAk(view, travel.feet, travel.riding)
    showShotgun(view, travel.feet, travel.riding)
    showRpg(view, travel.feet, travel.riding)
    const focus = travel.riding ? travel.cabin : travel.feet
    follow(focus)
    const ms = view.tick * tickMs
    const t = ms / 1000
    const { fired, available } = paint(dt, render(focus, t, alarm), view, cues)
    life.begin(focus, ms, available)
    weather(life, focus, t)
    const response = react(life, view, focus, travel.stride, fired)
    alarm = response.scared
    landmarks(life, t, focus, response)
    shows(life, t, view)
    sideline(life, t, focus)
    traffic(life, t, focus)
    crossings(life, t, focus, travel.cabin)
    story(life, t, focus)
    life.end()
    casino.approachDoor(dt, travel.feet, input, view)
    const name = updateLocation()
    map.update(knockedOut || view.finale ? undefined : focus, name)
  }
  function updateLocation() {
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
    return name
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
