import { readFileSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { strToU8, zipSync } from 'fflate'

const { outputFiles } = await build({
  entryPoints: ['server/index.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  write: false,
  banner: {
    js: "import {createRequire as makeRequire} from 'node:module'; const require=makeRequire(import.meta.url);",
  },
})
const start = 'node server/index.mjs'
const manifest = {
  name: 'stick-mmo',
  private: true,
  type: 'module',
  scripts: { start },
  engines: { node: '24.x' },
}
const nginx = `
# The platform serves / through its default location. Colyseus upgrades /processId/roomId.
location ~ ^/[^/]+/[^/]+/?$ {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 120s;
    proxy_send_timeout 120s;
}
`
const files = {
  'server/index.mjs': outputFiles[0].contents,
  'dist/stick-mmo.html': readFileSync('dist/stick-mmo.html'),
  'licenses.txt': readFileSync('dist/licenses.txt'),
  '.platform/nginx/conf.d/elasticbeanstalk/01-game.conf': strToU8(nginx.trimStart()),
  Procfile: strToU8(`web: ${start}\n`),
  'package.json': strToU8(JSON.stringify(manifest)),
}
writeFileSync('dist/stick-mmo.zip', zipSync(files))
