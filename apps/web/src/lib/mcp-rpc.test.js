// apps/web/src/lib/mcp-rpc.test.js — fixtures prove the /mcp dual-face
// JSON-RPC dispatcher (functions/mcp.ts) end to end with an injected
// fetcher: the LEGACY handshake pi performs (initialize → tools), the
// MODERN 2026-07-28 face (server/discover + the official Skills extension
// — skills/list, skills/get, skill:// resources), the version-validation
// rules (-32020/-32022/-32602 + HTTP statuses), and the JSON-RPC error
// envelopes. CI gate.
import { describe, it, expect } from 'vitest'
import {
  rpcDispatch,
  LEGACY_PROTOCOL_VERSION,
  MODERN_PROTOCOL_VERSION,
  SKILLS_EXTENSION,
  META_VERSION,
  META_CLIENT_CAPABILITIES,
  TOOLS,
  buildTools,
} from '../../../../functions/mcp.ts'

const CATALOG = {
  generated: '2026-12-17T00:00:00.000Z',
  base: 'https://droidskills.dev',
  skills: [
    {
      slug: 'adb',
      name: 'adb',
      description: 'Use when a task involves ADB.',
      url: 'https://droidskills.dev/adb/SKILL.md',
      skillUri: 'skill://adb/SKILL.md',
      frontmatter: { name: 'adb', description: 'Use when a task involves ADB.', license: 'MIT' },
      digest: 'sha256:aaaa',
      size: 149,
    },
    {
      slug: 'droidskills',
      name: 'droidskills',
      description: 'Use when a request involves Android.',
      url: 'https://droidskills.dev/SKILL.md',
      skillUri: 'skill://droidskills/SKILL.md',
      frontmatter: { name: 'droidskills', description: 'Use when a request involves Android.', license: 'MIT' },
      digest: 'sha256:bbbb',
      size: 512,
    },
  ],
}

const ADB_FILE =
  '---\nname: "adb"\ndescription: "Use when a task involves ADB."\nlicense: MIT\n---\n\n# ADB — the bridge to the device\n'
const ROOT_FILE =
  '---\nname: droidskills\ndescription: Use when a request involves Android.\nlicense: MIT\n---\n\n# Droid Skills\n'

const fetcher = async (url) => {
  if (url === 'https://droidskills.dev/mcp-catalog.json') return JSON.stringify(CATALOG)
  if (url === 'https://droidskills.dev/adb/SKILL.md') return ADB_FILE
  if (url === 'https://droidskills.dev/SKILL.md') return ROOT_FILE
  throw new Error(`unexpected fetch ${url}`)
}

const meta = (extra = {}) => ({
  [META_VERSION]: MODERN_PROTOCOL_VERSION,
  [META_CLIENT_CAPABILITIES]: {},
  ...extra,
})

