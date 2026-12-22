import type { CityLink, Command, LobbyState, Scores, Snapshot } from '../../core/protocol.ts'
import { roomName, tickMs } from '../../core/protocol.ts'
import { streetFrames } from './frames.ts'

async function join() {
  const { Client } = await import('@colyseus/sdk')
  const endpoint = import.meta.env.DEV ? import.meta.env.VITE_GAME_URL : location.origin
  return new Client(endpoint).joinOrCreate<LobbyState>(roomName)
}

export function connect(
  signal: AbortSignal,
  status: (message: string) => void,
  showScores?: (id: number, scores: Scores) => void
): CityLink | undefined {
  if (location.protocol === 'file:') {
    status('Offline')
    return
  }

  let room: Awaited<ReturnType<typeof join>> | undefined
  let timer: number | undefined
  let delay = 1000
  let frames = streetFrames()
  let seq = 0
  let pending: Command | undefined
  let nextSend = 0
  let look: number | null = null
  let sentLook: number | null = null

  function retry() {
    room = undefined
    pending = undefined
    sentLook = null
    frames = streetFrames()
    if (signal.aborted) {
      return
    }
    showScores?.(0, [[0, 0]])
    status(navigator.onLine ? 'Reconnecting…' : 'Offline')
    timer = window.setTimeout(() => void start(), delay)
    delay = Math.min(delay * 2, 15_000)
  }

  async function start() {
    if (!navigator.onLine) {
      retry()
      return
    }
    try {
      const live = await join()
      live.reconnection.enabled = false
      if (signal.aborted) {
        await live.leave()
        return
      }
      room = live
      delay = 1000
      live.onLeave(retry)
      live.onMessage<Snapshot>('street', (state) => {
        if (state.scores && !signal.aborted) {
          showScores?.(state.id, state.scores)
        }
        frames.push(state, performance.now())
      })
      live.onStateChange(({ online }) => {
        if (!signal.aborted) {
          status(`${online} online`)
        }
      })
    } catch {
      retry()
    }
  }

  const leave = () => {
    window.clearTimeout(timer)
    void room?.leave()
  }
  function flush(now: number) {
    if (room && now >= nextSend && (pending || look !== sentLook)) {
      // Share the movement budget. Looking around never issues a walk command.
      room.send('move', look === sentLook ? pending : { ...pending, look })
      sentLook = look
      pending = undefined
      nextSend = now + tickMs
    }
  }
  signal.addEventListener('abort', leave, { once: true })
  window.addEventListener('pagehide', leave, { signal })
  status('Connecting…')
  void start()
  return {
    fortune(action) {
      pending = undefined
      room?.send('move', { fortune: action })
    },
    roulette(action) {
      pending = undefined
      room?.send('move', { roulette: action })
    },
    blackjack(decision) {
      pending = undefined
      room?.send('move', { blackjack: decision })
    },
    seat(index) {
      pending = undefined
      room?.send('move', { seat: index })
    },
    visit(inside) {
      pending = undefined
      room?.send('move', { casino: inside })
    },
    fire(cursor, viewTick) {
      room?.send('pistol', { cursor, viewTick })
    },
    latest: () => frames.latest(),
    look(angle) {
      look = angle === undefined ? null : Math.round((angle * 180) / Math.PI)
    },
    send(movement) {
      seq += 1
      pending = { ...movement, seq }
      flush(performance.now())
      return seq
    },
    sample() {
      const now = performance.now()
      flush(now)
      return frames.sample(now)
    },
  }
}
