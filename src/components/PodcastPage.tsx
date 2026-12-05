import { useEffect } from 'preact/hooks'
import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'
import { handleAppLinkClick, isBrowserHandledUrl } from '../lib/navigate'
import { buildPodcastJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { toEmbedSrc } from '../lib/videoEmbed'

export type PodcastResource = {
  kind: string
  label: string
  meta?: string
  url: string
}

export type PodcastMeta = {
  title: string
  show: string
  episode?: string
  date: string
  minutes: number
  role?: string
  audio?: string
  tldr?: string
  resources?: PodcastResource[]
  back?: {
    label: string
    url: string
  }
  next?: {
    title: string
    url: string
  } | null
}

type PodcastPageProps = {
  meta: PodcastMeta
  html: string
  onNavigate: (path: string) => void
}

function formatDuration(minutes: number): string {
  if (!minutes) return ''
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:00`
  }
  return `${mins}:00`
}

export function PodcastPage({ meta, html, onNavigate }: PodcastPageProps) {
  useEffect(() => {
    const path =
      typeof window !== 'undefined' ? window.location.pathname : '/podcasts'
    const description =
      meta.tldr ||
      [meta.show, meta.episode].filter(Boolean).join(' · ') ||
      undefined
    setPageMeta({
      title: meta.title,
      description,
      jsonLd: buildPodcastJsonLd({
        title: meta.title,
        description: meta.tldr,
        show: meta.show,
        episode: meta.episode,
        date: meta.date,
        minutes: meta.minutes,
        audio: meta.audio,
        path,
      }),
    })
  }, [
    meta.title,
    meta.tldr,
    meta.show,
    meta.episode,
    meta.date,
    meta.minutes,
    meta.audio,
  ])

  const back = meta.back ?? {
    label: 'podcasts',
    url: '/podcasts',
  }

  const embedSrc = toEmbedSrc(meta.audio)
  const showLine = [meta.show, meta.episode ? `episode ${meta.episode}` : '']
    .filter(Boolean)
    .join(' · ')
  const metaParts = [
    meta.date,
    meta.minutes ? `${meta.minutes} min` : '',
    meta.role,
  ].filter(Boolean)
  const endTime = formatDuration(meta.minutes)

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate(back.url)
  }

  const handleInternal = (e: Event, url: string) => {
    handleAppLinkClick(e, url, onNavigate)
  }

  return (
    <article class="podcast">
      <a class="podcast__back" href={back.url} onClick={handleBack}>
        ← back to {back.label}
      </a>

      <h1 class="podcast__title">{meta.title}</h1>

      {showLine ? <p class="podcast__show">{showLine}</p> : null}

      {metaParts.length > 0 ? (
        <p class="podcast__meta">{metaParts.join(' · ')}</p>
      ) : null}

      {embedSrc || showLine || endTime ? (
        <div class="podcast__player">
          {showLine ? (
            <p class="podcast__player-caption">{showLine}</p>
          ) : null}

          {embedSrc ? (
            <div class="podcast__embed">
              <iframe
                src={embedSrc}
                title={meta.title}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                referrerpolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <div class="podcast__scrubber" aria-hidden="true">
              <span>00:00</span>
              <div class="podcast__scrubber-track" />
              <span>{endTime || '00:00'}</span>
            </div>
          )}

          <p class="podcast__listen-hint">or just listen</p>
        </div>
      ) : null}

      {meta.tldr ? (
        <p class="podcast__tldr">
          <span class="podcast__tldr-label">tl;dr</span> {meta.tldr}
        </p>
      ) : null}

      {html ? (
        <div class="podcast__body">
          <MarkdownViewer html={html} />
        </div>
      ) : null}

      {meta.resources && meta.resources.length > 0 ? (
        <ul class="podcast__resources">
          {meta.resources.map((resource) => {
            const available = Boolean(resource.url) && resource.url !== '#'
            return (
              <li
                key={`${resource.kind}-${resource.label}`}
                class="podcast__resource"
              >
                <span class="podcast__resource-kind">{resource.kind}</span>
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
                  <span class="podcast__resource-unavailable">{resource.label}</span>
                )}
                {resource.meta ? (
                  <span class="podcast__resource-meta">{resource.meta}</span>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      {meta.next?.title ? (
        <p class="podcast__next">
          <span class="podcast__next-label">next</span>{' '}
          <a
            href={meta.next.url}
            onClick={(e) => handleInternal(e, meta.next!.url)}
          >
            {meta.next.title} →
          </a>
        </p>
      ) : null}

      <footer class="podcast__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
