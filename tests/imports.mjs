import { readFileSync } from 'node:fs'
import { isBuiltin } from 'node:module'
import ts from 'typescript'

const { dependencies, devDependencies } = JSON.parse(readFileSync('package.json', 'utf8'))
export const pureModules = new Set(['src/core/protocol.ts'])
const browserGlobals = new Set(['document', 'window', 'navigator', 'Image', 'Phaser'])
const remote = /^(?:[a-z]+:|\/\/)/iu
const testFile = /\.test\.[^.]+$/u

function packageError(file, path) {
  const tooling = file.startsWith('tests/') || testFile.test(file)
  if (isBuiltin(path)) {
    return tooling || file.startsWith('server/') ? undefined : 'keep Node modules outside the browser'
  }
  if (remote.test(path)) {
    return 'keep offline assets local'
  }
  const name = path
    .split('/')
    .slice(0, path.startsWith('@') ? 2 : 1)
    .join('/')
  if (!(Object.hasOwn(dependencies, name) || (tooling && Object.hasOwn(devDependencies, name)))) {
    return 'declare the package in package.json or use a relative path'
  }
}

function callImports(node) {
  const callee = node.expression
  return callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === 'require')
}

export function moduleImports(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest)
  const violations = []
  const imports = []
  const pure = pureModules.has(file)
  function check(node, runtime) {
    if (!(node && ts.isStringLiteralLike(node))) {
      violations.push(`${file} — use a literal module path`)
      return
    }
    const fileName = node.text
    if ((fileName.startsWith('.') || fileName.startsWith('/')) && !fileName.startsWith('//')) {
      imports.push({ fileName, pureRuntime: pure && runtime })
      return
    }
    const reason = packageError(file, fileName)
    if (reason) {
      violations.push(`${file} imports ${fileName} — ${reason}`)
    } else if (pure && runtime) {
      violations.push(
        `${file} imports ${fileName} — keep shared contracts pure and move runtime dependencies to the adapter`
      )
    }
  }
  function checkCall(node) {
    if (
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isMetaProperty(node.expression.expression) &&
      node.expression.name.text === 'glob'
    ) {
      const [pattern] = node.arguments
      if (
        file !== 'src/app/game-scene.ts' ||
        !pattern ||
        !ts.isStringLiteralLike(pattern) ||
        pattern.text !== '../generated/*.png'
      ) {
        violations.push(`${file} — reserve Vite globs for generated PNGs in game-scene.ts`)
      }
    }
    if (callImports(node)) {
      check(node.arguments[0], true)
    }
  }
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) {
        check(node.moduleSpecifier, !(node.importClause?.isTypeOnly || node.isTypeOnly))
      }
      return
    }
    if (ts.isQualifiedName(node)) {
      return
    }
    if (ts.isImportTypeNode(node)) {
      check(node.argument.literal, false)
    }
    if (ts.isExternalModuleReference(node)) {
      check(node.expression, true)
    }
    if (ts.isCallExpression(node)) {
      checkCall(node)
    }
    if (pure && ts.isIdentifier(node) && browserGlobals.has(node.text)) {
      violations.push(
        `${file} uses ${node.text} — keep shared contracts pure and pass values from the adapter`
      )
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return { imports, violations }
}
