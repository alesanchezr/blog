import fs from 'node:fs'
import path from 'node:path'
import { marked } from 'marked'
import {
  collectRoutes,
  DEFAULT_IMAGE,
  PREVIEW_SECTIONS,
  ROOT,
  SITE_ORIGIN,
} from './lib/routes.mjs'
import { escapeHtml, firstNonEmpty, parseFrontmatter } from './lib/frontmatter.mjs'
import {
  buildJsonLdForRoute,
  JSON_LD_SCRIPT_ID,
  serializeJsonLd,
} from '../src/lib/jsonLd.ts'
import { preparePostHtml, shouldShowToc } from '../src/lib/toc.ts'
import { enhanceMarkdownHtml } from '../src/lib/markdownEnhance.ts'
import {
  buildPaperRevisions,
  formatRevisionDate,
} from '../src/lib/paperMeta.ts'

const distDir = path.join(ROOT, 'dist')

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8')
}

function joinMeta(parts) {
  return parts
    .map((p) => (p == null ? '' : String(p).trim()))
    .filter(Boolean)
    .join(' · ')
}

function formatPreviewMeta(sectionId, item) {
  const data = item.data ?? {}
  switch (sectionId) {
    case 'products':
      return joinMeta([
        data.kind,
        data.metric,
        data.status && data.status !== 'active' ? data.status : undefined,
      ])
    case 'writing':
      return joinMeta([
        Array.isArray(data.topics) ? data.topics.join(', ') : undefined,
        data.minutes != null && data.minutes !== '' ? `${data.minutes} min` : undefined,
        data.date,
      ])
    case 'papers':
      return joinMeta([data.kind, data.outlet, data.signal])
    case 'talks':
      return joinMeta([data.event, data.reach])
    case 'podcasts':
      return joinMeta([
        data.role,
        data.show,
        data.episode != null && data.episode !== '' ? `Ep. ${data.episode}` : undefined,
        data.minutes != null && data.minutes !== '' ? `${data.minutes} min` : undefined,
      ])
    case 'community':
      return joinMeta([data.impact])
    default:
      return joinMeta([data.venue, data.year])
  }
}

function mdToHtml(markdown) {
  if (!markdown?.trim()) return ''
  return enhanceMarkdownHtml(marked.parse(markdown, { async: false }))
}

function footerHtml(site) {
  const links = (site.footer ?? [])
    .map(
      (link) =>
        `<a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a>`
    )
    .join('\n')
  return `<footer class="prerender-footer">${links}</footer>`
}

