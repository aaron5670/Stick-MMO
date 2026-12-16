import assert from 'node:assert/strict'
import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import test from 'node:test'
import { moduleImports, pureModules } from './imports.mjs'

const metadata = /^---\r?\n(?<body>[\s\S]*?)\r?\n---/u
const always = /^alwaysApply:\s*true\s*$/mu
function section(file, heading) {
  const text = read(file)
  const start = text.indexOf(`## ${heading}\n`)
  assert.ok(start >= 0, `Missing "${heading}" in ${file}`)
  const end = text.indexOf('\n## ', start)
  return text.slice(start, end === -1 ? undefined : end).trim()
}
const external = /^(?:https?:|#)/u
const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const cursorRule = '.cursor/rules/feature-workflow.mdc'
const folders = readdirSync('src/features', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => `src/features/${entry.name}`)

test('Cursor always includes the Codex feature workflow and both guides list all three actions', () => {
  const rule = read(cursorRule)
  const frontmatter = rule.match(metadata)
  assert.match(frontmatter?.[1] ?? '', always)
  assert.ok(rule.includes('AGENTS.md'))
  const heading = 'Choose the feature action before editing'
  const instructions = section('AGENTS.md', heading)
  assert.equal(section(cursorRule, heading), instructions)
  const question = instructions.indexOf('What would you like to do?')
  assert.ok(question >= 0, 'Include the clarification question in AGENTS.md')
  const choices = [
    ['Build new feature', 'Build a new feature'],
    ['Edit feature', 'Edit an existing feature'],
    ['Delete feature', 'Delete a feature'],
  ]
  const options = instructions.match(/^> \d+\. .+$/gmu) ?? []
  assert.equal(options.length, choices.length)
  for (const [i, [command, label]] of choices.entries()) {
    assert.ok(instructions.slice(question).includes(`${i + 1}. ${label}`), label)
    for (const file of ['AGENTS.md', 'README.md', 'src/features/README.md']) {
      assert.ok(read(file).includes(command), `Document "${command}" in ${file}`)
    }
  }
})

test('Both agents must run fix before check and repeat after corrections', () => {
  const heading = 'Verify the change'
  const instructions = section('AGENTS.md', heading)
  assert.equal(section(cursorRule, heading), instructions)
  const fix = instructions.indexOf('1. Run `npm run fix`')
  const check = instructions.indexOf('2. Run `npm run check`')
  assert.ok(fix >= 0 && check > fix, 'Require fix followed by check')
  assert.ok(instructions.includes('every task that changes project files'))
  assert.ok(instructions.includes('repeat both commands in order'))
  assert.ok(instructions.includes('zero errors and zero warnings'))
})

test('Each feature has a public entry and a README linked from AGENTS.md', () => {
  const guide = read('AGENTS.md')
  for (const folder of folders) {
    for (const file of ['index.ts', 'README.md']) {
      const path = `${folder}/${file}`
      assert.ok(existsSync(path) && read(path).trim(), `Add ${path}`)
    }
    assert.ok(guide.includes(`](${folder}/README.md)`), `Link ${folder}/README.md from AGENTS.md`)
  }
})

test('Local links in the project and feature guides resolve', () => {
  const guides = [
    ...globSync('*.md'),
    ...globSync('src/**/*.md'),
    'server/README.md',
    'docs/elastic-beanstalk.md',
  ]
  for (const file of guides) {
    for (const [, url] of read(file).matchAll(/\]\((?<url>[^)]+)\)/gu)) {
      if (external.test(url)) {
        continue
      }
      assert.ok(existsSync(join(dirname(file), url.split('#')[0])), `${file} has a broken link to ${url}`)
    }
  }
})

test('Core is independent, features stay local and the app uses their public entries', () => {
  const files = globSync('{src,server,tests}/**/*.{ts,tsx,js,jsx,mjs,cjs,mts,cts}')
  const violations = []
  for (const file of files) {
    violations.push(...importErrors(file, read(file)))
  }
  assert.deepEqual(violations, [], violations.join('\n'))
})

// Compare against directory entries so casing is checked even on case-insensitive disks.
const localPaths = new Set(globSync('{src,server,tests}/**/*'))
const suffix = /[?#]/u
const portable = (path) => path.replaceAll('\\', '/')
function importErrors(input, source) {
  const file = portable(input)
  const { imports, violations } = moduleImports(file, source)
  const [layer, owner] = relative('src', file).split(sep)
  for (const { fileName, pureRuntime } of imports) {
    const [path] = portable(fileName).split(suffix)
    const target = path.startsWith('/') ? resolve(path.slice(1)) : resolve(dirname(file), path)
    const [to, name, ...rest] = relative('src', target).split(sep)
    const edge = `${file} imports ${fileName}`
    const localPath = relative('.', target)
    if (path.includes('%') || !localPaths.has(localPath)) {
      violations.push(`${edge} — use a project path with exact casing and no URL encoding`)
    }
    if (pureRuntime && !pureModules.has(portable(localPath))) {
      violations.push(`${edge} — keep shared contracts pure and move rendering to the adapter`)
    }
    if (layer === 'core' && to !== 'core') {
      violations.push(`${edge} — keep core independent`)
    }
    if (layer === 'features') {
      if (to !== 'core' && !(to === layer && name === owner)) {
        violations.push(`${edge} — wire peers through src/app or a core contract`)
      }
    } else if (to === 'features' && rest.join('/') !== 'index.ts') {
      violations.push(`${edge} — use src/features/${name}/index.ts`)
    }
  }
  return violations
}

test('Shared contracts stay portable and feature internals stay private', () => {
  for (const [file, source, reason] of [
    ['src/core/protocol.ts', "import 'phaser'", 'pure'],
    ['src/core/protocol.ts', 'window.document.body', 'pure'],
    ['src/core/protocol.ts', "import '../app/game-scene.ts'", 'core independent'],
    ['src/features/example/index.ts', "import '../multiplayer/index.ts'", 'wire peers'],
    ['tests/nested/a.mjs', "require('../../src/features/multiplayer/README.md')", 'index.ts'],
    ['src/main.ts', 'import(path)', 'literal'],
    ['src/main.ts', "import '@unknown/sdk/client'", 'declare'],
    ['src/main.ts', "import 'https://example.org/font.css'", 'local'],
    ['src/main.ts', "import.meta.glob('/src/**/*.ts')", 'reserve'],
  ]) {
    assert.ok(
      importErrors(file, source).some((error) => error.includes(reason)),
      source
    )
  }
  assert.deepEqual(importErrors('src/main.ts', "import '/src/features/multiplayer/index.ts'"), [])
  assert.deepEqual(importErrors('server/room.ts', "import 'node:fs'; import '@colyseus/core'"), [])
})
