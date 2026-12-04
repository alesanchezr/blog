import { useEffect } from 'preact/hooks'
import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'

const DEFAULT_TITLE = 'Alejandro Sánchez'

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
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

export type PostMeta = {
  title: string
  date: string
  minutes: number
  deck?: string
  /** Prefer the original URL so this mirror does not compete in search. */
  canonical?: string
  back?: {
    label: string
    url: string
  }
  next?: {
    title: string
    url: string
  } | null
}

type PostPageProps = {
  meta: PostMeta
  html: string
  onNavigate: (path: string) => void
}

export function PostPage({ meta, html, onNavigate }: PostPageProps) {
  const back = meta.back ?? {
    label: 'alejandro sánchez writing',
    url: '/#writing',
  }
  const canonical = meta.canonical?.trim() || undefined
  const isExternalCanonical =
    Boolean(canonical) && /^https?:\/\//i.test(canonical!) &&
    !/^https?:\/\/(www\.)?alesanchezr\.com\b/i.test(canonical!)

  useEffect(() => {
    const previousTitle = document.title
    document.title = meta.title ? `${meta.title} · ${DEFAULT_TITLE}` : DEFAULT_TITLE
    setCanonicalLink(canonical ?? null)
    return () => {
      document.title = previousTitle || DEFAULT_TITLE
      setCanonicalLink(null)
    }
  }, [meta.title, canonical])

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate(back.url)
  }

  const handleNext = (e: Event, url: string) => {
    if (url.startsWith('http') || url === '#') return
    e.preventDefault()
    onNavigate(url)
  }

  return (
    <article class="post">
      <a class="post__back" href={back.url} onClick={handleBack}>
        ← {back.label}
      </a>

      <h1 class="post__title">{meta.title}</h1>

      <p class="post__meta">
        {meta.date}
        {meta.minutes ? ` · ${meta.minutes} min read` : ''}
      </p>

      {isExternalCanonical && canonical ? (
        <p class="post__canonical">
          Originally published on{' '}
          <a href={canonical} target="_blank" rel="noopener noreferrer">
            {hostLabel(canonical)}
          </a>
        </p>
      ) : null}

      {meta.deck ? <p class="post__deck">{meta.deck}</p> : null}

      <div class="post__body">
        <MarkdownViewer html={html} />
      </div>

      {meta.next?.title ? (
        <p class="post__next">
          <span class="post__next-label">next</span>{' '}
          <a
            href={meta.next.url}
            onClick={(e) => handleNext(e, meta.next!.url)}
          >
            {meta.next.title} →
          </a>
        </p>
      ) : null}

      <footer class="post__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
