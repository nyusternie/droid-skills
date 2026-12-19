# AGENTS.md — Droid Skills

Guidance for AI agents (and humans) working in this repository.

> [HANDOFF.md](HANDOFF.md) is the historical decision log (genesis, domain
> research, the ethskills.com discovery, and every owner ruling). The working
> rules below are the present-day authority.

## Mission

**droidskills.dev is a SKILL.md server for AI agents working on Android.**
The product is not the website — the product is a set of agent-consumable
skill files in the SKILL.md convention (`name` + a "Use when…" trigger
description), served over plain HTTP at stable URLs:

- `https://droidskills.dev/SKILL.md` — the root index skill AND the FULL
  DIRECTORY of all skills (hand-maintained; owner ruling 2026-11-10 —
  every published skill with its verbatim "Use when…" trigger)
- `https://droidskills.dev/<skill>/SKILL.md` — one file per topic
- `https://droidskills.dev/llms.txt` — the machine-readable catalog
- `https://droidskills.dev/mcp` — the MCP (Model Context Protocol)
  endpoint (owner rulings 2026-12-17): stateless Streamable HTTP
  (`functions/mcp.ts`) serving the same skills BOTH as classic MCP
  tools/resources (revision 2025-06-18, the `initialize` face pi speaks)
  AND natively via the official Skills extension
  `io.modelcontextprotocol/skills` (SEP-2640) on revision 2026-07-28
  (`skills/list` + `skills/get`, `skill://<name>/SKILL.md`) — the ONE
  dynamic surface (rule 4 amendment)

The human-facing pages (`/`, `/skills`, `/<skill>/`, `/about`) are thin,
wrappers around the same content (JS is enhancement-only — rule 4). `/skills` is the full
shelf as its own page (owner ruling 2026-11-10 — NO hashtag anchors for
skills; the landing page carries only a preview). The architecture pattern was discovered
from ethskills.com on 2026-11-09 ("Ethereum Knowledge for AI Agents" — same
structure: root SKILL.md, per-topic SKILL.md, llms.txt). Never invert the
priority: the served `.md` files are first-class, the HTML is the wrapper.

The codebase is **MIT** — "Copyright (c) 2026 APECS Dev", full text in
[LICENSE](LICENSE) (owner ruling 2026-12-17: the 2026-11-09 CC0
dedication was for MEDIA assets only — `apps/web/public/og-image.png`
and `apps/web/public/favicon.svg` stay CC0 1.0; skill `.md` files count
as code). Agents and humans may take, remix, and re-serve the files,
preserving the copyright notice. There is **no funnel**
(owner ruling 2026-11-09: NO email package — no accounts, no forms, no
email field anywhere on the site).

## Repository layout (pnpm workspace)

```
/
├── apps/
│   └── web/                # Astro 7 static site
│       ├── src/content/skills/<slug>.md   # ONE skill per file (filename = slug)
│       ├── src/pages/[slug]/index.astro   # human page for the skill
│       ├── src/pages/[slug]/SKILL.md.ts   # agent-consumed SKILL.md endpoint
│       ├── src/pages/skills/index.astro   # /skills — the full shelf page
│       ├── src/pages/{index,about,404}.astro
│       ├── src/components/ # Robot.astro (the mark, inline), CopyBlock.astro
│       │                   # (one-click clipboard copy; click-to-select fallback)
│       ├── src/lib/        # pure, fixture-tested helpers (skills.ts,
│       │                   # skill-markdown.ts + *.test.js)
│       └── public/         # SKILL.md, llms.txt, _headers, _redirects,
│                           # robots.txt, favicon.svg, fonts/ (Orbitron),
│                           # js/copy.js (the ONE enhancement script, rule 4)
├── functions/mcp.ts        # the /mcp MCP endpoint — the ONE dynamic surface (rule 4 amendment)
├── tools/                 # generate-mcp-catalog.mjs (pnpm mcp:catalog),
│                          # validate-skills.mjs (the rule-5 refs CI gate),
│                          # check-pinned-versions.mjs (the rule-8 CI gate)
├── .github/workflows/web.yml   # CI + Cloudflare Pages deploy gate
├── pnpm-workspace.yaml     # nodeLinker hoisted + overrides + allowBuilds
└── package.json            # root scripts only; private, no publish
```

