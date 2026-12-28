import { useEffect, useState } from 'preact/hooks'
import { site } from '../lib/content'
import { handleAppLinkClick, isBrowserHandledUrl } from '../lib/navigate'
import { buildPaperJsonLd, resolveSchemaType } from '../lib/jsonLd.ts'
import {
  abstractParagraphs,
  buildPaperCitationTags,
  derivePaperDescription,
  formatRevisionDate,
  SITE_ORIGIN,
  type PaperRevision,
} from '../lib/paperMeta'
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

export type PaperHighlight = {
  name: string
  body: string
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
  date?: string
  year?: string
  abstract?: string
  keywords?: string[]
  plainWords?: string
  highlights?: PaperHighlight[]
  note?: string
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
  /** Version number of this page, when the paper has revisions. */
  version?: number
  /** Latest page only: every version, newest first (empty when none). */
  revisions?: PaperRevision[]
  /** Older version pages only: where the latest version lives. */
  latest?: {
    url: string
    version?: number
    date?: string
  }
}

type PaperPageProps = {
  meta: PaperMeta
  onNavigate: (path: string) => void
}

function resourceAvailable(url: string): boolean {
  return Boolean(url) && url !== '#'
}

export function PaperPage({ meta, onNavigate }: PaperPageProps) {
  const [copiedCite, setCopiedCite] = useState(false)
  const [copiedBibtex, setCopiedBibtex] = useState(false)

  useEffect(() => {
    const path =
      typeof window !== 'undefined' ? window.location.pathname : '/papers'
    const description = derivePaperDescription(meta)
    const schemaType = resolveSchemaType({
      sectionId: 'papers',
      schemaType: meta.schemaType,
      paperKind: meta.kind,
    })
    const archived = Boolean(meta.latest)
    setPageMeta({
      title: archived ? `${meta.title} (v${meta.version})` : meta.title,
      description,
      // Older versions point search engines and Scholar at the latest one.
      ...(archived
        ? { canonical: `${SITE_ORIGIN}${meta.latest!.url}` }
        : {}),
      citationTags: archived ? [] : buildPaperCitationTags(meta),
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
    meta.subtitle,
    meta.plainWords,
    meta.abstract,
    meta.authors,
    meta.affiliations,
    meta.status,
    meta.venue,
    meta.doi,
    meta.date,
    meta.year,
    meta.resources,
    meta.schemaType,
    meta.kind,
    meta.version,
    meta.latest,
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

  const paragraphs = meta.abstract ? abstractParagraphs(meta.abstract) : []
  const revisions = meta.revisions ?? []
  const versionDate = formatRevisionDate(meta.date)
  const versionLine = meta.version
    ? [`version ${meta.version}`, versionDate].filter(Boolean).join(' · ')
    : ''
  const resources = meta.resources ?? []
  const primary = resources[0]
  const remaining = resources.slice(1)

  const renderResourceLink = (resource: PaperResource) => {
    const available = resourceAvailable(resource.url)
    if (available) {
      return (
        <a
          href={resource.url}
          onClick={(e) => handleInternal(e, resource.url)}
          {...(isBrowserHandledUrl(resource.url)
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
        >
          {resource.label}
        </a>
      )
    }
    return <span class="paper__resource-unavailable">{resource.label}</span>
  }

  return (
    <article class="paper">
      <a class="paper__back" href={back.url} onClick={handleBack}>
        ← back to {back.label}
      </a>

      <h1 class="paper__title">{meta.title}</h1>

      {meta.subtitle ? (
        <p class="paper__subtitle">{meta.subtitle}</p>
      ) : null}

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

      {meta.affiliations.length > 0 ? (
        <ul class="paper__affiliations" aria-label="Affiliations">
          {meta.affiliations.map((aff) => (
            <li key={aff.id}>{aff.name}</li>
          ))}
        </ul>
      ) : null}

      {venueParts.length > 0 ? (
        <p class="paper__venue">{venueParts.join(' · ')}</p>
      ) : null}

      {versionLine ? <p class="paper__version">{versionLine}</p> : null}

      {meta.latest ? (
        <p class="paper__archived" role="note">
          You're reading an earlier version of this paper.{' '}
          <a
            href={meta.latest.url}
            onClick={(e) => handleInternal(e, meta.latest!.url)}
          >
            Read the latest version
            {meta.latest.version ? ` (v${meta.latest.version}` : ''}
            {meta.latest.version && meta.latest.date
              ? `, ${formatRevisionDate(meta.latest.date)}`
              : ''}
            {meta.latest.version ? ')' : ''} →
          </a>
        </p>
      ) : null}

      {primary ? (
        <div class="paper__cta">
          {resourceAvailable(primary.url) ? (
            <a
              class="paper__cta-link"
              href={primary.url}
              onClick={(e) => handleInternal(e, primary.url)}
              {...(isBrowserHandledUrl(primary.url)
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              <span class="paper__cta-icon" aria-hidden="true">
                <svg viewBox="0 0 16 16">
                  <path d="M4 1.75h5.25L12.5 5v9.25h-8.5z" />
                  <path d="M9 1.75V5.25h3.5" />
                  <path d="M6.25 8.5h4M6.25 11h4" />
                </svg>
              </span>
              <span>{primary.label}</span>
              <span class="paper__cta-arrow" aria-hidden="true">→</span>
            </a>
          ) : (
            <span class="paper__cta-link paper__resource-unavailable">
              {primary.label}
            </span>
          )}
          {primary.meta ? (
            <span class="paper__cta-meta">{primary.meta}</span>
          ) : null}
        </div>
      ) : null}

      {paragraphs.length > 0 ? (
        <section class="paper__abstract">
          <h2 class="paper__label">Abstract</h2>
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

      {meta.plainWords ? (
        <p class="paper__plain">
          <span class="paper__label">in plain words</span> {meta.plainWords}
        </p>
      ) : null}

      {meta.highlights && meta.highlights.length > 0 ? (
        <section class="paper__highlights">
          <h2 class="paper__label">highlights</h2>
          <ul class="paper__highlights-list">
            {meta.highlights.map((item) => (
              <li key={item.name}>
                <strong>{item.name}.</strong> {item.body}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {meta.note ? (
        <section class="paper__note">
          <h2 class="paper__label">note</h2>
          <p>{meta.note}</p>
        </section>
      ) : null}

      {remaining.length > 0 ? (
        <ul class="paper__resources">
          {remaining.map((resource) => (
            <li key={`${resource.kind}-${resource.label}`} class="paper__resource">
              <span class="paper__resource-kind">{resource.kind}</span>
              {renderResourceLink(resource)}
              {resource.meta ? (
                <span class="paper__resource-meta">{resource.meta}</span>
              ) : null}
            </li>
          ))}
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

      {revisions.length > 0 ? (
        <section class="paper__revisions">
          <h2 class="paper__label">revisions</h2>
          <ol class="paper__revisions-list">
            {revisions.map((rev) => {
              const date = formatRevisionDate(rev.date)
              return (
                <li key={rev.version} class="paper__revision">
                  <span class="paper__revision-version">v{rev.version}</span>
                  {rev.current ? (
                    <span class="paper__revision-current">
                      {date ? `${date} · ` : ''}current
                    </span>
                  ) : (
                    <a href={rev.url} onClick={(e) => handleInternal(e, rev.url)}>
                      {date ?? `version ${rev.version}`}
                    </a>
                  )}
                  {rev.summary ? (
                    <span class="paper__revision-summary">{rev.summary}</span>
                  ) : null}
                </li>
              )
            })}
          </ol>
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
