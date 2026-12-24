import type { Point } from '../../core/city/rift-city.ts'
import { bounds } from '../../core/city/rift-city.ts'
import './minimap.css'

export function startMinimap(
  signal: AbortSignal,
  draw: (detailed: boolean) => HTMLCanvasElement,
  onOpen: () => void
) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'minimap'
  button.setAttribute('aria-label', 'Open city map')
  button.setAttribute('aria-haspopup', 'dialog')
  button.innerHTML = '<span class="map-surface"><i class="map-dot"></i></span>'
  const [preview] = button.querySelectorAll('span')
  preview.style.backgroundImage = `url(${draw(false).toDataURL()})`

  const panel = document.createElement('dialog')
  panel.className = 'city-plan'
  panel.setAttribute('aria-labelledby', 'map-title')
  panel.setAttribute('aria-describedby', 'map-place')
  panel.innerHTML = `<header><h2 id="map-title">Rift City</h2>
    <span id="map-place"></span>
    <form method="dialog"><button type="submit" aria-label="Close city map">×</button></form></header>
    <div class="map-surface">
      <b class="town">Old Town</b><b class="works">The Works</b>
      <b class="house">House Island</b>
      <b class="strip">The Strip</b><b class="estates">The Estates</b>
      <i class="map-dot"></i>
    </div>
    <footer>The casino paid to look bigger.</footer>`
  const [place] = panel.querySelectorAll('span')
  const [plan] = panel.querySelectorAll('div')
  document.body.append(button, panel)
  // Browsers can omit click for a second thumb while a stick has pointer capture.
  button.addEventListener('pointerup', (event) => {
    if (
      event.pointerType === 'touch' &&
      !event.isPrimary &&
      button.contains(document.elementFromPoint(event.clientX, event.clientY))
    ) {
      button.click()
    }
  })
  button.addEventListener('click', (event) => {
    if (!plan.querySelector('canvas')) {
      plan.prepend(draw(true))
    }
    if (event.detail) {
      button.blur()
    }
    onOpen()
    panel.showModal()
  })
  panel.addEventListener('keydown', (event) => event.stopPropagation())
  panel.addEventListener('click', (event) => {
    if (event.target === panel) {
      panel.close()
    }
  })
  signal.addEventListener(
    'abort',
    () => {
      panel.close()
      panel.remove()
      button.remove()
    },
    { once: true }
  )

  let last: Point | undefined
  return {
    get open() {
      return panel.open
    },
    update(point?: Point, name = '') {
      if (button.hidden !== !point) {
        button.hidden = !point
      }
      if (!point) {
        if (panel.open) {
          panel.close()
        }
        return
      }
      if (place.textContent !== name) {
        place.textContent = name
      }
      if (last && last[0] === point[0] && last[1] === point[1]) {
        return
      }
      last = point
      for (const surface of [preview, plan]) {
        surface.style.setProperty('--x', `${(100 * point[0]) / bounds.width}%`)
        surface.style.setProperty('--y', `${(100 * point[1]) / bounds.height}%`)
      }
    },
  }
}
