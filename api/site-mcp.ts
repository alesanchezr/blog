import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'

/** Inlined so the Vercel function has zero relative ESM imports (Node needs .js extensions). */
const PRIVACY_DENYLIST = [
  'Subway',
  'Banco de Crédito del Perú',
  'Banco de Credito del Peru',
  'BCP:',
  '$220k',
  '$250k',
  'Job Hunt Tracker',
  '15b3YKuSSm5PeBog-hhr8e6AGLe9sEw27O7W_mlvwQO4',
  'Nestlé',
  'Nestle',
  "L'Oréal",
  'Loreal',
  'Digitel',
  'Guanajuato state prison',
  'TV Azteca',
  'La Trinidad hospital',
]

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORIGIN = 'https://alesanchezr.com'

function resolveDataDir(): string {
  const candidates = [
    path.join(__dirname, 'mcp-data'),
    path.join(process.cwd(), 'api/mcp-data'),
    path.join(process.cwd(), 'mcp-data'),
    path.join(process.cwd(), 'dist/mcp-data'),
  ]
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'catalog.json'))) return dir
  }
  return candidates[0]
}

const DATA_DIR = resolveDataDir()
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 60

type JsonRpcId = string | number | null
type Catalog = {
  me: {
    name: string
    headline: string
    based: string
    now: string
    ask: string
    skip: string
    write: string
    bio: string
    url: string
  }
  site: { name: string; headline: string; oneliner: string; origin: string }
  entries: Array<{
    path: string
    title: string
    type: string
    sectionId: string | null
    slug: string | null
    description: string | null
    htmlUrl: string
    markdownUrl: string | null
    kpi: string | null
    kpiField: string | null
    leadership: string | null
  }>
}

type Angle = {
  id: string
  title: string
  pitch: string
  keywords: string[]
  proof: Array<{ path?: string; fact?: string }>
}

type Role = {
  org: string
  title: string
  start: string
  end?: string
  scope: string
  source_url: string
}

const rateMap = new Map<string, { count: number; reset: number }>()

function loadJson<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')) as T
}

function loadYaml<T>(name: string): T {
  return parseYaml(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')) as T
}

function assertPublic(payload: unknown): void {
  const text = JSON.stringify(payload)
  for (const needle of PRIVACY_DENYLIST) {
    if (text.includes(needle)) {
      throw new Error('Refusing to emit denylisted private content')
    }
  }
}

function clientIp(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  )
}

function rateLimit(ip: string): boolean {
  const now = Date.now()
  const row = rateMap.get(ip)
  if (!row || now > row.reset) {
    rateMap.set(ip, { count: 1, reset: now + RATE_LIMIT_WINDOW_MS })
    return true
  }
  if (row.count >= RATE_LIMIT_MAX) return false
  row.count += 1
  return true
}

function jsonRpcResult(id: JsonRpcId, result: unknown) {
  assertPublic(result)
  return Response.json({ jsonrpc: '2.0', id, result })
}

function jsonRpcError(id: JsonRpcId, code: number, message: string) {
  return Response.json({
    jsonrpc: '2.0',
    id,
    error: { code, message },
  })
}

function getData() {
  const catalog = loadJson<Catalog>('catalog.json')
  const anglesDoc = loadYaml<{ angles: Angle[] }>('angles.yml')
  const experienceDoc = loadYaml<{ roles: Role[] }>('experience.yml')
  const facts = loadYaml<Record<string, Record<string, unknown>>>('facts.yml')
  return {
    catalog,
    angles: anglesDoc.angles ?? [],
    roles: experienceDoc.roles ?? [],
    facts,
  }
}

