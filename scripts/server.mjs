import { build } from 'esbuild'

await build({
  entryPoints: ['server/index.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  outfile: 'dist/server.mjs',
  banner: {
    js: "import {createRequire as makeRequire} from 'node:module'; const require=makeRequire(import.meta.url);",
  },
})
