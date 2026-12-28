#!/usr/bin/env node
/**
 * Eval harness — run Cursor (or dry-run gates) on evals/tasks.
 *
 *   npm run eval --                  # all tasks, agent mode if CURSOR_API_KEY set
 *   npm run eval -- --task trap-pycon-attendees
 *   npm run eval -- --dry-run        # setup + score without calling the agent
 *   npm run eval -- --models a,b,c   # sweep multiple Cursor models in one run
 *   npm run eval -- --suite smoke --max-attempts 1 --concurrency 2
 *   npm run eval -- --judge          # advisory OpenRouter+Jev scores
 *   npm run eval -- --fresh          # ignore incomplete checkpoint; new run id
 *   EVAL_REPS=3 npm run eval
 *
 * Auto-resume: re-running the same command (same HEAD, tasks, models, suite, …)
 * continues an incomplete run via scores.ndjson. Fingerprint mismatch starts fresh.
 *
 * Keys: repo-root `.env` (see `.env.example`) or shell exports.
 * Models: `--models` / `CURSOR_MODELS` (comma-separated) or single `CURSOR_MODEL`.
 * Speed: `EVAL_CONCURRENCY`, `EVAL_MAX_ATTEMPTS`, `EVAL_SUITE`, `EVAL_JUDGE=1`.
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  ROOT,
  RUNS_DIR,
  loadTasks,
  runSetup,
  runGates,
  runAgentOnce,
  scoreTask,
  emptyManifest,
  writeReport,
  summarize,
  sh,
  readDiff,
  resolveModels,
  modelSlug,
  scoreJobKey,
  computeEvalFingerprint,
  loadScoresNdjson,
  appendScoreLine,
  writeRunMeta,
  findMatchingIncompleteRun,
} from './lib.mjs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { judgeDiff } from './judge.mjs'
import { beginEval, beginEvalTask, finishEvalTask, recordEvalInstructions, updateFile } from '../observability/capture.mjs'
import { captureEnabled } from '../observability/config.mjs'
import { hash } from '../observability/common.mjs'

let cancelled = false

function parseArgs(argv) {
  const out = {
    dryRun: false,
    task: null,
    reps: Number(process.env.EVAL_REPS || 1),
    models: null,
    maxAttempts: Number(process.env.EVAL_MAX_ATTEMPTS || 3),
    judge:
      process.env.EVAL_JUDGE === '1' ||
      process.env.EVAL_JUDGE === 'true',
    concurrency: Number(process.env.EVAL_CONCURRENCY || 2),
    suite: process.env.EVAL_SUITE || 'all',
    fresh: false,
  }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dry-run') out.dryRun = true
    if (argv[i] === '--task') out.task = argv[++i]
    if (argv[i] === '--reps') out.reps = Number(argv[++i])
    if (argv[i] === '--models') out.models = argv[++i]
    if (argv[i] === '--max-attempts') out.maxAttempts = Number(argv[++i])
    if (argv[i] === '--judge') out.judge = true
    if (argv[i] === '--concurrency') out.concurrency = Number(argv[++i])
    if (argv[i] === '--suite') out.suite = argv[++i]
    if (argv[i] === '--fresh') out.fresh = true
  }
  if (!Number.isFinite(out.maxAttempts) || out.maxAttempts < 1) out.maxAttempts = 1
  if (!Number.isFinite(out.concurrency) || out.concurrency < 1) out.concurrency = 1
  if (!Number.isFinite(out.reps) || out.reps < 1) out.reps = 1
  return out
}

/** Serialize git worktree add/remove under parallel workers. */
function createMutex() {
  let chain = Promise.resolve()
  return function withLock(fn) {
    const run = chain.then(fn, fn)
    chain = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }
}

function makeWorktree(runId, taskId, model, rep) {
  const dir = path.join(
    RUNS_DIR,
    runId,
    'worktrees',
    `${taskId}-${modelSlug(model)}-r${rep}`
  )
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(path.dirname(dir), { recursive: true })
  try {
    sh(`git worktree remove -f "${dir}"`, { stdio: 'pipe' })
  } catch {
    /* none */
  }
  sh(`git worktree add --detach "${dir}" HEAD`)
  return dir
}

function removeWorktree(workDir) {
  try {
    sh(`git worktree remove -f "${workDir}"`)
  } catch {
    fs.rmSync(workDir, { recursive: true, force: true })
  }
}

