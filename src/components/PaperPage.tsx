import { useEffect, useState } from 'preact/hooks'
import { site } from '../lib/content'
import { handleAppLinkClick, isBrowserHandledUrl } from '../lib/navigate'
import { buildPaperJsonLd, resolveSchemaType } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { SECTION_ICONS } from './SectionIcons'

export type PaperAuthor = {
  name: string
  affiliations: number[]
  corresponding?: boolean
}

export type PaperAffiliation = {
  id: number
  name: string
}

export type PaperResource = {
  kind: string
  label: string
  meta?: string
  url: string
}

export type PaperMeta = {
  title: string
  subtitle?: string
  authors: PaperAuthor[]
  affiliations: PaperAffiliation[]
  status?: string
  venue?: string
  pages?: string
  doi?: string
  abstract?: string
  keywords?: string[]
  plainWords?: string
  /** Index `kind` (dataset vs publication) for Schema.org default. */
  kind?: string
  schemaType?: string
  resources?: PaperResource[]
  citation?: string
  bibtex?: string
  funding?: string
  back?: {
    label: string
    url: string
  }
  next?: {
    title: string
    url: string
  } | null
}

type PaperPageProps = {
  meta: PaperMeta
  onNavigate: (path: string) => void
}

export function PaperPage({ meta, onNavigate }: PaperPageProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const path =
      typeof window !== 'undefined' ? window.location.pathname : '/papers'
    const description =
      meta.plainWords || meta.abstract || meta.subtitle || undefined
    const schemaType = resolveSchemaType({
      sectionId: 'papers',
      schemaType: meta.schemaType,
      paperKind: meta.kind,
    })
    setPageMeta({
      title: meta.title,
      description,
      jsonLd: buildPaperJsonLd({
        schemaType,
        title: meta.title,
        description,
        path,
        venue: meta.venue,
      }),
    })
  }, [
    meta.title,
    meta.plainWords,
    meta.abstract,
    meta.subtitle,
    meta.schemaType,
    meta.kind,
    meta.venue,
  ])

  const back = meta.back ?? {
    label: 'papers',
    url: '/papers',
  }

  const venueHead = [meta.status, meta.venue].filter(Boolean).join(' ')
  const venueParts = [
    venueHead,
    meta.pages ? `pp. ${meta.pages}` : '',
    meta.doi ? `doi:${meta.doi}` : '',
  ].filter(Boolean)

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate(back.url)
  }

  const handleInternal = (e: Event, url: string) => {
    handleAppLinkClick(e, url, onNavigate)
  }

  const handleCopyBibtex = async () => {
    if (!meta.bibtex) return
    try {
      await navigator.clipboard.writeText(meta.bibtex.trim())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article class="paper">
      <a class="paper__back" href={back.url} onClick={handleBack}>
        ← back to {back.label}
      </a>

      <h1 class="paper__title">{meta.title}</h1>
      {meta.subtitle ? <p class="paper__subtitle">{meta.subtitle}</p> : null}

      {meta.authors.length > 0 ? (
        <ul class="paper__authors" aria-label="Authors">
          {meta.authors.map((author, i) => (
            <li key={`${author.name}-${i}`} class="paper__author">
              <span class="paper__author-icon" aria-hidden="true">
                {SECTION_ICONS.me}
              </span>
              <span class="paper__author-name">{author.name}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {venueParts.length > 0 ? (
        <p class="paper__venue">{venueParts.join(' · ')}</p>
      ) : null}

      {meta.abstract ? (
        <section class="paper__abstract">
          <h2 class="paper__label">abstract</h2>
          <p>{meta.abstract}</p>
        </section>
      ) : null}

      {meta.keywords && meta.keywords.length > 0 ? (
        <p class="paper__keywords">
          <span class="paper__label">keywords:</span>{' '}
          {meta.keywords.join(', ')}
        </p>
      ) : null}

      {meta.plainWords ? (
        <p class="paper__plain">
          <span class="paper__label">in plain words</span> {meta.plainWords}
        </p>
      ) : null}

      {meta.resources && meta.resources.length > 0 ? (
        <ul class="paper__resources">
          {meta.resources.map((resource) => {
            const available = Boolean(resource.url) && resource.url !== '#'
            return (
              <li key={`${resource.kind}-${resource.label}`} class="paper__resource">
                <span class="paper__resource-kind">{resource.kind}</span>
                {available ? (
                  <a
                    href={resource.url}
                    onClick={(e) => handleInternal(e, resource.url)}
                    {...(isBrowserHandledUrl(resource.url)
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                  >
                    {resource.label}
                  </a>
                ) : (
                  <span class="paper__resource-unavailable">{resource.label}</span>
                )}
                {resource.meta ? (
                  <span class="paper__resource-meta">{resource.meta}</span>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      {meta.citation ? (
        <section class="paper__cite">
          <h2 class="paper__label">cite as</h2>
          <p>{meta.citation}</p>
        </section>
      ) : null}

      {meta.bibtex ? (
        <section class="paper__bibtex">
          <div class="paper__bibtex-head">
            <h2 class="paper__label">bibtex</h2>
            <button type="button" class="paper__copy" onClick={handleCopyBibtex}>
              {copied ? 'copied' : 'copy'}
            </button>
            <span class="visually-hidden" role="status" aria-live="polite">
              {copied ? 'BibTeX copied to clipboard' : ''}
            </span>
          </div>
          <pre class="paper__bibtex-block">
            <code>{meta.bibtex.trim()}</code>
          </pre>
        </section>
      ) : null}

      {meta.funding ? <p class="paper__funding">{meta.funding}</p> : null}

      {meta.next?.title ? (
        <p class="paper__next">
          <span class="paper__next-label">next</span>{' '}
          <a
            href={meta.next.url}
            onClick={(e) => handleInternal(e, meta.next!.url)}
          >
            {meta.next.title} →
          </a>
        </p>
      ) : null}

      <footer class="paper__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
