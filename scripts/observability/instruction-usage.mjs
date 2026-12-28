import path from 'node:path'
import { contentHash, diffHashes, frontmatter, initialFileHashes } from './instructions.mjs'

function tokenize(command) {
  const segments = []
  let tokens = []
  let token = ''
  let quote = null
  let active = false
  const flush = () => {
    if (active) tokens.push(token)
    token = ''
    active = false
  }
  const split = () => {
    flush()
    if (tokens.length) segments.push(tokens)
    tokens = []
  }
  for (let i = 0; i < command.length; i++) {
    const c = command[i]
    if (quote) {
      if (c === quote) quote = null
      else if (c === '\\' && quote === '"' && i + 1 < command.length && ['"', '\\', '$', '`'].includes(command[i + 1])) {
        token += command[++i]
      } else token += c
      active = true
      continue
    }
    if (c === "'" || c === '"') {
      quote = c
      active = true
    } else if (c === '\\' && i + 1 < command.length) {
      if (command[i + 1] !== '\n') {
        token += command[i + 1]
        active = true
      }
      i++
    } else if (c === ';' || c === '\n' || c === '|' || c === '&') {
      // Preserve file descriptor redirections such as 2>&1.
      if (c === '&' && /[<>]$/.test(token)) {
        token += c
      } else {
        split()
        if (command[i + 1] === c) i++
      }
    } else if (c === '>' || c === '<') {
      if (/^\d+$/.test(token)) {
        token = ''
      } else flush()
      let op = c
      while (command[i + 1] === '>' || command[i + 1] === '&') op += command[++i]
      tokens.push(op)
    } else if (/\s/.test(c)) {
      flush()
    } else {
      token += c
      active = true
    }
  }
  split()
  return segments
}

function globMatch(pattern, value) {
  if (!/[*?\[]/.test(pattern)) return pattern === value
  const escaped = pattern
    .split('')
    .map((c) => {
      if (c === '*') return '.*'
      if (c === '?') return '.'
      return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    })
    .join('')
  return new RegExp(`^${escaped}$`).test(value)
}

function normalize(value, cwd, base = '') {
  if (typeof value !== 'string' || !value) return null
  let p = value.replace(/\\/g, '/')
  if (p.startsWith('file://')) p = p.slice(7)
  if (path.posix.isAbsolute(p)) {
    const roots = cwd ? [cwd.replace(/\\/g, '/')] : []
    if (cwd?.startsWith('/private/')) roots.push(cwd.slice('/private'.length))
    else if (cwd?.startsWith('/tmp/') || cwd?.startsWith('/var/')) roots.push(`/private${cwd}`)
    for (const root of roots) {
      const relative = path.posix.relative(root, p)
      if (!relative) return ''
      if (!relative.startsWith('../') && relative !== '..' && !path.posix.isAbsolute(relative)) return relative
    }
    if (!cwd) return p
    return p
  }
  return path.posix.normalize(path.posix.join(base, p)).replace(/^\.\//, '')
}

function matchFiles(value, files, cwd, base = '') {
  const p = normalize(value, cwd, base)
  if (!p) return []
  return [...files].filter((file) => {
    if (globMatch(p, file)) return true
    if (!cwd && path.posix.isAbsolute(p)) return p.endsWith(`/${file}`)
    return false
  })
}

function successful(tool) {
  if (!tool.completed || tool.output == null) return false
  const out = tool.output
  if (typeof out === 'object') {
    if (out.error || out.failure || out.rejected) return false
    if ('success' in out) {
      if (out.success == null) return false
      if (tool.name === 'shell' && out.success.exitCode != null && Number(out.success.exitCode) !== 0) return false
      return true
    }
    return false
  }
  return typeof out === 'string'
}

const READERS = new Set(['cat', 'head', 'tail', 'sed', 'awk', 'less', 'more', 'bat', 'nl', 'grep', 'rg', 'egrep', 'fgrep'])

function shellAccess(tool, files, cwd) {
  const input = tool.input || {}
  const command = typeof input === 'string' ? input : input.command
  if (typeof command !== 'string') return { reads: [], writes: [] }
  let base = ''
  if (input.workingDirectory) {
    const wd = normalize(input.workingDirectory, cwd)
    if (wd && wd !== '.') base = wd
  }
  const reads = new Set()
  const writes = new Set()

  for (const segment of tokenize(command)) {
    const args = [...segment]
    while (args.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(args[0]) || ['command', 'sudo', 'env'].includes(args[0]))) args.shift()
    if (!args.length) continue
    let executable = path.posix.basename(args[0])
    let rest = args.slice(1)
    const positional = []
    const redirectedInput = []
    let redirectedOutput = false
    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i]
      if (arg.startsWith('<')) {
        const target = rest[++i]
        if (target) redirectedInput.push(target)
      } else if (arg.startsWith('>')) {
        const target = rest[++i]
        if (target && !arg.includes('&')) {
          redirectedOutput = true
          for (const file of matchFiles(target, files, cwd, base)) writes.add(file)
        }
      } else positional.push(arg)
    }
    rest = positional

    if (executable === 'cd') {
      const target = rest[0]
      if (target) {
        const next = normalize(target, cwd, base)
        base = next === '.' ? '' : next || ''
      }
      continue
    }

    if (executable === 'git' && rest[0] === 'show') {
      for (const arg of rest.slice(1)) {
        const index = arg.indexOf(':')
        if (index >= 0) for (const file of matchFiles(arg.slice(index + 1), files, cwd)) reads.add(file)
      }
      continue
    }

    if (['rm', 'mv', 'cp', 'touch', 'truncate', 'tee'].includes(executable)) {
      const targets = rest.filter((arg) => !arg.startsWith('-'))
      const changed =
        executable === 'cp' ? targets.slice(-1) :
        executable === 'mv' ? targets :
        targets
      for (const target of changed) {
        for (const file of matchFiles(target, files, cwd, base)) writes.add(file)
        // Removing or moving a directory affects the files inside it.
        if (executable === 'rm' || executable === 'mv') {
          const dir = normalize(target, cwd, base)
          if (dir) for (const file of files) if (file.startsWith(`${dir.replace(/\/$/, '')}/`)) writes.add(file)
        }
      }
      continue
    }

    if (executable === 'git' && ['checkout', 'restore', 'apply'].includes(rest[0])) {
      for (const target of rest.slice(1)) for (const file of matchFiles(target, files, cwd, base)) writes.add(file)
      continue
    }

    if (READERS.has(executable)) {
      const inPlace =
        (executable === 'sed' && rest.some((arg) => arg === '-i' || arg.startsWith('-i') || arg.startsWith('--in-place'))) ||
        (executable === 'awk' && rest.includes('inplace'))
      const targets = [...rest.filter((arg) => !arg.startsWith('-')), ...redirectedInput]
      for (const target of targets) {
        for (const file of matchFiles(target, files, cwd, base)) {
          if (inPlace) writes.add(file)
          else if (!(redirectedOutput && segment.includes('/dev/null'))) reads.add(file)
        }
      }
    }
  }
  return { reads: [...reads], writes: [...writes] }
}

