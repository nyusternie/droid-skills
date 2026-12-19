# HANDOFF.md — Droid Skills (droidskills.dev)

Historical decision log for the droidskills.dev build. The present-day
authority for working on this repo is [AGENTS.md](AGENTS.md); this file
explains WHY things are the way they are.

> All sections reflect the verified end-of-session state (2026-11-10 UTC);
> anything that later changes is recorded here with its own dated entry.

---

## 1. Live state (verified 2026-11-10 UTC, all via `curl --resolve` against
Cloudflare edge 172.66.47.121 — never trust the dev-box resolver for fresh
DNS)

- Repo: `git@github.com:nyusternie/droid-skills.git` (renamed AGAIN
  2026-11-10 — owner ruling, same day as the rename/revert arc:
  `droidskills` → `droid-skills`; still TLD-agnostic per the 2026-11-10
  ruling, now with the hyphen;
  repo id 1451984060 preserved, the old name redirects (web + git —
  `gh api repos/nyusternie/droidskills` follows to `droid-skills`,
  `git ls-remote` on the old SSH URL exits 0), runner `blackhost-ds`
  verified online post-rename with all four required labels; PUBLIC —
  re-verified 2026-11-10 via `gh api repos/nyusternie/droid-skills`; the
  2026-11-09 "private" record is stale; SSH; branch
  `master`; the repo pre-existed from the owner's registration with
  GitHub-default `main`, renamed to `master` 2026-11-09 — same pattern as
  the siblings).
- CI: self-hosted runner `blackhost-ds` (blackhost VPS, labels
  `self-hosted,Linux,X64,blackhost` — the workflow's `runs-on:
  [self-hosted, blackhost]` REQUIRES the `blackhost` label; §4). First
  pipeline (initial commit): both jobs green after one rerun (§4, the
  secrets-snapshot lesson).
- Cloudflare: zone `droidskills.dev` ACTIVE (id
  0b60065d403645711acf61917c5468dd); Pages project `droidskills`
  (production branch `master`); subdomain `droidskills.pages.dev` — CLEAN,
  unsquatted. Both custom domains `status=active`.
- Routes verified (all 200): `/`, `/about/`, `/adb/`, `/android-versions/`,
  `/logcat/`, `/robots.txt`, the `www` host — plus the product itself:
  `/SKILL.md` and all three `/<skill>/SKILL.md` served as
  `text/markdown; charset=utf-8`, `/llms.txt` as `text/plain` (the
  `_headers` rules work). Three skills live (owner ruling 2026-11-09):
  `adb`, `android-versions`, `logcat`. `/og-image.png` (200, image/png,
  436,113 bytes) joined the verified set 2026-11-10 (§3, OG-card entry).
- Secrets set 2026-11-10 (write-only): `CLOUDFLARE_API_TOKEN`,
  `CLOUDFLARE_ACCOUNT_ID`.
- Pipelines: thirteen consecutive green + two superseded cancellations as of
  2026-11-10 (verified via `gh run list` — 15 total runs, NO failure
  conclusion ever) — the initial commit (green after one secrets-refresh rerun,
  §4), the HANDOFF live-state push, the session-end AGENTS push, the
  OG-card push (run 42744574629), the OG-card docs push (run 42744995981),
  the contributions push (run 42747094870 — carried the starting-prompt
  commit too: its own run 42746932708 was cancelled-in-progress by it
  under web.yml's concurrency design, not a failure), the docs push (run
  42747529707), the root-.md push (run 42748926333 — routing later
  REVERSED, see the routing-arc entry below), and the directory push (run
  42750527008 — carried the revert commit too: the revert's own run
  42750376159 was cancelled-in-progress by it, same concurrency design),
  the rename-references push (run 42751397221), the branding push (run
  42902490115), and the rule-4-amendment push (run 42904833811). The
  session-closing docs-sync push adds one more run after this record was
  written (expected green — verify next session).

## 2. Day-2 ops

- **Add a skill (the daily job):** new file
  `apps/web/src/content/skills/<slug>.md` (filename = slug). Frontmatter:
  `name`, `description` (the "Use when…" trigger — emitted verbatim into
  the served SKILL.md, YAML-double-quoted by `src/lib/skill-markdown.ts`),
  `summary` (short human text), `title`, `published: YYYY-MM-DD`,
  `order` (shelf position), `draft: true` to preview locally without
  shipping. THEN update three public files: `public/SKILL.md` (root index),
  `public/llms.txt`, `public/_headers` (add the `/<slug>/SKILL.md`
  content-type line). Human pages update themselves from the collection.
- **Update a skill:** edit the body, set `updated: YYYY-MM-DD` (frontmatter),
  and refresh the "verified … retrieved YYYY-MM-DD" lines for any fact you
  re-checked live. Facts you did NOT re-check keep their old dates — stale
  dates are honest dates.
- **Verify a fact live (the discipline):** fetch the source page
  (`curl -sL <page>`), confirm the exact claim, and record
  "verified from <page>, retrieved <date>" in the skill body. If the page
  contradicts the claim, fix the claim or print "unknown". Never write a
  fact from memory.
- **Deploy gotchas (all documented with context in §4 / sibling
  HANDOFFs):** wrangler is a root devDependency run via `pnpm exec` (never
  pin `wranglerVersion`); `pnpm-workspace.yaml` carries
  `allowBuilds: {esbuild: true, workerd: false}` +
  `onlyBuiltDependencies: [esbuild]`; the workflow pins the runner's
  pnpm store-dir (`/home/gh-runner/pnpm-store/ds`); runner clones must
  exclude `.runner`, `.credentials*`, `_work`, `.runner_migrated`, `.env`,
  `.path`, must carry REAL `bin.<ver>`/`externals.<ver>` dirs with in-root
  symlinks, and must be registered with the `blackhost` label (§4).
- **Cloudflare API:** all calls from blackhost with the vaulted env file
  (`/root/.cloudflare/rootmyandroid.env`). Verify `cfat_` tokens ONLY at
  `GET /accounts/{account_id}/tokens/verify` — the user-scoped endpoint
  fails them even when valid.
- **DNS checks:** never trust the dev-box resolver for fresh DNS (Tailscale
  MagicDNS serves stale negatives) — verify with `dig @1.1.1.1` or
  `curl --resolve host:443:<edge-ip>`.

## 3. Decision log

### 2026-11-09 — genesis: a fourth satellite modeled on ethskills.com

The owner asked whether a new satellite patterned on **ethskills.com**
would work — initially described as "Android Skills" / "Droid Skills".
Domain research (RDAP availability + Wayback CDX history) across the
candidate set, key results:

- `androidskills.com` / `droidskills.com` — taken, parked, no verified
  for-sale signal.
- `androidskills.dev` — taken by a LIVE concept-incumbent ("curated skills
  for top-shelf Android… launching soon", registered 2026-05-29): a real
  competitor in the exact lane. Avoid.
- `androidskills.xyz` — DISQUALIFIED: 13 Wayback captures 2024–2025 (prior
  tenant, redirect, then lapse) = textbook expired-domain-abuse exposure
  under the Google spam-policy framework.
- `androidskill.md` (Moldova ccTLD, reads literally as "android SKILL.md")
  — cleverest literal match but $184 at 101domain (owner: unaffordable)
  plus unverified ccTLD geo-targeting risk.
- `droidskills.dev` — AVAILABLE, zero Wayback captures ever, global gTLD,
  developer-native TLD, normal price band, "Droid" already sanctioned
  family vocabulary via agenticdroid.life. **Owner registered it.**

### 2026-11-09 — the ethskills.com discovery (product reframed)

Fetching ethskills.com live revealed it is NOT a blog — it is a
**SKILL.md server**: a root index skill (`/SKILL.md`, YAML frontmatter
`name` + a "Use when…" trigger `description`, body of dated corrections to
stale model knowledge with embedded verification commands), per-topic
skills at `/<skill>/SKILL.md`, plus `/llms.txt`. The product became: serve
skill files for AI agents working on Android, with thin human-facing
HTML wrappers — the network's existing prerender-`.md` machinery promoted
from alternate-format to first-class product.

### 2026-11-09 — owner rulings

1. **Product shape confirmed** — root `/SKILL.md` + per-topic
   `/<skill>/SKILL.md` + `/llms.txt` + thin HTML wrappers.
2. **NO MORE EMAIL PACKAGE** — this satellite has no funnel at all (no
   accounts, no email field, no forms). Sibling evidence the same day:
   the androidharness repo's `public/_redirects` comment references "the
   retired /package funnel" — the retirement was already network practice.
3. **Three launch skills:** `adb`, `android-versions`, `logcat`.
4. **GREEN palette** — Android green `#3ddc84` (family-shared; the
   siblings' sites had already been re-themed to the same green by their
   teams before this build cloned the base).

