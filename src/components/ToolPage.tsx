import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'

export type ToolLink = {
  kind: string
  label: string
  meta?: string
  url: string
}

export type ToolMeta = {
  title: string
  tagline?: string
  since?: string
  version?: string
  license?: string
  downloads?: string
  why?: string
  install?: string
  links?: ToolLink[]
  back?: {
    label: string
    url: string
  }
  next?: {
    title: string
    url: string
  } | null
}

type ToolPageProps = {
  meta: ToolMeta
  html: string
  onNavigate: (path: string) => void
}

export function ToolPage({ meta, html, onNavigate }: ToolPageProps) {
  const back = meta.back ?? {
    label: 'alejandro sánchez tools',
    url: '/#tools',
  }

  const metaParts = [
    meta.since ? `since ${meta.since}` : '',
    meta.version,
    meta.license,
    meta.downloads,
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
    <article class="tool">
      <a class="tool__back" href={back.url} onClick={handleBack}>
        ← {back.label}
      </a>

      <h1 class="tool__title">{meta.title}</h1>

      {meta.tagline ? <p class="tool__tagline">{meta.tagline}</p> : null}

      {metaParts.length > 0 ? (
        <p class="tool__meta">{metaParts.join(' · ')}</p>
      ) : null}

      {meta.why ? (
        <p class="tool__why">
          <span class="tool__why-label">why</span> {meta.why}
        </p>
      ) : null}

      {meta.install ? (
        <pre class="tool__install">
          <code>{meta.install}</code>
        </pre>
      ) : null}

      {html ? (
        <div class="tool__body">
          <MarkdownViewer html={html} />
        </div>
      ) : null}

      {meta.links && meta.links.length > 0 ? (
        <ul class="tool__links">
          {meta.links.map((link) => (
            <li key={`${link.kind}-${link.label}`} class="tool__link">
              <span class="tool__link-kind">{link.kind}</span>
              <a
                href={link.url}
                onClick={(e) => handleInternal(e, link.url)}
                {...(link.url.startsWith('http')
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
              >
                {link.label}
              </a>
              {link.meta ? (
                <span class="tool__link-meta">{link.meta}</span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {meta.next?.title ? (
        <p class="tool__next">
          <span class="tool__next-label">next</span>{' '}
          <a
            href={meta.next.url}
            onClick={(e) => handleInternal(e, meta.next!.url)}
          >
            {meta.next.title} →
          </a>
        </p>
      ) : null}

      <footer class="tool__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
