import Phaser from 'phaser'
import { requestPlayback } from './app/audio.ts'
import { GameScene } from './app/game-scene.ts'
import { offerInstall } from './features/install/index.ts'
import './app/base.css'

// An installed iPhone app can keep a shortened viewport after rotation or resume.
// Screen dimensions may stay in portrait order even in landscape.
if ('standalone' in navigator && navigator.standalone && navigator.userAgent.includes('iPhone')) {
  const { width, height } = window.screen
  document.body.style.setProperty('--screen-short', `${Math.min(width, height)}px`)
  document.body.style.setProperty('--screen-long', `${Math.max(width, height)}px`)
}

offerInstall()
requestPlayback()

void new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  backgroundColor: '#12151b',
  banner: false,
  scene: [GameScene],
  scale: { mode: Phaser.Scale.RESIZE },
})
