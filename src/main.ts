import Phaser from 'phaser'
import { GameScene } from './app/game-scene.ts'
import './app/base.css'

void new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  backgroundColor: '#12151b',
  banner: false,
  scene: [GameScene],
  scale: { mode: Phaser.Scale.RESIZE },
})
