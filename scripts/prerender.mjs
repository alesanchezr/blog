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
  return marked.parse(markdown, { async: false })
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

function renderPost(route, detail, site) {
  const data = detail?.data ?? {}
  const metaLine = joinMeta([
    data.date,
    data.minutes != null && data.minutes !== '' ? `${data.minutes} min read` : '',
  ])
  return `<article class="prerender post">
  <p><a href="/writing">← back to writing</a></p>
  <h1>${escapeHtml(route.title)}</h1>
  ${metaLine ? `<p>${escapeHtml(metaLine)}</p>` : ''}
  ${data.deck ? `<p>${escapeHtml(data.deck)}</p>` : ''}
  <div>${mdToHtml(detail?.body ?? '')}</div>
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

function renderPaper(route, detail, site) {
  const data = detail?.data ?? {}
  const summary = firstNonEmpty(data.summary, data.plainWords, '')
  const byline = firstNonEmpty(data.byline, '')
  const abstract = firstNonEmpty(data.abstract, '')
  const abstractLabel = firstNonEmpty(data.abstractLabel, 'Abstract')
  const whyHere = firstNonEmpty(data.whyHere, '')
  const ctaLabel = firstNonEmpty(data.cta?.label, '')
  const ctaUrl = firstNonEmpty(data.cta?.url, '')
  const ctaHtml =
    ctaLabel && ctaUrl
      ? `<p><a href="${escapeHtml(ctaUrl)}">${escapeHtml(ctaLabel)}</a></p>`
      : ''
  const frameworkItems = Array.isArray(data.framework)
    ? data.framework
        .filter((item) => item?.name && item?.body)
        .map(
          (item) =>
            `<li><strong>${escapeHtml(item.name)}.</strong> ${escapeHtml(
              String(item.body).replace(/\s+/g, ' ').trim()
            )}</li>`
        )
        .join('\n    ')
    : ''
  const frameworkHtml = frameworkItems
    ? `<section>
  <h2>The framework</h2>
  <ul>
    ${frameworkItems}
  </ul>
</section>`
    : ''
  const whyHtml = whyHere
    ? `<section>
  <h2>Why it's here</h2>
  <p>${escapeHtml(String(whyHere).replace(/\s+/g, ' ').trim())}</p>
</section>`
    : ''
  const abstractHtml = abstract
    ? `<section>
  <h2>${escapeHtml(abstractLabel)}</h2>
  ${abstractParagraphsHtml(abstract)}
</section>`
    : ''
  const citationHtml = data.citation
    ? `<section>
  <h2>Cite as</h2>
  <p>${escapeHtml(String(data.citation).trim())}</p>
</section>`
    : ''

  return `<article class="prerender paper">
  <p><a href="/papers">← back to papers</a></p>
  <h1>${escapeHtml(route.title)}</h1>
  ${summary ? `<p>${escapeHtml(summary)}</p>` : data.subtitle ? `<p>${escapeHtml(data.subtitle)}</p>` : ''}
  ${byline ? `<p>${escapeHtml(byline)}</p>` : data.venue ? `<p>${escapeHtml(data.venue)}</p>` : ''}
  ${ctaHtml}
  ${frameworkHtml}
  ${whyHtml}
  ${abstractHtml}
  ${!data.summary && data.plainWords && data.plainWords !== summary ? `<p>${escapeHtml(data.plainWords)}</p>` : ''}
  ${citationHtml}
  ${ctaHtml}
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
  <div>${mdToHtml(detail?.body ?? '')}</div>
  ${footerHtml(site)}
</article>`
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

  const socialDescription = route.ogDescription || route.description || ''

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

  const citation = route.citationMeta
  if (citation) {
    html = replaceOrInsertMeta(html, {
      key: 'citation_title',
      content: citation.title,
    })
    html = replaceOrInsertMeta(html, {
      key: 'citation_author',
      content: citation.author,
    })
    html = replaceOrInsertMeta(html, {
      key: 'citation_publication_date',
      content: citation.publicationDate,
    })
    html = replaceOrInsertMeta(html, {
      key: 'citation_publisher',
      content: citation.publisher,
    })
    html = replaceOrInsertMeta(html, {
      key: 'citation_public_url',
      content: citation.publicUrl,
    })
  }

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
