import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  captureDiff,
  contextInfo,
  dataRoot,
  git,
  now,
  readJson,
  safeName,
  safely,
  workspaceRoot,
  writeJson,
} from './common.mjs'
import { captureEnabled } from './config.mjs'
import { captureInstructions, instructionHashes } from './instructions.mjs'
import { capturePersonalSources } from './personal-context.mjs'

/**
 * @typedef {Object} AgentTraceExport
 * @property {1} schemaVersion
 * @property {string} id
 * @property {'eval'|'agent-task'} source
 * @property {string} name
 * @property {string} sessionId
 * @property {*} input
 * @property {*} output
 * @property {Array<Object>} attempts
 * @property {Array<Object>} scores
 * @property {Object} metadata
 */

export function evalDir(runId, env = process.env) {
  return path.join(dataRoot(env), 'evals', safeName(runId))
}

export function taskFile(runId, key, env = process.env) {
  return path.join(evalDir(runId, env), 'tasks', `${safeName(key)}.json`)
}

export function agentDir(env = process.env) {
  if (env.LANGFUSE_AGENT_DIR) return path.resolve(env.LANGFUSE_AGENT_DIR)
  const id = env.GITHUB_RUN_ID
    ? `${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT || '1'}`
    : 'local'
  return path.join(dataRoot(env), 'agent', id)
}

let cachedCursor

function captureInitialContext(cwd, env) {
  return safely(() => {
    const instructions = captureInstructions(cwd, env)
    const personalSources = safely(() => capturePersonalSources(cwd))
    return personalSources ? { ...instructions, personalSources } : instructions
  })
}

function context(cwd, env, prompt) {
  const info = contextInfo(cwd, env, prompt)
  return info
}

export function beginEval(runId, { useAgent, env = process.env } = {}) {
  if (!useAgent || !captureEnabled('eval', env)) return false
  return safely(() => {
    const dir = evalDir(runId, env)
    const file = path.join(dir, 'run.json')
    const previous = readJson(file, {})
    const root = workspaceRoot(env)
    const ctx = context(root, env, null)
    cachedCursor = ctx.cursorVersion
    writeJson(file, {
      ...previous,
      schemaVersion: 1,
      source: 'eval',
      runId,
      runDir: path.join(root, 'evals', 'runs', runId),
      startedAt: previous.startedAt || now(),
      context: ctx,
    })
    if (env.GITHUB_ENV) {
      fs.appendFileSync(env.GITHUB_ENV, `LANGFUSE_EVAL_RUN_DIR=${path.join(root, 'evals', 'runs', runId)}\n`)
    }
    return true
  }, false)
}

export function beginEvalTask({ runId, key, task, workDir, model, rep, env = process.env }) {
  return safely(() => {
    const file = taskFile(runId, key, env)
    const ctx = {
      ...(readJson(path.join(evalDir(runId, env), 'run.json'), {}).context || {}),
    }
    const base = git(workDir, ['rev-parse', 'HEAD']).trim()
    ctx.commit = base
    if (cachedCursor !== undefined) ctx.cursorVersion = cachedCursor
    writeJson(file, {
      schemaVersion: 1,
      key,
      task: {
        id: task.id,
        type: task.type,
        instruction: task.instruction || '',
        expect_files: task.expect_files || [],
        allowed_paths: task.allowed_paths || [],
        pass_if: task.pass_if || null,
        forbid_numbers: task.forbid_numbers || [],
      },
      model,
      rep,
      base,
      startedAt: now(),
      context: ctx,
      instructions: captureInitialContext(workDir, env),
      attempts: [],
    })
    return file
  })
}

export function updateFile(file, fn) {
  if (!file) return null
  return safely(() => {
    const data = readJson(file)
    if (!data) throw new Error(`Missing capture file ${file}`)
    fn(data)
    writeJson(file, data)
    return data
  })
}