- Package manager: **pnpm 11.x** (see `packageManager` in root package.json).
  Do not commit `node_modules`, `yarn.lock`, or `package-lock.json`.
- Node >= 18.17 required (CI pins Node 22 via actions/setup-node).

## Verified-at-a-glance (re-verify before relying — sources inline)

- **Domain:** `droidskills.dev` — owner-registered 2026-11-09. Cloudflare
  zone active in the rootmyandroid-dedicated account (zone id
  0b60065d403645711acf61917c5468dd). Pages project `droidskills`
  (production branch `master`); subdomain `droidskills.pages.dev` — CLEAN
  and unsquatted (unlike the sibling collisions on
  agenticdroidlife/androidharness). Both custom domains (`droidskills.dev`,
  `www.droidskills.dev`) `status=active` (verified 2026-11-10 UTC).
- **Live (verified 2026-11-10 UTC via `curl --resolve` against Cloudflare
  edge 172.66.47.121 — the dev-box resolver serves stale negatives for
  fresh DNS):** all routes 200 — `/`, `/about/`, `/skills/`, the
  skill pages, `/robots.txt`, the `www` host — and the product
  content-types are correct: `/SKILL.md` + `/<skill>/SKILL.md` as
  `text/markdown; charset=utf-8`, `/llms.txt` as `text/plain`.
  Branding-pass additions, same method and date: `/favicon.svg` (200
  `image/svg+xml` — the green robot), `/fonts/orbitron-latin-800.woff2`
  (200 `font/woff2`), `/js/copy.js` (200 `application/javascript` — the
  one enhancement script, rule 4). Re-verified the same way 2026-12-18
  with six skills live: every `/<skill>/SKILL.md` carries the
  content-type (incl. `security-audit`, `fdroid-review`,
  `fdroid-review-tools`), and the MCP surfaces answer — `/mcp` on both
  protocol faces (initialize, tools, resources, skills/list, skills/get)
  and `/mcp-catalog.json`. Re-verified again 2026-12-19 (pixel session,
  same method): both MCP faces answer (initialize + tools/list classic;
  skills/list + skills/get modern — SEP-2640 envelope intact), catalog
  200, `/SKILL.md` still `text/markdown; charset=utf-8` — and the
  first-party analytics pixel (rule 9 amendment, same day) is LIVE on
  every page type: `/` `p=%2F`, `/about/` `p=%2Fabout%2F`, `/skills/`,
  `/fdroid-review/`, the 404 page `p=%2F404%2F`; the collector
  `analytics.droidskills.dev` answers the real page paths HTTP 200
  `image/gif`. Receipts: HANDOFF.md §3.
- **CI:** self-hosted runner `blackhost-ds` on the blackhost VPS, labels
  `self-hosted,Linux,X64,blackhost` — the `blackhost` label is REQUIRED by
  the workflow's `runs-on` (labels only; a runner without it comes online
  but never picks up a job). Secrets `CLOUDFLARE_API_TOKEN` +
  `CLOUDFLARE_ACCOUNT_ID` set 2026-11-10 (write-only, not retrievable).
  Thirteen consecutive green pipelines as of 2026-11-10 (HANDOFF.md §1);
  the full pipeline record since — every deploy, fix and re-verification —
  lives in HANDOFF.md §3, the standing CI gotchas in §4 (rule 11).
  Runner verified online through every rename
  (2026-11-10 arc + the same-day re-rename): the repo is now
  `nyusternie/droid-skills` (TLD-agnostic, hyphenated — the .dev TLD is
  not guaranteed permanent; site domain unchanged).
