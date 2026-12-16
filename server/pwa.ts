import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createEndpoint } from '@colyseus/core'

// Add the install metadata only to the hosted copy. The file export has no external dependencies.
function head(version: string) {
  return `<meta name="theme-color" content="#12151b">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Stick MMO">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="game-version" content="${version}">
<script type="module">
const current = document.querySelector('meta[name="game-version"]').content
async function checkVersion() {
  if (document.hidden || !navigator.onLine) return
  try {
    const response = await fetch('/version', { cache: 'no-store' })
    if (!response.ok || response.redirected) return
    const { version } = await response.json()
    if (typeof version === 'string' && version !== current) location.reload()
  } catch {
    // Keep the installed copy playable while offline or deploying.
  }
}
window.addEventListener('online', checkVersion)
window.addEventListener('pageshow', checkVersion)
document.addEventListener('visibilitychange', checkVersion)
setInterval(checkVersion, 60000)
if (window.isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(error => console.warn('Offline play unavailable', error))
}
</script>`
}

function asset(file: string, type: string) {
  const bytes = readFileSync(new URL(`../server/pwa/${file}`, import.meta.url))
  return createEndpoint(`/${file}`, { method: 'GET' }, () =>
    Promise.resolve(new Response(bytes, { headers: { 'Content-Type': type, 'Cache-Control': 'no-cache' } }))
  )
}

export function gameRoutes() {
  const html = readFileSync(new URL('../dist/stick-mmo.html', import.meta.url), 'utf8')
  // A process restart must not reload the page and discard its audio activation.
  const version = createHash('sha256')
    .update(process.env.SOURCE_COMMIT ?? '')
    .update(html)
    .update(readFileSync(new URL(import.meta.url)))
    .update(readFileSync(new URL('../server/pwa/sw.js', import.meta.url)))
    .digest('hex')
  const game = html.replace('</head>', `${head(version)}</head>`)
  return {
    version: createEndpoint('/version', { method: 'GET' }, () =>
      Promise.resolve(Response.json({ version }, { headers: { 'Cache-Control': 'no-store' } }))
    ),
    home: createEndpoint('/', { method: 'GET' }, () =>
      Promise.resolve(
        new Response(game, {
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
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
