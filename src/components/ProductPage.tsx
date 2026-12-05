import { useEffect } from 'preact/hooks'
import { toEmbedSrc } from '../lib/videoEmbed'
import { MarkdownViewer } from './MarkdownViewer'
import { site } from '../lib/content'
import { handleAppLinkClick, isBrowserHandledUrl } from '../lib/navigate'
import { buildProductJsonLd, resolveSchemaType } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'

export type ProductLink = {
  kind: string
  label: string
  meta?: string
  url: string
}

export type ProductVideo = {
  title: string
  url: string
}

export type ProductMeta = {
  title: string
  tagline?: string
  /** Detail header: product `metric`, split on · into badges. */
  kpi?: string
  kind?: string
  schemaType?: string
  since?: string
  version?: string
  license?: string
  downloads?: string
  why?: string
  /** From `leadership` frontmatter, hidden when `none`. */
  role?: string
  stack?: string
  /** Videos shown side by side above the body (one column on phones). */
  videos?: ProductVideo[]
  install?: string
  links?: ProductLink[]
  back?: {
    label: string
    url: string
  }
  next?: {
    title: string
    url: string
  } | null
}

type ProductPageProps = {
  meta: ProductMeta
  html: string
  onNavigate: (path: string) => void
}

function kpiBadges(kpi: string): string[] {
  return kpi
    .split(/\s*·\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function ProductPage({ meta, html, onNavigate }: ProductPageProps) {
  useEffect(() => {
    const path =
      typeof window !== 'undefined' ? window.location.pathname : '/products'
    const description = meta.tagline || meta.why || undefined
    const schemaType = resolveSchemaType({
      sectionId: 'products',
      schemaType: meta.schemaType,
    })
    setPageMeta({
      title: meta.title,
      description,
      jsonLd: buildProductJsonLd({
        schemaType,
        title: meta.title,
        description,
        path,
        kind: meta.kind,
        links: meta.links,
      }),
    })
  }, [
    meta.title,
    meta.tagline,
    meta.why,
    meta.schemaType,
    meta.kind,
    meta.links,
  ])

  const back = meta.back ?? {
    label: 'products',
    url: '/products',
  }

  const metaParts = [
    meta.since ? `since ${meta.since}` : '',
    meta.version,
    meta.license,
    meta.downloads,
  ].filter(Boolean)

  const videos = (meta.videos ?? [])
    .map((v) => ({ title: v.title, src: toEmbedSrc(v.url) }))
    .filter((v): v is { title: string; src: string } => Boolean(v.src))

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate(back.url)
  }

  const handleInternal = (e: Event, url: string) => {
    handleAppLinkClick(e, url, onNavigate)
  }

  return (
    <article class="product">
      <a class="product__back" href={back.url} onClick={handleBack}>
        ← back to {back.label}
      </a>

      <h1 class="product__title">{meta.title}</h1>

      {meta.kpi ? (
        <ul class="kpi-badges" aria-label="Key metrics">
          {kpiBadges(meta.kpi).map((part) => (
            <li key={part} class="kpi-badge">
              {part}
            </li>
          ))}
        </ul>
      ) : null}

      {meta.tagline ? <p class="product__tagline">{meta.tagline}</p> : null}

      {metaParts.length > 0 ? (
        <p class="product__meta">{metaParts.join(' · ')}</p>
      ) : null}

      {meta.why ? (
        <p class="product__why">
          <span class="product__why-label">why</span> {meta.why}
        </p>
      ) : null}

      {meta.role || meta.stack ? (
        <dl class="product__facts">
          {meta.role ? (
            <div class="product__fact">
              <dt>role</dt>
              <dd>{meta.role}</dd>
            </div>
          ) : null}
          {meta.stack ? (
            <div class="product__fact">
              <dt>stack</dt>
              <dd>{meta.stack}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {meta.install ? (
        <pre class="product__install">
          <code>{meta.install}</code>
        </pre>
      ) : null}

      {videos.length > 0 ? (
        <div
          class={
            videos.length > 1
              ? 'product__videos product__videos--row'
              : 'product__videos'
          }
        >
          {videos.map((video) => (
            <figure key={video.src} class="product__video">
              <div class="product__video-frame">
                <iframe
                  src={video.src}
                  title={video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                  referrerpolicy="strict-origin-when-cross-origin"
                />
              </div>
              <figcaption class="product__video-caption">{video.title}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}

      {html ? (
        <div class="product__body">
          <MarkdownViewer html={html} />
        </div>
      ) : null}

      {meta.links && meta.links.length > 0 ? (
        <ul class="product__links">
          {meta.links.map((link) => {
            const available = Boolean(link.url) && link.url !== '#'
            return (
              <li key={`${link.kind}-${link.label}`} class="product__link">
                <span class="product__link-kind">{link.kind}</span>
                {available ? (
                  <a
                    href={link.url}
                    onClick={(e) => handleInternal(e, link.url)}
                    {...(isBrowserHandledUrl(link.url)
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                  >
                    {link.label}
                  </a>
                ) : (
                  <span class="product__link-unavailable">{link.label}</span>
                )}
                {link.meta ? (
                  <span class="product__link-meta">{link.meta}</span>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      {meta.next?.title ? (
        <p class="product__next">
          <span class="product__next-label">next</span>{' '}
          <a
            href={meta.next.url}
            onClick={(e) => handleInternal(e, meta.next!.url)}
          >
            {meta.next.title} →
          </a>
        </p>
      ) : null}

      <footer class="product__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