- **Platform facts verified during skill authoring (2026-11-09):**
  Android 17 = API 37 (developer.android.com/about/versions/17 live;
  /about/releases lists Android 11–17); developer.android.com/tools/logcat
  200 (tokens `-b main|radio|events`, `*:S` confirmed on-page);
  developer.android.com/tools/adb 200 (pairing-port vs connection-port
  distinction confirmed on-page);
  developer.android.com/studio/releases/platform-tools 200;
  developer.android.com/studio/debug/dev-options 200 (Android 11 wireless
  workflow); developer.android.com/about/dashboards live (data footer
  "Last updated 2026-10-06 UTC").
- **Palette:** Android green `#3ddc84` (owner ruling 2026-11-09,
  family-shared with the siblings) on cool paper `#fafcff`; text-safe
  accent `#178247` (4.73:1 on paper); bright green is fills-only.
  **Dark mode (added 2026-11-10):** a light / dark / system toggle
  (owner ruling — DEFAULT SYSTEM) — the header button is wired by
  `/js/theme.js` (enhancement-only: `hidden` without JS, choice persisted
  to localStorage) and the whole theme is token swaps in two gated
  blocks in `global.css`: `@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) }` for system + `:root[data-theme='dark']` for
  explicit dark (explicit light needs no rules — the gate keeps the
  system media query out). Zero markup changes; terminals stay dark via
  `slate-900` (= the same `#0f172a` as `ink`). See HANDOFF.md §3.

## Commands

| Task            | Command                    |
| --------------- | -------------------------- |
| Install         | `pnpm install`             |
| Dev server      | `pnpm dev`                 |
| Type-check      | `pnpm check`               |
| Test (all pkgs) | `pnpm test`                |
| Build (static)  | `pnpm build`               |
| MCP catalog     | `pnpm mcp:catalog` (after `pnpm build`) |

CI mirrors these exactly: every push to `master` runs check → test:coverage →
build → mcp:catalog → validate:skills, and only then deploys
`apps/web/dist` to Cloudflare Pages (see `.github/workflows/web.yml`).

## Hard rules for agents

1. **Tests gate deploys.** `pnpm test` and `pnpm build` must both pass
   before anything is deployed to Cloudflare. Never deploy with failing or
   skipped tests, and never delete a test just to make CI green.
2. **Minimum diff.** Preserve existing logic, comments, debug sections, and
   blank-line structure. 1:1 logic parity unless a change is explicitly
   asked for. Treat every file as production-critical.
3. **No guessing — this repo's core discipline.** Every time-sensitive claim
   in a skill file names its retrieval date AND the source page it was
   verified against. A fact that cannot be verified renders as "unknown"
   (or is omitted with a live-verification pointer) — never stated from
   memory. If a claim has no source, do not write it; ask, or verify it
   live first.
4. **Static export; JS as enhancement ONLY** (owner ruling 2026-11-10 —
   AMENDS the 2026-11-09 "zero JS" ruling). `apps/web` is a purely static
   Astro site (`astro build` → `apps/web/dist/`). No SSR, no adapters —
   that part is UNCHANGED and absolute. Client-side JavaScript IS now
   allowed, but only as hand-written vanilla progressive enhancement
   shipped as a static asset (no framework, no bundler runtime, no JS
   islands): every page MUST remain fully usable with JavaScript disabled
   — all content readable, and every JS-wired feature has a working no-JS
   path (e.g. the copy button falls back to click-to-select). JavaScript
   never gates content. All dynamic/backend functionality remains out of
   scope by design, with the ONE exception of the stateless MCP endpoint
   at `droidskills.dev/mcp` (owner ruling 2026-12-17): a read-only Pages
   Function (`functions/mcp.ts`) re-serving the already-public skill
   files over the Model Context Protocol — it can never gate content,
   every HTML page stays 100% static, and all other paths fall through
   to static assets. 100% static prerendering is also an SEO requirement
   (owner ruling 2026-11-10): every page ships as a real file in `dist/` —
   verify with `find apps/web/dist -name '*.html'` after each build.