export function recordEvalInstructions(file, workDir, attempt, phase) {
  return updateFile(file, (data) => {
    if (!data.instructions) return
    const current = data.attempts.find((a) => a.number === attempt)
    if (!current) return
    const hashes = instructionHashes(workDir)
    if (phase === 'start') current.instructionHashes = hashes
    else current.finalInstructionHashes = hashes
  })
}

export function finishEvalTask(file, workDir, score) {
  return updateFile(file, (data) => {
    data.endedAt = now()
    data.score = score
    if (data.instructions) data.finalInstructionHashes = safely(() => instructionHashes(workDir))
    data.changes = captureDiff(workDir, data.base)
  })
}

export function beginAgent({ trace, promptFile, cwd = workspaceRoot(), env = process.env }) {
  if (!captureEnabled('agent-task', env)) return null
  return safely(() => {
    const dir = agentDir(env)
    const file = path.join(dir, 'run.json')
    const prompt = fs.readFileSync(promptFile, 'utf8')
    const ctx = contextInfo(cwd, env, prompt)
    const repo = env.GITHUB_REPOSITORY
    const server = env.GITHUB_SERVER_URL || 'https://github.com'
    const issue = env.ISSUE_NUMBER || null
    const seed = env.GITHUB_RUN_ID
      ? `agent-task:${repo || 'local'}:${env.GITHUB_RUN_ID}:${env.GITHUB_RUN_ATTEMPT || '1'}`
      : `agent-task:local:${path.resolve(trace)}:${now()}`
    writeJson(file, {
      schemaVersion: 1,
      source: 'agent-task',
      id: seed,
      trace: path.resolve(trace),
      prompt,
      base: ctx.commit,
      startedAt: now(),
      instructions: captureInitialContext(cwd, env),
      context: {
        ...ctx,
        issue,
        issueUrl: repo && issue ? `${server}/${repo}/issues/${issue}` : null,
        branch: env.BRANCH || null,
        trigger: env.GITHUB_EVENT_NAME || 'local',
      },
      attempts: [],
    })
    return file
  })
}

function argValue(args, name) {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

function cli() {
  const [command, ...args] = process.argv.slice(2)
  const env = process.env
  const file = path.join(agentDir(env), 'run.json')
  const attempt = Number(argValue(args, '--attempt') || 0)

  if (command === 'begin-agent') {
    beginAgent({ trace: argValue(args, '--trace'), promptFile: argValue(args, '--prompt'), env })
    return
  }
  if (!fs.existsSync(file)) return

  updateFile(file, (data) => {
    let current = data.attempts.find((a) => a.number === attempt)
    if (attempt && !current) {
      current = { number: attempt, validations: [] }
      data.attempts.push(current)
    }
    switch (command) {
      case 'attempt-start': {
        current.startedAt = now()
        if (data.instructions) current.instructionHashes = safely(() => instructionHashes(workspaceRoot(env)))
        const promptFile = argValue(args, '--prompt')
        if (promptFile) current.prompt = fs.readFileSync(promptFile, 'utf8')
        break
      }
      case 'attempt-end':
        current.endedAt = now()
        current.exitCode = Number(argValue(args, '--exit'))
        if (data.instructions) current.finalInstructionHashes = safely(() => instructionHashes(workspaceRoot(env)))
        break
      case 'validation-start':
        current.validations.push({ name: 'validate-content', startedAt: now(), passed: null })
        break
      case 'validation-end': {
        const v = current.validations.at(-1)
        const exit = Number(argValue(args, '--exit'))
        v.endedAt = now()
        v.passed = exit === 0
        const log = argValue(args, '--log')
        v.log = log && fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : ''
        break
      }
      case 'finish-agent': {
        data.endedAt ||= now()
        const cwd = workspaceRoot(env)
        if (data.instructions) data.finalInstructionHashes = safely(() => instructionHashes(cwd))
        if (!data.changes) data.changes = captureDiff(cwd, data.base)
        break
      }
      default:
        throw new Error(`Unknown capture command: ${command}`)
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    cli()
  } catch (err) {
    console.error(`Langfuse warning: capture failed: ${err.message}`)
  }
}
