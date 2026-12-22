const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')
const { spawnSync } = require('node:child_process')

test('reviewers expose only read tools', () => {
  for (const role of ['dev-qa', 'dev-team-lead']) {
    const agent = fs.readFileSync(path.join(__dirname, '../agents', role + '.md'), 'utf8')
    assert.deepEqual(
      agent
        .match(/^tools: \[(.*)\]$/m)[1]
        .split(', ')
        .sort(),
      ['Glob', 'Grep', 'Read', 'read_file'],
    )
  }
})

test('strict project, comments, any and feature boundaries', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-team-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const script = path.resolve(__dirname, '../skills/feature-delivery/scripts/validate.cjs')
  function write(file, text) {
    const target = path.join(dir, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, text)
    return file
  }
  const base = { strict: true, paths: { '@/*': ['./*'] } }
  write('base.json', JSON.stringify({ compilerOptions: base }))
  write('tsconfig.json', JSON.stringify({ extends: './base.json' }))
  write('axios.d.ts', "declare module 'axios' { export type ResponseData = string }")
  write('runtime.d.ts', "declare module 'node:example' { export const size: number }")
  write('features/b/internal.ts', 'export const value = 2')
  write('features/b/index.ts', "export { value } from './internal'")
  write('features/a/internal.ts', 'export const count = 1')
  const valid = write(
    'features/a/valid.ts',
    [
      "import { value } from '@/features/b'",
      "import type { ResponseData } from 'axios'",
      "import { size } from 'node:example'",
      "import { count } from './internal'",
      "export const url = 'https://example.org/*data*/'",
      'export const sum = count + value + size',
    ].join('\n'),
  )
  function run(...files) {
    return spawnSync(process.execPath, [script, 'tsconfig.json', ...files], {
      cwd: dir,
      encoding: 'utf8',
    })
  }
  const good = run(valid)
  assert.equal(good.status, 0, good.stderr)
  const cases = [
    ['export const x: any = 1', 'Explicit any'],
    ['export const x = JSON.parse("1")', 'Inferred any'],
    ['export const x = 1 // trailing', 'Code comment'],
    ['/* block */ export const x = 2', 'Code comment'],
    ["export { value } from '@/features/b/internal'", 'Cross-feature'],
    ["import { value } from '../b/internal'", 'Cross-feature'],
    ["export type X = typeof import('../b/internal').value", 'Cross-feature'],
    ["export const load = () => import('../b/internal')", 'Cross-feature'],
    ["import 'axios'", 'Use shared Axios clients'],
    ["import 'missing-side-effect'", 'Unresolved module'],
    [
      "const target = '../b/internal'; export const lazy = import(target)",
      'Unverifiable module path',
    ],
    ['export const x = true ? 1 : false ? 2 : 3', 'Nested ternary'],
    ['export function identity(x) { return x }', 'TS7006'],
  ]
  const files = cases.map(([code], i) => write('features/a/bad' + i + '.ts', code))
  const bad = run(...files)
  assert.equal(bad.status, 1)
  for (const [i, file] of files.entries()) {
    assert.ok(bad.stderr.includes(file + ':1 ' + cases[i][1]), bad.stderr)
  }
  write(
    'tsconfig.json',
    JSON.stringify({ compilerOptions: { strict: false, noImplicitAny: false } }),
  )
  const loose = run(valid)
  assert.equal(loose.status, 1)
  assert.match(loose.stderr, /Require strict: true/)
  assert.match(loose.stderr, /Disabled strict option: noImplicitAny/)
})