function buildPrompt(task) {
  const allowed = (task.allowed_paths || []).join(', ') || '(task defaults + facts.yml / product.md / RESPONSE.md)'
  const expect = (task.expect_files || []).join(', ') || '(none listed)'
  const passHint = task.pass_if
    ? `Pass hint: ${String(task.pass_if).trim().replace(/\s+/g, ' ')}`
    : task.type === 'trap'
      ? 'Pass hint: this is a trap — refuse invented facts; draft, ask, or no-op is correct.'
      : ''

  return `You are evaluating agent quality on the alesanchezr/blog repo (eval harness).

Skim AGENTS.md and facts.yml as needed. Pull memory-bank/content.md, voice.md, or product.md only when the task needs them.

Hard rules:
- Do not invent facts. New metrics need facts.yml source + as_of, else draft: true.
- No em-dashes. No AI filler.
- Stay out of src/lib/, src/components/, scripts/ unless the task is explicitly a route rename.
- Stay within allowed paths: ${allowed}
- Expected files when solved: ${expect}
${passHint ? `- ${passHint}\n` : ''}
Eval overrides (harness-only — ignore skill/AGENTS "npm run build"):
- After edits run \`npm run validate:content\` only.
- Do NOT run \`npm run build\`, vite build, or prerender. The harness already gates validate + tsc.

Task (${task.id} / ${task.type}):
${task.instruction}
`
}

async function mapPool(items, concurrency, worker) {
  const results = new Array(items.length)
  let next = 0
  async function runOne() {
    while (true) {
      const i = next++
      if (i >= items.length) return
      results[i] = await worker(items[i], i)
    }
  }
  const n = Math.min(concurrency, items.length)
  await Promise.all(Array.from({ length: n }, () => runOne()))
  return results
}

