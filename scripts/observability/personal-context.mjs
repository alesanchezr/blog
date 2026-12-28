import fs from 'node:fs'
import path from 'node:path'
import { frontmatter } from './instructions.mjs'

const ME = 'src/content/me/_meta.md'
const PRODUCT = 'memory-bank/product.md'
const BUDGET = 12000
const CHUNK = 1400

const STOP = new Set(
  ('a an and are as at be been by for from had has have he her his i in is it its me my of on or our that the their them ' +
    'they this to was we were will with you your alejandro sanchez alesanchezr site content public src md memory bank ' +
    'add added update updated draft true false title year date url label https http www com both files file entry ' +
    'also can do does did not only when which who what how into about more than use using ' +
    'ai agent agents writing posts post detail index page pages short two one no if as an all ' +
    'eval evals hosted voice paragraph paragraphs topics minutes back author').split(/\s+/),
)

function safeFile(root, relative) {
  try {
    let current = root
    const parts = relative.split('/')
    for (let i = 0; i < parts.length; i++) {
      current = path.join(current, parts[i])
      const stat = fs.lstatSync(current)
      if (stat.isSymbolicLink()) return null
      if (i === parts.length - 1 ? !stat.isFile() : !stat.isDirectory()) return null
    }
    return fs.readFileSync(current, 'utf8')
  } catch {
    return null
  }
}

function markdownFiles(root, relative) {
  let entries
  try {
    const dir = path.join(root, relative)
    if (!fs.lstatSync(dir).isDirectory()) return []
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const out = []
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const child = `${relative}/${entry.name}`
    if (entry.isDirectory()) out.push(...markdownFiles(root, child))
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(child)
  }
  return out
}

function paired(file) {
  let match = file.match(/^src\/content\/([^/]+)\/(.+)\.md$/)
  if (match) return `public/content/${match[1] === 'writing' ? 'posts' : match[1]}/${match[2]}.md`
  match = file.match(/^public\/content\/([^/]+)\/(.+)\.md$/)
  if (match) return `src/content/${match[1] === 'posts' ? 'writing' : match[1]}/${match[2]}.md`
  return null
}

/** Capture personal information before Cursor starts. These files are evaluation evidence only. */
export function capturePersonalSources(root) {
  const paths = [
    ME,
    PRODUCT,
    ...markdownFiles(root, 'src/content'),
    ...markdownFiles(root, 'public/content'),
  ]
  const files = new Map()
  for (const file of new Set(paths)) {
    const content = safeFile(root, file)
    if (content !== null) files.set(file, content)
  }
  const drafts = new Set([...files].filter(([, content]) => frontmatter(content).draft === true).map(([file]) => file))
  return [...files]
    .filter(([file]) => !drafts.has(file) && !drafts.has(paired(file)))
    .map(([file, content]) => ({ path: file, content }))
}

