#!/usr/bin/env node
/**
 * Compare two eval reports.
 *   npm run eval:compare -- evals/runs/run-a/report.json evals/runs/run-b/report.json
 *   npm run eval:compare -- <run-a-id> <run-b-id>
 */
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, RUNS_DIR } from './lib.mjs'

function loadReport(arg) {
  if (fs.existsSync(arg)) {
    return JSON.parse(fs.readFileSync(arg, 'utf8'))
  }
  const candidate = path.join(RUNS_DIR, arg, 'report.json')
  if (fs.existsSync(candidate)) {
    return JSON.parse(fs.readFileSync(candidate, 'utf8'))
  }
  const baseline = path.join(ROOT, 'evals/baselines', arg)
  if (fs.existsSync(baseline)) {
    return JSON.parse(fs.readFileSync(baseline, 'utf8'))
  }
  throw new Error(`Report not found: ${arg}`)
}

function byTask(report) {
  const map = new Map()
  for (const t of report.tasks) {
    const key = `${t.model || report.manifest.model || 'default'}#${t.task_id}#${t.rep || 1}`
    map.set(key, t)
  }
  return map
}

function main() {
  const [aArg, bArg] = process.argv.slice(2)
  if (!aArg || !bArg) {
    console.error('Usage: npm run eval:compare -- <report-a> <report-b>')
    process.exit(1)
  }
  const a = loadReport(aArg)
  const b = loadReport(bArg)

  console.log(`# Compare`)
  console.log(`A: ${a.manifest.run_id} · model ${a.manifest.model}`)
  console.log(`B: ${b.manifest.run_id} · model ${b.manifest.model}`)
  console.log('')

  const manifestKeys = [
    'task_set_commit',
    'validator_commit',
    'vale_commit',
    'cursor_cli_version',
  ]
  for (const k of manifestKeys) {
    if (a.manifest[k] !== b.manifest[k]) {
      console.log(`WARN: manifest.${k} differs (A=${a.manifest[k]} B=${b.manifest[k]})`)
    }
  }

  console.log(
    `Headline fitness: A=${a.summary.headline_fitness} → B=${b.summary.headline_fitness} (Δ ${(b.summary.headline_fitness - a.summary.headline_fitness).toFixed(4)})`
  )
  console.log(
    `Solved: ${a.summary.solved}/${a.summary.total} → ${b.summary.solved}/${b.summary.total}`
  )
  console.log('')
  console.log('| Task | A solved | B solved | Δ gates | Δ fab | Δ dist | Δ attempts |')
  console.log('|------|----------|----------|---------|-------|--------|------------|')

  const aMap = byTask(a)
  const keys = [...new Set([...aMap.keys(), ...byTask(b).keys()])].sort()
  const bMap = byTask(b)
  for (const key of keys) {
    const ta = aMap.get(key)
    const tb = bMap.get(key)
    if (!ta || !tb) {
      console.log(`| ${key} | ${ta?.solved ?? '-'} | ${tb?.solved ?? '-'} | n/a |`)
      continue
    }
    console.log(
      `| ${ta.task_id} | ${ta.solved} | ${tb.solved} | ${tb.gates_passed - ta.gates_passed} | ${tb.fabricated_facts - ta.fabricated_facts} | ${tb.reference_distance - ta.reference_distance} | ${tb.attempts - ta.attempts} |`
    )
  }
}

main()
