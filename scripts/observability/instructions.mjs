import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { parse as parseYaml } from 'yaml'
import { git } from './common.mjs'

export const SKILL_DIR = '.cursor/skills/add-content'

export function contentHash(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function list(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
  } catch {
    return []
  }
}

function walk(root, relative) {
  const out = []
  for (const entry of list(path.join(root, relative))) {
    const child = `${relative}/${entry.name}`
    if (entry.isDirectory()) out.push(...walk(root, child))
    else if (entry.isFile()) out.push(child)
  }
  return out
}

export function frontmatter(text) {
  const match = String(text || '').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) return {}
  try {
    const value = parseYaml(match[1])
    return value && typeof value === 'object' ? value : {}
  } catch {
    return {}
  }
}

function readFile(root, relative) {
  try {
    const file = path.join(root, relative)
    if (!fs.lstatSync(file).isFile()) return null
    return fs.readFileSync(file)
  } catch {
    return null
  }
}

function instructionPaths(root) {
  const paths = ['memory-bank/content.md', 'memory-bank/voice.md', 'facts.yml']
  for (const entry of list(path.join(root, '.cursor/rules'))) {
    if (entry.isFile() && /^content-.+\.mdc$/.test(entry.name)) paths.push(`.cursor/rules/${entry.name}`)
  }
  paths.push(...walk(root, SKILL_DIR))
  return paths
}

export function instructionHashes(root) {
  const hashes = {}
  for (const file of instructionPaths(root)) {
    const data = readFile(root, file)
    if (data) hashes[file] = contentHash(data)
  }
  return hashes
}

function gitBuffer(root, args) {
  const res = spawnSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024 })
  return res.status === 0 ? res.stdout : null
}

/** Find the main commit against which captured files can be compared. */
export function mainCommit(root, env = process.env) {
  if (env.GITHUB_ACTIONS !== 'true') return null
  const candidates = []
  // Agent tasks switch to their own branch; the workflow fetches origin/main first.
  if (env.GITHUB_REF === 'refs/heads/main' && !env.BRANCH && env.GITHUB_SHA) candidates.push(env.GITHUB_SHA)
  candidates.push('refs/remotes/origin/main')
  if (env.GITHUB_REF === 'refs/heads/main' && !env.BRANCH) candidates.push('HEAD')
  for (const candidate of candidates) {
    const value = git(root, ['rev-parse', '--verify', '--quiet', `${candidate}^{commit}`], { allowFailure: true }).trim()
    if (value) return value
  }
  return null
}

export function matchesCommit(root, commit, file, hash) {
  if (!commit) return false
  const data = gitBuffer(root, ['show', `${commit}:${file}`])
  return data !== null && contentHash(data) === hash
}

export function captureInstructions(root, env = process.env, { production = false } = {}) {
  const commit = git(root, ['rev-parse', 'HEAD'], { allowFailure: true }).trim() || null
  const main = production ? commit : mainCommit(root, env)
  const documents = []

  const prompt = (name, category, file) => {
    const data = readFile(root, file)
    if (!data) return
    const hash = contentHash(data)
    documents.push({
      kind: 'prompt',
      category,
      name,
      path: file,
      content: data.toString('utf8'),
      hash,
      fromMain: matchesCommit(root, main, file, hash),
    })
  }

  prompt('content-guide', 'guide', 'memory-bank/content.md')
  prompt('voice-guide', 'guide', 'memory-bank/voice.md')
  prompt('facts-registry', 'facts', 'facts.yml')
  for (const entry of list(path.join(root, '.cursor/rules'))) {
    const match = entry.name.match(/^content-(.+)\.mdc$/)
    if (entry.isFile() && match) prompt(`content-rule-${match[1]}`, 'rule', `.cursor/rules/${entry.name}`)
  }

  const skillFiles = walk(root, SKILL_DIR)
  if (skillFiles.includes(`${SKILL_DIR}/SKILL.md`)) {
    const files = []
    const unsupported = []
    for (const file of skillFiles) {
      const data = readFile(root, file)
      if (!data) continue
      const relative = file.slice(SKILL_DIR.length + 1)
      const content = data.toString('utf8')
      if (!Buffer.from(content, 'utf8').equals(data)) unsupported.push(relative)
      files.push({ path: relative, content, hash: contentHash(data) })
    }
    documents.push({
      kind: 'skill',
      category: 'skill',
      name: 'add-content',
      path: SKILL_DIR,
      files,
      hash: skillHash(files),
      fromMain: files.every((file) => matchesCommit(root, main, `${SKILL_DIR}/${file.path}`, file.hash)) &&
        sameSkillFiles(root, main, files),
      ...(unsupported.length ? { unsupported } : {}),
    })
  }

  return { commit, mainCommit: main, cwd: root, documents }
}

function sameSkillFiles(root, commit, files) {
  if (!commit) return false
  const data = gitBuffer(root, ['ls-tree', '-r', '--name-only', '-z', commit, '--', SKILL_DIR])
  if (!data) return false
  const names = data.toString('utf8').split('\0').filter(Boolean).sort()
  const current = files.map((file) => `${SKILL_DIR}/${file.path}`).sort()
  return JSON.stringify(names) === JSON.stringify(current)
}

export function skillHash(files) {
  return contentHash(
    JSON.stringify(
      [...files]
        .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
        .map((file) => [file.path, file.hash || contentHash(file.content ?? '')]),
    ),
  )
}

export function initialFileHashes(snapshot) {
  const hashes = {}
  for (const doc of snapshot?.documents || []) {
    if (doc.kind === 'skill') {
      for (const file of doc.files) hashes[`${doc.path}/${file.path}`] = file.hash
    } else {
      hashes[doc.path] = doc.hash
    }
  }
  return hashes
}

export function diffHashes(before, after) {
  return [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])]
    .sort()
    .filter((file) => before?.[file] !== after?.[file])
    .map((file) => ({
      path: file,
      change: before?.[file] == null ? 'added' : after?.[file] == null ? 'deleted' : 'modified',
      before: before?.[file] ?? null,
      after: after?.[file] ?? null,
    }))
}
