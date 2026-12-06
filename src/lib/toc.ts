/** In-page table of contents helpers for long writing posts. */

export type TocEntry = {
  id: string
  text: string
  depth: 2 | 3
}

/** Minutes at or above this show a TOC when the body has enough headings. */
export const TOC_MIN_MINUTES = 8

/** Need at least this many h2/h3 anchors before showing a TOC. */
export const TOC_MIN_HEADINGS = 2

export function slugifyHeading(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z0-9#]+;/gi, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
  return slug || 'section'
}

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
}

function plainHeadingText(innerHtml: string): string {
  return decodeBasicEntities(innerHtml.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
}

/** Add stable id attributes to h2/h3 (skip headings that already have an id). */
export function addHeadingIds(html: string): string {
  const used = new Map<string, number>()
  return html.replace(/<h([2-3])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi, (match, depth, attrs = '', inner) => {
    if (/\sid\s*=/i.test(attrs)) return match
    const plain = plainHeadingText(inner)
    let id = slugifyHeading(plain)
    const n = (used.get(id) || 0) + 1
    used.set(id, n)
    if (n > 1) id = `${id}-${n}`
    const safeAttrs = attrs.trim()
    return `<h${depth}${safeAttrs ? ` ${safeAttrs}` : ''} id="${id}">${inner}</h${depth}>`
  })
}

/** Collect h2/h3 entries after ids have been applied. */
export function extractToc(html: string): TocEntry[] {
  const entries: TocEntry[] = []
  const re = /<h([2-3])([^>]*)>([\s\S]*?)<\/h\1>/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(html)) !== null) {
    const depth = Number(match[1]) as 2 | 3
    const attrs = match[2] || ''
    const idMatch = attrs.match(/\sid=["']([^"']+)["']/i)
    if (!idMatch) continue
    const text = plainHeadingText(match[3])
    if (!text) continue
    entries.push({ id: idMatch[1], text, depth })
  }
  return entries
}

export function shouldShowToc(minutes: number, entries: TocEntry[]): boolean {
  return minutes >= TOC_MIN_MINUTES && entries.length >= TOC_MIN_HEADINGS
}

/** Render markdown HTML with heading ids and optional TOC entries. */
export function preparePostHtml(html: string): { html: string; toc: TocEntry[] } {
  const withIds = addHeadingIds(html)
  return { html: withIds, toc: extractToc(withIds) }
}
