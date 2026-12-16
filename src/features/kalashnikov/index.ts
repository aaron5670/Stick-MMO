import Phaser from 'phaser'
import { weaponView } from '../../core/weapon-view.ts'
import burst from './equip.png?url'
import equip from './equip.wav?url'
import fire from './fire.wav?url'
import fork from './fork.png?url'
import pickup from './pickup.png?url'

const sheets = {
  'ak-pickup': { url: pickup, frameWidth: 76, frameHeight: 68, endFrame: 29 },
  'ak-equip': { url: burst, frameWidth: 112, frameHeight: 108, endFrame: 41 },
  'ak-fork': { url: fork, frameWidth: 72, frameHeight: 64, endFrame: 11 },
}

export function loadKalashnikov(scene: Phaser.Scene) {
  for (const [name, { url, ...frames }] of Object.entries(sheets)) {
    scene.load.spritesheet(name, url, frames)
  }
  if ('context' in scene.sound) {
    scene.load.audio('ak-equip', equip)
    scene.load.audio('ak-fire', fire)
  }
}

export function startKalashnikov(scene: Phaser.Scene) {
  for (const name of Object.keys(sheets)) {
    scene.textures.get(name).setFilter(Phaser.Textures.FilterMode.NEAREST)
  }
  return weaponView(scene, 'ak', 'Kalashnikov', '#63ffda')
}
