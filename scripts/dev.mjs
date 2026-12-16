import { once } from 'node:events'
import { createServer as createSocket } from 'node:net'
import { createServer } from 'vite'

const host = '127.0.0.1'

async function availablePort(requested) {
  const probe = createSocket()
  probe.listen(requested, host)
  await once(probe, 'listening')
  const selected = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return selected
}

const port = await availablePort(2567).catch((error) => {
  if (error.code !== 'EADDRINUSE') {
    throw error
  }
  return availablePort(0)
})
process.env.PORT = String(port)
const lan = process.argv.includes('--host')
const target = `http://${host}:${port}`
process.env.VITE_GAME_URL = lan ? '/colyseus' : target
const web = await createServer({
  server: {
    host: lan ? true : host,
    proxy: lan
      ? {
          '/colyseus': { target, ws: true, rewrite: (path) => path.slice('/colyseus'.length) },
        }
      : undefined,
  },
})
await web.listen()
process.env.GAME_DEV = new URL(web.resolvedUrls.local[0]).origin
await import('../server/index.ts')
web.printUrls()