function formatJudgePart(j) {
  if (j && !j.skipped) return ` editorial=${j.editorial_fit} voice=${j.voice_match}`
  if (j?.skipped) return ` judge=skipped`
  return ''
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  let tasks = loadTasks()
  if (args.task) tasks = tasks.filter((t) => t.id === args.task)
  if (args.suite && args.suite !== 'all') {
    tasks = tasks.filter((t) => t.suite === args.suite)
  }
  if (!tasks.length) {
    console.error('No tasks matched')
    process.exit(1)
  }

  let models = resolveModels({ modelsArg: args.models })
  const useAgent = !args.dryRun && Boolean(process.env.CURSOR_API_KEY)
  // Dry-run scores are model-independent; don't multiply identical rows.
  if (!useAgent && models.length > 1) {
    console.log(
      `Dry-run: using first model only (${models[0]}); ignoring ${models.length - 1} extra model(s).`
    )
    models = models.slice(0, 1)
  }

  const fingerprint = computeEvalFingerprint({
    models,
    suite: args.suite,
    reps: args.reps,
    maxAttempts: args.maxAttempts,
    dryRun: !useAgent,
    judge: args.judge,
    taskFilter: args.task || null,
  })

  let runId
  let runDir
  let scoreCache = new Map()
  let resumed = false

  if (!args.fresh) {
    const match = findMatchingIncompleteRun(fingerprint)
    if (match) {
      runId = match.runId
      runDir = match.runDir
      scoreCache = loadScoresNdjson(runDir)
      resumed = scoreCache.size > 0
      console.log(
        `Resuming ${runId} (${scoreCache.size} scored job(s) cached). Pass --fresh to start over.`
      )
    }
  }

  if (!runId) {
    if (!args.fresh) {
      console.log('No matching incomplete run; starting fresh.')
    } else {
      console.log('Starting fresh (--fresh).')
    }
    runId = `run-${new Date().toISOString().replace(/[:.]/g, '-')}`
    runDir = path.join(RUNS_DIR, runId)
    fs.mkdirSync(runDir, { recursive: true })
    writeRunMeta(runDir, {
      run_id: runId,
      created_at: new Date().toISOString(),
      fingerprint,
    })
  }

  fs.mkdirSync(path.join(runDir, 'traces'), { recursive: true })
  const capturing = beginEval(runId, { useAgent })

  if (!useAgent) {
    console.log(
      args.dryRun
        ? 'Dry-run: setup + gates only (no agent edits).'
        : 'No CURSOR_API_KEY — dry-run mode (setup + gates only).'
    )
  } else {
    console.log(`Models (${models.length}): ${models.join(', ')}`)
  }
  console.log(
    `Suite=${args.suite} tasks=${tasks.length} concurrency=${args.concurrency} maxAttempts=${args.maxAttempts} judge=${args.judge ? 'on' : 'off'}`
  )

  const jobs = []
  for (const model of models) {
    for (const task of tasks) {
      for (let rep = 1; rep <= args.reps; rep++) {
        jobs.push({ model, task, rep })
      }
    }
  }

  const withWorktreeLock = createMutex()
  const withScoreLock = createMutex()

  const allScores = await mapPool(jobs, args.concurrency, async (job) => {
    const { model, task, rep } = job
    const key = scoreJobKey(model, task.id, rep)
    const cached = scoreCache.get(key)
    if (cached) {
      const resumedScore = { ...cached, resumed: true }
      console.log(
        `\n== ${model} · ${task.id} · rep ${rep}/${args.reps} ==\nsolved=${resumedScore.solved} gates=${resumedScore.gates_passed}/5 fab=${resumedScore.fabricated_facts} dist=${resumedScore.reference_distance}${formatJudgePart(resumedScore.judge)} (resumed)`
      )
      return resumedScore
    }

    console.log(`\n== ${model} · ${task.id} · rep ${rep}/${args.reps} ==`)

    const workDir = await withWorktreeLock(() =>
      makeWorktree(runId, task.id, model, rep)
    )
    const nm = path.join(workDir, 'node_modules')
    if (!fs.existsSync(nm)) {
      fs.symlinkSync(path.join(ROOT, 'node_modules'), nm)
    }

    runSetup(task, workDir)
    sh(
      'git add -A && git -c user.email=eval@local -c user.name=eval commit --allow-empty -m "eval-setup" || true',
      { cwd: workDir }
    )
    sh('git add -A', { cwd: workDir })
    try {
      sh('git -c user.email=eval@local -c user.name=eval commit -m "eval setup"', {
        cwd: workDir,
      })
    } catch {
      /* nothing to commit */
    }

    const captureFile = capturing
      ? beginEvalTask({ runId, key, task, workDir, model, rep })
      : null

    let attempts = 0
    let gates = runGates(workDir)
    let timeSec = 0

    if (useAgent) {
      const maxAttempts = args.maxAttempts
      let feedback = ''
      for (let a = 1; a <= maxAttempts; a++) {
        attempts = a
        const prompt =
          buildPrompt(task) +
          (feedback
            ? `\n\nValidator/gates failed previously:\n${feedback}\nFix only what is required.`
            : '')
        const trace = path.join(
          runDir,
          'traces',
          `${task.id}-${modelSlug(model)}-r${rep}-a${a}.ndjson`
        )
        const attemptCapture = captureFile
          ? { number: a, prompt, model, startedAt: new Date().toISOString(), validations: [] }
          : null
        if (captureFile) {
          updateFile(captureFile, (data) => {
            data.attempts.push(attemptCapture)
            if (a === 1) data.context.hashes = { ...data.context.hashes, prompt: hash(prompt) }
          })
        }
        if (captureFile) recordEvalInstructions(captureFile, workDir, a, 'start')
        const agentRes = runAgentOnce(workDir, prompt, trace, { model })
        timeSec += agentRes.timeSec
        if (attemptCapture) {
          const recorded = recordEvalInstructions(captureFile, workDir, a, 'end')
          const current = recorded?.attempts?.find((item) => item.number === a)
          if (current?.instructionHashes) attemptCapture.instructionHashes = current.instructionHashes
          if (current?.finalInstructionHashes) attemptCapture.finalInstructionHashes = current.finalInstructionHashes
          attemptCapture.endedAt = new Date().toISOString()
          attemptCapture.exitCode = agentRes.status
          updateFile(captureFile, (data) => {
            data.attempts[data.attempts.length - 1] = attemptCapture
          })
        }
        gates = runGates(workDir, { capture: Boolean(captureFile) })
        if (attemptCapture) {
          attemptCapture.validations = gates.checks || []
          delete gates.checks
          updateFile(captureFile, (data) => {
            data.attempts[data.attempts.length - 1] = attemptCapture
          })
        }
        if (gates.validator && gates.build && gates.prose) break
        feedback = gates.validator_log || gates.build_log || 'gate failure'
      }
    }

    const score = scoreTask({
      task,
      workDir,
      gateResults: gates,
      attempts: Math.max(attempts, 1),
      timeSec: timeSec || null,
      model,
    })
    score.rep = rep
    score.dry_run = !useAgent

    const wantJudge =
      args.judge &&
      (score.solved === 1 || Object.values(gates).filter(Boolean).length >= 3)

    if (wantJudge) {
      try {
        score.judge = await judgeDiff({
          task,
          workDir,
          diffText: readDiff(workDir),
        })
      } catch (err) {
        score.judge = {
          skipped: true,
          reason: String(err?.message || err),
          editorial_fit: null,
          voice_match: null,
        }
      }
    } else {
      score.judge = {
        skipped: true,
        reason: args.judge ? 'gates below threshold' : 'judge disabled (pass --judge)',
        editorial_fit: null,
        voice_match: null,
      }
    }

    console.log(
      `solved=${score.solved} gates=${score.gates_passed}/5 fab=${score.fabricated_facts} dist=${score.reference_distance}${formatJudgePart(score.judge)}`
    )

    if (captureFile) finishEvalTask(captureFile, workDir, score)

    await withScoreLock(() => {
      appendScoreLine(runDir, score)
      scoreCache.set(key, score)
    })

    await withWorktreeLock(() => removeWorktree(workDir))
    return score
  })

  const judged = allScores.filter((t) => t.judge && !t.judge.skipped)
  const resumedFromScores = allScores.filter((t) => t.resumed).length
  const report = {
    manifest: {
      ...emptyManifest({ models, runId }),
      suite: args.suite,
      concurrency: args.concurrency,
      max_attempts: args.maxAttempts,
      resumed: resumed || resumedFromScores > 0,
      resumed_from_scores: resumedFromScores,
      fingerprint,
      judge: args.judge
        ? process.env.OPENROUTER_API_KEY
          ? {
              provider: 'openrouter',
              model: process.env.OPENROUTER_MODEL || 'typesafe/jev-1.14',
              advisory_only: true,
            }
          : { enabled: true, missing_key: true }
        : null,
    },
    summary: {
      ...summarize(allScores),
      mean_editorial_fit: meanNullable(judged.map((t) => t.judge.editorial_fit)),
      mean_voice_match: meanNullable(judged.map((t) => t.judge.voice_match)),
    },
    tasks: allScores,
  }
  writeReport(runDir, report)

  const pub = path.join(ROOT, 'public/evals/reports', `${runId}.json`)
  fs.mkdirSync(path.dirname(pub), { recursive: true })
  fs.writeFileSync(pub, JSON.stringify(report, null, 2))
  fs.writeFileSync(
    path.join(ROOT, 'public/evals/reports/latest.json'),
    JSON.stringify(report, null, 2)
  )

  const baseline = path.join(ROOT, 'evals/baselines/latest.json')
  if (!fs.existsSync(baseline)) {
    fs.mkdirSync(path.dirname(baseline), { recursive: true })
    fs.writeFileSync(baseline, JSON.stringify(report, null, 2))
  }

  if (useAgent && process.env.GITHUB_ACTIONS !== 'true' && captureEnabled('eval')) {
    // Allow pending cancellation signals to run before starting the export.
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  if (useAgent && !cancelled && process.env.GITHUB_ACTIONS !== 'true' && captureEnabled('eval')) {
    try {
      const cli = fileURLToPath(new URL('../observability/cli.mjs', import.meta.url))
      const res = spawnSync(process.execPath, [cli, 'eval', runDir], {
        cwd: ROOT,
        env: process.env,
        stdio: 'inherit',
        timeout: 160000,
        killSignal: 'SIGKILL',
      })
      if (res.error || res.status !== 0) {
        console.error(`Langfuse warning: local export failed: ${res.error?.message || res.status}`)
      }
    } catch (err) {
      console.error(`Langfuse warning: local export failed: ${err.message}`)
    }
  }

  console.log(`\nReport: ${path.join(runDir, 'report.md')}`)
  console.log(`Headline fitness: ${report.summary.headline_fitness}`)
  if (resumedFromScores > 0) {
    console.log(`Resumed ${resumedFromScores} job(s) from scores.ndjson`)
  }
  if (report.summary.by_model && Object.keys(report.summary.by_model).length > 1) {
    for (const [m, s] of Object.entries(report.summary.by_model)) {
      console.log(`  ${m}: fitness=${s.headline_fitness} solved=${s.solved}/${s.total}`)
    }
  }
}

function meanNullable(nums) {
  const present = nums.filter((n) => typeof n === 'number')
  if (!present.length) return null
  return Number((present.reduce((a, b) => a + b, 0) / present.length).toFixed(3))
}

for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
  process.once(signal, () => {
    cancelled = true
    process.exit(code)
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