describe('rpcDispatch — LEGACY face (2025-06-18, what pi speaks)', () => {
  it('initialize answers protocolVersion, capabilities, serverInfo, instructions', async () => {
    const { rpc, status } = await rpcDispatch(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: LEGACY_PROTOCOL_VERSION } },
      fetcher,
    )
    expect(status).toBe(200)
    expect(rpc).toEqual({
      jsonrpc: '2.0',
      id: 1,
      result: {
        protocolVersion: LEGACY_PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: 'droidskills', version: '1.0.0' },
        instructions: expect.stringContaining('droidskills.dev'),
      },
    })
  })

  it('notifications/initialized is a notification: rpc null + status 202', async () => {
    const out = await rpcDispatch({ jsonrpc: '2.0', method: 'notifications/initialized' }, fetcher)
    expect(out.rpc).toBe(null)
    expect(out.status).toBe(202)
    expect(out.protocolVersion).toBe(LEGACY_PROTOCOL_VERSION)
  })

  it('tools/list exposes list_skills + get_skill with schemas', async () => {
    const { rpc } = await rpcDispatch({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, fetcher)
    expect(rpc).toEqual({ jsonrpc: '2.0', id: 2, result: { tools: buildTools(['adb', 'droidskills']) } })
    expect(TOOLS.length).toBe(2)
    expect(TOOLS[1].inputSchema.required[0]).toBe('slug')
  })

  it('tools/list enumerates the LIVE catalog slugs — the advertised list cannot lag served skills', async () => {
    const grownCatalog = {
      ...CATALOG,
      skills: [
        ...CATALOG.skills,
        {
          ...CATALOG.skills[0],
          slug: 'brand-new-skill',
          name: 'brand-new-skill',
          url: 'https://droidskills.dev/brand-new-skill/SKILL.md',
          skillUri: 'skill://brand-new-skill/SKILL.md',
        },
      ],
    }
    const grownFetcher = async (url) => {
      if (url === 'https://droidskills.dev/mcp-catalog.json') return JSON.stringify(grownCatalog)
      throw new Error(`unexpected fetch ${url}`)
    }
    const { rpc } = await rpcDispatch({ jsonrpc: '2.0', id: 40, method: 'tools/list' }, grownFetcher)
    const desc = rpc.result.tools[1].inputSchema.properties.slug.description
    expect(desc).toBe("The skill slug — 'adb', 'brand-new-skill', or 'droidskills' for the root index.")
  })

  it('tools/list falls back to the static non-enumerating schema when the catalog is unreachable', async () => {
    const deadFetcher = async () => {
      throw new Error('catalog unreachable')
    }
    const { rpc, status } = await rpcDispatch({ jsonrpc: '2.0', id: 41, method: 'tools/list' }, deadFetcher)
    expect(status).toBe(200)
    expect(rpc.result.tools).toEqual(TOOLS)
  })

  it('tools/call list_skills renders slug — trigger — url per skill (legacy envelope, no resultType)', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_skills', arguments: {} } },
      fetcher,
    )
    const text = rpc.result.content[0].text
    expect(rpc.result.isError).toBe(false)
    expect(rpc.result.resultType).toBeUndefined()
    expect(text).toContain('2 skill(s)')
    expect(text).toContain('adb — Use when a task involves ADB.')
    expect(text).toContain('https://droidskills.dev/adb/SKILL.md')
  })

  it('tools/call get_skill returns the SKILL.md verbatim (and the root index too)', async () => {
    const adb = await rpcDispatch(
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_skill', arguments: { slug: 'adb' } } },
      fetcher,
    )
    expect(adb.rpc.result).toEqual({ content: [{ type: 'text', text: ADB_FILE }], isError: false })
    const root = await rpcDispatch(
      { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'get_skill', arguments: { slug: 'droidskills' } } },
      fetcher,
    )
    expect(root.rpc.result).toEqual({ content: [{ type: 'text', text: ROOT_FILE }], isError: false })
  })

  it('tools/call get_skill with an unknown slug is a tool error listing valid slugs', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'get_skill', arguments: { slug: 'nope' } } },
      fetcher,
    )
    expect(rpc.result.isError).toBe(true)
    expect(rpc.result.content[0].text).toContain("Unknown skill 'nope'")
    expect(rpc.result.content[0].text).toContain('adb, droidskills')
  })

  it('resources/list maps every skill to its https URL (legacy shape)', async () => {
    const { rpc } = await rpcDispatch({ jsonrpc: '2.0', id: 10, method: 'resources/list' }, fetcher)
    expect(rpc.result.resources.map((r) => r.uri)).toEqual([
      'https://droidskills.dev/adb/SKILL.md',
      'https://droidskills.dev/SKILL.md',
    ])
    expect(rpc.result.resultType).toBeUndefined()
  })

  it('resources/read returns the file verbatim; unknown https uri is the legacy -32002', async () => {
    const good = await rpcDispatch(
      { jsonrpc: '2.0', id: 11, method: 'resources/read', params: { uri: 'https://droidskills.dev/adb/SKILL.md' } },
      fetcher,
    )
    expect(good.rpc.result).toEqual({
      contents: [{ uri: 'https://droidskills.dev/adb/SKILL.md', mimeType: 'text/markdown', text: ADB_FILE }],
    })
    const bad = await rpcDispatch(
      { jsonrpc: '2.0', id: 12, method: 'resources/read', params: { uri: 'https://example.com/x' } },
      fetcher,
    )
    expect(bad.rpc.error.code).toBe(-32002)
  })

  it('ping answers an empty result', async () => {
    const { rpc } = await rpcDispatch({ jsonrpc: '2.0', id: 7, method: 'ping' }, fetcher)
    expect(rpc).toEqual({ jsonrpc: '2.0', id: 7, result: {} })
  })

  it('unknown method on the legacy face: 200 + -32601', async () => {
    const { rpc, status } = await rpcDispatch({ jsonrpc: '2.0', id: 13, method: 'prompts/list' }, fetcher)
    expect(status).toBe(200)
    expect(rpc.error.code).toBe(-32601)
  })
})

