import {
  ORIGIN,
  TOOLS,
  assertPublic,
  catalogExists,
  clientIp,
  rateLimit,
  runTool,
  toolText,
} from './lib/recruiter-api.js'

type JsonRpcId = string | number | null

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

export async function GET(request: Request) {
  if (!rateLimit(clientIp(request)).ok) {
    return new Response('Rate limit exceeded', { status: 429 })
  }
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

  if (!rateLimit(clientIp(request)).ok) {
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
      if (!catalogExists()) {
        return jsonRpcError(
          id,
          -32000,
          'MCP catalog missing — run npm run build to generate api/mcp-data'
        )
      }
      const result = runTool(name, args)
      if (result.kind === 'invalid') {
        // MCP keeps soft validation in the tool payload (agents expect content).
        return jsonRpcResult(
          id,
          toolText({ error: result.code, message: result.message })
        )
      }
      return jsonRpcResult(id, toolText(result.data))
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
