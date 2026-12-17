// tools/generate-mcp-catalog.mjs — zero-dependency CI step (peer of
// tools/validate-skills.mjs). Runs AFTER `pnpm build` and BEFORE
// `wrangler pages deploy`: reads the BUILT, served skill files
// (apps/web/dist/<slug>/SKILL.md plus the root index apps/web/dist/SKILL.md)
// and emits apps/web/dist/mcp-catalog.json — the machine-readable catalog
// the /mcp Pages Function (functions/mcp.ts) serves its tools and
// resources from. Generated at build time from the dist/ output agents
// actually fetch, so the MCP layer can never drift from what is served
// (no fifth hand-maintained file — AGENTS.md rule 5). Pure helpers are
// exported and fixture-tested (apps/web/src/lib/mcp-catalog.test.js).

import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const BASE_URL = 'https://droidskills.dev'
export const INDEX_SLUG = 'droidskills'

/**
 * Parse the frontmatter fields of a served SKILL.md. Handles both house
 * styles: the generated per-skill files (double-quoted scalars with
 * backslash escapes — src/lib/skill-markdown.ts) and the hand-maintained
 * root public/SKILL.md (bare scalars). Returns null when there is no
 * frontmatter block.
 */
export function parseServedFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!m) return null
  const fields = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_-]+):\s*(.*)$/.exec(line)
    if (!kv) continue
    const raw = kv[2].trim()
    if (raw.startsWith('"')) {
      const q = /^"((?:[^"\\]|\\.)*)"\s*$/.exec(raw)
      if (q) fields[kv[1]] = q[1].replace(/\\(.)/g, '$1')
    } else if (raw.length > 0) {
      fields[kv[1]] = raw
    }
  }
  return fields
}

/**
 * Assemble the catalog object from parsed entries. Each entry carries the
 * fields BOTH /mcp faces need: the https URL (legacy face), the skill://
 * URI + full frontmatter + sha256 digest + byte size (the 2026-07-28
 * Skills extension manifest per SEP-2640).
 */
export function buildCatalog(entries) {
  const skills = entries.map((e) => ({
    slug: e.slug,
    name: e.name,
    description: e.description,
    url: e.slug === INDEX_SLUG ? `${BASE_URL}/SKILL.md` : `${BASE_URL}/${e.slug}/SKILL.md`,
    skillUri: `skill://${e.name}/SKILL.md`,
    frontmatter: e.frontmatter,
    digest: e.digest,
    size: e.size,
  }))
  return { generated: new Date().toISOString(), base: BASE_URL, skills }
}

function main() {
  const dist = join('apps', 'web', 'dist')
  const indexPath = join(dist, 'SKILL.md')
  if (!existsSync(indexPath)) {
    console.error(`missing ${indexPath} — run pnpm build first`)
    process.exit(1)
  }

  const entries = []
  const dirs = readdirSync(dist, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const dir of dirs) {
    const skillPath = join(dist, dir.name, 'SKILL.md')
    if (!existsSync(skillPath)) continue
    const buf = readFileSync(skillPath)
    const fields = parseServedFrontmatter(buf.toString('utf8'))
    if (!fields || !fields.name || !fields.description) {
      console.error(`${skillPath}: missing name/description frontmatter`)
      process.exit(1)
    }
    entries.push({
      slug: dir.name,
      name: fields.name,
      description: fields.description,
      frontmatter: fields,
      digest: `sha256:${createHash('sha256').update(buf).digest('hex')}`,
      size: buf.length,
    })
  }

  const indexBuf = readFileSync(indexPath)
  const indexFields = parseServedFrontmatter(indexBuf.toString('utf8'))
  if (!indexFields || !indexFields.name || !indexFields.description) {
    console.error(`${indexPath}: missing name/description frontmatter`)
    process.exit(1)
  }
  entries.push({
    slug: INDEX_SLUG,
    name: indexFields.name,
    description: indexFields.description,
    frontmatter: indexFields,
    digest: `sha256:${createHash('sha256').update(indexBuf).digest('hex')}`,
    size: indexBuf.length,
  })

  const catalog = buildCatalog(entries)
  const out = join(dist, 'mcp-catalog.json')
  writeFileSync(out, JSON.stringify(catalog, null, 2) + '\n')
  console.log(`mcp-catalog.json: ${catalog.skills.length} skill(s) -> ${out}`)
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (invokedDirectly) main()