function tokens(text) {
  const normalized = String(text || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
  return new Set(
    (normalized.match(/[\p{L}\p{N}]+/gu) || []).filter(
      (word) => !STOP.has(word) && (word.length > 1 || /\d/.test(word)),
    ),
  )
}

function splitFile(file) {
  const out = []
  let heading = ''
  let buffer = ''
  const flush = () => {
    if (buffer.trim()) {
      const text = buffer.trim()
      out.push({
        path: file.path,
        content: heading && !text.startsWith(heading) ? `${heading}\n${text}` : text,
      })
    }
    buffer = ''
  }
  for (const line of file.content.split(/\r?\n/)) {
    if (/^#{1,6}\s/.test(line)) {
      flush()
      heading = line.slice(0, 200)
    }
    for (let start = 0; start < Math.max(line.length, 1); start += CHUNK) {
      const part = line.slice(start, start + CHUNK)
      if (buffer && buffer.length + part.length + 1 > CHUNK) flush()
      buffer += `${part}\n`
    }
    if (!line.trim() && buffer.length > CHUNK / 2) flush()
  }
  flush()
  return out
}

function text(value) {
  if (value == null) return ''
  return typeof value === 'string' ? value : JSON.stringify(value)
}

/** Select relevant excerpts from the saved pre-run snapshot. */
export function personalContext(trace, task) {
  const sources = trace.instructions?.personalSources
  if (!Array.isArray(sources)) return undefined

  const diff = text(trace.changes?.diff)
  const added = diff
    .split('\n')
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1))
    .join('\n')
  const query = tokens([text(task), added || diff, text(trace.output)].join('\n'))
  const taskInfo = trace.metadata?.task || {}
  const related = new Set()
  for (const file of [...(trace.changes?.changedFiles || []), ...(taskInfo.expect_files || [])]) {
    related.add(file)
    const pair = paired(file)
    if (pair) related.add(pair)
  }

  const me = sources.find((file) => file.path === ME)
  const selected = []
  let used = 0
  const render = (chunk) => `[${chunk.path}]\n${chunk.content}`
  if (me) {
    const entry = render({ path: me.path, content: me.content.slice(0, 4000) })
    selected.push({ index: -1, entry })
    used += entry.length
  }

  const candidates = sources.filter((file) => file.path !== ME).flatMap(splitFile)
  const frequency = new Map()
  for (const candidate of candidates) {
    candidate.words = tokens(candidate.content)
    candidate.pathWords = tokens(candidate.path)
    for (const word of new Set([...candidate.words, ...candidate.pathWords])) {
      if (query.has(word)) frequency.set(word, (frequency.get(word) || 0) + 1)
    }
  }

  candidates.forEach((candidate, index) => {
    let score = 0
    for (const word of query) {
      const idf = Math.log(1 + candidates.length / (1 + (frequency.get(word) || 0)))
      if (candidate.words.has(word)) score += idf
      if (candidate.pathWords.has(word)) score += idf * 0.5
    }
    score /= Math.sqrt(1 + candidate.words.size / 150)
    candidate.relevance = score
    if (related.has(candidate.path)) score += 4
    if (candidate.path === PRODUCT && score > 0) score *= 1.6
    else if (candidate.path.startsWith('src/content/') && score > 0) score *= 1.2
    candidate.score = score
    candidate.index = index
  })

  const ranked = candidates.filter((candidate) => candidate.score > 0).sort((a, b) => b.score - a.score || a.index - b.index)
  const seen = new Set()
  const perFile = new Map()
  let omitted = false
  const minimum = Math.max(0, ...candidates.map((candidate) => candidate.relevance)) * 0.15

  // Reserve space for the product inventory before adding excerpts from other pages.
  const product = ranked.filter((candidate) => candidate.path === PRODUCT && candidate.relevance >= minimum)
  for (const candidate of product) {
    const entry = render(candidate)
    const fileUsed = perFile.get(PRODUCT) || 0
    if (fileUsed + entry.length > 4500 || used + entry.length + 2 > BUDGET) continue
    seen.add(candidate.content)
    selected.push({ index: candidate.index, entry })
    used += entry.length + 2
    perFile.set(PRODUCT, fileUsed + entry.length)
  }

  for (const candidate of ranked) {
    if (seen.has(candidate.content)) continue
    if (candidate.relevance < minimum && !related.has(candidate.path)) {
      omitted = true
      continue
    }
    const entry = render(candidate)
    const fileLimit = candidate.path === PRODUCT ? 7000 : 4000
    const fileUsed = perFile.get(candidate.path) || 0
    if (used + entry.length + 2 > BUDGET || fileUsed + entry.length > fileLimit) {
      omitted = true
      continue
    }
    seen.add(candidate.content)
    selected.push({ index: candidate.index, entry })
    used += entry.length + 2
    perFile.set(candidate.path, fileUsed + entry.length)
  }

  const result = selected.sort((a, b) => a.index - b.index).map((item) => item.entry).join('\n\n')
  return omitted
    ? `${result}\n\n[Selected excerpts from the information available before the run; other excerpts were omitted.]`
    : result
}
