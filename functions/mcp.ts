// functions/mcp.ts — the ONE dynamic surface of droidskills.dev
// (AGENTS.md rule 4 amendment, owner ruling 2026-12-17): a stateless MCP
// (Model Context Protocol) server at https://droidskills.dev/mcp. Pure
// JSON-RPC dispatch lives in rpcDispatch (fixture-tested by
// apps/web/src/lib/mcp-rpc.test.js); the onRequest* handlers are thin
// Pages-Function glue. The server stores nothing and only re-serves the
// already-public static skill files by self-fetching the same origin —
// it can never gate content, and every other path falls through to
// static assets (Cloudflare Pages routing guarantee).
//
// DUAL-FACE protocol support (Phase 2, 2026-12-17):
// - LEGACY face — revision 2025-06-18: the `initialize` handshake, tools
//   (list_skills / get_skill), resources at https URLs. This is the face
//   pi speaks today (pi starts every connection with `initialize`).
// - MODERN face — revision 2026-07-28 (stateless): `server/discover`,
//   per-request `_meta`, and the OFFICIAL SKILLS EXTENSION
//   `io.modelcontextprotocol/skills` (SEP-2640, Final): `skills/list` +
//   `skills/get` serving this site's skills natively as
//   `skill://<name>/SKILL.md` — the Agent Skills format this site already
//   serves and CI-validates (skills-ref). All verified against the
//   2026-07-28 spec pages: discover shape, required request _meta
//   (protocolVersion + clientCapabilities; missing → -32602 + HTTP 400),
//   header-vs-body version match (-32020 HeaderMismatch + 400),
//   unsupported version (-32022 + 400), unknown method (-32601 + HTTP
//   404), result envelopes (resultType/ttlMs/cacheScope + result
//   _meta.serverInfo), skills/get unknown URI (-32602 per SEP-2640).
//
// Deliberate leniencies of a read-only public server, documented here:
// `Mcp-Param-{Name}` tools/call argument headers are NOT validated
// (no header-driven routing exists to diverge from the body), and
// requests carrying no version signals at all fall back to the legacy
// face. GET/SSE stays unsupported (405), as the Streamable HTTP
// transport permits for a stateless server.

const LEGACY_PROTOCOL_VERSION = '2025-06-18'
const MODERN_PROTOCOL_VERSION = '2026-07-28'
const SKILLS_EXTENSION = 'io.modelcontextprotocol/skills'
const META_VERSION = 'io.modelcontextprotocol/protocolVersion'
const META_CLIENT_INFO = 'io.modelcontextprotocol/clientInfo'
const META_CLIENT_CAPABILITIES = 'io.modelcontextprotocol/clientCapabilities'
const META_SERVER_INFO = 'io.modelcontextprotocol/serverInfo'

const SERVER_INFO = { name: 'droidskills', version: '1.0.0' }
const CATALOG_URL = 'https://droidskills.dev/mcp-catalog.json'
const INDEX_URL = 'https://droidskills.dev/SKILL.md'
const INSTRUCTIONS =
  'Verified, dated Android knowledge for AI agents. Call list_skills (or skills/list), then get_skill / skills/get for the skill that matches your task before acting. Full directory: https://droidskills.dev/SKILL.md'

/** Methods that exist only in revision 2026-07-28. */
const MODERN_ONLY_METHODS = new Set(['server/discover', 'skills/list', 'skills/get'])

/** Versions this endpoint speaks (legacy face = initialize-era servers). */
const SUPPORTED_VERSIONS = new Set([MODERN_PROTOCOL_VERSION, '2025-06-18', '2025-03-26', '2024-11-05'])

type FetchText = (url: string) => Promise<string>

interface CatalogSkill {
  slug: string
  name: string
  description: string
  url: string
  skillUri: string
  frontmatter: Record<string, string>
  digest: string
  size: number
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

function err(id: unknown, code: number, message: string, data?: unknown) {
  return { jsonrpc: '2.0' as const, id, error: { code, message, ...(data !== undefined ? { data } : {}) } }
}

/**
 * Dispatch outcome: the JSON-RPC envelope (null = notification → 202),
 * the HTTP status to answer with, and the protocol version of the face
 * that produced it (carried on the MCP-Protocol-Version response header).
 */
interface RpcOutcome {
  rpc: Record<string, unknown> | null
  status: number
  protocolVersion: string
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
            "The skill slug — call list_skills (or see https://droidskills.dev/SKILL.md) for the full directory; 'droidskills' is the root index.",
        },
      },
      required: ['slug'],
    },
  },
]