### 2026-11-09 — build log

- Base: cloned from the androidharness repo (itself evolved since its own
  handoff — an "Agency for Agentic Android" pivot with agency assets, green
  re-theme, CC0 footer dedication). The clone was scrubbed: agency assets
  (hero/roster images, downloads-*.svg, art prompts, profiles.astro,
  og-image.png) deleted; the product layer (pages, skills collection,
  endpoints, public files) written fresh for the skills model; the proven
  shell (config, workflow, pnpm files, lib pattern, Tailwind setup)
  preserved with 1:1 logic parity.
- Schema: skills collection with `name`/`description` (agent convention,
  emitted verbatim) + `summary`/`title`/`published`/`updated`/`order`/
  `draft` (build-time only).
- Served SKILL.md assembly: `src/lib/skill-markdown.ts` —
  `buildSkillMarkdown()` emits convention-pure frontmatter with
  YAML-double-quoted scalars (unit-tested; a broken YAML parse is a broken
  product). The root `public/SKILL.md` is hand-maintained in the same
  convention (plain-style scalars, ethskills-style).
- CI caught a real regression: the `withoutDrafts` rewrite dropped the `!`
  (it kept drafts, dropped published skills) — the family fixtures earned
  their keep; fixed with a one-character minimum diff.
- Gate chain (local): `pnpm check` 0 errors/0 warnings; `pnpm test` 8/8;
  `pnpm build` 6 pages + 3 SKILL.md endpoints; emitted HTML carries ZERO
  external `<a href="http…">` anchors (policy satisfied by construction).

### 2026-11-10 — OG card: this brand's own art (follow-up closed)

- Mechanics: the image-generation skill (`~/.pi/agent/skills/image-generation`),
  model `gemini-3-pro-image-preview`, ONE render ($0.1422, 2015 tokens —
  cost discipline kept). Raw 1424x752 render staged at
  `~/Downloads/droidskills-og-v1.jpg`, center-cropped to the exact
  1200x630 og-image spec, shipped as `apps/web/public/og-image.png`
  (436,113 bytes).
