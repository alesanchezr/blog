/** Post-process marked HTML: callout blockquotes and related visual devices. */

const CALLOUT_LABELS = {
  lesson: 'Lesson',
  note: 'Note',
  warn: 'Warn',
} as const

const SITE_LINK_RE =
  /(<a\s[^>]*?href=")https?:\/\/(?:www\.)?alesanchezr\.com(?=[/?#"])\/?([^"]*)"/gi

/**
 * Make links to alesanchezr.com root-relative so they stay on whatever host
 * serves the page (Vercel previews, localhost, production).
 */
export function relativizeSiteLinks(html: string): string {
  if (!/alesanchezr\.com/i.test(html)) return html
  return html.replace(SITE_LINK_RE, (_m, prefix: string, rest: string) => `${prefix}/${rest}"`)
}

export type CalloutType = keyof typeof CALLOUT_LABELS

const CALLOUT_RE =
  /<blockquote>\s*<p>\s*\[!(lesson|note|warn)\](?:\s*(?:<br\s*\/?>)|\s+)?([\s\S]*?)<\/p>([\s\S]*?)<\/blockquote>/gi

/**
 * Turn `> [!lesson|note|warn]` blockquotes into labeled asides.
 * Leaves plain quotes and `<mark>` alone (marked already passes HTML through).
 */
export function enhanceMarkdownHtml(html: string): string {
  if (!html.includes('[!')) return html

  return html.replace(CALLOUT_RE, (_match, rawType: string, firstRest: string, afterFirst: string) => {
    const type = rawType.toLowerCase() as CalloutType
    const label = CALLOUT_LABELS[type]
    const firstBody = firstRest.replace(/^\s+/, '').replace(/\s+$/, '')
    const rest = afterFirst.trim()
    const parts: string[] = [
      `<p class="md-callout__label">${label}</p>`,
    ]
    if (firstBody) parts.push(`<p>${firstBody}</p>`)
    if (rest) parts.push(rest)
    return `<aside class="md-callout md-callout--${type}" role="note">${parts.join('')}</aside>`
  })
}
