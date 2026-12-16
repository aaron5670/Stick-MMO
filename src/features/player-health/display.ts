import type { StreetView } from '../../core/protocol.ts'
import { maxHp, tickMs } from '../../core/protocol.ts'

// Read the same interpolated snapshot as the walker. Remaining HP is durable
// even when several hit events arrived between frames.
export function healthDisplay() {
  let previous: number | undefined
  let seconds = 0
  let player: number | undefined
  return (view?: Pick<StreetView, 'hp' | 'tick' | 'respawnTick' | 'id'>) => {
    const hp = view?.hp ?? maxHp
    const remaining =
      view?.respawnTick === undefined
        ? 0
        : Math.max(1, Math.ceil(((view.respawnTick - view.tick) * tickMs) / 1000))
    const samePlayer = player === view?.id
    if (samePlayer && hp === previous && remaining === seconds) {
      return
    }
    const loss = samePlayer && previous !== undefined ? Math.max(0, previous - hp) : 0
    previous = hp
    seconds = remaining
    player = view?.id
    return { hp, loss, seconds }
  }
}
