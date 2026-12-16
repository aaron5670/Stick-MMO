import type { StreetFrame } from '../../core/protocol.ts'
import { maxHp } from '../../core/protocol.ts'
import { healthDisplay } from './display.ts'
import './health.css'

function element(name: string) {
  const node = document.createElement('div')
  node.className = name
  return node
}

export function startHealth(signal: AbortSignal) {
  const root = element('player-health')
  const bar = element('health-bar')
  bar.setAttribute('role', 'meter')
  bar.setAttribute('aria-label', 'Health')
  bar.setAttribute('aria-valuemin', '0')
  bar.setAttribute('aria-valuemax', String(maxHp))
  const heart = element('health-heart')
  const track = element('health-track')
  const cells = Array.from({ length: 10 }, () => element('health-cell'))
  track.append(...cells)
  const value = element('health-value')
  bar.append(heart, track, value)
  const notice = element('respawn')
  notice.setAttribute('role', 'status')
  const number = element('health-loss')
  number.setAttribute('aria-hidden', 'true')
  root.append(bar, number, notice)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const display = healthDisplay()
  const cancel = () => {
    for (const animation of root.getAnimations({ subtree: true })) {
      animation.cancel()
    }
  }

  function impact(loss: number) {
    number.textContent = `−${loss}`
    // Replace the previous popup and jolt, but let each spent cell finish draining.
    for (const animation of root.getAnimations({ subtree: true })) {
      if (animation.id) {
        animation.cancel()
      }
    }
    number.animate(
      { opacity: [1, 1, 0], translate: reduced.matches ? 'none' : ['0 0', '6px -24px', '8px -20px'] },
      { duration: 760, id: 'loss' }
    )
    if (!reduced.matches) {
      bar.animate({ translate: ['3px 4px', '-3px -1px', '1px 1px', '0 0'] }, { duration: 210, id: 'jolt' })
      heart.animate(
        { filter: ['var(--pop)', 'none'], translate: ['0 -6px', '0 0'] },
        { duration: 180, id: 'flash' }
      )
    }
  }

  const update = (view?: StreetFrame) => {
    const state = display(view)
    if (!state) {
      return
    }
    const { hp, loss, seconds } = state
    const resetEffects = !(loss || seconds)
    if (resetEffects) {
      cancel()
    }
    bar.setAttribute('aria-valuenow', String(hp))
    bar.classList.toggle('critical', hp > 0 && hp < maxHp / 4)
    value.textContent = `${hp}/${maxHp}`
    for (const [i, cell] of cells.entries()) {
      const spent = i * maxHp >= hp * cells.length
      // Partial healing must clear the flash even on cells that stay empty.
      if (resetEffects || !spent || !cell.classList.contains('spent')) {
        cell.classList.toggle('hit', spent && loss > 0)
      }
      cell.classList.toggle('spent', spent)
    }
    if (loss) {
      impact(loss)
    }
    notice.hidden = !seconds
    notice.textContent = seconds ? `Defeated · Station Square in ${seconds}s` : ''
  }
  update()
  document.body.append(root)
  signal.addEventListener(
    'abort',
    () => {
      cancel()
      root.remove()
    },
    { once: true }
  )
  return update
}