function loadDetail(route) {
  if (!route.markdownPath) return null
  const abs = path.join(ROOT, 'public', route.markdownPath.replace(/^\//, ''))
  if (!fs.existsSync(abs)) return null
  return parseFrontmatter(read(abs))
}

function renderHome({ site, sections }) {
  const preview = PREVIEW_SECTIONS.map((id) => {
    const section = sections.find((s) => s.id === id)
    if (!section) return ''
    const items = section.items
      .slice(0, 3)
      .map((item) => {
        const href = String(item.data.url ?? '#').trim() || '#'
        const meta = formatPreviewMeta(id, item)
        return `<li><a href="${escapeHtml(href)}">${escapeHtml(item.data.title ?? item.slug)}</a>${
          meta ? ` <span>${escapeHtml(meta)}</span>` : ''
        }</li>`
      })
      .join('')
    return `<section>
  <h2><a href="/${escapeHtml(id)}">${escapeHtml(section.label)}</a></h2>
  <p>${escapeHtml(section.hover)}</p>
  <ul>${items}</ul>
</section>`
  }).join('\n')

  return `<main class="prerender home">
  <h1>${escapeHtml(site.name)}</h1>
  <p>${escapeHtml(site.headline)}</p>
  <p>${escapeHtml(site.oneliner)}</p>
  <p><a href="/me">me</a> · <a href="/awards">awards</a></p>
  ${preview}
  ${footerHtml(site)}
</main>`
}

function renderMe({ site, me }) {
  const facts = [
    ['now', me.now],
    ['based', me.based],
    ['ask me', me.ask],
    ['skip', me.skip],
  ]
    .filter(([, value]) => value)
    .map(
      ([label, value]) =>
        `<p><strong>${escapeHtml(label)}</strong> ${escapeHtml(value)}</p>`
    )
    .join('\n')

  return `<article class="prerender me">
  <p><a href="/">← back to home</a></p>
  <h1>${escapeHtml(me.name)}</h1>
  <p>${escapeHtml(me.headline)}</p>
  <div>${mdToHtml(me.bio)}</div>
  ${facts}
  ${footerHtml(site)}
</article>`
}

function renderAwards({ site, sections }) {
  const section = sections.find((s) => s.id === 'awards')
  const rows = (section?.items ?? [])
    .map((item) => {
      const title = escapeHtml(item.data.title ?? item.slug)
      const year = escapeHtml(String(item.data.year ?? ''))
      const venue = escapeHtml(item.data.venue ?? '')
      const blurb = item.data.blurb
        ? `<p>${escapeHtml(item.data.blurb)}</p>`
        : ''
      const url = String(item.data.url ?? '').trim()
      const link =
        url && url !== '#'
          ? `<p><a href="${escapeHtml(url)}">${title}</a></p>`
          : `<p>${title}</p>`
      return `<li>${link}<p>${year}${venue ? ` · ${venue}` : ''}</p>${blurb}</li>`
    })
    .join('\n')

  return `<article class="prerender awards">
  <p><a href="/">← back to home</a></p>
  <h1>${escapeHtml(section?.label ?? 'awards')}</h1>
  ${section?.intro ? `<p>${escapeHtml(section.intro)}</p>` : ''}
  <ul>${rows}</ul>
  ${footerHtml(site)}
</article>`
}

function renderSection({ site, sections, route }) {
  const section = sections.find((s) => s.id === route.sectionId)
  const rows = (section?.items ?? [])
    .map((item) => {
      const href = String(item.data.url ?? '#').trim() || '#'
      const meta = formatPreviewMeta(route.sectionId, item)
      const year = item.data.year != null ? String(item.data.year) : ''
      const leadership = String(item.data.leadership ?? '').trim()
      const role =
        route.sectionId === 'products' && leadership && leadership.toLowerCase() !== 'none'
          ? `\n  <span>${escapeHtml(leadership)}</span>`
          : ''
      return `<li>
  <a href="${escapeHtml(href)}">${escapeHtml(item.data.title ?? item.slug)}</a>
  <span>${escapeHtml(joinMeta([year, meta]))}</span>${role}
</li>`
    })
    .join('\n')

  return `<article class="prerender section">
  <p><a href="/#${escapeHtml(route.sectionId)}">← back to home</a></p>
  <h1>${escapeHtml(section?.label ?? route.sectionId)}</h1>
  ${section?.intro ? `<p>${escapeHtml(section.intro)}</p>` : ''}
  <ul>${rows}</ul>
  ${footerHtml(site)}
</article>`
}

function renderPostToc(toc) {
  if (!toc.length) return ''
  const items = toc
    .map((entry) => {
      const depthClass =
        entry.depth === 3 ? ' class="post__toc-item post__toc-item--h3"' : ' class="post__toc-item"'
      return `<li${depthClass}><a href="#${escapeHtml(entry.id)}">${escapeHtml(entry.text)}</a></li>`
    })
    .join('\n')
  return `<nav class="post__toc" aria-label="Table of contents">
  <p class="post__toc-label">contents</p>
  <ol class="post__toc-list">
${items}
  </ol>
</nav>`
}

function renderPost(route, detail, site) {
  const data = detail?.data ?? {}
  const minutes = Number(data.minutes) || 0
  const metaLine = joinMeta([
    data.date,
    data.minutes != null && data.minutes !== '' ? `${data.minutes} min read` : '',
  ])
  const prepared = preparePostHtml(mdToHtml(detail?.body ?? ''))
  const tocHtml = shouldShowToc(minutes, prepared.toc)
    ? renderPostToc(prepared.toc)
    : ''
  return `<article class="prerender post">
  <p><a href="/writing">← back to writing</a></p>
  <h1>${escapeHtml(route.title)}</h1>
  ${metaLine ? `<p>${escapeHtml(metaLine)}</p>` : ''}
  ${data.deck ? `<p class="post__deck">${escapeHtml(data.deck)}</p>` : ''}
  ${tocHtml}
  <div class="post__body markdown-body">${prepared.html}</div>
  ${footerHtml(site)}
</article>`
}

function renderTalk(route, detail, site) {
  const data = detail?.data ?? {}
  const back =
    route.path.startsWith('/community/') ? '/community' : '/talks'
  const metaLine = joinMeta([data.venue, data.date, data.stage, data.minutes])
  return `<article class="prerender talk">
  <p><a href="${back}">← back to ${back === '/community' ? 'community' : 'talks'}</a></p>
  <h1>${escapeHtml(route.title)}</h1>
  ${metaLine ? `<p>${escapeHtml(metaLine)}</p>` : ''}
  ${data.tldr ? `<p><strong>tl;dr</strong> ${escapeHtml(data.tldr)}</p>` : ''}
  <div>${mdToHtml(detail?.body ?? '')}</div>
  ${footerHtml(site)}
</article>`
}

function renderPodcast(route, detail, site) {
  const data = detail?.data ?? {}
  const metaLine = joinMeta([data.show, data.episode, data.date, data.role])
  return `<article class="prerender podcast">
  <p><a href="/podcasts">← back to podcasts</a></p>
  <h1>${escapeHtml(route.title)}</h1>
  ${metaLine ? `<p>${escapeHtml(metaLine)}</p>` : ''}
  ${data.tldr ? `<p><strong>tl;dr</strong> ${escapeHtml(data.tldr)}</p>` : ''}
  <div>${mdToHtml(detail?.body ?? '')}</div>
  ${footerHtml(site)}
</article>`
}

function abstractParagraphsHtml(abstract) {
  return String(abstract)
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('\n  ')
}

function resourceAvailable(url) {
  return Boolean(url) && url !== '#'
}

function renderPaper(route, detail, site) {
  const data = detail?.data ?? {}
  const authors = Array.isArray(data.authors)
    ? data.authors.filter((a) => a?.name)
    : []
  const affiliations = Array.isArray(data.affiliations)
    ? data.affiliations.filter((a) => a?.name)
    : []
  const resources = Array.isArray(data.resources) ? data.resources : []
  const primary = resources[0]
  const remaining = resources.slice(1)
  const keywords = Array.isArray(data.keywords)
    ? data.keywords.filter((k) => typeof k === 'string' && k)
    : []
  const highlights = Array.isArray(data.highlights)
    ? data.highlights.filter((item) => item?.name && item?.body)
    : []
  const abstract = firstNonEmpty(data.abstract, '')
  const note = firstNonEmpty(data.note, '')

  const venueHead = [data.status, data.venue].filter(Boolean).join(' ')
  const venueParts = [
    venueHead,
    data.pages ? `pp. ${data.pages}` : '',
    data.doi ? `doi:${data.doi}` : '',
  ].filter(Boolean)

  const authorsHtml = authors.length
    ? `<ul aria-label="Authors">
    ${authors
      .map((a) => `<li>${escapeHtml(a.name)}</li>`)
      .join('\n    ')}
  </ul>`
    : ''

  const affiliationsHtml = affiliations.length
    ? `<ul aria-label="Affiliations">
    ${affiliations
      .map((a) => `<li>${escapeHtml(a.name)}</li>`)
      .join('\n    ')}
  </ul>`
    : ''

  const primaryHtml = primary
    ? resourceAvailable(primary.url)
      ? `<p><a href="${escapeHtml(primary.url)}">${escapeHtml(primary.label || primary.kind || 'Resource')}</a>${primary.meta ? ` <span>${escapeHtml(primary.meta)}</span>` : ''}</p>`
      : `<p>${escapeHtml(primary.label || primary.kind || 'Resource')}</p>`
    : ''

  const abstractHtml = abstract
    ? `<section>
  <h2>Abstract</h2>
  ${abstractParagraphsHtml(abstract)}
</section>`
    : ''

  const keywordsHtml = keywords.length
    ? `<p><strong>keywords:</strong> ${escapeHtml(keywords.join(', '))}</p>`
    : ''

  const plainWordsHtml = data.plainWords
    ? `<p><strong>in plain words</strong> ${escapeHtml(
        String(data.plainWords).replace(/\s+/g, ' ').trim()
      )}</p>`
    : ''

  const highlightsHtml = highlights.length
    ? `<section>
  <h2>highlights</h2>
  <ul>
    ${highlights
      .map(
        (item) =>
          `<li><strong>${escapeHtml(item.name)}.</strong> ${escapeHtml(
            String(item.body).replace(/\s+/g, ' ').trim()
          )}</li>`
      )
      .join('\n    ')}
  </ul>
</section>`
    : ''

  const noteHtml = note
    ? `<section>
  <h2>note</h2>
  <p>${escapeHtml(String(note).replace(/\s+/g, ' ').trim())}</p>
</section>`
    : ''

  const remainingHtml = remaining.length
    ? `<ul>
    ${remaining
      .map((resource) => {
        const label = escapeHtml(resource.label || resource.kind || 'Resource')
        const kind = resource.kind
          ? `<span>${escapeHtml(resource.kind)}</span> `
          : ''
        const link = resourceAvailable(resource.url)
          ? `<a href="${escapeHtml(resource.url)}">${label}</a>`
          : label
        const meta = resource.meta
          ? ` <span>${escapeHtml(resource.meta)}</span>`
          : ''
        return `<li>${kind}${link}${meta}</li>`
      })
      .join('\n    ')}
  </ul>`
    : ''

  const citationHtml = data.citation
    ? `<section>
  <h2>Cite as</h2>
  <p>${escapeHtml(String(data.citation).trim())}</p>
</section>`
    : ''

  const bibtexHtml = data.bibtex
    ? `<section>
  <h2>bibtex</h2>
  <pre><code>${escapeHtml(String(data.bibtex).trim())}</code></pre>
</section>`
    : ''

  const fundingHtml = data.funding
    ? `<p>${escapeHtml(String(data.funding).trim())}</p>`
    : ''

  const nextHtml =
    data.next?.title && data.next?.url
      ? `<p>next <a href="${escapeHtml(data.next.url)}">${escapeHtml(
          data.next.title
        )} →</a></p>`
      : ''

    const revisions = route.latestPaper
    ? []
    : buildPaperRevisions(route.slug, data)
  const versionLine = data.version
    ? [`version ${data.version}`, formatRevisionDate(data.date)]
        .filter(Boolean)
        .join(' · ')
    : ''
  const versionHtml = versionLine ? `<p>${escapeHtml(versionLine)}</p>` : ''
  const latest = route.latestPaper
  const archivedHtml = latest
    ? `<p>You're reading an earlier version of this paper. <a href="${escapeHtml(
        latest.url
      )}">Read the latest version${
        latest.version
          ? ` (v${escapeHtml(String(latest.version))}${
              latest.date ? `, ${escapeHtml(formatRevisionDate(latest.date))}` : ''
            })`
          : ''
      } →</a></p>`
    : ''
  const revisionsHtml = revisions.length
    ? `<section>
  <h2>revisions</h2>
  <ol>
    ${revisions
      .map((rev) => {
        const date = formatRevisionDate(rev.date)
        const head = rev.current
          ? `v${rev.version} ${date ? `${escapeHtml(date)} · ` : ''}current`
          : `v${rev.version} <a href="${escapeHtml(rev.url)}">${escapeHtml(
              date ?? `version ${rev.version}`
            )}</a>`
        const summary = rev.summary ? ` <span>${escapeHtml(rev.summary)}</span>` : ''
        return `<li>${head}${summary}</li>`
      })
      .join('\n    ')}
  </ol>
</section>`
    : ''

  return `<article class="prerender paper">
  <p><a href="/papers">← back to papers</a></p>
  <h1>${escapeHtml(route.title)}</h1>
  ${data.subtitle ? `<p>${escapeHtml(data.subtitle)}</p>` : ''}
  ${authorsHtml}
  ${affiliationsHtml}
  ${venueParts.length ? `<p>${escapeHtml(venueParts.join(' · '))}</p>` : ''}
  ${versionHtml}
  ${archivedHtml}
  ${primaryHtml}
  ${abstractHtml}
  ${keywordsHtml}
  ${plainWordsHtml}
  ${highlightsHtml}
  ${noteHtml}
  ${remainingHtml}
  ${citationHtml}
  ${bibtexHtml}
  ${revisionsHtml}
  ${fundingHtml}
  ${nextHtml}
  ${footerHtml(site)}
</article>`
}

function renderProduct(route, detail, site) {
  const data = detail?.data ?? {}
  return `<article class="prerender product">
  <p><a href="/products">← back to products</a></p>
  <h1>${escapeHtml(route.title)}</h1>
  ${data.tagline ? `<p>${escapeHtml(data.tagline)}</p>` : ''}
  ${data.why ? `<p>${escapeHtml(data.why)}</p>` : ''}
  ${shown(data.leadership) ? `<p>Role: ${escapeHtml(shown(data.leadership))}</p>` : ''}
  ${shown(data.stack) ? `<p>Stack: ${escapeHtml(shown(data.stack))}</p>` : ''}
  ${productVideoLinks(data.videos)}
  <div>${mdToHtml(detail?.body ?? '')}</div>
  ${footerHtml(site)}
</article>`
}

function productVideoLinks(videos) {
  if (!Array.isArray(videos)) return ''
  return videos
    .filter((v) => v?.title && v?.url)
    .map((v) => `<p>Video: <a href="${escapeHtml(v.url)}">${escapeHtml(v.title)}</a></p>`)
    .join('\n  ')
}

/** Frontmatter lines that use the literal `none` to mean "nothing to show". */
function shown(value) {
  const text = value == null ? '' : String(value).trim()
  return text && text.toLowerCase() !== 'none' ? text : ''
}

function renderDetailFallback(route, detail, site) {
  return `<article class="prerender detail">
  <h1>${escapeHtml(route.title)}</h1>
  <div>${mdToHtml(detail?.body ?? '')}</div>
  ${footerHtml(site)}
</article>`
}

function renderBody(ctx, route) {
  switch (route.type) {
    case 'home':
      return renderHome(ctx)
    case 'me':
      return renderMe(ctx)
    case 'awards':
      return renderAwards(ctx)
    case 'section':
      return renderSection({ ...ctx, route })
    case 'post':
      return renderPost(route, loadDetail(route), ctx.site)
    case 'talk':
      return renderTalk(route, loadDetail(route), ctx.site)
    case 'podcast':
      return renderPodcast(route, loadDetail(route), ctx.site)
    case 'paper':
      return renderPaper(route, loadDetail(route), ctx.site)
    case 'product':
      return renderProduct(route, loadDetail(route), ctx.site)
    default:
      return renderDetailFallback(route, loadDetail(route), ctx.site)
  }
}

function replaceOrInsertMeta(html, { attr, key, content, isProperty = false }) {
  const matcher = isProperty
    ? new RegExp(
        `<meta\\s+[^>]*property=["']${key}["'][^>]*>`,
        'i'
      )
    : new RegExp(`<meta\\s+[^>]*name=["']${key}["'][^>]*>`, 'i')
  const tag = isProperty
    ? `<meta property="${key}" content="${escapeHtml(content)}" />`
    : `<meta name="${key}" content="${escapeHtml(content)}" />`
  if (matcher.test(html)) {
    return html.replace(matcher, tag)
  }
  return html.replace('</head>', `    ${tag}\n  </head>`)
}

/** Insert citation_* tags; allow multiple citation_author entries. */
function insertCitationTags(html, tags) {
  if (!Array.isArray(tags) || tags.length === 0) return html
  const names = new Set(tags.map((t) => t?.name).filter(Boolean))
  for (const name of names) {
    html = html.replace(
      new RegExp(`\\s*<meta\\s+[^>]*name=["']${name}["'][^>]*>`, 'gi'),
      ''
    )
  }
  const block = tags
    .filter((t) => t?.name && t?.content)
    .map(
      (t) =>
        `    <meta name="${escapeHtml(t.name)}" content="${escapeHtml(t.content)}" />`
    )
    .join('\n')
  if (!block) return html
  return html.replace('</head>', `${block}\n  </head>`)
}

function setCanonical(html, href) {
  const tag = `<link rel="canonical" href="${escapeHtml(href)}" />`
  if (/<link\s+[^>]*rel=["']canonical["'][^>]*>/i.test(html)) {
    return html.replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>/i, tag)
  }
  return html.replace('</head>', `    ${tag}\n  </head>`)
}

function setTitle(html, title) {
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
  }
  return html.replace('</head>', `    <title>${escapeHtml(title)}</title>\n  </head>`)
}

function setJsonLd(html, graph) {
  if (!graph) {
    return html.replace(
      new RegExp(
        `<script[^>]*id=["']${JSON_LD_SCRIPT_ID}["'][^>]*>[\\s\\S]*?<\\/script>\\s*`,
        'i'
      ),
      ''
    )
  }
  const tag = `<script id="${JSON_LD_SCRIPT_ID}" type="application/ld+json">${serializeJsonLd(graph)}</script>`
  const existing = new RegExp(
    `<script[^>]*id=["']${JSON_LD_SCRIPT_ID}["'][^>]*>[\\s\\S]*?<\\/script>`,
    'i'
  )
  if (existing.test(html)) {
    return html.replace(existing, tag)
  }
  return html.replace('</head>', `    ${tag}\n  </head>`)
}

function detailAndPaperKind(ctx, route) {
  const loaded = loadDetail(route)
  let detail = loaded?.data ?? null
  let paperKind = detail?.kind ?? null

  if (route.sectionId === 'papers' || route.type === 'paper') {
    const section = ctx.sections.find((s) => s.id === 'papers')
    const indexItem = section?.items.find((i) => i.slug === route.slug)
    paperKind = detail?.kind || indexItem?.data?.kind || null
    if (detail && !detail.kind && paperKind) {
      detail = { ...detail, kind: paperKind }
    }
  }

  // Merge index fields that detail may omit (e.g. product kind)
  if (detail && route.sectionId && route.slug) {
    const section = ctx.sections.find((s) => s.id === route.sectionId)
    const indexItem = section?.items.find((i) => i.slug === route.slug)
    if (indexItem?.data) {
      detail = { ...indexItem.data, ...detail }
    }
  }

  return { detail, paperKind }
}

function buildPageHtml(template, route, bodyHtml, ctx = null) {
  const pageTitle =
    route.path === '/'
      ? route.title
      : route.title.includes('Alejandro')
        ? route.title
        : `${route.title} · Alejandro Sánchez`

  const socialDescription = route.description || ''

  let html = template
  html = setTitle(html, pageTitle)
  html = setCanonical(html, route.canonical || `${SITE_ORIGIN}${route.path}`)
  html = replaceOrInsertMeta(html, {
    key: 'description',
    content: route.description || '',
  })
  html = replaceOrInsertMeta(html, {
    attr: 'property',
    key: 'og:title',
    content: pageTitle,
    isProperty: true,
  })
  html = replaceOrInsertMeta(html, {
    attr: 'property',
    key: 'og:description',
    content: socialDescription,
    isProperty: true,
  })
  html = replaceOrInsertMeta(html, {
    attr: 'property',
    key: 'og:url',
    content: route.canonical || `${SITE_ORIGIN}${route.path}`,
    isProperty: true,
  })
  html = replaceOrInsertMeta(html, {
    attr: 'property',
    key: 'og:image',
    content: DEFAULT_IMAGE,
    isProperty: true,
  })
  html = replaceOrInsertMeta(html, {
    key: 'twitter:title',
    content: pageTitle,
  })
  html = replaceOrInsertMeta(html, {
    key: 'twitter:description',
    content: socialDescription,
  })
  html = replaceOrInsertMeta(html, {
    key: 'twitter:image',
    content: DEFAULT_IMAGE,
  })

  html = insertCitationTags(html, route.citationTags)

  if (ctx && route.type !== '404') {
    const { detail, paperKind } = detailAndPaperKind(ctx, route)
    const graph = buildJsonLdForRoute({
      route,
      site: ctx.site,
      me: ctx.me,
      sections: ctx.sections,
      detail,
      paperKind,
    })
    html = setJsonLd(html, graph)
  } else if (route.type === '404') {
    html = setJsonLd(html, null)
  }

  if (!/<div id="app">[\s\S]*?<\/div>/i.test(html)) {
    throw new Error('dist/index.html missing #app container')
  }

  return html.replace(
    /<div id="app">[\s\S]*?<\/div>/i,
    `<div id="app">${bodyHtml}</div>`
  )
}

function outputPathForRoute(routePath) {
  if (routePath === '/') return path.join(distDir, 'index.html')
  const clean = routePath.replace(/^\//, '').replace(/\/$/, '')
  return path.join(distDir, clean, 'index.html')
}

function main() {
  const templatePath = path.join(distDir, 'index.html')
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html missing — run vite build first')
  }

  const template = read(templatePath)
  const ctx = collectRoutes()
  let count = 0

  for (const route of ctx.routes) {
    const body = renderBody(ctx, route)
    const html = buildPageHtml(template, route, body, ctx)
    const outPath = outputPathForRoute(route.path)
    ensureDir(path.dirname(outPath))
    fs.writeFileSync(outPath, html)
    count += 1
  }

  // Dedicated 404 page for Vercel static 404 handling
  const notFoundMd = path.join(ROOT, 'public/content/404.md')
  const notFoundBody = fs.existsSync(notFoundMd)
    ? mdToHtml(parseFrontmatter(read(notFoundMd)).body)
    : '<h1>Page not found</h1><p><a href="/">Go home</a></p>'
  const notFoundHtml = buildPageHtml(
    template,
    {
      path: '/404',
      title: 'Page not found · Alejandro Sánchez',
      description: 'This page does not exist or has been moved.',
      canonical: `${SITE_ORIGIN}/404`,
      type: '404',
    },
    `<main class="prerender not-found">${notFoundBody}</main>`,
    null
  )
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml)

  console.log(`Prerender: wrote ${count} routes + 404.html`)
}

main()