/** Enumerate the LIVE catalog slugs into the get_skill inputSchema description
 * so the advertised slugs can never lag behind what is actually served — the
 * static TOOLS above carry only a non-enumerating fallback (also served when
 * the catalog is unreachable). */
function buildTools(slugs: string[]) {
  const published = slugs.filter((s) => s !== 'droidskills')
  if (published.length === 0) return TOOLS
  const listed = published.map((s) => `'${s}'`).join(', ')
  return [
    TOOLS[0],
    {
      ...TOOLS[1],
      inputSchema: {
        ...TOOLS[1].inputSchema,
        properties: {
          slug: {
            type: 'string',
            description: `The skill slug — ${listed}, or 'droidskills' for the root index.`,
          },
        },
      },
    },
  ]
}

/** Wrap a result in the 2026-07-28 envelope (resultType/ttlMs/cacheScope + result _meta.serverInfo). */
function modernResult(id: unknown, result: Record<string, unknown>, ttlMs = 300000) {
  return ok(id, {
    ...result,
    resultType: 'complete',
    ttlMs,
    cacheScope: 'public',
    _meta: { [META_SERVER_INFO]: SERVER_INFO },
  })
}

/** A skills extension entry (SEP-2640): uri + ALL frontmatter fields + the file manifest. */
function skillEntry(s: CatalogSkill) {
  return {
    uri: s.skillUri,
    frontmatter: s.frontmatter,
    resources: [{ uri: s.skillUri, digest: s.digest, size: s.size }],
  }
}

function toolResult(id: unknown, text: string, isError = false) {
  return ok(id, { content: [{ type: 'text', text }], isError })
}

async function callTool(params: unknown, fetcher: FetchText, id: unknown, modern: boolean) {
  const p = (params ?? {}) as { name?: unknown; arguments?: unknown }
  const args = (p.arguments ?? {}) as { slug?: unknown }

  if (p.name === 'list_skills') {
    const skills = await loadCatalog(fetcher)
    const lines = skills.map((s) => `${s.slug} — ${s.description}\n  ${s.url}`)
    const result = {
      content: [
        {
          type: 'text',
          text:
            `${skills.length} skill(s). Fetch with get_skill (or plain HTTP):\n\n` +
            lines.join('\n\n') +
            `\n\nRoot index: ${INDEX_URL}`,
        },
      ],
      isError: false,
    }
    return modern ? modernResult(id, result) : ok(id, result)
  }

  if (p.name === 'get_skill') {
    const slug = args.slug
    if (typeof slug !== 'string' || slug.length === 0) {
      return err(id, -32602, "Invalid params: 'slug' (string) is required")
    }
    const skills = await loadCatalog(fetcher)
    const entry = skills.find((s) => s.slug === slug || s.name === slug)
    if (!entry) {
      const result = {
        content: [
          { type: 'text', text: `Unknown skill '${slug}'. Valid slugs: ${skills.map((s) => s.slug).join(', ')}` },
        ],
        isError: true,
      }
      return modern ? modernResult(id, result) : ok(id, result)
    }
    const result = { content: [{ type: 'text', text: await fetcher(entry.url) }], isError: false }
    return modern ? modernResult(id, result) : ok(id, result)
  }

  return err(id, -32602, `Unknown tool: ${String(p.name)}`)
}

/**
 * Pure JSON-RPC 2.0 dispatcher — BOTH protocol faces. Returns
 * { rpc, status, protocolVersion }: rpc is the response envelope or null
 * for notifications (HTTP layer answers 202); status is the HTTP status
 * to carry it; protocolVersion names the face that answered (response
 * header). `fetcher` is injected: the real self-fetch in production,
 * fixtures in tests. `ctx.headerProtocolVersion` carries the
 * MCP-Protocol-Version request header (validated against the body _meta
 * per the 2026-07-28 transport spec).
 */
