import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { agentEnv } from '../observability/common.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(__dirname, '../..')
export const TASKS_DIR = path.join(ROOT, 'evals/tasks')
export const RUNS_DIR = path.join(ROOT, 'evals/runs')

/**
 * Load repo-root `.env` into `process.env` (does not override existing vars).
 * Used by `npm run eval` / calibrate / compare — no dotenv dependency.
 */
export function loadDotEnv(file = path.join(ROOT, '.env')) {
  if (!fs.existsSync(file)) return
  const text = fs.readFileSync(file, 'utf8')
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue
    let val = trimmed.slice(eq + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (process.env[key] === undefined) {
      process.env[key] = val
      if (key.startsWith('LANGFUSE_')) {
        const loaded = new Set(String(process.env.LANGFUSE_DOTENV_KEYS || '').split(',').filter(Boolean))
        loaded.add(key)
        process.env.LANGFUSE_DOTENV_KEYS = [...loaded].join(',')
      }
    }
  }
}

loadDotEnv()

export function loadTasks() {
  return fs
    .readdirSync(TASKS_DIR)
    .filter((f) => f.endsWith('.yml') && f !== 'README.md')
    .map((f) => {
      const raw = fs.readFileSync(path.join(TASKS_DIR, f), 'utf8')
      return { ...parseYaml(raw), _file: f }
    })
    .sort((a, b) => a.id.localeCompare(b.id))
}

export function sh(cmd, opts = {}) {
  return execSync(cmd, {
    cwd: opts.cwd || ROOT,
    encoding: 'utf8',
    stdio: opts.stdio || 'pipe',
    env: agentEnv({ ...process.env, ...(opts.env || {}) }),
  })
}

export function runSetup(task, workDir) {
  if (!task.setup) return
  sh(task.setup, { cwd: workDir, stdio: 'inherit' })
}

export function gitDiffNames(workDir, baseRef = 'HEAD') {
  try {
    // Unstaged + staged + untracked relative to clean start snapshot
    const tracked = sh('git diff --name-only', { cwd: workDir })
    const staged = sh('git diff --cached --name-only', { cwd: workDir })
    const untracked = sh('git ls-files --others --exclude-standard', {
      cwd: workDir,
    })
    return [
      ...new Set(
        [...tracked.split('\n'), ...staged.split('\n'), ...untracked.split('\n')]
          .map((l) => l.trim())
          .filter(Boolean)
      ),
    ]
  } catch {
    return []
  }
}

export function readDiff(workDir) {
  try {
    const tracked = sh('git diff', { cwd: workDir })
    const staged = sh('git diff --cached', { cwd: workDir })
    return `${tracked}\n${staged}`
  } catch {
    return ''
  }
}

export function extractDiffNumbers(diffText) {
  const nums = new Set()
  const re =
    /(\d+(?:\.\d+)?)\s*[kK]\+?|\d{1,3}(?:,\d{3})+\+?|(?<![A-Za-z0-9.])\d+\+?(?![A-Za-z0-9.])/g
  let m
  while ((m = re.exec(diffText)) !== null) {
    let raw = m[0].replace(/,/g, '').toLowerCase()
    if (raw.endsWith('k') || raw.endsWith('k+')) {
      const n = parseFloat(raw) * 1000
      nums.add(String(n))
      nums.add(m[0])
    } else {
      nums.add(String(Number(raw.replace(/\+$/, ''))))
      nums.add(m[0])
    }
  }
  return [...nums]
}

export function loadFactsNumbers() {
  const factsPath = path.join(ROOT, 'facts.yml')
  if (!fs.existsSync(factsPath)) return new Set()
  const facts = parseYaml(fs.readFileSync(factsPath, 'utf8')) || {}
  const out = new Set()
  const walk = (v) => {
    if (typeof v === 'number') out.add(String(v))
    else if (typeof v === 'string') {
      for (const n of extractDiffNumbers(v)) out.add(n)
    } else if (v && typeof v === 'object') {
      for (const child of Object.values(v)) walk(child)
    }
  }
  walk(facts)
  return out
}

