import { JSON_LD_SCRIPT_ID, serializeJsonLd } from './jsonLd.ts'
import type { PaperCitationTag } from './paperMeta'

const DEFAULT_TITLE = 'Alejandro Sánchez'
const DEFAULT_IMAGE = 'https://alesanchezr.com/og.png'
const SITE_ORIGIN = 'https://alesanchezr.com'

const CITATION_TAG_NAMES = [
  'citation_title',
  'citation_author',
  'citation_publication_date',
  'citation_publisher',
  'citation_conference_title',
  'citation_journal_title',
  'citation_doi',
  'citation_pdf_url',
  'citation_public_url',
] as const

export type PageMetaInput = {
  title?: string
  description?: string
  canonical?: string | null
  image?: string
  /** Highwire citation_* tags (papers). */
  citationTags?: PaperCitationTag[]
  /** Schema.org graph; null removes the script tag. */
  jsonLd?: object | object[] | null
}

function upsertMeta(
  selector: string,
  attrs: Record<string, string>
): HTMLMetaElement {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    document.head.appendChild(el)
  }
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value)
  }
  return el
}

function setCanonicalLink(href: string | null) {
  const existing = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) {
    existing?.remove()
    return
  }
  const link = existing ?? document.createElement('link')
  link.rel = 'canonical'
  link.href = href
  if (!existing) document.head.appendChild(link)
}

function clearCitationMeta() {
  for (const name of CITATION_TAG_NAMES) {
    document.head
      .querySelectorAll(`meta[name="${name}"]`)
      .forEach((el) => el.remove())
  }
}

function upsertCitationTags(tags: PaperCitationTag[] | undefined) {
  clearCitationMeta()
  if (!tags?.length) return
  for (const tag of tags) {
    if (!tag.content?.trim()) continue
    const el = document.createElement('meta')
    el.setAttribute('name', tag.name)
    el.setAttribute('content', tag.content.trim())
    document.head.appendChild(el)
  }
}

function setJsonLdScript(jsonLd: object | object[] | null | undefined) {
  const existing = document.getElementById(JSON_LD_SCRIPT_ID)
  if (jsonLd == null) {
    existing?.remove()
    return
  }
  const script =
    existing instanceof HTMLScriptElement
      ? existing
      : document.createElement('script')
  script.id = JSON_LD_SCRIPT_ID
  script.type = 'application/ld+json'
  script.textContent = serializeJsonLd(jsonLd)
  if (!existing) document.head.appendChild(script)
}

/** Update document head for client-side navigations. Reuses existing tags. */
export function setPageMeta({
  title,
  description,
  canonical,
  image = DEFAULT_IMAGE,
  citationTags,
  jsonLd,
}: PageMetaInput): void {
  const pageTitle = title?.trim()
    ? title.includes(DEFAULT_TITLE)
      ? title.trim()
      : `${title.trim()} · ${DEFAULT_TITLE}`
    : DEFAULT_TITLE

  document.title = pageTitle

  if (description != null) {
    upsertMeta('meta[name="description"]', {
      name: 'description',
      content: description,
    })
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: description,
    })
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: description,
    })
  }

  upsertMeta('meta[property="og:title"]', {
    property: 'og:title',
    content: pageTitle,
  })
  upsertMeta('meta[name="twitter:title"]', {
    name: 'twitter:title',
    content: pageTitle,
  })

  const canonicalHref =
    canonical === null
      ? null
      : canonical?.trim() ||
        `${SITE_ORIGIN}${window.location.pathname === '/' ? '/' : window.location.pathname}`

  setCanonicalLink(canonicalHref)
  if (canonicalHref) {
    upsertMeta('meta[property="og:url"]', {
      property: 'og:url',
      content: canonicalHref,
    })
  }

  if (image) {
    upsertMeta('meta[property="og:image"]', {
      property: 'og:image',
      content: image,
    })
    upsertMeta('meta[name="twitter:image"]', {
      name: 'twitter:image',
      content: image,
    })
  }

  if (citationTags !== undefined) {
    upsertCitationTags(citationTags)
  }

  if (jsonLd !== undefined) {
    setJsonLdScript(jsonLd)
  }
}

export { DEFAULT_TITLE, DEFAULT_IMAGE, SITE_ORIGIN }
