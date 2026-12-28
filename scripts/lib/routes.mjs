import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { firstNonEmpty, parseFrontmatter } from './frontmatter.mjs'
import {
  buildPaperCitationTags,
  buildPaperRevisions,
  derivePaperDescription,
} from '../../src/lib/paperMeta.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(__dirname, '../..')
export const SITE_ORIGIN = 'https://alesanchezr.com'
export const DEFAULT_IMAGE = `${SITE_ORIGIN}/og.png`

export const DEFERRED_SECTIONS = new Set(['bets', 'causes'])
export const PREVIEW_SECTIONS = [
  'papers',
  'writing',
  'products',
  'podcasts',
  'talks',
  'community',
]
export const SECTION_ORDER = [
  'me',
  'papers',
  'writing',
  'products',
  'podcasts',
  'talks',
  'community',
  'awards',
]

function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8')
}

function listMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => path.join(dir, name))
}

function loadSite() {
  const raw = readFile(path.join(ROOT, 'src/content/site.md'))
  const { data } = parseFrontmatter(raw)
  return {
    name: data.name ?? 'Alejandro Sánchez',
    headline: data.headline ?? '',
    oneliner: data.oneliner ?? '',
    footer: Array.isArray(data.footer) ? data.footer : [],
  }
}

function loadMe(site) {
  const raw = readFile(path.join(ROOT, 'src/content/me/_meta.md'))
  const { data, body } = parseFrontmatter(raw)
  return {
    label: data.label ?? 'me',
    hover: data.hover ?? '',
    photo: data.photo?.trim() || undefined,
    name: data.name?.trim() || site.name,
    headline: data.headline?.trim() || site.headline,
    bio: body.trim(),
    now: data.now?.trim() || '',
    based: data.based?.trim() || '',
    ask: data.ask?.trim() || '',
    skip: data.skip?.trim() || '',
    write: data.write?.trim() || '',
  }
}

function loadSectionBucket(sectionId) {
  const dir = path.join(ROOT, 'src/content', sectionId)
  const files = listMarkdownFiles(dir)
  let meta = {}
  const items = []

  for (const filePath of files) {
    const filename = path.basename(filePath)
    const raw = readFile(filePath)
    const { data, body } = parseFrontmatter(raw)
    if (filename === '_meta.md') {
      meta = data
      continue
    }
    if (data.draft === true) continue

    const slug = filename.replace(/\.md$/, '')
    items.push({ slug, data, body, filePath })
  }

  const pinOrder = Array.isArray(meta.order)
    ? meta.order.map((slug) => String(slug).trim()).filter(Boolean)
    : []
  const pinIndex = new Map(pinOrder.map((slug, i) => [slug, i]))

  items.sort((a, b) => {
    const aPin = pinIndex.has(a.slug) ? pinIndex.get(a.slug) : Number.POSITIVE_INFINITY
    const bPin = pinIndex.has(b.slug) ? pinIndex.get(b.slug) : Number.POSITIVE_INFINITY
    if (aPin !== bPin) return aPin - bPin
    const yearDiff = Number(b.data.year ?? 0) - Number(a.data.year ?? 0)
    if (yearDiff !== 0) return yearDiff
    return a.slug.localeCompare(b.slug)
  })

  return {
    id: sectionId,
    label: meta.label ?? sectionId,
    hover: meta.hover ?? '',
    intro: meta.intro?.trim() || '',
    items,
  }
}

