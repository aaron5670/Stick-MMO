import Phaser from 'phaser'
import { weaponView } from '../../core/weapon-view.ts'
import blast from './blast.wav?url'
import damage from './damage.png?url'
import burst from './equip.png?url'
import equip from './equip.wav?url'
import launch from './launch.wav?url'
import pickup from './pickup.png?url'
import rocket from './rocket.png?url'
import explosion from './small-explosion.png?url'

const sheets = {
  'rpg-pickup': { url: pickup, frameWidth: 76, frameHeight: 68, endFrame: 29 },
  'rpg-equip': { url: burst, frameWidth: 112, frameHeight: 108, endFrame: 41 },
  'rpg-rocket': { url: rocket, frameWidth: 288, frameHeight: 76, endFrame: 7 },
  'rpg-blast': { url: explosion, frameWidth: 300, frameHeight: 240, endFrame: 29 },
  'rpg-damage': { url: damage, frameWidth: 76, frameHeight: 68 },
}

export function loadRpg(scene: Phaser.Scene) {
  for (const [name, { url, ...frames }] of Object.entries(sheets)) {
    scene.load.spritesheet(name, url, frames)
  }
  if ('context' in scene.sound) {
    scene.load.audio('rpg-equip', equip)
    scene.load.audio('rpg-launch', launch)
    scene.load.audio('rpg-blast', blast)
  }
}

export function startRpg(scene: Phaser.Scene) {
  for (const name of Object.keys(sheets)) {
    scene.textures.get(name).setFilter(Phaser.Textures.FilterMode.NEAREST)
  }
  return weaponView(scene, 'rpg', 'RPG', '#ffdf66')
}
