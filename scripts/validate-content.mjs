#!/usr/bin/env node
/**
 * Content guardrails — fails the build on structural / fact violations.
 * Written rules stay in AGENTS.md, memory-bank/, and .cursor/rules/;
 * each error names the rule file it enforces.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { parseFrontmatter } from './lib/frontmatter.mjs'
import {
  ROOT,
  SECTION_ORDER,
  DEFERRED_SECTIONS,
  PREVIEW_SECTIONS,
  collectRoutes,
} from './lib/routes.mjs'
import {
  isAllowedSchemaType,
  parseLooseDate,
  SCHEMA_TYPE_ALLOWLIST,
} from '../src/lib/jsonLd.ts'

import { PRIVACY_DENYLIST } from './lib/privacy-denylist.mjs'

const RULE = {
  schema: '.cursor/rules/content-*.mdc',
  pairing: 'AGENTS.md, .cursor/rules/content-integrity.mdc',
  placeholders: 'AGENTS.md / content-integrity.mdc — Do not invent facts',
  facts: 'content-integrity.mdc — Same metric must match across…; facts.yml',
  links: 'AGENTS.md awards rule; content-integrity.mdc',
  pins: 'content-integrity.mdc — _meta.md order is a brand decision',
  productSync: 'memory-bank/product.md appearances / metrics inventory',
  schemaType: 'memory-bank/content.md § Schema.org (schemaType)',
  leadership: 'memory-bank/content.md — leadership frontmatter (products/community)',
  privacy: 'Is Agentic MCP — public-only; privacy denylist',
  lifecycle: 'content-products.mdc — lifecycle goes in status, never in metric',
  productShape: 'content-products.mdc — detail needs why, stack, Who it is for, Impact or Status',
  mcpRegistry: 'angles.yml / experience.yml refs must resolve',
}

const PAIRED_TYPES = {
  writing: { index: 'writing', detail: 'posts', detailDir: 'public/content/posts' },
  talks: { index: 'talks', detail: 'talks', detailDir: 'public/content/talks' },
  community: {
    index: 'community',
    detail: 'community',
    detailDir: 'public/content/community',
  },
  products: {
    index: 'products',
    detail: 'products',
    detailDir: 'public/content/products',
  },
  papers: { index: 'papers', detail: 'papers', detailDir: 'public/content/papers' },
  podcasts: {
    index: 'podcasts',
    detail: 'podcasts',
    detailDir: 'public/content/podcasts',
  },
}

/** Required index frontmatter keys per type (from content-*.mdc + shared keys). */
const REQUIRED_INDEX = {
  talks: ['year', 'title', 'venue', 'url', 'event'],
  writing: ['year', 'title', 'venue', 'url', 'topics'],
  writing_hosted: ['date', 'minutes'],
  papers: ['year', 'title', 'venue', 'url', 'kind', 'outlet', 'signal'],
  products: ['year', 'title', 'venue', 'url', 'kind', 'status'],
  podcasts: ['year', 'title', 'venue', 'url', 'role', 'show', 'episode', 'minutes', 'date'],
  community: ['title', 'venue', 'url', 'impact'],
  awards: ['year', 'title', 'venue', 'url', 'blurb'],
}

const METRIC_FIELDS = ['impact', 'metric', 'reach', 'signal']

const PLACEHOLDER_RE =
  /\[pp\]|\[n\]|\[\.\.\.\]|\[one candid line[^\]]*\]|\bTBD\b/i

const errors = []

function fail(check, file, message, rule) {
  errors.push({ check, file, message, rule })
}

function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8')
}

function listMarkdown(dir) {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => path.join(dir, name))
}

function rel(filePath) {
  return path.relative(ROOT, filePath)
}

function isDraft(data) {
  return data?.draft === true
}

function loadIndexItems(sectionId) {
  const dir = path.join(ROOT, 'src/content', sectionId)
  const files = listMarkdown(dir)
  let meta = { data: {}, filePath: null }
  const items = []

  for (const filePath of files) {
    const filename = path.basename(filePath)
    const raw = readFile(filePath)
    const { data } = parseFrontmatter(raw)
    if (filename === '_meta.md') {
      meta = { data, filePath }
      continue
    }
    const slug = filename.replace(/\.md$/, '')
    items.push({ slug, data, filePath, draft: isDraft(data) })
  }

  return { meta, items }
}

