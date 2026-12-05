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

export type PaperFrameworkItem = {
  name: string
  body: string
}

export type PaperCta = {
  label: string
  url: string
}

export type PaperCitationMeta = {
  title: string
  author: string
  publicationDate: string
  publisher: string
  publicUrl: string
}

export type PaperMeta = {
  title: string
  subtitle?: string
  summary?: string
  byline?: string
  authors: PaperAuthor[]
  affiliations: PaperAffiliation[]
  status?: string
  venue?: string
  pages?: string
  doi?: string
  abstract?: string
  abstractLabel?: string
  keywords?: string[]
  plainWords?: string
  framework?: PaperFrameworkItem[]
  whyHere?: string
  cta?: PaperCta
  /** Index `kind` (dataset vs publication) for Schema.org default. */
  kind?: string
  schemaType?: string
  resources?: PaperResource[]
  citation?: string
  bibtex?: string
  funding?: string
  description?: string
  ogDescription?: string
  citationMeta?: PaperCitationMeta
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

function abstractParagraphs(abstract: string): string[] {
  return abstract
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

export function PaperPage({ meta, onNavigate }: PaperPageProps) {
  const [copiedCite, setCopiedCite] = useState(false)
  const [copiedBibtex, setCopiedBibtex] = useState(false)

  const summary = meta.summary || meta.plainWords
  const showSummaryHero = Boolean(meta.summary)
  const showClassicAuthors = !meta.byline && meta.authors.length > 0

  useEffect(() => {
    const path =
      typeof window !== 'undefined' ? window.location.pathname : '/papers'
    const description =
      meta.description ||
      meta.summary ||
      meta.plainWords ||
      meta.abstract ||
      meta.subtitle ||
      undefined
    const schemaType = resolveSchemaType({
      sectionId: 'papers',
      schemaType: meta.schemaType,
      paperKind: meta.kind,
    })
    setPageMeta({
      title: meta.title,
      description,
      ogDescription: meta.ogDescription,
      citationMeta: meta.citationMeta,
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
    meta.description,
    meta.ogDescription,
    meta.summary,
    meta.plainWords,
    meta.abstract,
    meta.subtitle,
    meta.citationMeta,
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

  const handleCopyCitation = async () => {
    if (!meta.citation) return
    try {
      await navigator.clipboard.writeText(meta.citation.trim())
      setCopiedCite(true)
      window.setTimeout(() => setCopiedCite(false), 1600)
    } catch {
      setCopiedCite(false)
    }
  }

  const handleCopyBibtex = async () => {
    if (!meta.bibtex) return
    try {
      await navigator.clipboard.writeText(meta.bibtex.trim())
      setCopiedBibtex(true)
      window.setTimeout(() => setCopiedBibtex(false), 1600)
    } catch {
      setCopiedBibtex(false)
    }
  }

  const ctaButton = meta.cta ? (
    <p class="paper__cta">
      <a
        class="paper__cta-link"
        href={meta.cta.url}
        onClick={(e) => handleInternal(e, meta.cta!.url)}
        {...(isBrowserHandledUrl(meta.cta.url)
          ? { target: '_blank', rel: 'noopener noreferrer' }
          : {})}
      >
        {meta.cta.label}
      </a>
    </p>
  ) : null

  const paragraphs = meta.abstract ? abstractParagraphs(meta.abstract) : []

  return (
    <article class="paper">
      <a class="paper__back" href={back.url} onClick={handleBack}>
        ← back to {back.label}
      </a>

      <h1 class="paper__title">{meta.title}</h1>

      {showSummaryHero && summary ? (
        <p class="paper__summary">{summary}</p>
      ) : meta.subtitle ? (
        <p class="paper__subtitle">{meta.subtitle}</p>
      ) : null}

      {meta.byline ? (
        <p class="paper__byline">{meta.byline}</p>
      ) : (
        <>
          {showClassicAuthors ? (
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
        </>
      )}

      {ctaButton}

      {meta.framework && meta.framework.length > 0 ? (
        <section class="paper__framework">
          <h2 class="paper__label">the framework</h2>
          <ul class="paper__framework-list">
            {meta.framework.map((item) => (
              <li key={item.name}>
                <strong>{item.name}.</strong> {item.body}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {meta.whyHere ? (
        <section class="paper__why">
          <h2 class="paper__label">why it&apos;s here</h2>
          <p>{meta.whyHere}</p>
        </section>
      ) : null}

      {paragraphs.length > 0 ? (
        <section class="paper__abstract">
          <h2 class="paper__label">{meta.abstractLabel || 'abstract'}</h2>
          {paragraphs.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}
        </section>
      ) : null}

      {meta.keywords && meta.keywords.length > 0 ? (
        <p class="paper__keywords">
          <span class="paper__label">keywords:</span>{' '}
          {meta.keywords.join(', ')}
        </p>
      ) : null}

      {!showSummaryHero && meta.plainWords ? (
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
          <div class="paper__cite-head">
            <h2 class="paper__label">cite as</h2>
            <button type="button" class="paper__copy" onClick={handleCopyCitation}>
              {copiedCite ? 'copied' : 'copy'}
            </button>
            <span class="visually-hidden" role="status" aria-live="polite">
              {copiedCite ? 'Citation copied to clipboard' : ''}
            </span>
          </div>
          <p>{meta.citation.trim()}</p>
        </section>
      ) : null}

      {meta.bibtex ? (
        <section class="paper__bibtex">
          <div class="paper__bibtex-head">
            <h2 class="paper__label">bibtex</h2>
            <button type="button" class="paper__copy" onClick={handleCopyBibtex}>
              {copiedBibtex ? 'copied' : 'copy'}
            </button>
            <span class="visually-hidden" role="status" aria-live="polite">
              {copiedBibtex ? 'BibTeX copied to clipboard' : ''}
            </span>
          </div>
          <pre class="paper__bibtex-block">
            <code>{meta.bibtex.trim()}</code>
          </pre>
        </section>
      ) : null}

      {meta.funding ? <p class="paper__funding">{meta.funding}</p> : null}

      {ctaButton}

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
