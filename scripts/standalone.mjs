// Bundle the local build into one double-clickable file. No web server or remote requests.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build, createLogger } from 'vite'

// Colyseus loads only when serving over HTTP(S).
const logger = createLogger()
// Use the installed Phaser build without the unused Matter physics engine.
const phaser = fileURLToPath(new URL('./phaser-arcade-physics.min.js', import.meta.resolve('phaser')))
await build({
  customLogger: logger,
  resolve: { alias: { phaser } },
  build: {
    chunkSizeWarningLimit: 1750,
    modulePreload: false,
    // Phaser exports the engine directly. Sharing an interop helper with
    // the SDK would leave a relative import inside the SDK's data URL.
    commonjsOptions: { defaultIsModuleExports: (id) => (id === phaser ? true : 'auto') },
  },
})
if (logger.hasWarned) {
  throw new Error('Resolve the Vite warnings above before packaging the offline game.')
}

const read = (file) => readFileSync(file, 'utf8')
const data = (file, mime) => `data:${mime};base64,${readFileSync(file).toString('base64')}`
function inlineScript(path) {
  // The SDK is the sole lazy import. Keep it in the HTML without another server route.
  // Let Vite emit the sprite sheets and audio as assets. Inline them only in
  // the standalone document so the JS chunk budget measures executable code.
  const source = read(`dist/${path}`).replaceAll(/"\/assets\/(?<file>[\w-]+\.(?:png|wav))"/gu, (_, file) =>
    JSON.stringify(data(`dist/assets/${file}`, file.endsWith('.wav') ? 'audio/wav' : 'image/png'))
  )
  return source.replaceAll(
    /import\("\.\/(?<file>[\w-]+\.js)"\)/gu,
    (_, file) => `import("${data(`dist/assets/${file}`, 'text/javascript')}")`
  )
}
const notices = [
  'src/features/pistol/LICENSE',
  'node_modules/phaser/LICENSE.md',
  'node_modules/@colyseus/sdk/LICENSE',
  'node_modules/@colyseus/schema/LICENSE',
  'node_modules/@colyseus/shared-types/LICENSE',
  'node_modules/@colyseus/better-call/LICENSE',
  'node_modules/msgpackr/LICENSE',
  'node_modules/tslib/LICENSE.txt',
  'node_modules/eventemitter3/LICENSE',
]
  .map((f) => read(f))
  .join('\n\n')
const html = read('dist/index.html')
  .replace(
    '</body>',
    () => `<pre hidden>${notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre></body>`
  )
  .replace(
    /<script type="module" crossorigin src="\/(?<path>[^"]+)"><\/script>/u,
    (_, path) =>
      `<script type="module">${inlineScript(path).replaceAll(/<\/script/giu, '<\\/script')}</script>`
  )
  .replace(/<link rel="stylesheet" crossorigin href="\/(?<path>[^"]+)">/u, (_, path) => {
    const css = read(`dist/${path}`).replace(
      /url\(\/(?<src>[^()]+\.(?<format>woff2?|webp))\)/gu,
      (_url, src, type) => `url(${data(`dist/${src}`, type === 'webp' ? 'image/webp' : `font/${type}`)})`
    )
    return `<style>${css}</style>`
  })
writeFileSync('dist/stick-mmo.html', html)
writeFileSync('dist/licenses.txt', notices)
