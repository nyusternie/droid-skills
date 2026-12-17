// apps/web/src/lib/mcp-rpc.test.js — fixtures prove the /mcp JSON-RPC
// dispatcher (functions/mcp.ts) end to end with an injected fetcher: the
// handshake pi performs (initialize → notifications/initialized →
// tools/list → tools/call), tool + resource results, and the JSON-RPC
// error envelopes. CI gate.
import { describe, it, expect } from 'vitest'
import { rpcDispatch, PROTOCOL_VERSION, TOOLS } from '../../../../functions/mcp.ts'

const CATALOG = {
  generated: '2026-12-17T00:00:00.000Z',
  base: 'https://droidskills.dev',
  skills: [
    {
      slug: 'adb',
      name: 'adb',
      description: 'Use when a task involves ADB.',
      url: 'https://droidskills.dev/adb/SKILL.md',
    },
    {
      slug: 'droidskills',
      name: 'droidskills',
      description: 'Use when a request involves Android.',
      url: 'https://droidskills.dev/SKILL.md',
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

function toolsShapeOk(tools) {
  return (
    tools.length === 2 &&
    tools[0].name === 'list_skills' &&
    tools[1].name === 'get_skill' &&
    tools[1].inputSchema.required[0] === 'slug'
  )
}

describe('rpcDispatch — the pi handshake', () => {
  it('initialize answers protocolVersion, capabilities, serverInfo, instructions', async () => {
    const out = await rpcDispatch(
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: 'pi' } },
      },
      fetcher,
    )
    expect(out).toEqual({
      jsonrpc: '2.0',
      id: 1,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: 'droidskills', version: '1.0.0' },
        instructions: expect.stringContaining('droidskills.dev'),
      },
    })
  })

  it('notifications/initialized is a notification: null (HTTP 202)', async () => {
    const out = await rpcDispatch({ jsonrpc: '2.0', method: 'notifications/initialized' }, fetcher)
    expect(out).toBe(null)
  })

  it('ping answers an empty result', async () => {
    const out = await rpcDispatch({ jsonrpc: '2.0', id: 7, method: 'ping' }, fetcher)
    expect(out).toEqual({ jsonrpc: '2.0', id: 7, result: {} })
  })

  it('tools/list exposes list_skills + get_skill with schemas', async () => {
    const out = await rpcDispatch({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, fetcher)
    expect(out).toEqual({ jsonrpc: '2.0', id: 2, result: { tools: TOOLS } })
    expect(toolsShapeOk(TOOLS)).toBe(true)
  })

  it('tools/call list_skills renders slug — trigger — url per skill', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_skills', arguments: {} } },
      fetcher,
    )
    const text = out.result.content[0].text
    expect(out.result.isError).toBe(false)
    expect(text).toContain('2 skill(s)')
    expect(text).toContain('adb — Use when a task involves ADB.')
    expect(text).toContain('https://droidskills.dev/adb/SKILL.md')
    expect(text).toContain('https://droidskills.dev/SKILL.md')
  })

  it('tools/call get_skill returns the SKILL.md verbatim', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_skill', arguments: { slug: 'adb' } } },
      fetcher,
    )
    expect(out.result).toEqual({ content: [{ type: 'text', text: ADB_FILE }], isError: false })
  })

  it('tools/call get_skill returns the root index verbatim too', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'get_skill', arguments: { slug: 'droidskills' } } },
      fetcher,
    )
    expect(out.result).toEqual({ content: [{ type: 'text', text: ROOT_FILE }], isError: false })
  })

  it('tools/call get_skill with an unknown slug is a tool error listing valid slugs', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'get_skill', arguments: { slug: 'nope' } } },
      fetcher,
    )
    expect(out.result.isError).toBe(true)
    expect(out.result.content[0].text).toContain("Unknown skill 'nope'")
    expect(out.result.content[0].text).toContain('adb, droidskills')
  })

  it('tools/call get_skill without a slug is -32602', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'get_skill', arguments: {} } },
      fetcher,
    )
    expect(out.error.code).toBe(-32602)
  })

  it('tools/call with an unknown tool name is -32602', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'rm_rf', arguments: {} } },
      fetcher,
    )
    expect(out.error.code).toBe(-32602)
  })
})

describe('rpcDispatch — resources', () => {
  it('resources/list maps every skill to its https URL with text/markdown', async () => {
    const out = await rpcDispatch({ jsonrpc: '2.0', id: 10, method: 'resources/list' }, fetcher)
    expect(out.result.resources).toEqual([
      {
        uri: 'https://droidskills.dev/adb/SKILL.md',
        name: 'adb',
        description: 'Use when a task involves ADB.',
        mimeType: 'text/markdown',
      },
      {
        uri: 'https://droidskills.dev/SKILL.md',
        name: 'droidskills',
        description: 'Use when a request involves Android.',
        mimeType: 'text/markdown',
      },
    ])
  })

  it('resources/read returns the file verbatim', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 11, method: 'resources/read', params: { uri: 'https://droidskills.dev/adb/SKILL.md' } },
      fetcher,
    )
    expect(out.result).toEqual({
      contents: [{ uri: 'https://droidskills.dev/adb/SKILL.md', mimeType: 'text/markdown', text: ADB_FILE }],
    })
  })

  it('resources/read with an unknown uri is -32002', async () => {
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 12, method: 'resources/read', params: { uri: 'https://example.com/x' } },
      fetcher,
    )
    expect(out.error.code).toBe(-32002)
  })
})

describe('rpcDispatch — JSON-RPC envelopes', () => {
  it('unknown method is -32601', async () => {
    const out = await rpcDispatch({ jsonrpc: '2.0', id: 13, method: 'resources/subscribe' }, fetcher)
    expect(out.error.code).toBe(-32601)
  })

  it('non-2.0 or malformed bodies are -32600', async () => {
    expect((await rpcDispatch({ id: 1, method: 'ping' }, fetcher)).error.code).toBe(-32600)
    expect((await rpcDispatch({ jsonrpc: '1.0', id: 1, method: 'ping' }, fetcher)).error.code).toBe(-32600)
    expect((await rpcDispatch('ping', fetcher)).error.code).toBe(-32600)
    expect((await rpcDispatch(null, fetcher)).error.code).toBe(-32600)
  })

  it('batches (arrays) are rejected — single messages only', async () => {
    const out = await rpcDispatch([{ jsonrpc: '2.0', id: 1, method: 'ping' }], fetcher)
    expect(out.error.code).toBe(-32600)
  })

  it('a failing fetcher surfaces as -32603, not a crash', async () => {
    const boom = async () => {
      throw new Error('network down')
    }
    const out = await rpcDispatch(
      { jsonrpc: '2.0', id: 14, method: 'tools/call', params: { name: 'list_skills', arguments: {} } },
      boom,
    )
    expect(out.error.code).toBe(-32603)
    expect(out.error.message).toContain('network down')
  })
})
