import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import {
  captureDiff,
  dataRoot,
  git,
  now,
  parseMarkers,
  markerLine,
  readJson,
  safely,
  warn,
  workspaceRoot,
  writeJson,
} from './common.mjs'
import { captureEnabled, checkEnabled } from './config.mjs'
import { agentDir, evalDir } from './capture.mjs'

export function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--preview' || arg === '--help') out[arg.slice(2)] = true
    else if (arg.startsWith('--')) {
      const value = argv[++i]
      if (value === undefined) throw new Error(`Missing value for ${arg}`)
      out[arg.slice(2)] = value
    } else out._.push(arg)
  }
  return out
}

async function github(route, { method = 'GET', body, env = process.env } = {}) {
  const token = env.GH_TOKEN || env.GITHUB_TOKEN
  if (!token) throw new Error('GH_TOKEN is not set')
  const api = (env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '')
  const res = await fetch(`${api}/repos/${env.GITHUB_REPOSITORY}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`GitHub ${method} ${route} returned HTTP ${res.status}`)
  return res.json()
}

async function findPullRequest(env) {
  const match = String(env.LANGFUSE_PR_URL || '').match(/\/pull\/(\d+)/)
  if (match) return github(`/pulls/${match[1]}`, { env })
  if (!env.BRANCH || !env.GITHUB_REPOSITORY) return null
  const owner = env.GITHUB_REPOSITORY.split('/')[0]
  const query = new URLSearchParams({ state: 'open', head: `${owner}:${env.BRANCH}` })
  const pulls = await github(`/pulls?${query}`, { env })
  return pulls[0] || null
}

function summary(env, text) {
  if (env.GITHUB_STEP_SUMMARY) {
    try {
      fs.appendFileSync(env.GITHUB_STEP_SUMMARY, `${text}\n`)
    } catch {
      // Summary output is optional.
    }
  }
}

async function finalizeAgent(dir, env, trace = null) {
  const file = path.join(dir, 'run.json')
  let data = readJson(file)
  const root = workspaceRoot(env)
  if (!data && env.GITHUB_ACTIONS === 'true' && trace && fs.existsSync(trace)) {
    // Older agent branches may not contain the capture hooks.
    const repo = env.GITHUB_REPOSITORY || null
    const server = env.GITHUB_SERVER_URL || 'https://github.com'
    const issue = env.ISSUE_NUMBER || null
    data = {
      schemaVersion: 1,
      source: 'agent-task',
      id: `agent-task:${repo || 'local'}:${env.GITHUB_RUN_ID}:${env.GITHUB_RUN_ATTEMPT || '1'}`,
      trace: path.resolve(trace),
      context: {
        repository: repo,
        issue,
        issueUrl: repo && issue ? `${server}/${repo}/issues/${issue}` : null,
        workflowUrl: repo ? `${server}/${repo}/actions/runs/${env.GITHUB_RUN_ID}` : null,
      },
      attempts: [],
    }
  }
  if (!data) return null
  if (env.GITHUB_ACTIONS !== 'true' && data.result) return null
  data.endedAt ||= now()
  if (!data.changes && data.base) {
    data.changes = safely(() => captureDiff(root, data.base))
  } else if (data.changes) {
    const head = safely(() => git(root, ['rev-parse', 'HEAD']).trim())
    if (head) data.changes.head = head
  }
  data.calibration = readJson(path.join(root, 'agent-traces', 'calibration.json'))
  let pr = null
  if (env.GITHUB_ACTIONS === 'true' && (env.GH_TOKEN || env.GITHUB_TOKEN)) {
    try {
      pr = await findPullRequest(env)
    } catch (err) {
      warn(`Could not read pull request: ${err.message}`)
    }
  }
  data.result = {
    ...(data.result || {}),
    pullRequest: pr?.html_url || env.LANGFUSE_PR_URL || null,
    pullRequestNumber: pr?.number || null,
    resultCommit: data.changes?.head || null,
    pushed: env.LANGFUSE_CHANGED === 'true',
  }
  writeJson(file, data)
  return pr
}

async function updatePullRequest(pr, trace, url, env) {
  if (!pr) return
  const current = await github(`/pulls/${pr.number}`, { env })
  const markers = parseMarkers(current.body)
  const sha = trace.metadata?.resultCommit || null
  const existing = markers.find((m) => m.traceId === trace.traceId)
  let body = current.body || ''
  if (!existing) {
    const marker = markerLine({ traceId: trace.traceId, sha })
    const link = url ? `[View Langfuse trace](${url})` : 'Langfuse trace'
    body = `${body.trimEnd()}\n\n${link}\n${marker}\n`
  }
  if (body !== (current.body || '')) {
    await github(`/pulls/${pr.number}`, { method: 'PATCH', body: { body }, env })
  }
}

export async function runCli(argv, env = process.env) {
  const args = parseArgs(argv)
  const command = args._[0]
  if (args.help || (!command && !args.recovery)) {
    console.log(`Usage:
  node scripts/observability/cli.mjs eval <run-dir> [--preview]
  node scripts/observability/cli.mjs agent [--dir <capture-dir>] [--trace <file>] [--preview]
  node scripts/observability/cli.mjs --recovery <recovery-dir> [--original <path>] [--preview]
  node scripts/observability/outcomes.mjs calibration [--preview]`)
    return { status: 'help' }
  }

  let source = command === 'eval' ? 'eval' : 'agent-task'
  let dir
  if (args.recovery) {
    dir = path.resolve(args.recovery)
    const saved = readJson(path.join(dir, 'bundle.json')) || readJson(path.join(dir, 'run.json'))
    if (!saved) throw new Error(`No bundle.json or run.json found in ${dir}`)
    source = saved.source
  } else if (command === 'eval') {
    if (!args._[1]) throw new Error('Pass an eval run directory')
    dir = args.dir ? path.resolve(args.dir) : evalDir(path.basename(path.resolve(args._[1])), env)
  } else if (command === 'agent') {
    dir = path.resolve(args.dir || agentDir(env))
  } else {
    throw new Error(`Unknown command: ${command}`)
  }

  if (!args.preview) {
    if (!captureEnabled(source, env)) {
      console.error('Langfuse export is disabled.')
      return { status: 'disabled' }
    }
  }

  const { readAgentRun, readEvalRun } = await import('./read.mjs')
  let traces
  let pr = null

  if (args.recovery) {
    const bundle = readJson(path.join(dir, 'bundle.json'))
    if (args.original || !bundle) {
      if (!args.original) {
        throw new Error('This recovery directory has no bundle.json. Pass the original trace artifact with --original <path>.')
      }
      let original = path.resolve(args.original)
      if (source === 'eval') {
        const runId = readJson(path.join(dir, 'run.json'))?.runId || bundle?.traces?.[0]?.metadata?.runId
        const candidates = [
          original,
          path.join(original, runId || ''),
          path.join(original, 'runs', runId || ''),
          path.join(original, 'evals', 'runs', runId || ''),
        ]
        const found = candidates.find(
          (candidate) => path.basename(candidate) === runId && fs.existsSync(candidate) && fs.statSync(candidate).isDirectory(),
        )
        if (!found) throw new Error(`Could not find eval run ${runId} in ${original}`)
        traces = readEvalRun(found, { env, dataDir: dir })
      } else {
        if (fs.existsSync(original) && fs.statSync(original).isDirectory()) {
          const savedTrace = readJson(path.join(dir, 'run.json'))?.trace
          const files = fs.readdirSync(original).filter((f) => f.endsWith('.ndjson'))
          const chosen =
            (savedTrace && files.find((f) => f === path.basename(savedTrace))) ||
            (files.length === 1 ? files[0] : null)
          if (!chosen) throw new Error(`Could not identify the agent trace in ${original}`)
          original = path.join(original, chosen)
        }
        traces = readAgentRun({ dir, trace: original, env })
      }
    } else {
      traces = bundle.traces
    }
  } else if (command === 'eval') {
    traces = readEvalRun(args._[1], { env, dataDir: dir })
  } else {
    if (!args.preview) pr = await finalizeAgent(dir, env, args.trace || null)
    traces = readAgentRun({ dir, trace: args.trace || null, env })
  }

  const { exportTraces, ledgerPath, traceForVersion, uploadedTimelineVersion } = await import('./export.mjs')
  const rebuilt = !args.recovery || Boolean(args.original)
  if (rebuilt) {
    const savedBundle = readJson(path.join(dir, 'bundle.json'))
    const savedTraces = new Map((savedBundle?.traces || []).map((trace) => [trace.traceId, trace]))
    const ledger = readJson(ledgerPath(dir), {}) || {}
    traces = traces.map((trace) => {
      const saved = savedTraces.get(trace.traceId)
      const entry = ledger.traces?.[trace.traceId]
      const uploaded = uploadedTimelineVersion(entry)
      const version = uploaded ?? (saved ? saved.timelineVersion || 0 : null)
      if (version === null) return trace

      // Keep the exact saved content of a partially uploaded trace so batch boundaries stay unchanged.
      if (
        saved &&
        uploaded !== null &&
        !entry?.traceComplete &&
        !entry?.complete &&
        (saved.timelineVersion || 0) === version
      ) {
        return saved
      }
      if (version && trace.timelineVersion !== version && saved) return saved
      return traceForVersion(trace, version)
    })
  }

  if (args.preview) {
    console.log(JSON.stringify({ schemaVersion: 1, source, traces }, null, 2))
    return { status: 'preview', traces }
  }

  writeJson(path.join(dir, 'bundle.json'), { schemaVersion: 1, source, createdAt: now(), traces })

  const result = await exportTraces({
    traces,
    ledgerFile: ledgerPath(dir),
    source,
    env,
  })

  const exportedLedger = readJson(ledgerPath(dir), {}) || {}
  let bundleChanged = false
  const savedTraces = traces.map((trace) => {
    const versions = exportedLedger.traces?.[trace.traceId]?.instructionVersions
    if (!versions || !trace.instructions) return trace
    bundleChanged = true
    return { ...trace, instructions: { ...trace.instructions, versions } }
  })
  if (bundleChanged) {
    const bundle = readJson(path.join(dir, 'bundle.json'))
    if (bundle) writeJson(path.join(dir, 'bundle.json'), { ...bundle, traces: savedTraces })
  }

  if (source === 'agent-task' && !args.recovery && traces[0] && result.traces.length) {
    const exported = result.traces[0]
    if (pr && (await checkEnabled(source, { env }))) {
      try {
        await updatePullRequest(pr, traces[0], exported.url, env)
      } catch (err) {
        warn(`Could not add Langfuse link to pull request: ${err.message}`)
      }
    }
  }

  for (const t of result.traces || []) {
    if (t.url) summary(env, `- [Langfuse trace](${t.url})`)
  }
  if (result.status === 'failed') {
    const artifact = env.LANGFUSE_RECOVERY_ARTIFACT || dir
    const run = env.GITHUB_RUN_ID
      ? `${env.GITHUB_SERVER_URL || 'https://github.com'}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`
      : path.basename(dir)
    summary(env, `\n**Langfuse warning:** export failed for ${run} (${path.basename(dir)}). Recovery data: \`${artifact}\`.\n`)
  }
  console.error(
    `Langfuse export: ${result.status}; exported=${result.exported || 0}; skipped=${result.skipped || 0}; failed=${result.failed || 0}`,
  )
  return result
}

