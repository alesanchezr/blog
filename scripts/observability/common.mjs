import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const MODULE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

export function workspaceRoot(env = process.env) {
  return path.resolve(env.LANGFUSE_WORKSPACE || MODULE_ROOT)
}

export function dataRoot(env = process.env) {
  return path.resolve(env.LANGFUSE_DATA_DIR || path.join(workspaceRoot(env), '.langfuse'))
}

export function hash(value, length = 64) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, length)
}

export function traceIdFor(seed) {
  return hash(seed, 32)
}

export function safeName(value) {
  const clean = String(value).replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120)
  return `${clean || 'item'}-${hash(value, 10)}`
}

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2))
  fs.renameSync(tmp, file)
}

export function warn(message) {
  console.error(`Langfuse warning: ${message}`)
}

export function safely(fn, fallback = null) {
  try {
    return fn()
  } catch (err) {
    warn(err?.message || String(err))
    return fallback
  }
}

export function now() {
  return new Date().toISOString()
}

export function git(cwd, args, { env = process.env, allowFailure = false } = {}) {
  const res = spawnSync('git', args, {
    cwd,
    env,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  })
  if (res.error || res.status !== 0) {
    if (allowFailure) return ''
    throw new Error(`git ${args[0]} failed: ${res.error?.message || res.stderr || res.status}`)
  }
  return res.stdout
}

const EXCLUDED = ['agent-traces', '.langfuse']

export function excludedPath(file) {
  return EXCLUDED.some((dir) => file === dir || file.startsWith(`${dir}/`))
}

/** Capture committed, staged, unstaged, and untracked changes without touching the real index. */
export function captureDiff(cwd, base) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'langfuse-index-'))
  try {
    const env = { ...process.env, GIT_INDEX_FILE: path.join(tmp, 'index') }
    git(cwd, ['read-tree', base], { env })
    git(cwd, ['add', '-A', '--', '.'], { env })
    const specs = ['.', ...EXCLUDED.map((dir) => `:(exclude)${dir}`)]
    const common = ['diff', '--cached', '--no-ext-diff', '--no-textconv', '--no-renames', base, '--', ...specs]
    const changedFiles = git(cwd, [...common.slice(0, 5), '--name-only', '-z', base, '--', ...specs], { env })
      .split('\0')
      .filter(Boolean)
      .filter((f) => !excludedPath(f))
    const diff = git(cwd, ['diff', '--cached', '--no-ext-diff', '--no-textconv', '--no-renames', '--binary', base, '--', ...specs], { env })
    return { base, head: git(cwd, ['rev-parse', 'HEAD']).trim(), changedFiles, diff }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

export function fileHash(file) {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
  } catch {
    return null
  }
}

export function contextInfo(cwd, env = process.env, prompt = null) {
  const repo = env.GITHUB_REPOSITORY || null
  const server = env.GITHUB_SERVER_URL || 'https://github.com'
  const cursor = ['agent', 'cursor-agent']
  let cursorVersion = null
  for (const bin of cursor) {
    const res = spawnSync(bin, ['--version'], {
      encoding: 'utf8',
      timeout: 5000,
      env: agentEnv(env),
    })
    if (!res.error && res.status === 0) {
      cursorVersion = res.stdout.trim()
      break
    }
  }
  return {
    repository: repo,
    commit: git(cwd, ['rev-parse', 'HEAD'], { allowFailure: true }).trim() || null,
    workflowRunId: env.GITHUB_RUN_ID || null,
    workflowRunAttempt: env.GITHUB_RUN_ATTEMPT || null,
    workflowUrl: repo && env.GITHUB_RUN_ID ? `${server}/${repo}/actions/runs/${env.GITHUB_RUN_ID}` : null,
    cursorVersion,
    hashes: {
      prompt: prompt == null ? null : hash(prompt),
      content: fileHash(path.join(cwd, 'memory-bank/content.md')),
      voice: fileHash(path.join(cwd, 'memory-bank/voice.md')),
    },
  }
}

const PRIVATE_ENV = [
  'LANGFUSE_PUBLIC_KEY',
  'LANGFUSE_SECRET_KEY',
  'LANGFUSE_CONFIG_TOKEN',
  'LANGFUSE_CURSOR_PUBLIC_KEY',
  'LANGFUSE_CURSOR_SECRET_KEY',
]

export function agentEnv(env = process.env) {
  const out = { ...env }
  for (const key of PRIVATE_ENV) delete out[key]
  return out
}

export function parseMarkers(body = '') {
  const markers = []
  const re = /<!-- langfuse-trace: (\{.*?\}) -->/g
  for (const match of String(body || '').matchAll(re)) {
    try {
      const value = JSON.parse(match[1])
      if (/^[a-f0-9]{32}$/.test(value.traceId || '')) markers.push(value)
    } catch {
      // Ignore malformed markers.
    }
  }
  return markers
}

export function markerLine(marker) {
  return `<!-- langfuse-trace: ${JSON.stringify(marker).replace(/--/g, '\\u002d\\u002d')} -->`
}
