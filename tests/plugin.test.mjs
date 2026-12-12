import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const css = fs.readFileSync(path.join(root, 'desktop/skin.css'), 'utf8')
const built = fs.readFileSync(path.join(root, 'desktop/plugin.js'), 'utf8')

// Split top-level and @media rule bodies into selector lists (good enough for this hand-written sheet).
function selectors(sheet) {
  const s = sheet.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("[^"]*"\)/g, 'url()')
  const out = []
  const re = /([^{}]+)\{/g
  let m
  while ((m = re.exec(s))) {
    const sel = m[1].trim()
    if (sel.startsWith('@')) continue
    out.push(...sel.split(',').map(x => x.trim()).filter(Boolean))
  }
  return out
}

test('every rule only applies while the switch is on', () => {
  const sels = selectors(css)
  assert.ok(sels.length > 30)
  for (const sel of sels) assert.match(sel, /^html\[data-thread-polish\]/, sel)
})

test('braces balance', () => {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("[^"]*"\)/g, '')
  assert.equal((s.match(/{/g) || []).length, (s.match(/}/g) || []).length)
})

test('built plugin is current and imports only the SDK and React', () => {
  assert.ok(built.includes(JSON.stringify(css)), 'run node scripts/build.mjs')
  const version = fs.readFileSync(path.join(root, 'plugin.yaml'), 'utf8').match(/^version:\s*(\S+)/m)[1]
  assert.ok(built.includes(`const VERSION = ${JSON.stringify(version)}`))
  const imports = [...built.matchAll(/^import .* from '([^']+)'/gm)].map(m => m[1])
  assert.deepEqual([...new Set(imports)].sort(), ['@hermes/plugin-sdk', 'react/jsx-runtime'])
})
