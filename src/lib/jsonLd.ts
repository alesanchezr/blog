/** Schema.org JSON-LD builders shared by prerender and the SPA. */

export const SITE_ORIGIN = 'https://alesanchezr.com'
export const DEFAULT_IMAGE = `${SITE_ORIGIN}/og.png`
export const JSON_LD_SCRIPT_ID = 'page-json-ld'

export const SCHEMA_TYPE_ALLOWLIST = [
  'BlogPosting',
  'Article',
  'CreativeWork',
  'Event',
  'PodcastEpisode',
  'SoftwareApplication',
  'SoftwareSourceCode',
  'Dataset',
] as const

export type SchemaType = (typeof SCHEMA_TYPE_ALLOWLIST)[number]

const ALLOWLIST_SET = new Set<string>(SCHEMA_TYPE_ALLOWLIST)

type JsonLdNode = Record<string, unknown>
type JsonLdGraph = { '@context': string; '@graph': JsonLdNode[] }

type FooterLink = { url?: string }
type SiteLike = {
  name?: string
  headline?: string
  oneliner?: string
  description?: string
  footer?: FooterLink[]
}
type MeLike = {
  name?: string
  headline?: string
  photo?: string
  write?: string
  based?: string
}
type SectionItem = { slug: string; data: Record<string, unknown> }
type SectionLike = {
  id: string
  label: string
  intro?: string
  hover?: string
  items: SectionItem[]
}
type RouteLike = {
  path: string
  title: string
  description?: string
  canonical?: string
  type: string
  sectionId?: string
  slug?: string
}
type ProductLinkLike = { kind?: string; url?: string }

const MONTHS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

/** Parse a human date into YYYY-MM-DD when a specific calendar day is present. */
export function parseLooseDate(input: unknown): string | null {
  if (input == null) return null
  const raw = String(input).trim()
  if (!raw) return null

  if (/[–—]/.test(raw) || /\bto\b/i.test(raw) || /\bongoing\b/i.test(raw)) {
    return null
  }
  if (/^since\b/i.test(raw)) return null

  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) {
    const m = Number(iso[2])
    const d = Number(iso[3])
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${iso[1]}-${iso[2]}-${iso[3]}`
    }
    return null
  }

  const mdy = raw.match(
    /^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/
  )
  if (mdy) {
    const month = MONTHS[mdy[1].toLowerCase()]
    const day = Number(mdy[2])
    const year = Number(mdy[3])
    if (month && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
    return null
  }

  const dmy = raw.match(
    /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})$/
  )
  if (dmy) {
    const day = Number(dmy[1])
    const month = MONTHS[dmy[2].toLowerCase()]
    const year = Number(dmy[3])
    if (month && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
    return null
  }

  return null
}

export function isAllowedSchemaType(value: unknown): value is SchemaType {
  return typeof value === 'string' && ALLOWLIST_SET.has(value)
}

export function resolveSchemaType({
  sectionId,
  schemaType,
  paperKind,
}: {
  sectionId?: string | null
  schemaType?: string | null
  paperKind?: string | null
} = {}): string {
  const trimmed =
    typeof schemaType === 'string' && schemaType.trim()
      ? schemaType.trim()
      : null

  if (trimmed) {
    if (!isAllowedSchemaType(trimmed)) {
      throw new Error(`schemaType "${trimmed}" is not in the allowlist`)
    }
    return trimmed
  }

  if (sectionId === 'community') {
    throw new Error('community detail requires schemaType')
  }

  switch (sectionId) {
    case 'writing':
    case 'posts':
      return 'BlogPosting'
    case 'podcasts':
      return 'PodcastEpisode'
    case 'products':
      return 'SoftwareApplication'
    case 'papers':
      return String(paperKind ?? '').trim() === 'dataset' ? 'Dataset' : 'Article'
    case 'talks':
    case 'awards':
    default:
      return 'CreativeWork'
  }
}

function absoluteUrl(pathnameOrUrl: unknown): string {
  if (!pathnameOrUrl) return SITE_ORIGIN
  const s = String(pathnameOrUrl).trim()
  if (/^https?:\/\//i.test(s)) return s
  if (s.startsWith('/')) {
    return s === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${s}`
  }
  return `${SITE_ORIGIN}/${s}`
}

