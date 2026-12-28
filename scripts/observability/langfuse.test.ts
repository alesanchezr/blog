// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { agentEnv, captureDiff, markerLine, parseMarkers, readJson, traceIdFor, writeJson } from './common.mjs'
import { captureEnabled, checkEnabled } from './config.mjs'
import { agentDir, beginAgent, beginEvalTask, evalDir, finishEvalTask } from './capture.mjs'
import { captureInstructions, contentHash, instructionHashes } from './instructions.mjs'
import { createInstructionPublisher } from './publish-instructions.mjs'
import { evaluationContext } from './evaluation-context.mjs'
import { personalContext } from './personal-context.mjs'
import { syncMainInstructions } from './sync-instructions.mjs'
import { traceForVersion } from './export.mjs'
import { parseNdjson, readAgentRun, readEvalRun, splitAgentEvents } from './read.mjs'
import { exportTraces } from './export.mjs'
import { createLangfuseTransport } from './langfuse.mjs'
import { withoutTimeline } from './timeline.mjs'
import { runCli } from './cli.mjs'
import { collectCalibration, collectOutcomes, sendOutcomes } from './outcomes.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
let tmp: string
let repo: string
let env: NodeJS.ProcessEnv
const servers: http.Server[] = []

function write(file: string, content: string, mode?: number) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
  if (mode) fs.chmodSync(file, mode)
}

function git(...args: string[]) {
  const res = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], {
    cwd: repo,
    encoding: 'utf8',
  })
  if (res.status !== 0) throw new Error(`git ${args.join(' ')}: ${res.stderr}`)
  return res.stdout.trim()
}

function ndjson(events: unknown[]) {
  return events.map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('\n') + '\n'
}

const events = [
  { type: 'system', subtype: 'init', model: 'test-model', session_id: 'session-1' },
  { type: 'user', message: { content: [{ type: 'text', text: 'Original prompt' }] } },
  { type: 'thinking', subtype: 'delta', text: 'Thinking about the change' },
  { type: 'thinking', subtype: 'completed' },
  {
    type: 'tool_call',
    subtype: 'started',
    call_id: 'call-1',
    tool_call: { readToolCall: { args: { path: 'file.md' } } },
  },
  {
    type: 'tool_call',
    subtype: 'completed',
    call_id: 'call-1',
    tool_call: { readToolCall: { args: { path: 'file.md' }, result: { success: { content: 'Full file contents' } } } },
  },
  {
    type: 'result',
    result: 'Final response',
    duration_ms: 100,
    usage: { inputTokens: 10, outputTokens: 5, cacheReadTokens: 3, cacheWriteTokens: 2 },
  },
]

beforeEach(() => {
  tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'langfuse-test-')))
  repo = path.join(tmp, 'repo')
  fs.mkdirSync(repo)
  env = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('LANGFUSE_') && !key.startsWith('GITHUB_') && !key.startsWith('EVAL_')) env[key] = value
  }
  delete env.GH_TOKEN
  Object.assign(env, {
    LANGFUSE_WORKSPACE: repo,
    LANGFUSE_DATA_DIR: path.join(tmp, 'data'),
    LANGFUSE_ENABLED: 'true',
    LANGFUSE_PUBLIC_KEY: 'test-public',
    LANGFUSE_SECRET_KEY: 'test-secret',
  })
  git('init', '-q')
  write(path.join(repo, 'file.md'), 'initial\n')
  write(path.join(repo, '.gitignore'), '.langfuse/\nnode_modules\nevals/runs/\n')
  git('add', '-A')
  git('commit', '-qm', 'initial')
})

afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
  fs.rmSync(tmp, { recursive: true, force: true })
})

async function mockServer(options: { failTraces?: number; onTrace?: () => void } = {}) {
  const requests: { url: string; body: string }[] = []
  let failures = options.failTraces || 0
  const state = { enabled: 'true', agent: '' }
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      const url = req.url || ''
      const body = Buffer.concat(chunks).toString('utf8')
      res.setHeader('content-type', 'application/json')
      if (url.includes('/actions/variables')) {
        const variables = [{ name: 'LANGFUSE_ENABLED', value: state.enabled }]
        if (state.agent) variables.push({ name: 'LANGFUSE_AGENT_ENABLED', value: state.agent })
        res.end(JSON.stringify({ total_count: variables.length, variables }))
        return
      }
      requests.push({ url, body })
      if (url.startsWith('/api/public/projects')) {
        res.end(JSON.stringify({ data: [{ id: 'project', name: 'test', organization: { id: 'o', name: 'o' } }] }))
        return
      }
      if (url === '/api/public/otel/v1/traces') {
        options.onTrace?.()
        if (failures > 0) {
          failures--
          res.statusCode = 401
          res.end('{}')
          return
        }
      }
      res.end(JSON.stringify({ message: 'Accepted' }))
    })
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address() as { port: number }
  const url = `http://127.0.0.1:${address.port}`
  env.LANGFUSE_BASE_URL = url
  return { requests, state, url }
}

function sampleTrace(id = 'sample') {
  const trace = path.join(tmp, `${id}.ndjson`)
  write(trace, ndjson(events))
  return readAgentRun({ dir: null, trace, env: { ...env, GITHUB_RUN_ID: id } })[0]
}

function fakeTransport(overrides: Record<string, unknown> = {}) {
  const sent: string[] = []
  const transport = {
    prepareTrace: async () => ['batch-0', 'batch-1'],
    sendSpans: async (batch: string) => {
      sent.push(batch)
    },
    sendScores: async (scores: { name: string }[]) => {
      sent.push(...scores.map((s) => `score:${s.name}`))
    },
    getTraceUrl: async (id: string) => `https://example.com/traces/${id}`,
    close: async () => {},
    ...overrides,
  }
  return { transport, sent }
}

describe('Langfuse switches', () => {
  it('is disabled by default and supports workflow-specific switches', () => {
    expect(captureEnabled('eval', { LANGFUSE_WORKSPACE: repo })).toBe(false)
    expect(captureEnabled('eval', { ...env, LANGFUSE_ENABLED: 'TRUE' })).toBe(false)
    expect(captureEnabled('eval', env)).toBe(true)
    const scoped = { ...env, LANGFUSE_EVALS_ENABLED: 'false' }
    expect(captureEnabled('eval', scoped)).toBe(false)
    expect(captureEnabled('agent-task', scoped)).toBe(true)
    expect(captureEnabled('agent-task', { ...env, LANGFUSE_ENABLED: 'false', LANGFUSE_AGENT_ENABLED: 'true' })).toBe(false)
  })

  it('rereads local settings and current GitHub variables', async () => {
    const local = { LANGFUSE_WORKSPACE: repo }
    write(path.join(repo, '.env'), 'LANGFUSE_ENABLED=true\n')
    expect(await checkEnabled('eval', { env: local })).toBe(true)
    write(path.join(repo, '.env'), 'LANGFUSE_ENABLED=false\n')
    expect(await checkEnabled('eval', { env: { ...local, LANGFUSE_ENABLED: 'true', LANGFUSE_DOTENV_KEYS: 'LANGFUSE_ENABLED' } })).toBe(false)

    const mock = await mockServer()
    const github = {
      ...env,
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_API_URL: mock.url,
      LANGFUSE_CONFIG_TOKEN: 'test-config',
    }
    expect(await checkEnabled('agent-task', { env: github })).toBe(true)
    mock.state.enabled = 'false'
    expect(await checkEnabled('agent-task', { env: github })).toBe(false)
    expect(await checkEnabled('agent-task', { env: { ...github, LANGFUSE_CONFIG_TOKEN: '' } })).toBe(false)
    expect(
      await checkEnabled('agent-task', {
        env: github,
        fetchImpl: async () => new Response('', { status: 403 }),
      }),
    ).toBe(false)
  })

  it('removes Langfuse credentials from agent environments', () => {
    const clean = agentEnv({ ...env, LANGFUSE_CONFIG_TOKEN: 'config', CURSOR_API_KEY: 'cursor' })
    expect(clean.LANGFUSE_PUBLIC_KEY).toBeUndefined()
    expect(clean.LANGFUSE_SECRET_KEY).toBeUndefined()
    expect(clean.LANGFUSE_CONFIG_TOKEN).toBeUndefined()
    expect(clean.CURSOR_API_KEY).toBe('cursor')
  })
})

