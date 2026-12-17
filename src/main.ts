import Phaser from 'phaser'
import { requestPlayback } from './app/audio.ts'
import { GameScene } from './app/game-scene.ts'
import { offerInstall } from './features/install/index.ts'
import { StartScene } from './features/start-screen/index.ts'
import './app/base.css'

if (
  ('standalone' in navigator && navigator.standalone) ||
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
) {
  document.documentElement.classList.add('standalone')
}

offerInstall()
requestPlayback()

void new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  backgroundColor: '#12151b',
  banner: false,
  scene: [StartScene, GameScene],
  scale: { mode: Phaser.Scale.RESIZE, expandParent: false },
  callbacks: {
    postBoot(game) {
      // The fixed viewport can settle after the orientation event. Update the
      // camera on that layout change instead of waiting for Phaser's next poll.
      const observer = new ResizeObserver(() => {
        if (game.scale.getParentBounds()) {
          game.scale.refresh()
        }
      })
      observer.observe(game.scale.parent)
      game.events.once(Phaser.Core.Events.DESTROY, () => observer.disconnect())
    },
  },
})
