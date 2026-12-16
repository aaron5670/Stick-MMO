import Phaser from 'phaser'
import { weaponView } from '../../core/weapon-view.ts'
import burst from './equip.png?url'
import equip from './equip.wav?url'
import fan from './fan.png?url'
import fire from './fire.wav?url'
import pickup from './pickup.png?url'

const sheets = {
  'shotgun-pickup': { url: pickup, frameWidth: 76, frameHeight: 68, endFrame: 29 },
  'shotgun-equip': { url: burst, frameWidth: 112, frameHeight: 108, endFrame: 41 },
  'shotgun-fan': { url: fan, frameWidth: 160, frameHeight: 88, endFrame: 35 },
}

export function loadShotgun(scene: Phaser.Scene) {
  for (const [name, { url, ...frames }] of Object.entries(sheets)) {
    scene.load.spritesheet(name, url, frames)
  }
  if ('context' in scene.sound) {
    scene.load.audio('shotgun-equip', equip)
    scene.load.audio('shotgun-fire', fire)
  }
}

export function startShotgun(scene: Phaser.Scene) {
  for (const name of Object.keys(sheets)) {
    scene.textures.get(name).setFilter(Phaser.Textures.FilterMode.NEAREST)
  }
  return weaponView(scene, 'shotgun', 'Shotgun', '#ff9682')
}
