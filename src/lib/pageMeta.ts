import { JSON_LD_SCRIPT_ID, serializeJsonLd } from './jsonLd.ts'

const DEFAULT_TITLE = 'Alejandro Sánchez'
const DEFAULT_IMAGE = 'https://alesanchezr.com/og.png'
const SITE_ORIGIN = 'https://alesanchezr.com'

export type PageMetaInput = {
  title?: string
  description?: string
  canonical?: string | null
  image?: string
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

  if (jsonLd !== undefined) {
    setJsonLdScript(jsonLd)
  }
}

export { DEFAULT_TITLE, DEFAULT_IMAGE, SITE_ORIGIN }
