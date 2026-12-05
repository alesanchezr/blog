#!/usr/bin/env node
/**
 * Scope gate: PRs labeled "content" must not change app/lib/scripts code.
 * Enforces the Phase 4 / RFC scope check.
 *
 * Usage:
 *   node scripts/check-content-scope.mjs
 * Env:
 *   CONTENT_SCOPE_BASE  — git ref to diff against (default: origin/main)
 *   CONTENT_SCOPE_ENFORCE — set to "1" to fail (default: enforce when label present via CI)
 */
import { execSync } from 'node:child_process'

const FORBIDDEN_PREFIXES = ['src/lib/', 'src/components/', 'scripts/']
const base = process.env.CONTENT_SCOPE_BASE || 'origin/main'

function changedFiles() {
  try {
    const out = execSync(`git diff --name-only ${base}...HEAD`, {
      encoding: 'utf8',
    })
    return out
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
  } catch (err) {
    console.error('check-content-scope: could not diff against', base)
    console.error(String(err?.stderr || err?.message || err))
    process.exit(1)
  }
}

const files = changedFiles()
const bad = files.filter((f) =>
  FORBIDDEN_PREFIXES.some((p) => f === p.slice(0, -1) || f.startsWith(p))
)

if (bad.length === 0) {
  console.log('check-content-scope: ok')
  process.exit(0)
}

console.error('check-content-scope: content-labeled PRs cannot change:')
for (const f of bad) console.error(`  ${f}`)
console.error(
  'rule: RFC scope gate — content PRs stay in src/content/, public/content/, facts.yml, memory-bank/'
)
process.exit(1)
