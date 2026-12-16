import type { AuthContext, Client } from '@colyseus/core'
import { Room } from '@colyseus/core'
import type { SchemaType } from '@colyseus/schema'
import { schema, t } from '@colyseus/schema'
import type { LobbyState } from '../src/core/protocol.ts'
import { tickMs } from '../src/core/protocol.ts'
import { createCity } from './city.ts'

const Lobby = schema({ online: t.uint16() })

export function allowed(headers: Headers) {
  const origin = headers.get('origin')
  const host = headers.get('host')
  if (!(host && origin)) {
    return false
  }
  return origin === `https://${host}` || origin === `http://${host}` || origin === process.env.GAME_DEV
}

export class GameRoom extends Room<{ state: SchemaType<typeof Lobby> }> {
  state = new Lobby({ online: 0 } satisfies LobbyState)
  maxClients = 64
  maxMessagesPerSecond = 35

  static onAuth(_token: string, _options: unknown, context: AuthContext) {
    return Promise.resolve(allowed(context.headers))
  }

  private readonly city = createCity()

  onCreate() {
    this.onMessage<unknown>('move', (client, value) => this.city.input(client.sessionId, value))
    this.onMessage<unknown>('pistol', (client, value) => this.city.fire(client.sessionId, value))
    this.setSimulationInterval(() => {
      this.city.advance()
      for (const client of this.clients) {
        const view = this.city.snapshot(client.sessionId)
        if (view) {
          client.send('street', view)
        }
      }
    }, tickMs)
  }

  onJoin(client: Client) {
    this.city.join(client.sessionId)
    this.state.online += 1
  }

  onLeave(client: Client) {
    this.city.leave(client.sessionId)
    this.state.online -= 1
  }
}