const TOOLS = [
  {
    name: 'candidate_snapshot',
    description:
      '10-second screen: name, location, headline, focus, ask/skip, contact. Call first.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'positioning_angles',
    description:
      'Named positioning angles with keywords and proof links for matching a job or intro.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'fit_for_role',
    description:
      'Score public fit vs a job description. Requires job_title plus must_haves or a long raw_jd. Returns scorecard with receipts; prefers unknown over invention.',
    inputSchema: {
      type: 'object',
      properties: {
        job_title: { type: 'string' },
        must_haves: { type: 'array', items: { type: 'string' } },
        nice_to_haves: { type: 'array', items: { type: 'string' } },
        location: { type: 'string' },
        level: { type: 'string' },
        raw_jd: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'proof_points',
    description: 'Public KPI tray and leadership notes from live site entries.',
    inputSchema: {
      type: 'object',
      properties: {
        theme: {
          type: 'string',
          description: 'Optional filter: product|community|teaching|engineering|leadership',
        },
        limit: { type: 'number' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'flagship_work',
    description: 'Flagship shipped products, papers, and posts with URLs.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_evidence',
    description:
      'Fetch public markdown for a path/slug/URL, or a structured stub when there is no long-form body.',
    inputSchema: {
      type: 'object',
      properties: {
        topic_or_slug_or_url: { type: 'string' },
      },
      required: ['topic_or_slug_or_url'],
      additionalProperties: false,
    },
  },
  {
    name: 'social_proof',
    description: 'Awards and public credibility signals.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'how_to_engage',
    description: 'Preferred contact and outreach fields only (does not send email).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
]

function toolText(data: unknown) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
  }
}

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function scoreAngle(angle: Angle, haystack: string) {
  let score = 0
  const hits: string[] = []
  for (const kw of angle.keywords ?? []) {
    const n = normalize(kw)
    if (n && haystack.includes(n)) {
      score += 1
      hits.push(kw)
    }
  }
  return { score, hits }
}

function resolveProof(catalog: Catalog, proof: { path?: string; fact?: string }, facts: Record<string, Record<string, unknown>>) {
  if (proof.path) {
    const entry = catalog.entries.find((e) => e.path === proof.path)
    return {
      claim: entry?.title ?? proof.path,
      url: entry?.htmlUrl ?? `${ORIGIN}${proof.path}`,
      kpi: entry?.kpi ?? null,
      leadership: entry?.leadership ?? null,
    }
  }
  if (proof.fact) {
    const [key, field] = proof.fact.split('.')
    const value = facts[key]?.[field]
    return {
      claim: `${proof.fact}=${value}`,
      url: `${ORIGIN}/`,
      kpi: value != null ? String(value) : null,
      leadership: null,
    }
  }
  return null
}

async function callTool(name: string, args: Record<string, unknown>) {
  const { catalog, angles, roles, facts } = getData()

  switch (name) {
    case 'candidate_snapshot':
      return toolText({
        name: catalog.me.name,
        location: catalog.me.based,
        headline: catalog.me.headline,
        current_focus: catalog.me.now,
        open_to: catalog.me.ask,
        not_interested_in: catalog.me.skip,
        contact: catalog.me.write,
        availability_signal: catalog.me.now,
        source_urls: [catalog.me.url, `${ORIGIN}/`],
      })

    case 'positioning_angles':
      return toolText({
        angles: angles.map((a) => ({
          id: a.id,
          title: a.title,
          pitch: a.pitch,
          keywords: a.keywords,
          proof: (a.proof ?? [])
            .map((p) => resolveProof(catalog, p, facts))
            .filter(Boolean),
        })),
      })

    case 'fit_for_role': {
      const jobTitle = String(args.job_title ?? '').trim()
      const mustHaves = Array.isArray(args.must_haves)
        ? args.must_haves.map(String)
        : []
      const rawJd = String(args.raw_jd ?? '').trim()
      if (!jobTitle || (mustHaves.length === 0 && rawJd.length < 80)) {
        return toolText({
          error: 'not_enough_input',
          message:
            'fit_for_role requires job_title and either must_haves[] or raw_jd (≥80 chars). Use candidate_snapshot and positioning_angles instead.',
        })
      }

      const haystack = normalize(
        [jobTitle, mustHaves.join(' '), rawJd, String(args.level ?? ''), String(args.location ?? '')].join(' ')
      )
      const ranked = angles
        .map((a) => ({ angle: a, ...scoreAngle(a, haystack) }))
        .sort((a, b) => b.score - a.score)
      const best = ranked[0]
      const requirements = mustHaves.length
        ? mustHaves
        : rawJd
            .split(/[.\n]/)
            .map((s) => s.trim())
            .filter((s) => s.length > 20)
            .slice(0, 8)

      const scorecard = requirements.map((requirement) => {
        const reqNorm = normalize(requirement)
        const matchingEntries = catalog.entries.filter((e) => {
          const blob = normalize(
            [e.title, e.description, e.kpi, e.leadership].filter(Boolean).join(' ')
          )
          return reqNorm.split(' ').some((w) => w.length > 3 && blob.includes(w))
        })
        const angleHit = best && scoreAngle(best.angle, reqNorm).score > 0
        const evidence = matchingEntries.slice(0, 3).map((e) => ({
          claim: e.title,
          url: e.htmlUrl,
          kpi: e.kpi,
          excerpt: e.leadership || e.description || e.kpi,
        }))
        let status: 'met' | 'partial' | 'missing' | 'unknown' = 'unknown'
        if (evidence.length >= 2) status = 'met'
        else if (evidence.length === 1 || angleHit) status = 'partial'
        else if (matchingEntries.length === 0 && !angleHit) status = 'missing'
        return { requirement, status, evidence }
      })

      const met = scorecard.filter((s) => s.status === 'met').length
      const partial = scorecard.filter((s) => s.status === 'partial').length
      const independentProofs = new Set(
        scorecard.flatMap((s) => s.evidence.map((e) => e.url))
      ).size
      let verdict: string = 'weak_fit'
      let confidence: string = 'low'
      if (met >= 2 && independentProofs >= 2) {
        verdict = 'strong_fit'
        confidence = 'high'
      } else if (met + partial >= 2) {
        verdict = 'possible_fit'
        confidence = 'medium'
      } else if (best?.score > 0) {
        verdict = 'possible_fit'
        confidence = 'low'
      } else {
        verdict = 'mismatch'
        confidence = 'low'
      }
      // Cap: strong_fit only with ≥2 independent proofs
      if (verdict === 'strong_fit' && independentProofs < 2) {
        verdict = 'possible_fit'
        confidence = 'medium'
      }

      return toolText({
        verdict,
        recommended_angle: best
          ? { id: best.angle.id, title: best.angle.title, pitch: best.angle.pitch }
          : null,
        must_have_scorecard: scorecard,
        gaps: scorecard
          .filter((s) => s.status === 'missing' || s.status === 'unknown')
          .map((s) => s.requirement),
        questions_to_ask_candidate: scorecard
          .filter((s) => s.status === 'unknown')
          .slice(0, 3)
          .map((s) => `Can you share public proof for: ${s.requirement}?`),
        confidence,
        disclaimers: [
          'Public sources only; not an application.',
          'Prefer unknown over invention.',
        ],
        experience_spine: roles,
      })
    }

    case 'proof_points': {
      const theme = String(args.theme ?? '').toLowerCase()
      const limit = Math.min(Number(args.limit) || 25, 50)
      let rows = catalog.entries.filter((e) => e.kpi || e.leadership)
      if (theme) {
        rows = rows.filter((e) => {
          const blob = normalize(
            [e.sectionId, e.type, e.title, e.kpi, e.leadership].join(' ')
          )
          return blob.includes(theme)
        })
      }
      return toolText({
        points: rows.slice(0, limit).map((e) => ({
          label: e.title,
          metric: e.kpi,
          leadership: e.leadership,
          url: e.htmlUrl,
          section: e.sectionId,
        })),
      })
    }

    case 'flagship_work': {
      const paths = [
        '/products/learnpack',
        '/products/caxton',
        '/products/4geeks-lms',
        '/papers/mastering-technical-knowledge',
        '/papers/ai-engineer-interview-questions',
        '/posts/agent-guardrails-are-architecture-not-prompts',
        '/posts/how-ai-agents-shipped-990-edits-through-one-mcp-server',
        '/community/caracas-tech-meetup',
      ]
      const items = paths
        .map((p) => catalog.entries.find((e) => e.path === p))
        .filter(Boolean)
        .map((e) => ({
          name: e!.title,
          one_liner: e!.description || e!.kpi || e!.leadership,
          role_signal: e!.leadership,
          urls: [e!.htmlUrl, e!.markdownUrl].filter(Boolean),
          why_it_matters_for_hiring: e!.kpi || e!.leadership || e!.description,
        }))
      return toolText({ items })
    }

    case 'get_evidence': {
      const q = String(args.topic_or_slug_or_url ?? '').trim()
      const entry =
        catalog.entries.find(
          (e) =>
            e.path === q ||
            e.htmlUrl === q ||
            e.slug === q ||
            e.path.endsWith(`/${q}`) ||
            normalize(e.title).includes(normalize(q))
        ) || null
      if (!entry) {
        return toolText({ found: false, query: q })
      }
      if (entry.markdownUrl) {
        const mdPath = entry.markdownUrl.replace(ORIGIN, '')
        const abs = path.join(process.cwd(), 'public', mdPath.replace(/^\//, ''))
        const distAbs = path.join(process.cwd(), 'dist', mdPath.replace(/^\//, ''))
        const file = fs.existsSync(abs)
          ? abs
          : fs.existsSync(distAbs)
            ? distAbs
            : null
        if (file) {
          const body = fs.readFileSync(file, 'utf8')
          return toolText({
            found: true,
            partial: false,
            title: entry.title,
            url: entry.htmlUrl,
            markdown_url: entry.markdownUrl,
            body,
          })
        }
      }
      return toolText({
        found: true,
        partial: true,
        title: entry.title,
        type: entry.type,
        url: entry.htmlUrl,
        kpi: entry.kpi,
        leadership: entry.leadership,
        description: entry.description,
        note: 'no long-form body',
        links: [entry.htmlUrl, `${ORIGIN}/llms.txt`, `${ORIGIN}/content/index.md`],
      })
    }

    case 'social_proof': {
      const awards = catalog.entries.filter(
        (e) => e.sectionId === 'awards' || e.path.startsWith('/awards')
      )
      return toolText({
        awards: awards.map((e) => ({
          title: e.title,
          url: e.htmlUrl,
          description: e.description,
        })),
        notable_reach: catalog.entries
          .filter((e) => e.kpi && (e.sectionId === 'community' || e.sectionId === 'talks'))
          .slice(0, 10)
          .map((e) => ({ title: e.title, kpi: e.kpi, url: e.htmlUrl })),
      })
    }

    case 'how_to_engage':
      return toolText({
        preferred_contact: catalog.me.write,
        mention: catalog.me.ask,
        avoid: catalog.me.skip,
        suggested_email_fields: {
          subject_angle: 'Role or intro context + Alejandro Sánchez',
          proof_line_1: 'Cite one public product or paper URL',
          proof_line_2: 'Cite one leadership or community proof URL',
        },
        profiles: {
          site: ORIGIN,
          me: catalog.me.url,
          mcp: `${ORIGIN}/mcp`,
          docs: `${ORIGIN}/docs`,
        },
        note: 'This tool does not send email.',
      })

    default:
      throw new Error(`Unknown tool: ${name}`)
  }
}

export async function GET(request: Request) {
  if (!rateLimit(clientIp(request))) {
    return new Response('Rate limit exceeded', { status: 429 })
  }
  // Optional SSE stream — advertise method not allowed for simple GET without SSE intent
  const accept = request.headers.get('accept') || ''
  if (accept.includes('text/event-stream')) {
    return new Response(null, { status: 405 })
  }
  return Response.json({
    name: 'com.alesanchezr/site-mcp',
    version: '1.0.0',
    transport: 'streamable-http',
    docs: `${ORIGIN}/mcp`,
  })
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin) {
    try {
      const host = new URL(origin).host
      const allowed =
        host === 'alesanchezr.com' ||
        host.endsWith('.alesanchezr.com') ||
        host.endsWith('.vercel.app') ||
        host === 'localhost' ||
        host.startsWith('127.')
      if (!allowed) {
        return new Response('Forbidden origin', { status: 403 })
      }
    } catch {
      return new Response('Forbidden origin', { status: 403 })
    }
  }

  if (!rateLimit(clientIp(request))) {
    return new Response('Rate limit exceeded', { status: 429 })
  }

  let body: {
    jsonrpc?: string
    id?: JsonRpcId
    method?: string
    params?: Record<string, unknown>
  }
  try {
    body = await request.json()
  } catch {
    return jsonRpcError(null, -32700, 'Parse error')
  }

  const id = body.id ?? null
  const method = body.method

  if (method === 'initialize') {
    return jsonRpcResult(id, {
      protocolVersion: '2025-03-26',
      capabilities: { tools: {} },
      serverInfo: {
        name: 'com.alesanchezr/site-mcp',
        version: '1.0.0',
      },
      instructions:
        'Public recruiter-shaped MCP for Alejandro Sánchez. Call candidate_snapshot first. fit_for_role needs a real JD.',
    })
  }

  if (method === 'notifications/initialized' || method === 'initialized') {
    return new Response(null, { status: 202 })
  }

  if (method === 'tools/list') {
    return jsonRpcResult(id, { tools: TOOLS })
  }

  if (method === 'tools/call') {
    const params = body.params ?? {}
    const name = String(params.name ?? '')
    const args = (params.arguments ?? {}) as Record<string, unknown>
    try {
      if (!fs.existsSync(path.join(DATA_DIR, 'catalog.json'))) {
        return jsonRpcError(
          id,
          -32000,
          'MCP catalog missing — run npm run build to generate api/mcp-data'
        )
      }
      const result = await callTool(name, args)
      return jsonRpcResult(id, result)
    } catch (err) {
      return jsonRpcError(
        id,
        -32603,
        err instanceof Error ? err.message : 'Internal error'
      )
    }
  }

  if (method === 'ping') {
    return jsonRpcResult(id, {})
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`)
}
