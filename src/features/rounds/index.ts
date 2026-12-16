import type Phaser from 'phaser'
import { killLimit } from '../../core/city/round.ts'
import type { Finale, StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'
import track from './finale.wav?url'
import sheet from './nuke.png'
import { finaleSound } from './sound.ts'
import './round.css'

export function loadRounds(scene: Phaser.Scene) {
  if ('context' in scene.sound) {
    scene.load.audio('finale', track)
  }
}

export function startRounds(scene: Phaser.Scene, signal: AbortSignal) {
  const clip: AudioBuffer | undefined = scene.cache.audio.get('finale')
  const sound =
    clip && 'context' in scene.sound
      ? finaleSound(scene.sound.context, scene.sound.destination, clip, signal)
      : undefined
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const image = new Image()
  image.src = sheet
  const stage = document.createElement('div')
  stage.className = 'finale'
  stage.hidden = true
  stage.innerHTML = `<canvas width="240" height="192"></canvas>
 <div class="payload"><svg viewBox="0 0 20 34" fill="#171429">
 <path d="M0 0h4v3h12V0h4v11h-4v3h2v13h-2v3h-3v3H7v-3H4v-3H2V14h2v-3H0Z"/>
 <path fill="#ffa125" d="M2 2h2v6H2zm14 0h2v6h-2zM6 11h8v3h2v12H4V14h2z"/>
 <path fill="#fff49b" d="M5 14h2v10H5z"/><path fill="#ff4939" d="M5 27h10v2H5zM8 30h4v2H8z"/>
 <path d="M8 16h4v2H8zm-1 5h2v2H7zm4 0h2v2h-2zm-2-2h2v2H9z"/></svg></div>
 <div class="verdict" role="status"><b></b><strong></strong><span></span></div>`
  const canvas = stage.querySelector('canvas')
  const ctx = canvas?.getContext('2d')
  const payload = stage.querySelector<HTMLElement>('.payload')
  const title = stage.querySelector('strong')
  const label = stage.querySelector('b')
  const timer = stage.querySelector('span')
  if (!(canvas && ctx && payload && title && label && timer)) {
    throw new Error('Missing finale display')
  }
  signal.addEventListener('abort', () => stage.remove(), { once: true })

  let lastSecond = Number.NaN
  let lastFrame = -1
  const draw = (elapsed: number) => {
    const frame = Math.min(135, Math.floor(elapsed * 15))
    if (lastFrame === -1) {
      document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
      if (!reduced.matches && elapsed < 0.25) {
        scene.cameras.main.shake(620, 0.015)
      }
    }
    if (frame === lastFrame || !image.naturalWidth) {
      return
    }
    lastFrame = frame
    ctx.clearRect(0, 0, 240, 192)
    if (!reduced.matches) {
      ctx.drawImage(image, (frame % 11) * 240, Math.floor(frame / 11) * 192, 240, 192, 0, 0, 240, 192)
      for (let i = 0; i < 64; i += 1) {
        ctx.fillStyle = i % 3 ? '#ff7b32' : '#ffe995'
        ctx.fillRect(
          Math.floor((i * 73 + elapsed * 9) % 240),
          191 - Math.floor((i * 31 + elapsed * (12 + (i % 22))) % 192),
          1,
          1 + (i % 2)
        )
      }
    }
  }
  const announce = (finale: Finale, id: number, tick: number, second: number) => {
    const blast = second >= 0
    if (second !== lastSecond) {
      if (stage.hidden) {
        document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
        document.body.append(stage)
      }
      stage.hidden = false
      stage.classList.toggle('blast', blast)
      label.textContent = blast ? `Round over • ${killLimit} kills` : 'Rift City • All districts'
      title.textContent = finale.winner === id ? 'You win!' : `Player ${finale.winner} wins!`
      timer.textContent = blast
        ? `Next round in ${Math.ceil(((finale.restart - tick) * tickMs) / 1000)}s`
        : `Nuke drops in ${-second}s`
      if (!reduced.matches) {
        timer.animate({ scale: ['1.16', '1'] }, { duration: 240, easing: 'ease-out' })
      }
      lastSecond = second
    }
  }
  return ({ finale, tick, id }: StreetFrame) => {
    if (!finale) {
      if (!stage.hidden) {
        sound?.()
        stage.remove()
        stage.hidden = true
        lastSecond = Number.NaN
        lastFrame = -1
      }
      return
    }
    const elapsed = ((tick - finale.impact) * tickMs) / 1000
    sound?.(elapsed)
    const blast = elapsed >= 0
    const second = Math.floor(elapsed)
    announce(finale, id, tick, second)
    if (!blast) {
      const fall = Math.max(0, 1 + elapsed / 2.8)
      payload.style.top = reduced.matches ? '43%' : `${-4 + 61 * fall * fall}%`
      payload.style.left = reduced.matches ? '50%' : `${12 + 38 * fall ** 4}%`
      stage.style.setProperty(
        '--heat',
        reduced.matches ? '0.32' : String(0.24 + 0.46 * fall + 0.12 * Math.cos(elapsed * 2 * Math.PI))
      )
      return
    }
    draw(elapsed)
  }
}
