import Phaser from 'phaser'
import './start.css'
import './effects.css'

export class StartScene extends Phaser.Scene {
  constructor() {
    super('Start')
  }

  create() {
    const screen = document.querySelector('#start-screen')
    const play = screen?.querySelector('button')
    if (!(screen && play)) {
      throw new Error('Missing start screen')
    }

    // Keep the illustration in front of the loader until the city is ready.
    const city = this.scene.get('Game')
    const finish = () => this.scene.stop()
    play.disabled = false
    play.onclick = () => {
      play.disabled = true
      city.events.once(Phaser.Scenes.Events.CREATE, finish)
      this.scene.launch('Game')
    }
    const dispose = () => {
      city.events.off(Phaser.Scenes.Events.CREATE, finish)
      this.events.off(Phaser.Scenes.Events.DESTROY, dispose)
      screen.remove()
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, dispose)
    this.events.once(Phaser.Scenes.Events.DESTROY, dispose)
  }
}