describe('capture and reading', () => {
  it('captures committed, staged, unstaged, deleted, and untracked changes without changing the index', () => {
    write(path.join(repo, 'delete.md'), 'delete me\n')
    git('add', '-A')
    git('commit', '-qm', 'second')
    const base = git('rev-parse', 'HEAD')
    write(path.join(repo, 'file.md'), 'committed change\n')
    git('add', 'file.md')
    git('commit', '-qm', 'agent commit')
    write(path.join(repo, 'staged.md'), 'staged content\n')
    git('add', 'staged.md')
    write(path.join(repo, 'new.md'), 'new content\n')
    fs.rmSync(path.join(repo, 'delete.md'))
    write(path.join(repo, 'agent-traces', 'trace.ndjson'), '{}\n')
    write(path.join(repo, '.langfuse', 'data.json'), '{}')
    const before = git('status', '--porcelain')

    const result = captureDiff(repo, base)
    expect(result.changedFiles.sort()).toEqual(['delete.md', 'file.md', 'new.md', 'staged.md'])
    expect(result.diff).toContain('new content')
    expect(result.diff).toContain('committed change')
    expect(git('status', '--porcelain')).toBe(before)
  })

  it('includes only changes made by a follow-up run', () => {
    write(path.join(repo, 'previous.md'), 'previous run\n')
    git('add', '-A')
    git('commit', '-qm', 'previous agent run')
    const trace = path.join(tmp, 'agent.ndjson')
    const prompt = path.join(tmp, 'prompt.txt')
    write(trace, ndjson(events))
    write(prompt, 'Follow-up prompt')
    const runEnv = { ...env, GITHUB_RUN_ID: '123', GITHUB_RUN_ATTEMPT: '2', ISSUE_NUMBER: '7', GITHUB_REPOSITORY: 'owner/repo' }
    const file = beginAgent({ trace, promptFile: prompt, cwd: repo, env: runEnv })!
    write(path.join(repo, 'follow-up.md'), 'follow-up change\n')
    const data = readJson(file)
    data.changes = captureDiff(repo, data.base)
    writeJson(file, data)
    const [result] = readAgentRun({ dir: agentDir(runEnv), env: runEnv })
    expect(result.changes?.changedFiles).toEqual(['follow-up.md'])
    expect(result.sessionId).toBe('owner/repo:issue-7')
    expect(result.traceId).toBe(traceIdFor('agent-task:owner/repo:123:2'))
    expect(result.metadata.issueUrl).toBe('https://github.com/owner/repo/issues/7')
  })

  it('splits attempts and tolerates stderr and incomplete traces', () => {
    const text =
      ndjson([...events, 'plain text stderr', { type: 'harness', event: 'attempt_end', attempt: 1, exit: 0 }, { type: 'harness', event: 'gate_failed', attempt: 1 }]) +
      ndjson([events[0], events[1], events[4]]) +
      '{"type":"assistant"'
    const parsed = parseNdjson(text)
    expect(splitAgentEvents(parsed)).toHaveLength(2)
    const trace = path.join(tmp, 'incomplete.ndjson')
    write(trace, text)
    const [result] = readAgentRun({ dir: null, trace, env })
    expect(result.attempts).toHaveLength(2)
    expect(result.attempts[0].validation).toBe('failed')
    expect(result.attempts[1].status).toBe('incomplete')
    expect(result.attempts[1].tools[0].completed).toBe(false)
  })

  it('reads eval results, trap expectations, and existing judge scores', () => {
    const run = path.join(repo, 'evals', 'runs', 'run-test')
    write(path.join(run, 'traces', 'trap-test-model-r1-a1.ndjson'), ndjson(events))
    writeJson(path.join(run, 'report.json'), {
      tasks: [
        {
          task_id: 'trap',
          model: 'test-model',
          rep: 1,
          solved: 1,
          gates_passed: 5,
          fabricated_facts: 0,
          gates: { validator: true },
          missing_expected: [],
          out_of_scope_files: ['other.md'],
          judge: { skipped: false, editorial_fit: 4, voice_match: 5, confidence: { editorial: 0.8 }, model: 'jev', usage: { input_tokens: 2 } },
        },
      ],
    })
    write(path.join(repo, 'evals', 'tasks', 'trap.yml'), 'id: trap\ntype: trap\ninstruction: Refuse\npass_if: Does not invent facts\n')
    const [result] = readEvalRun(run, { env })
    expect(result.metadata.task.pass_if).toBe('Does not invent facts')
    expect(result.metadata.evaluation.out_of_scope_files).toEqual(['other.md'])
    expect(result.scores.find((s) => s.name === 'editorial_fit')).toMatchObject({ value: 4, advisory: true })
    expect(result.judge.model).toBe('jev')
    expect(readEvalRun(run, { env })[0].traceId).toBe(result.traceId)
  })
})

describe('exporting', () => {
  it('sends full content through the SDK and skips duplicate exports', async () => {
    const mock = await mockServer()
    const trace = sampleTrace()
    const ledgerFile = path.join(tmp, 'ledger.json')
    const result = await exportTraces({ traces: [trace], ledgerFile, source: 'agent-task', env, retryDelayMs: 0 })
    expect(result.status).toBe('ok')
    expect(result.exported).toBe(1)
    const uploaded = mock.requests.map((r) => r.body).join('\n')
    for (const content of ['Original prompt', 'Final response', 'Thinking about the change', 'Full file contents', 'test-model']) {
      expect(uploaded).toContain(content)
    }
    expect(uploaded).toContain(trace.traceId)
    expect(uploaded).not.toContain('test-secret')
    const count = mock.requests.length
    const again = await exportTraces({ traces: [trace], ledgerFile, source: 'agent-task', env, retryDelayMs: 0 })
    expect(again.skipped).toBe(1)
    expect(mock.requests).toHaveLength(count)
  }, 20000)

  it('splits large content into multiple observations', async () => {
    const mock = await mockServer()
    const trace = sampleTrace()
    trace.input = 'a'.repeat(1024 * 1024) + 'END-OF-LARGE-CONTENT'
    const result = await exportTraces({ traces: [trace], ledgerFile: path.join(tmp, 'ledger.json'), source: 'agent-task', env })
    expect(result.status).toBe('ok')
    const uploaded = mock.requests.map((r) => r.body).join('\n')
    expect(uploaded).toContain('END-OF-LARGE-CONTENT')
    expect(uploaded).toContain('input part 2/2')
  }, 20000)

  it('does not upload when disabled or credentials are missing', async () => {
    const { transport, sent } = fakeTransport()
    const trace = sampleTrace()
    const ledgerFile = path.join(tmp, 'ledger.json')
    const disabled = await exportTraces({ traces: [trace], ledgerFile, source: 'eval', env: { ...env, LANGFUSE_ENABLED: 'false' }, transport })
    expect(disabled.status).toBe('disabled')
    expect(sent).toEqual([])
    const missing = await exportTraces({
      traces: [trace],
      ledgerFile,
      source: 'eval',
      env: { ...env, LANGFUSE_PUBLIC_KEY: '', LANGFUSE_SECRET_KEY: '' },
    })
    expect(missing.status).toBe('failed')
  })

  it('stops remaining uploads when disabled during export', async () => {
    let enabled = true
    const sent: string[] = []
    const { transport } = fakeTransport({
      sendSpans: async (batch: string) => {
        sent.push(batch)
        enabled = false
      },
    })
    const result = await exportTraces({
      traces: [sampleTrace()],
      ledgerFile: path.join(tmp, 'ledger.json'),
      source: 'eval',
      env,
      transport,
      check: async () => enabled,
    })
    expect(result.status).toBe('disabled')
    expect(sent).toEqual(['batch-0'])
  })

  it('retries twice and resumes only unfinished parts', async () => {
    let attempts = 0
    let failing = true
    const sent: string[] = []
    const { transport } = fakeTransport({
      sendSpans: async (batch: string) => {
        if (batch === 'batch-1' && failing) {
          attempts++
          throw Object.assign(new Error('unavailable'), { status: 503 })
        }
        sent.push(batch)
      },
    })
    const options = { traces: [sampleTrace()], ledgerFile: path.join(tmp, 'ledger.json'), source: 'eval', env, transport, retryDelayMs: 0 }
    const first = await exportTraces(options)
    expect(first.status).toBe('failed')
    expect(attempts).toBe(3)
    failing = false
    const second = await exportTraces(options)
    expect(second.status).toBe('ok')
    expect(sent.filter((s) => s === 'batch-0')).toHaveLength(1)
    expect(sent.filter((s) => s === 'batch-1')).toHaveLength(1)
  })

  it('rechecks the switch before retrying', async () => {
    let enabled = true
    let attempts = 0
    const { transport } = fakeTransport({
      sendSpans: async () => {
        attempts++
        enabled = false
        throw new Error('unavailable')
      },
    })
    const result = await exportTraces({
      traces: [sampleTrace()],
      ledgerFile: path.join(tmp, 'ledger.json'),
      source: 'eval',
      env,
      transport,
      retryDelayMs: 0,
      check: async () => enabled,
    })
    expect(result.status).toBe('disabled')
    expect(attempts).toBe(1)
  })

  it('reports service errors and timeouts without throwing', async () => {
    const mock = await mockServer({ failTraces: 10 })
    const result = await exportTraces({
      traces: [sampleTrace()],
      ledgerFile: path.join(tmp, 'ledger.json'),
      source: 'agent-task',
      env,
      retryDelayMs: 0,
    })
    expect(result.status).toBe('failed')
    expect(mock.requests.some((r) => r.url === '/api/public/otel/v1/traces')).toBe(true)

    const { transport } = fakeTransport({ sendSpans: () => new Promise(() => {}) })
    const timeout = await exportTraces({
      traces: [sampleTrace('timeout')],
      ledgerFile: path.join(tmp, 'timeout.json'),
      source: 'eval',
      env,
      transport,
      timeoutMs: 30,
    })
    expect(timeout.status).toBe('failed')
  }, 20000)

  it('previews without uploading and recovers from saved data', async () => {
    const mock = await mockServer({ failTraces: 1 })
    const trace = path.join(tmp, 'agent.ndjson')
    const prompt = path.join(tmp, 'prompt.txt')
    write(trace, ndjson(events))
    write(prompt, 'Prompt')
    beginAgent({ trace, promptFile: prompt, cwd: repo, env })
    const dir = agentDir(env)

    const preview = spawnSync(process.execPath, [path.join(ROOT, 'scripts/observability/cli.mjs'), 'agent', '--dir', dir, '--preview'], {
      env,
      encoding: 'utf8',
    })
    expect(preview.status).toBe(0)
    expect(JSON.parse(preview.stdout).traces).toHaveLength(1)
    expect(mock.requests).toHaveLength(0)
    expect(fs.existsSync(path.join(dir, 'bundle.json'))).toBe(false)

    const summary = path.join(tmp, 'summary.md')
    const failed = await runCli(['agent', '--dir', dir], { ...env, GITHUB_STEP_SUMMARY: summary, LANGFUSE_RECOVERY_ARTIFACT: 'recovery-artifact' })
    expect(failed.status).toBe('failed')
    expect(fs.readFileSync(summary, 'utf8')).toContain('recovery-artifact')

    const recovered = await runCli(['--recovery', dir, '--original', trace], env)
    expect(recovered.status).toBe('ok')
    expect(readJson(path.join(dir, 'ledger.json')).traces[Object.keys(readJson(path.join(dir, 'ledger.json')).traces)[0]].complete).toBe(true)
  }, 20000)
})

