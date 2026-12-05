import { next, rewrite } from '@vercel/functions'

/**
 * PageSpeed-safe Accept: text/markdown negotiation.
 * - Narrow matcher (no static assets)
 * - Strict prefer-markdown (HTML q wins → pass through)
 * - Zero I/O / no fetch on the HTML fast path
 */
export const config = {
  matcher: [
    '/',
    '/((?!api|_next|assets|.*\\.[a-zA-Z0-9]+$).*)',
  ],
}

const NOT_FOUND_MD = `# Page not found

This page does not exist or has been moved.

- [Home](/)
- [llms.txt](/llms.txt)
- [Content index](/content/index.md)
- [MCP](/mcp)
`

function parseAccept(header: string | null): Array<{ type: string; q: number }> {
  if (!header) return []
  return header.split(',').map((part) => {
    const [type, ...params] = part.split(';').map((s) => s.trim())
    const qParam = params.find((p) => p.startsWith('q='))
    const q = qParam ? Number.parseFloat(qParam.slice(2)) : 1
    return { type: type.toLowerCase(), q: Number.isFinite(q) ? q : 0 }
  })
}

/** True only when text/markdown is present with q>0 and not dominated by HTML. */
function prefersMarkdown(accept: string | null): boolean {
  const parts = parseAccept(accept)
  if (parts.length === 0) return false

  let mdQ = 0
  let htmlQ = 0
  let starQ = 0
  for (const { type, q } of parts) {
    if (q <= 0) continue
    if (type === 'text/markdown') mdQ = Math.max(mdQ, q)
    if (type === 'text/html') htmlQ = Math.max(htmlQ, q)
    if (type === '*/*') starQ = Math.max(starQ, q)
  }

  if (mdQ <= 0) return false
  // Explicit HTML preference at equal or higher q → HTML
  if (htmlQ > 0 && htmlQ >= mdQ) return false
  // Browsers send text/html,*/*;q=0.8 — do not treat */* as markdown
  if (htmlQ <= 0 && starQ > 0 && mdQ < starQ) return false
  return true
}

function twinPath(pathname: string): string {
  if (pathname === '/' || pathname === '') return '/index.md'
  const clean = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  return `${clean}/index.md`
}

export default function middleware(request: Request): Response {
  const url = new URL(request.url)

  // MCP Streamable HTTP: vercel.json cannot match on request method, so POST/DELETE/etc.
  // to /mcp rewrite here. GET with Accept application/json|text/event-stream uses the
  // vercel.json Accept rewrite. Never negotiate markdown for non-GET MCP traffic.
  if (
    url.pathname === '/mcp' &&
    request.method !== 'GET' &&
    request.method !== 'HEAD'
  ) {
    return rewrite(new URL('/api/site-mcp', url.origin))
  }

  if (!prefersMarkdown(request.headers.get('accept'))) {
    return next({
      headers: { Vary: 'Accept' },
    })
  }

  // Known content bodies under /content/*.md — prefer those when present path maps
  const path = url.pathname.endsWith('/') && url.pathname !== '/'
    ? url.pathname.slice(0, -1)
    : url.pathname

  const contentMapped =
    path.startsWith('/posts/') ||
    path.startsWith('/talks/') ||
    path.startsWith('/community/') ||
    path.startsWith('/podcasts/') ||
    path.startsWith('/papers/') ||
    path.startsWith('/products/') ||
    path.startsWith('/awards/')

  if (contentMapped) {
    const mdUrl = new URL(`/content${path}.md`, url.origin)
    return rewrite(mdUrl, {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        Vary: 'Accept',
      },
    })
  }

  const twin = twinPath(path === '' ? '/' : path)
  const twinUrl = new URL(twin, url.origin)

  // For unknown paths, return markdown 404 without I/O probing
  const knownPrefixes = [
    '/',
    '/me',
    '/awards',
    '/evals',
    '/about',
    '/contact',
    '/privacy',
    '/docs',
    '/mcp',
    '/writing',
    '/papers',
    '/products',
    '/podcasts',
    '/talks',
    '/community',
  ]
  if (!knownPrefixes.includes(path) && path !== '/') {
    // Allow nested twins under known sections only when contentMapped handled above
    const first = '/' + path.split('/').filter(Boolean)[0]
    if (!knownPrefixes.includes(first) && first !== '/content') {
      return new Response(NOT_FOUND_MD, {
        status: 404,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          Vary: 'Accept',
        },
      })
    }
  }

  return rewrite(twinUrl, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
    },
  })
}
