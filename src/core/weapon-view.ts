import type Phaser from 'phaser'
import type { Point } from './city/rift-city.ts'
import { bounds } from './city/rift-city.ts'
import type { StreetFrame } from './protocol.ts'
import { tickMs } from './protocol.ts'
export function weaponView(scene: Phaser.Scene, key: 'rpg' | 'ak' | 'shotgun', name: string, color: string) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const item = scene.add.image(0, 0, `${key}-pickup`).setDisplayOrigin(38, 57).setVisible(false)
  const shadow = scene.add.ellipse(0, 0, 34, 8, 0x40_17_22, 0.36).setVisible(false)
  const ring = scene.add.image(0, 0, `${key}-equip`).setDisplayOrigin(56, 94).setVisible(false)
  const label = scene.add
    .text(0, 0, name, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color,
      stroke: '#461828',
      strokeThickness: 3,
      resolution: 3,
    })
    .setOrigin(0.5, 1)
    .setDepth(bounds.height + 2)
    .setVisible(false)
  function place(position: Point | undefined, ms: number) {
    item.setVisible(!!position)
    shadow.setVisible(!!position)
    if (position) {
      item
        .setPosition(...position)
        .setDepth(position[1])
        .setFrame(reduced.matches ? 0 : Math.floor(ms * 0.015) % 30)
      shadow.setPosition(...position).setDepth(position[1] - 1)
    }
  }
  let last: number | undefined
  return (view: StreetFrame, [x, y]: Point, riding: boolean) => {
    const { tick, healing } = view
    const position = view[`${key}Pickup`]
    const equipped = view[`${key}At`]
    const ms = tick * tickMs
    place(position, ms)
    const age = equipped === undefined ? Number.POSITIVE_INFINITY : Math.max(0, ms - equipped)
    if (
      last !== equipped &&
      age < 250 &&
      'context' in scene.sound &&
      scene.sound.context.state === 'running' &&
      !document.hidden
    ) {
      scene.sound.play(`${key}-equip`)
    }
    last = equipped
    label.setVisible(!riding && age < 1500)
    ring.setVisible(!riding && age < 1350 && !reduced.matches)
    if (label.visible) {
      const rise = reduced.matches ? 0 : 14 * (1 - (1 - Math.min(1, age / 700)) ** 3)
      label
        .setPosition(Math.round(x), Math.round(y - (healing ? 110 : 78) - rise))
        .setAlpha(Math.min(1, (1500 - age) / 350))
    }
    if (ring.visible) {
      ring
        .setPosition(Math.round(x), Math.round(y))
        .setDepth(y + 2)
        .setFrame(Math.floor(age * 0.03))
    }
  }
}