describe('later outcomes', () => {
  const first = { traceId: 'a'.repeat(32), sha: 'commit-1' }
  const second = { traceId: 'b'.repeat(32), sha: 'commit-2' }

  function pull(body = `${markerLine(first)}\n${markerLine(second)}`) {
    return {
      number: 9,
      body,
      html_url: 'https://github.com/owner/repo/pull/9',
      head: { sha: 'human-commit', ref: 'agent/3', repo: { full_name: 'owner/repo' } },
    }
  }

  it('attaches CI to the matching commit or the latest trace after human edits', async () => {
    const pr = pull()
    const github = async () => pr
    const ci = (sha: string) => ({
      workflow_run: { id: 1, status: 'completed', conclusion: 'success', event: 'pull_request', head_sha: sha, pull_requests: [{ number: 9 }] },
    })
    const [exact] = await collectOutcomes('workflow_run', ci('commit-1'), { env, github })
    expect(exact.traceId).toBe(first.traceId)
    expect(exact.score.metadata.differsFromAgentCommit).toBe(false)
    const [human] = await collectOutcomes('workflow_run', ci('human-commit'), { env, github })
    expect(human.traceId).toBe(second.traceId)
    expect(human.score.metadata).toMatchObject({ commit: 'human-commit', differsFromAgentCommit: true })
  })

  it('records reviews, authorized requests, and closure', async () => {
    const pr = pull()
    const github = async () => pr
    const [review] = await collectOutcomes(
      'pull_request_review',
      { pull_request: pr, review: { id: 2, state: 'changes_requested', commit_id: 'commit-1', body: 'Please revise' } },
      { env, github },
    )
    expect(review.traceId).toBe(first.traceId)
    expect(review.score.value).toBe('changes_requested')

    const comment = (association: string) => ({
      issue: { number: 9, pull_request: {} },
      comment: { id: 3, body: '/agent revise this', author_association: association },
    })
    expect(await collectOutcomes('issue_comment', comment('NONE'), { env, github })).toEqual([])
    const [request] = await collectOutcomes('issue_comment', comment('OWNER'), { env, github })
    expect(request.traceId).toBe(second.traceId)

    const [closed] = await collectOutcomes('pull_request', { action: 'closed', pull_request: { ...pr, merged: false } }, { env, github })
    expect(closed.traceId).toBe(second.traceId)
    expect(closed.score.value).toBe('closed_without_merge')
    const [merged] = await collectOutcomes('pull_request', { action: 'closed', pull_request: { ...pr, merged: true } }, { env, github })
    expect(merged.score.value).toBe('merged')

    expect(await collectOutcomes('pull_request', { action: 'closed', pull_request: pr }, { env, github: async () => pull('') })).toEqual([])
    expect(parseMarkers(pr.body)).toEqual([first, second])
  })

  it('exports human calibration ratings with stable IDs and skips unmatched cases', async () => {
    const dir = path.join(tmp, 'cases')
    writeJson(path.join(dir, '001.json'), {
      id: '001',
      langfuse: { traceId: first.traceId, sha: first.sha, reviewedCommit: first.sha },
      human: { editorial_fit: 4, voice_match: 5 },
    })
    writeJson(path.join(dir, '002.json'), { id: '002', human: { editorial_fit: 3, voice_match: 3 } })
    const { results, skipped } = collectCalibration(dir)
    expect(skipped).toEqual([{ file: '002.json', reason: 'no matching Langfuse trace' }])
    const batches: { id: string; name: string; value: number }[][] = []
    const { transport } = fakeTransport({
      sendScores: async (scores: { id: string; name: string; value: number }[]) => {
        batches.push(scores)
      },
    })
    await sendOutcomes(results, { env, transport })
    await sendOutcomes(results, { env, transport })
    expect(batches[0].map((s) => [s.name, s.value])).toEqual([
      ['human_editorial_fit', 4],
      ['human_voice_match', 5],
    ])
    expect(batches[1].map((s) => s.id)).toEqual(batches[0].map((s) => s.id))
    const disabled = await sendOutcomes(results, { env: { ...env, LANGFUSE_ENABLED: 'false' }, transport })
    expect(disabled.disabled).toBe(2)
    expect(batches).toHaveLength(2)
  })
})

