import { readFileSync } from 'node:fs'
import { createEndpoint } from '@colyseus/core'

// Add the install metadata only to the hosted copy. The file export has no external dependencies.
const head = `<meta name="theme-color" content="#12151b">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Stick MMO">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>
if (window.isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Offline play unavailable', error))
}
</script>`

function asset(file: string, type: string) {
  const bytes = readFileSync(new URL(`../server/pwa/${file}`, import.meta.url))
  return createEndpoint(`/${file}`, { method: 'GET' }, () =>
    Promise.resolve(new Response(bytes, { headers: { 'Content-Type': type, 'Cache-Control': 'no-cache' } }))
  )
}

export function gameRoutes() {
  const game = readFileSync(new URL('../dist/stick-mmo.html', import.meta.url), 'utf8').replace(
    '</head>',
    `${head}</head>`
  )
  return {
    home: createEndpoint('/', { method: 'GET' }, () =>
      Promise.resolve(
        new Response(game, {
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
        })
      )
    ),
    manifest: asset('manifest.webmanifest', 'application/manifest+json'),
    worker: asset('sw.js', 'text/javascript'),
    apple: asset('icon-180.png', 'image/png'),
    small: asset('icon-192.png', 'image/png'),
    large: asset('icon-512.png', 'image/png'),
  }
}