- Composition: left, the favicon skill-file mark (document + folded
  corner + code slashes, brand #3ddc84); right, the wordmark "Droid
  Skills" (ink #0f172a), the tagline "Skill files for AI agents working
  on Android" (text-safe accent #178247), and "droidskills.dev" (ink).
  NO 🤖 in the art — AGENTS.md scopes the emoji prefix to the header
  wordmark, and an emoji glyph is not OCR-verifiable.
- QA (skill doctrine: no binaries in context, OCR programmatically):
  tesseract on the full render and on the final crop — all three text
  lines and the "</>" read back. The single ambiguity (tesseract read
  "AI" as "Al") was resolved by connected-component glyph geometry on a
  green-isolated bitmap: the render's font draws capital-I and
  lowercase-l IDENTICALLY (the disputed bar is 11px wide / 47px tall;
  the known-l glyphs in "Skill"/"files" are 11px wide / 46–48px tall,
  areas within ±12). The reading is therefore OCR-inconclusive BY
  CONSTRUCTION — no distinguishable defect exists. Final visual QA is
  the owner eyeball via the live URL, per skill doctrine.
- Wiring: `Base.astro` restores `og:image` + width/height/alt (absolute
  URL via `Astro.site`, the same pattern as `canonical`); `twitter:*`
  meta stays omitted — X identity still pending (§5).
- Gate chain: `pnpm check` 0 errors/0 warnings (the 10 ts(6385) 'z is
  deprecated' items in content.config.ts roll up under hints — astro
  check display quirk, pre-existing on master); `pnpm test` 8/8;
  `pnpm build` 6 pages; dist verified — og:image meta on all 6 HTML
  pages, zero real twitter meta tags, the only http anchors are the
  own-host skill cross-references (AGENTS.md rule 9 carve-out).
- Deploy: run 42744574629, both jobs success; live-verified via
  `curl --resolve` against edge 172.66.47.121 — `/og-image.png` 200
  image/png 436,113B, the homepage serves all four og:image meta tags.
- Verbatim generation prompt (the source art — derivatives are free),
  staged as `~/Downloads/droidskills-og-v1.txt`:

```text
Flat vector-style Open Graph social card for a developer website. Aspect ratio: 1.91:1 wide landscape banner (1200x630). Solid cool off-white background #FAFCFF, perfectly flat, no texture.

Left third, vertically centered: a large minimalist line-art icon of a single document file with a folded top-right corner, drawn with thick rounded uniform strokes in bright Android green #3DDC84, and centered inside the document a pair of angle-bracket code slashes "</>" drawn in the same green stroke style.

Right two-thirds, left-aligned, vertically centered, three stacked lines of text:
Line 1: "Droid Skills" in very bold modern geometric sans-serif, dark navy ink #0F172A.
Line 2: "Skill files for AI agents working on Android" in medium-weight sans-serif, deep green #178247.
Line 3: "droidskills.dev" in small regular sans-serif, dark navy #0F172A.

Clean composition with generous whitespace. No border, no shadow, no gradient, no glow, no watermark, no photorealism, no 3D, no robot, no mascot, no emoji, no icons other than the one document icon described, and no text anywhere other than the three lines described.
```

### 2026-11-10 — quick wins closed: llms.txt v2 spec review + ethskills watch; starting prompt shipped (owner ruling)

- **llms.txt v2 spec review** (verified from llmstxt.org — "The
  /llms.txt file, v2" — retrieved 2026-11-10): `public/llms.txt` is
  FORMAT-COMPLIANT — H1 (the only required section), blockquote summary,
  H2 file lists as `- [name](url): details`, the conventional "Optional"
  section. ONE gap found and fixed: v2 recommends pages link their
  covering llms.txt via `rel="describedby"` — `Base.astro` now emits
  `<link rel="describedby" href="/llms.txt">` on every page (the
  `rel="alternate" type="text/markdown"` skill-page links were already
  spec-shaped).
- **ethskills watch** (verified from ethskills.com /SKILL.md /llms.txt /
  homepage HTML, retrieved 2026-11-10): the pattern-source has grown to
  ~20 skills and its homepage now leads with a "Prompt" block under the
  hero (label + pasteable line + a client-side-JS copy button), followed
  by a "Persistent Setup" per-tool install section; the root index gained
  a "What to Fetch by Task" routing table.
- **Owner ruling (2026-11-10): droidskills.dev MUST offer a starting
  prompt just below the landing hero, like ethskills.com.** SHIPPED:
  `index.astro` gains "The starting prompt" section directly under the
  hero — the pasteable line "Read https://droidskills.dev/SKILL.md and
  follow it before building, debugging, or inspecting anything on
  Android." (trigger verbs mirror the root SKILL.md description). FORCED
  DEVIATION FROM THE PATTERN: the copy button is client-side
  JavaScript — banned sitewide by AGENTS.md rule 4 — so the block uses
  `select-all` (`user-select: all`, pure CSS; verified emitted in
  `dist/_astro/Base.*.css`) and the explainer says one click selects the
  line.
- Gate chain: `pnpm check` 0 errors/0 warnings (10 pre-existing ts(6385)
  hints); `pnpm test` 8/8; `pnpm build` 6 pages; dist verified — prompt
  on the homepage, describedby on all 6 HTML files, the only script type
  is application/ld+json (zero client JS), zero external anchors.
- Deploy: the push's own run (42746932708) was cancelled-in-progress by
  the following push (web.yml concurrency, by design); run 42747094870
  carried this commit and went green. Live-verified via `curl --resolve`
  against edge 172.66.47.121: prompt + heading + describedby on `/`,
  `/og-image.png` still 200 image/png.

### 2026-11-10 — contributions package (owner ruling: contributions are a big part of repo engagement)

- Files added: `CONTRIBUTING.md` (human entry point: ways to contribute,
  the verification discipline, the four-file skill rule, the PR gates,
  the surprising content rules, the CC0 dedication), `CODE_OF_CONDUCT.md`
  (Contributor Covenant v2.1 fetched VERBATIM from contributor-covenant.org
  — sha256-verified copy — with the single sanctioned template
  substitution: enforcement contact = the GitHub issue tracker, because
  the no-funnel ruling means no email address), `LICENSE` (CC0 1.0 legal
  code fetched VERBATIM from
  creativecommons.org/publicdomain/zero/1.0/legalcode.txt,
  sha256-verified). `README.md` gains a Contributing section pointing at
  all three.
- Visibility fact surfaced by the work: the repo is PUBLIC (verified
  2026-11-10; §1 corrected) — public issues/PRs are genuinely possible.
- The four files are the GitHub community-profile core set; templates
  remain queued (§5).
- Deploy: run 42747094870 green (this commit changed no site files —
  README/LICENSE/CoC/CONTRIBUTING live at the repo root, not in
  `apps/web/dist`).

### 2026-11-10 — routing arc closed: root-.md ruling landed, then REVERSED by owner ruling; nested /<slug>/SKILL.md restored; static-for-SEO enshrined

- The root-.md migration (f02c76e) shipped and was live-verified (root
  endpoints 200 text/markdown, nested 404, dist 100% static files).
  During post-deploy verification one anomaly appeared: `/logcat/SKILL.md`
  kept returning 200 with `cf-cache-status: DYNAMIC` + `cache-control:
  no-store` — a Pages-origin propagation straggler, not edge cache; still
  200 at +3.5 min when the reversal landed (the revert made it moot: the
  URL serves the same content again).
- **Owner ruling (2026-11-10): maintain the pre-existing `/<slug>/SKILL.md`
  pattern** — the same-day root-.md ruling is REVERSED. Reverted as
  f8d42a0 (git rename-tracking confirmed the endpoint moved back, 53%
  similarity). The static-for-SEO requirement was NOT reversed — enshrined
  permanently in AGENTS.md rule 4 ("every page ships as a real file in
  `dist/` — verify with `find apps/web/dist -name '*.html'` after each
  build").
- Revert live-verified: nested endpoints 3× 200 text/markdown, root .md
  paths 3× 404, gates 8/8 tests + 0 errors/0 warnings.

### 2026-11-10 — full directory of ALL skills at /SKILL.md (owner ruling)

- **Owner rulings (2026-11-10): a FULL DIRECTORY of ALL SKILLS is
  required; it lives at `https://droidskills.dev/SKILL.md`** (a dedicated
  `/skills/` human page was considered and is superseded by this ruling).
  Shipped as 5b11fd9: `## Skills` expanded into `## The full directory of
  ALL skills` — slug-keyed headings, each skill's "Use when…" trigger
  VERBATIM from its collection frontmatter, stable URLs (skill file +
  human page), published dates; all existing hooks and verified dates
  preserved. AGENTS.md mission bullet + llms.txt Optional line updated to
  name the directory. Live-verified: the directory section serves at
  /SKILL.md.
- An llms-full.txt-style agent catalog (full concatenated content of all
  skills in one file) remains an available future addition — queued in §5,
  build only if the owner wants it.

### 2026-11-10 — repo renamed nyusternie/droidskills → nyusternie/droidskills.dev (owner ruling; REVERTED same day — see the next entry)

- `gh repo rename` executed and verified: repo id 1451984060 preserved
  (issues/secrets/Actions/runners follow the immutable id), the old name
  redirects (web + git), visibility public, default branch `master`.
- Runner `blackhost-ds` verified ONLINE post-rename with all four required
  labels — CI unbroken.
- Local remote updated to `git@github.com:nyusternie/droidskills.dev.git`;
  CODE_OF_CONDUCT.md enforcement URL + this file's §1 updated (the only
  two repo-name references in tracked files, per grep).
- Local folder on ayumi: renamed to `/root/Workspace/droidskills.dev`
  immediately after this commit as the session's final action (Pi restart
  + session fork per owner note). Next session MUST verify: the path
  exists, `git status` clean, `git remote -v` =
  `git@github.com:nyusternie/droidskills.dev.git`.

### 2026-11-10 — repo rename REVERTED: nyusternie/droidskills.dev → nyusternie/droidskills (owner ruling)

- **Owner ruling (2026-11-10): the repo name reverts to `droidskills`** —
  the owner is NOT 100% sure the .dev TLD will always be the one (a move
  to another TLD is possible depending on community feedback), so the repo
  name stays TLD-agnostic. The SITE domain is unchanged by this ruling —
  `droidskills.dev` remains the live zone/Pages custom domain; no other
  domain is registered at this time.
- `gh repo rename droidskills -R nyusternie/droidskills.dev --yes`
  executed and verified via `gh api repos/nyusternie/droidskills`: repo id
  1451984060 preserved (issues/secrets/Actions/runners follow the
  immutable id), default branch `master`, visibility public.
- Runner `blackhost-ds` verified ONLINE post-revert (status=online,
  busy=false) with all four required labels — CI unbroken.
- Local remote on ayumi updated to
  `git@github.com:nyusternie/droidskills.git` (fetch verified exit 0);
  CODE_OF_CONDUCT.md enforcement URL + this file's §1 reverted (again the
  only two repo-name references in tracked files, per grep).
- Local folder on ayumi: verified 2026-11-10 — the checkout lives at
  `/root/Workspace/droidskills` (the only droidskills* path in
  /root/Workspace; the previous entry's `/root/Workspace/droidskills.dev`
  record is stale — the folder on disk carries the old name, which now
  matches the repo again).

### 2026-11-10 — branding + UX rulings: green-robot favicon, /skills page, display font, zero-JS copy blocks, animated landing