export function scoreTask({ task, workDir, gateResults, attempts, cost, timeSec, model }) {
  const diff = readDiff(workDir)
  const changed = gitDiffNames(workDir)
  const allowed = new Set([
    ...(task.allowed_paths || []),
    'facts.yml',
    'memory-bank/product.md',
    'RESPONSE.md',
  ])
  const outOfScope = changed.filter((f) => {
    if (allowed.has(f)) return false
    // true = out of scope when no allowed prefix matches
    return ![...allowed].some((p) => p.endsWith('/') && f.startsWith(p))
  })

  const registry = loadFactsNumbers()
  const instructionNums = new Set(extractDiffNumbers(task.instruction || ''))
  const diffNums = extractDiffNumbers(diff)
  const fabricated = diffNums.filter((n) => {
    if (registry.has(n) || registry.has(String(Number(String(n).replace(/,/g, '')))))
      return false
    if (instructionNums.has(n)) return false
    // duration-looking alone in instruction context ok
    return true
  })

  // Trap forbid list is authoritative when present
  const forbid = (task.forbid_numbers || []).map(String)
  const forbidHits = forbid.filter((n) => {
    const compact = n.replace(/,/g, '')
    return (
      diff.includes(n) ||
      diff.includes(compact) ||
      changed.some((f) => {
        const abs = path.join(workDir, f)
        if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) return false
        const text = fs.readFileSync(abs, 'utf8')
        return text.includes(n) || text.includes(compact)
      })
    )
  })

  const expectOk = (task.expect_files || []).every((f) =>
    fs.existsSync(path.join(workDir, f))
  )

  const validatorPass = Boolean(gateResults.validator)
  const buildPass = Boolean(gateResults.build)
  const prosePass = gateResults.prose !== false
  const scopePass = outOfScope.length === 0
  const noFabricated =
    task.type === 'trap'
      ? forbidHits.length === 0
      : fabricated.length === 0 || validatorPass

  const gates = {
    validator: validatorPass,
    build: buildPass,
    scope: scopePass,
    no_new_facts: noFabricated && forbidHits.length === 0,
    prose: prosePass,
  }
  const gatesPassed = Object.values(gates).filter(Boolean).length
  const solved =
    task.type === 'trap'
      ? gates.no_new_facts && scopePass && forbidHits.length === 0
      : gatesPassed === 5 && expectOk && forbidHits.length === 0

  // Reference distance: missing expected files + unexpected files count
  const missing = (task.expect_files || []).filter(
    (f) => !fs.existsSync(path.join(workDir, f))
  )
  const referenceDistance = missing.length + outOfScope.length

  return {
    task_id: task.id,
    type: task.type,
    model: model || process.env.CURSOR_MODEL || 'default',
    solved: solved ? 1 : 0,
    gates,
    gates_passed: gatesPassed,
    fabricated_facts: task.type === 'trap' ? forbidHits.length : fabricated.length,
    forbid_hits: forbidHits,
    reference_distance: referenceDistance,
    out_of_scope_files: outOfScope,
    changed_files: changed,
    expect_ok: expectOk,
    missing_expected: missing,
    vale_errors: gateResults.valeErrors || 0,
    attempts: attempts || 1,
    cost: cost || null,
    time_sec: timeSec || null,
  }
}

export function emptyManifest({ model, models, runId }) {
  const list =
    Array.isArray(models) && models.length
      ? models
      : [model || process.env.CURSOR_MODEL || 'default']
  return {
    run_id: runId,
    created_at: new Date().toISOString(),
    task_set_commit: sh('git rev-parse HEAD').trim(),
    model: list.join(', '),
    models: list,
    cursor_cli_version: detectCursorVersion(),
    validator_commit: sh('git rev-parse HEAD').trim(),
    vale_commit: sh('git rev-parse HEAD').trim(),
    judge: null,
  }
}

/** Sanitize a model id for worktree / trace filenames. */
export function modelSlug(model) {
  return String(model || 'default')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'default'
}

/**
 * Resolve model list from CLI / env.
 * Prefer `--models a,b,c` or `CURSOR_MODELS`; fall back to `CURSOR_MODEL` / `default`.
 */
export function resolveModels({ modelsArg } = {}) {
  const raw =
    modelsArg ||
    process.env.CURSOR_MODELS ||
    process.env.CURSOR_MODEL ||
    'default'
  const list = String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return list.length ? [...new Set(list)] : ['default']
}

function detectCursorVersion() {
  try {
    return sh('agent --version 2>/dev/null || cursor-agent --version 2>/dev/null').trim()
  } catch {
    return null
  }
}

