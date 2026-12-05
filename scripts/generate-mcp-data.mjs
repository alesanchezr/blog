#!/usr/bin/env node
/**
 * Build-time MCP catalog for the public recruiter MCP.
 * Reads live routes + index KPIs + leadership; writes dist/mcp/catalog.json
 * and copies angles.yml / experience.yml / facts.yml into dist/mcp/.
 */
import fs from 'node:fs'
import path from 'node:path'
import { parse as parseYaml } from 'yaml'
import { collectRoutes, ROOT, SITE_ORIGIN } from './lib/routes.mjs'
import { parseFrontmatter } from './lib/frontmatter.mjs'

const METRIC_FIELDS = ['impact', 'metric', 'reach', 'signal']

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function readIfExists(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null
}

function loadIndexItem(sectionId, slug) {
  const filePath = path.join(ROOT, 'src/content', sectionId, `${slug}.md`)
  const raw = readIfExists(filePath)
  if (!raw) return null
  const { data } = parseFrontmatter(raw)
  return data
}

function kpiFromData(data) {
  if (!data) return null
  for (const field of METRIC_FIELDS) {
    const value = data[field]
    if (value != null && String(value).trim()) {
      return { field, value: String(value).trim() }
    }
  }
  return null
}

function main() {
  const distDir = path.join(ROOT, 'dist')
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ missing — run vite build first')
  }

  const { site, me, routes } = collectRoutes()
  const entries = []

  for (const route of routes) {
    const sectionId = route.sectionId
    const slug = route.slug
    let indexData = null
    if (sectionId && slug && sectionId !== 'awards') {
      indexData = loadIndexItem(sectionId, slug)
    } else if (sectionId === 'awards' && slug) {
      indexData = loadIndexItem('awards', slug)
    }

    const kpi = kpiFromData(indexData)
    const leadershipRaw =
      indexData?.leadership != null ? String(indexData.leadership).trim() : ''
    const leadership =
      leadershipRaw && leadershipRaw.toLowerCase() !== 'none'
        ? leadershipRaw
        : null

    entries.push({
      path: route.path,
      title: route.title,
      type: route.type,
      sectionId: sectionId ?? null,
      slug: slug ?? null,
      description: route.description || null,
      htmlUrl:
        route.path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${route.path}`,
      markdownUrl: route.markdownPath
        ? `${SITE_ORIGIN}${route.markdownPath}`
        : null,
      kpi: kpi?.value ?? null,
      kpiField: kpi?.field ?? null,
      leadership,
    })
  }

  const catalog = {
    generatedAt: new Date().toISOString(),
    site: {
      name: site.name,
      headline: site.headline,
      oneliner: site.oneliner,
      origin: SITE_ORIGIN,
    },
    me: {
      name: me.name,
      headline: me.headline,
      based: me.based,
      now: me.now,
      ask: me.ask,
      skip: me.skip,
      write: me.write,
      bio: me.bio,
      url: `${SITE_ORIGIN}/me`,
    },
    entries,
  }

  const mcpDir = path.join(distDir, 'mcp-data')
  const apiDataDir = path.join(ROOT, 'api/mcp-data')
  ensureDir(mcpDir)
  ensureDir(apiDataDir)
  const catalogJson = `${JSON.stringify(catalog, null, 2)}\n`
  fs.writeFileSync(path.join(mcpDir, 'catalog.json'), catalogJson)
  fs.writeFileSync(path.join(apiDataDir, 'catalog.json'), catalogJson)

  for (const name of ['angles.yml', 'experience.yml', 'facts.yml']) {
    const src = path.join(ROOT, name)
    if (!fs.existsSync(src)) {
      throw new Error(`Missing ${name}`)
    }
    fs.copyFileSync(src, path.join(mcpDir, name))
    fs.copyFileSync(src, path.join(apiDataDir, name))
  }

  // Parse angles for a quick sanity check
  const angles = parseYaml(fs.readFileSync(path.join(ROOT, 'angles.yml'), 'utf8'))
  const angleCount = Array.isArray(angles?.angles) ? angles.angles.length : 0

  console.log(
    `MCP: wrote catalog.json (${entries.length} entries), angles (${angleCount}), experience, facts`
  )
}

main()