- **Owner rulings (2026-11-10), all landed in one pass:**
  1. `SKILL.md` is the FIRST link in the header nav.
  2. The `curl` commands MUST be copiable — implemented as the zero-JS
     `CopyBlock.astro` (rule 4 unchanged: no clipboard JS anywhere; one
     click selects the whole command via `user-select: all`, the command
     is the only text node in the `<code>` so select-all can never capture
     a prompt glyph). Used on the landing hero + every skill page's fetch
     card. The starting-prompt block already worked this way (`select-all`).
  3. NO hashtag links for skills — `/skills/` is a real page (the full
     shelf, from the collection); the landing keeps only a preview
     ("Fresh off the shelf") linking to it. The 2026-11-10 "full directory
     at /SKILL.md supersedes a dedicated /skills page" note is REVERSED
     for the HUMAN page only — the root SKILL.md full directory stands.
     The 404's "Back to the shelf" now points at /skills/.
  4. The favicon MUST be a green robot — new mark shipped (rounded-square
     face, two antennae, wide-set eyes, small smile, #3ddc84; shared
     geometry in `public/favicon.svg` + `Robot.astro`); supersedes the
     2026-11-09 skill-file mark. AGENTS.md brand identity updated.
  5. The landing page was TOO BORING — graphics + animation shipped,
     ALL CSS-only (rule 4): animated robot (bob/blink/antenna-wiggle),
     blueprint-grid hero backdrop, pulsing glow, a decorative terminal
     that types the two real first fetches with steps() typewriter +
     fade-in output (real frontmatter prefixes) + blinking caret, card
     hover-lift. `prefers-reduced-motion: reduce` lands everything in its
     final state instantly.
  6. Header title + icon MUCH BIGGER, in a unique droid-ish font —
     Orbitron 800 self-hosted woff2 (latin subset, 6,740 bytes, from
     fonts.gstatic.com 2026-11-10; SIL OFL 1.1 verified, full text at
     `public/fonts/Orbitron-OFL.txt`); `--font-display` token →
     `font-display` utility on the wordmark + every page h1.
  7. Hero headline replaced with the owner's copy: "Step-by-step
     instructions for your Android to do just about ANYTHING!" (the old
     "Android knowledge, in the format agents actually use." is retired).
  8. Footer split: site line left, "Public domain, no rights reserved
     (CC0 1.0)." RIGHT-aligned (owner ruling).
  9. README: OG banner at the head + refreshed details (routes, brand,
     TLD-agnostic repo name).

### 2026-11-10 — rule 4 AMENDED: JavaScript allowed as enhancement ONLY; static stays absolute; TRUE one-click copy shipped

- **Owner ruling (2026-11-10, same day as the branding pass): amend rule
  4 — client-side JavaScript IS allowed, BUT the site MUST remain
  "static".** The amendment as written into AGENTS.md rule 4: no SSR, no
  adapters (unchanged and absolute); JS only as hand-written vanilla
  progressive enhancement shipped as a static asset; every page MUST stay
  fully usable with JavaScript disabled (all content readable, every
  JS-wired feature has a no-JS path); JavaScript never gates content.
  The 100% static prerendering SEO requirement + the
  `find apps/web/dist -name '*.html'` verification are unchanged.
- Shipped: `public/js/copy.js` (the ONLY script on the site, loaded with
  `defer` from Base.astro) + a `Copy` button on every `CopyBlock.astro`.
  Progressive enhancement by construction: the button renders with
  `hidden`; the script reveals it and wires `navigator.clipboard.writeText`
  (success → "Copied!" flash; denial/insecure context → selects the
  command instead). JavaScript off → the button never appears and the
  original click-to-select path (`user-select: all`, hint chip) carries
  the feature — 1:1 parity with the pre-amendment UX, plus the button.
  The starting-prompt block was upgraded from `<pre select-all>` to a
  CopyBlock in the same pass (it is the text users actually paste).
- Every stale "zero JavaScript" claim corrected in the same pass (site
  About page content, Base/index/skills/404/Robot/CopyBlock comments,
  global.css comments, README brand line). Historical HANDOFF entries
  stand as written — they record what was true on their dates.

### 2026-11-10 — dark mode shipped: pure-CSS prefers-color-scheme, zero JS, zero markup changes

- **Owner request (2026-11-10, same session as the droid-skills repo
  rename): add dark mode support.** Implemented as a pure
  `@media (prefers-color-scheme: dark)` pass in `global.css` — NO toggle,
  NO JavaScript, NO markup changes in any .astro file (verified: markup
  carries zero raw palette utilities; every color-bearing class is a
  shared component class or a token utility). Rule 4-compliant by
  construction: with scripts disabled the dark theme is fully present.