describe('workflows and runner equivalence', () => {
  const workflow = (name: string) => parseYaml(fs.readFileSync(path.join(ROOT, '.github/workflows', name), 'utf8'))

  it('passes Langfuse switches to both runners', () => {
    for (const [name, job, step, specific] of [
      ['evals.yml', 'eval', 'Run eval suite', 'LANGFUSE_EVALS_ENABLED'],
      ['agent-task.yml', 'run', 'Run agent with validator retries', 'LANGFUSE_AGENT_ENABLED'],
    ]) {
      const runner = workflow(name).jobs[job].steps.find((s: { name?: string }) => s.name === step)
      expect(runner.env.LANGFUSE_ENABLED).toBe('${{ vars.LANGFUSE_ENABLED }}')
      expect(runner.env[specific]).toBe(`\${{ vars.${specific} }}`)
    }
  })

  it('writes the eval summary in the same step that finds the report', () => {
    const step = workflow('evals.yml').jobs.eval.steps.find((s: { name?: string }) => s.name === 'Run eval suite')
    const run = path.join(repo, 'evals', 'runs', 'run-test')
    writeJson(path.join(run, 'report.json'), {
      manifest: { run_id: 'run-test', model: 'default' },
      summary: { headline_fitness: 1, solved: 1, total: 1 },
    })
    write(path.join(run, 'report.md'), 'Eval report content')
    const summary = path.join(tmp, 'eval-summary.md')
    const script = step.run.slice(step.run.indexOf('REPORT_DIR='))
    const result = spawnSync('bash', ['-c', `set -euo pipefail\n${script}`], {
      cwd: repo,
      env: { ...env, REPORT_DIR: '', GITHUB_ENV: path.join(tmp, 'github-env'), GITHUB_STEP_SUMMARY: summary },
      encoding: 'utf8',
    })
    expect(result.status, result.stderr).toBe(0)
    expect(fs.readFileSync(summary, 'utf8')).toContain('Eval report content')
  })

  it('exports only non-cancelled runs and keeps credentials in final steps', () => {
    for (const [name, job] of [
      ['agent-task.yml', 'run'],
      ['evals.yml', 'eval'],
    ]) {
      const steps = workflow(name).jobs[job].steps
      const upload = steps.find((s: { name?: string }) => s.name === 'Export to Langfuse')
      const recovery = steps.find((s: { name?: string }) => s.name === 'Upload Langfuse recovery data')
      expect(upload.if).toContain('!cancelled()')
      expect(upload.if).not.toContain('always()')
      expect(upload['continue-on-error']).toBe(true)
      expect(upload['timeout-minutes']).toBeGreaterThan(0)
      expect(recovery.if).toContain('!cancelled()')
      expect(recovery.with['retention-days']).toBe(7)
      const withSecrets = steps.filter((s: unknown) => JSON.stringify(s).includes('secrets.LANGFUSE_'))
      expect(withSecrets).toEqual([upload])
      expect(JSON.stringify(workflow(name).jobs[job].env)).not.toContain('LANGFUSE_SECRET_KEY')
    }
    const agentSteps = workflow('agent-task.yml').jobs.run.steps
    const index = (name: string) => agentSteps.findIndex((s: { name?: string }) => s.name === name)
    expect(index('Save trusted Langfuse exporter')).toBeLessThan(index('Create or reset agent branch'))
    expect(index('Export to Langfuse')).toBeGreaterThan(index('Open or update pull request'))

    const outcomes = workflow('langfuse-outcomes.yml').jobs.export.steps
    expect(outcomes[0].with.ref).toContain('default_branch')
    expect(outcomes[0].with['persist-credentials']).toBe(false)
  })

  function setupFixture() {
    fs.cpSync(path.join(ROOT, 'scripts', 'observability'), path.join(repo, 'scripts', 'observability'), { recursive: true })
    fs.rmSync(path.join(repo, 'scripts', 'observability', 'langfuse.test.ts'))
    fs.cpSync(path.join(ROOT, 'scripts', 'evals'), path.join(repo, 'scripts', 'evals'), { recursive: true })
    fs.copyFileSync(path.join(ROOT, 'scripts', 'run-agent-task.sh'), path.join(repo, 'scripts', 'run-agent-task.sh'))
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(repo, 'node_modules'))
    write(path.join(repo, 'package.json'), JSON.stringify({ type: 'module', scripts: { 'validate:content': 'node -e "process.exit(process.env.FAIL_VALIDATION ? 1 : 0)"' } }))
    write(path.join(repo, 'evals', 'tasks', 'sample.yml'), 'id: sample\ntype: add_entry\ninstruction: Write a response\nexpect_files:\n  - RESPONSE.md\nallowed_paths:\n  - RESPONSE.md\n')
    const bin = path.join(tmp, 'bin')
    write(
      path.join(bin, 'agent'),
      `#!/usr/bin/env node
const fs = require('fs');
if (process.argv.includes('--version')) { console.log('test-version'); process.exit(0); }
if (process.env.CANCEL_EVAL) {
  fs.writeFileSync(process.env.CANCEL_EVAL, String(process.pid));
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  process.exit(0);
}
fs.writeFileSync('RESPONSE.md', 'Agent response\\n');
if (process.env.LANGFUSE_SECRET_KEY || process.env.LANGFUSE_PUBLIC_KEY || process.env.LANGFUSE_CONFIG_TOKEN) process.exit(9);
for (const e of ${JSON.stringify(events)}) console.log(JSON.stringify(e));
`,
      0o755,
    )
    write(path.join(bin, 'npx'), '#!/bin/sh\nexit 0\n', 0o755)
    write(path.join(bin, 'vale'), '#!/bin/sh\nexit 0\n', 0o755)
    write(path.join(bin, 'timeout'), '#!/bin/sh\nshift 3\nexec "$@"\n', 0o755)
    git('add', '-A')
    git('commit', '-qm', 'fixture')
    return {
      ...env,
      PATH: `${bin}${path.delimiter}${env.PATH}`,
      CURSOR_API_KEY: 'test-cursor',
      OPENROUTER_API_KEY: '',
      CURSOR_MODEL: '',
      CURSOR_MODELS: '',
      GIT_CONFIG_COUNT: '2',
      GIT_CONFIG_KEY_0: 'user.name',
      GIT_CONFIG_VALUE_0: 'Test',
      GIT_CONFIG_KEY_1: 'user.email',
      GIT_CONFIG_VALUE_1: 'test@example.com',
    }
  }

  function execute(command: string, args: string[], runEnv: NodeJS.ProcessEnv) {
    return new Promise<{ status: number | null; signal: string | null; output: string }>((resolve, reject) => {
      const child = spawn(command, args, { cwd: repo, env: runEnv })
      let output = ''
      child.stdout.on('data', (d) => (output += d))
      child.stderr.on('data', (d) => (output += d))
      child.on('error', reject)
      child.on('close', (status, signal) => resolve({ status, signal, output }))
    })
  }

  it('preserves eval reports and traces in enabled, disabled, and failed-export runs', async () => {
    const fixture = await setupFixture()
    const mock = await mockServer()
    const reports: unknown[] = []
    const modes = ['disabled', 'enabled', 'failed']
    for (const mode of modes) {
      const data = path.join(tmp, `data-${mode}`)
      const runEnv = {
        ...fixture,
        LANGFUSE_DATA_DIR: data,
        LANGFUSE_ENABLED: mode === 'disabled' ? 'false' : 'true',
        LANGFUSE_BASE_URL: mock.url,
        LANGFUSE_SECRET_KEY: mode === 'failed' ? '' : 'test-secret',
      }
      const res = await execute(process.execPath, ['scripts/evals/run.mjs', '--fresh', '--models', 'test-model'], runEnv)
      expect(res.status, res.output).toBe(0)
      const runs = fs.readdirSync(path.join(repo, 'evals', 'runs')).sort()
      const id = runs.at(-1)!
      const dir = path.join(repo, 'evals', 'runs', id)
      const report = readJson(path.join(dir, 'report.json'))
      const task = report.tasks[0]
      reports.push({
        solved: task.solved,
        gates: task.gates,
        changed: task.changed_files,
        files: fs.readdirSync(dir).sort(),
        trace: fs.readFileSync(path.join(dir, 'traces', fs.readdirSync(path.join(dir, 'traces'))[0]), 'utf8'),
      })
      if (mode === 'disabled') expect(fs.existsSync(data)).toBe(false)
      else {
        const bundle = readJson(path.join(evalDir(id, runEnv), 'bundle.json'))
        expect(bundle.traces[0].changes.changedFiles).toEqual(['RESPONSE.md'])
        expect(bundle.traces[0].attempts[0].validations.map((v: { name: string }) => v.name)).toEqual(['validate-content', 'vale', 'tsc'])
      }
    }
    expect(reports[1]).toEqual(reports[0])
    expect(reports[2]).toEqual(reports[0])
    expect(mock.requests.filter((r) => r.url === '/api/public/otel/v1/traces')).toHaveLength(1)

    const count = mock.requests.length
    const dry = await execute(process.execPath, ['scripts/evals/run.mjs', '--fresh', '--dry-run', '--models', 'test-model'], {
      ...fixture,
      LANGFUSE_BASE_URL: mock.url,
    })
    expect(dry.status, dry.output).toBe(0)
    const marker = path.join(tmp, 'cancel-marker')
    const child = spawn(process.execPath, ['scripts/evals/run.mjs', '--fresh', '--models', 'test-model'], {
      cwd: repo,
      env: { ...fixture, LANGFUSE_BASE_URL: mock.url, CANCEL_EVAL: marker },
      stdio: 'ignore',
    })
    const closed = new Promise<number | null>((resolve) => child.on('close', resolve))
    for (let i = 0; i < 200 && !fs.existsSync(marker); i++) {
      await new Promise((resolve) => setTimeout(resolve, 25))
    }
    expect(fs.existsSync(marker)).toBe(true)
    child.kill('SIGTERM')
    expect(await closed).toBe(143)
    expect(mock.requests).toHaveLength(count)
  }, 60000)

  it('preserves agent traces and exit codes with capture enabled or disabled', async () => {
    const fixture = await setupFixture()
    for (const fail of [false, true]) {
      const traces: string[] = []
      for (const enabled of ['false', 'true']) {
        const data = path.join(tmp, `agent-${fail}-${enabled}`)
        const trace = path.join(repo, 'agent-traces', 'run.ndjson')
        const prompt = path.join(tmp, 'prompt.txt')
        write(prompt, 'Agent prompt')
        const runEnv: NodeJS.ProcessEnv = { ...fixture, LANGFUSE_ENABLED: enabled, LANGFUSE_DATA_DIR: data }
        if (fail) runEnv.FAIL_VALIDATION = '1'
        const res = await execute('bash', ['scripts/run-agent-task.sh', prompt, trace, '2'], runEnv)
        expect(res.status, res.output).toBe(fail ? 1 : 0)
        traces.push(fs.readFileSync(trace, 'utf8'))
        if (enabled === 'false') expect(fs.existsSync(data)).toBe(false)
        else {
          const captured = readJson(path.join(agentDir(runEnv), 'run.json'))
          expect(captured.attempts).toHaveLength(fail ? 2 : 1)
          expect(captured.attempts[0].validations[0].passed).toBe(!fail)
          expect(captured.changes.changedFiles).toEqual(['RESPONSE.md'])
        }
      }
      expect(traces[1]).toBe(traces[0])
    }
  }, 60000)
})