function absAsset(pathOrUrl: unknown): string | undefined {
  if (!pathOrUrl) return undefined
  const s = String(pathOrUrl).trim()
  if (!s) return undefined
  if (/^https?:\/\//i.test(s)) return s
  return absoluteUrl(s.startsWith('/') ? s : `/${s}`)
}

const DEFAULT_KNOWS_ABOUT = [
  'LearnPack',
  'Caxton',
  'AI education',
  'AI enablement',
  'developer communities',
  'technical curriculum',
]

export function personNode({
  name = 'Alejandro Sánchez',
  headline,
  photo,
  write,
  based,
  footer = [],
  knowsAbout = DEFAULT_KNOWS_ABOUT,
}: {
  name?: string
  headline?: string
  photo?: string
  write?: string
  based?: string
  footer?: FooterLink[]
  knowsAbout?: string[]
} = {}): JsonLdNode {
  const sameAs = (footer ?? [])
    .map((link) => String(link?.url ?? '').trim())
    .filter((url) => /^https?:\/\//i.test(url))

  const node: JsonLdNode = {
    '@type': 'Person',
    '@id': `${SITE_ORIGIN}/me#person`,
    name,
    url: `${SITE_ORIGIN}/me`,
  }
  if (headline) node.description = headline
  if (knowsAbout?.length) node.knowsAbout = knowsAbout
  const image = absAsset(photo)
  if (image) node.image = image
  if (based) {
    node.homeLocation = {
      '@type': 'Place',
      name: based,
    }
  }
  const email = String(write ?? '').trim()
  if (/^mailto:/i.test(email)) {
    node.email = email.replace(/^mailto:/i, '')
  } else if (email.includes('@') && !/^https?:/i.test(email)) {
    node.email = email
  }
  if (sameAs.length) node.sameAs = sameAs
  return node
}

export function websiteNode(site: SiteLike = {}): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: site.name ?? 'Alejandro Sánchez',
    url: `${SITE_ORIGIN}/`,
    description: site.description,
    keywords:
      'Alejandro Sánchez, LearnPack, Caxton, AI education, AI enablement',
    publisher: { '@id': `${SITE_ORIGIN}/me#person` },
  }
}

export function breadcrumbList(
  crumbs: Array<{ name: string; path: string }>
): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  }
}

function withGraph(...nodes: Array<JsonLdNode | null | undefined>): JsonLdGraph {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes.filter((n): n is JsonLdNode => Boolean(n)),
  }
}

function videoObject(
  videoUrl: unknown,
  { name, description }: { name?: string; description?: string } = {}
): JsonLdNode | null {
  const contentUrl = String(videoUrl ?? '').trim()
  if (!contentUrl || contentUrl === '#') return null
  const node: JsonLdNode = {
    '@type': 'VideoObject',
    name: name || 'Video',
    contentUrl,
    embedUrl: contentUrl,
  }
  if (description) node.description = description
  return node
}

function authorRef(): JsonLdNode {
  return { '@id': `${SITE_ORIGIN}/me#person` }
}

export function buildHomeJsonLd({
  site,
  me,
}: {
  site: SiteLike
  me: MeLike
}): JsonLdGraph {
  const person = personNode({
    name: me?.name ?? site?.name,
    headline: me?.headline ?? site?.headline,
    photo: me?.photo,
    write: me?.write,
    based: me?.based,
    footer: site?.footer,
  })
  const description = [site?.headline, site?.oneliner].filter(Boolean).join('. ')
  const website = websiteNode({
    name: site?.name,
    description: description || undefined,
  })
  return withGraph(website, person)
}

export function buildMeJsonLd({
  site,
  me,
}: {
  site: SiteLike
  me: MeLike
}): JsonLdGraph {
  return withGraph(
    personNode({
      name: me?.name ?? site?.name,
      headline: me?.headline ?? site?.headline,
      photo: me?.photo,
      write: me?.write,
      based: me?.based,
      footer: site?.footer,
    })
  )
}

