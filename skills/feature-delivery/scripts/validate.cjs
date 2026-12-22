const path = require('node:path')
let ts
try {
  ts = require('typescript')
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error
  console.error(
    'TypeScript is required. Install the locked dependencies in a trusted checkout or set NODE_PATH to a trusted compiler directory.',
  )
  process.exit(2)
}

const [config, ...files] = process.argv.slice(2)
if (!config || !files.length) {
  console.error('Usage: node validate.cjs tsconfig.json file.ts [file.tsx ...]')
  process.exit(2)
}

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function diagnostic(error) {
  let location = config
  if (error.file && error.start !== undefined) {
    location =
      error.file.fileName + ':' + (error.file.getLineAndCharacterOfPosition(error.start).line + 1)
  }
  fail(location + ' TS' + error.code)
}

const project = ts.getParsedCommandLineOfConfigFile(
  path.resolve(config),
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: diagnostic,
  },
)
if (!project) process.exit(1)
project.errors.forEach(diagnostic)
const options = project.options
if (options.strict !== true) fail('Require strict: true')
const strictFlags = [
  'noImplicitAny',
  'strictNullChecks',
  'strictFunctionTypes',
  'strictBindCallApply',
  'strictPropertyInitialization',
  'strictBuiltinIteratorReturn',
  'noImplicitThis',
  'useUnknownInCatchVariables',
  'alwaysStrict',
]
for (const flag of strictFlags) {
  if (options[flag] === false) fail('Disabled strict option: ' + flag)
}
if (options.noCheck) fail('noCheck must be disabled')
if (process.exitCode) process.exit(1)

const program = ts.createProgram({
  rootNames: project.fileNames,
  options,
  projectReferences: project.projectReferences,
})
const checker = program.getTypeChecker()
const cache = ts.createModuleResolutionCache(
  process.cwd(),
  (name) => {
    if (ts.sys.useCaseSensitiveFileNames) return name
    return name.toLowerCase()
  },
  options,
)
program.getOptionsDiagnostics().forEach(diagnostic)
program.getGlobalDiagnostics().forEach(diagnostic)

function feature(file) {
  return file.replaceAll('\\', '/').match(/^(.*\/features\/[^/]+)\//)?.[1]
}

const targets = new Set(files.map((name) => path.resolve(name)))
for (const file of targets) {
  const source = program.getSourceFile(file)
  if (!source || !/\.[cm]?tsx?$/.test(file)) {
    fail(file + ' is not a TypeScript file in this project')
    continue
  }
  program.getSyntacticDiagnostics(source).forEach(diagnostic)
  program.getSemanticDiagnostics(source).forEach(diagnostic)
  const owner = feature(file)

  function report(pos, reason) {
    fail(file + ':' + (source.getLineAndCharacterOfPosition(pos).line + 1) + ' ' + reason)
  }

  function checkImport(specifier, node) {
    if (!specifier || !ts.isStringLiteralLike(specifier)) {
      report(node.getStart(source), 'Unverifiable module path')
      return
    }
    if (owner && /^axios(?:\/|$)/.test(specifier.text)) {
      const clause = node.importClause
      const bindings = clause?.namedBindings
      const typeOnly =
        clause?.isTypeOnly ||
        node.isTypeOnly ||
        ts.isImportTypeNode(node) ||
        (!clause?.name &&
          bindings &&
          ts.isNamedImports(bindings) &&
          bindings.elements.length &&
          bindings.elements.every((element) => element.isTypeOnly))
      if (!typeOnly) report(specifier.getStart(source), 'Use shared Axios clients')
    }
    const declarations = checker.getSymbolAtLocation(specifier)?.declarations
    let resolved = declarations?.find(ts.isSourceFile)?.fileName
    if (!resolved) {
      resolved = ts.resolveModuleName(specifier.text, file, options, ts.sys, cache).resolvedModule
        ?.resolvedFileName
    }
    if (!resolved) {
      if (!declarations?.some(ts.isModuleDeclaration))
        report(specifier.getStart(source), 'Unresolved module')
      return
    }
    const target = resolved.replaceAll('\\', '/')
    const other = feature(target)
    if (other && other !== owner && target !== other + '/index.ts') {
      report(specifier.getStart(source), 'Cross-feature import must use index.ts')
    }
  }

  function visit(node) {
    if (ts.isConditionalExpression(node)) {
      let parent = node.parent
      while (ts.isParenthesizedExpression(parent)) parent = parent.parent
      if (ts.isConditionalExpression(parent)) report(node.getStart(source), 'Nested ternary')
    }
    if (node.kind === ts.SyntaxKind.AnyKeyword) {
      report(node.getStart(source), 'Explicit any')
    } else if (
      (ts.isVariableDeclaration(node) ||
        ts.isParameter(node) ||
        ts.isBindingElement(node) ||
        ts.isCallExpression(node) ||
        ts.isPropertyAccessExpression(node) ||
        ts.isElementAccessExpression(node) ||
        ts.isPropertyDeclaration(node) ||
        ts.isAwaitExpression(node) ||
        ts.isNonNullExpression(node)) &&
      checker.getTypeAtLocation(node).flags & ts.TypeFlags.Any
    ) {
      report(node.getStart(source), 'Inferred any')
    }
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) checkImport(node.moduleSpecifier, node)
    } else if (ts.isExternalModuleReference(node)) {
      checkImport(node.expression, node)
    } else if (ts.isImportTypeNode(node)) {
      checkImport(node.argument.literal, node)
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      checkImport(node.arguments[0], node)
    }
    ts.forEachChild(node, visit)
  }

  function checkTrivia(node) {
    if (ts.isToken(node)) {
      const trivia = source.text.slice(node.pos, node.getStart(source))
      const offset = trivia.search(/\/[/*]/)
      if (offset >= 0) report(node.pos + offset, 'Code comment')
      return
    }
    for (const child of node.getChildren(source)) checkTrivia(child)
  }

  visit(source)
  checkTrivia(source)
}
if (!process.exitCode) console.log('PASS', targets.size, 'TypeScript files')
