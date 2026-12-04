import { parse as parseYaml } from 'yaml'

export type FrontmatterDoc<T extends Record<string, unknown> = Record<string, unknown>> = {
  data: T
  body: string
}

export function parseFrontmatter<T extends Record<string, unknown> = Record<string, unknown>>(
  raw: string
): FrontmatterDoc<T> {
  const trimmed = raw.replace(/^\uFEFF/, '')
  if (!trimmed.startsWith('---')) {
    return { data: {} as T, body: trimmed }
  }

  const end = trimmed.indexOf('\n---', 3)
  if (end === -1) {
    return { data: {} as T, body: trimmed }
  }

  const yamlBlock = trimmed.slice(3, end).replace(/^\n/, '')
  const body = trimmed.slice(end + 4).replace(/^\n/, '')
  const data = (parseYaml(yamlBlock) ?? {}) as T
  return { data, body }
}
