/** Shared paper description + Highwire citation helpers (client + prerender). */

export const SITE_ORIGIN = 'https://alesanchezr.com'
const META_DESCRIPTION_MAX = 160

export type PaperCitationSource = {
  title?: string
  subtitle?: string
  authors?: Array<{ name?: string } | string>
  affiliations?: Array<{ id?: number | string; name?: string }>
  status?: string
  venue?: string
  doi?: string
  date?: string | number
  year?: string | number
  abstract?: string
  plainWords?: string
  resources?: Array<{ kind?: string; url?: string }>
}

export type PaperCitationTag = {
  name: string
  content: string
}

export function abstractParagraphs(abstract: string): string[] {
  return abstract
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

export function firstAbstractParagraph(
  abstract: string | undefined
): string | undefined {
  if (!abstract?.trim()) return undefined
  return abstractParagraphs(abstract)[0]
}

/** Cut to ~max chars at a word boundary; no trailing partial word. */
export function truncateAtWordBoundary(
  text: string,
  max = META_DESCRIPTION_MAX
): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= max) return normalized
  const slice = normalized.slice(0, max)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > Math.floor(max * 0.6) ? slice.slice(0, lastSpace) : slice
  return cut.replace(/[.,;:]+$/, '').trim()
}

/**
 * Meta description: plainWords → first abstract paragraph → subtitle,
 * truncated to ~160 chars at a word boundary.
 */
export function derivePaperDescription(
  data: Pick<PaperCitationSource, 'plainWords' | 'abstract' | 'subtitle'>
): string | undefined {
  const raw =
    data.plainWords?.trim() ||
    firstAbstractParagraph(data.abstract) ||
    data.subtitle?.trim() ||
    ''
  if (!raw) return undefined
  return truncateAtWordBoundary(raw)
}

/** "Alejandro Sánchez" → "Sánchez, Alejandro" */
export function formatAuthorLastFirst(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return trimmed
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) return trimmed
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length < 2) return trimmed
  const last = parts[parts.length - 1]
  const first = parts.slice(0, -1).join(' ')
  return `${last}, ${first}`
}

export function isPlaceholderDoi(doi: string | undefined): boolean {
  if (!doi?.trim()) return true
  const value = doi.trim()
  if (/[\[\]]/.test(value)) return true
  if (/^arXiv:\[/i.test(value)) return true
  return false
}

export function paperCitationTitle(
  title: string,
  subtitle?: string
): string {
  const t = title.trim()
  const s = subtitle?.trim()
  return s ? `${t}: ${s}` : t
}

export function formatCitationPublicationDate(
  date?: string | number,
  year?: string | number
): string | undefined {
  if (date != null && String(date).trim()) {
    const raw = String(date).trim()
    const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (iso) return `${iso[1]}/${iso[2]}/${iso[3]}`
    return raw
  }
  if (year != null && String(year).trim()) return String(year).trim()
  return undefined
}

function isPeerReviewed(status?: string): boolean {
  return Boolean(status && /peer\s*reviewed/i.test(status))
}

function isJournalVenue(status?: string, venue?: string): boolean {
  const hay = `${status ?? ''} ${venue ?? ''}`
  return /journal|transactions/i.test(hay)
}

function usableResourceUrl(url: string | undefined): string | undefined {
  if (!url?.trim() || url.trim() === '#') return undefined
  return url.trim()
}

export function absolutePaperUrl(
  url: string,
  origin = SITE_ORIGIN
): string {
  if (/^https?:\/\//i.test(url)) return url
  if (url.startsWith('/')) return `${origin}${url}`
  return `${origin}/${url}`
}

/** Highwire `citation_*` tags derived from standard paper frontmatter. */
export function buildPaperCitationTags(
  data: PaperCitationSource,
  origin = SITE_ORIGIN
): PaperCitationTag[] {
  const tags: PaperCitationTag[] = []
  const title = data.title?.trim()
  if (!title) return tags

  tags.push({
    name: 'citation_title',
    content: paperCitationTitle(title, data.subtitle),
  })

  const authors = Array.isArray(data.authors) ? data.authors : []
  for (const author of authors) {
    const name = typeof author === 'string' ? author : author?.name
    if (!name?.trim()) continue
    tags.push({
      name: 'citation_author',
      content: formatAuthorLastFirst(name),
    })
  }

  const publicationDate = formatCitationPublicationDate(data.date, data.year)
  if (publicationDate) {
    tags.push({
      name: 'citation_publication_date',
      content: publicationDate,
    })
  }

  if (isPeerReviewed(data.status) && data.venue?.trim()) {
    const venue = data.venue.trim()
    tags.push({
      name: isJournalVenue(data.status, data.venue)
        ? 'citation_journal_title'
        : 'citation_conference_title',
      content: venue,
    })
  } else {
    const publisher = data.affiliations?.find((a) => a?.name?.trim())?.name?.trim()
    if (publisher) {
      tags.push({ name: 'citation_publisher', content: publisher })
    }
  }

  if (data.doi && !isPlaceholderDoi(data.doi)) {
    tags.push({ name: 'citation_doi', content: data.doi.trim() })
  }

  const resources = Array.isArray(data.resources) ? data.resources : []
  const pdf = resources.find(
    (r) => r?.kind === 'pdf' && usableResourceUrl(r.url)
  )
  if (pdf?.url) {
    tags.push({
      name: 'citation_pdf_url',
      content: absolutePaperUrl(pdf.url, origin),
    })
  } else {
    const web = resources.find(
      (r) => r?.kind === 'web' && usableResourceUrl(r.url)
    )
    if (web?.url) {
      tags.push({
        name: 'citation_public_url',
        content: absolutePaperUrl(web.url, origin),
      })
    }
  }

  return tags
}
