import fs from 'node:fs'
import path from 'node:path'
import { parse as parseYaml } from 'yaml'
import { hash, readJson, safeName, traceIdFor, workspaceRoot } from './common.mjs'
import { evalDir } from './capture.mjs'
import { buildTimeline, parseTimelineRecords, splitAgentTimeline } from './timeline.mjs'
import { analyzeInstructions } from './instruction-usage.mjs'

function withTimeline(attempt, records, captured = {}) {
  return {
    ...attempt,
    timeline: buildTimeline(records, attempt),
    timelineEventCount: records.length,
    ...(captured.instructionHashes ? { instructionHashes: captured.instructionHashes } : {}),
    ...(captured.finalInstructionHashes ? { finalInstructionHashes: captured.finalInstructionHashes } : {}),
  }
}

function unifyTrace(trace, captured) {
  const snapshot = captured.instructions || null
  return {
    ...trace,
    timelineVersion: 2,
    name: 'run-cursor-agent',
    input:
      trace.source === 'agent-task'
        ? trace.input ?? trace.attempts[0]?.input ?? null
        : trace.attempts[0]?.input ?? trace.input?.prompt ?? trace.input?.instruction ?? null,
    output: trace.attempts.at(-1)?.output ?? null,
    originalRoot: { name: trace.name, input: trace.input, output: trace.output },
    instructions: snapshot
      ? {
          ...snapshot,
          usage: analyzeInstructions(snapshot, trace.attempts, {
            finalHashes: captured.finalInstructionHashes || null,
            changes: trace.changes,
          }),
        }
      : null,
  }
}

export function modelSlug(model) {
  return String(model || 'default')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'default'
}