function outputText(tool) {
  const out = tool.output
  if (typeof out === 'string') return out
  const success = out?.success
  if (typeof success === 'string') return success
  if (success && typeof success === 'object') {
    if (typeof success.content === 'string') return success.content
    if (typeof success.stdout === 'string') return success.stdout
  }
  return null
}

function flatten(items, out = []) {
  for (const item of items || []) {
    out.push(item)
    flatten(item.children, out)
  }
  return out
}

export function analyzeInstructions(snapshot, attempts, { finalHashes = null, changes = null } = {}) {
  const files = new Map()
  for (const doc of snapshot.documents) {
    if (doc.kind === 'skill') {
      for (const file of doc.files) {
        files.set(`${doc.path}/${file.path}`, {
          doc,
          path: `${doc.path}/${file.path}`,
          relative: file.path,
          content: file.content,
          hash: file.hash,
        })
      }
    } else {
      files.set(doc.path, { doc, path: doc.path, relative: doc.path, content: doc.content, hash: doc.hash })
    }
  }
  const initial = initialFileHashes(snapshot)
  const cwd = snapshot.cwd || null
  const changed = new Set()
  const reads = []
  const failedReads = []
  const modifications = []
  const reportedRules = new Set()

  for (const attempt of attempts) {
    if (attempt.instructionHashes) {
      for (const diff of diffHashes(initial, attempt.instructionHashes)) changed.add(diff.path)
      for (const file of Object.keys(attempt.instructionHashes)) {
        if (!files.has(file)) files.set(file, { doc: null, path: file, relative: file, content: null, hash: null })
      }
    }

    const tools = flatten(attempt.timeline)
      .filter((item) => item.kind === 'tool')
      .sort((a, b) => {
        const endA = Math.max(...(a.sequences || [a.sequence]))
        const endB = Math.max(...(b.sequences || [b.sequence]))
        return endA - endB
      })

    for (const tool of tools) {
      const ok = successful(tool)
      let readPaths = []
      let writePaths = []
      if (tool.name === 'read' || tool.name === 'Read' || tool.name === 'readFile') {
        const p = tool.input?.path || tool.input?.file_path || tool.output?.success?.path
        readPaths = matchFiles(p, files.keys(), cwd)
      } else if (tool.name === 'shell') {
        const access = shellAccess(tool, [...files.keys()], cwd)
        readPaths = access.reads
        writePaths = access.writes
      } else if (['edit', 'write', 'delete', 'multiEdit', 'applyPatch'].includes(tool.name)) {
        const p = tool.input?.path || tool.input?.file_path || tool.output?.success?.path
        writePaths = matchFiles(p, files.keys(), cwd)
      }

      const success = tool.output?.success
      if (ok && success && typeof success === 'object') {
        for (const rule of success.relatedCursorRulePaths || []) {
          for (const file of matchFiles(typeof rule === 'string' ? rule : rule?.path, files.keys(), cwd)) {
            reportedRules.add(file)
          }
        }
      }

      // A command can both read and modify a file. Treat writes in the same command conservatively.
      for (const file of writePaths) {
        if (ok || (tool.completed && tool.name === 'shell')) {
          changed.add(file)
          modifications.push({
            path: file,
            attempt: attempt.number,
            sequence: tool.sequence,
            callId: tool.metadata?.callId ?? null,
            tool: tool.name,
          })
        }
      }

      for (const file of readPaths) {
        const info = files.get(file)
        const record = {
          path: file,
          name: info?.doc?.name || null,
          kind: info?.doc?.kind || null,
          attempt: attempt.number,
          sequence: tool.sequence,
          callId: tool.metadata?.callId ?? null,
          tool: tool.name,
        }
        if (!ok) {
          failedReads.push(record)
          continue
        }
        const text = outputText(tool)
        let initialVersion = Boolean(info?.doc)
        if (changed.has(file)) {
          // Only a complete returned file proves that the original content is still present.
          initialVersion = Boolean(info?.doc && text !== null && contentHash(text) === info.hash)
        } else if (tool.name !== 'shell' && text !== null && info?.content != null) {
          // A read that returns different content cannot be attributed to the captured version.
          if (text !== info.content && !info.content.includes(text)) initialVersion = false
        }
        record.initialVersion = initialVersion
        if (info?.doc?.kind === 'skill') record.skillFile = info.relative
        reads.push(record)
      }
    }

    if (attempt.finalInstructionHashes) {
      for (const diff of diffHashes(initial, attempt.finalInstructionHashes)) changed.add(diff.path)
      // If an attempt ended with the original content, later attempts start from that content.
      for (const file of [...changed]) {
        if (attempt.finalInstructionHashes[file] === initial[file]) changed.delete(file)
      }
    }
  }

  const finalChanges = finalHashes ? diffHashes(initial, finalHashes) : []
  for (const file of changes?.changedFiles || []) {
    const tracked =
      files.has(file) ||
      (file === 'facts.yml' && snapshot.documents.some((doc) => doc.category === 'facts')) ||
      file.startsWith('.cursor/skills/add-content/') ||
      /^\.cursor\/rules\/content-.+\.mdc$/.test(file)
    if (tracked && !finalChanges.some((change) => change.path === file) && !finalHashes) {
      finalChanges.push({ path: file, change: 'modified' })
    }
  }

  const documents = snapshot.documents.map((doc) => {
    const own = reads.filter((read) => read.name === doc.name)
    const result = {
      name: doc.name,
      kind: doc.kind,
      category: doc.category,
      path: doc.path,
      hash: doc.hash,
      available: true,
      observedRead: own.length > 0,
      readCount: own.length,
    }
    if (doc.category === 'rule') {
      const fm = frontmatter(doc.content)
      result.alwaysApply = fm.alwaysApply === true
      if (fm.globs !== undefined) result.globs = fm.globs
      if (fm.description !== undefined) result.description = fm.description
      result.reportedByCursor = reportedRules.has(doc.path)
      // Cursor does not report every rule it loads automatically.
      result.automaticLoading = 'not reported'
    }
    if (doc.kind === 'skill') result.loadedFiles = [...new Set(own.map((read) => read.skillFile))]
    return result
  })

  return {
    documents,
    reads,
    failedReads,
    modifications,
    finalChanges,
  }
}