describe('rpcDispatch — MODERN face (2026-07-28 + io.modelcontextprotocol/skills)', () => {
  it('server/discover declares supportedVersions, resources, and the Skills extension', async () => {
    const { rpc, status } = await rpcDispatch(
      {
        jsonrpc: '2.0',
        id: 20,
        method: 'server/discover',
        params: { _meta: meta({ 'io.modelcontextprotocol/clientInfo': { name: 'pi', version: '1' } }) },
      },
      fetcher,
    )
    expect(status).toBe(200)
    expect(rpc.result).toEqual({
      resultType: 'complete',
      supportedVersions: [MODERN_PROTOCOL_VERSION],
      capabilities: { tools: {}, resources: {}, extensions: { [SKILLS_EXTENSION]: {} } },
      instructions: expect.stringContaining('droidskills.dev'),
      ttlMs: 3600000,
      cacheScope: 'public',
      _meta: { 'io.modelcontextprotocol/serverInfo': { name: 'droidskills', version: '1.0.0' } },
    })
  })

  it('skills/list returns skill:// entries with ALL frontmatter + the sha256/size manifest', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 21, method: 'skills/list', params: { _meta: meta() } },
      fetcher,
    )
    expect(rpc.result.resultType).toBe('complete')
    expect(rpc.result.ttlMs).toBe(300000)
    expect(rpc.result.cacheScope).toBe('public')
    expect(rpc.result._meta['io.modelcontextprotocol/serverInfo'].name).toBe('droidskills')
    expect(rpc.result.skills).toEqual([
      {
        uri: 'skill://adb/SKILL.md',
        frontmatter: { name: 'adb', description: 'Use when a task involves ADB.', license: 'MIT' },
        resources: [{ uri: 'skill://adb/SKILL.md', digest: 'sha256:aaaa', size: 149 }],
      },
      {
        uri: 'skill://droidskills/SKILL.md',
        frontmatter: { name: 'droidskills', description: 'Use when a request involves Android.', license: 'MIT' },
        resources: [{ uri: 'skill://droidskills/SKILL.md', digest: 'sha256:bbbb', size: 512 }],
      },
    ])
  })

  it('skills/get returns the same entry shape; unknown skill URI is -32602 (SEP-2640)', async () => {
    const good = await rpcDispatch(
      { jsonrpc: '2.0', id: 22, method: 'skills/get', params: { uri: 'skill://adb/SKILL.md', _meta: meta() } },
      fetcher,
    )
    expect(good.rpc.result.skill).toEqual({
      uri: 'skill://adb/SKILL.md',
      frontmatter: { name: 'adb', description: 'Use when a task involves ADB.', license: 'MIT' },
      resources: [{ uri: 'skill://adb/SKILL.md', digest: 'sha256:aaaa', size: 149 }],
    })
    const bad = await rpcDispatch(
      { jsonrpc: '2.0', id: 23, method: 'skills/get', params: { uri: 'skill://nope/SKILL.md', _meta: meta() } },
      fetcher,
    )
    expect(bad.rpc.error.code).toBe(-32602)
  })

  it('resources/read serves skill:// URIs with the 2026-07-28 envelope', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 24, method: 'resources/read', params: { uri: 'skill://adb/SKILL.md', _meta: meta() } },
      fetcher,
    )
    expect(rpc.result.resultType).toBe('complete')
    expect(rpc.result.contents).toEqual([{ uri: 'skill://adb/SKILL.md', mimeType: 'text/markdown', text: ADB_FILE }])
  })

  it('resources/list in modern mode lists the skill:// resources', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 25, method: 'resources/list', params: { _meta: meta() } },
      fetcher,
    )
    expect(rpc.result.resources.map((r) => r.uri)).toEqual([
      'skill://adb/SKILL.md',
      'skill://droidskills/SKILL.md',
    ])
    expect(rpc.result.resultType).toBe('complete')
  })

  it('shared methods take the modern envelope when the request _meta says 2026-07-28', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 26, method: 'tools/list', params: { _meta: meta() } },
      fetcher,
    )
    expect(rpc.result.resultType).toBe('complete')
    expect(rpc.result.tools).toEqual(buildTools(['adb', 'droidskills']))
  })

  it('unknown method on the modern face: HTTP 404 + -32601', async () => {
    const { rpc, status } = await rpcDispatch(
      { jsonrpc: '2.0', id: 27, method: 'prompts/list', params: { _meta: meta() } },
      fetcher,
    )
    expect(status).toBe(404)
    expect(rpc.error.code).toBe(-32601)
  })
})