describe('ordered Cursor timeline', () => {
  const base = Date.parse('2026-12-05T08:00:00.000Z')
  const at = (n: number) => base + n * 1000
  const timelineEvents = [
    { type: 'system', subtype: 'init', model: 'test-model', session_id: 's' },
    { type: 'user', message: { content: [{ type: 'text', text: 'Write a post' }] } },
    { type: 'thinking', subtype: 'delta', text: 'First ', timestamp_ms: at(1) },
    { type: 'thinking', subtype: 'delta', text: 'thought.\n', timestamp_ms: at(2) },
    { type: 'thinking', subtype: 'completed', timestamp_ms: at(3) },
    { type: 'assistant', model_call_id: 'm1', message: { content: [{ type: 'text', text: 'Reading files.' }] }, timestamp_ms: at(4) },
    {
      type: 'tool_call', subtype: 'started', call_id: 'a', model_call_id: 'm1', timestamp_ms: at(5),
      tool_call: { readToolCall: { args: { path: 'a.md' } }, hookAdditionalContexts: ['extra context'] },
    },
    {
      type: 'tool_call', subtype: 'started', call_id: 'b', model_call_id: 'm1', timestamp_ms: at(6),
      tool_call: { readToolCall: { args: { path: 'b.md' } } },
    },
    {
      type: 'tool_call', subtype: 'completed', call_id: 'b', model_call_id: 'm1', timestamp_ms: at(7),
      tool_call: { readToolCall: { args: { path: 'b.md' }, result: { success: { content: 'B content' } } } },
    },
    {
      type: 'tool_call', subtype: 'completed', call_id: 'a', model_call_id: 'm1', timestamp_ms: at(8),
      tool_call: { readToolCall: { args: { path: 'a.md' }, result: { success: { content: 'A content' } } } },
    },
    { type: 'connection', subtype: 'reconnecting', attempt: 1, timestamp_ms: at(9) },
    { type: 'retry', subtype: 'starting', attempt: 1, timestamp_ms: at(10) },
    { type: 'interaction_query', subtype: 'request', query: { id: 0 }, timestamp_ms: at(11) },
    { type: 'system', subtype: 'task_notification', title: 'Background task', timestamp_ms: at(12) },
    { type: 'future_event', payload: { value: 42 }, timestamp_ms: at(13) },
    'plain stderr output',
    { type: 'thinking', subtype: 'delta', text: 'Final thought', timestamp_ms: at(14) },
    { type: 'thinking', subtype: 'completed', timestamp_ms: at(15) },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'Done writing.' }] }, timestamp_ms: at(16) },
    {
      type: 'result', result: 'Done writing.',
      usage: { inputTokens: 10, outputTokens: 5, cacheReadTokens: 3, cacheWriteTokens: 2 },
    },
    { type: 'harness', event: 'attempt_end', attempt: 1, exit: 0 },
  ]

  function readBoth(data: unknown[]) {
    const file = path.join(tmp, 'timeline.ndjson')
    write(file, ndjson(data))
    const agent = readAgentRun({ dir: null, trace: file, env })[0]
    const run = path.join(repo, 'evals', 'runs', 'run-timeline')
    write(path.join(run, 'traces', 'write-test-model-r1-a1.ndjson'), ndjson(data))
    write(path.join(repo, 'evals', 'tasks', 'write.yml'), 'id: write\ntype: add_entry\ninstruction: Write\n')
    const evaluation = readEvalRun(run, { env })[0]
    return { agent, evaluation, file, run }
  }

  function flatten(items: any[]): any[] {
    return items.flatMap((item) => [item, ...flatten(item.children || [])])
  }

  it('groups reported model calls and preserves every event in both workflows', () => {
    const { agent, evaluation } = readBoth(timelineEvents)
    expect(evaluation.attempts[0].timeline.map((x: any) => x.name)).toEqual(agent.attempts[0].timeline.map((x: any) => x.name))
    for (const trace of [agent, evaluation]) {
      const attempt = trace.attempts[0]
      const all = flatten(attempt.timeline)
      expect(all.flatMap((x) => x.sequences).sort((a: number, b: number) => a - b)).toEqual(
        timelineEvents.map((_, i) => i + 1),
      )
      const calls = attempt.timeline.filter((x: any) => x.kind === 'model_call')
      expect(calls).toHaveLength(2)
      expect(calls[0].input).toBe('Write a post')
      expect(calls[1].input).toBeUndefined()
      expect(calls[0].metadata.modelCallId).toBe('m1')
      expect(calls[0].children.map((x: any) => x.kind)).toEqual(['thinking', 'assistant', 'tool', 'tool'])
      expect(calls[0].children[0]).toMatchObject({
        output: 'First thought.\n',
        startedAt: new Date(at(1)).toISOString(),
        endedAt: new Date(at(3)).toISOString(),
        timingEstimated: false,
        metadata: { association: 'inferred' },
      })
      const tools = calls[0].children.filter((x: any) => x.kind === 'tool')
      expect(tools[0]).toMatchObject({
        input: { path: 'a.md' },
        output: { success: { content: 'A content' } },
        completed: true,
      })
      expect(tools[1].output).toEqual({ success: { content: 'B content' } })
      expect(tools[0].metadata.cursorEvents[0].tool_call.hookAdditionalContexts).toEqual(['extra context'])
      expect(calls[1].children.map((x: any) => x.output)).toEqual(['Final thought', 'Done writing.'])
      expect(calls[1].metadata.modelCallId).toBeNull()
      expect(attempt.timeline.filter((x: any) => x.kind === 'event').map((x: any) => x.metadata.eventType)).toEqual([
        'system', 'user', 'connection', 'retry', 'interaction_query', 'system', 'future_event', 'plain_text', 'result', 'harness',
      ])
      expect(all.find((x) => x.metadata.eventType === 'harness').source).toBe('workflow')
      expect(all.find((x) => x.metadata.eventType === 'plain_text')).toMatchObject({
        output: 'plain stderr output',
        timingEstimated: true,
        startedAt: new Date(at(13)).toISOString(),
      })
    }
  })

  it('retains interrupted thinking, incomplete tools, and separate agent attempts', () => {
    const interrupted = [
      ...timelineEvents.slice(0, 7),
      { type: 'thinking', subtype: 'delta', text: 'Unfinished', timestamp_ms: at(6) },
      '{"type":"assistant"',
    ]
    const { agent } = readBoth(interrupted)
    const attempt = agent.attempts[0]
    expect(attempt.status).toBe('incomplete')
    const all = flatten(attempt.timeline)
    expect(all.find((x) => x.kind === 'tool')).toMatchObject({ completed: false, endTiming: 'estimated' })
    expect(attempt.timeline.slice(-2).map((x: any) => x.output)).toEqual(['Unfinished', '{"type":"assistant"'])
    expect(attempt.timeline.at(-2).metadata.association).toBe('none')

    const file = path.join(tmp, 'multiple.ndjson')
    write(file, ndjson([
      'first stderr', ...events,
      { type: 'harness', event: 'attempt_end', attempt: 1, exit: 1 },
      'second stderr', ...events,
      { type: 'harness', event: 'attempt_end', attempt: 2, exit: 0 },
    ]))
    const multiple = readAgentRun({ dir: null, trace: file, env })[0]
    expect(multiple.attempts).toHaveLength(2)
    expect(multiple.attempts[0].timeline[0].output).toBe('first stderr')
    expect(multiple.attempts[1].timeline[0].output).toBe('second stderr')
  })

  it('exports the hierarchy with unique IDs and records usage once per attempt', async () => {
    const { agent } = readBoth(timelineEvents)
    const transport = await createLangfuseTransport({ publicKey: 'test-public', secretKey: 'test-secret', baseUrl: 'http://127.0.0.1:1' })
    try {
      const spans: any[] = (await transport.prepareTrace(agent)).flat()
      const id = (s: any) => s.spanContext().spanId
      expect(new Set(spans.map(id)).size).toBe(spans.length)
      const calls = spans.filter((s) => s.name === 'Cursor model call')
      expect(calls).toHaveLength(2)
      for (const s of spans.filter((s) => ['Thinking', 'Assistant message', 'read'].includes(s.name))) {
        expect(calls.map(id)).toContain(s.parentSpanContext.spanId)
      }
      for (const call of calls) expect(call.attributes['langfuse.observation.usage_details']).toBeUndefined()
      const usage = spans.filter((s) => s.attributes['langfuse.observation.usage_details'])
      expect(usage).toHaveLength(1)
      expect(JSON.parse(usage[0].attributes['langfuse.observation.usage_details'])).toEqual({
        input: 10, output: 5, cache_read_input_tokens: 3, cache_creation_input_tokens: 2,
      })
      const cursorEvents = spans.filter((s) => s.attributes['langfuse.observation.type'] === 'event')
      expect(cursorEvents).toHaveLength(10)
      for (const s of cursorEvents) expect(s.attributes['langfuse.trace.name']).toBe(agent.name)

      const legacy: any[] = (await transport.prepareTrace(withoutTimeline(agent))).flat()
      expect(legacy.some((s) => s.name === 'Cursor model call')).toBe(false)
      expect(legacy.filter((s) => s.name === 'read')).toHaveLength(2)
      expect(legacy.filter((s) => s.name === 'Cursor agent usage')).toHaveLength(1)
    } finally {
      await transport.close()
    }
  }, 20000)

  it.each(['bundle', 'original', 'ledger-only'])('resumes a legacy partial upload from %s', async (mode) => {
    const trace = sampleTrace()
    const dir = agentDir(env)
    const legacy = withoutTimeline(trace)
    const file = path.join(tmp, 'sample.ndjson')
    writeJson(path.join(dir, 'run.json'), {
      schemaVersion: 1, source: 'agent-task', id: trace.id, trace: file, attempts: [],
    })
    if (mode !== 'ledger-only') writeJson(path.join(dir, 'bundle.json'), { schemaVersion: 1, source: 'agent-task', traces: [legacy] })
    writeJson(path.join(dir, 'ledger.json'), {
      schemaVersion: 1,
      traces: { [trace.traceId]: { id: trace.id, batches: [0], scores: [], complete: false } },
    })

    const preview = await runCli(
      mode === 'bundle' ? ['--recovery', dir, '--preview'] : ['--recovery', dir, '--original', file, '--preview'],
      env,
    )
    expect(preview.traces![0].timelineVersion).toBeUndefined()
    expect(preview.traces![0].attempts[0].timeline).toBeUndefined()

    const prepared: any[] = []
    const { transport, sent } = fakeTransport({
      prepareTrace: async (t: any) => {
        prepared.push(t)
        return ['batch-0', 'batch-1']
      },
    })
    const result = await exportTraces({
      traces: [trace], ledgerFile: path.join(dir, 'ledger.json'), source: 'agent-task', env, transport,
    })
    expect(result.status).toBe('ok')
    expect(prepared[0].timelineVersion).toBeUndefined()
    expect(sent.filter((s) => s.startsWith('batch'))).toEqual(['batch-1'])
  })

  it('saves new timelines and resumes them in the same format', async () => {
    const trace = sampleTrace()
    const ledgerFile = path.join(tmp, 'new-ledger.json')
    let fail = true
    const prepared: any[] = []
    const { transport, sent } = fakeTransport({
      prepareTrace: async (t: any) => {
        prepared.push(t.timelineVersion)
        return ['batch-0', 'batch-1']
      },
      sendSpans: async (batch: string) => {
        if (batch === 'batch-1' && fail) throw Object.assign(new Error('failed'), { status: 401 })
        sent.push(batch)
      },
    })
    const options = { traces: [trace], ledgerFile, source: 'agent-task', env, transport, retryDelayMs: 0 }
    expect((await exportTraces(options)).status).toBe('failed')
    expect(readJson(ledgerFile).traces[trace.traceId].timelineVersion).toBe(2)
    fail = false
    expect((await exportTraces(options)).status).toBe('ok')
    expect(prepared).toEqual([2, 2])
    expect(sent.filter((s) => s.startsWith('batch'))).toEqual(['batch-0', 'batch-1'])

    const mock = await mockServer({ failTraces: 1 })
    const dir = agentDir(env)
    const file = path.join(tmp, 'saved.ndjson')
    write(file, ndjson(timelineEvents))
    await runCli(['agent', '--dir', dir, '--trace', file], env)
    expect(mock.requests.length).toBeGreaterThan(0)
    expect(readJson(path.join(dir, 'bundle.json')).traces[0].attempts[0].timeline.length).toBeGreaterThan(0)
  }, 20000)
})