export function buildCollectionJsonLd({
  path,
  title,
  description,
  items,
}: {
  path: string
  title: string
  description?: string
  items: Array<{ title: string; url: string }>
}): JsonLdGraph {
  const pageUrl = absoluteUrl(path)
  const list: JsonLdNode = {
    '@type': 'CollectionPage',
    '@id': pageUrl,
    name: title,
    url: pageUrl,
    description: description || undefined,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: (items ?? []).map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.title,
        url: absoluteUrl(item.url),
      })),
    },
  }
  const segment = path.replace(/^\//, '').split('/')[0] || path
  const crumbs = breadcrumbList([
    { name: 'Home', path: '/' },
    { name: segment.charAt(0).toUpperCase() + segment.slice(1), path },
  ])
  return withGraph(list, crumbs)
}

export function buildPostJsonLd({
  title,
  description,
  date,
  canonical,
  path,
  image,
}: {
  title: string
  description?: string
  date?: string
  canonical?: string
  path: string
  image?: string
}): JsonLdGraph {
  const pageUrl = absoluteUrl(path)
  const canonicalUrl = absoluteUrl(canonical || path)
  const datePublished = parseLooseDate(date)
  const article: JsonLdNode = {
    '@type': 'BlogPosting',
    headline: title,
    name: title,
    url: canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': pageUrl,
    },
    author: authorRef(),
    image: absAsset(image) || DEFAULT_IMAGE,
  }
  if (description) article.description = description
  if (datePublished) article.datePublished = datePublished

  return withGraph(
    article,
    breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Writing', path: '/writing' },
      { name: title, path },
    ])
  )
}

export function buildCreativeDetailJsonLd({
  schemaType,
  title,
  description,
  date,
  venue,
  video,
  path,
  sectionPath,
  sectionLabel,
}: {
  schemaType: string
  title: string
  description?: string
  date?: string
  venue?: string
  video?: string
  path: string
  sectionPath: string
  sectionLabel: string
}): JsonLdGraph {
  const pageUrl = absoluteUrl(path)
  const startDate = parseLooseDate(date)
  const node: JsonLdNode = {
    '@type': schemaType,
    name: title,
    url: pageUrl,
  }
  if (description) node.description = description

  if (schemaType === 'Event') {
    if (!startDate) {
      throw new Error(
        `Event schemaType requires a parseable date (got "${date ?? ''}")`
      )
    }
    node.startDate = startDate
    if (venue) {
      node.location = {
        '@type': 'Place',
        name: venue,
      }
    }
  } else if (startDate) {
    node.datePublished = startDate
  }

  const videoNode = videoObject(video, { name: title, description })
  if (videoNode) node.video = videoNode

  return withGraph(
    node,
    breadcrumbList([
      { name: 'Home', path: '/' },
      { name: sectionLabel, path: sectionPath },
      { name: title, path },
    ])
  )
}

export function buildPodcastJsonLd({
  title,
  description,
  show,
  episode,
  date,
  minutes,
  audio,
  path,
}: {
  title: string
  description?: string
  show?: string
  episode?: string | number
  date?: string
  minutes?: number
  audio?: string
  path: string
}): JsonLdGraph {
  const pageUrl = absoluteUrl(path)
  const datePublished = parseLooseDate(date)
  const episodeNode: JsonLdNode = {
    '@type': 'PodcastEpisode',
    name: title,
    url: pageUrl,
  }
  if (description) episodeNode.description = description
  if (episode != null && String(episode).trim()) {
    episodeNode.episodeNumber = String(episode).trim()
  }
  if (datePublished) episodeNode.datePublished = datePublished
  if (minutes && Number(minutes) > 0) {
    episodeNode.timeRequired = `PT${Number(minutes)}M`
  }
  if (show) {
    episodeNode.partOfSeries = {
      '@type': 'PodcastSeries',
      name: show,
    }
  }
  const audioUrl = String(audio ?? '').trim()
  if (audioUrl && audioUrl !== '#') {
    episodeNode.associatedMedia = {
      '@type': 'MediaObject',
      contentUrl: audioUrl,
    }
  }

  return withGraph(
    episodeNode,
    breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Podcasts', path: '/podcasts' },
      { name: title, path },
    ])
  )
}

