import type Phaser from 'phaser'
import type { Point } from '../../core/city/rift-city.ts'
import { killLimit } from '../../core/city/round.ts'
import type { Scores, StreetFrame } from '../../core/protocol.ts'
import { floatingCrown } from './crown.ts'
import { crownDirection } from './direction.ts'
import { standings } from './rank.ts'
import './direction.css'
import './leaderboard.css'

export function startLeaderboard(scene: Phaser.Scene, signal: AbortSignal) {
  let leader: number | undefined
  const arrow = document.createElement('div')
  arrow.className = 'crown-arrow'
  arrow.hidden = true
  arrow.setAttribute('role', 'img')
  arrow.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 2 30 26 16 21 2 26Z" fill="#ffd229" stroke="#261718" stroke-width="3" stroke-linejoin="round"/>
    <path d="M16 6 16 13 7 21Z" fill="#fff4aa"/>
    <path d="M16 6 25 21 16 18Z" fill="#ed8c0c"/>
    <circle cx="16" cy="21" r="4" fill="#ff4451" stroke="#261718" stroke-width="2"/>
  </svg>`
  const crown = floatingCrown(scene, () => leader)
  const button = document.createElement('button')
  button.className = 'score-button'
  button.type = 'button'
  button.setAttribute('aria-haspopup', 'dialog')
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M5 2h14v2h4v5h-2v2h-4v2h-2v2h-2v3h4v2h2v2H5v-2h2v-2h4v-3H9v-2H7v-2H3V9H1V4h4zm0 4H3v2h2zm14 0v2h2V6z"/>
    <path fill="#fff5bc" d="M7 4h2v5H7z"/></svg>`
  const value = document.createElement('span')
  button.append(value)
  const panel = document.createElement('dialog')
  panel.className = 'leaderboard'
  panel.setAttribute('aria-labelledby', 'ranking-title')
  panel.innerHTML = `<header><h2 id="ranking-title">Leaderboard</h2>
    <form method="dialog"><button aria-label="Close leaderboard" type="submit">×</button></form></header>
    <div class="score-columns"><span>Rank</span><span>Player</span><span>Points</span></div>`
  const list = document.createElement('ol')
  const hint = document.createElement('p')
  hint.textContent = 'NPC kills earn 1 point. Take a defeated player’s points. Lose yours on death.'
  const progress = document.createElement('p')
  panel.append(list, progress, hint)
  document.body.append(button, panel, arrow)
  button.addEventListener('click', () => panel.showModal())
  panel.addEventListener('keydown', (event) => event.stopPropagation())
  signal.addEventListener(
    'abort',
    () => {
      arrow.remove()
      panel.remove()
      button.remove()
    },
    { once: true }
  )

  function update(self: number, scores: Scores) {
    const ranked = standings(scores)
    leader = ranked[0]?.points ? ranked[0].id : undefined
    const rows = ranked.map(({ id, points, rank }) => {
      const row = document.createElement('li')
      const place = document.createElement('b')
      const name = document.createElement('span')
      const score = document.createElement('strong')
      place.textContent = `#${rank}`
      name.textContent = id ? `Player ${id}` : 'You'
      score.textContent = String(points)
      if (id === self) {
        row.setAttribute('aria-current', 'true')
        if (id) {
          name.append(' (you)')
        }
        value.textContent = String(points)
        button.setAttribute('aria-label', `Leaderboard, rank ${rank}, points ${points}`)
      }
      row.append(place, name, score)
      return row
    })
    list.replaceChildren(...rows)
  }
  update(0, [[0, 0]])
  return {
    showScores: update,
    showKills(kills = 0) {
      const text = `Round kills: ${kills}/${killLimit} • First to ${killLimit} wins`
      if (progress.textContent !== text) {
        progress.textContent = text
      }
    },
    showCrown(view: StreetFrame, feet: Point, riding: boolean) {
      crown(view, feet, riding)
      const direction = crownDirection(leader, view, scene.cameras.main.worldView)
      if (direction !== arrow.dataset.direction) {
        arrow.hidden = !direction
        if (direction) {
          arrow.dataset.direction = direction
          arrow.setAttribute('aria-label', `Leader to the ${direction}`)
        } else {
          delete arrow.dataset.direction
        }
      }
    },
  }
}
