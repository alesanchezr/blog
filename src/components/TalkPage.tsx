import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'
import { toEmbedSrc } from '../lib/videoEmbed'

export type TalkResource = {
  kind: string
  label: string
  meta?: string
  url: string
}

export type TalkMeta = {
  title: string
  venue: string
  date: string
  minutes: number
  stage?: string
  video?: string
  videoCaption?: string
  image?: string
  imageCaption?: string
  tldr?: string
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

export function TalkPage({ meta, html, onNavigate }: TalkPageProps) {
  const back = meta.back ?? {
    label: 'alejandro sánchez talks',
    url: '/#talks',
  }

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
    if (url.startsWith('http') || url === '#') return
    e.preventDefault()
    onNavigate(url)
  }

  return (
    <article class="talk">
      <a class="talk__back" href={back.url} onClick={handleBack}>
        ← {back.label}
      </a>

      <h1 class="talk__title">{meta.title}</h1>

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

      {meta.resources && meta.resources.length > 0 ? (
        <ul class="talk__resources">
          {meta.resources.map((resource) => (
            <li key={`${resource.kind}-${resource.label}`} class="talk__resource">
              <span class="talk__resource-kind">{resource.kind}</span>
              <a
                href={resource.url}
                onClick={(e) => handleInternal(e, resource.url)}
                {...(resource.url.startsWith('http')
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
              >
                {resource.label}
              </a>
              {resource.meta ? (
                <span class="talk__resource-meta">{resource.meta}</span>
              ) : null}
            </li>
          ))}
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
