import {
  attachRateLimit,
  catalogExists,
  clientIp,
  jsonOk,
  problem,
  rateLimit,
  runTool,
} from '../lib/recruiter-api.js'

function segments(request: Request): string[] {
  const url = new URL(request.url)
  const raw = url.pathname.replace(/^\/api\/v1\/?/, '').replace(/\/$/, '')
  if (!raw) return []
  return raw.split('/').filter(Boolean)
}

function methodNotAllowed(allow: string, instance: string): Response {
  const res = problem({
    status: 405,
    code: 'method_not_allowed',
    title: 'Method not allowed',
    detail: 'This endpoint does not support the requested HTTP method.',
    resolution: `Use ${allow}. See https://alesanchezr.com/openapi.json.`,
    instance,
  })
  res.headers.set('Allow', allow)
  return res
}

async function handle(
  request: Request,
  parts: string[]
): Promise<Response> {
  if (!catalogExists()) {
    return problem({
      status: 503,
      code: 'catalog_unavailable',
      title: 'Catalog unavailable',
      detail: 'Public API catalog is missing on this deployment.',
      resolution:
        'Retry later, or see https://alesanchezr.com/docs and https://alesanchezr.com/openapi.json.',
    })
  }

  const key = parts.join('/')
  const url = new URL(request.url)
  const method = request.method.toUpperCase()
  const instance = `${url.origin}${url.pathname}`

  if (key === 'candidate') {
    if (method !== 'GET' && method !== 'HEAD') {
      return methodNotAllowed('GET', instance)
    }
    const result = runTool('candidate_snapshot', {})
    if (result.kind !== 'ok') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Bad request',
        detail: result.message,
        resolution: 'Call GET /api/v1/candidate with no parameters.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  if (key === 'angles') {
    if (method !== 'GET' && method !== 'HEAD') {
      return methodNotAllowed('GET', instance)
    }
    const result = runTool('positioning_angles', {})
    if (result.kind !== 'ok') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Bad request',
        detail: result.message,
        resolution: 'Call GET /api/v1/angles with no parameters.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  if (key === 'fit') {
    if (method !== 'POST') return methodNotAllowed('POST', instance)
    let body: Record<string, unknown> = {}
    try {
      body = (await request.json()) as Record<string, unknown>
    } catch {
      return problem({
        status: 400,
        code: 'invalid_json',
        title: 'Invalid JSON',
        detail: 'Request body must be a JSON object.',
        resolution:
          'POST JSON with job_title and must_haves[] or raw_jd (≥80 chars). See /openapi.json.',
        instance,
      })
    }
    const result = runTool('fit_for_role', body)
    if (result.kind === 'invalid') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Not enough input',
        detail: result.message,
        resolution:
          'Provide job_title plus must_haves[] or raw_jd (≥80 chars). Start with GET /api/v1/candidate.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  if (key === 'proof-points') {
    if (method !== 'GET' && method !== 'HEAD') {
      return methodNotAllowed('GET', instance)
    }
    const theme = url.searchParams.get('theme') ?? undefined
    const limitRaw = url.searchParams.get('limit')
    const args: Record<string, unknown> = {}
    if (theme) args.theme = theme
    if (limitRaw != null) args.limit = Number(limitRaw)
    const result = runTool('proof_points', args)
    if (result.kind !== 'ok') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Bad request',
        detail: result.message,
        resolution:
          'Use optional theme and limit query params. See /openapi.json.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  if (key === 'flagship') {
    if (method !== 'GET' && method !== 'HEAD') {
      return methodNotAllowed('GET', instance)
    }
    const result = runTool('flagship_work', {})
    if (result.kind !== 'ok') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Bad request',
        detail: result.message,
        resolution: 'Call GET /api/v1/flagship with no parameters.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  if (key === 'evidence') {
    if (method !== 'GET' && method !== 'HEAD') {
      return methodNotAllowed('GET', instance)
    }
    const q = url.searchParams.get('q') ?? ''
    const result = runTool('get_evidence', { topic_or_slug_or_url: q })
    if (result.kind === 'invalid') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Missing query',
        detail: result.message,
        resolution:
          'Pass required query param q (path, slug, title fragment, or URL). See /openapi.json.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  if (key === 'social-proof') {
    if (method !== 'GET' && method !== 'HEAD') {
      return methodNotAllowed('GET', instance)
    }
    const result = runTool('social_proof', {})
    if (result.kind !== 'ok') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Bad request',
        detail: result.message,
        resolution: 'Call GET /api/v1/social-proof with no parameters.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  if (key === 'engage') {
    if (method !== 'GET' && method !== 'HEAD') {
      return methodNotAllowed('GET', instance)
    }
    const result = runTool('how_to_engage', {})
    if (result.kind !== 'ok') {
      return problem({
        status: 400,
        code: result.code,
        title: 'Bad request',
        detail: result.message,
        resolution: 'Call GET /api/v1/engage with no parameters.',
        instance,
      })
    }
    return jsonOk(result.data)
  }

  return problem({
    status: 404,
    code: 'not_found',
    title: 'Not found',
    detail: `No public API resource at /api/v1/${key || ''}.`,
    resolution:
      'Use GET /api/v1/candidate, /angles, /flagship, /proof-points, /evidence?q=, /social-proof, /engage, or POST /api/v1/fit. See https://alesanchezr.com/openapi.json and https://alesanchezr.com/docs.',
    instance,
  })
}

async function gated(request: Request): Promise<Response> {
  const rl = rateLimit(clientIp(request))
  if (!rl.ok) {
    return problem({
      status: 429,
      code: 'rate_limit_exceeded',
      title: 'Rate limit exceeded',
      detail: 'Too many requests from this client in the current window.',
      resolution:
        'Retry after the Retry-After / RateLimit t value (seconds). Public quota is 60 requests per 60-second window per IP.',
      instance: new URL(request.url).href,
      rateLimit: rl,
    })
  }
  try {
    return attachRateLimit(await handle(request, segments(request)), rl)
  } catch (err) {
    return attachRateLimit(
      problem({
        status: 500,
        code: 'internal_error',
        title: 'Internal error',
        detail: err instanceof Error ? err.message : 'Unexpected server error',
        resolution:
          'Retry once. If it persists, use https://alesanchezr.com/mcp or email aalejo@gmail.com.',
        instance: new URL(request.url).href,
      }),
      rl
    )
  }
}

export async function GET(request: Request) {
  return gated(request)
}

export async function HEAD(request: Request) {
  return gated(request)
}

export async function POST(request: Request) {
  return gated(request)
}

export async function PUT(request: Request) {
  return gated(request)
}

export async function PATCH(request: Request) {
  return gated(request)
}

export async function DELETE(request: Request) {
  return gated(request)
}
