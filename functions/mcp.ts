// functions/mcp.ts — the ONE dynamic surface of droidskills.dev
// (AGENTS.md rule 4 amendment, owner ruling 2026-12-17): a stateless MCP
// (Model Context Protocol) server at https://droidskills.dev/mcp. The
// pure JSON-RPC dispatcher (rpcDispatch) is fixture-tested by
// apps/web/src/lib/mcp-rpc.test.js; the onRequest* handlers below are
// thin Pages-Function glue. The server stores nothing and only re-serves
// the already-public static skill files by self-fetching the same origin
// — it can never gate content, and every other path falls through to
// static assets (Cloudflare Pages routing guarantee).
//
// Wire shape (verified against the MCP spec + the pi MCP client docs,
// 2026-12-17): stateless Streamable HTTP — JSON-RPC 2.0 over POST;
// notifications (no id) get 202; GET/SSE is unsupported and returns 405,
// which the Streamable HTTP transport permits. pi consumes it as:
// pi mcp add droidskills --url https://droidskills.dev/mcp

const PROTOCOL_VERSION = '2025-06-18'
const SERVER_INFO = { name: 'droidskills', version: '1.0.0' }
const CATALOG_URL = 'https://droidskills.dev/mcp-catalog.json'
const INDEX_URL = 'https://droidskills.dev/SKILL.md'
const INSTRUCTIONS =
  'Verified, dated Android knowledge for AI agents. Call list_skills, then get_skill for the skill that matches your task before acting. Full directory: https://droidskills.dev/SKILL.md'

type FetchText = (url: string) => Promise<string>

interface CatalogSkill {
  slug: string
  name: string
  description: string
  url: string
}