function walkValues(value, visit) {
  if (value == null) return
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    visit(String(value))
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) walkValues(item, visit)
    return
  }
  if (typeof value === 'object') {
    for (const child of Object.values(value)) walkValues(child, visit)
  }
}

function hasPlaceholder(data) {
  let found = false
  walkValues(data, (text) => {
    if (PLACEHOLDER_RE.test(text)) found = true
    if (/^#$/.test(text.trim())) found = true
  })
  return found
}

function normalizeNumberToken(raw) {
  let s = String(raw).trim().toLowerCase()
  s = s.replace(/,/g, '')
  const plus = s.endsWith('+')
  if (plus) s = s.slice(0, -1)
  const kMatch = s.match(/^(\d+(?:\.\d+)?)k$/)
  if (kMatch) {
    const n = Number(kMatch[1]) * 1000
    return { key: String(n), display: raw }
  }
  if (/^\d+(\.\d+)?$/.test(s)) {
    return { key: String(Number(s)), display: raw }
  }
  return null
}

/**
 * Extract numeric tokens from a metric string.
 * Skips tokens that are only durations ("60 min").
 */
function extractMetricNumbers(text) {
  if (!text) return []
  const s = String(text)
  const tokens = []
  // Order matters: match 20k+ / 3× / 100% before bare integers.
  // Bare digits must not be part of 4Geeks, CC BY 4.0, etc.
  const re =
    /(\d+(?:\.\d+)?)\s*[kK]\+?|\d+(?:\.\d+)?\s*×|\d+%|\d{1,3}(?:,\d{3})+\+?|(?<![A-Za-z0-9.])\d+\+?(?![A-Za-z0-9.])/g
  let match
  while ((match = re.exec(s)) !== null) {
    const start = match.index
    const full = match[0]
    const after = s.slice(start + full.length).match(/^\s*(min|mins|minutes)\b/i)
    if (after) continue

    let numPart = full.trim()
    if (numPart.includes('×')) numPart = numPart.replace(/×.*/, '').trim()
    if (numPart.includes('%')) numPart = numPart.replace(/%/, '').trim()

    const normalized = normalizeNumberToken(numPart)
    if (normalized) tokens.push(normalized)
  }

  return tokens
}

function collectRegistryNumbers(facts) {
  const allowed = new Set()
  const keys = new Set(Object.keys(facts))

  function addNumber(n) {
    if (typeof n === 'number' && Number.isFinite(n)) {
      allowed.add(String(n))
      return
    }
    if (typeof n === 'string') {
      const trimmed = n.trim()
      if (keys.has(trimmed)) return
      for (const token of extractMetricNumbers(trimmed)) {
        allowed.add(token.key)
      }
      const asNum = normalizeNumberToken(trimmed)
      if (asNum) allowed.add(asNum.key)
    }
  }

  for (const [key, entry] of Object.entries(facts)) {
    keys.add(key)
    if (entry == null || typeof entry !== 'object') {
      addNumber(entry)
      continue
    }
    for (const [field, value] of Object.entries(entry)) {
      if (field === 'source' || field === 'as_of' || field === 'notes') continue
      addNumber(value)
    }
  }

  return { allowed, keys }
}

function loadFacts() {
  const factsPath = path.join(ROOT, 'facts.yml')
  if (!fs.existsSync(factsPath)) {
    return { facts: null, allowed: new Set(), keys: new Set(), path: factsPath }
  }
  const facts = parseYaml(readFile(factsPath)) ?? {}
  const { allowed, keys } = collectRegistryNumbers(facts)
  return { facts, allowed, keys, path: factsPath }
}

function missingField(data, key) {
  const value = data[key]
  return (
    value == null ||
    (typeof value === 'string' && !value.trim()) ||
    (Array.isArray(value) && value.length === 0)
  )
}

function checkSchema() {
  for (const [type, required] of Object.entries(REQUIRED_INDEX)) {
    if (type === 'writing_hosted') continue
    const { items } = loadIndexItems(type)
    for (const item of items) {
      if (item.draft) continue
      for (const key of required) {
        if (missingField(item.data, key)) {
          fail(
            'schema',
            rel(item.filePath),
            `Missing required frontmatter field "${key}" for type ${type}`,
            RULE.schema
          )
        }
      }
      if (type === 'writing') {
        const url = String(item.data.url ?? '').trim()
        const hosted = url.startsWith('/posts/')
        if (hosted) {
          for (const key of REQUIRED_INDEX.writing_hosted) {
            if (missingField(item.data, key)) {
              fail(
                'schema',
                rel(item.filePath),
                `Missing required frontmatter field "${key}" for hosted writing`,
                RULE.schema
              )
            }
          }
        }
      }
    }
  }
}

function checkSchemaType() {
  const detailDirs = [
    ['community', 'public/content/community', true],
    ['talks', 'public/content/talks', false],
    ['posts', 'public/content/posts', false],
    ['podcasts', 'public/content/podcasts', false],
    ['products', 'public/content/products', false],
    ['papers', 'public/content/papers', false],
    ['awards', 'public/content/awards', false],
  ]

  for (const [sectionId, detailDir, required] of detailDirs) {
    const dir = path.join(ROOT, detailDir)
    for (const filePath of listMarkdown(dir)) {
      const { data } = parseFrontmatter(readFile(filePath))
      if (isDraft(data)) continue

      const raw = data.schemaType
      const hasType =
        raw != null && typeof raw === 'string' && Boolean(raw.trim())

      if (!hasType) {
        if (required) {
          fail(
            'schemaType',
            rel(filePath),
            `Missing required schemaType for ${sectionId} detail (allowlist: ${SCHEMA_TYPE_ALLOWLIST.join(', ')})`,
            RULE.schemaType
          )
        }
        continue
      }

      const schemaType = String(raw).trim()
      if (!isAllowedSchemaType(schemaType)) {
        fail(
          'schemaType',
          rel(filePath),
          `schemaType "${schemaType}" is not allowlisted (${SCHEMA_TYPE_ALLOWLIST.join(', ')})`,
          RULE.schemaType
        )
        continue
      }

      if (schemaType === 'Event' && !parseLooseDate(data.date)) {
        fail(
          'schemaType',
          rel(filePath),
          `schemaType Event requires a parseable single-day date (got "${data.date ?? ''}")`,
          RULE.schemaType
        )
      }
    }
  }
}

function checkPairing() {
  for (const [type, cfg] of Object.entries(PAIRED_TYPES)) {
    const { items } = loadIndexItems(cfg.index)
    const detailDir = path.join(ROOT, cfg.detailDir)
    const detailSlugs = new Set(
      listMarkdown(detailDir).map((f) => path.basename(f, '.md'))
    )

    for (const item of items) {
      if (item.draft) continue
      const url = String(item.data.url ?? '').trim()

      if (type === 'writing') {
        const isExternal = /^https?:\/\//i.test(url)
        const isPost = url.startsWith('/posts/')
        if (isExternal) continue
        if (isPost && !detailSlugs.has(item.slug)) {
          fail(
            'pairing',
            rel(item.filePath),
            `Index ${type}/${item.slug} has no detail at ${cfg.detailDir}/${item.slug}.md`,
            RULE.pairing
          )
        }
        continue
      }

      if (type === 'awards') continue

      if (!detailSlugs.has(item.slug)) {
        fail(
          'pairing',
          rel(item.filePath),
          `Index ${type}/${item.slug} has no detail at ${cfg.detailDir}/${item.slug}.md`,
          RULE.pairing
        )
      }
    }

    // Reverse: detail without index (skip awards; writing posts may exist)
    if (type === 'awards') continue
    const indexSlugs = new Set(items.map((i) => i.slug))
    for (const slug of detailSlugs) {
      if (indexSlugs.has(slug)) continue
      // Draft index with matching detail is OK if index exists as draft
      const indexPath = path.join(ROOT, 'src/content', cfg.index, `${slug}.md`)
      if (fs.existsSync(indexPath)) {
        const { data } = parseFrontmatter(readFile(indexPath))
        if (isDraft(data)) continue
      }
      fail(
        'pairing',
        path.join(cfg.detailDir, `${slug}.md`),
        `Detail ${slug} has no index at src/content/${cfg.index}/${slug}.md`,
        RULE.pairing
      )
    }
  }

  // Awards: detail only when url is /awards/{slug}
  const { items: awards } = loadIndexItems('awards')
  for (const item of awards) {
    if (item.draft) continue
    const url = String(item.data.url ?? '').trim()
    if (url.startsWith('/awards/')) {
      const detailPath = path.join(
        ROOT,
        'public/content/awards',
        `${item.slug}.md`
      )
      if (!fs.existsSync(detailPath)) {
        fail(
          'pairing',
          rel(item.filePath),
          `Self-hosted award ${item.slug} needs public/content/awards/${item.slug}.md`,
          RULE.pairing
        )
      }
    }
  }
}

function checkPlaceholders() {
  const types = [
    ...SECTION_ORDER.filter((id) => id !== 'me'),
    'bets',
    'causes',
  ]

  for (const type of types) {
    const { meta, items } = loadIndexItems(type)
    if (meta.filePath && !isDraft(meta.data) && hasPlaceholder(meta.data)) {
      fail(
        'placeholders',
        rel(meta.filePath),
        'Placeholder or url: "#" in _meta frontmatter',
        RULE.placeholders
      )
    }

    for (const item of items) {
      if (item.draft) continue
      if (hasPlaceholder(item.data)) {
        fail(
          'placeholders',
          rel(item.filePath),
          'Placeholder token or url: "#" in frontmatter',
          RULE.placeholders
        )
      }

      const cfg = PAIRED_TYPES[type]
      if (!cfg) continue
      const detailPath = path.join(ROOT, cfg.detailDir, `${item.slug}.md`)
      if (!fs.existsSync(detailPath)) continue
      const { data } = parseFrontmatter(readFile(detailPath))
      if (isDraft(data)) continue
      if (hasPlaceholder(data)) {
        fail(
          'placeholders',
          rel(detailPath),
          'Placeholder token or url: "#" in detail frontmatter',
          RULE.placeholders
        )
      }
    }
  }
}

function checkLinks(routePaths) {
  const ARCHIVE_RE = /^https:\/\/web\.archive\.org\/web\/\d{4,14}\//
  const { items: awards } = loadIndexItems('awards')
  for (const item of awards) {
    if (item.draft) continue
    const url = String(item.data.url ?? '').trim()
    const archiveUrl = String(item.data.archiveUrl ?? '').trim()
    const okArchive = ARCHIVE_RE.test(url)
    const okSelf = url === `/awards/${item.slug}`
    const okLive =
      /^https?:\/\//i.test(url) && !/web\.archive\.org/i.test(url)
    const okArchiveFallback = ARCHIVE_RE.test(archiveUrl)

    if (okSelf || okArchive) {
      if (archiveUrl && !okArchiveFallback) {
        fail(
          'links',
          rel(item.filePath),
          'Award archiveUrl must be a timestamped web.archive.org snapshot when set',
          RULE.links
        )
      }
      continue
    }

    if (okLive) {
      if (!okArchiveFallback) {
        fail(
          'links',
          rel(item.filePath),
          'Live award url requires archiveUrl as a timestamped web.archive.org snapshot',
          RULE.links
        )
      }
      continue
    }

    fail(
      'links',
      rel(item.filePath),
      `Award url must be a live original (with archiveUrl), a timestamped web.archive.org snapshot, or /awards/${item.slug}`,
      RULE.links
    )
  }

  const types = SECTION_ORDER.filter((id) => id !== 'me')
  for (const type of types) {
    const { items } = loadIndexItems(type)
    for (const item of items) {
      if (item.draft) continue
      const url = String(item.data.url ?? '').trim()
      if (!url.startsWith('/')) continue
      const pathname = url.split(/[?#]/)[0]
      if (!routePaths.has(pathname) && pathname !== `/${type}`) {
        // Section indexes always exist for preview sections + awards
        const sectionOk =
          SECTION_ORDER.includes(pathname.slice(1)) ||
          PREVIEW_SECTIONS.includes(pathname.slice(1))
        if (sectionOk) continue
        fail(
          'links',
          rel(item.filePath),
          `Internal url "${pathname}" does not resolve to a known route`,
          RULE.links
        )
      }
    }
  }
}

function checkPins() {
  for (const type of SECTION_ORDER) {
    if (type === 'me') continue
    const { meta, items } = loadIndexItems(type)
    if (!meta.filePath) continue
    const order = Array.isArray(meta.data.order) ? meta.data.order : []
    const bySlug = new Map(items.map((i) => [i.slug, i]))

    for (const slug of order) {
      const key = String(slug).trim()
      if (!key) continue
      const item = bySlug.get(key)
      if (!item) {
        fail(
          'pins',
          rel(meta.filePath),
          `order lists unknown slug "${key}"`,
          RULE.pins
        )
        continue
      }
      if (item.draft) {
        fail(
          'pins',
          rel(meta.filePath),
          `order lists draft slug "${key}" — drafts cannot be homepage pins`,
          RULE.pins
        )
      }
    }
  }
}

function checkFactsRegistry(factsState) {
  if (!factsState.facts) {
    fail(
      'facts',
      'facts.yml',
      'Missing facts.yml registry (required for metric fields)',
      RULE.facts
    )
    return
  }

  for (const [key, entry] of Object.entries(factsState.facts)) {
    if (entry == null || typeof entry !== 'object') continue
    if (!entry.source || !String(entry.source).trim()) {
      fail(
        'facts',
        'facts.yml',
        `Fact "${key}" is missing required source`,
        RULE.facts
      )
    }
    if (!entry.as_of || !String(entry.as_of).trim()) {
      fail(
        'facts',
        'facts.yml',
        `Fact "${key}" is missing required as_of`,
        RULE.facts
      )
    }
  }

  const types = SECTION_ORDER.filter((id) => id !== 'me' && id !== 'awards')
  for (const type of types) {
    if (type === 'writing') continue
    const { items } = loadIndexItems(type)
    for (const item of items) {
      if (item.draft) continue
      for (const field of METRIC_FIELDS) {
        const value = item.data[field]
        if (value == null || value === '') continue
        const text = String(value).trim()
        if (factsState.keys.has(text)) continue

        const numbers = extractMetricNumbers(text)
        for (const num of numbers) {
          if (!factsState.allowed.has(num.key)) {
            fail(
              'facts',
              rel(item.filePath),
              `${field} cites number "${num.display}" not found in facts.yml`,
              RULE.facts
            )
          }
        }
      }

      // Detail KPI fields
      const cfg = PAIRED_TYPES[type]
      if (!cfg) continue
      const detailPath = path.join(ROOT, cfg.detailDir, `${item.slug}.md`)
      if (!fs.existsSync(detailPath)) continue
      const { data } = parseFrontmatter(readFile(detailPath))
      if (isDraft(data)) continue
      for (const field of METRIC_FIELDS) {
        const value = data[field]
        if (value == null || value === '') continue
        const text = String(value).trim()
        if (factsState.keys.has(text)) continue
        for (const num of extractMetricNumbers(text)) {
          if (!factsState.allowed.has(num.key)) {
            fail(
              'facts',
              rel(detailPath),
              `${field} cites number "${num.display}" not found in facts.yml`,
              RULE.facts
            )
          }
        }
      }
    }
  }
}

/** Explicit inventory sync: registry value must appear in product.md */
const PRODUCT_SYNC = [
  { key: 'community_events.events', needle: '**277**' },
  { key: 'community_events.rsvps', needle: '18,530+' },
  { key: 'community_events.checkins', needle: '4,134+' },
  { key: 'caracas_tech_meetup.editions', needle: '**12 monthly editions**' },
  { key: 'caracas_tech_meetup.seats_per_edition', needle: '**526-seat' },
  { key: 'learnpack_vscode_installs.installs', needle: '**88,268**' },
  { key: 'fourgeeks_lms.learners', needle: '**60,000 learners**' },
  { key: 'youtube_teaching.tutorials', needle: '**705**' },
  { key: 'youtube_teaching.views', needle: '**1,155,019**' },
]

function checkProductSync(factsState) {
  if (!factsState.facts) return
  const productPath = path.join(ROOT, 'memory-bank/product.md')
  const product = readFile(productPath)

  for (const row of PRODUCT_SYNC) {
    const [factKey, field] = row.key.split('.')
    const entry = factsState.facts[factKey]
    if (!entry || entry[field] == null) {
      fail(
        'facts',
        'facts.yml',
        `PRODUCT_SYNC expects ${row.key} in facts.yml`,
        RULE.productSync
      )
      continue
    }
    if (!product.includes(row.needle)) {
      fail(
        'facts',
        'memory-bank/product.md',
        `Inventory missing "${row.needle}" for ${row.key} (facts.yml ↔ product.md)`,
        RULE.productSync
      )
    }
  }
}

/** Product lifecycle lives in `status`. `metric` is numbers only. */
const PRODUCT_STATUSES = [
  'active',
  'under development',
  'personal use',
  'discontinued',
  'failed',
]
const LIFECYCLE_IN_METRIC_RE =
  /\b(in design|under development|failed|personal use|discontinued|deprecated|coming soon|in progress|live for|published)\b/i

function checkProductMetricText(filePath, metric) {
  if (metric == null || String(metric).trim() === '') return
  for (const badge of String(metric).split(' · ')) {
    const text = badge.trim()
    if (LIFECYCLE_IN_METRIC_RE.test(text)) {
      fail(
        'lifecycle',
        rel(filePath),
        `metric badge "${text}" is lifecycle, not a KPI. Move it to status and omit metric when there is no verified number`,
        RULE.lifecycle
      )
    } else if (!/\d/.test(text)) {
      fail(
        'lifecycle',
        rel(filePath),
        `metric badge "${text}" has no number. Use "{number} {noun}" or omit metric`,
        RULE.lifecycle
      )
    }
  }
}

function checkProductLifecycle() {
  const cfg = PAIRED_TYPES.products
  const { items } = loadIndexItems('products')
  for (const item of items) {
    if (item.draft) continue
    const status = String(item.data.status ?? '').trim()
    if (status && !PRODUCT_STATUSES.includes(status)) {
      fail(
        'lifecycle',
        rel(item.filePath),
        `status "${status}" is not allowed (${PRODUCT_STATUSES.join(', ')})`,
        RULE.lifecycle
      )
    }
    checkProductMetricText(item.filePath, item.data.metric)

    const detailPath = path.join(ROOT, cfg.detailDir, `${item.slug}.md`)
    if (!fs.existsSync(detailPath)) continue
    const { data } = parseFrontmatter(readFile(detailPath))
    if (isDraft(data)) continue
    checkProductMetricText(detailPath, data.metric)
  }
}

/** Every live product detail answers the same reader questions. */
const PRODUCT_BODY_SECTIONS = [
  { label: '**Who it is for.** (or **Who it was for.**)', re: /\*\*Who it (is|was) for\.\*\*/ },
  { label: '**Impact.** or **Status.**', re: /\*\*(Impact|Status)\.\*\*/ },
]

function checkProductDetailShape() {
  const cfg = PAIRED_TYPES.products
  const { items } = loadIndexItems('products')
  for (const item of items) {
    if (item.draft) continue
    const detailPath = path.join(ROOT, cfg.detailDir, `${item.slug}.md`)
    if (!fs.existsSync(detailPath)) continue
    const { data, body } = parseFrontmatter(readFile(detailPath))
    if (isDraft(data)) continue
    for (const key of ['why', 'stack']) {
      if (missingField(data, key)) {
        fail(
          'productShape',
          rel(detailPath),
          key === 'stack'
            ? 'Missing stack frontmatter (tech stack line, or stack: none for non-software entries)'
            : 'Missing why frontmatter (the problem, in one sentence)',
          RULE.productShape
        )
      }
    }
    for (const section of PRODUCT_BODY_SECTIONS) {
      if (!section.re.test(body ?? '')) {
        fail(
          'productShape',
          rel(detailPath),
          `Body is missing the ${section.label} block`,
          RULE.productShape
        )
      }
    }
  }
}

const LEADERSHIP_TYPES = ['products', 'community']

function leadershipValue(data) {
  if (data?.leadership == null) return null
  const text = String(data.leadership).trim()
  return text || null
}

function checkLeadership() {
  for (const type of LEADERSHIP_TYPES) {
    const cfg = PAIRED_TYPES[type]
    const { items } = loadIndexItems(type)
    for (const item of items) {
      if (item.draft) continue
      const indexLeadership = leadershipValue(item.data)
      if (!indexLeadership) {
        fail(
          'leadership',
          rel(item.filePath),
          `Missing leadership frontmatter for ${type} (set a leadership line or leadership: none)`,
          RULE.leadership
        )
        continue
      }

      const detailPath = path.join(ROOT, cfg.detailDir, `${item.slug}.md`)
      if (!fs.existsSync(detailPath)) continue
      const { data } = parseFrontmatter(readFile(detailPath))
      if (isDraft(data)) continue
      const detailLeadership = leadershipValue(data)
      if (detailLeadership !== indexLeadership) {
        fail(
          'leadership',
          rel(detailPath),
          `leadership must match index character-for-character (index: ${JSON.stringify(indexLeadership)})`,
          RULE.leadership
        )
      }

      if (indexLeadership.toLowerCase() === 'none') continue
      for (const num of extractMetricNumbers(indexLeadership)) {
        // Leadership prose may omit numbers; when present they need registry.
        // Loaded later via factsState in main — deferred check below uses same extract.
      }
    }
  }
}

function checkLeadershipFacts(factsState) {
  if (!factsState.facts) return
  for (const type of LEADERSHIP_TYPES) {
    const { items } = loadIndexItems(type)
    for (const item of items) {
      if (item.draft) continue
      const text = leadershipValue(item.data)
      if (!text || text.toLowerCase() === 'none') continue
      for (const num of extractMetricNumbers(text)) {
        if (!factsState.allowed.has(num.key)) {
          fail(
            'leadership',
            rel(item.filePath),
            `leadership cites number "${num.display}" not found in facts.yml`,
            RULE.leadership
          )
        }
      }
    }
  }
}

/** Me body must not drift from LearnPack registry installs. */
function checkMeRegistryDrift(factsState) {
  if (!factsState.facts) return
  const mePath = path.join(ROOT, 'src/content/me/_meta.md')
  const raw = readFile(mePath)
  const { body } = parseFrontmatter(raw)
  const installs = factsState.facts.learnpack_vscode_installs?.installs
  if (installs == null) return
  const expected = Number(installs)
  const display = expected.toLocaleString('en-US')
  if (!body.includes(display) && !body.includes(String(expected))) {
    fail(
      'facts',
      rel(mePath),
      `Me bio must cite LearnPack installs as ${display} (facts.yml learnpack_vscode_installs)`,
      RULE.facts
    )
  }
  // Common drift: inflated marketplace figure without registry update
  if (/111,?000/.test(body)) {
    fail(
      'facts',
      rel(mePath),
      'Me bio cites 111,000 LearnPack installs; registry is 88,268 — update facts.yml before raising the public figure',
      RULE.facts
    )
  }

  // Enforce the public Me KPIs that must stay registry-aligned (not every numeral in prose).
  const requiredMeNeedles = [
    {
      label: 'team_led',
      needles: ['150+'],
      fact: 'team_led.people',
    },
    {
      label: 'syllabi_learners',
      needles: ['8,500', '8500'],
      fact: 'syllabi_learners.learners',
    },
  ]
  for (const row of requiredMeNeedles) {
    if (!row.needles.some((n) => body.includes(n))) {
      fail(
        'facts',
        rel(mePath),
        `Me bio must include ${row.needles[0]} (${row.fact})`,
        RULE.facts
      )
    }
  }
}

function checkMcpRegistries() {
  const anglesPath = path.join(ROOT, 'angles.yml')
  const experiencePath = path.join(ROOT, 'experience.yml')
  if (!fs.existsSync(anglesPath)) {
    fail('mcpRegistry', 'angles.yml', 'Missing angles.yml', RULE.mcpRegistry)
    return
  }
  if (!fs.existsSync(experiencePath)) {
    fail(
      'mcpRegistry',
      'experience.yml',
      'Missing experience.yml',
      RULE.mcpRegistry
    )
    return
  }

  const anglesDoc = parseYaml(readFile(anglesPath)) ?? {}
  const angles = Array.isArray(anglesDoc.angles) ? anglesDoc.angles : []
  const { routes } = collectRoutes()
  const pathSet = new Set(routes.map((r) => r.path))
  const facts = parseYaml(readFile(path.join(ROOT, 'facts.yml'))) ?? {}

  for (const angle of angles) {
    const proofs = Array.isArray(angle.proof) ? angle.proof : []
    for (const proof of proofs) {
      if (proof?.path) {
        const p = String(proof.path).trim()
        if (!pathSet.has(p)) {
          fail(
            'mcpRegistry',
            'angles.yml',
            `Angle "${angle.id}" proof path "${p}" is not a live route`,
            RULE.mcpRegistry
          )
        }
      }
      if (proof?.fact) {
        const [factKey, field] = String(proof.fact).split('.')
        const entry = facts[factKey]
        if (!entry || (field && entry[field] == null)) {
          fail(
            'mcpRegistry',
            'angles.yml',
            `Angle "${angle.id}" proof fact "${proof.fact}" missing from facts.yml`,
            RULE.mcpRegistry
          )
        }
      }
    }
  }

  const experienceDoc = parseYaml(readFile(experiencePath)) ?? {}
  const roles = Array.isArray(experienceDoc.roles) ? experienceDoc.roles : []
  for (const role of roles) {
    for (const key of ['org', 'title', 'start', 'scope', 'source_url']) {
      if (!role?.[key] || !String(role[key]).trim()) {
        fail(
          'mcpRegistry',
          'experience.yml',
          `Role missing required "${key}"`,
          RULE.mcpRegistry
        )
      }
    }
  }
}

function checkPrivacyDenylist() {
  const files = [
    'angles.yml',
    'experience.yml',
    'src/content/me/_meta.md',
    'public/llms.txt',
  ]
  for (const relPath of files) {
    const abs = path.join(ROOT, relPath)
    if (!fs.existsSync(abs)) continue
    const text = readFile(abs)
    for (const needle of PRIVACY_DENYLIST) {
      if (text.includes(needle)) {
        fail(
          'privacy',
          relPath,
          `Public surface contains denylisted string ${JSON.stringify(needle)}`,
          RULE.privacy
        )
      }
    }
  }
}

function printErrorsAndExit() {
  if (errors.length === 0) {
    console.log('validate-content: ok')
    process.exit(0)
  }

  const byCheck = new Map()
  for (const err of errors) {
    if (!byCheck.has(err.check)) byCheck.set(err.check, [])
    byCheck.get(err.check).push(err)
  }

  console.error(`validate-content: ${errors.length} error(s)\n`)
  for (const [check, list] of byCheck) {
    console.error(`## ${check} (${list.length})`)
    for (const err of list) {
      console.error(`  ${err.file}`)
      console.error(`    ${err.message}`)
      console.error(`    rule: ${err.rule}`)
    }
    console.error('')
  }
  process.exit(1)
}

function main() {
  const { routes } = collectRoutes()
  const routePaths = new Set(routes.map((r) => r.path))

  checkSchema()
  checkSchemaType()
  checkPairing()
  checkPlaceholders()
  checkPins()
  checkLinks(routePaths)

  const factsState = loadFacts()
  checkFactsRegistry(factsState)
  checkProductSync(factsState)
  checkProductLifecycle()
  checkProductDetailShape()
  checkLeadership()
  checkLeadershipFacts(factsState)
  checkMeRegistryDrift(factsState)
  checkMcpRegistries()
  checkPrivacyDenylist()

  printErrorsAndExit()
}

main()
