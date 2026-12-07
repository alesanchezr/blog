import { useEffect, useState } from 'preact/hooks'
import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'
import { buildPostJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { shouldShowToc, type TocEntry } from '../lib/toc'

/** Reading line below the sticky site header (px from viewport top). */
const TOC_SCROLL_OFFSET_PX = 96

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
  const [activeTocId, setActiveTocId] = useState<string | null>(null)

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

  useEffect(() => {
    if (!showToc || toc.length === 0) {
      setActiveTocId(null)
      return
    }

    const ids = toc.map((entry) => entry.id)

    const updateActive = () => {
      let current: string | null = ids[0] ?? null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (!el) continue
        if (el.getBoundingClientRect().top - TOC_SCROLL_OFFSET_PX <= 0) {
          current = id
        } else {
          break
        }
      }
      setActiveTocId((prev) => (prev === current ? prev : current))
    }

    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        updateActive()
      })
    }

    updateActive()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [showToc, toc, html])

  useEffect(() => {
    if (!activeTocId) return
    const nav = document.querySelector('.post__toc')
    if (!(nav instanceof HTMLElement)) return
    if (nav.scrollHeight <= nav.clientHeight + 1) return
    const link = nav.querySelector(`a[href="#${CSS.escape(activeTocId)}"]`)
    if (!(link instanceof HTMLElement)) return
    const navRect = nav.getBoundingClientRect()
    const linkRect = link.getBoundingClientRect()
    if (linkRect.top < navRect.top) {
      nav.scrollTop -= navRect.top - linkRect.top
    } else if (linkRect.bottom > navRect.bottom) {
      nav.scrollTop += linkRect.bottom - navRect.bottom
    }
  }, [activeTocId])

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
    <article class={showToc ? 'post post--with-toc' : 'post'}>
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

      <div class="post__layout">
        {showToc ? (
          <nav class="post__toc" aria-label="Table of contents">
            <p class="post__toc-label">contents</p>
            <ol class="post__toc-list">
              {toc.map((entry) => {
                const isActive = entry.id === activeTocId
                const itemClass =
                  entry.depth === 3
                    ? 'post__toc-item post__toc-item--h3'
                    : 'post__toc-item'
                return (
                  <li
                    key={entry.id}
                    class={isActive ? `${itemClass} is-active` : itemClass}
                  >
                    <a
                      href={`#${entry.id}`}
                      aria-current={isActive ? 'location' : undefined}
                    >
                      {entry.text}
                    </a>
                  </li>
                )
              })}
            </ol>
          </nav>
        ) : null}

        <div class="post__body">
          <MarkdownViewer html={html} />
        </div>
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
