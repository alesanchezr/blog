import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseMarkers, readJson, warn, workspaceRoot } from './common.mjs'
import { captureEnabled, checkEnabled, credentials } from './config.mjs'
import { createGuard, DisabledError } from './export.mjs'

const AUTHORIZED = new Set(['OWNER', 'MEMBER', 'COLLABORATOR'])

export function githubClient(env = process.env, fetchImpl = globalThis.fetch) {
  return async function github(route) {
    const token = env.GH_TOKEN || env.GITHUB_TOKEN
    if (!token) throw new Error('GH_TOKEN is not set')
    const api = (env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '')
    const res = await fetchImpl(`${api}/repos/${env.GITHUB_REPOSITORY}${route}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) throw new Error(`GitHub GET ${route} returned HTTP ${res.status}`)
    return res.json()
  }
}

function sameRepository(pr, env) {
  const repo = pr?.head?.repo?.full_name
  return !repo || !env.GITHUB_REPOSITORY || repo.toLowerCase() === env.GITHUB_REPOSITORY.toLowerCase()
}

export function selectMarker(markers, commit, { latest = false } = {}) {
  if (!markers.length) return null
  if (!latest && commit) {
    for (let i = markers.length - 1; i >= 0; i--) {
      if (markers[i].sha === commit) return markers[i]
    }
  }
  return markers.at(-1)
}

function outcomeScore(pr, marker, { name, value, key, commit, timestamp, comment, metadata = {} }) {
  const differs = commit && marker.sha ? commit !== marker.sha : null
  const details = {
    pullRequest: pr.number,
    pullRequestUrl: pr.html_url || null,
    commit: commit || null,
    agentCommit: marker.sha || null,
    differsFromAgentCommit: differs,
    ...metadata,
  }
  const version =
    differs === true
      ? `Commit ${commit} differs from agent commit ${marker.sha}.`
      : differs === false
        ? `Commit ${commit} matches the agent commit.`
        : 'Commit comparison unavailable.'
  return {
    traceId: marker.traceId,
    score: {
      name,
      value,
      dataType: 'CATEGORICAL',
      source: 'github',
      key,
      comment: [comment, version].filter(Boolean).join('\n\n'),
      metadata: details,
    },
    timestamp: timestamp || null,
  }
}

/** Convert a GitHub event into scores attached to agent traces. */
export async function collectOutcomes(eventName, event, { env = process.env, github = githubClient(env), waitMs = 0 } = {}) {
  const results = []

  async function loadPr(number, retry = false) {
    let pr = await github(`/pulls/${number}`)
    if (retry && waitMs > 0) {
      for (let i = 0; i < 3; i++) {
        if (parseMarkers(pr.body).length || !String(pr.head?.ref || '').startsWith('agent/')) break
        await new Promise((resolve) => setTimeout(resolve, waitMs))
        pr = await github(`/pulls/${number}`)
      }
    }
    return pr
  }

  function add(pr, commit, details, options = {}) {
    if (!pr || !sameRepository(pr, env)) return
    const marker = selectMarker(parseMarkers(pr.body), commit, options)
    if (!marker) return
    results.push(outcomeScore(pr, marker, { ...details, commit }))
  }

  if (eventName === 'workflow_run' && event.workflow_run?.event === 'pull_request_review') {
    const submitted = event.reviewRelay
    const number = Number(submitted?.pull_request?.number)
    const reviewId = Number(submitted?.review?.id)
    if (!Number.isSafeInteger(number) || number < 1 || !Number.isSafeInteger(reviewId) || reviewId < 1) return results
    const review = await github(`/pulls/${number}/reviews/${reviewId}`)
    return collectOutcomes('pull_request_review', { pull_request: { number }, review }, { env, github })
  }

  if (eventName === 'workflow_run') {
    const run = event.workflow_run
    if (!run || run.status !== 'completed') return results
    if (run.event && run.event !== 'pull_request') return results
    const numbers = new Set((run.pull_requests || []).map((p) => p.number))
    if (!numbers.size && run.head_branch && env.GITHUB_REPOSITORY) {
      const owner = run.head_repository?.owner?.login || env.GITHUB_REPOSITORY.split('/')[0]
      const query = new URLSearchParams({ state: 'all', head: `${owner}:${run.head_branch}`, per_page: '20' })
      const pulls = await github(`/pulls?${query}`)
      const matching = pulls.filter(
        (p) => p.head?.sha === run.head_sha || parseMarkers(p.body).some((m) => m.sha === run.head_sha),
      )
      const chosen = matching.length ? matching : pulls.filter((p) => p.state === 'open').slice(0, 1)
      for (const p of chosen) numbers.add(p.number)
    }
    for (const number of numbers) {
      const pr = await loadPr(number, true)
      add(pr, run.head_sha || null, {
        name: 'ci_result',
        value: run.conclusion || 'unknown',
        key: `ci:${run.id}:${run.run_attempt || 1}`,
        timestamp: run.updated_at,
        comment: run.html_url || '',
        metadata: { workflowRunId: run.id, workflowUrl: run.html_url || null, runAttempt: run.run_attempt || 1 },
      })
    }
    return results
  }

  if (eventName === 'pull_request_review') {
    const review = event.review
    if (!review || !event.pull_request) return results
    const pr = await loadPr(event.pull_request.number)
    add(pr, review.commit_id || event.pull_request.head?.sha || null, {
      name: 'pr_review',
      value: String(review.state || 'unknown').toLowerCase(),
      key: `review:${review.id}`,
      timestamp: review.submitted_at,
      comment: review.body || '',
      metadata: { reviewer: review.user?.login || null, url: review.html_url || null },
    })
    return results
  }

  if (eventName === 'issue_comment') {
    const comment = event.comment
    if (!event.issue?.pull_request || !comment) return results
    if (!String(comment.body || '').startsWith('/agent') || !AUTHORIZED.has(comment.author_association)) return results
    const pr = await loadPr(event.issue.number)
    add(pr, pr.head?.sha || null, {
      name: 'pr_review_request',
      value: 'agent_requested',
      key: `comment:${comment.id}`,
      timestamp: comment.created_at,
      comment: comment.body,
      metadata: { reviewer: comment.user?.login || null, url: comment.html_url || null },
    })
    return results
  }

  if ((eventName === 'pull_request' || eventName === 'pull_request_target') && event.action === 'closed') {
    if (!event.pull_request) return results
    const pr = await loadPr(event.pull_request.number)
    const merged = Boolean(event.pull_request.merged || pr.merged)
    add(
      pr,
      event.pull_request.head?.sha || pr.head?.sha || null,
      {
        name: 'pr_outcome',
        value: merged ? 'merged' : 'closed_without_merge',
        key: `closed:${pr.number}:${event.pull_request.closed_at || pr.closed_at || ''}`,
        timestamp: event.pull_request.closed_at || pr.closed_at,
        comment: event.pull_request.html_url || pr.html_url || '',
        metadata: { merged, mergeCommit: merged ? event.pull_request.merge_commit_sha || pr.merge_commit_sha || null : null },
      },
      { latest: true },
    )
  }
  return results
}

export function collectCalibration(dir = path.join(workspaceRoot(), 'evals/calibration/cases')) {
  const results = []
  const skipped = []
  let files = []
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  } catch (err) {
    if (err.code !== 'ENOENT') throw err
  }
  for (const file of files) {
    const item = readJson(path.join(dir, file))
    if (!item) {
      skipped.push({ file, reason: 'unreadable case' })
      continue
    }
    const link = item.langfuse || {}
    const traceId = link.traceId || item.langfuse_trace_id
    if (!/^[a-f0-9]{32}$/.test(traceId || '')) {
      skipped.push({ file, reason: 'no matching Langfuse trace' })
      continue
    }
    const id = String(item.id || path.basename(file, '.json'))
    let count = 0
    for (const axis of ['editorial_fit', 'voice_match']) {
      const value = item.human?.[axis]
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 1 || value > 5) continue
      const commit = link.reviewedCommit || null
      results.push({
        traceId,
        source: link.source === 'eval' ? 'eval' : 'agent-task',
        score: {
          name: `human_${axis}`,
          value,
          dataType: 'NUMERIC',
          source: 'human',
          key: `calibration:${id}:${axis}`,
          comment: `Calibration case ${id}`,
          metadata: {
            calibrationCase: id,
            pullRequest: item.source?.pr || null,
            commit,
            agentCommit: link.sha || null,
            differsFromAgentCommit: commit && link.sha ? commit !== link.sha : null,
          },
        },
        timestamp: link.importedAt || null,
      })
      count++
    }
    if (!count) skipped.push({ file, reason: 'no human ratings' })
  }
  return { results, skipped }
}

export async function sendOutcomes(results, { env = process.env, transport = null, check = null, retryDelayMs = 1000 } = {}) {
  const summary = { sent: 0, failed: 0, disabled: 0 }
  const groups = new Map()
  for (const item of results) {
    const source = item.source || 'agent-task'
    if (!groups.has(source)) groups.set(source, [])
    groups.get(source).push(item)
  }
  let ownTransport = null
  try {
    for (const [source, items] of groups) {
      const enabled = check ? () => check(source) : () => checkEnabled(source, { env })
      if (!(await enabled())) {
        summary.disabled += items.length
        continue
      }
      let active = transport || ownTransport
      if (!active) {
        const creds = credentials(env)
        if (!creds.publicKey || !creds.secretKey) {
          warn('LANGFUSE_PUBLIC_KEY or LANGFUSE_SECRET_KEY is missing; skipping upload.')
          summary.failed += items.length
          continue
        }
        const { createLangfuseTransport } = await import('./langfuse.mjs')
        ownTransport = await createLangfuseTransport(creds)
        active = ownTransport
      }
      const { scorePayload } = await import('./langfuse.mjs')
      const guard = createGuard({ source, env, check: enabled, retryDelayMs })
      const scores = items.map((item) => ({
        ...scorePayload(item.traceId, item.score, item.timestamp),
        environment: source === 'eval' ? 'evals' : 'agent-task',
      }))
      for (let i = 0; i < scores.length; i += 50) {
        const batch = scores.slice(i, i + 50)
        try {
          await guard(() => active.sendScores(batch))
          summary.sent += batch.length
        } catch (err) {
          if (err instanceof DisabledError) {
            summary.disabled += scores.length - i
            break
          }
          summary.failed += batch.length
          warn(`Outcome export failed: ${err.message}`)
          if (/timed out/.test(err.message)) {
            summary.failed += scores.length - i - batch.length
            break
          }
        }
      }
    }
  } finally {
    if (ownTransport) {
      try {
        await Promise.race([ownTransport.close(), new Promise((resolve) => setTimeout(resolve, 3000).unref())])
      } catch (err) {
        warn(`Could not close Langfuse client: ${err.message}`)
      }
    }
  }
  return summary
}

export async function runOutcomes(argv, env = process.env) {
  const preview = argv.includes('--preview')
  const command = argv.find((a) => !a.startsWith('--')) || 'github'
  if (command === 'calibration') {
    const index = argv.indexOf('--dir')
    if (index >= 0 && !argv[index + 1]) throw new Error('Missing value for --dir')
    const dir = index >= 0 ? path.resolve(argv[index + 1]) : path.join(workspaceRoot(env), 'evals/calibration/cases')
    if (!preview && !captureEnabled('eval', env) && !captureEnabled('agent-task', env)) {
      console.error('Langfuse export is disabled.')
      return { status: 'disabled' }
    }
    const { results, skipped } = collectCalibration(dir)
    for (const s of skipped) console.error(`Skipping ${s.file}: ${s.reason}`)
    if (preview) {
      console.log(JSON.stringify({ schemaVersion: 1, results, skipped }, null, 2))
      return { status: 'preview' }
    }
    return sendOutcomes(results, { env })
  }
  if (command !== 'github') throw new Error(`Unknown command: ${command}`)
  if (!preview && !captureEnabled('agent-task', env)) {
    console.error('Langfuse export is disabled.')
    return { status: 'disabled' }
  }
  if (!preview && !(await checkEnabled('agent-task', { env }))) {
    console.error('Langfuse export is disabled or its current setting is unavailable.')
    return { status: 'disabled' }
  }
  const event = readJson(env.GITHUB_EVENT_PATH || '')
  if (!event) throw new Error('GitHub event payload is unavailable')
  if (env.LANGFUSE_REVIEW_EVENT_PATH) {
    event.reviewRelay = readJson(env.LANGFUSE_REVIEW_EVENT_PATH)
  }
  const results = await collectOutcomes(env.GITHUB_EVENT_NAME, event, { env, waitMs: 0 })
  if (preview) {
    console.log(JSON.stringify({ schemaVersion: 1, results }, null, 2))
    return { status: 'preview' }
  }
  if (!results.length) {
    console.log('No matching Langfuse trace; skipping outcome.')
    return { status: 'skipped' }
  }
  return sendOutcomes(results, { env })
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const argv = process.argv.slice(2)
  try {
    const { runWithTimeout } = await import('./cli.mjs')
    if (!runWithTimeout(argv, process.env, process.argv[1])) {
      const result = await runOutcomes(argv)
      console.error(`Langfuse outcomes: ${JSON.stringify(result)}`)
      if (result.failed && process.env.GITHUB_STEP_SUMMARY) {
        fs.appendFileSync(
          process.env.GITHUB_STEP_SUMMARY,
          `\n**Langfuse warning:** failed to export ${result.failed} outcome score(s) for workflow run ${process.env.GITHUB_RUN_ID || 'local'}.\n`,
        )
      }
      process.exit(0)
    }
  } catch (err) {
    warn(err?.message || String(err))
    if (process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n**Langfuse warning:** ${err?.message || String(err)}\n`)
    }
    process.exit(argv.includes('--preview') ? 1 : 0)
  }
}
