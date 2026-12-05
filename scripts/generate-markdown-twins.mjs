#!/usr/bin/env node
/**
 * Write Accept-negotiation markdown twins next to prerendered HTML.
 * Detail bodies already live under /content/*.md — homepage/section/trust
 * pages get generated twins at dist{path}/index.md (or dist/index.md).
 */
import fs from 'node:fs'
import path from 'node:path'
import { collectRoutes, ROOT, SITE_ORIGIN } from './lib/routes.mjs'

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function writeTwin(distRel, body) {
  const abs = path.join(ROOT, 'dist', distRel)
  ensureDir(path.dirname(abs))
  fs.writeFileSync(abs, body.endsWith('\n') ? body : `${body}\n`)
}

function homeMarkdown(site, me, sections) {
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.headline}`,
    '',
    site.oneliner,
    '',
    `Site: ${SITE_ORIGIN}/`,
    `Preferred contact: ${me.write || 'mailto:aalejo@gmail.com'}`,
    '',
    '## Me',
    '',
    me.headline,
    '',
    `- Based: ${me.based}`,
    `- Now: ${me.now}`,
    `- Ask about: ${me.ask}`,
    `- Skip: ${me.skip}`,
    `- Profile: ${SITE_ORIGIN}/me`,
    '',
    '## Sections',
    '',
  ]
  for (const section of sections) {
    if (section.id === 'me') continue
    lines.push(`- [${section.label}](${SITE_ORIGIN}/${section.id}): ${section.hover || section.intro || ''}`)
  }
  lines.push('')
  lines.push('## Agents')
  lines.push('')
  lines.push(`- [llms.txt](${SITE_ORIGIN}/llms.txt)`)
  lines.push(`- [Content index](${SITE_ORIGIN}/content/index.md)`)
  lines.push(`- [MCP](${SITE_ORIGIN}/mcp)`)
  lines.push(`- [Docs](${SITE_ORIGIN}/docs)`)
  lines.push('')
  return lines.join('\n')
}

function sectionMarkdown(route, site) {
  return [
    `# ${route.title}`,
    '',
    route.description || site.oneliner,
    '',
    `HTML: ${route.path === '/' ? SITE_ORIGIN + '/' : SITE_ORIGIN + route.path}`,
    route.markdownPath
      ? `Detail markdown when available: ${SITE_ORIGIN}${route.markdownPath}`
      : `Machine index: ${SITE_ORIGIN}/content/index.md`,
    '',
  ].join('\n')
}

function main() {
  const distDir = path.join(ROOT, 'dist')
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ missing — run vite build first')
  }

  const { site, me, sections, routes } = collectRoutes()
  let count = 0

  // Homepage twin beside dist/index.html
  writeTwin('index.md', homeMarkdown(site, me, sections))
  count++

  for (const route of routes) {
    if (route.path === '/') continue

    // Detail pages: agents can use /content/...md; still emit a short twin
    // at the clean path for Accept negotiation.
    const twinRel =
      route.path === '/'
        ? 'index.md'
        : `${route.path.replace(/^\//, '')}/index.md`

    if (route.markdownPath) {
      const contentAbs = path.join(
        ROOT,
        'public',
        route.markdownPath.replace(/^\//, '')
      )
      if (fs.existsSync(contentAbs)) {
        const body = fs.readFileSync(contentAbs, 'utf8')
        writeTwin(twinRel, body)
        count++
        continue
      }
    }

    writeTwin(twinRel, sectionMarkdown(route, site))
    count++
  }

  // Trust / docs routes may be added to collectRoutes later; ensure 404 twin
  const notFound = fs.readFileSync(
    path.join(ROOT, 'public/content/404.md'),
    'utf8'
  )
  writeTwin('content/404.md', notFound)

  console.log(
    `Markdown twins: wrote ${count} negotiation files (+ content/404.md)`
  )
}

main()
