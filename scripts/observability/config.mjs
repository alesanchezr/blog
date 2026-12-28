import fs from 'node:fs'
import path from 'node:path'
import { warn, workspaceRoot } from './common.mjs'

const SWITCHES = ['LANGFUSE_ENABLED', 'LANGFUSE_EVALS_ENABLED', 'LANGFUSE_AGENT_ENABLED']

export function parseEnvFile(file) {
  const out = {}
  if (!fs.existsSync(file)) return out
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq < 1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[key] = value
  }
  return out
}

export function localEnv(env = process.env) {
  if (env.GITHUB_ACTIONS === 'true') return { ...env }
  const file = parseEnvFile(path.join(workspaceRoot(env), '.env'))
  const out = { ...env }
  const fromFile = new Set(String(env.LANGFUSE_DOTENV_KEYS || '').split(',').filter(Boolean))
  for (const key of fromFile) {
    if (key in file) out[key] = file[key]
    else delete out[key]
  }
  for (const [key, value] of Object.entries(file)) {
    if (key.startsWith('LANGFUSE_') && out[key] === undefined && !fromFile.has(key)) out[key] = value
  }
  return out
}

export function switchesEnabled(values, source) {
  if (values.LANGFUSE_ENABLED !== 'true') return false
  const key = source === 'eval' ? 'LANGFUSE_EVALS_ENABLED' : 'LANGFUSE_AGENT_ENABLED'
  const specific = values[key]
  return specific === undefined || specific === null || specific === '' || specific === 'true'
}

export function captureEnabled(source, env = process.env) {
  try {
    return switchesEnabled(localEnv(env), source)
  } catch (err) {
    warn(`Could not read configuration: ${err.message}`)
    return false
  }
}

/** Read the current switch state immediately before an upload. */
export async function checkEnabled(source, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  try {
    if (env.GITHUB_ACTIONS === 'true') {
      if (env.LANGFUSE_ENABLED !== 'true') return false
      const token = env.LANGFUSE_CONFIG_TOKEN
      const repo = env.GITHUB_REPOSITORY
      if (!token || !repo) {
        warn('LANGFUSE_CONFIG_TOKEN is required to check the current repository settings; skipping upload.')
        return false
      }
      const api = (env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '')
      const values = {}
      // Listing fails when access is denied, which distinguishes missing optional
      // variables from a token that cannot read repository variables.
      for (let page = 1; ; page++) {
        const res = await fetchImpl(`${api}/repos/${repo}/actions/variables?per_page=30&page=${page}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
          signal: AbortSignal.timeout(10000),
        })
        if (!res.ok) throw new Error(`GitHub returned HTTP ${res.status} while reading repository variables`)
        const data = await res.json()
        if (!Array.isArray(data.variables)) throw new Error('GitHub returned an invalid variables response')
        for (const variable of data.variables) {
          if (SWITCHES.includes(variable.name)) values[variable.name] = variable.value
        }
        if (data.variables.length < 30 || page * 30 >= Number(data.total_count ?? Infinity)) break
      }
      return switchesEnabled(values, source)
    }
    return switchesEnabled(localEnv(env), source)
  } catch (err) {
    warn(`Could not check current settings; skipping upload. ${err.message}`)
    return false
  }
}

/** Shared instruction syncing runs when at least one tracing workflow is enabled. */
export async function checkSyncEnabled(options = {}) {
  if (await checkEnabled('eval', options)) return true
  return checkEnabled('agent-task', options)
}

export function credentials(env = process.env) {
  const current = localEnv(env)
  return {
    publicKey: current.LANGFUSE_PUBLIC_KEY || '',
    secretKey: current.LANGFUSE_SECRET_KEY || '',
    baseUrl: (current.LANGFUSE_BASE_URL || 'https://cloud.langfuse.com').replace(/\/$/, ''),
  }
}
