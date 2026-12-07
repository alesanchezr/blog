import { useEffect } from 'preact/hooks'
import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'
import { buildPostJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { shouldShowToc, type TocEntry } from '../lib/toc'

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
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
  toc?: TocEntry[]
  onNavigate: (path: string) => void
}

export function PostPage({ meta, html, toc = [], onNavigate }: PostPageProps) {
  const back = meta.back ?? {
    label: 'writing',
    url: '/writing',
  }
  const canonical = meta.canonical?.trim() || undefined
  const isExternalCanonical =
    Boolean(canonical) && /^https?:\/\//i.test(canonical!) &&
    !/^https?:\/\/(www\.)?alesanchezr\.com\b/i.test(canonical!)
  const showToc = shouldShowToc(meta.minutes, toc)

  useEffect(() => {
    const path =
      typeof window !== 'undefined' ? window.location.pathname : '/posts'
    setPageMeta({
      title: meta.title,
      description: meta.deck,
      canonical: canonical ?? undefined,
      jsonLd: buildPostJsonLd({
        title: meta.title,
        description: meta.deck,
        date: meta.date,
        canonical,
        path,
      }),
    })
  }, [meta.title, meta.deck, meta.date, canonical])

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
        ← back to {back.label}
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

      {showToc ? (
        <nav class="post__toc" aria-label="Table of contents">
          <p class="post__toc-label">contents</p>
          <ol class="post__toc-list">
            {toc.map((entry) => (
              <li
                key={entry.id}
                class={
                  entry.depth === 3
                    ? 'post__toc-item post__toc-item--h3'
                    : 'post__toc-item'
                }
              >
                <a href={`#${entry.id}`}>{entry.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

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