5. **Skills are the content collection.** One Markdown file per skill in
   `src/content/skills/<slug>.md` (filename = route slug). Frontmatter
   contract (schema in `src/content.config.ts`): `name` (skill-loader name),
   `description` (the "Use when…" trigger — emitted VERBATIM into the served
   SKILL.md, double-quoted by `src/lib/skill-markdown.ts` so trigger text
   can never break the YAML parse), `summary` (short human meta/JSON-LD
   text), `title`, `published`, `updated?`, `order` (shelf order),
   `draft?`. **When adding or removing a skill, update FOUR things:**
   the collection file, the hand-maintained root `public/SKILL.md`,
   `public/llms.txt`, and `public/_headers` (each skill needs its own
   `/<slug>/SKILL.md` content-type line). Human pages update themselves
   from the collection.
6. **Never wipe third-party app data.** Family rule, applies to any device
   work done while authoring/verifying skills: no `pm clear`, no
   `pm uninstall`, nothing data-destroying on any package but our own —
   and even then only with explicit same-turn user confirmation. The
   skills themselves teach read-only inspection; authoring must live up
   to them.
7. **Web styling is 100% Tailwind.** Utilities in markup; shared classes
   (`.btn`, `.card`, `.kicker`, `.pre`, `.skill-body`, …) composed with
   `@apply` in `src/styles/global.css`'s `@layer base/components`; the
   `@theme` block is the single source of truth for tokens. Never inline
   `style=""`, never `<style>` blocks in `.astro` files, never another
   styling system.
8. **Dependencies are pinned — always.** Every specifier in every
   `package.json` EXACT (`4.3.3`, not `^4.3.3`); `workspace:*`/`file:`
   allowed. `.npmrc` carries `save-exact=true`;
   `tools/check-pinned-versions.mjs` runs in `pnpm check` (CI gate) and
   fails on any ranged specifier.
9. **NO external links, NO redirects, NO funnel.** Owner ruling 2026-11-09.
   The site ships zero `<a>` elements pointing at other hosts (sources are
   cited in PLAIN TEXT — "developer.android.com/tools/adb" — never linked),
   and `public/_redirects` must stay rule-free (sneaky redirects are a
   documented spam signal; retired pages 404 naturally). The astro.config
   `externalLinksNewTab` hook remains as a guard for any future exception.
   No email fields, no accounts, no forms, no tracking, no ads.
   **Amended 2026-12-19** (owner order, relayed via the rootmyandroid-admin
   handoff of the same date): the ONE tracking exception is the first-party
   analytics pixel in `Base.astro`'s footer — a plain `<img>` (zero
   JavaScript) beaming each page's own path to
   `analytics.droidskills.dev/v1/analytics/t.gif` (our own subdomain, routed
   by the rootmyandroid-api worker on this zone; rows land in the
   `rootmyandroid-analytics` D1). Cookieless, no cross-site tracking, no
   fingerprinting (privacy model:
   `rootmyandroid-api/src/lib/analytics.js:1-30`). The About page's
   visible copy was amended the same day to stay truthful. Every other
   clause of this rule stands.
10. **Sibling naming.** The site never names, links, or references the
    sibling properties (rootmyandroid.com, agenticdroid.life,
    androidharness.com) in page content, meta, structured data, or public
    files — full independence is the SEO-integrity stance. The siblings MAY
    be named in repo meta-docs (AGENTS.md, HANDOFF.md, commit messages) —
    provenance matters for future maintainers.
11. **CI/deploy gotchas** are documented in HANDOFF.md §4 — read them
    before touching `.github/workflows/` or the runner. The standing list:
    the `wranglerVersion` pin trap; `allowBuilds`/`onlyBuiltDependencies`;
    the runner store-dir pin; the runner-clone rsync exclude list; **a
    clone's `bin`/`externals` symlinks must resolve INSIDE its own root**
    (cross-root symlinks make .NET operate on the source runner's config
    state — the root cause behind the androidharness crash-loop);
    `RUNNER_ALLOW_RUNASROOT=1` for root `config.sh`; the `blackhost` label
    requirement; secrets snapshotted at run-creation time (rerun to
    refresh).

## Content notes (skills)