export function buildPaperJsonLd({
  schemaType,
  title,
  description,
  path,
  venue,
}: {
  schemaType: string
  title: string
  description?: string
  path: string
  venue?: string
}): JsonLdGraph {
  const pageUrl = absoluteUrl(path)
  const node: JsonLdNode = {
    '@type': schemaType,
    name: title,
    url: pageUrl,
    author: authorRef(),
  }
  if (description) node.description = description
  if (venue && /CC BY/i.test(venue)) {
    node.license = 'https://creativecommons.org/licenses/by/4.0/'
  }

  return withGraph(
    node,
    breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Papers', path: '/papers' },
      { name: title, path },
    ])
  )
}

export function buildProductJsonLd({
  schemaType,
  title,
  description,
  path,
  kind,
  links = [],
}: {
  schemaType: string
  title: string
  description?: string
  path: string
  kind?: string
  links?: ProductLinkLike[]
}): JsonLdGraph {
  const pageUrl = absoluteUrl(path)
  const node: JsonLdNode = {
    '@type': schemaType,
    name: title,
    url: pageUrl,
  }
  if (description) node.description = description
  if (kind) node.applicationCategory = kind

  for (const link of links ?? []) {
    const url = String(link?.url ?? '').trim()
    if (!url || url === '#') continue
    const k = String(link?.kind ?? '').toLowerCase()
    if (k === 'github' || /github\.com/i.test(url)) {
      node.codeRepository = url
    }
    if (
      k === 'vs code' ||
      k === 'vscode' ||
      /marketplace\.visualstudio/i.test(url)
    ) {
      node.downloadUrl = url
    }
  }

  return withGraph(
    node,
    breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Products', path: '/products' },
      { name: title, path },
    ])
  )
}