export async function rpcDispatch(
  body: unknown,
  fetcher: FetchText = fetchText,
  ctx: { headerProtocolVersion?: string } = {},
): Promise<RpcOutcome> {
  const msg = body as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown }
  const valid =
    msg !== null &&
    typeof msg === 'object' &&
    !Array.isArray(msg) &&
    msg.jsonrpc === '2.0' &&
    typeof msg.method === 'string'
  if (!valid) {
    return { rpc: err(null, -32600, 'Invalid Request'), status: 200, protocolVersion: LEGACY_PROTOCOL_VERSION }
  }

  const method = msg.method as string
  const params = (msg.params ?? {}) as Record<string, unknown> & { _meta?: Record<string, unknown> }
  const meta = params._meta ?? {}
  const metaVersion = typeof meta[META_VERSION] === 'string' ? (meta[META_VERSION] as string) : undefined
  const headerVersion = ctx.headerProtocolVersion
  const id = msg.id
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id')
  if (!hasId) {
    return { rpc: null, status: 202, protocolVersion: LEGACY_PROTOCOL_VERSION } // notification
  }

  // --- protocol-version validation (2026-07-28 transport rules) --------
  if (metaVersion !== undefined && headerVersion !== undefined && metaVersion !== headerVersion) {
    return {
      rpc: err(id, -32020, `Header mismatch: MCP-Protocol-Version '${headerVersion}' does not match body _meta '${metaVersion}'`),
      status: 400,
      protocolVersion: MODERN_PROTOCOL_VERSION,
    }
  }
  const modernOnly = MODERN_ONLY_METHODS.has(method)
  const explicitVersion = metaVersion ?? headerVersion
  if (explicitVersion !== undefined && !SUPPORTED_VERSIONS.has(explicitVersion)) {
    return {
      rpc: err(id, -32022, `Unsupported protocol version: ${explicitVersion}`, {
        supportedVersions: [MODERN_PROTOCOL_VERSION, LEGACY_PROTOCOL_VERSION],
      }),
      status: 400,
      protocolVersion: MODERN_PROTOCOL_VERSION,
    }
  }
  const modern = modernOnly || explicitVersion === MODERN_PROTOCOL_VERSION
  if (modern) {
    // 2026-07-28 base: every request MUST carry _meta.protocolVersion +
    // _meta.clientCapabilities; missing → -32602 + HTTP 400.
    if (metaVersion === undefined || meta[META_CLIENT_CAPABILITIES] === undefined) {
      return {
        rpc: err(id, -32602, `Invalid params: 2026-07-28 requests require _meta.${META_VERSION} and _meta.${META_CLIENT_CAPABILITIES}`),
        status: 400,
        protocolVersion: MODERN_PROTOCOL_VERSION,
      }
    }
    if (modernOnly && metaVersion !== MODERN_PROTOCOL_VERSION) {
      return {
        rpc: err(id, -32022, `${method} requires protocol version ${MODERN_PROTOCOL_VERSION}`, {
          supportedVersions: [MODERN_PROTOCOL_VERSION],
        }),
        status: 400,
        protocolVersion: MODERN_PROTOCOL_VERSION,
      }
    }
  }
  const version = modern ? MODERN_PROTOCOL_VERSION : LEGACY_PROTOCOL_VERSION

  try {
    switch (method) {
      // --- LEGACY face (2025-06-18) --------------------------------------
      case 'initialize':
        return {
          rpc: ok(id, {
            protocolVersion: LEGACY_PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
              resources: { listChanged: false },
            },
            serverInfo: SERVER_INFO,
            instructions: INSTRUCTIONS,
          }),
          status: 200,
          protocolVersion: version,
        }

      // --- MODERN face (2026-07-28) --------------------------------------
      case 'server/discover':
        return {
          rpc: modernResult(
            id,
            {
              supportedVersions: [MODERN_PROTOCOL_VERSION],
              capabilities: {
                tools: {},
                resources: {},
                extensions: { [SKILLS_EXTENSION]: {} },
              },
              instructions: INSTRUCTIONS,
            },
            3600000,
          ),
          status: 200,
          protocolVersion: version,
        }
      case 'skills/list': {
        const skills = await loadCatalog(fetcher)
        return { rpc: modernResult(id, { skills: skills.map(skillEntry) }), status: 200, protocolVersion: version }
      }
      case 'skills/get': {
        const p = params as { uri?: unknown }
        const uri = p.uri
        if (typeof uri !== 'string' || uri.length === 0) {
          return { rpc: err(id, -32602, "Invalid params: 'uri' (string) is required"), status: 200, protocolVersion: version }
        }
        const skills = await loadCatalog(fetcher)
        const entry = skills.find((s) => s.skillUri === uri || s.url === uri)
        if (!entry) {
          // SEP-2640: unknown skill URI → -32602, same as resources/read.
          return { rpc: err(id, -32602, `Unknown skill: ${uri}`), status: 200, protocolVersion: version }
        }
        return { rpc: modernResult(id, { skill: skillEntry(entry) }), status: 200, protocolVersion: version }
      }

      // --- shared methods (envelope keyed on the detected face) ----------
      case 'ping':
        return { rpc: modern ? modernResult(id, {}) : ok(id, {}), status: 200, protocolVersion: version }
      case 'tools/list': {
        let tools = TOOLS
        try {
          const skills = await loadCatalog(fetcher)
          tools = buildTools(skills.map((s) => s.slug))
        } catch {
          // catalog unreachable — advertise the static (non-enumerating) schema
        }
        return {
          rpc: modern ? modernResult(id, { tools }) : ok(id, { tools }),
          status: 200,
          protocolVersion: version,
        }
      }
      case 'tools/call':
        return { rpc: await callTool(msg.params, fetcher, id, modern), status: 200, protocolVersion: version }
      case 'resources/list': {
        const skills = await loadCatalog(fetcher)
        if (modern) {
          return {
            rpc: modernResult(id, {
              resources: skills.map((s) => ({
                uri: s.skillUri,
                name: s.name,
                description: s.description,
                mimeType: 'text/markdown',
              })),
            }),
            status: 200,
            protocolVersion: version,
          }
        }
        return {
          rpc: ok(id, {
            resources: skills.map((s) => ({
              uri: s.url,
              name: s.name,
              description: s.description,
              mimeType: 'text/markdown',
            })),
          }),
          status: 200,
          protocolVersion: version,
        }
      }
      case 'resources/read': {
        const p = params as { uri?: unknown }
        const uri = p.uri
        if (typeof uri !== 'string' || uri.length === 0) {
          return { rpc: err(id, -32602, "Invalid params: 'uri' (string) is required"), status: 200, protocolVersion: version }
        }
        const skills = await loadCatalog(fetcher)
        const entry = skills.find((s) => s.skillUri === uri || s.url === uri)
        if (!entry) {
          // 2025-06-18 used -32002; 2026-07-28 mandates -32602.
          return { rpc: err(id, modern ? -32602 : -32002, `Resource not found: ${uri}`), status: 200, protocolVersion: version }
        }
        const result = { contents: [{ uri, mimeType: 'text/markdown', text: await fetcher(entry.url) }] }
        return { rpc: modern ? modernResult(id, result) : ok(id, result), status: 200, protocolVersion: version }
      }

      // --- unknown method: 2026-07-28 says 404, legacy says 200 ----------
      default:
        return { rpc: err(id, -32601, `Method not found: ${method}`), status: modern ? 404 : 200, protocolVersion: version }
    }
  } catch (e) {
    return {
      rpc: err(id, -32603, `Internal error: ${e instanceof Error ? e.message : String(e)}`),
      status: 200,
      protocolVersion: version,
    }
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

function jsonRpcResponse(status: number, payload: Record<string, unknown>, protocolVersion: string): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json', 'MCP-Protocol-Version': protocolVersion },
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
    return withCors(jsonRpcResponse(400, err(null, -32700, 'Parse error'), LEGACY_PROTOCOL_VERSION))
  }

  const ctx = { headerProtocolVersion: request.headers.get('MCP-Protocol-Version') || undefined }
  const { rpc, status, protocolVersion } = await rpcDispatch(body, fetchText, ctx)
  if (rpc === null) return withCors(new Response(null, { status: 202 }))
  return withCors(jsonRpcResponse(status, rpc, protocolVersion))
}

export {
  LEGACY_PROTOCOL_VERSION,
  MODERN_PROTOCOL_VERSION,
  SKILLS_EXTENSION,
  META_VERSION,
  META_CLIENT_CAPABILITIES,
  TOOLS,
  buildTools,
  CATALOG_URL,
  INDEX_URL,
}
