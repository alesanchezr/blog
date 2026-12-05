import type { ComponentChildren } from 'preact'
import { useState, useEffect, useRef } from 'preact/hooks'
import { marked } from 'marked'
import { MarkdownViewer } from './components/MarkdownViewer'
import { Breadcrumb } from './components/Breadcrumb'
import { ThemeToggle } from './components/ThemeToggle'
import { CiStatus } from './components/CiStatus'
import { HomePage } from './components/HomePage'
import { MePage } from './components/MePage'
import { AwardsPage } from './components/AwardsPage'
import { EvalsPage } from './components/EvalsPage'
import { SectionIndexPage } from './components/SectionIndexPage'
import { PREVIEW_SECTIONS, type PreviewSectionId } from './lib/previewMeta'
import { PostPage, type PostMeta } from './components/PostPage'
import {
  TalkPage,
  type TalkMeta,
  type TalkResource,
  type TalkTutorial,
} from './components/TalkPage'
import {
  PodcastPage,
  type PodcastMeta,
  type PodcastResource,
} from './components/PodcastPage'
import {
  PaperPage,
  type PaperMeta,
  type PaperAuthor,
  type PaperAffiliation,
  type PaperResource,
  type PaperFrameworkItem,
  type PaperCta,
  type PaperCitationMeta,
} from './components/PaperPage'
import {
  ProductPage,
  type ProductMeta,
  type ProductLink,
} from './components/ProductPage'
import { getSection } from './lib/content'
import { parseFrontmatter } from './lib/parseFrontmatter'
import './app.css'

function AppShell({
  children,
  announce,
}: {
  children: ComponentChildren
  announce: string
}) {
  return (
    <>
      <a class="skip-link" href="#main">
        Skip to content
      </a>
      <ThemeToggle />
      <CiStatus />
      <div class="visually-hidden" aria-live="polite" aria-atomic="true">
        {announce}
      </div>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
    </>
  )
}

function focusMainContent() {
  const main = document.getElementById('main')
  if (!main) return
  const heading = main.querySelector('h1')
  const target =
    heading instanceof HTMLElement ? heading : (main as HTMLElement)
  if (target !== main && !target.hasAttribute('tabindex')) {
    target.tabIndex = -1
  }
  target.focus({ preventScroll: true })
}

