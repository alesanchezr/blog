import path from 'node:path'
import { frontmatter } from './instructions.mjs'
import { personalContext } from './personal-context.mjs'

function globRegex(pattern) {
  let out = ''
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === '*' && pattern[i + 1] === '*') {
      i++
      if (pattern[i + 1] === '/') {
        i++
        out += '(?:.*/)?'
      } else out += '.*'
    } else if (c === '*') out += '[^/]*'
    else if (c === '?') out += '[^/]'
    else out += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${out}$`)
}

function ruleFiles(doc, files) {
  const fm = frontmatter(doc.content)
  const globs = Array.isArray(fm.globs) ? fm.globs : String(fm.globs || '').split(',')
  const patterns = globs.map((g) => String(g).trim()).filter(Boolean).map(globRegex)
  return files.some((file) => patterns.some((pattern) => pattern.test(file)))
}

function agentTask(input) {
  if (typeof input !== 'string') return input ?? ''
  const start = input.search(/^Issue #\d+:/m)
  if (start < 0) return input
  const rest = input.slice(start)
  const end = rest.lastIndexOf('\nWhen done: leave the working tree ready to commit.')
  return (end >= 0 ? rest.slice(0, end) : rest).trim()
}

function factsDiff(diff) {
  if (typeof diff !== 'string') return ''
  return diff
    .split(/(?=^diff --git )/m)
    .filter((part) => part.startsWith('diff --git a/facts.yml b/facts.yml\n'))
    .join('')
}

/** Additional context for evaluators, derived only from the captured run. */
export function evaluationContext(trace) {
  const instructions = trace.instructions
  const documents = instructions?.documents || []
  const facts = documents.find((doc) => doc.category === 'facts')
  if (!facts) return {}

  const task = trace.metadata?.task || null
  const changedFiles = trace.changes?.changedFiles || []
  const rules = documents.filter((doc) => doc.category === 'rule')
  let relevant = rules.filter((doc) => ruleFiles(doc, changedFiles))
  if (!relevant.length && task?.expect_files?.length) {
    relevant = rules.filter((doc) => ruleFiles(doc, task.expect_files))
  }
  if (!relevant.length && trace.source === 'eval') {
    // Trap tasks may correctly leave no files. Use the allowed content directories.
    const candidates = (task?.allowed_paths || []).map((p) => (p.endsWith('/') ? path.posix.join(p, 'entry.md') : p))
    relevant = rules.filter((doc) => ruleFiles(doc, candidates))
  }

  const usage = instructions.usage || {}
  const finalChange = (usage.finalChanges || []).find((change) => change.path === 'facts.yml') || null
  const modifications = (usage.modifications || []).filter((change) => change.path === 'facts.yml')
  const evaluationTask =
    trace.source === 'eval'
      ? trace.originalRoot?.input?.instruction || trace.input || ''
      : agentTask(trace.input)
  const personal = personalContext(trace, evaluationTask)
  return {
    ...(personal !== undefined ? { personal_context: personal } : {}),
    evaluation_task: evaluationTask,
    evaluation_expectations: task
      ? { type: trace.metadata?.taskType || null, ...task }
      : { type: trace.metadata?.taskType || null },
    evaluation_diff: trace.changes?.diff || '',
    facts_registry: facts.content,
    facts_registry_version: instructions.versions?.['prompt:facts-registry'] ?? null,
    facts_registry_changes: {
      changed: Boolean(finalChange || changedFiles.includes('facts.yml')),
      finalChange,
      modifications,
      diff: factsDiff(trace.changes?.diff),
    },
    relevant_content_rules: Object.fromEntries(relevant.map((doc) => [doc.name, doc.content])),
  }
}
