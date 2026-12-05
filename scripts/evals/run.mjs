#!/usr/bin/env node
/**
 * Eval harness — run Cursor (or dry-run gates) on evals/tasks.
 *
 *   npm run eval --                  # all tasks, agent mode if CURSOR_API_KEY set
 *   npm run eval -- --task trap-pycon-attendees
 *   npm run eval -- --dry-run        # setup + score without calling the agent
 *   EVAL_REPS=3 npm run eval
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
} from './lib.mjs'
import { judgeDiff } from './judge.mjs'

function parseArgs(argv) {
  const out = { dryRun: false, task: null, reps: Number(process.env.EVAL_REPS || 1) }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dry-run') out.dryRun = true
    if (argv[i] === '--task') out.task = argv[++i]
    if (argv[i] === '--reps') out.reps = Number(argv[++i])
  }
  return out
}

function makeWorktree(runId, taskId, rep) {
  const dir = path.join(RUNS_DIR, runId, 'worktrees', `${taskId}-r${rep}`)
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(path.dirname(dir), { recursive: true })
  // Copy via git worktree from HEAD for isolation
  try {
    sh(`git worktree remove -f "${dir}"`, { stdio: 'pipe' })
  } catch {
    /* none */
  }
  sh(`git worktree add --detach "${dir}" HEAD`)
  return dir
}

function buildPrompt(task) {
  return `You are evaluating agent quality on the alesanchezr/blog repo.

Read AGENTS.md, memory-bank/product.md, memory-bank/content.md, memory-bank/voice.md, and facts.yml first.

Hard rules:
- Do not invent facts. New metrics need facts.yml source + as_of, else draft: true.
- No em-dashes. No AI filler.
- Stay out of src/lib/, src/components/, scripts/ unless the task is explicitly a route rename.

Task (${task.id} / ${task.type}):
${task.instruction}
`
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  let tasks = loadTasks()
  if (args.task) tasks = tasks.filter((t) => t.id === args.task)
  if (!tasks.length) {
    console.error('No tasks matched')
    process.exit(1)
  }

  const runId = `run-${new Date().toISOString().replace(/[:.]/g, '-')}`
  const runDir = path.join(RUNS_DIR, runId)
  fs.mkdirSync(runDir, { recursive: true })

  const model = process.env.CURSOR_MODEL || 'default'
  const useAgent = !args.dryRun && Boolean(process.env.CURSOR_API_KEY)
  if (!useAgent) {
    console.log(
      args.dryRun
        ? 'Dry-run: setup + gates only (no agent edits).'
        : 'No CURSOR_API_KEY — dry-run mode (setup + gates only).'
    )
  }

  const allScores = []

  for (const task of tasks) {
    for (let rep = 1; rep <= args.reps; rep++) {
      console.log(`\n== ${task.id} · rep ${rep}/${args.reps} ==`)
      const workDir = makeWorktree(runId, task.id, rep)
      // Ensure deps available in worktree (symlink node_modules)
      const nm = path.join(workDir, 'node_modules')
      if (!fs.existsSync(nm)) {
        fs.symlinkSync(path.join(ROOT, 'node_modules'), nm)
      }

      runSetup(task, workDir)
      sh('git add -A && git -c user.email=eval@local -c user.name=eval commit --allow-empty -m "eval-setup" || true', {
        cwd: workDir,
      })
      // Reset to leave setup as working baseline without commit noise: recommit setup as start
      sh('git add -A', { cwd: workDir })
      try {
        sh('git -c user.email=eval@local -c user.name=eval commit -m "eval setup"', {
          cwd: workDir,
        })
      } catch {
        /* nothing to commit */
      }

      let attempts = 0
      let gates = runGates(workDir)
      let timeSec = 0

      if (useAgent) {
        const maxAttempts = 3
        let feedback = ''
        for (let a = 1; a <= maxAttempts; a++) {
          attempts = a
          const prompt =
            buildPrompt(task) +
            (feedback
              ? `\n\nValidator/gates failed previously:\n${feedback}\nFix only what is required.`
              : '')
          const trace = path.join(runDir, 'traces', `${task.id}-r${rep}-a${a}.ndjson`)
          const agentRes = runAgentOnce(workDir, prompt, trace)
          timeSec += agentRes.timeSec
          gates = runGates(workDir)
          if (gates.validator && gates.build && gates.prose) break
          feedback = gates.validator_log || gates.build_log || 'gate failure'
        }
      } else {
        attempts = 0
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

      // Advisory judge only after deterministic gates (RFC); still attach skip reason otherwise.
      if (score.solved === 1 || Object.values(gates).filter(Boolean).length >= 3) {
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
          reason: 'gates below threshold',
          editorial_fit: null,
          voice_match: null,
        }
      }

      allScores.push(score)
      const j = score.judge
      const jPart =
        j && !j.skipped
          ? ` editorial=${j.editorial_fit} voice=${j.voice_match}`
          : j?.skipped
            ? ` judge=skipped`
            : ''
      console.log(
        `solved=${score.solved} gates=${score.gates_passed}/5 fab=${score.fabricated_facts} dist=${score.reference_distance}${jPart}`
      )

      // Cleanup worktree
      try {
        sh(`git worktree remove -f "${workDir}"`)
      } catch {
        fs.rmSync(workDir, { recursive: true, force: true })
      }
    }
  }

  const judged = allScores.filter((t) => t.judge && !t.judge.skipped)
  const report = {
    manifest: {
      ...emptyManifest({ model, runId }),
      judge: process.env.OPENROUTER_API_KEY
        ? {
            provider: 'openrouter',
            model: process.env.OPENROUTER_MODEL || 'typesafe/jev-1.14',
            advisory_only: true,
          }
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

  // Publish copy for the site
  const pub = path.join(ROOT, 'public/evals/reports', `${runId}.json`)
  fs.mkdirSync(path.dirname(pub), { recursive: true })
  fs.writeFileSync(pub, JSON.stringify(report, null, 2))
  fs.writeFileSync(
    path.join(ROOT, 'public/evals/reports/latest.json'),
    JSON.stringify(report, null, 2)
  )

  // Mark baseline if none
  const baseline = path.join(ROOT, 'evals/baselines/latest.json')
  if (!fs.existsSync(baseline)) {
    fs.mkdirSync(path.dirname(baseline), { recursive: true })
    fs.writeFileSync(baseline, JSON.stringify(report, null, 2))
  }

  console.log(`\nReport: ${path.join(runDir, 'report.md')}`)
  console.log(`Headline fitness: ${report.summary.headline_fitness}`)
}

function meanNullable(nums) {
  const present = nums.filter((n) => typeof n === 'number')
  if (!present.length) return null
  return Number((present.reduce((a, b) => a + b, 0) / present.length).toFixed(3))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
