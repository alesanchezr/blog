import { useEffect } from 'preact/hooks'
import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'
import { handleAppLinkClick, isBrowserHandledUrl } from '../lib/navigate'
import {
  buildCreativeDetailJsonLd,
  resolveSchemaType,
} from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { toEmbedSrc, youtubeThumbnailUrl } from '../lib/videoEmbed'

export type TalkResource = {
  kind: string
  label: string
  meta?: string
  url: string
}

export type TalkTutorial = {
  title: string
  url: string
  description?: string
  meta?: string
  thumbnail?: string
}

export type TalkMeta = {
  title: string
  venue: string
  date: string
  minutes: number
  stage?: string
  /** Detail header: community `impact` or talks `reach`, split on · into badges. */
  kpi?: string
  /** Schema.org @type override (required for community details). */
  schemaType?: string
  video?: string
  videoCaption?: string
  image?: string
  imageCaption?: string
  tldr?: string
  tutorials?: TalkTutorial[]
  resources?: TalkResource[]
  back?: {
    label: string
    url: string
  }
  next?: {
    title: string
    url: string
  } | null
}

type TalkPageProps = {
  meta: TalkMeta
  html: string
  onNavigate: (path: string) => void
}

function kpiBadges(kpi: string): string[] {
  return kpi
    .split(/\s*·\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function TalkPage({ meta, html, onNavigate }: TalkPageProps) {
  const back = meta.back ?? {
    label: 'talks',
    url: '/talks',
  }

  useEffect(() => {
    const path =
      typeof window !== 'undefined' ? window.location.pathname : back.url
    const sectionPath = back.url.startsWith('/') ? back.url : `/${back.url}`
    const sectionId = sectionPath.replace(/^\//, '').split('/')[0] || 'talks'
    const schemaType = resolveSchemaType({
      sectionId,
      schemaType: meta.schemaType,
    })
    setPageMeta({
      title: meta.title,
      description: meta.tldr || meta.venue || undefined,
      jsonLd: buildCreativeDetailJsonLd({
        schemaType,
        title: meta.title,
        description: meta.tldr || meta.venue || undefined,
        date: meta.date,
        venue: meta.venue,
        video: meta.video,
        path,
        sectionPath: `/${sectionId}`,
        sectionLabel: back.label,
      }),
    })
  }, [
    meta.title,
    meta.tldr,
    meta.venue,
    meta.date,
    meta.video,
    meta.schemaType,
    back.label,
    back.url,
  ])

  const embedSrc = toEmbedSrc(meta.video)
  const metaParts = [
    meta.date,
    meta.minutes ? `${meta.minutes} min` : '',
    meta.stage,
  ].filter(Boolean)

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate(back.url)
  }

  const handleInternal = (e: Event, url: string) => {
    handleAppLinkClick(e, url, onNavigate)
  }

  return (
    <article class="talk">
      <a class="talk__back" href={back.url} onClick={handleBack}>
        ← back to {back.label}
      </a>

      <h1 class="talk__title">{meta.title}</h1>

      {meta.kpi ? (
        <ul class="kpi-badges" aria-label="Key metrics">
          {kpiBadges(meta.kpi).map((part) => (
            <li key={part} class="kpi-badge">
              {part}
            </li>
          ))}
        </ul>
      ) : null}

      {meta.venue ? <p class="talk__venue">{meta.venue}</p> : null}

      {metaParts.length > 0 ? (
        <p class="talk__meta">{metaParts.join(' · ')}</p>
      ) : null}

      {embedSrc || meta.image ? (
        <div class="talk__player">
          {embedSrc ? (
            <>
              {meta.videoCaption ? (
                <p class="talk__video-caption">{meta.videoCaption}</p>
              ) : null}
              <div class="talk__video">
                <iframe
                  src={embedSrc}
                  title={meta.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                  referrerpolicy="strict-origin-when-cross-origin"
                />
              </div>
            </>
          ) : null}
          {meta.image ? (
            <figure class={embedSrc ? 'talk__image talk__image--after-video' : 'talk__image'}>
              <img
                src={meta.image}
                alt={meta.imageCaption ?? meta.title}
              />
              {meta.imageCaption ? (
                <figcaption class="talk__image-caption">{meta.imageCaption}</figcaption>
              ) : null}
            </figure>
          ) : null}
        </div>
      ) : null}

      {meta.tldr ? (
        <p class="talk__tldr">
          <span class="talk__tldr-label">tl;dr</span> {meta.tldr}
        </p>
      ) : null}

      {html ? (
        <div class="talk__body">
          <MarkdownViewer html={html} />
        </div>
      ) : null}

      {meta.tutorials && meta.tutorials.length > 0 ? (
        <ul class="talk__tutorials" aria-label="Tutorials">
          {meta.tutorials.map((tutorial) => {
            const thumb = youtubeThumbnailUrl(tutorial.url, tutorial.thumbnail)
            return (
              <li key={tutorial.url} class="talk__tutorial">
                <a
                  class="talk__tutorial-link"
                  href={tutorial.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {thumb ? (
                    <img
                      class="talk__tutorial-thumb"
                      src={thumb}
                      alt=""
                      width={160}
                      height={90}
                      loading="lazy"
                    />
                  ) : (
                    <span class="talk__tutorial-thumb talk__tutorial-thumb--empty" aria-hidden="true" />
                  )}
                  <span class="talk__tutorial-copy">
                    <span class="talk__tutorial-title">{tutorial.title}</span>
                    {tutorial.description ? (
                      <span class="talk__tutorial-desc">{tutorial.description}</span>
                    ) : null}
                    {tutorial.meta ? (
                      <span class="talk__tutorial-meta">{tutorial.meta}</span>
                    ) : null}
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      ) : null}

      {meta.resources && meta.resources.length > 0 ? (
        <ul class="talk__resources">
          {meta.resources.map((resource) => {
            const available = Boolean(resource.url) && resource.url !== '#'
            return (
              <li key={`${resource.kind}-${resource.label}`} class="talk__resource">
                <span class="talk__resource-kind">{resource.kind}</span>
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
                  <span class="talk__resource-unavailable">{resource.label}</span>
                )}
                {resource.meta ? (
                  <span class="talk__resource-meta">{resource.meta}</span>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      {meta.next?.title ? (
        <p class="talk__next">
          <span class="talk__next-label">next</span>{' '}
          <a
            href={meta.next.url}
            onClick={(e) => handleInternal(e, meta.next!.url)}
          >
            {meta.next.title} →
          </a>
        </p>
      ) : null}

      <footer class="talk__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