/** Production content source: self-fetch the same origin's public files. */
const fetchText: FetchText = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`)
  return res.text()
}

async function loadCatalog(fetcher: FetchText): Promise<CatalogSkill[]> {
  const parsed = JSON.parse(await fetcher(CATALOG_URL)) as { skills?: CatalogSkill[] }
  if (!parsed || !Array.isArray(parsed.skills)) throw new Error('catalog malformed')
  return parsed.skills
}

function ok(id: unknown, result: unknown) {
  return { jsonrpc: '2.0' as const, id, result }
}

function err(id: unknown, code: number, message: string) {
  return { jsonrpc: '2.0' as const, id, error: { code, message } }
}

const TOOLS = [
  {
    name: 'list_skills',
    description:
      "List every published Droid Skills skill with its 'Use when…' trigger and SKILL.md URL. Call this first.",
    inputSchema: { type: 'object', properties: {}, required: [] as string[] },
  },
  {
    name: 'get_skill',
    description: "Get one skill's full SKILL.md verbatim (frontmatter + body), e.g. slug 'adb'.",
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description:
            "The skill slug — 'adb', 'android-versions', 'logcat', or 'droidskills' for the root index.",
        },
      },
      required: ['slug'],
    },
  },
]

function toolResult(id: unknown, text: string, isError = false) {
  return ok(id, { content: [{ type: 'text', text }], isError })
}

async function callTool(params: unknown, fetcher: FetchText, id: unknown) {
  const p = (params ?? {}) as { name?: unknown; arguments?: unknown }
  const args = (p.arguments ?? {}) as { slug?: unknown }

  if (p.name === 'list_skills') {
    const skills = await loadCatalog(fetcher)
    const lines = skills.map((s) => `${s.slug} — ${s.description}\n  ${s.url}`)
    return toolResult(
      id,
      `${skills.length} skill(s). Fetch with get_skill (or plain HTTP):\n\n` +
        lines.join('\n\n') +
        `\n\nRoot index: ${INDEX_URL}`,
    )
  }

  if (p.name === 'get_skill') {
    const slug = args.slug
    if (typeof slug !== 'string' || slug.length === 0) {
      return err(id, -32602, "Invalid params: 'slug' (string) is required")
    }
    const skills = await loadCatalog(fetcher)
    const entry = skills.find((s) => s.slug === slug || s.name === slug)
    if (!entry) {
      return toolResult(
        id,
        `Unknown skill '${slug}'. Valid slugs: ${skills.map((s) => s.slug).join(', ')}`,
        true,
      )
    }
    return toolResult(id, await fetcher(entry.url))
  }

  return err(id, -32602, `Unknown tool: ${String(p.name)}`)
}

async function listResources(fetcher: FetchText, id: unknown) {
  const skills = await loadCatalog(fetcher)
  return ok(id, {
    resources: skills.map((s) => ({
      uri: s.url,
      name: s.name,
      description: s.description,
      mimeType: 'text/markdown',
    })),
  })
}

async function readResource(params: unknown, fetcher: FetchText, id: unknown) {
  const p = (params ?? {}) as { uri?: unknown }
  const uri = p.uri
  if (typeof uri !== 'string' || uri.length === 0) {
    return err(id, -32602, "Invalid params: 'uri' (string) is required")
  }
  const skills = await loadCatalog(fetcher)
  const entry = skills.find((s) => s.url === uri)
  if (!entry) return err(id, -32002, `Resource not found: ${uri}`)
  return ok(id, { contents: [{ uri, mimeType: 'text/markdown', text: await fetcher(uri) }] })
}

/**
 * Pure JSON-RPC 2.0 dispatcher. Returns the response object, or null for
 * notifications (no `id` — the HTTP layer answers 202). `fetcher` is
 * injected: the real self-fetch in production, fixtures in tests.
 */
export async function rpcDispatch(
  body: unknown,
  fetcher: FetchText = fetchText,
): Promise<Record<string, unknown> | null> {
  const msg = body as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown }
  const valid =
    msg !== null &&
    typeof msg === 'object' &&
    !Array.isArray(msg) &&
    msg.jsonrpc === '2.0' &&
    typeof msg.method === 'string'
  if (!valid) return err(null, -32600, 'Invalid Request')

  const method = msg.method as string
  const id = msg.id
  if (!Object.prototype.hasOwnProperty.call(msg, 'id')) return null // notification

  try {
    switch (method) {
      case 'initialize':
        return ok(id, {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {
            tools: { listChanged: false },
            resources: { listChanged: false },
          },
          serverInfo: SERVER_INFO,
          instructions: INSTRUCTIONS,
        })
      case 'ping':
        return ok(id, {})
      case 'tools/list':
        return ok(id, { tools: TOOLS })
      case 'tools/call':
        return await callTool(msg.params, fetcher, id)
      case 'resources/list':
        return await listResources(fetcher, id)
      case 'resources/read':
        return await readResource(msg.params, fetcher, id)
      default:
        return err(id, -32601, `Method not found: ${method}`)
    }
  } catch (e) {
    return err(id, -32603, `Internal error: ${e instanceof Error ? e.message : String(e)}`)
  }
}

// --- Pages Function handlers (thin glue) --------------------------------

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Authorization, MCP-Protocol-Version, MCP-Session-Id, Mcp-Session-Id',
  'Access-Control-Expose-Headers': 'MCP-Session-Id, Mcp-Session-Id',
  'Access-Control-Max-Age': '86400',
}

const MAX_BODY_BYTES = 64 * 1024

function withCors(res: Response): Response {
  const headers = new Headers(res.headers)
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v)
  return new Response(res.body, { status: res.status, headers })
}

function jsonRpcResponse(status: number, payload: Record<string, unknown>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json', 'MCP-Protocol-Version': PROTOCOL_VERSION },
  })
}

export const onRequestOptions = (): Response => withCors(new Response(null, { status: 204 }))

export const onRequestGet = (): Response =>
  withCors(
    new Response('Method Not Allowed — stateless MCP server; POST JSON-RPC 2.0 messages.\n', {
      status: 405,
      headers: { Allow: 'POST, OPTIONS' },
    }),
  )

export const onRequestPost = async ({ request }: { request: Request }): Promise<Response> => {
  const length = Number(request.headers.get('content-length') || '0')
  if (length > MAX_BODY_BYTES) return withCors(new Response('Payload Too Large\n', { status: 413 }))

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return withCors(jsonRpcResponse(400, err(null, -32700, 'Parse error')))
  }

  const result = await rpcDispatch(body)
  if (result === null) return withCors(new Response(null, { status: 202 }))
  return withCors(jsonRpcResponse(200, result))
}

export { PROTOCOL_VERSION, TOOLS, CATALOG_URL, INDEX_URL }