function markdownPathForUrl(urlPath) {
  const clean = urlPath.replace(/^\//, '')
  if (!clean) return null
  const candidate = path.join(ROOT, 'public/content', `${clean}.md`)
  return fs.existsSync(candidate) ? `/content/${clean}.md` : null
}

function absoluteUrl(pathname) {
  if (!pathname || pathname === '/') return `${SITE_ORIGIN}/`
  return `${SITE_ORIGIN}${pathname.startsWith('/') ? pathname : `/${pathname}`}`
}

function descriptionFromDetail(data, site) {
  return firstNonEmpty(
    data.description,
    data.plainWords,
    data.deck,
    data.tldr,
    data.tagline,
    data.abstract,
    data.blurb,
    site.oneliner
  )
}

/**
 * @returns {{
 *   site: object,
 *   me: object,
 *   sections: object[],
 *   routes: Array<{
 *     path: string,
 *     title: string,
 *     description: string,
 *     citationTags?: Array<{ name: string, content: string }>,
 *     canonical: string,
 *     markdownPath?: string | null,
 *     type: string,
 *     sectionId?: string,
 *     slug?: string,
 *   }>
 * }}
 */
export function collectRoutes() {
  const site = loadSite()
  const me = loadMe(site)
  const sections = SECTION_ORDER.filter((id) => !DEFERRED_SECTIONS.has(id)).map(
    (id) => loadSectionBucket(id)
  )

  const routes = []
  const seen = new Set()

  function addRoute(route) {
    if (seen.has(route.path)) return
    seen.add(route.path)
    routes.push(route)
  }

  addRoute({
    path: '/',
    title: site.name,
    description: firstNonEmpty(
      `${site.headline}. ${site.oneliner}`,
      site.headline,
      site.oneliner
    ),
    canonical: absoluteUrl('/'),
    markdownPath: null,
    type: 'home',
  })

  addRoute({
    path: '/me',
    title: `${me.name} · me`,
    description: firstNonEmpty(me.headline, site.oneliner),
    canonical: absoluteUrl('/me'),
    markdownPath: null,
    type: 'me',
  })

  addRoute({
    path: '/awards',
    title: `Awards · ${site.name}`,
    description: firstNonEmpty(
      sections.find((s) => s.id === 'awards')?.intro,
      sections.find((s) => s.id === 'awards')?.hover,
      site.oneliner
    ),
    canonical: absoluteUrl('/awards'),
    markdownPath: null,
    type: 'awards',
    sectionId: 'awards',
  })

  addRoute({
    path: '/evals',
    title: `Evals · ${site.name}`,
    description:
      'Agent quality on this repo’s content conventions — reports from the eval harness.',
    canonical: absoluteUrl('/evals'),
    markdownPath: null,
    type: 'evals',
  })

  const trustPages = [
    {
      path: '/about',
      title: `About · ${site.name}`,
      description: firstNonEmpty(me.headline, site.oneliner),
      markdownPath: '/content/about.md',
    },
    {
      path: '/contact',
      title: `Contact · ${site.name}`,
      description: 'How to reach Alejandro Sánchez.',
      markdownPath: '/content/contact.md',
    },
    {
      path: '/privacy',
      title: `Privacy · ${site.name}`,
      description: 'Privacy policy for alesanchezr.com.',
      markdownPath: '/content/privacy.md',
    },
    {
      path: '/docs',
      title: `Agent docs / API · ${site.name}`,
      description:
        'How agents fetch markdown and use the public MCP on alesanchezr.com.',
      markdownPath: '/content/docs.md',
    },
    {
      path: '/mcp',
      title: `MCP · screen Alejandro Sánchez`,
      description:
        'Public Model Context Protocol server for recruiter and agent screening of Alejandro Sánchez.',
      markdownPath: '/content/mcp.md',
    },
  ]

  for (const page of trustPages) {
    addRoute({
      path: page.path,
      title: page.title,
      description: page.description,
      canonical: absoluteUrl(page.path),
      markdownPath: page.markdownPath,
      type: 'trust',
    })
  }

  for (const sectionId of PREVIEW_SECTIONS) {
    const section = sections.find((s) => s.id === sectionId)
    addRoute({
      path: `/${sectionId}`,
      title: `${section?.label ?? sectionId} · ${site.name}`,
      description: firstNonEmpty(section?.intro, section?.hover, site.oneliner),
      canonical: absoluteUrl(`/${sectionId}`),
      markdownPath: null,
      type: 'section',
      sectionId,
    })
  }

  for (const section of sections) {
    if (section.id === 'me') continue

    for (const item of section.items) {
      const url = String(item.data.url ?? '').trim()
      // Awards are usually external announcement links; only in-site
      // `/awards/{slug}` fallbacks get detail routes.
      if (!url.startsWith('/')) continue
      if (section.id === 'awards' && !url.startsWith('/awards/')) continue

      const pathname = url.split('#')[0] || url
      const markdownPath = markdownPathForUrl(pathname)
      let detailData = item.data
      if (markdownPath) {
        const abs = path.join(ROOT, 'public', markdownPath.replace(/^\//, ''))
        if (fs.existsSync(abs)) {
          const { data } = parseFrontmatter(readFile(abs))
          detailData = { ...item.data, ...data }
        }
      }

      const title = firstNonEmpty(detailData.title, item.data.title, item.slug)
      const canonical = firstNonEmpty(
        detailData.canonical,
        absoluteUrl(pathname)
      )

      let type = 'detail'
      if (pathname.startsWith('/posts/')) type = 'post'
      else if (
        pathname.startsWith('/talks/') ||
        pathname.startsWith('/community/') ||
        pathname.startsWith('/awards/')
      )
        type = 'talk'
      else if (pathname.startsWith('/podcasts/')) type = 'podcast'
      else if (pathname.startsWith('/papers/')) type = 'paper'
      else if (pathname.startsWith('/products/')) type = 'product'

      const description =
        type === 'paper'
          ? firstNonEmpty(derivePaperDescription(detailData), site.oneliner)
          : descriptionFromDetail(detailData, site)
      const citationTags =
        type === 'paper' ? buildPaperCitationTags(detailData) : undefined

      addRoute({
        path: pathname,
        title,
        description,
        citationTags,
        canonical,
        markdownPath,
        type,
        sectionId: section.id,
        slug: item.slug,
      })

      // Older paper versions: /papers/{slug}/v{n}, canonical → latest.
      if (type === 'paper') {
        for (const rev of buildPaperRevisions(item.slug, detailData)) {
          if (rev.current) continue
          const revMarkdown = markdownPathForUrl(rev.url)
          if (!revMarkdown) {
            throw new Error(
              `Paper ${item.slug} lists revision v${rev.version} but public/content${rev.url}.md is missing`
            )
          }
          const abs = path.join(ROOT, 'public', revMarkdown.replace(/^\//, ''))
          const { data: revData } = parseFrontmatter(readFile(abs))
          const revDetail = { ...item.data, ...revData }
          addRoute({
            path: rev.url,
            title: `${firstNonEmpty(revDetail.title, title)} (v${rev.version})`,
            description: firstNonEmpty(
              derivePaperDescription(revDetail),
              description
            ),
            canonical,
            markdownPath: revMarkdown,
            type: 'paper',
            sectionId: section.id,
            slug: item.slug,
            paperVersion: rev.version,
            latestPaper: {
              url: pathname,
              version: detailData.version,
              date: detailData.date,
            },
          })
        }
      }
    }
  }

  return { site, me, sections, routes }
}
