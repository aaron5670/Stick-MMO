import Phaser from 'phaser'
import { GameScene } from './app/game-scene.ts'
import { offerInstall } from './features/install/index.ts'
import './app/base.css'

offerInstall()

void new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  backgroundColor: '#12151b',
  banner: false,
  scene: [GameScene],
  scale: { mode: Phaser.Scale.RESIZE },
})