- The three launch skills (owner ruling 2026-11-09): `adb` (pairing /
  authorization / read-only inspection), `android-versions` (the
  API-level landscape), `logcat` (capture / filter / triage).
- **`security-audit` (2026-12-17)** — the first post-launch skill: the
  Android-native security audit (framing ruling 2026-12-17), authored
  entirely from primary Android sources after a full live-verification
  pass (HANDOFF.md §3).
- **`fdroid-review` (2026-12-18)** — the first CONTRIBUTED skill (Root My
  Android review workstream; attribution in meta-docs only, rule 10): the
  F-Droid submission review procedure. The workstream consumes it from
  https://droidskills.dev/mcp (owner ruling 2026-12-18, HANDOFF.md §3).
- **`fdroid-review-tools` (2026-12-18)** — the executable half of
  fdroid-review: five read-only shell scripts (pool, vet, artifact and
  signer, codequality, VirusTotal), same workstream, second contributed
  skill; the main skill carries a one-line own-host pointer to it.
- **The post-launch skill program is OPEN (updated 2026-12-18): six
  skills live** — the three launch skills, `security-audit`
  (2026-12-17), and the two contributed F-Droid skills (2026-12-18).
  Next candidates and the required live-verification pass are queued
  in HANDOFF.md §5; rule 5 lists the FOUR files each addition touches.
- New skills follow the ethskills pattern: corrections-first ("what you
  might be wrong about"), dated facts, embedded verification commands.
  Keep each skill standalone — an agent fetches only the one it needs.
- **Android-native framing (owner ruling 2026-12-17).** Every skill is
  framed, named, and authored as an Android-native skill for AI
  harnesses — never as a third-party "skill pack". Imported or adapted
  upstream material is re-authored to the Android-native frame; upstream
  provenance (and any license-required attribution) lives in repo
  meta-docs and at most a one-line provenance note in the skill body —
  never in the product framing.
- Cross-references between skills use absolute own-host URLs
  (`https://droidskills.dev/<skill>/SKILL.md`) — rule 9 bans only
  OTHER-host links; own URLs are the product.
- The served SKILL.md frontmatter is convention-pure (`name`,
  `description`) — build-time metadata (`summary`, dates, order) never
  leaks into it; dates belong in the BODY as "Verified: …" lines.
- Codename rule: versions are named by number ("Android 17"), never by
  dessert codename — public dessert naming ended with Android 9.

## Brand identity

- Mark: `public/favicon.svg` — a GREEN ROBOT head (rounded-square face,
  two antennae, wide-set eyes, small smile), Android green `#3ddc84`.
  Owner ruling 2026-11-10: the favicon MUST be a green robot (supersedes
  the 2026-11-09 skill-file mark). Full-body/geometry-only: no typography
  composited in post. The same geometry is shared by
  `src/components/Robot.astro` (inline mark + CSS-only bob/blink/
  antenna-wiggle when `animated`).
- Header wordmark: the robot mark inline beside "Droid Skills", MUCH
  BIGGER than body text (owner ruling 2026-11-10), set in Orbitron 800 —
  the droid-ish display face, self-hosted woff2 (SIL OFL 1.1, license at
  `public/fonts/Orbitron-OFL.txt`); the `--font-display` @theme token
  (utility `font-display`) also styles page-level h1 titles.
- OG card: `apps/web/public/og-image.png` — the skill-file mark beside
  the wordmark, tagline and URL on paper (generated 2026-11-10 via the
  image-generation skill; provenance + QA in HANDOFF.md §3). `og:image`
  meta is restored in `Base.astro`; `twitter:*` meta stays omitted until
  this brand has an X identity (never reuse a sibling's art).

## SEO

- `public/robots.txt` + auto-generated sitemap (`@astrojs/sitemap`).
- JSON-LD: WebSite on `/`, TechArticle per skill page — MUST mirror the
  visible copy exactly (the same title, the same summary, the same dates).
- `<link rel="alternate" type="text/markdown">` on each skill page points
  at its SKILL.md — the agent-discovery hook.
