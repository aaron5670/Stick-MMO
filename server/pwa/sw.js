// The production HTML contains the entire playable city. Never cache room traffic.
const cacheName = 'stick-mmo-shell'
const shell = ['/', '/manifest.webmanifest', '/icon-180.png', '/icon-192.png', '/icon-512.png']
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)))
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || !shell.includes(url.pathname)) {
    return
  }
  // Prefer the current deployment. Keep the last working copy when offline.
  const network = fetch(request, { cache: 'no-store' })
  event.waitUntil(
    network
      .then(async (response) => {
        if (response.ok && !response.redirected) {
          const copy = response.clone()
          const cache = await caches.open(cacheName)
          await cache.put(url.pathname, copy)
        }
      })
      .catch(() => undefined)
  )
  event.respondWith(
    network.catch(async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(url.pathname)) ?? Response.error()
    })
  )
})