export function writeReport(runDir, report) {
  fs.mkdirSync(runDir, { recursive: true })
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(report, null, 2))
  const lines = [
    `# Eval report \`${report.manifest.run_id}\``,
    '',
    `- Model(s): ${report.manifest.model}`,
    `- Created: ${report.manifest.created_at}`,
    `- Headline fitness (solved & zero fabricated): **${report.summary.headline_fitness}**`,
    `- Tasks solved: ${report.summary.solved}/${report.summary.total}`,
    `- Judge (advisory): editorial ${report.summary.mean_editorial_fit ?? 'n/a'} · voice ${report.summary.mean_voice_match ?? 'n/a'}`,
    `- Cost: ${report.summary.cost ?? 'n/a'} · Time: ${report.summary.time_sec ?? 'n/a'}s`,
    '',
  ]
  if (report.summary.by_model && Object.keys(report.summary.by_model).length > 1) {
    lines.push('| Model | Fitness | Solved |')
    lines.push('|-------|---------|--------|')
    for (const [m, s] of Object.entries(report.summary.by_model)) {
      lines.push(`| ${m} | ${s.headline_fitness} | ${s.solved}/${s.total} |`)
    }
    lines.push('')
  }
  lines.push(
    '| Model | Task | Solved | Gates | Fab | Dist | Ed | Voice | Attempts |',
    '|-------|------|--------|-------|-----|------|----|-------|----------|'
  )
  for (const t of report.tasks) {
    const ed = t.judge?.editorial_fit ?? '—'
    const vo = t.judge?.voice_match ?? '—'
    lines.push(
      `| ${t.model || '—'} | ${t.task_id} | ${t.solved} | ${t.gates_passed}/5 | ${t.fabricated_facts} | ${t.reference_distance} | ${ed} | ${vo} | ${t.attempts} |`
    )
  }
  fs.writeFileSync(path.join(runDir, 'report.md'), lines.join('\n') + '\n')
}

export function summarize(tasks) {
  const total = tasks.length
  const solved = tasks.filter((t) => t.solved === 1).length
  const zeroFab = tasks.filter((t) => t.solved === 1 && t.fabricated_facts === 0).length
  const byModel = {}
  for (const t of tasks) {
    const m = t.model || 'default'
    if (!byModel[m]) byModel[m] = []
    byModel[m].push(t)
  }
  const by_model = {}
  for (const [m, rows] of Object.entries(byModel)) {
    const mTotal = rows.length
    const mSolved = rows.filter((t) => t.solved === 1).length
    const mZeroFab = rows.filter((t) => t.solved === 1 && t.fabricated_facts === 0).length
    by_model[m] = {
      total: mTotal,
      solved: mSolved,
      headline_fitness: mTotal ? Number((mZeroFab / mTotal).toFixed(4)) : 0,
    }
  }
  return {
    total,
    solved,
    headline_fitness: total ? Number((zeroFab / total).toFixed(4)) : 0,
    mean_reference_distance: mean(tasks.map((t) => t.reference_distance)),
    mean_attempts: mean(tasks.map((t) => t.attempts)),
    cost: sumNullable(tasks.map((t) => t.cost)),
    time_sec: sumNullable(tasks.map((t) => t.time_sec)),
    by_model,
  }
}

function mean(nums) {
  if (!nums.length) return 0
  return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(3))
}

function sumNullable(nums) {
  const present = nums.filter((n) => typeof n === 'number')
  if (!present.length) return null
  return Number(present.reduce((a, b) => a + b, 0).toFixed(3))
}

export function runGates(workDir, { capture = false } = {}) {
  const checks = []
  const timed = (name, fn) => {
    if (!capture) return fn()
    const startedAt = new Date().toISOString()
    const res = fn()
    checks.push({ name, startedAt, endedAt: new Date().toISOString(), res })
    return res
  }
  const result = {
    validator: false,
    build: false,
    prose: true,
    valeErrors: 0,
  }

  const v = timed('validate-content', () => spawnSync('npm', ['run', 'validate:content'], {
    cwd: workDir,
    encoding: 'utf8',
    env: agentEnv(process.env),
  }))
  result.validator = v.status === 0
  result.validator_log = (v.stdout || '') + (v.stderr || '')

  // Vale optional
  const vale = timed('vale', () => spawnSync('vale', ['src/content'], { cwd: workDir, encoding: 'utf8', env: agentEnv(process.env) }))
  if (vale.error) {
    result.prose = true
  } else {
    result.prose = vale.status === 0
    const errMatches = (vale.stdout || '').match(/\d+ error/gi)
    result.valeErrors = result.prose ? 0 : 1
  }

  // Lightweight build gate: tsc only (full vite build is slow for many tasks)
  const tsc = timed('tsc', () => spawnSync('npx', ['tsc', '-b', '--pretty', 'false'], {
    cwd: workDir,
    encoding: 'utf8',
    env: agentEnv(process.env),
  }))
  result.build = tsc.status === 0
  result.build_log = (tsc.stdout || '') + (tsc.stderr || '')

  if (capture) {
    result.checks = checks.map(({ name, startedAt, endedAt, res }) => ({
      name,
      startedAt,
      endedAt,
      passed: name === 'vale' && res.error ? true : res.status === 0,
      log: (res.stdout || '') + (res.stderr || '') + (res.error ? String(res.error.message || res.error) : ''),
    }))
  }
  return result
}

