import Phaser from 'phaser'
import { startBlackjack } from '../features/blackjack/index.ts'
import { startCasino } from '../features/casino/index.ts'
import { cityDirector } from '../features/city-director/index.ts'
import { loadFootsteps, startFootsteps } from '../features/footsteps/index.ts'
import { startFortune } from '../features/fortune/index.ts'
import { loadHearts, startHearts } from '../features/hearts/index.ts'
import { loadKalashnikov, startKalashnikov } from '../features/kalashnikov/index.ts'
import { startLeaderboard } from '../features/leaderboard/index.ts'
import { startMinimap } from '../features/minimap/index.ts'
import { connect } from '../features/multiplayer/index.ts'
import { startPedestrians } from '../features/pedestrians/index.ts'
import { loadPistol, startPistol } from '../features/pistol/index.ts'
import { startHealth } from '../features/player-health/index.ts'
import { loadRiftOrb, startRiftOrb } from '../features/rift-orb/index.ts'
import { startRoulette } from '../features/roulette/index.ts'
import { loadRounds, startRounds } from '../features/rounds/index.ts'
import { loadRpg, startRpg } from '../features/rpg/index.ts'
import { loadShotgun, startShotgun } from '../features/shotgun/index.ts'
import { loadSlots, startSlots } from '../features/slots/index.ts'
import { loadCity, startCity } from '../features/world-map/index.ts'
import { recoverAudio } from './audio.ts'

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game')
  }

  preload() {
    loadFootsteps(this)
    loadPistol(this)
    loadHearts(this)
    loadRiftOrb(this)
    loadRounds(this)
    loadRpg(this)
    loadKalashnikov(this)
    loadShotgun(this)
    loadCity(this)
    loadSlots(this)
  }

  create() {
    const status = document.querySelector<HTMLOutputElement>('#connection')
    if (!status) {
      throw new Error('Missing connection indicator')
    }
    const lifetime = new AbortController()
    const { SHUTDOWN, DESTROY } = Phaser.Scenes.Events
    const dispose = () => {
      this.events.off(SHUTDOWN, dispose)
      this.events.off(DESTROY, dispose)
      lifetime.abort()
    }
    this.events.once(SHUTDOWN, dispose)
    this.events.once(DESTROY, dispose)
    if ('context' in this.sound) {
      recoverAudio(this.sound, lifetime.signal)
    }
    const { showScores, showCrown, showKills } = startLeaderboard(this, lifetime.signal)
    const link = connect(
      lifetime.signal,
      (message) => {
        status.value = message
      },
      showScores
    )
    const solo = startPedestrians(cityDirector, (points) => showScores(0, [[0, points]]))
    const steps = startFootsteps(this, lifetime.signal)
    const pistol = startPistol(this, lifetime.signal, solo, link, steps?.duck)
    const showRound = startRounds(this, lifetime.signal)
    const health = startHealth(lifetime.signal)
    startCity(this, lifetime.signal, {
      casino: startCasino(
        this,
        lifetime.signal,
        pistol,
        startSlots,
        [
          startFortune(this, lifetime.signal, link),
          startBlackjack(this, lifetime.signal, link),
          startRoulette(this, lifetime.signal, link),
        ],
        link
      ),
      pistol,
      link,
      solo,
      footsteps: steps?.update,
      minimap: (draw, onOpen) => startMinimap(lifetime.signal, draw, onOpen),
      showCrown,
      showHearts: startHearts(this),
      showOrb: startRiftOrb(this),
      showHealth(view) {
        health(view)
        showKills(view.kills)
        showRound(view)
      },
      showRpg: startRpg(this),
      showAk: startKalashnikov(this),
      showShotgun: startShotgun(this),
    })
  }
}