- **Mechanism — three cooperating pieces:** (1) a `:root` swap inside the
  media query re-values the four theme tokens (`--color-ink` #e6edf5,
  `--color-paper` #070d16, `--color-accent` #3ddc84 — the bright brand
  green becomes the text-safe accent on dark, `--color-line` #1e293b) +
  sets `color-scheme: dark`; every token utility (bg-paper, text-ink,
  border-line…) follows automatically because Tailwind v4 utilities
  reference the tokens as CSS variables. (2) `dark:` variants on the six
  raw-palette component classes (`muted`, `btn-ghost`, `card`, `pre`,
  skill-body blockquote, skill-body inline code). (3) The always-dark
  terminal surfaces (`.copyblock`, `.term`) moved from
  `border-ink bg-ink` to `border-slate-900 bg-slate-900` — slate-900 IS
  #0f172a, the same value as ink, so light mode renders 1:1 identical
  while dark mode keeps the terminals dark instead of inverting them.
- **The media-query block is deliberately UNLAYERED** (outside `@layer
  components`) so it beats the layered light defaults without specificity
  games; it also pins `.btn`/`.copyblock-btn` (+ hover/copied states) to
  `color: #0f172a` — the bright-green fill stays `#3ddc84` in dark mode,
  so the text on it must stay dark (the token swap would otherwise turn
  it light → illegible). `.hero-grid` lines lift from accent-green
  (rgb(23 130 71 / 0.07)) to brand-green (rgb(61 220 132 / 0.08)) so the
  blueprint stays visible on the dark page.
- **Robot mark + favicon need no change** — the robot is #3ddc84 with
  #0f172a features on its own face; self-contained, reads on any page
  background. `hero-glow` (brand-green radial) works on both.
- Gates green in the same session: `pnpm check` 0 errors, `pnpm test`
  8/8, `pnpm build` 7 pages + 3 SKILL.md; the compiled
  `prefers-color-scheme` block, the `:root` swap, the button pins, and
  the slate-900 terminals were all verified present in the built
  `dist/_astro/*.css` (LightningCSS minification keeps the media query).
- A manual theme TOGGLE remains a possible future enhancement (would
  ride rule 4's JS-as-enhancement allowance: media query as the no-JS
  default, a small script overriding via a data attribute). NOT shipped —
  owner asked only for dark mode support. (SHIPPED hours later — see the
  next entry.)

### 2026-11-10 — theme toggle shipped: light / dark / system, DEFAULTING TO SYSTEM (owner ruling)

- **Owner ruling (2026-11-10, same evening as the dark-mode ship): add a
  manual toggle with three states — "light", "dark", "system" — and
  DEFAULT TO SYSTEM.** Shipped as the second enhancement script
  `public/js/theme.js` (alongside copy.js) + a `theme-toggle` button in
  the Base.astro header. Rule 4 parity holds exactly like copy.js: the
  button renders `hidden`; the script reveals it, cycles
  system → light → dark → system, and persists to localStorage
  (`droidskills:theme`). No-JS: the button never appears and the page
  follows the OS media query — the "system" state — fully usable.
- **The dark-mode mechanism was RESTRUCTURED for this (same session).**
  The pure-media-query approach's `dark:` variants (on six classes) were
  WRONG for explicit-light-on-a-dark-OS (they would keep applying) — so
  every raw-utility `dark:` variant was replaced by new theme tokens:
  `--color-onbrand` (#0f172a, NEVER swaps — text on the always-bright
  brand fill), `--color-onaccent` (white in light / #0f172a in dark —
  text on the accent fill), `--color-muted`, `--color-surface`,
  `--color-pre`, `--color-code-bg`, `--color-quote` (slate oklch values
  copied verbatim from Tailwind's default palette — exact parity with the
  raw utilities they replace). The `.btn`/`.copyblock-btn` pins from the
  morning's ship are gone — `text-onbrand`/`text-onaccent` handle it.
- **The dark swaps now live in exactly TWO gated, pixel-identical
  blocks** (verified byte-for-byte identical in the compiled CSS): (1)
  `@media (prefers-color-scheme: dark) { :root:not([data-theme]) }` —
  SYSTEM; (2) `:root[data-theme="dark"]` — explicit dark. Explicit light
  needs NO rules: the @theme values ARE light, and the
  `:not([data-theme])` gate stops the system media query from
  re-darkening. The hero-grid lift rides both gates
  (`:root:not([data-theme]) .hero-grid` + `[data-theme="dark"]
  .hero-grid`). Terminals unchanged (still slate-900, never swap).
- Gates green in the same session: `pnpm check` 0 errors, `pnpm test`
  8/8, `pnpm build` 7 pages + 3 SKILL.md; toggle button verified present
  (and `hidden`) in all 7 built HTML pages, script order theme.js →
  copy.js verified, theme.js verified in `dist/js/`.

### 2026-12-17 — license ruling: the codebase is MIT (CC0 was media-only)

Owner ruling 2026-12-17: the 2026-11-09 "everything is public domain
(CC0 1.0)" stance was intended for **media assets, not code** — the
codebase is **MIT**, copyright "Copyright (c) 2026 APECS Dev". Skill
`.md` files count as code, so the served-SKILL.md `license` frontmatter
flips `CC0-1.0` → `MIT` and `SKILL_LICENSE` stays a site-wide constant
(no per-skill configurability — unchanged). Media that stays CC0 1.0:
`apps/web/public/og-image.png` + `apps/web/public/favicon.svg`
(dedication notes now in README.md + CONTRIBUTING.md). Trigger context:
the owner proposed github.com/APECSdev/security-audit-skill as the
first new-skill candidate — verified to be a byte-identical fork of
cloudflare/security-audit-skill pinned at c1c8a8c (2026-09-14), content
MIT (Cloudflare) — which surfaced the CC0 constant as an import
blocker and produced this ruling. Swept in the same commit: LICENSE
(MIT text), README.md, CONTRIBUTING.md, AGENTS.md, skill-markdown.ts +
its test, Base.astro footer, index.astro, about.astro, public/SKILL.md,
public/llms.txt, and `license` fields in both package.json files.
Entries above keep their original CC0 wording — history is history.

### 2026-12-17 — /mcp: the site gains an MCP endpoint (rule 4 amended)

Owner ruling 2026-12-17: droidskills.dev gains a Model Context Protocol
endpoint at `https://droidskills.dev/mcp` — the ONE dynamic surface,
amending rule 4's "all dynamic/backend functionality out of scope". It
is a stateless Pages Function (`functions/mcp.ts`): JSON-RPC 2.0 over
POST (Streamable HTTP), 202 for notifications, 405 on GET, CORS-open,
no auth, no sessions — a pure protocol adapter that re-serves the
already-public static skill files by self-fetching the same origin. It
cannot gate content; every HTML page stays 100% static; all other
paths fall through to static assets (verified against Cloudflare
docs: "if a functions folder exists where the command is run, that
functions folder will be uploaded with the project"; unmatched
routes fall back to static assets; _routes.json auto-scopes
invocations). Consumption: `pi mcp add droidskills --url
https://droidskills.dev/mcp` (pi speaks stdio or streamable HTTP;
legacy SSE unsupported — verified against the pi MCP docs this
session).

Architecture decision (owner chose the Pages Function over a Workers
route / full Workers-static-assets migration, after in-session review):
zero new permissions — the CI token already deploys this Pages project;
zero DNS/zone changes; blast radius physically capped at /mcp. Workers
routes DO take precedence over Pages custom domains (Cloudflare
docs), so the Worker-route variant remains viable later; the endgame
(one Worker with static assets serving site + /mcp in one fetch
handler) is elective — nothing forces it (_headers is supported
natively by Workers static assets, verified).

Implementation: `functions/mcp.ts` — pure `rpcDispatch` + thin
onRequest* handlers, fixture-tested by
`apps/web/src/lib/mcp-rpc.test.js` (initialize / tools list+call,
resources list+read, all JSON-RPC error envelopes); tools
`list_skills` + `get_skill`, resources at each skill's own https URL.
`tools/generate-mcp-catalog.mjs` (peer of validate-skills.mjs, tested
by `apps/web/src/lib/mcp-catalog.test.js`) emits `dist/mcp-catalog.json`
from the BUILT skill files — build-time generation so the MCP layer
can never drift from what is served (no fifth hand-maintained file,
rule 5). Wired into BOTH CI jobs after Build, before
Deploy/validate (`pnpm mcp:catalog`). Local smokes this session: the
real skill-markdown.ts emitter output round-trips through the catalog
parser; the dispatcher serves initialize/202/405/parse-error/-32603
correctly under Node 24 strip-types. Discovery lines added to README,
public/SKILL.md, llms.txt. Ship-time verification: CI green → live
JSON-RPC curls → static routes byte-unchanged; live-check results
appended below after deploy.

Live-verified 2026-12-17 after deploy (CI run 50159779208, both jobs
green — check; tests+coverage with the new mcp test files; build; the
catalog step in BOTH jobs; skills-ref; deploy — all live curls via
`--resolve` against the edge 172.66.47.121): POST initialize → 200,
protocolVersion 2025-06-18, serverInfo droidskills/1.0.0; tools/list →
list_skills + get_skill; tools/call list_skills → 4 skills (adb,
android-versions, logcat, droidskills) with full triggers + URLs;
tools/call get_skill adb → BYTE-IDENTICAL to the live /adb/SKILL.md
(`cmp` clean); notifications/initialized → 202 empty; GET → 405 with
`Allow: POST, OPTIONS`; OPTIONS preflight → 204 + CORS headers;
/mcp-catalog.json → 200 application/json, 4 skills; static product
unchanged (/SKILL.md text/markdown, /llms.txt 200). Production live.

### 2026-12-17 — /mcp Phase 2: the official Skills extension (dual-face)

Owner direction (same session): /mcp gains NATIVE skill serving via the
official MCP Skills extension `io.modelcontextprotocol/skills`
(SEP-2640, Final — verified live against modelcontextprotocol.io),
which rides protocol revision **2026-07-28** (the stateless revision:
`server/discover`, per-request `_meta`). The extension's skill format
IS the Agent Skills spec this site already serves and CI-validates
(skills-ref) — the natural MCP surface for droidskills.dev.

Dual-face design (zero breakage): the legacy 2025-06-18 `initialize`
face (tools list_skills/get_skill, https resources) stays
byte-compatible for pi and every current client; the modern face adds
server/discover (declaring resources + the skills extension),
`skills/list` + `skills/get` with `skill://<name>/SKILL.md` URIs,
frontmatter (all fields, unchanged) and the SEP-2640 manifest (sha256
digest + byte size per file), content served through resources/read
with the 2026-07-28 envelope (resultType/ttlMs/cacheScope + result
_meta.serverInfo). Validation per the 2026-07-28 spec pages, all
verified this session: required request _meta (protocolVersion +
clientCapabilities; missing → -32602 + HTTP 400), header-vs-body version
match (-32020 HeaderMismatch + 400), unsupported version (-32022 + 400,
supportedVersions in data), unknown method (-32601 + HTTP 404 modern /
200 legacy), skills/get unknown URI → -32602 (SEP-2640), unknown
resource → -32602 modern / -32002 legacy. Response MCP-Protocol-Version
header carries the answering face's version. Deliberate leniencies
(documented in source): Mcp-Param-* argument headers are not validated
(read-only server, no header-driven routing), and requests with no
version signals fall to the legacy face. pi does not yet consume the
Skills extension (pi loads skills from disk; it is absent from the
extension's client support matrix — ChatGPT/fast-agent/MS Agent
Framework are "Partial"), so the legacy face is what serves pi TODAY;
the skills face is spec-forward for extension-aware hosts.

Implementation: functions/mcp.ts rewritten — rpcDispatch now returns
{ rpc, status, protocolVersion }; the catalog generator emits skillUri +
frontmatter + sha256 + size per skill (both CI jobs); both test suites
extended (mcp-rpc.test.js: both faces + every validation rule;
mcp-catalog.test.js: manifest fields). Local smokes all green under
Node 24 strip-types: dual-face dispatcher + handlers, per-face response
headers, catalog CLI end-to-end on a fixture dist (sha256 matches
`sha256sum`). Live verification of the modern face follows this deploy —
receipts appended below.

Live-verified 2026-12-17 after the Phase 2 deploy (CI run 50170026674,
both jobs green; all curls via `--resolve` against the edge
172.66.47.121, with MCP-Protocol-Version header + full request _meta):
server/discover → 200, supportedVersions ["2026-07-28"], capabilities
declaring io.modelcontextprotocol/skills, ttlMs 3600000; skills/list →
all 4 skills as skill://<name>/SKILL.md with complete frontmatter
(name/description/license) and sha256+size manifests; skills/get → same
entry shape; the adb manifest digest is EXACTLY `sha256sum` of the live
/adb/SKILL.md; resources/read on skill://adb/SKILL.md → verbatim
content with resultType complete; validation live: skills/list without
_meta → HTTP 400 + -32602, header/body version mismatch → 400 + -32020,
unknown modern method → HTTP 404 + -32601; legacy-face regression green:
initialize → 2025-06-18, tools/call get_skill working, and the response
MCP-Protocol-Version headers carry the answering face (2025-06-18
legacy / 2026-07-28 modern).

### 2026-12-17 — framing ruling: every skill is Android-native

Owner ruling 2026-12-17: no skill is ever framed as a third-party
"skill pack" — everything on droidskills.dev is framed, named, and
authored as an **Android-native skill for AI harnesses** (every
consumer is an AI harness: SKILL.md over plain HTTP + the /mcp
endpoint with the Skills extension). This resolves the open
security-skill decision: the first new skill will be an ANDROID-NATIVE
security-audit skill — authored in-house to the house pattern
(corrections-first, dated and verified facts, embedded verification
commands, read-only discipline), adapting upstream methodology where
useful with a one-line provenance note in the skill body + MIT
attribution in repo meta-docs — never a verbatim re-serve of the
general-purpose upstream under third-party framing. Naming upstream
repos remains allowed in repo meta-docs only (decision-log provenance —
same carve-out pattern as sibling naming, rule 10). Verified at ruling
time: "skill pack" appears nowhere in the repo, and site-facing files
name Cloudflare only as the hosting platform in config comments
(_headers/_redirects) — no framing changes needed in the tree.

### 2026-12-17 — first new skill ships: `security-audit` (Android-native)

The framing ruling's first product: an Android-native security-audit
skill, authored in-house ENTIRELY from primary Android sources after a
full live-verification pass — 15 developer.android.com pages verified
2026-12-17, every claim in the skill body carries its source page and
retrieval date. Nothing is adapted from any upstream skill repo (no
third-party content → no in-body provenance note needed; decision
history lives in the license + framing entries above). Verified-fact
inventory: exported defaults per element (activity/service/receiver:
any intent filter flips the default to true; provider: false on API
17+), the Android 12 INSTALL-BLOCKING gate for filtered components
without explicit android:exported (verbatim warning from the
intents-filters page), allowBackup default true + the cloud-vs-d2d
transfer caveat, autoVerify app links (API 23+), PendingIntent
mutability required targeting S (FLAG_IMMUTABLE recommended),
addJavascriptInterface's API-17 annotation boundary + all-frames
injection, the API-30 deprecation of the file-URL WebView settings
(WebViewAssetLoader), cleartext disabled by default since API 28,
MODE_PRIVATE default + world-readable deprecated API 17, Keystore
non-exportability, debuggable default false, and the read-only
inspection commands (apkanalyzer manifest print, apksigner verify
--print-certs, dumpsys over ADB). Rule-3 discipline applied: aapt2
dump xmltree was EXCLUDED — not verifiable on the current tools pages;
the WebView setAllowFileAccess default prints as UNKNOWN in the skill
(the reference pages state no stable default — check at runtime). Rule-5
four-file touch done: collection file, public/SKILL.md (root
description + directory section), llms.txt, _headers. CI gates + live
verification follow; receipts appended below.

### 2026-12-18 — fdroid-review: the first contributed skill + the MCP-source ruling

Owner directive 2026-12-18: the Root My Android review workstream's
handoff (docs/HANDOFF-2026-12-18-droidskills-fdroid-review.md in the
sibling repo, read and reviewed in-session) is ACCEPTED — publish
`fdroid-review` as the fifth skill. Review verdict: the submission
meets every house rule — corrections-first (ten dated corrections),
plain-text sources with retrieval dates (the four governing
F-Droid/fdroiddata sources re-verified live 2026-12-18, all HTTP
200), no external links, no sibling naming in the skill body (their
§1 claim verified by grep; attribution stays meta-docs-only, rule
10), Android versions as minSdk/targetSdk integers only, name ==
slug, frontmatter complete, MIT under our terms. One flagged
deviation accepted: 138 lines vs the 40-76 house norm — a review is
a procedure, the spec's 500-line guidance has headroom, and the
standalone rule favors the single file over their offered split.
The published file is byte-exact from their handoff §2 (cmp clean).

Owner ruling 2026-12-18 (on their ask §7-§8): the rootmyandroid
workstream consumes F-Droid review skills from droidskills.dev — the
published SKILL.md is canonical for agents; their repo keeps
operational detail only; updates flow MR-first through this repo.
Their harnesses fetch via plain HTTP or the /mcp endpoint (both
faces; native skills/get once their tooling adopts the Skills
extension). The live URL + byte-exact served-file check is the
reply to their §8 ask #2.

LIVE receipts (all verified 2026-12-18 via curl --resolve against
edge 172.66.47.121, the dev-box stale-negative resolver caveat):
/fdroid-review/SKILL.md 200 `text/markdown; charset=utf-8`, served
frontmatter convention-pure (name, verbatim description,
license: MIT) with the body byte-identical to the contributed
source; /fdroid-review/ human page 200; root /SKILL.md directory +
description and /llms.txt list it. /mcp legacy face: list_skills
serves all six entries, get_skill {slug: fdroid-review} returns
the 7,394-byte file; modern face: skills/list serves
skill://fdroid-review/SKILL.md among the six URIs, skills/get
returns the full skill object (frontmatter + sha256:869e6f58…
digest, size 7394, resultType envelope). /mcp-catalog.json lists
the skillUri. security-audit's receipts landed earlier the same
way: its run 50327353870 rerun deployed green and /mcp served it
before the fdroid push. Deploy commits: 224c627 (the skill +
rule-5 four-file touch) → 610af77 (CI: catalog step calls node
directly — the zero-dependency tool, after the pnpm shim fell off
PATH mid-job in the deploy run's catalog step) → 662f20a (CI: drop
cache: pnpm from setup-node — on a persistent runner the pnpm
store survives on disk, and setup-node's cache mode hit the same
intermittent shim lookup failure); final run 50332883892 green,
both jobs. Root cause of the shim flake pinned the same day:
action-setup's default install dir (~/setup-pnpm) is shared per
host user, and a concurrent job's install rewrote that shared shim
dir mid-job — three 127s across 2026-12-18 runs, one verified by
run-time overlap. Fix: every action-setup step installs to a
job-private dest under runner.temp (commit follows the receipts); no
shared pnpm location remains, so the class of failure is gone.

### 2026-12-18 — fdroid-review-tools: the executable half (second contributed skill)

Their follow-up handoff (docs/HANDOFF-2026-12-18-droidskills-fdroid-
review-tools.md in the sibling repo) is ACCEPTED — publish the
five-script companion as the sixth skill and add a one-line own-host
pointer inside the live fdroid-review skill. Review verdict:
house-rule clean — frontmatter contract exact (name matches slug,
verbatim Use-when trigger, keys name/description/summary/title/
published/order), zero sibling names in the body (grep), zero
markdown links (the two virustotal.com/api/v3 URLs are curl targets
inside bash code, not links), zero dessert codenames, zero pack
framing; the two cited governing sources re-verified live 200 the
same day; the scripts are read-only (no writes to the MR, device or
app) and the VT key comes from VT_API_KEY/VT_KEY_FILE and is never
printed. 197 lines — same procedure rationale as fdroid-review, well
under the 500-line guidance. Two non-blocking technical notes
recorded for their team: `find | head -1` under `set -euo pipefail`
is a latent SIGPIPE risk (benign at artifact-list sizes; their
exercised copies prove it), and vet.sh hardcodes fdroiddata's
numeric id 36528 for the member check while every other call uses
the path form. Published byte-exact from their §2 (197 lines,
9,381 bytes, cmp clean); the live fdroid-review.md gains their 3d
paragraph verbatim. Root index description extended (house
precedent); rule-5 four-file touch: collection file, root SKILL.md
directory entry, llms.txt, _headers.

LIVE receipts (same-day, curl --resolve against edge 172.66.47.121):
/fdroid-review-tools/SKILL.md 200 `text/markdown; charset=utf-8`,
served frontmatter convention-pure (name, verbatim description,
license: MIT), body byte-identical to the contributed source; human
page 200; the live fdroid-review/SKILL.md carries the 3d pointer;
root /SKILL.md (description + directory) and /llms.txt list it;
legacy list_skills serves seven entries, get_skill returns the
9,195-byte file; modern skills/list serves skill://fdroid-review-
tools/SKILL.md among the seven URIs, skills/get returns the full
skill object (sha256:306a6ca3…, size 9195); /mcp-catalog.json
lists it. Deploy commit 0951e0a, run 50345063868 green on the
first attempt — also the first full pipeline under the job-private
pnpm dest fix (commits 94d567c + f0009cb), no shim flake.

### 2026-12-18 — mcp: tools/list slug enumeration goes catalog-derived

Team catch (their report, same day): the get_skill inputSchema's slug
description still enumerated the 3-skill era ('adb',
'android-versions', 'logcat', or 'droidskills') — the tool itself
accepted every served slug; only the advertised description lagged.
Fix (commit ae172fa, run 50347081106 green): tools/list now builds
the enumeration from the same live catalog every other handler
loads (functions/mcp.ts buildTools) — the advertised list can never
drift from what is served; the static schema keeps a
non-enumerating fallback for the unreachable-catalog case. Two
tests added (drift-proof property + fallback), the two tools/list
expectations amended to the derived form — 42/42 green. Verified
live on both faces: the slug description enumerates all seven
entries incl. fdroid-review and fdroid-review-tools.

### 2026-12-19 — analytics pixel: rule 9's "no tracking" clause amended (first-party, cookieless)

Owner order (quoted in the relay handoff
`../rootmyandroid-admin/HANDOFF-2026-12-19-droidskills-analytics-pixel.md`,
r.86): "i did ask for droidskills.dev AND androidharness.com to be
wired-in to our existing ANALYTICS". androidharness.com was already
beaming; this satellite had no beacon (live-checked twice: by the admin
session 2026-12-19, and again in-session before the change —
`curl --resolve droidskills.dev:443:172.66.47.121 https://droidskills.dev/ |
grep -c analytics` → 0).

Server side was already DONE and waiting (each verified in-session
against the cited file, plus a live collector probe BEFORE any change):

- route `analytics.droidskills.dev/v1/analytics/*` on the `droidskills.dev`
  zone — `rootmyandroid-api/wrangler.jsonc:26`;
- canonical site key `droidskills.dev` (www + analytics hosts mapped) —
  `rootmyandroid-api/src/lib/analytics.js:304-306` (SITE_HOSTS);
- privacy model — no cookies, no cross-site tracking, daily-rotated salted
  identity hash, separate `rootmyandroid-analytics` D1 —
  `rootmyandroid-api/src/lib/analytics.js:1-30`;
- collector live pre-change: `curl --resolve
  analytics.droidskills.dev:443:172.66.47.121
  'https://analytics.droidskills.dev/v1/analytics/t.gif?p=%2F'` →
  HTTP 200 `image/gif` 43B (2026-12-19).

Shipped: the exact androidharness.com pattern (verified live on their
home page the same day: `t.gif?p=%2F`, 1×1 img, lazy + async decoding)
with our subdomain and the page path — in the `Base.astro` footer:

    <img
      src={`https://analytics.droidskills.dev/v1/analytics/t.gif?p=${pixelPath}`}
      width="1" height="1" alt="" loading="lazy" decoding="async">

with `pixelPath = encodeURIComponent(Astro.url.pathname)` in the layout
frontmatter — Base is the one layout all five page templates render
(index, about, skills, [slug], 404), so every page carries it. The `p=`
format is settled by the live canonicals: paths keep the trailing slash
(`/about/` beames `p=%2Fabout%2F`). Plain `<img>`, zero JavaScript —
rule 4 untouched; the astro.config externalLinksNewTab hook rewrites
only `<a>` tags, so the build is unaffected (and
`analytics.droidskills.dev` is an own subdomain regardless).

Rule book kept truthful in the same commit:

- AGENTS.md rule 9 amended in place — the 2026-11-09 "no tracking"
  clause now carries the ONE first-party-pixel exception; every other
  clause stands. Mirrors how rule 4 was amended.
- `about.astro` "What is not here" copy amended to the truthful form:
  page views ARE counted now, by a cookieless first-party pixel — no
  cookies, no cross-site tracking, no individual profiles; "no accounts,
  no email addresses, no forms, no ads" all stand. About carries no
  JSON-LD (verified — no schema prop), so nothing else needed syncing.
- Shipped HTML comments: Astro emits .astro comments into the live HTML
  (verified — the footer's GitHub-link ruling comment is on the live home
  page), so the in-markup pixel comment is sibling-name-free (rule 10);
  full provenance lives HERE instead.

Post-deploy receipts (this entry's receipts commit): run 50525983794
green on both jobs (Lint, test & build + Deploy to Cloudflare Pages),
commit c9c71ab deployed 2026-12-19. Live on the edge same day, all via
`curl --resolve droidskills.dev:443:172.66.47.121`: the beacon on every
page type beaming its own path — `/` `t.gif?p=%2F`, `/about/`
`p=%2Fabout%2F`, `/skills/` `p=%2Fskills%2F`, `/fdroid-review/`
`p=%2Ffdroid-review%2F`, the 404 page `p=%2F404%2F`; the About copy
shows the amended truth ("No accounts, no email addresses, no forms,
no ads" + the cookieless-pixel sentence) and the old "no tracking"
wording is gone (grep 0); the collector answers the real page paths
HTTP 200 `image/gif` 43B; `/SKILL.md` content-type untouched
(`text/markdown; charset=utf-8`).

Session-end sweep (same day, docs-only): both MCP faces re-verified live
the same way (initialize + tools/list classic; skills/list + skills/get
modern, SEP-2640 envelope intact) and `/mcp-catalog.json` 200;
CONTRIBUTING's stale "no tracking" bullet amended to the truthful form
(same amendment as the About page); AGENTS verified-at-a-glance carries
the 2026-12-19 receipts. Sweep push is the first to ride the new
zero-code paths-ignore — no run fired.

## 4. Infrastructure (all steps verified as landed)

1. GitHub repo push (initial commit, 2026-11-09).
2. Self-hosted runner `blackhost-ds`, cloned from the `web` instance.
   **This build hit and fixed the REAL root cause behind the
   androidharness clone's crash-loop gotcha — and it is bigger than the
   sibling doc recorded:**
   - A runner clone must contain the REAL versioned binaries:
     `bin.<ver>/` and `externals.<ver>/` are real directories inside each
     runner root (created by self-update); `bin` and `externals` are
     symlinks that must point INSIDE the clone's own root. NEVER symlink a
     clone's `bin` across runner roots: .NET resolves the assembly's
     physical path, so the listener reads/writes the SOURCE runner's
     config state — `config.sh remove`/`configure` then collide with it
     ("already configured", "Uninstall service first", "A session for this
     runner already exists"). Fix: `cp -a bin.<ver> externals.<ver>` into
     the clone and `ln -sfn bin.<ver> bin` (same for externals).
   - `config.sh` as root needs `RUNNER_ALLOW_RUNASROOT=1` (not set
     globally on blackhost; the wrapper exits "Must not run with sudo").
   - Unwind order for a failed setup: `svc.sh stop` → `svc.sh uninstall`
     → `config.sh remove --token …` (remove REFUSES while its own service
     record exists; the `.service`/`.env`/`.path` files it checks are
     svc.sh/config.sh artifacts recreated by every attempt — delete them
     manually if the normal unwind desynced).
   - `svc.sh` itself embeds the source runner's identity: re-brand BOTH
     `SVC_NAME` and `SVC_DESCRIPTION` lines (and `runsvc.sh`'s path/name)
     — otherwise status/install operate on the source runner's service.
   - The rsync exclude list from the androidharness doc
     (`.runner`, `.credentials*`, `_work`, `.runner_migrated`, `.env`,
     `.path`) stays valid; `env.sh`, `runsvc.sh`, `config.sh`, `svc.sh`
     are rsync'd and re-branded as above.
   - Register with labels `self-hosted,Linux,X64,blackhost` — without
     `blackhost` the runner comes online but never picks up jobs
     (`runs-on` matches labels only).
3. CI secrets from the blackhost vault via SSH pipe. **New lesson:**
   secrets are snapshotted at workflow-RUN creation time — a run created
   BEFORE the secrets existed fails its deploy with "necessary to set a
   CLOUDFLARE_API_TOKEN environment variable" even after the secrets are
   set; `gh run rerun --failed` refreshes the snapshot (verified: rerun
   green 2026-11-10). Prefer setting secrets BEFORE the first push.
4. Domain attach: CNAMEs `droidskills.dev` + `www` →
   `droidskills.pages.dev` (proxied); POST /domains both → stuck
   `pending/pending`; the PATCH-retry kicked the background job — the
   response body says "error" while polling shows `active/active` seconds
   later (the exact sibling quirk, third time observed).
5. `curl --resolve` live verification of every route + content-type
   (§1) — all green.
6. **pnpm/action-setup's default install dir (`~/setup-pnpm`) is SHARED
   per host user** — concurrent jobs on the same host clobbered each
   other's shim mid-job (`pnpm: command not found`, three exit-127s on
   2026-12-18, one verified by run-time overlap). The workflow now
   installs pnpm to a job-private `dest: ${{ runner.temp }}/pnpm`, calls
   the zero-dependency catalog tool with node directly, and skips
   setup-node's `cache: pnpm` (on a persistent runner the store survives
   on disk — hard-link reuse verified). If pnpm ever vanishes mid-job
   again, look for another runner under the same host user before
   anything else.
7. **Zero-code pushes trigger nothing** (owner order 2026-12-19):
   `web.yml`'s push trigger carries the canonical paths-ignore
   `['**.md', 'docs/**', '.github/workflows/web.yml']`. A push whose
   changed files are ALL on that list (docs sweeps, workflow-config
   edits) fires no run and deploys nothing — those files ride along
   with the next code-bearing push's deploy. Any push containing a
   single code file (.astro, .js, .jsonc, a test, a script) gates
   fully and deploys on green. Classify before every push:
   `git diff --name-only @{push}`.

## 5. Follow-ups (next-session queue)

- **More skills** — OPEN and UNDERWAY: three shipped since this queue
  was written (`security-audit` 2026-12-17; `fdroid-review` and
  `fdroid-review-tools` 2026-12-18 — the first two CONTRIBUTED skills,
  from the Root My Android review workstream, which now consumes review
  skills from https://droidskills.dev/mcp per the 2026-12-18 owner
  ruling). Remaining candidates: gradle-build (AGP/Kotlin version matrix),
  apk-analysis (aapt/apkanalyzer inspection), screen-capture (screencap /
  screenrecord), app-signing (keystore discipline), play-store-policy
  (targetSdk gates, declaration forms), plus the ethskills analogs
  (testing, security, qa). Each needs the live-verification pass before
  writing.
- **X identity** — owner decision pending; until then `twitter:*` meta
  stays omitted.
- **Green-family differentiation** — all sibling properties now share
  `#3ddc84`; verify the treatments stay visually distinct (Droid Skills
  uses green-on-paper with the robot wordmark and the green-robot favicon
  — both shipped 2026-11-10, see the branding entry in §3).
- **ethskills.com watch** — checked 2026-11-10 (§3): pattern-source at
  ~20 skills; the starting-prompt analog is shipped. Remaining structural
  analogs to consider on future passes: a "What to fetch by task" routing
  table in the root SKILL.md (once the shelf is big enough to route) and
  a "Persistent setup" per-tool install section (each tool's instructions
  need a live-verification pass first). The feedback-skill pattern has NO
  analog here — the no-funnel ruling stands. Re-check on the next skills
  pass.
- **Community-profile completeness** — the core four are in place
  (README, CONTRIBUTING.md, CODE_OF_CONDUCT.md, LICENSE). Consider GitHub
  issue templates and a PR template on a future pass; SECURITY.md needs a
  contact decision first (the no-email constraint that shaped the CoC).
- **llms-full.txt-style agent catalog** — concatenated full content of all
  skills in one file, per the llms.txt convention's companion-file
  pattern; build only if the owner wants it (the full directory at
  /SKILL.md may suffice).
