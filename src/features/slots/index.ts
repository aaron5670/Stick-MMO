import type Phaser from 'phaser'
import { streetScale } from '../../core/city/rift-city.ts'
import brake from './brake.png?url'
import type { Film } from './film.ts'
import flush from './flush.png?url'
import { bets, initial, prizes, spin } from './round.ts'
import { score } from './sound.ts'
import { hit, layout, machine, stopTimes } from './view.ts'
import { loadWallet, saveWallet } from './wallet.ts'

export function loadSlots(scene: Phaser.Scene) {
  if (scene.textures.exists('slot-brake')) {
    return
  }
  scene.load.spritesheet('slot-brake', brake, { frameWidth: 80, frameHeight: 64 })
  scene.load.spritesheet('slot-flush', flush, { frameWidth: 128, frameHeight: 128 })
}

type Action = 'bet' | 'spin' | 'cash' | 'skip'

export function startSlots(
  scene: Phaser.Scene,
  signal: AbortSignal,
  canvas: HTMLCanvasElement,
  leave: () => void
) {
  const camera = scene.cameras.main
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const view = machine(scene, canvas)
  const audio = score(scene)
  const pose = { sit: 0 }
  const focus = { x: 0, y: 0 }
  let wallet = initial
  let round: ReturnType<typeof spin>
  let cut: Film | undefined
  let phase: 'off' | 'sit' | 'play' | 'stand' = 'off'
  let elapsed = 0
  let win = 0
  let clock = 0
  let message = ''
  let width = 0
  let height = 0
  function reset() {
    audio.stop()
    phase = 'off'
    round = undefined
    cut = undefined
    pose.sit = 0
    view.show(false)
    scene.tweens.killTweensOf(pose)
    camera.stopFollow().resetFX()
    camera.zoomEffect.reset()
    camera.setZoom(streetScale(camera.width, camera.height))
    camera.roundPixels = false
    camera.centerOn(0, 0)
  }
  function frame() {
    const { panX, panY } = layout(width, height)
    focus.x = panX
    focus.y = panY
    camera.startFollow(focus, false).setZoom(2)
  }
  function transition(sit: boolean) {
    phase = sit ? 'sit' : 'stand'
    const { panX, panY } = layout(width, height)
    const duration = reduced.matches ? 1 : 440
    camera.stopFollow().resetFX()
    camera.pan(sit ? panX : 0, sit ? panY : 0, duration, 'Sine.easeInOut', true)
    camera.zoomTo(sit ? 2 : 1, duration, 'Sine.easeInOut', true)
    scene.tweens.add({
      targets: pose,
      sit: Number(sit),
      duration,
      ease: 'Sine.easeInOut',
      onComplete() {
        if (sit) {
          frame()
          phase = 'play'
        } else {
          reset()
          leave()
        }
      },
    })
  }
  function begin() {
    ;({ width, height } = canvas)
    view.resize(width, height)
    wallet = loadWallet()
    message = 'MATCH 3 ON THE RED LINE'
    win = 0
    elapsed = 0
    camera.setZoom(1).centerOn(0, 0)
    scene.textures.get('slot-brake').setFilter(1)
    scene.textures.get('slot-flush').setFilter(1)
    view.show(true)
    transition(true)
    audio.note(240, 540, 0.18)
  }
  function finishFilm() {
    audio.stop()
    camera.resetFX()
    camera.zoomEffect.reset()
    camera.setZoom(2)
    if (cut === 'cash') {
      transition(false)
      return
    }
    cut = undefined
    elapsed = 0
  }
  function play(kind: Film) {
    cut = kind
    elapsed = 0
    audio.play(kind)
    if (!reduced.matches) {
      camera.flash(95, 255, kind === 'miss' ? 70 : 226, 120, true)
      camera.shake(130, 0.004, true)
      camera.zoomTo(2.07, 100, 'Quad.easeOut', true)
    }
  }
  function result(animate: boolean) {
    if (!round) {
      return
    }
    const { next, payout, near, jackpot } = round
    wallet = next
    round = undefined
    elapsed = 0
    win = payout
    message = payout ? `PAID +${payout}  •  ${payout / wallet.bet}× BET` : 'THE HOUSE SAYS THANKS'
    if (!animate) {
      return
    }
    if (payout) {
      play(jackpot ? 'jackpot' : 'win')
    } else if (near) {
      play('miss')
    } else {
      audio.note(240, 80, 0.36)
    }
  }
  function roll() {
    if (!wallet.balance) {
      wallet = { ...wallet, balance: initial.balance, bet: 1 }
      saveWallet(wallet)
      message = 'TAXPAYER BAILOUT  +100'
      win = 0
      audio.note(280, 980, 0.3)
      return
    }
    round = spin(wallet, crypto.getRandomValues(new Uint8Array(3)))
    if (!round) {
      return
    }
    // Commit exactly once. Reels and films only reveal the already-settled draw.
    saveWallet(round.next)
    wallet = { ...wallet, balance: wallet.balance - wallet.bet }
    win = 0
    elapsed = 0
    message = 'KISS YOUR RENT GOODBYE'
    audio.note(160, 700, 0.16)
  }
  function command(action: Action) {
    if (phase !== 'play' || !scene.sys.isActive()) {
      return
    }
    if (cut) {
      if (action === 'skip' || action === 'cash') {
        finishFilm()
      }
      return
    }
    if (action === 'cash') {
      result(false)
      play('cash')
    } else if (!round && action === 'bet') {
      wallet = { ...wallet, bet: bets[(bets.indexOf(wallet.bet) + 1) % bets.length] }
      saveWallet(wallet)
      win = 0
      message = `777 PAYS ${prizes[4] * wallet.bet} CREDITS`
      audio.note(740, 990, 0.12)
    } else if (!round && action === 'spin') {
      roll()
    }
  }
  function advance(dt: number) {
    const before = elapsed
    elapsed += dt
    if (cut) {
      if (before < 0.12 && elapsed >= 0.12 && !reduced.matches) {
        camera.zoomTo(2, 240, 'Sine.easeOut', true)
      }
      const length = { cash: 1.55, miss: 1.7, win: 2.05, jackpot: 2.65 }
      if (elapsed >= (reduced.matches ? 0.8 : length[cut])) {
        finishFilm()
      }
    } else if (round) {
      turn(before)
    }
  }
  function turn(before: number) {
    if (Math.floor(before * 11) !== Math.floor(elapsed * 11)) {
      audio.note(420, 137, 0.055)
    }
    for (const [i, t] of stopTimes.entries()) {
      if (before < t && elapsed >= t) {
        audio.note(720 + i * 170, 360 + i * 180, 0.14)
        if (!reduced.matches) {
          camera.shake(64, 0.0015, true)
        }
      }
    }
    if (elapsed >= 2.06) {
      result(true)
    }
  }
  function update(dt: number) {
    clock += dt
    if (width !== canvas.width || height !== canvas.height) {
      ;({ width, height } = canvas)
      view.resize(width, height)
      if (phase === 'play') {
        frame()
      }
    }
    if (phase === 'play') {
      advance(dt)
    }
    const broke = wallet.balance ? 'LOW FUNDS • CHANGE BET' : 'BROKE? TAKE A BAILOUT'
    view.draw({
      w: width,
      h: height,
      alpha: Math.max(0, pose.sit * 3 - 2),
      clock,
      elapsed,
      round: round?.next,
      wallet,
      cut,
      message: !round && wallet.bet > wallet.balance ? broke : message,
      win,
      reduce: reduced.matches,
    })
    return pose.sit
  }
  function tap(x: number, y: number) {
    const action = hit(width, height, x, y, !!cut)
    if (action) {
      command(action)
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      audio.stop()
      view.dispose()
      scene.events.off('pause', audio.stop)
      scene.events.off('sleep', audio.stop)
    },
    { once: true }
  )
  scene.events.on('pause', audio.stop)
  scene.events.on('sleep', audio.stop)
  function reaction() {
    if (reduced.matches) {
      return 0
    }
    if (round) {
      return -Math.max(0, 1 - elapsed * 3)
    }
    if (cut === 'win' || cut === 'jackpot') {
      return Math.min(1, elapsed * 8)
    }
    if (cut === 'miss') {
      return -1
    }
    return 0
  }
  return { begin, update, tap, command, reset, reaction }
}
