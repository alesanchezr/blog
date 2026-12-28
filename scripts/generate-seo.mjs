import fs from 'node:fs'
import path from 'node:path'
import { collectRoutes, ROOT, SITE_ORIGIN } from './lib/routes.mjs'
import { escapeHtml } from './lib/frontmatter.mjs'

const distDir = path.join(ROOT, 'dist')

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function writeRobots() {
  const body = `User-agent: *
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`
  fs.writeFileSync(path.join(distDir, 'robots.txt'), body)
}

function writeSitemap(routes) {
  // Older paper versions canonicalize to the latest; keep them out of the sitemap.
  const urls = routes
    .filter((route) => !route.paperVersion)
    .map((route) => {
      const loc = route.path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${route.path}`
      return `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n  </url>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml)
}

function writeContentIndex(routes) {
  const lines = [
    '# Content index',
    '',
    'Machine-readable inventory of public pages on alesanchezr.com.',
    'HTML URLs are human/crawler pages. Markdown URLs are fetchable source when available.',
    '',
  ]

  for (const route of routes) {
    const htmlUrl =
      route.path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${route.path}`
    lines.push(`## ${route.title}`)
    lines.push(`- type: ${route.type}`)
    lines.push(`- html: ${htmlUrl}`)
    if (route.markdownPath) {
      lines.push(`- markdown: ${SITE_ORIGIN}${route.markdownPath}`)
    }
    if (route.description) {
      lines.push(`- description: ${route.description.replace(/\s+/g, ' ').trim()}`)
    }
    lines.push('')
  }

  const contentDir = path.join(distDir, 'content')
  ensureDir(contentDir)
  fs.writeFileSync(path.join(contentDir, 'index.md'), `${lines.join('\n').trim()}\n`)
}

function main() {
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ missing — run vite build first')
  }

  const { routes } = collectRoutes()
  writeRobots()
  writeSitemap(routes)
  writeContentIndex(routes)
  console.log(`SEO: wrote robots.txt, sitemap.xml (${routes.length} urls), content/index.md`)
}

main()