describe('rpcDispatch — 2026-07-28 version validation', () => {
  it('modern methods without the required request _meta are -32602 + HTTP 400', async () => {
    const { rpc, status } = await rpcDispatch({ jsonrpc: '2.0', id: 30, method: 'skills/list', params: {} }, fetcher)
    expect(status).toBe(400)
    expect(rpc.error.code).toBe(-32602)
  })

  it('header/body protocolVersion mismatch is -32020 HeaderMismatch + HTTP 400', async () => {
    const { rpc, status } = await rpcDispatch(
      { jsonrpc: '2.0', id: 31, method: 'skills/list', params: { _meta: meta() } },
      fetcher,
      { headerProtocolVersion: LEGACY_PROTOCOL_VERSION },
    )
    expect(status).toBe(400)
    expect(rpc.error.code).toBe(-32020)
  })

  it('an unsupported protocol version is -32022 + HTTP 400 with supportedVersions in data', async () => {
    const { rpc, status } = await rpcDispatch(
      {
        jsonrpc: '2.0',
        id: 32,
        method: 'skills/list',
        params: { _meta: { [META_VERSION]: '2027-01-01', [META_CLIENT_CAPABILITIES]: {} } },
      },
      fetcher,
    )
    expect(status).toBe(400)
    expect(rpc.error.code).toBe(-32022)
    expect(rpc.error.data.supportedVersions).toContain(MODERN_PROTOCOL_VERSION)
  })

  it('a legacy-era version on a modern-only method is -32022 naming 2026-07-28', async () => {
    const { rpc, status } = await rpcDispatch(
      {
        jsonrpc: '2.0',
        id: 33,
        method: 'skills/list',
        params: { _meta: { [META_VERSION]: LEGACY_PROTOCOL_VERSION, [META_CLIENT_CAPABILITIES]: {} } },
      },
      fetcher,
    )
    expect(status).toBe(400)
    expect(rpc.error.code).toBe(-32022)
    expect(rpc.error.data.supportedVersions).toEqual([MODERN_PROTOCOL_VERSION])
  })

  it('the header alone can select the modern face (matching body-less version)', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 34, method: 'tools/list', params: { _meta: meta() } },
      fetcher,
      { headerProtocolVersion: MODERN_PROTOCOL_VERSION },
    )
    expect(rpc.result.resultType).toBe('complete')
  })
})

describe('rpcDispatch — JSON-RPC envelopes', () => {
  it('tools/call with an unknown tool name is -32602', async () => {
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'rm_rf', arguments: {} } },
      fetcher,
    )
    expect(rpc.error.code).toBe(-32602)
  })

  it('non-2.0 or malformed bodies are -32600', async () => {
    expect((await rpcDispatch({ id: 1, method: 'ping' }, fetcher)).rpc.error.code).toBe(-32600)
    expect((await rpcDispatch({ jsonrpc: '1.0', id: 1, method: 'ping' }, fetcher)).rpc.error.code).toBe(-32600)
    expect((await rpcDispatch('ping', fetcher)).rpc.error.code).toBe(-32600)
    expect((await rpcDispatch(null, fetcher)).rpc.error.code).toBe(-32600)
  })

  it('batches (arrays) are rejected — single messages only', async () => {
    const { rpc } = await rpcDispatch([{ jsonrpc: '2.0', id: 1, method: 'ping' }], fetcher)
    expect(rpc.error.code).toBe(-32600)
  })

  it('a failing fetcher surfaces as -32603, not a crash', async () => {
    const boom = async () => {
      throw new Error('network down')
    }
    const { rpc } = await rpcDispatch(
      { jsonrpc: '2.0', id: 14, method: 'tools/call', params: { name: 'list_skills', arguments: {} } },
      boom,
    )
    expect(rpc.error.code).toBe(-32603)
    expect(rpc.error.message).toContain('network down')
  })
})
