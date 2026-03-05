#!/usr/bin/env node

/**
 * Structural quality check for GenApp agent output.
 * Zero dependencies — runs with plain Node.js.
 *
 * Exit code 1 if any check fails.
 *
 * Usage: node scripts/check.js
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative, extname } from 'node:path'

const WORKSPACE = process.cwd()
const SRC = join(WORKSPACE, 'src')

let passed = 0
let failed = 0
const failures = []

function pass(msg) {
  passed++
  console.log(`✅ PASS: ${msg}`)
}

function fail(msg, detail) {
  failed++
  const line = `❌ FAIL: ${msg}${detail ? ` — ${detail}` : ''}`
  failures.push(line)
  console.log(line)
}

/**
 * Recursively collect files, skipping ignored dirs.
 */
function walkFiles(dir, ignore = new Set(['node_modules', '.git', 'dist', '.cache', '.vite'])) {
  const results = []
  if (!existsSync(dir)) return results
  for (const entry of readdirSync(dir)) {
    if (ignore.has(entry)) continue
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      results.push(...walkFiles(full, ignore))
    } else if (stat.isFile()) {
      results.push(full)
    }
  }
  return results
}

// ─── A. Forbidden patterns ───────────────────────────────────────

// A1. No @import url(...) in CSS files
{
  const cssFiles = walkFiles(WORKSPACE).filter((f) => extname(f) === '.css')
  const badCss = []
  for (const file of cssFiles) {
    const content = readFileSync(file, 'utf-8')
    if (/@import\s+url\s*\(/.test(content)) {
      badCss.push(relative(WORKSPACE, file))
    }
  }
  if (badCss.length === 0) {
    pass('No @import url() in CSS files')
  } else {
    fail('Found @import url() in CSS', badCss.join(', '))
  }
}

// A2. No extra .css files (only src/index.css allowed)
{
  const cssFiles = walkFiles(SRC).filter((f) => extname(f) === '.css')
  const extra = cssFiles
    .map((f) => relative(WORKSPACE, f))
    .filter((f) => f !== 'src/index.css')
  if (extra.length === 0) {
    pass('No extra CSS files (only src/index.css)')
  } else {
    fail('Found extra CSS files', extra.join(', '))
  }
}

// A3. No inline style={{}} in TSX files
{
  const tsxFiles = walkFiles(SRC).filter((f) => extname(f) === '.tsx')
  const badTsx = []
  for (const file of tsxFiles) {
    const content = readFileSync(file, 'utf-8')
    // Match style={{ ... }} but ignore string literals and comments
    if (/\bstyle\s*=\s*\{\s*\{/.test(content)) {
      badTsx.push(relative(WORKSPACE, file))
    }
  }
  if (badTsx.length === 0) {
    pass('No inline style={{}} in TSX files')
  } else {
    fail('Found inline styles', badTsx.join(', '))
  }
}

// A4. No lucide-react imports
{
  const tsxFiles = walkFiles(SRC).filter((f) => /\.tsx?$/.test(extname(f)))
  const badImports = []
  for (const file of tsxFiles) {
    const content = readFileSync(file, 'utf-8')
    if (/from\s+['"]lucide-react['"]/.test(content) || /import\s+.*['"]lucide-react['"]/.test(content)) {
      badImports.push(relative(WORKSPACE, file))
    }
  }
  if (badImports.length === 0) {
    pass('No lucide-react imports (use @phosphor-icons/react)')
  } else {
    fail('Found lucide-react imports', badImports.join(', '))
  }
}

// ─── B. Structure checks ────────────────────────────────────────

// B1. src/App.tsx exists and is non-empty
{
  const appTsx = join(SRC, 'App.tsx')
  if (!existsSync(appTsx)) {
    fail('src/App.tsx must exist')
  } else {
    const content = readFileSync(appTsx, 'utf-8').trim()
    if (content.length === 0) {
      fail('src/App.tsx is empty')
    } else {
      pass('src/App.tsx exists and is non-empty')
    }
  }
}

// B2. src/main.tsx exists
{
  const mainTsx = join(SRC, 'main.tsx')
  if (existsSync(mainTsx)) {
    pass('src/main.tsx exists')
  } else {
    fail('src/main.tsx must exist')
  }
}

// B3. index.html exists
{
  const indexHtml = join(WORKSPACE, 'index.html')
  if (existsSync(indexHtml)) {
    pass('index.html exists')
  } else {
    fail('index.html must exist')
  }
}

// B4. TSX files have exports (not empty stubs)
{
  const tsxFiles = walkFiles(SRC).filter((f) => extname(f) === '.tsx' && !f.endsWith('main.tsx'))
  const noExport = []
  for (const file of tsxFiles) {
    const content = readFileSync(file, 'utf-8')
    if (!/\bexport\b/.test(content)) {
      noExport.push(relative(WORKSPACE, file))
    }
  }
  if (noExport.length === 0) {
    pass('All TSX files have exports')
  } else {
    fail('TSX files missing exports', noExport.join(', '))
  }
}

// ─── C. Basic quality ───────────────────────────────────────────

// C1. src/App.tsx is not just the template placeholder
{
  const appTsx = join(SRC, 'App.tsx')
  if (existsSync(appTsx)) {
    const content = readFileSync(appTsx, 'utf-8')
    // Check if it's basically the unchanged template
    const isTemplate =
      content.includes('Your GenApp project is ready') &&
      content.includes('Hello, World') &&
      !content.includes('components/')
    if (isTemplate) {
      fail('src/App.tsx still has default template content — agent did not modify it')
    } else {
      pass('src/App.tsx has been customized')
    }
  }
}

// C2. No console.log in src/ files (server/ is OK)
{
  const srcFiles = walkFiles(SRC).filter((f) => /\.tsx?$/.test(extname(f)))
  const badLogs = []
  for (const file of srcFiles) {
    const content = readFileSync(file, 'utf-8')
    // Match console.log but not commented-out lines
    const lines = content.split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      if (line.startsWith('//') || line.startsWith('*')) continue
      if (/\bconsole\.log\b/.test(line)) {
        badLogs.push(`${relative(WORKSPACE, file)}:${i + 1}`)
        break // one per file is enough
      }
    }
  }
  if (badLogs.length === 0) {
    pass('No console.log in src/ files')
  } else {
    fail('Found console.log in frontend code', badLogs.join(', '))
  }
}

// ─── Summary ────────────────────────────────────────────────────

console.log('')
const total = passed + failed
console.log(`Summary: ${passed}/${total} checks passed, ${failed} failed`)

if (failed > 0) {
  console.log('')
  console.log('Failures:')
  for (const f of failures) {
    console.log(`  ${f}`)
  }
  process.exit(1)
}
