import type Phaser from 'phaser'
import type { Scores } from '../../core/protocol.ts'
import { floatingCrown } from './crown.ts'
import { standings } from './rank.ts'
import './leaderboard.css'

export function startLeaderboard(scene: Phaser.Scene, signal: AbortSignal) {
  let leader: number | undefined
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
  panel.append(list, hint)
  document.body.append(button, panel)
  button.addEventListener('click', () => panel.showModal())
  panel.addEventListener('keydown', (event) => event.stopPropagation())
  signal.addEventListener(
    'abort',
    () => {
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
    showCrown: floatingCrown(scene, () => leader),
  }
}
