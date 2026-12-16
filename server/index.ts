import { readFileSync } from 'node:fs'
import { createEndpoint, createRouter, defineRoom, defineServer, matchMaker } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import { roomName } from '../src/core/protocol.ts'
import { allowed, GameRoom } from './room.ts'

const game = process.env.GAME_DEV
  ? ''
  : readFileSync(new URL('../dist/stick-mmo.html', import.meta.url), 'utf8')
matchMaker.controller.exposedMethods = ['joinOrCreate']
matchMaker.controller.standardHttpStatus = true
matchMaker.controller.getCorsHeaders = (headers) => ({
  'Access-Control-Allow-Origin': allowed(headers) ? (headers.get('origin') ?? '') : 'https://invalid.invalid',
  Vary: 'Origin',
})
const server = defineServer({
  greet: false,
  transport: new WebSocketTransport({
    maxPayload: 4096,
    beforeUpgrade(request) {
      if (!allowed(request.headers)) {
        return new Response('Forbidden', { status: 403 })
      }
    },
  }),
  rooms: { [roomName]: defineRoom(GameRoom) },
  routes: createRouter({
    home: createEndpoint('/', { method: 'GET' }, () =>
      Promise.resolve(
        new Response(game, {
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
        })
      )
    ),
  }),
})
await server.listen(
  Number(process.env.PORT ?? (process.env.GAME_DEV ? 2567 : 8080)),
  process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1'
)