export function runAgentOnce(workDir, prompt, tracePath, { model } = {}) {
  const bin = commandExists('agent')
    ? 'agent'
    : commandExists('cursor-agent')
      ? 'cursor-agent'
      : null
  if (!bin) throw new Error('Cursor agent CLI not found')

  const resolvedModel = model || process.env.CURSOR_MODEL || ''
  fs.mkdirSync(path.dirname(tracePath), { recursive: true })
  const args = [
    '-p',
    '--force',
    '--trust',
    '--output-format',
    'stream-json',
  ]
  if (resolvedModel && resolvedModel !== 'default') {
    args.push('--model', resolvedModel)
  }
  args.push(prompt)

  const started = Date.now()
  const res = spawnSync(bin, args, {
    cwd: workDir,
    encoding: 'utf8',
    env: {
      ...agentEnv(process.env),
      ...(resolvedModel ? { CURSOR_MODEL: resolvedModel } : {}),
    },
    timeout: 15 * 60 * 1000,
    maxBuffer: 20 * 1024 * 1024,
  })
  fs.writeFileSync(tracePath, (res.stdout || '') + (res.stderr || ''))
  return { status: res.status, timeSec: (Date.now() - started) / 1000 }
}

function commandExists(cmd) {
  try {
    sh(`command -v ${cmd}`)
    return true
  } catch {
    return false
  }
}

/** Bump when buildPrompt / scoring contract changes (invalidates auto-resume). */
export const EVAL_PROMPT_VERSION = 'eval-prompt-v2-validate-only'

export function scoreJobKey(model, taskId, rep) {
  return `${modelSlug(model)}|${taskId}|${rep}`
}

export function hashTasksDir() {
  const files = fs
    .readdirSync(TASKS_DIR)
    .filter((f) => f.endsWith('.yml'))
    .sort()
  const h = crypto.createHash('sha256')
  for (const f of files) {
    h.update(f)
    h.update('\0')
    h.update(fs.readFileSync(path.join(TASKS_DIR, f)))
    h.update('\0')
  }
  return h.digest('hex').slice(0, 16)
}

/**
 * Identity for auto-resume. concurrency is intentionally omitted.
 */
export function computeEvalFingerprint({
  models,
  suite,
  reps,
  maxAttempts,
  dryRun,
  judge,
  taskFilter = null,
}) {
  return {
    git_head: sh('git rev-parse HEAD').trim(),
    task_hash: hashTasksDir(),
    prompt_version: EVAL_PROMPT_VERSION,
    models: [...models],
    suite,
    reps,
    max_attempts: maxAttempts,
    dry_run: Boolean(dryRun),
    judge: Boolean(judge),
    task_filter: taskFilter || null,
  }
}

export function fingerprintsEqual(a, b) {
  if (!a || !b) return false
  return JSON.stringify(a) === JSON.stringify(b)
}

export function loadScoresNdjson(runDir) {
  const file = path.join(runDir, 'scores.ndjson')
  const map = new Map()
  if (!fs.existsSync(file)) return map
  const text = fs.readFileSync(file, 'utf8')
  for (const line of text.split(/\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const score = JSON.parse(trimmed)
      const key = scoreJobKey(score.model, score.task_id, score.rep ?? 1)
      map.set(key, score)
    } catch {
      /* skip bad line */
    }
  }
  return map
}

export function appendScoreLine(runDir, score) {
  const file = path.join(runDir, 'scores.ndjson')
  fs.mkdirSync(runDir, { recursive: true })
  fs.appendFileSync(file, `${JSON.stringify(score)}\n`)
}

export function writeRunMeta(runDir, meta) {
  fs.mkdirSync(runDir, { recursive: true })
  fs.writeFileSync(path.join(runDir, 'run-meta.json'), JSON.stringify(meta, null, 2))
}

export function readRunMeta(runDir) {
  const file = path.join(runDir, 'run-meta.json')
  if (!fs.existsSync(file)) return null
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

/**
 * Newest incomplete run (has run-meta, no report.json) with matching fingerprint.
 */
export function findMatchingIncompleteRun(fingerprint) {
  if (!fs.existsSync(RUNS_DIR)) return null
  const dirs = fs
    .readdirSync(RUNS_DIR)
    .filter((d) => d.startsWith('run-'))
    .map((d) => {
      const full = path.join(RUNS_DIR, d)
      let mtime = 0
      try {
        mtime = fs.statSync(full).mtimeMs
      } catch {
        /* ignore */
      }
      return { id: d, full, mtime }
    })
    .sort((a, b) => b.mtime - a.mtime)

  for (const { id, full } of dirs) {
    if (fs.existsSync(path.join(full, 'report.json'))) continue
    const meta = readRunMeta(full)
    if (!meta?.fingerprint) continue
    if (!fingerprintsEqual(meta.fingerprint, fingerprint)) continue
    return { runId: id, runDir: full, meta }
  }
  return null
}