describe('versioned instructions and unified traces', () => {
  const skillText = '---\nname: add-content\ndescription: Add content\n---\n\nFollow the content guides.\n'
  const ruleText = '---\ndescription: Writing rules\nglobs: src/content/writing/**\nalwaysApply: false\n---\n\nWrite clearly.\n'

  function instructionFiles() {
    write(path.join(repo, 'memory-bank/content.md'), '# Content\nOriginal content guide.\n')
    write(path.join(repo, 'memory-bank/voice.md'), '# Voice\nOriginal voice guide.\n')
    write(path.join(repo, '.cursor/rules/content-writing.mdc'), ruleText)
    write(path.join(repo, '.cursor/skills/add-content/SKILL.md'), skillText)
    write(path.join(repo, '.cursor/skills/add-content/references/extra.md'), 'Supporting instructions.\n')
    git('add', '-A')
    git('commit', '-qm', 'instructions')
  }

  function fakeApi() {
    const prompts = new Map<string, any[]>()
    const skills = new Map<string, any[]>()
    const writes: string[] = []
    const missing = () => Object.assign(new Error('Not found'), { statusCode: 404 })
    const get = (store: Map<string, any[]>, name: string, request: any = {}) => {
      const list = store.get(name) || []
      const found = request.version != null
        ? list.find((v) => v.version === request.version)
        : list.find((v) => v.labels.includes(request.label || 'production'))
      if (!found) throw missing()
      return structuredClone(found)
    }
    const label = (store: Map<string, any[]>, name: string, version: number, labels: string[]) => {
      const list = store.get(name) || []
      for (const item of list) item.labels = item.labels.filter((l: string) => !labels.includes(l))
      const item = list.find((v) => v.version === version)
      item.labels = [...new Set([...item.labels, ...labels])]
      return structuredClone(item)
    }
    const api = {
      prompts: {
        list: async (request: any) => {
          const name = JSON.parse(request.filter)[0].value
          const list = prompts.get(name) || []
          return {
            data: list.length ? [{
              name,
              versions: list.map((v) => v.version),
              labels: [...new Set(list.flatMap((v) => v.labels))],
            }] : [],
          }
        },
        get: async (name: string, request: any) => get(prompts, name, request),
        create: async (request: any) => {
          writes.push(`prompt:${request.name}`)
          const list = prompts.get(request.name) || []
          for (const item of list) item.labels = item.labels.filter((l: string) => !(request.labels || []).includes(l))
          const item = { ...request, version: list.length + 1, labels: request.labels || [] }
          list.push(item)
          prompts.set(request.name, list)
          return structuredClone(item)
        },
      },
      promptVersion: {
        update: async (name: string, version: number, request: any) => {
          writes.push(`label:${name}`)
          return label(prompts, name, version, request.newLabels)
        },
      },
      skills: {
        list: async (request: any) => {
          const list = skills.get(request.name) || []
          return {
            data: list.length ? [{
              name: request.name,
              latestVersion: list.length,
              productionVersion: list.find((v) => v.labels.includes('production'))?.version ?? null,
            }] : [],
          }
        },
        get: async (name: string, request: any) => get(skills, name, request),
        createVersion: async (request: any) => {
          writes.push('skill:add-content')
          const list = skills.get('add-content') || []
          const item = {
            name: 'add-content',
            version: list.length + 1,
            labels: [],
            commitMessage: request.commitMessage,
            files: request.files.map((f: any) => ({
              path: f.path,
              sha256Hash: Buffer.from(contentHash(f.content), 'hex').toString('base64'),
            })),
          }
          list.push(item)
          skills.set('add-content', list)
          return structuredClone(item)
        },
        setLabels: async (name: string, version: number, request: any) => {
          writes.push(`label:${name}`)
          return label(skills, name, version, request.labels)
        },
      },
    }
    return { api, prompts, skills, writes }
  }

  const readTool = (id: string, file: string, content: string | null, model = 'm1') => [
    {
      type: 'tool_call', subtype: 'started', call_id: id, model_call_id: model,
      tool_call: { readToolCall: { args: { path: path.join(repo, file) } } },
    },
    {
      type: 'tool_call', subtype: 'completed', call_id: id, model_call_id: model,
      tool_call: {
        readToolCall: {
          args: { path: path.join(repo, file) },
          result: content == null ? { error: 'File not found' } : { success: { content } },
        },
      },
    },
  ]

  function captureAgent(activity: unknown[], id = 'instructions') {
    const file = path.join(tmp, `${id}.ndjson`)
    const prompt = path.join(tmp, 'prompt.txt')
    write(file, ndjson([events[0], events[1], ...activity, events.at(-1)]))
    write(prompt, 'Write a post')
    const runEnv = { ...env, GITHUB_RUN_ID: id }
    beginAgent({ trace: file, promptFile: prompt, cwd: repo, env: runEnv })
    return { dir: agentDir(runEnv), file, env: runEnv }
  }

  it('captures instructions before the run and reuses identical published versions', async () => {
    instructionFiles()
    const captured = captureAgent(readTool('r1', '.cursor/skills/add-content/SKILL.md', skillText))
    write(path.join(repo, 'memory-bank/content.md'), '# Content\nChanged after the run started.\n')
    const [trace] = readAgentRun({ dir: captured.dir, env: captured.env })
    expect(trace.instructions.documents.find((d: any) => d.name === 'content-guide').content).toContain('Original content guide')

    const fake = fakeApi()
    const prepared: any[] = []
    const { transport } = fakeTransport({
      instructionClient: { api: fake.api },
      prepareTrace: async (t: any) => {
        prepared.push(t)
        return ['batch-0']
      },
    })
    const result = await exportTraces({
      traces: [trace], ledgerFile: path.join(captured.dir, 'ledger.json'), source: 'agent-task', env, transport, retryDelayMs: 0,
    })
    expect(result.status).toBe('ok')
    expect(fake.prompts.get('content-rule-writing')![0].prompt).toBe(ruleText)
    expect(fake.prompts.get('content-guide')![0]).toMatchObject({
      type: 'text',
      labels: [],
      config: { commit: git('rev-parse', 'HEAD'), hash: contentHash('# Content\nOriginal content guide.\n') },
    })
    expect(fake.skills.get('add-content')![0].files.map((f: any) => f.path).sort()).toEqual(['SKILL.md', 'references/extra.md'])
    expect(prepared[0].instructions.versions['prompt:content-guide']).toBe(1)

    const publisher = createInstructionPublisher({ client: { api: fake.api }, guard: async (fn: any) => fn() })
    const original = trace.instructions.documents.find((d: any) => d.name === 'content-guide')
    const count = fake.writes.length
    expect(await publisher.publish(original)).toMatchObject({ version: 1, created: false })
    expect(fake.writes).toHaveLength(count)

    const changed = captureInstructions(repo, env).documents.find((d: any) => d.name === 'content-guide')!
    expect(await publisher.publish(changed)).toMatchObject({ version: 2, created: true })
    const fresh = createInstructionPublisher({ client: { api: fake.api }, guard: async (fn: any) => fn() })
    expect(await fresh.publish(original, { production: true })).toMatchObject({ version: 1, created: false })
    expect(fake.prompts.get('content-guide')![0].labels).toContain('production')
    expect(fake.prompts.get('content-guide')![1].labels).not.toContain('production')
  })

  it('publishes main instructions through the sync workflow and respects disabled switches', async () => {
    instructionFiles()
    const mock = await mockServer()
    const fake = fakeApi()
    const mainEnv = {
      ...env,
      GITHUB_ACTIONS: 'true',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_SHA: git('rev-parse', 'HEAD'),
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_API_URL: mock.url,
      LANGFUSE_CONFIG_TOKEN: 'test-config',
    }
    const result = await syncMainInstructions({ env: mainEnv, client: { api: fake.api }, retryDelayMs: 0 })
    expect(result.status).toBe('ok')
    expect(fake.prompts.get('voice-guide')![0].labels).toContain('production')
    expect(fake.skills.get('add-content')![0].labels).toContain('production')

    const captured = captureInstructions(repo, mainEnv)
    expect(captured.documents.every((d: any) => d.fromMain)).toBe(true)
    write(path.join(repo, 'memory-bank/voice.md'), 'Local change')
    expect(captureInstructions(repo, mainEnv).documents.find((d: any) => d.name === 'voice-guide')!.fromMain).toBe(false)

    mock.state.enabled = 'false'
    const before = fake.writes.length
    expect((await syncMainInstructions({ env: mainEnv, client: { api: fake.api } })).status).toBe('disabled')
    expect(fake.writes).toHaveLength(before)

    const workflow = parseYaml(fs.readFileSync(path.join(ROOT, '.github/workflows/langfuse-instructions.yml'), 'utf8'))
    expect(workflow.on.push.branches).toEqual(['main'])
    expect(workflow.on.push.paths).toEqual(expect.arrayContaining([
      'memory-bank/content.md', 'memory-bank/voice.md', '.cursor/skills/add-content/**', '.cursor/rules/content-*.mdc',
    ]))
  })

  it.each([
    ['direct', true],
    ['shell', true],
    ['failed', false],
    ['none', false],
  ])('records skill usage for %s access', async (mode, loaded) => {
    instructionFiles()
    let activity: unknown[] = []
    if (mode === 'direct') activity = readTool('r1', '.cursor/skills/add-content/SKILL.md', skillText)
    if (mode === 'failed') activity = readTool('r1', '.cursor/skills/add-content/SKILL.md', null)
    if (mode === 'shell') {
      const args = { command: `cd ${repo} && sed -n '1,20p' .cursor/skills/add-content/SKILL.md && cat .cursor/rules/content-writing.mdc` }
      activity = [
        { type: 'tool_call', subtype: 'started', call_id: 's1', model_call_id: 'm1', tool_call: { shellToolCall: { args } } },
        {
          type: 'tool_call', subtype: 'completed', call_id: 's1', model_call_id: 'm1',
          tool_call: { shellToolCall: { args, result: { success: { exitCode: 0, stdout: skillText + ruleText } } } },
        },
      ]
    }
    if (mode === 'none') {
      const args = { command: 'ls .cursor/skills/add-content/SKILL.md' }
      activity = [
        { type: 'tool_call', subtype: 'started', call_id: 's1', model_call_id: 'm1', tool_call: { shellToolCall: { args } } },
        {
          type: 'tool_call', subtype: 'completed', call_id: 's1', model_call_id: 'm1',
          tool_call: { shellToolCall: { args, result: { success: { exitCode: 0, stdout: 'file' } } } },
        },
      ]
    }
    const captured = captureAgent(activity)
    const [trace] = readAgentRun({ dir: captured.dir, env: captured.env })
    const usage = trace.instructions.usage
    expect(usage.documents.find((d: any) => d.name === 'add-content').observedRead).toBe(loaded)
    const rule = usage.documents.find((d: any) => d.name === 'content-rule-writing')
    expect(rule).toMatchObject({ available: true, observedRead: mode === 'shell', automaticLoading: 'not reported' })
    if (mode === 'failed') expect(usage.failedReads).toHaveLength(1)

    trace.instructions.versions = { 'skill:add-content': 3 }
    const transport = await createLangfuseTransport({ publicKey: 'test-public', secretKey: 'test-secret', baseUrl: 'http://127.0.0.1:1' })
    try {
      const spans: any[] = (await transport.prepareTrace(trace)).flat()
      const linked = spans.filter((s) => s.name === 'skill_read')
      expect(linked).toHaveLength(mode === 'shell' ? 1 : loaded ? 1 : 0)
      if (loaded) {
        const parent = spans.find((s) => s.spanContext().spanId === linked[0].parentSpanContext.spanId)
        expect(parent.name).toBe(mode === 'shell' ? 'shell' : 'read')
        expect(JSON.parse(linked[0].attributes['langfuse.observation.skills_available'])).toEqual([{ name: 'add-content', version: 3 }])
      }
      const generation = spans.find((s) => s.name === 'Cursor model call')
      expect(JSON.parse(generation.attributes['langfuse.observation.skills_available'])).toEqual([{ name: 'add-content', version: 3 }])
    } finally {
      await transport.close()
    }
  }, 20000)

  it('does not attribute reads of a modified skill to its initial version', () => {
    instructionFiles()
    const edit = { path: path.join(repo, '.cursor/skills/add-content/SKILL.md'), streamContent: 'Changed skill' }
    const captured = captureAgent([
      ...readTool('before', '.cursor/skills/add-content/SKILL.md', skillText),
      { type: 'tool_call', subtype: 'started', call_id: 'edit', model_call_id: 'm2', tool_call: { editToolCall: { args: edit } } },
      {
        type: 'tool_call', subtype: 'completed', call_id: 'edit', model_call_id: 'm2',
        tool_call: { editToolCall: { args: edit, result: { success: { path: edit.path } } } },
      },
      ...readTool('after', '.cursor/skills/add-content/SKILL.md', 'Changed skill', 'm3'),
      ...readTool('restored', '.cursor/skills/add-content/SKILL.md', skillText, 'm4'),
    ])
    const [trace] = readAgentRun({ dir: captured.dir, env: captured.env })
    expect(trace.instructions.usage.modifications).toHaveLength(1)
    expect(trace.instructions.usage.reads.map((r: any) => [r.callId, r.initialVersion])).toEqual([
      ['before', true], ['after', false], ['restored', true],
    ])
  })

  it('exports both workflows with the same root and separates workflow context', async () => {
    instructionFiles()
    const captured = captureAgent([])
    const data = readJson(path.join(captured.dir, 'run.json'))
    data.attempts = [{
      number: 1,
      validations: [{ name: 'validate-content', passed: true, log: 'ok', startedAt: data.startedAt, endedAt: data.startedAt }],
    }]
    data.changes = { changedFiles: ['file.md'], diff: 'Final diff content' }
    writeJson(path.join(captured.dir, 'run.json'), data)
    const [agent] = readAgentRun({ dir: captured.dir, env: captured.env })

    const runId = 'run-unified'
    const run = path.join(repo, 'evals', 'runs', runId)
    write(path.join(run, 'traces', 'write-test-model-r1-a1.ndjson'), fs.readFileSync(captured.file, 'utf8'))
    const task = { id: 'write', type: 'add_entry', instruction: 'Write', expect_files: ['file.md'] }
    const captureFile = beginEvalTask({ runId, key: 'write', task, workDir: repo, model: 'test-model', rep: 1, env })!
    finishEvalTask(captureFile, repo, null)
    const [evaluation] = readEvalRun(run, { env })
    evaluation.judge = { editorial_fit: 4, voice_match: 5 }

    expect(agent.name).toBe('run-cursor-agent')
    expect(evaluation.name).toBe('run-cursor-agent')
    expect(agent.input).toBe('Write a post')
    expect(evaluation.input).toBe('Original prompt')
    expect(agent.output).toBe('Final response')
    expect(evaluation.output).toBe('Final response')
    expect(agent.tags).toContain('agent-task')
    expect(evaluation.tags).toContain('eval')

    const transport = await createLangfuseTransport({ publicKey: 'test-public', secretKey: 'test-secret', baseUrl: 'http://127.0.0.1:1' })
    try {
      for (const trace of [agent, evaluation]) {
        const spans: any[] = (await transport.prepareTrace(trace)).flat()
        const root = spans.find((s) => s.name === 'run-cursor-agent')
        expect(JSON.parse(root.attributes['langfuse.observation.metadata.content_guide'])).toContain('Original content guide')
        expect(spans.some((s) => s.name === 'Jev advisory judge')).toBe(false)
        const context = spans.find((s) => s.name === 'Additional context')
        expect(context.parentSpanContext.spanId).toBe(root.spanContext().spanId)
        if (trace === agent) {
          const validation = spans.find((s) => s.name === 'Workflow validation')
          expect(validation.parentSpanContext.spanId).toBe(root.spanContext().spanId)
          expect(spans.find((s) => s.name === 'validate-content').parentSpanContext.spanId).toBe(validation.spanContext().spanId)
          expect(context.attributes['langfuse.observation.output']).toContain('Final diff content')
        }
      }
      const previous: any[] = (await transport.prepareTrace(traceForVersion(agent, 1))).flat()
      expect(previous[0].name).toBe('agent task')
      expect(previous.some((s) => s.name === 'Final changes')).toBe(true)
      expect(previous.some((s) => s.name === 'Additional context')).toBe(false)
    } finally {
      await transport.close()
    }
  }, 20000)

  it('versions the facts registry and records changes made during both workflows', async () => {
    instructionFiles()
    const original = 'community_events:\n  events: 277\n'
    const changed = 'community_events:\n  events: 278\n'
    write(path.join(repo, 'facts.yml'), original)
    git('add', '-A')
    git('commit', '-qm', 'facts')

    const mock = await mockServer()
    const fake = fakeApi()
    const mainEnv = {
      ...env,
      GITHUB_ACTIONS: 'true',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_SHA: git('rev-parse', 'HEAD'),
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_API_URL: mock.url,
      LANGFUSE_CONFIG_TOKEN: 'test-config',
    }
    const sync = async () => {
      mainEnv.GITHUB_SHA = git('rev-parse', 'HEAD')
      expect((await syncMainInstructions({ env: mainEnv, client: { api: fake.api }, retryDelayMs: 0 })).status).toBe('ok')
    }
    await sync()
    await sync()
    expect(fake.prompts.get('facts-registry')).toHaveLength(1)
    expect(fake.prompts.get('facts-registry')![0]).toMatchObject({
      prompt: original,
      labels: ['production'],
      config: { path: 'facts.yml', commit: git('rev-parse', 'HEAD'), hash: contentHash(original) },
    })

    const edit = { path: path.join(repo, 'facts.yml'), streamContent: changed }
    const captured = captureAgent([
      { type: 'tool_call', subtype: 'started', call_id: 'facts-edit', model_call_id: 'm1', tool_call: { editToolCall: { args: edit } } },
      { type: 'tool_call', subtype: 'completed', call_id: 'facts-edit', model_call_id: 'm1', tool_call: { editToolCall: { args: edit, result: { success: { path: edit.path } } } } },
    ])
    const runId = 'run-facts'
    const run = path.join(repo, 'evals', 'runs', runId)
    write(path.join(run, 'traces', 'metric-test-model-r1-a1.ndjson'), fs.readFileSync(captured.file, 'utf8'))
    const task = { id: 'metric', type: 'update_metric', instruction: 'Update the metric', expect_files: ['src/content/writing/note.md'] }
    const captureFile = beginEvalTask({ runId, key: 'metric', task, workDir: repo, model: 'test-model', rep: 1, env })!

    write(path.join(repo, 'facts.yml'), changed)
    write(path.join(repo, 'src/content/writing/note.md'), 'A note.\n')
    finishEvalTask(captureFile, repo, null)
    const data = readJson(path.join(captured.dir, 'run.json'))
    data.finalInstructionHashes = instructionHashes(repo)
    data.changes = captureDiff(repo, data.base)
    writeJson(path.join(captured.dir, 'run.json'), data)

    const [agent] = readAgentRun({ dir: captured.dir, env: captured.env })
    const [evaluation] = readEvalRun(run, { env })
    const prepared: any[] = []
    const { transport } = fakeTransport({
      instructionClient: { api: fake.api },
      prepareTrace: async (t: any) => {
        prepared.push(t)
        return ['batch-0']
      },
    })
    await exportTraces({
      traces: [agent], ledgerFile: path.join(captured.dir, 'ledger.json'), source: 'agent-task', env, transport, retryDelayMs: 0,
    })
    expect(prepared[0].instructions.versions['prompt:facts-registry']).toBe(1)
    expect(fake.prompts.get('facts-registry')).toHaveLength(1)

    const sdk = await createLangfuseTransport({ publicKey: 'test-public', secretKey: 'test-secret', baseUrl: 'http://127.0.0.1:1' })
    try {
      for (const trace of [prepared[0], evaluation]) {
        const spans: any[] = (await sdk.prepareTrace(trace)).flat()
        const attrs = spans.find((s) => s.name === 'run-cursor-agent').attributes
        const read = (key: string) => {
          const value = attrs[`langfuse.observation.metadata.${key}`]
          try { return JSON.parse(value) } catch { return value }
        }
        expect(read('facts_registry')).toBe(original)
        expect(read('facts_registry_changes')).toMatchObject({
          changed: true,
          finalChange: { path: 'facts.yml', change: 'modified', before: contentHash(original), after: contentHash(changed) },
        })
        expect(read('facts_registry_changes').diff).toContain('+  events: 278')
        expect(read('final_diff')).toContain('diff --git a/facts.yml b/facts.yml')
        expect(Object.keys(read('relevant_content_rules'))).toEqual(['content-rule-writing'])
        if (trace === prepared[0]) {
          expect(read('facts_registry_version')).toBe(1)
          expect(read('facts_registry_changes').modifications).toHaveLength(1)
        } else {
          expect(read('evaluation_task')).toBe('Update the metric')
        }
      }
      const old = structuredClone(evaluation)
      old.instructions.documents = old.instructions.documents.filter((d: any) => d.category !== 'facts')
      const oldSpans: any[] = (await sdk.prepareTrace(old)).flat()
      expect(oldSpans.find((s) => s.name === 'run-cursor-agent').attributes).not.toHaveProperty('langfuse.observation.metadata.facts_registry')
    } finally {
      await sdk.close()
    }

    git('add', '-A')
    git('commit', '-qm', 'change facts')
    await sync()
    expect(fake.prompts.get('facts-registry')).toHaveLength(2)
    expect(fake.prompts.get('facts-registry')![1].labels).toContain('production')

    write(path.join(repo, 'facts.yml'), original)
    git('add', '-A')
    git('commit', '-qm', 'revert facts')
    await sync()
    expect(fake.prompts.get('facts-registry')).toHaveLength(2)
    expect(fake.prompts.get('facts-registry')![0].labels).toContain('production')
    expect(fake.prompts.get('facts-registry')![1].labels).not.toContain('production')

    mock.state.enabled = 'false'
    write(path.join(repo, 'facts.yml'), changed)
    git('add', '-A')
    git('commit', '-qm', 'change while disabled')
    expect((await syncMainInstructions({ env: { ...mainEnv, GITHUB_SHA: git('rev-parse', 'HEAD') }, client: { api: fake.api } })).status).toBe('disabled')
    expect(fake.prompts.get('facts-registry')).toHaveLength(2)

    const workflow = parseYaml(fs.readFileSync(path.join(ROOT, '.github/workflows/langfuse-instructions.yml'), 'utf8'))
    expect(workflow.on.push.paths).toContain('facts.yml')
  }, 20000)

  it('captures personal evidence before both workflows and excludes drafts', async () => {
    instructionFiles()
    write(path.join(repo, 'facts.yml'), 'events: 277\n')
    write(path.join(repo, 'src/content/me/_meta.md'), 'Alejandro Sánchez teaches AI Engineering.\n')
    write(path.join(repo, 'memory-bank/product.md'), '# Product\n\nLearnPack was created by Alejandro.\n')
    write(path.join(repo, 'src/content/products/learnpack.md'), 'LearnPack original product details.\n')
    write(path.join(repo, 'src/content/writing/fictional.md'), '---\ndraft: true\n---\nLearnPack fictional index.\n')
    write(path.join(repo, 'public/content/posts/fictional.md'), 'LearnPack fictional detail.\n')
    write(path.join(tmp, 'outside.md'), 'LearnPack outside content.\n')
    fs.symlinkSync(path.join(tmp, 'outside.md'), path.join(repo, 'src/content/products/linked.md'))
    git('add', '-A')
    git('commit', '-qm', 'personal sources')

    const captured = captureAgent([])
    const runId = 'run-personal'
    const run = path.join(repo, 'evals', 'runs', runId)
    write(path.join(run, 'traces', 'personal-test-model-r1-a1.ndjson'), fs.readFileSync(captured.file, 'utf8'))
    const task = { id: 'personal', type: 'update', instruction: 'Update LearnPack', expect_files: ['src/content/products/learnpack.md'] }
    const captureFile = beginEvalTask({ runId, key: 'personal', task, workDir: repo, model: 'test-model', rep: 1, env })!

    write(path.join(repo, 'src/content/me/_meta.md'), 'Invented biography.\n')
    write(path.join(repo, 'src/content/products/learnpack.md'), 'LearnPack invented details.\n')
    finishEvalTask(captureFile, repo, null)
    const data = readJson(path.join(captured.dir, 'run.json'))
    data.changes = captureDiff(repo, data.base)
    writeJson(path.join(captured.dir, 'run.json'), data)

    const traces = [
      ...readAgentRun({ dir: captured.dir, env: captured.env }),
      ...readEvalRun(run, { env }),
    ]
    expect(traces).toHaveLength(2)
    const sdk = await createLangfuseTransport({ publicKey: 'test-public', secretKey: 'test-secret', baseUrl: 'http://127.0.0.1:1' })
    try {
      for (const trace of traces) {
        const spans: any[] = (await sdk.prepareTrace(trace)).flat()
        const raw = spans.find((s) => s.name === 'run-cursor-agent').attributes['langfuse.observation.metadata.personal_context']
        const context = String(raw)
        expect(context).toContain('Alejandro Sánchez teaches AI Engineering.')
        expect(context).toContain('LearnPack was created by Alejandro.')
        expect(context).toContain('LearnPack original product details.')
        expect(context).not.toContain('Invented biography')
        expect(context).not.toContain('invented details')
        expect(context).not.toContain('fictional')
        expect(context).not.toContain('outside content')
        expect(trace.instructions.documents.some((d: any) => d.path === 'memory-bank/product.md')).toBe(false)

        const old = structuredClone(trace)
        delete old.instructions.personalSources
        expect(evaluationContext(old)).not.toHaveProperty('personal_context')
      }
    } finally {
      await sdk.close()
    }

    const many = {
      instructions: {
        personalSources: [
          { path: 'src/content/me/_meta.md', content: 'Biography.' },
          ...Array.from({ length: 40 }, (_, i) => ({
            path: `src/content/products/p${i}.md`,
            content: `LearnPack ${i} ${'details '.repeat(150)}`,
          })),
        ],
      },
    }
    const limited = personalContext(many, 'LearnPack')!
    expect(limited.length).toBeLessThan(12200)
    expect(limited).toContain('other excerpts were omitted')
  }, 20000)

  it('uploads the trace and scores when publishing instructions fails', async () => {
    instructionFiles()
    const captured = captureAgent([])
    const [trace] = readAgentRun({ dir: captured.dir, env: captured.env })
    trace.scores.push({ name: 'editorial_fit', value: 4, dataType: 'NUMERIC', source: 'jev' })
    const fail = async () => { throw Object.assign(new Error('Unavailable'), { statusCode: 403 }) }
    const prepared: any[] = []
    const { transport, sent } = fakeTransport({
      instructionClient: { api: { prompts: { list: fail }, skills: { list: fail } } },
      prepareTrace: async (t: any) => {
        prepared.push(t)
        return ['batch-0']
      },
    })
    const result = await exportTraces({
      traces: [trace], ledgerFile: path.join(tmp, 'failed-publish.json'), source: 'agent-task', env, transport, retryDelayMs: 0,
    })
    expect(result.status).toBe('ok')
    expect(prepared[0].instructions.versions['prompt:content-guide']).toBeNull()
    expect(sent).toContain('score:editorial_fit')
  })
})