export function buildWebPageJsonLd({
  title,
  description,
  path,
}: {
  title?: string
  description?: string
  path: string
}): JsonLdGraph {
  const pageUrl = absoluteUrl(path)
  const node: JsonLdNode = {
    '@type': 'WebPage',
    name: title || 'Page',
    url: pageUrl,
    description: description || undefined,
  }
  const parts = path.replace(/^\//, '').split('/').filter(Boolean)
  const crumbs = [{ name: 'Home', path: '/' }]
  let acc = ''
  for (const part of parts) {
    acc += `/${part}`
    crumbs.push({
      name: part.charAt(0).toUpperCase() + part.slice(1),
      path: acc,
    })
  }
  return withGraph(node, breadcrumbList(crumbs))
}

export function buildJsonLdForRoute({
  route,
  site,
  me,
  sections = [],
  detail = null,
  paperKind = null,
}: {
  route: RouteLike
  site: SiteLike
  me: MeLike
  sections?: SectionLike[]
  detail?: Record<string, unknown> | null
  paperKind?: string | null
}): JsonLdGraph {
  const data = detail ?? {}
  const description =
    route.description ||
    (typeof data.deck === 'string' ? data.deck : undefined) ||
    (typeof data.tldr === 'string' ? data.tldr : undefined) ||
    (typeof data.tagline === 'string' ? data.tagline : undefined) ||
    (typeof data.abstract === 'string' ? data.abstract : undefined) ||
    (typeof data.plainWords === 'string' ? data.plainWords : undefined)

  switch (route.type) {
    case 'home':
      return buildHomeJsonLd({ site, me })
    case 'me':
      return buildMeJsonLd({ site, me })
    case 'awards': {
      const awards = sections.find((s) => s.id === 'awards')
      const items = (awards?.items ?? []).map((item) => ({
        title: String(item.data.title ?? item.slug),
        url: String(item.data.url ?? `/awards/${item.slug}`),
      }))
      return buildCollectionJsonLd({
        path: '/awards',
        title: awards?.label ?? 'Awards',
        description: awards?.intro || awards?.hover || route.description,
        items,
      })
    }
    case 'section': {
      const section = sections.find((s) => s.id === route.sectionId)
      const items = (section?.items ?? []).map((item) => ({
        title: String(item.data.title ?? item.slug),
        url: String(item.data.url ?? `/${route.sectionId}/${item.slug}`),
      }))
      return buildCollectionJsonLd({
        path: route.path,
        title: section?.label ?? route.sectionId ?? route.title,
        description: section?.intro || section?.hover || route.description,
        items,
      })
    }
    case 'evals':
      return buildWebPageJsonLd({
        title: route.title,
        description: route.description,
        path: route.path,
      })
    case 'post':
      return buildPostJsonLd({
        title: String(data.title ?? route.title),
        description:
          (typeof data.deck === 'string' ? data.deck : undefined) || description,
        date: typeof data.date === 'string' ? data.date : undefined,
        canonical:
          (typeof data.canonical === 'string' ? data.canonical : undefined) ||
          route.canonical,
        path: route.path,
        image: typeof data.image === 'string' ? data.image : undefined,
      })
    case 'talk': {
      const sectionId = route.sectionId ?? 'talks'
      const section = sections.find((s) => s.id === sectionId)
      const schemaType = resolveSchemaType({
        sectionId,
        schemaType:
          typeof data.schemaType === 'string' ? data.schemaType : undefined,
      })
      return buildCreativeDetailJsonLd({
        schemaType,
        title: String(data.title ?? route.title),
        description:
          (typeof data.tldr === 'string' ? data.tldr : undefined) || description,
        date: typeof data.date === 'string' ? data.date : undefined,
        venue: typeof data.venue === 'string' ? data.venue : undefined,
        video: typeof data.video === 'string' ? data.video : undefined,
        path: route.path,
        sectionPath: `/${sectionId}`,
        sectionLabel: section?.label ?? sectionId,
      })
    }
    case 'podcast':
      return buildPodcastJsonLd({
        title: String(data.title ?? route.title),
        description:
          (typeof data.tldr === 'string' ? data.tldr : undefined) || description,
        show: typeof data.show === 'string' ? data.show : undefined,
        episode:
          data.episode != null &&
          (typeof data.episode === 'string' || typeof data.episode === 'number')
            ? data.episode
            : undefined,
        date: typeof data.date === 'string' ? data.date : undefined,
        minutes:
          typeof data.minutes === 'number'
            ? data.minutes
            : Number(data.minutes) || undefined,
        audio: typeof data.audio === 'string' ? data.audio : undefined,
        path: route.path,
      })
    case 'paper': {
      const schemaType = resolveSchemaType({
        sectionId: 'papers',
        schemaType:
          typeof data.schemaType === 'string' ? data.schemaType : undefined,
        paperKind:
          paperKind ?? (typeof data.kind === 'string' ? data.kind : null),
      })
      return buildPaperJsonLd({
        schemaType,
        title: String(data.title ?? route.title),
        // Prefer short meta (description / summary / plainWords via route.description)
        // over the full abstract so summary-style papers stay scannable in JSON-LD.
        description:
          (typeof data.description === 'string' ? data.description : undefined) ||
          (typeof data.summary === 'string' ? data.summary : undefined) ||
          (typeof data.plainWords === 'string' ? data.plainWords : undefined) ||
          description,
        path: route.path,
        venue: typeof data.venue === 'string' ? data.venue : undefined,
      })
    }
    case 'product': {
      const schemaType = resolveSchemaType({
        sectionId: 'products',
        schemaType:
          typeof data.schemaType === 'string' ? data.schemaType : undefined,
      })
      return buildProductJsonLd({
        schemaType,
        title: String(data.title ?? route.title),
        description:
          (typeof data.tagline === 'string' ? data.tagline : undefined) ||
          (typeof data.why === 'string' ? data.why : undefined) ||
          description,
        path: route.path,
        kind: typeof data.kind === 'string' ? data.kind : undefined,
        links: Array.isArray(data.links)
          ? (data.links as ProductLinkLike[])
          : undefined,
      })
    }
    default:
      return buildWebPageJsonLd({
        title: route.title,
        description: route.description,
        path: route.path,
      })
  }
}

export function serializeJsonLd(graph: object | object[]): string {
  return JSON.stringify(graph).replace(/</g, '\\u003c')
}