function pathToContentUrl(pathname: string): string {
  const path = pathname.replace(/^\//, '').trim()
  if (!path || path === 'home') return '/content/home.md'
  return `/content/${path}.md`
}

function isHomePath(pathname: string): boolean {
  const path = pathname.replace(/^\//, '').trim()
  return !path || path === 'home'
}

function isPostPath(pathname: string): boolean {
  return pathname.replace(/^\//, '').trim().startsWith('posts/')
}

function isTalkPath(pathname: string): boolean {
  const path = pathname.replace(/^\//, '').trim()
  // Community + optional award detail pages reuse TalkPage chrome
  // (optional video/image, resources, next).
  return (
    path.startsWith('talks/') ||
    path.startsWith('community/') ||
    path.startsWith('awards/')
  )
}

function isPodcastPath(pathname: string): boolean {
  return pathname.replace(/^\//, '').trim().startsWith('podcasts/')
}

function isPaperPath(pathname: string): boolean {
  return pathname.replace(/^\//, '').trim().startsWith('papers/')
}

function isProductPath(pathname: string): boolean {
  return pathname.replace(/^\//, '').trim().startsWith('products/')
}

function isSectionIndexPath(pathname: string): PreviewSectionId | null {
  const path = pathname.replace(/^\//, '').trim()
  if ((PREVIEW_SECTIONS as readonly string[]).includes(path)) {
    return path as PreviewSectionId
  }
  return null
}

function isMePath(pathname: string): boolean {
  return pathname.replace(/^\//, '').trim() === 'me'
}

function isAwardsPath(pathname: string): boolean {
  return pathname.replace(/^\//, '').trim() === 'awards'
}

function isEvalsPath(pathname: string): boolean {
  return pathname.replace(/^\//, '').trim() === 'evals'
}

function isHtmlResponse(text: string): boolean {
  const trimmed = text.trimStart().toLowerCase()
  return trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')
}

function externalLinksNewTab(html: string): string {
  return html.replace(
    /<a href="(https?:\/\/[^"]*)"/gi,
    '<a href="$1" target="_blank" rel="noopener noreferrer"'
  )
}

type PostFrontmatter = {
  title?: string
  date?: string
  minutes?: number | string
  deck?: string
  canonical?: string
  back?: { label?: string; url?: string }
  next?: { title?: string; url?: string } | null
}

type TalkResourceFrontmatter = {
  kind?: string
  label?: string
  meta?: string
  url?: string
}

type TalkTutorialFrontmatter = {
  title?: string
  url?: string
  description?: string
  meta?: string
  thumbnail?: string
}

type TalkFrontmatter = {
  title?: string
  venue?: string
  date?: string
  minutes?: number | string
  stage?: string
  /** Community list KPI — must match src/content/community/{slug}.md */
  impact?: string
  /** Talks list KPI parts — must match src/content/talks/{slug}.md */
  event?: string
  reach?: string
  schemaType?: string
  video?: string
  videoCaption?: string
  image?: string
  imageCaption?: string
  tldr?: string
  tutorials?: TalkTutorialFrontmatter[]
  resources?: TalkResourceFrontmatter[]
  back?: { label?: string; url?: string }
  next?: { title?: string; url?: string } | null
}

type PodcastResourceFrontmatter = {
  kind?: string
  label?: string
  meta?: string
  url?: string
}

type PodcastFrontmatter = {
  title?: string
  show?: string
  episode?: string | number
  date?: string
  minutes?: number | string
  role?: string
  audio?: string
  tldr?: string
  resources?: PodcastResourceFrontmatter[]
  back?: { label?: string; url?: string }
  next?: { title?: string; url?: string } | null
}

type PaperAuthorFrontmatter = {
  name?: string
  affiliations?: Array<number | string>
  corresponding?: boolean
}

type PaperAffiliationFrontmatter = {
  id?: number | string
  name?: string
}

type PaperResourceFrontmatter = {
  kind?: string
  label?: string
  meta?: string
  url?: string
}

type PaperFrameworkFrontmatter = {
  name?: string
  body?: string
}

type PaperCtaFrontmatter = {
  label?: string
  url?: string
}

type PaperCitationMetaFrontmatter = {
  title?: string
  author?: string
  publicationDate?: string
  publisher?: string
  publicUrl?: string
}

type PaperFrontmatter = {
  title?: string
  subtitle?: string
  summary?: string
  byline?: string
  authors?: PaperAuthorFrontmatter[]
  affiliations?: PaperAffiliationFrontmatter[]
  status?: string
  venue?: string
  pages?: string
  doi?: string
  abstract?: string
  abstractLabel?: string
  keywords?: string[]
  plainWords?: string
  framework?: PaperFrameworkFrontmatter[]
  whyHere?: string
  cta?: PaperCtaFrontmatter
  kind?: string
  schemaType?: string
  resources?: PaperResourceFrontmatter[]
  citation?: string
  bibtex?: string
  funding?: string
  description?: string
  ogDescription?: string
  citationMeta?: PaperCitationMetaFrontmatter
  back?: { label?: string; url?: string }
  next?: { title?: string; url?: string } | null
}

type ProductLinkFrontmatter = {
  kind?: string
  label?: string
  meta?: string
  url?: string
}

type ProductFrontmatter = {
  title?: string
  tagline?: string
  /** List KPI parts — must match src/content/products/{slug}.md */
  kind?: string
  metric?: string
  schemaType?: string
  since?: string | number
  version?: string
  license?: string
  downloads?: string
  why?: string
  /** Role line shown on the page; `none` hides it */
  leadership?: string
  /** Tech stack line; `none` hides it */
  stack?: string
  install?: string
  links?: ProductLinkFrontmatter[]
  back?: { label?: string; url?: string }
  next?: { title?: string; url?: string } | null
}

function toPostMeta(data: PostFrontmatter, fallbackTitle: string): PostMeta {
  const canonical = data.canonical?.trim()
  return {
    title: data.title ?? fallbackTitle,
    date: data.date ?? '',
    minutes: Number(data.minutes) || 0,
    deck: data.deck,
    canonical: canonical || undefined,
    back: data.back?.label
      ? {
          label: data.back.label,
          url: data.back.url ?? '/writing',
        }
      : undefined,
    next: data.next?.title
      ? {
          title: data.next.title,
          url: data.next.url ?? '#',
        }
      : null,
  }
}

function toTalkMeta(data: TalkFrontmatter, fallbackTitle: string): TalkMeta {
  const resources: TalkResource[] = Array.isArray(data.resources)
    ? data.resources
        .filter((r): r is TalkResourceFrontmatter & { label: string } => Boolean(r?.label))
        .map((r) => ({
          kind: r.kind ?? 'link',
          label: r.label,
          meta: r.meta,
          url: r.url ?? '#',
        }))
    : []

  const tutorials: TalkTutorial[] = Array.isArray(data.tutorials)
    ? data.tutorials
        .filter(
          (t): t is TalkTutorialFrontmatter & { title: string; url: string } =>
            Boolean(t?.title?.trim() && t?.url?.trim()),
        )
        .map((t) => ({
          title: t.title.trim(),
          url: t.url.trim(),
          description: t.description?.trim() || undefined,
          meta: t.meta?.trim() || undefined,
          thumbnail: t.thumbnail?.trim() || undefined,
        }))
    : []

  const venue = data.venue ?? ''
  const stage = data.stage
  const videoCaption =
    data.videoCaption ??
    ([venue.split(',')[0]?.trim(), stage].filter(Boolean).join(' · ') || undefined)
  const impact = data.impact?.trim()
  // Community: full impact. Talks: reach only (event lives in title/venue).
  const kpi = impact || data.reach?.trim() || data.event?.trim() || undefined
  const schemaType = data.schemaType?.trim() || undefined

  return {
    title: data.title ?? fallbackTitle,
    venue,
    date: data.date ?? '',
    minutes: Number(data.minutes) || 0,
    stage,
    kpi,
    schemaType,
    video: data.video,
    videoCaption,
    image: data.image?.trim() || undefined,
    imageCaption: data.imageCaption?.trim() || undefined,
    tldr: data.tldr,
    tutorials: tutorials.length > 0 ? tutorials : undefined,
    resources: resources.length > 0 ? resources : undefined,
    back: data.back?.label
      ? {
          label: data.back.label,
          url: data.back.url ?? '/talks',
        }
      : undefined,
    next: data.next?.title
      ? {
          title: data.next.title,
          url: data.next.url ?? '#',
        }
      : null,
  }
}

function toPodcastMeta(data: PodcastFrontmatter, fallbackTitle: string): PodcastMeta {
  const resources: PodcastResource[] = Array.isArray(data.resources)
    ? data.resources
        .filter((r): r is PodcastResourceFrontmatter & { label: string } => Boolean(r?.label))
        .map((r) => ({
          kind: r.kind ?? 'link',
          label: r.label,
          meta: r.meta,
          url: r.url ?? '#',
        }))
    : []

  return {
    title: data.title ?? fallbackTitle,
    show: data.show ?? '',
    episode: data.episode != null ? String(data.episode) : undefined,
    date: data.date ?? '',
    minutes: Number(data.minutes) || 0,
    role: data.role,
    audio: data.audio,
    tldr: data.tldr,
    resources: resources.length > 0 ? resources : undefined,
    back: data.back?.label
      ? {
          label: data.back.label,
          url: data.back.url ?? '/podcasts',
        }
      : undefined,
    next: data.next?.title
      ? {
          title: data.next.title,
          url: data.next.url ?? '#',
        }
      : null,
  }
}

function toPaperMeta(data: PaperFrontmatter, fallbackTitle: string): PaperMeta {
  const authors: PaperAuthor[] = Array.isArray(data.authors)
    ? data.authors
        .filter((a): a is PaperAuthorFrontmatter & { name: string } => Boolean(a?.name))
        .map((a) => ({
          name: a.name,
          affiliations: Array.isArray(a.affiliations)
            ? a.affiliations.map((id) => Number(id)).filter((id) => !Number.isNaN(id))
            : [],
          corresponding: Boolean(a.corresponding),
        }))
    : []

  const affiliations: PaperAffiliation[] = Array.isArray(data.affiliations)
    ? data.affiliations
        .filter(
          (a): a is PaperAffiliationFrontmatter & { id: number | string; name: string } =>
            a?.id != null && Boolean(a?.name)
        )
        .map((a) => ({
          id: Number(a.id),
          name: a.name,
        }))
        .filter((a) => !Number.isNaN(a.id))
    : []

  const resources: PaperResource[] = Array.isArray(data.resources)
    ? data.resources
        .filter((r): r is PaperResourceFrontmatter & { label: string } => Boolean(r?.label))
        .map((r) => ({
          kind: r.kind ?? 'link',
          label: r.label,
          meta: r.meta,
          url: r.url ?? '#',
        }))
    : []

  const keywords = Array.isArray(data.keywords)
    ? data.keywords.filter((k): k is string => typeof k === 'string' && Boolean(k))
    : []

  const framework: PaperFrameworkItem[] = Array.isArray(data.framework)
    ? data.framework
        .filter(
          (item): item is PaperFrameworkFrontmatter & { name: string; body: string } =>
            Boolean(item?.name?.trim() && item?.body?.trim()),
        )
        .map((item) => ({
          name: item.name.trim(),
          body: item.body.trim(),
        }))
    : []

  const cta: PaperCta | undefined =
    data.cta?.label?.trim() && data.cta?.url?.trim()
      ? { label: data.cta.label.trim(), url: data.cta.url.trim() }
      : undefined

  const citationMetaRaw = data.citationMeta
  const citationMeta: PaperCitationMeta | undefined =
    citationMetaRaw?.title?.trim() &&
    citationMetaRaw?.author?.trim() &&
    citationMetaRaw?.publicationDate?.trim() &&
    citationMetaRaw?.publisher?.trim() &&
    citationMetaRaw?.publicUrl?.trim()
      ? {
          title: citationMetaRaw.title.trim(),
          author: citationMetaRaw.author.trim(),
          publicationDate: citationMetaRaw.publicationDate.trim(),
          publisher: citationMetaRaw.publisher.trim(),
          publicUrl: citationMetaRaw.publicUrl.trim(),
        }
      : undefined

  return {
    title: data.title ?? fallbackTitle,
    subtitle: data.subtitle,
    summary: data.summary?.trim() || undefined,
    byline: data.byline?.trim() || undefined,
    authors,
    affiliations,
    status: data.status,
    venue: data.venue,
    pages: data.pages,
    doi: data.doi,
    abstract: data.abstract,
    abstractLabel: data.abstractLabel?.trim() || undefined,
    keywords: keywords.length > 0 ? keywords : undefined,
    plainWords: data.plainWords,
    framework: framework.length > 0 ? framework : undefined,
    whyHere: data.whyHere?.trim() || undefined,
    cta,
    kind: data.kind?.trim() || undefined,
    schemaType: data.schemaType?.trim() || undefined,
    resources: resources.length > 0 ? resources : undefined,
    citation: data.citation,
    bibtex: data.bibtex,
    funding: data.funding,
    description: data.description?.trim() || undefined,
    ogDescription: data.ogDescription?.trim() || undefined,
    citationMeta,
    back: data.back?.label
      ? {
          label: data.back.label,
          url: data.back.url ?? '/papers',
        }
      : undefined,
    next: data.next?.title
      ? {
          title: data.next.title,
          url: data.next.url ?? '#',
        }
      : null,
  }
}

/** Frontmatter lines that use the literal `none` to mean "nothing to show". */
function shownOrUndefined(value: unknown): string | undefined {
  if (value == null) return undefined
  const text = String(value).trim()
  return text && text.toLowerCase() !== 'none' ? text : undefined
}

function toProductMeta(data: ProductFrontmatter, fallbackTitle: string): ProductMeta {
  const links: ProductLink[] = Array.isArray(data.links)
    ? data.links
        .filter((l): l is ProductLinkFrontmatter & { label: string } => Boolean(l?.label))
        .map((l) => ({
          kind: l.kind ?? 'link',
          label: l.label,
          meta: l.meta,
          url: l.url ?? '#',
        }))
    : []

  // Detail header: metric only (list still shows kind · metric).
  const kpi = data.metric?.trim() || undefined

  return {
    title: data.title ?? fallbackTitle,
    tagline: data.tagline,
    kpi,
    kind: data.kind?.trim() || undefined,
    schemaType: data.schemaType?.trim() || undefined,
    since: data.since != null ? String(data.since) : undefined,
    version: data.version,
    license: data.license,
    downloads: data.downloads,
    why: data.why,
    role: shownOrUndefined(data.leadership),
    stack: shownOrUndefined(data.stack),
    install: data.install,
    links: links.length > 0 ? links : undefined,
    back: data.back?.label
      ? {
          label: data.back.label,
          url: data.back.url ?? '/products',
        }
      : undefined,
    next: data.next?.title
      ? {
          title: data.next.title,
          url: data.next.url ?? '#',
        }
      : null,
  }
}

export function App() {
  const [pathname, setPathname] = useState(
    () => (typeof window !== 'undefined' ? window.location.pathname : '/')
  )
  const contentUrl = pathToContentUrl(pathname)
  const [html, setHtml] = useState<string>('')
  const [postMeta, setPostMeta] = useState<PostMeta | null>(null)
  const [talkMeta, setTalkMeta] = useState<TalkMeta | null>(null)
  const [podcastMeta, setPodcastMeta] = useState<PodcastMeta | null>(null)
  const [paperMeta, setPaperMeta] = useState<PaperMeta | null>(null)
  const [productMeta, setProductMeta] = useState<ProductMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const skipFocusRef = useRef(true)

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const handleNavigate = (path: string) => {
    window.history.pushState({}, '', path)
    if (path.startsWith('/#') || path === '/' || path.startsWith('/home')) {
      setPathname('/')
      return
    }
    setPathname(path.split('#')[0] || path)
  }

  const isStaticRoute =
    isHomePath(pathname) ||
    isMePath(pathname) ||
    isAwardsPath(pathname) ||
    isEvalsPath(pathname) ||
    Boolean(isSectionIndexPath(pathname))
  const routeSettled = isStaticRoute || !loading

  useEffect(() => {
    if (!routeSettled) return

    // Wait a tick so page meta / h1 from child effects are present.
    const id = window.setTimeout(() => {
      setAnnounce(document.title || pathname)
      if (skipFocusRef.current) {
        skipFocusRef.current = false
        return
      }
      focusMainContent()
    }, 0)

    return () => window.clearTimeout(id)
  }, [pathname, routeSettled, error, postMeta, talkMeta, podcastMeta, paperMeta, productMeta])

  useEffect(() => {
    if (
      isHomePath(pathname) ||
      isMePath(pathname) ||
      isAwardsPath(pathname) ||
      isEvalsPath(pathname) ||
      isSectionIndexPath(pathname)
    ) {
      setLoading(false)
      setError(null)
      setHtml('')
      setPostMeta(null)
      setTalkMeta(null)
      setPodcastMeta(null)
      setPaperMeta(null)
      setProductMeta(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setPostMeta(null)
    setTalkMeta(null)
    setPodcastMeta(null)
    setPaperMeta(null)
    setProductMeta(null)

    fetch(contentUrl)
      .then(async (res) => {
        if (res.status === 404) {
          const notFoundRes = await fetch('/content/404.md')
          if (!notFoundRes.ok) throw new Error('Not found')
          return notFoundRes.text()
        }
        if (!res.ok) throw new Error(`Failed to load: ${res.status}`)
        const text = await res.text()
        if (isHtmlResponse(text)) {
          const notFoundRes = await fetch('/content/404.md')
          if (!notFoundRes.ok) throw new Error('Not found')
          return notFoundRes.text()
        }
        return text
      })
      .then(async (text) => {
        if (cancelled) return

        if (isPostPath(pathname)) {
          const { data, body } = parseFrontmatter<PostFrontmatter>(text)
          const slug = pathname.split('/').filter(Boolean).pop() ?? 'post'
          const meta = toPostMeta(data, slug)
          const result = marked(body)
          const rendered = result instanceof Promise ? await result : result
          if (cancelled) return
          setPostMeta(meta)
          setHtml(externalLinksNewTab(typeof rendered === 'string' ? rendered : ''))
          return
        }

        if (isTalkPath(pathname)) {
          const { data, body } = parseFrontmatter<TalkFrontmatter>(text)
          const slug = pathname.split('/').filter(Boolean).pop() ?? 'talk'
          const meta = toTalkMeta(data, slug)
          const result = marked(body)
          const rendered = result instanceof Promise ? await result : result
          if (cancelled) return
          setTalkMeta(meta)
          setHtml(externalLinksNewTab(typeof rendered === 'string' ? rendered : ''))
          return
        }

        if (isPodcastPath(pathname)) {
          const { data, body } = parseFrontmatter<PodcastFrontmatter>(text)
          const slug = pathname.split('/').filter(Boolean).pop() ?? 'podcast'
          const meta = toPodcastMeta(data, slug)
          const result = marked(body)
          const rendered = result instanceof Promise ? await result : result
          if (cancelled) return
          setPodcastMeta(meta)
          setHtml(externalLinksNewTab(typeof rendered === 'string' ? rendered : ''))
          return
        }

        if (isPaperPath(pathname)) {
          const { data } = parseFrontmatter<PaperFrontmatter>(text)
          const slug = pathname.split('/').filter(Boolean).pop() ?? 'paper'
          const indexKind = getSection('papers')?.items.find((i) => i.slug === slug)
            ?.kind
          const meta = toPaperMeta(
            {
              ...data,
              kind: data.kind?.trim() || indexKind,
            },
            slug
          )
          if (cancelled) return
          setPaperMeta(meta)
          setHtml('')
          return
        }

        if (isProductPath(pathname)) {
          const { data, body } = parseFrontmatter<ProductFrontmatter>(text)
          const slug = pathname.split('/').filter(Boolean).pop() ?? 'product'
          const meta = toProductMeta(data, slug)
          const result = marked(body)
          const rendered = result instanceof Promise ? await result : result
          if (cancelled) return
          setProductMeta(meta)
          setHtml(externalLinksNewTab(typeof rendered === 'string' ? rendered : ''))
          return
        }

        const result = marked(text)
        const rendered = result instanceof Promise ? await result : result
        if (cancelled) return
        setHtml(externalLinksNewTab(typeof rendered === 'string' ? rendered : ''))
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [contentUrl, pathname])

  let page: ComponentChildren = null

  if (isHomePath(pathname)) {
    page = <HomePage onNavigate={handleNavigate} />
  } else if (isMePath(pathname)) {
    page = <MePage onNavigate={handleNavigate} />
  } else if (isAwardsPath(pathname)) {
    page = <AwardsPage onNavigate={handleNavigate} />
  } else if (isEvalsPath(pathname)) {
    page = <EvalsPage />
  } else {
    const sectionIndexId = isSectionIndexPath(pathname)
    if (sectionIndexId) {
      page = (
        <SectionIndexPage
          sectionId={sectionIndexId}
          onNavigate={handleNavigate}
        />
      )
    } else if (loading) {
      page = (
        <div class="page">
          <Breadcrumb pathname={pathname} onNavigate={handleNavigate} />
          <div class="state state-loading" role="status" aria-live="polite">
            Loading…
          </div>
        </div>
      )
    } else if (error) {
      page = (
        <div class="page">
          <Breadcrumb pathname={pathname} onNavigate={handleNavigate} />
          <div class="state state-error" role="alert">
            {error}
          </div>
        </div>
      )
    } else if (isPostPath(pathname) && postMeta) {
      page = <PostPage meta={postMeta} html={html} onNavigate={handleNavigate} />
    } else if (isTalkPath(pathname) && talkMeta) {
      page = <TalkPage meta={talkMeta} html={html} onNavigate={handleNavigate} />
    } else if (isPodcastPath(pathname) && podcastMeta) {
      page = (
        <PodcastPage meta={podcastMeta} html={html} onNavigate={handleNavigate} />
      )
    } else if (isPaperPath(pathname) && paperMeta) {
      page = <PaperPage meta={paperMeta} onNavigate={handleNavigate} />
    } else if (isProductPath(pathname) && productMeta) {
      page = (
        <ProductPage meta={productMeta} html={html} onNavigate={handleNavigate} />
      )
    } else {
      page = (
        <div class="page">
          <Breadcrumb pathname={pathname} onNavigate={handleNavigate} />
          <MarkdownViewer html={html} />
        </div>
      )
    }
  }

  return <AppShell announce={announce}>{page}</AppShell>
}