export function parseNdjson(text) {
  const events = []
  for (const line of String(text || '').split('\n')) {
    if (!line.trim()) continue
    try {
      const value = JSON.parse(line)
      if (value && typeof value === 'object' && !Array.isArray(value)) events.push(value)
    } catch {
      // The runners can interleave plain-text stderr with JSON events.
    }
  }
  return events
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

function ms(value) {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  const n = Number(value)
  if (Number.isFinite(n) && n > 0) return n
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function iso(value) {
  return new Date(value).toISOString()
}

function messageText(message) {
  if (!message) return null
  if (typeof message === 'string') return message
  if (Array.isArray(message.content)) {
    return message.content
      .map((part) => (typeof part === 'string' ? part : part?.text ?? JSON.stringify(part)))
      .join('')
  }
  return JSON.stringify(message)
}

export function parseAttempt(events, captured = {}, number = 1, fallbackTime = Date.now()) {
  const init = events.find((e) => e.type === 'system' && e.subtype === 'init')
  const user = events.find((e) => e.type === 'user')
  const result = [...events].reverse().find((e) => e.type === 'result')
  const endMarker = events.find((e) => e.type === 'harness' && e.event === 'attempt_end')
  const gate = [...events].reverse().find(
    (e) => e.type === 'harness' && (e.event === 'gates_passed' || e.event === 'gate_failed'),
  )

  const tools = new Map()
  const thinking = []
  const assistant = []
  let currentThinking = null

  for (const e of events) {
    const time = ms(e.timestamp_ms)
    if (e.type === 'tool_call') {
      const entry = Object.entries(e.tool_call || {}).find(([name]) => name.endsWith('ToolCall'))
      if (!entry) continue
      const [name, call] = entry
      const id = e.call_id || `${name}-${tools.size}`
      const tool = tools.get(id) || {
        id,
        name: name.replace(/ToolCall$/, ''),
        input: null,
        output: null,
        startedAt: null,
        endedAt: null,
        completed: false,
      }
      if (e.subtype === 'started') {
        tool.startedAt = ms(e.tool_call.startedAtMs) || time
        tool.input = call?.args ?? null
      } else if (e.subtype === 'completed') {
        tool.startedAt ||= ms(e.tool_call.startedAtMs) || time
        tool.endedAt = ms(e.tool_call.completedAtMs) || time
        tool.input ??= call?.args ?? null
        tool.output = call?.result ?? null
        tool.completed = true
      }
      tools.set(id, tool)
    } else if (e.type === 'thinking') {
      if (e.subtype === 'delta') {
        if (!currentThinking) {
          currentThinking = { text: '', startedAt: time, endedAt: time }
          thinking.push(currentThinking)
        }
        currentThinking.text += e.text || ''
        currentThinking.endedAt = time || currentThinking.endedAt
      } else if (e.subtype === 'completed' && currentThinking) {
        currentThinking.endedAt = time || currentThinking.endedAt
        currentThinking = null
      }
    } else if (e.type === 'assistant') {
      assistant.push({ text: messageText(e.message), timestamp: time })
    }
  }

  const times = []
  for (const e of events) {
    const t = ms(e.timestamp_ms)
    if (t) times.push(t)
  }
  for (const t of tools.values()) {
    if (t.startedAt) times.push(t.startedAt)
    if (t.endedAt) times.push(t.endedAt)
  }

  let inferredEnd = times.length ? Math.max(...times) : fallbackTime
  let inferredStart = times.length ? Math.min(...times) : fallbackTime
  if (result?.duration_ms) inferredStart = Math.min(inferredStart, inferredEnd - result.duration_ms)

  const start = ms(captured.startedAt) || inferredStart
  const end = Math.max(start, ms(captured.endedAt) || inferredEnd)

  const exitCode = captured.exitCode ?? endMarker?.exit ?? null
  let status = 'incomplete'
  if (result?.is_error || (exitCode != null && exitCode !== 0)) status = 'failed'
  else if (result) status = 'completed'

  const validations = (captured.validations || []).map((v) => ({ ...v }))
  if (!validations.length && gate) {
    validations.push({
      name: 'validate-content',
      passed: gate.event === 'gates_passed',
      startedAt: iso(end),
      endedAt: iso(end),
      log: null,
    })
  }

  let validation = 'unknown'
  if (validations.some((v) => v.passed === false)) validation = 'failed'
  else if (validations.length && validations.every((v) => v.passed === true)) validation = 'passed'

  return {
    number,
    model: init?.model || captured.model || null,
    sessionId: init?.session_id || result?.session_id || null,
    input: captured.prompt ?? messageText(user?.message),
    output: result?.result ?? (assistant.length ? assistant.at(-1).text : null),
    startedAt: iso(start),
    endedAt: iso(end),
    timingEstimated: !captured.startedAt || !captured.endedAt,
    status,
    exitCode,
    durationMs: result?.duration_ms ?? null,
    tools: [...tools.values()].map((t) => ({
      ...t,
      startedAt: iso(t.startedAt || start),
      endedAt: iso(Math.max(t.startedAt || start, t.endedAt || end)),
    })),
    thinking: thinking.map((t) => ({
      text: t.text,
      startedAt: iso(t.startedAt || start),
      endedAt: iso(Math.max(t.startedAt || start, t.endedAt || t.startedAt || start)),
    })),
    assistant,
    usage: result?.usage || null,
    validation,
    validations,
  }
}

export function splitAgentEvents(events) {
  const groups = []
  let current = null
  for (const e of events) {
    const startsNew =
      (e.type === 'system' && e.subtype === 'init') ||
      (e.type === 'user' && current?.closed)
    if (!current || (current.closed && e.type !== 'harness') || (startsNew && current.events.some((x) => x.type === 'system' && x.subtype === 'init'))) {
      if (current && current.events.length === 0) {
        // Reuse an empty group.
      } else {
        current = { events: [], closed: false }
        groups.push(current)
      }
    }
    current.events.push(e)
    if (e.type === 'harness' && e.event === 'attempt_end') current.closed = true
  }
  return groups.map((g) => g.events)
}

function addScore(scores, name, value, source, extra = {}) {
  if (typeof value === 'boolean') value = value ? 1 : 0
  if (typeof value !== 'number' || !Number.isFinite(value)) return
  scores.push({ name, value, dataType: 'NUMERIC', source, ...extra })
}

function listFiles(dir) {
  try {
    return fs.readdirSync(dir)
  } catch {
    return []
  }
}

function bounds(attempts, captured = {}) {
  const starts = attempts.map((a) => ms(a.startedAt)).filter(Boolean)
  const ends = attempts.map((a) => ms(a.endedAt)).filter(Boolean)
  for (const a of attempts) {
    for (const v of a.validations || []) {
      const t = ms(v.endedAt)
      if (t) ends.push(t)
    }
    for (const t of a.tools || []) {
      const s = ms(t.startedAt)
      const e = ms(t.endedAt)
      if (s) starts.push(s)
      if (e) ends.push(e)
    }
  }
  const fallback = Date.now()
  const start = ms(captured.startedAt) || (starts.length ? Math.min(...starts) : fallback)
  const end = ms(captured.endedAt) || (ends.length ? Math.max(...ends) : start)
  return {
    startedAt: iso(Math.min(start, ...starts)),
    endedAt: iso(Math.max(start, end, ...ends)),
  }
}

function loadTaskDefinitions(root) {
  const dir = path.join(root, 'evals', 'tasks')
  const out = new Map()
  for (const file of listFiles(dir)) {
    if (!file.endsWith('.yml')) continue
    try {
      const task = parseYaml(fs.readFileSync(path.join(dir, file), 'utf8'))
      if (task?.id) out.set(task.id, task)
    } catch {
      // Ignore unreadable task definitions during export.
    }
  }
  return out
}

/** @returns {import('./capture.mjs').AgentTraceExport[]} */
export function readEvalRun(runDir, { env = process.env, dataDir = null } = {}) {
  const absolute = path.resolve(runDir)
  const runId = path.basename(absolute)
  const sideDir = dataDir || evalDir(runId, env)
  const run = readJson(path.join(sideDir, 'run.json'), {})
  const report = readJson(path.join(absolute, 'report.json'))
  const meta = readJson(path.join(absolute, 'run-meta.json'), {})

  const scores = new Map()
  const keyOf = (s) => `${modelSlug(s.model)}|${s.task_id}|${s.rep || 1}`
  for (const s of report?.tasks || parseNdjson(readText(path.join(absolute, 'scores.ndjson')))) {
    scores.set(keyOf(s), s)
  }

  const captured = new Map()
  for (const file of listFiles(path.join(sideDir, 'tasks'))) {
    if (!file.endsWith('.json')) continue
    const data = readJson(path.join(sideDir, 'tasks', file))
    if (!data?.task) continue
    captured.set(`${modelSlug(data.model)}|${data.task.id}|${data.rep || 1}`, data)
  }

  const definitions = loadTaskDefinitions(workspaceRoot(env))
  const traceDir = path.join(absolute, 'traces')
  const traceFiles = listFiles(traceDir).filter((f) => f.endsWith('.ndjson'))

  // Recover interrupted tasks from trace filenames when no score or sidecar exists.
  for (const file of traceFiles) {
    const match = file.match(/^(.*)-r(\d+)-a(\d+)\.ndjson$/)
    if (!match) continue
    const known = [...scores.keys(), ...captured.keys()].some((key) => {
      const [model, task, rep] = key.split('|')
      return file === `${task}-${model}-r${rep}-a${match[3]}.ndjson`
    })
    if (known) continue
    const taskId = [...definitions.keys()]
      .sort((a, b) => b.length - a.length)
      .find((id) => match[1].startsWith(`${id}-`))
    if (!taskId) continue
    const model = match[1].slice(taskId.length + 1)
    captured.set(`${model}|${taskId}|${Number(match[2])}`, {
      task: definitions.get(taskId),
      model,
      rep: Number(match[2]),
      attempts: [],
    })
  }

  const output = []
  for (const key of new Set([...scores.keys(), ...captured.keys()])) {
    const score = scores.get(key)
    const side = captured.get(key) || {}
    if (score?.dry_run) continue
    const [model, taskId, repText] = key.split('|')
    const rep = Number(repText)
    const attempts = []
    const prefix = `${taskId}-${model}-r${rep}-a`
    const numbers = new Set((side.attempts || []).map((a) => a.number))
    for (const file of traceFiles) {
      if (!file.startsWith(prefix)) continue
      const suffix = file.slice(prefix.length)
      if (/^\d+\.ndjson$/.test(suffix)) numbers.add(Number(suffix.replace('.ndjson', '')))
    }
    for (const n of [...numbers].sort((a, b) => a - b)) {
      const file = path.join(traceDir, `${prefix}${n}.ndjson`)
      const cap = (side.attempts || []).find((a) => a.number === n) || {}
      let fallback = ms(side.startedAt) || Date.now()
      try {
        fallback = fs.statSync(file).mtimeMs
      } catch {
        // The attempt may have been interrupted before its trace was written.
      }
      const text = readText(file)
      const attempt = parseAttempt(parseNdjson(text), { model: score?.model || side.model, ...cap }, n, fallback)
      attempts.push(withTimeline(attempt, parseTimelineRecords(text), cap))
    }
    if (!attempts.length) continue

    const task = side.task || definitions.get(taskId) || { id: taskId, type: score?.type }
    const exportedScores = []
    if (score) {
      addScore(exportedScores, 'solved', score.solved, 'gates')
      addScore(exportedScores, 'gates_passed', score.gates_passed, 'gates')
      addScore(exportedScores, 'fabricated_facts', score.fabricated_facts, 'gates')
      for (const [name, value] of Object.entries(score.gates || {})) {
        addScore(exportedScores, `gate_${name}`, value, 'gates')
      }
      if (score.judge && !score.judge.skipped) {
        addScore(exportedScores, 'editorial_fit', score.judge.editorial_fit, 'jev', { advisory: true })
        addScore(exportedScores, 'voice_match', score.judge.voice_match, 'jev', { advisory: true })
      }
    }

    const id = `eval:${runId}:${taskId}:${score?.model || side.model || model}:${rep}`
    output.push(unifyTrace({
      schemaVersion: 1,
      id,
      traceId: traceIdFor(id),
      source: 'eval',
      name: `eval: ${taskId}`,
      sessionId: runId,
      tags: ['eval', ...(task.type ? [String(task.type)] : [])],
      input: {
        instruction: task.instruction || attempts[0].input,
        prompt: attempts[0].input,
      },
      output: {
        response: attempts.at(-1).output,
        diff: side.changes?.diff ?? null,
      },
      ...bounds(attempts, side),
      attempts,
      scores: exportedScores,
      changes: side.changes || null,
      judge: score?.judge || null,
      metadata: {
        ...(run.context || {}),
        ...(side.context || {}),
        runId,
        taskId,
        taskType: task.type || score?.type || null,
        model: score?.model || side.model || model,
        rep,
        partial: !score,
        task: {
          expect_files: task.expect_files || [],
          allowed_paths: task.allowed_paths || [],
          pass_if: task.pass_if || null,
          forbid_numbers: task.forbid_numbers || [],
        },
        promptVersion: report?.manifest?.fingerprint?.prompt_version || meta.fingerprint?.prompt_version || null,
        evaluation: score
          ? {
              solved: score.solved,
              gates: score.gates,
              fabricated_facts: score.fabricated_facts,
              forbid_hits: score.forbid_hits,
              missing_expected: score.missing_expected,
              out_of_scope_files: score.out_of_scope_files,
              changed_files: score.changed_files,
            }
          : null,
      },
    }, side))
  }
  return output
}

/** @returns {import('./capture.mjs').AgentTraceExport[]} */
export function readAgentRun({ dir, trace = null, env = process.env }) {
  const captured = dir ? readJson(path.join(dir, 'run.json'), {}) || {} : {}
  let traceFile = trace || captured.trace
  if (traceFile && !fs.existsSync(traceFile) && dir) {
    const bundled = path.join(dir, 'traces', path.basename(traceFile))
    if (fs.existsSync(bundled)) traceFile = bundled
  }
  const text = traceFile ? readText(traceFile) : ''
  if (!text && !captured.id) return []

  let fallback = ms(captured.startedAt) || Date.now()
  try {
    if (traceFile) fallback = fs.statSync(traceFile).mtimeMs
  } catch {
    // Use the capture timestamp.
  }
  const groups = splitAgentEvents(parseNdjson(text))
  const timelineGroups = splitAgentTimeline(parseTimelineRecords(text), groups)
  const count = Math.max(timelineGroups.length, ...(captured.attempts || []).map((a) => a.number), 0)
  const attempts = []
  for (let n = 1; n <= count; n++) {
    const cap = (captured.attempts || []).find((a) => a.number === n) || {}
    attempts.push(withTimeline(parseAttempt(groups[n - 1] || [], cap, n, fallback), timelineGroups[n - 1] || [], cap))
  }

  const repo = env.GITHUB_REPOSITORY || captured.context?.repository
  const id =
    captured.id ||
    (env.GITHUB_RUN_ID
      ? `agent-task:${repo || 'local'}:${env.GITHUB_RUN_ID}:${env.GITHUB_RUN_ATTEMPT || '1'}`
      : `agent-task:local:${hash(text || traceFile || dir)}`)
  const issue = captured.context?.issue || env.ISSUE_NUMBER || null
  const last = attempts.at(-1)
  const scores = []
  if (last && last.validation !== 'unknown') {
    addScore(scores, 'validation_passed', last.validation === 'passed', 'gates')
  }
  addScore(scores, 'attempts', attempts.length, 'gates')

  return [
    unifyTrace({
      schemaVersion: 1,
      id,
      traceId: traceIdFor(id),
      source: 'agent-task',
      name: issue ? `agent: issue #${issue}` : 'agent task',
      sessionId: issue ? `${repo || 'local'}:issue-${issue}` : id,
      tags: ['agent-task'],
      input: captured.prompt ?? attempts[0]?.input ?? null,
      output: {
        response: last?.output ?? null,
        diff: captured.changes?.diff ?? null,
      },
      ...bounds(attempts, captured),
      attempts,
      scores,
      changes: captured.changes || null,
      judge: null,
      metadata: {
        ...(captured.context || {}),
        ...(captured.result || {}),
        calibration: captured.calibration || null,
      },
    }, captured),
  ]
}

export { safeName }
