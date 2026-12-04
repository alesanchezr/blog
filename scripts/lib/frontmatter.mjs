import { parse as parseYaml } from 'yaml'

export function parseFrontmatter(raw) {
  const trimmed = String(raw).replace(/^\uFEFF/, '')
  if (!trimmed.startsWith('---')) {
    return { data: {}, body: trimmed }
  }

  const end = trimmed.indexOf('\n---', 3)
  if (end === -1) {
    return { data: {}, body: trimmed }
  }

  const yamlBlock = trimmed.slice(3, end).replace(/^\n/, '')
  const body = trimmed.slice(end + 4).replace(/^\n/, '')
  const data = parseYaml(yamlBlock) ?? {}
  return { data, body }
}

export function firstNonEmpty(...values) {
  for (const value of values) {
    if (value == null) continue
    const text = String(value).trim()
    if (text) return text
  }
  return ''
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
