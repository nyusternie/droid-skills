// apps/web/src/lib/mcp-catalog.test.js — fixtures prove the pure helpers
// of tools/generate-mcp-catalog.mjs (the CI step that emits
// dist/mcp-catalog.json for the /mcp Pages Function): both house
// frontmatter styles parse, and the catalog maps every entry to its
// served https URL. CI gate.
import { describe, it, expect } from 'vitest'
import {
  parseServedFrontmatter,
  buildCatalog,
  BASE_URL,
  INDEX_SLUG,
} from '../../../../tools/generate-mcp-catalog.mjs'

describe('parseServedFrontmatter', () => {
  it('parses the generated per-skill style (double-quoted scalars with escapes)', () => {
    const text =
      '---\nname: "adb"\ndescription: "Use when a task involves \\"trusted\\" hosts — pairing."\nlicense: MIT\n---\n\n# body'
    expect(parseServedFrontmatter(text)).toEqual({
      name: 'adb',
      description: 'Use when a task involves "trusted" hosts — pairing.',
      license: 'MIT',
    })
  })

  it('parses the hand-maintained root style (bare scalars)', () => {
    const text =
      '---\nname: droidskills\ndescription: Use when a request involves Android — building, testing, debugging.\nlicense: MIT\n---\n\n# Droid Skills'
    expect(parseServedFrontmatter(text)).toEqual({
      name: 'droidskills',
      description: 'Use when a request involves Android — building, testing, debugging.',
      license: 'MIT',
    })
  })

  it('returns null when there is no frontmatter block', () => {
    expect(parseServedFrontmatter('# just a body\n')).toBe(null)
  })
})

describe('buildCatalog', () => {
  it('maps per-skill slugs to /<slug>/SKILL.md and the index to /SKILL.md', () => {
    const catalog = buildCatalog([
      { slug: 'android-versions', name: 'android-versions', description: 'trigger A' },
      { slug: 'adb', name: 'adb', description: 'trigger B' },
      { slug: INDEX_SLUG, name: 'droidskills', description: 'trigger C' },
    ])
    expect(catalog.base).toBe(BASE_URL)
    expect(new Date(catalog.generated).toISOString()).toBe(catalog.generated)
    expect(catalog.skills).toEqual([
      {
        slug: 'android-versions',
        name: 'android-versions',
        description: 'trigger A',
        url: 'https://droidskills.dev/android-versions/SKILL.md',
      },
      {
        slug: 'adb',
        name: 'adb',
        description: 'trigger B',
        url: 'https://droidskills.dev/adb/SKILL.md',
      },
      {
        slug: 'droidskills',
        name: 'droidskills',
        description: 'trigger C',
        url: 'https://droidskills.dev/SKILL.md',
      },
    ])
  })
})
