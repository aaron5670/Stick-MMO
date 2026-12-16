import { globSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { posix, sep } from 'node:path'

const root = new URL('../', import.meta.url)
const features = new URL('src/features/', root)
const ownerName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
const markdownLink = /\]\((?<href>[^)\s]+)\)/gu
const externalLink = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu

function showContext(owner) {
  const folder = `src/features/${owner}`
  const guide = `${folder}/README.md`
  const entry = `${folder}/index.ts`
  if (![guide, entry].every((file) => lstatSync(new URL(file, root), { throwIfNoEntry: false })?.isFile())) {
    console.error(`Feature ${owner} needs ${guide} and ${entry}.`)
    process.exitCode = 1
    return
  }

  const source = readFileSync(new URL(guide, root), 'utf8').trim()
  const context = source.replace(markdownLink, (link, href) => {
    if (externalLink.test(href)) {
      return link
    }
    if (href.startsWith('#')) {
      return `](${guide}${href})`
    }
    const path = href.startsWith('/') ? href.slice(1) : posix.join(folder, href)
    return `](${path})`
  })

  console.log(`Guide: ${guide}\nPublic entry: ${entry}`)
  console.log('Placement and change guide: src/features/README.md')
  console.log(`\n${context}`)
  const testPattern = `${folder}/**/*.test.mjs`
  const tests = globSync(testPattern, { cwd: root })
    .map((file) => file.split(sep).join('/'))
    .sort()
  if (tests.length) {
    console.log(`\nOwner tests: \`node --test "${testPattern}"\``)
    console.log(tests.map((file) => `- ${file}`).join('\n'))
  }
  console.log('\nFollow the full verification instructions in AGENTS.md#verify-the-change.')
  console.log('For runtime, layout, art or packaging changes, run `npm run test:browser`.')
  console.log('For visual or gameplay edits, also run `npm run review` and inspect both recording pairs.')
  console.log('See the [browser walkthrough](tests/play.mjs).')
}

const args = process.argv.slice(2)
const owners = readdirSync(features, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && ownerName.test(entry.name))
  .map((entry) => entry.name)
  .sort()
const usage = `Usage: npm run context -- <owner>\nOwners: ${owners.join(', ')}`

if (args.length === 0) {
  console.log(usage)
} else if (args.length === 1 && owners.includes(args[0])) {
  showContext(args[0])
} else {
  console.error(`Expected one known feature owner.\n${usage}`)
  process.exitCode = 1
}