export function runWithTimeout(argv = process.argv.slice(2), env = process.env, script = process.argv[1]) {
  // A parent process enforces a hard timeout even if an SDK request never settles.
  if (env.LANGFUSE_EXPORT_CHILD === '1' || argv.includes('--preview')) return false
  const timeout = Number(env.LANGFUSE_EXPORT_TIMEOUT_MS || 150000)
  const res = spawnSync(process.execPath, [script, ...argv], {
    env: { ...env, LANGFUSE_EXPORT_CHILD: '1' },
    stdio: 'inherit',
    timeout,
    killSignal: 'SIGKILL',
  })
  if (res.error || res.status !== 0) {
    warn(res.error?.code === 'ETIMEDOUT' ? 'Export timed out.' : `Exporter exited with ${res.error?.message || res.status}.`)
    summary(env, `\n**Langfuse warning:** exporter did not finish. Recovery data: \`${env.LANGFUSE_RECOVERY_ARTIFACT || dataRoot(env)}\`.\n`)
  }
  return true
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const argv = process.argv.slice(2)
  if (!runWithTimeout(argv)) {
    try {
      await runCli(argv)
    } catch (err) {
      warn(err?.message || String(err))
      summary(process.env, `\n**Langfuse warning:** ${err?.message || String(err)}\n`)
      if (argv.includes('--preview')) process.exitCode = 1
    }
    process.exit(process.exitCode || 0)
  }
}
